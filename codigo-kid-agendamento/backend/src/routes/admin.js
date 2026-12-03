import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { config } from '../config.js';
import { asyncHandler, HttpError } from '../lib/errors.js';
import { addDays, isISODate, todayISO } from '../lib/dates.js';
import { mailEnabled, sendBookingEmail } from '../lib/mailer.js';

export const adminRouter = Router();

/* ---------------------------------------------------------------- Login */

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Aguarde 15 minutos.' } });

adminRouter.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const { rows: [user] } = await query('SELECT * FROM users WHERE email = $1', [email]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  }
  const token = jwt.sign({ sub: user.id, name: user.name, email: user.email }, config.jwtSecret, { expiresIn: '12h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
}));

function requireAuth(req, res, next) {
  const [type, token] = String(req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return next(new HttpError(401, 'Faça login para continuar.'));
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    next(new HttpError(401, 'Sua sessão expirou. Faça login novamente.'));
  }
}

adminRouter.use(requireAuth);

adminRouter.get('/me', (req, res) => {
  res.json({ id: req.user.sub, name: req.user.name, email: req.user.email, mail_enabled: mailEnabled() });
});

adminRouter.post('/password', asyncHandler(async (req, res) => {
  const { current, next } = req.body || {};
  if (typeof next !== 'string' || next.length < 8) throw new HttpError(422, 'A nova senha precisa ter pelo menos 8 caracteres.');
  const { rows: [user] } = await query('SELECT * FROM users WHERE id = $1', [req.user.sub]);
  if (!user || !(await bcrypt.compare(String(current || ''), user.password_hash))) throw new HttpError(422, 'Senha atual incorreta.');
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(next, 10), user.id]);
  res.json({ ok: true });
}));

/* ------------------------------------------------------------ Dashboard */

const BOOKING_SELECT = `
  SELECT b.id, b.code, b.course_id, c.name AS course_name, c.color AS course_color, b.schedule_id,
         b.class_date, to_char(b.start_time, 'HH24:MI') AS start_time, to_char(b.end_time, 'HH24:MI') AS end_time,
         b.student_name, b.guardian_name, b.email, b.phone, b.status, b.reminder_count,
         b.last_reminder_at, b.created_at, b.updated_at
  FROM bookings b JOIN courses c ON c.id = b.course_id`;

adminRouter.get('/dashboard', asyncHandler(async (req, res) => {
  const today = todayISO();
  const [byCourse, byStatus, recent, upcoming, perDay] = await Promise.all([
    query(`SELECT c.id, c.name, c.color, c.category,
             count(b.id) FILTER (WHERE b.status <> 'cancelado')::int AS total,
             count(b.id) FILTER (WHERE b.status = 'agendado')::int AS pendentes,
             count(b.id) FILTER (WHERE b.status = 'confirmado')::int AS confirmados
           FROM courses c LEFT JOIN bookings b ON b.course_id = c.id
           GROUP BY c.id ORDER BY c.sort_order`),
    query(`SELECT status, count(*)::int AS n FROM bookings GROUP BY status`),
    query(`${BOOKING_SELECT} ORDER BY b.created_at DESC LIMIT 8`),
    query(`${BOOKING_SELECT} WHERE b.status <> 'cancelado' AND b.class_date BETWEEN $1 AND $2
           ORDER BY b.class_date, b.start_time LIMIT 20`, [today, addDays(today, 7)]),
    query(`SELECT to_char(d, 'YYYY-MM-DD') AS date, count(b.id)::int AS n
           FROM generate_series($1::date, $2::date, interval '1 day') d
           LEFT JOIN bookings b ON (b.created_at AT TIME ZONE $3)::date = d::date
           GROUP BY d ORDER BY d`, [addDays(today, -29), today, config.timezone]),
  ]);
  const status = { agendado: 0, confirmado: 0, cancelado: 0 };
  byStatus.rows.forEach((r) => { status[r.status] = r.n; });
  res.json({
    totals: {
      total: status.agendado + status.confirmado,
      pendentes: status.agendado,
      confirmados: status.confirmado,
      cancelados: status.cancelado,
      proximos7dias: upcoming.rows.length,
    },
    by_course: byCourse.rows,
    per_day: perDay.rows,
    recent: recent.rows,
    upcoming: upcoming.rows,
  });
}));

/* --------------------------------------------------------- Agendamentos */

const STATUSES = ['agendado', 'confirmado', 'cancelado'];

adminRouter.get('/bookings', asyncHandler(async (req, res) => {
  const { course_id, status, date_from, date_to, q } = req.query;
  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };

  if (course_id) add('b.course_id = ?', Number(course_id));
  if (status && STATUSES.includes(status)) add('b.status = ?', status);
  if (date_from && isISODate(date_from)) add('b.class_date >= ?', date_from);
  if (date_to && isISODate(date_to)) add('b.class_date <= ?', date_to);
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    params.push(term);
    const p = `$${params.length}`;
    where.push(`(lower(b.student_name) LIKE ${p} OR lower(b.guardian_name) LIKE ${p} OR lower(b.email) LIKE ${p}
                 OR b.phone LIKE ${p} OR lower(b.code) LIKE ${p})`);
  }

  const pageSize = Math.min(Math.max(Number(req.query.page_size) || 20, 5), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = req.query.sort === 'created' ? 'b.created_at DESC' : 'b.class_date DESC, b.start_time DESC';

  const [{ rows }, { rows: [{ total }] }] = await Promise.all([
    query(`${BOOKING_SELECT} ${whereSql} ORDER BY ${order} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, params),
    query(`SELECT count(*)::int AS total FROM bookings b ${whereSql}`, params),
  ]);
  res.json({ items: rows, total, page, page_size: pageSize });
}));

async function loadBooking(id) {
  const { rows: [b] } = await query(`${BOOKING_SELECT} WHERE b.id = $1`, [Number(id)]);
  if (!b) throw new HttpError(404, 'Agendamento não encontrado.');
  return b;
}

async function trySend(kind, booking) {
  try {
    const r = await sendBookingEmail(kind, booking);
    return { email_sent: true, delivered: r.delivered };
  } catch (err) {
    console.error(`[mail] Falha ao enviar "${kind}":`, err.message);
    return { email_sent: false, email_error: 'Não foi possível enviar o e-mail. Verifique a configuração SMTP.' };
  }
}

adminRouter.patch('/bookings/:id/status', asyncHandler(async (req, res) => {
  const { status, notify = true } = req.body || {};
  if (!STATUSES.includes(status)) throw new HttpError(422, 'Status inválido.');
  const before = await loadBooking(req.params.id);
  await query('UPDATE bookings SET status = $1, updated_at = now() WHERE id = $2', [status, before.id]);
  const booking = await loadBooking(before.id);
  let mail = {};
  if (notify && before.status !== status && status !== 'agendado') {
    mail = await trySend(status === 'confirmado' ? 'confirmed' : 'cancelled', booking);
  }
  res.json({ booking, ...mail });
}));

adminRouter.post('/bookings/:id/reminder', asyncHandler(async (req, res) => {
  const booking = await loadBooking(req.params.id);
  if (booking.status === 'cancelado') throw new HttpError(422, 'Não é possível enviar lembrete de um agendamento cancelado.');
  const mail = await trySend('reminder', booking);
  if (!mail.email_sent) throw new HttpError(502, mail.email_error);
  await query('UPDATE bookings SET reminder_count = reminder_count + 1, last_reminder_at = now() WHERE id = $1', [booking.id]);
  res.json({ booking: await loadBooking(booking.id), ...mail });
}));

/* -------------------------------------------------------------- Horários */

adminRouter.get('/courses', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT id, slug, name, category, color, icon FROM courses ORDER BY sort_order');
  res.json(rows);
}));

adminRouter.get('/schedules', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT s.id, s.course_id, c.name AS course_name, c.color AS course_color, s.weekday,
            to_char(s.start_time, 'HH24:MI') AS start_time, to_char(s.end_time, 'HH24:MI') AS end_time,
            s.capacity, s.active,
            (SELECT count(*)::int FROM bookings b WHERE b.schedule_id = s.id AND b.status <> 'cancelado'
               AND b.class_date >= $1) AS upcoming_bookings
     FROM schedules s JOIN courses c ON c.id = s.course_id
     ORDER BY c.sort_order, s.weekday, s.start_time`,
    [todayISO()],
  );
  res.json(rows);
}));

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function validateSchedule(body) {
  const data = {
    course_id: Number(body.course_id),
    weekday: Number(body.weekday),
    start_time: String(body.start_time || '').slice(0, 5),
    end_time: String(body.end_time || '').slice(0, 5),
    capacity: Number(body.capacity),
    active: body.active !== false,
  };
  const errors = {};
  if (!Number.isInteger(data.course_id)) errors.course_id = 'Escolha o curso.';
  if (!Number.isInteger(data.weekday) || data.weekday < 0 || data.weekday > 6) errors.weekday = 'Escolha o dia da semana.';
  if (!TIME_RE.test(data.start_time)) errors.start_time = 'Horário inicial inválido.';
  if (!TIME_RE.test(data.end_time)) errors.end_time = 'Horário final inválido.';
  else if (data.end_time <= data.start_time) errors.end_time = 'O fim precisa ser depois do início.';
  if (!Number.isInteger(data.capacity) || data.capacity < 1 || data.capacity > 100) errors.capacity = 'Capacidade entre 1 e 100 alunos.';
  if (Object.keys(errors).length) throw new HttpError(422, 'Confira os dados do horário.', errors);
  return data;
}

async function checkOverlap(data, ignoreId = 0) {
  const { rows } = await query(
    `SELECT 1 FROM schedules WHERE course_id = $1 AND weekday = $2 AND id <> $3
       AND start_time < $5::time AND end_time > $4::time`,
    [data.course_id, data.weekday, ignoreId, data.start_time, data.end_time],
  );
  if (rows.length) throw new HttpError(409, 'Já existe um horário desse curso que se sobrepõe a esse período.');
}

adminRouter.post('/schedules', asyncHandler(async (req, res) => {
  const data = validateSchedule(req.body || {});
  await checkOverlap(data);
  const { rows: [s] } = await query(
    `INSERT INTO schedules (course_id, weekday, start_time, end_time, capacity, active)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [data.course_id, data.weekday, data.start_time, data.end_time, data.capacity, data.active],
  );
  res.status(201).json({ id: s.id });
}));

adminRouter.put('/schedules/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = validateSchedule(req.body || {});
  await checkOverlap(data, id);
  const { rowCount } = await query(
    `UPDATE schedules SET course_id=$1, weekday=$2, start_time=$3, end_time=$4, capacity=$5, active=$6 WHERE id=$7`,
    [data.course_id, data.weekday, data.start_time, data.end_time, data.capacity, data.active, id],
  );
  if (!rowCount) throw new HttpError(404, 'Horário não encontrado.');
  res.json({ ok: true });
}));

adminRouter.delete('/schedules/:id', asyncHandler(async (req, res) => {
  const { rowCount } = await query('DELETE FROM schedules WHERE id = $1', [Number(req.params.id)]);
  if (!rowCount) throw new HttpError(404, 'Horário não encontrado.');
  res.json({ ok: true });
}));

/* ------------------------------------------------------ Datas bloqueadas */

adminRouter.get('/blocked-dates', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT date, reason FROM blocked_dates WHERE date >= $1 ORDER BY date', [todayISO()]);
  res.json(rows);
}));

adminRouter.post('/blocked-dates', asyncHandler(async (req, res) => {
  const { date, reason = '' } = req.body || {};
  if (!isISODate(date)) throw new HttpError(422, 'Data inválida.');
  await query(`INSERT INTO blocked_dates (date, reason) VALUES ($1, $2)
               ON CONFLICT (date) DO UPDATE SET reason = EXCLUDED.reason`, [date, String(reason).slice(0, 120)]);
  res.status(201).json({ ok: true });
}));

adminRouter.delete('/blocked-dates/:date', asyncHandler(async (req, res) => {
  if (!isISODate(req.params.date)) throw new HttpError(422, 'Data inválida.');
  await query('DELETE FROM blocked_dates WHERE date = $1', [req.params.date]);
  res.json({ ok: true });
}));
