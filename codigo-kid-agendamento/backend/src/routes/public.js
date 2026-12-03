import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query, withTransaction } from '../db.js';
import { config } from '../config.js';
import { asyncHandler, HttpError } from '../lib/errors.js';
import { bookingWindow, hhmm, isISODate, weekdayOf } from '../lib/dates.js';
import { getAvailability } from '../lib/availability.js';
import { sendBookingEmail } from '../lib/mailer.js';

export const publicRouter = Router();

const COURSE_FIELDS = `id, slug, name, category, short_description, description, age_min, age_max,
  duration_minutes, topics, icon, color`;

async function findCourse(slug) {
  const { rows } = await query(`SELECT ${COURSE_FIELDS} FROM courses WHERE slug = $1`, [slug]);
  if (!rows[0]) throw new HttpError(404, 'Curso não encontrado.');
  return rows[0];
}

publicRouter.get('/info', (req, res) => {
  res.json({ school: config.school, window: bookingWindow() });
});

publicRouter.get('/courses', asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT ${COURSE_FIELDS} FROM courses ORDER BY sort_order, name`);
  res.json(rows);
}));

publicRouter.get('/courses/:slug', asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.slug);
  const { rows } = await query(
    `SELECT id, weekday, start_time, end_time, capacity FROM schedules
     WHERE course_id = $1 AND active ORDER BY weekday, start_time`,
    [course.id],
  );
  course.schedules = rows.map((s) => ({ ...s, start_time: hhmm(s.start_time), end_time: hhmm(s.end_time) }));
  res.json(course);
}));

publicRouter.get('/courses/:slug/availability', asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.slug);
  const { from, to } = req.query;
  if ((from && !isISODate(from)) || (to && !isISODate(to))) throw new HttpError(400, 'Datas inválidas.');
  res.json({ window: bookingWindow(), slots: await getAvailability(course.id, { from, to }) });
}));

const bookingLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' } });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateBooking(body) {
  const errors = {};
  const clean = (v, max = 120) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
  const data = {
    schedule_id: Number(body.schedule_id),
    date: body.date,
    student_name: clean(body.student_name),
    guardian_name: clean(body.guardian_name),
    email: clean(body.email, 200).toLowerCase(),
    phone: clean(body.phone, 30),
  };
  if (!Number.isInteger(data.schedule_id)) errors.schedule_id = 'Escolha um horário.';
  if (!isISODate(data.date)) errors.date = 'Escolha uma data.';
  if (data.student_name.length < 3 || !data.student_name.includes(' ')) errors.student_name = 'Informe o nome completo do aluno.';
  if (data.guardian_name.length < 3) errors.guardian_name = 'Informe o nome do responsável.';
  if (!EMAIL_RE.test(data.email)) errors.email = 'Informe um e-mail válido.';
  const digits = data.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) errors.phone = 'Informe um WhatsApp com DDD.';
  if (Object.keys(errors).length) throw new HttpError(422, 'Confira os dados do formulário.', errors);
  return data;
}

publicRouter.post('/bookings', bookingLimiter, asyncHandler(async (req, res) => {
  const data = validateBooking(req.body || {});
  const win = bookingWindow();
  if (data.date < win.first || data.date > win.last) {
    throw new HttpError(422, 'Essa data não está disponível para agendamento.');
  }

  const booking = await withTransaction(async (db) => {
    // Trava o horário para evitar que duas pessoas peguem a última vaga ao mesmo tempo
    const { rows: [slot] } = await db.query(
      `SELECT s.*, c.name AS course_name FROM schedules s JOIN courses c ON c.id = s.course_id
       WHERE s.id = $1 AND s.active FOR UPDATE OF s`,
      [data.schedule_id],
    );
    if (!slot || slot.weekday !== weekdayOf(data.date)) throw new HttpError(422, 'Esse horário não está disponível.');

    const { rows: blocked } = await db.query('SELECT 1 FROM blocked_dates WHERE date = $1', [data.date]);
    if (blocked.length) throw new HttpError(422, 'Não haverá aula nessa data. Escolha outro dia.');

    const { rows: [{ n }] } = await db.query(
      `SELECT count(*)::int AS n FROM bookings WHERE schedule_id = $1 AND class_date = $2 AND status <> 'cancelado'`,
      [slot.id, data.date],
    );
    if (n >= slot.capacity) throw new HttpError(409, 'As vagas desse horário acabaram. Escolha outro horário.');

    const { rows: dup } = await db.query(
      `SELECT 1 FROM bookings WHERE schedule_id = $1 AND class_date = $2 AND status <> 'cancelado'
       AND lower(student_name) = lower($3) AND email = $4`,
      [slot.id, data.date, data.student_name, data.email],
    );
    if (dup.length) throw new HttpError(409, 'Esse aluno já está agendado nesse horário.');

    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    const { rows: [created] } = await db.query(
      `INSERT INTO bookings (code, course_id, schedule_id, class_date, start_time, end_time,
                             student_name, guardian_name, email, phone)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [code, slot.course_id, slot.id, data.date, slot.start_time, slot.end_time,
        data.student_name, data.guardian_name, data.email, data.phone],
    );
    return { ...created, course_name: slot.course_name };
  });

  let emailSent = true;
  try {
    await sendBookingEmail('confirmation', booking);
  } catch (err) {
    emailSent = false;
    console.error('[mail] Falha ao enviar confirmação:', err.message);
  }

  res.status(201).json({
    code: booking.code,
    course_name: booking.course_name,
    date: booking.class_date,
    start: hhmm(booking.start_time),
    end: hhmm(booking.end_time),
    student_name: booking.student_name,
    email: booking.email,
    email_sent: emailSent,
  });
}));
