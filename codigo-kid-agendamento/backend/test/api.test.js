// Testes de integração da API. Precisam de um PostgreSQL acessível em TEST_DATABASE_URL.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/codigokid_test';
process.env.JWT_SECRET = 'test-secret';
process.env.ADMIN_EMAIL = 'admin@teste.com';
process.env.ADMIN_PASSWORD = 'senha-de-teste';

const { pool } = await import('../src/db.js');
const { initDb } = await import('../src/lib/init-db.js');
const { createApp } = await import('../src/app.js');

let server;
let base;
let token;

const api = async (path, { method = 'GET', body, auth } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  await pool.query('DROP TABLE IF EXISTS bookings, blocked_dates, schedules, courses, users CASCADE');
  await initDb({ log: () => {} });
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await pool.end();
});

test('lista os 7 cursos', async () => {
  const { status, body } = await api('/courses');
  assert.equal(status, 200);
  assert.equal(body.length, 7);
  assert.deepEqual(new Set(body.map((c) => c.category)), new Set(['robotica', 'games']));
});

test('curso inexistente retorna 404', async () => {
  assert.equal((await api('/courses/nao-existe')).status, 404);
});

let slot;
test('disponibilidade só traz datas dentro da janela e no dia da semana certo', async () => {
  const { body } = await api('/courses/robotica-arduino/availability');
  assert.ok(body.slots.length > 0);
  for (const s of body.slots) {
    assert.ok(s.date >= body.window.first && s.date <= body.window.last);
    assert.ok([1, 6].includes(new Date(`${s.date}T00:00:00Z`).getUTCDay()));
  }
  slot = body.slots.find((s) => s.capacity === 5);
  assert.ok(slot);
});

const person = (i) => ({ student_name: `Aluno Teste ${i}`, guardian_name: 'Responsável', email: `pai${i}@exemplo.com`, phone: '(85) 99999-0000' });

test('valida o formulário', async () => {
  const { status, body } = await api('/bookings', { method: 'POST', body: { schedule_id: slot.schedule_id, date: slot.date, student_name: 'Jo', email: 'x', phone: '1' } });
  assert.equal(status, 422);
  assert.ok(body.details.student_name && body.details.email && body.details.phone && body.details.guardian_name);
});

test('rejeita data que não corresponde ao dia do horário', async () => {
  const wrong = new Date(`${slot.date}T00:00:00Z`);
  wrong.setUTCDate(wrong.getUTCDate() + 1);
  const { status } = await api('/bookings', { method: 'POST', body: { ...person(0), schedule_id: slot.schedule_id, date: wrong.toISOString().slice(0, 10) } });
  assert.equal(status, 422);
});

let bookingCode;
test('agenda até lotar e depois recusa', async () => {
  const results = await Promise.all(Array.from({ length: 7 }, (_, i) =>
    api('/bookings', { method: 'POST', body: { ...person(i + 1), schedule_id: slot.schedule_id, date: slot.date } })));
  const ok = results.filter((r) => r.status === 201);
  assert.equal(ok.length, 5, 'somente 5 vagas devem ser aceitas, mesmo com pedidos simultâneos');
  assert.ok(results.filter((r) => r.status === 409).length === 2);
  bookingCode = ok[0].body.code;
  const { body } = await api(`/courses/robotica-arduino/availability?from=${slot.date}&to=${slot.date}`);
  assert.equal(body.slots.find((s) => s.schedule_id === slot.schedule_id).remaining, 0);
});

test('painel exige login', async () => {
  assert.equal((await api('/admin/dashboard')).status, 401);
  assert.equal((await api('/admin/login', { method: 'POST', body: { email: 'admin@teste.com', password: 'errada' } })).status, 401);
  const { status, body } = await api('/admin/login', { method: 'POST', body: { email: 'admin@teste.com', password: 'senha-de-teste' } });
  assert.equal(status, 200);
  token = body.token;
});

test('dashboard e filtros', async () => {
  const { body } = await api('/admin/dashboard', { auth: true });
  assert.equal(body.totals.pendentes, 5);
  assert.equal(body.by_course.find((c) => c.name === 'Robótica Arduino').total, 5);
  const list = await api(`/admin/bookings?q=${bookingCode}`, { auth: true });
  assert.equal(list.body.total, 1);
  const none = await api('/admin/bookings?status=confirmado', { auth: true });
  assert.equal(none.body.total, 0);
});

test('confirmar, lembrete e cancelar liberam a vaga', async () => {
  const { body: { items: [b] } } = await api(`/admin/bookings?q=${bookingCode}`, { auth: true });
  let r = await api(`/admin/bookings/${b.id}/status`, { method: 'PATCH', auth: true, body: { status: 'confirmado' } });
  assert.equal(r.body.booking.status, 'confirmado');
  r = await api(`/admin/bookings/${b.id}/reminder`, { method: 'POST', auth: true });
  assert.equal(r.body.booking.reminder_count, 1);
  r = await api(`/admin/bookings/${b.id}/status`, { method: 'PATCH', auth: true, body: { status: 'cancelado' } });
  assert.equal(r.body.booking.status, 'cancelado');
  assert.equal((await api(`/admin/bookings/${b.id}/reminder`, { method: 'POST', auth: true })).status, 422);
  const { body } = await api(`/courses/robotica-arduino/availability?from=${slot.date}&to=${slot.date}`);
  assert.equal(body.slots.find((s) => s.schedule_id === slot.schedule_id).remaining, 1);
});

test('CRUD de horários e datas bloqueadas', async () => {
  const courses = (await api('/admin/courses', { auth: true })).body;
  const course = courses.find((c) => c.slug === 'games-3d');
  const bad = await api('/admin/schedules', { method: 'POST', auth: true, body: { course_id: course.id, weekday: 2, start_time: '10:00', end_time: '09:00', capacity: 4 } });
  assert.equal(bad.status, 422);
  const created = await api('/admin/schedules', { method: 'POST', auth: true, body: { course_id: course.id, weekday: 2, start_time: '09:00', end_time: '10:00', capacity: 4 } });
  assert.equal(created.status, 201);
  const overlap = await api('/admin/schedules', { method: 'POST', auth: true, body: { course_id: course.id, weekday: 2, start_time: '09:30', end_time: '10:30', capacity: 4 } });
  assert.equal(overlap.status, 409);
  const upd = await api(`/admin/schedules/${created.body.id}`, { method: 'PUT', auth: true, body: { course_id: course.id, weekday: 3, start_time: '09:00', end_time: '10:00', capacity: 10 } });
  assert.equal(upd.status, 200);
  const list = (await api('/admin/schedules', { auth: true })).body;
  assert.equal(list.find((s) => s.id === created.body.id).capacity, 10);

  // Bloquear uma data remove as vagas dela
  const before = (await api('/courses/games-3d/availability')).body.slots;
  const date = before.find((s) => s.schedule_id === created.body.id).date;
  await api('/admin/blocked-dates', { method: 'POST', auth: true, body: { date, reason: 'Feriado' } });
  const afterBlock = (await api('/courses/games-3d/availability')).body.slots;
  assert.ok(!afterBlock.some((s) => s.date === date));
  await api(`/admin/blocked-dates/${date}`, { method: 'DELETE', auth: true });

  assert.equal((await api(`/admin/schedules/${created.body.id}`, { method: 'DELETE', auth: true })).status, 200);
});

test('remover horário mantém os agendamentos já feitos', async () => {
  await api(`/admin/schedules/${slot.schedule_id}`, { method: 'DELETE', auth: true });
  const { body } = await api('/admin/bookings?status=agendado', { auth: true });
  assert.equal(body.total, 4);
  assert.equal(body.items[0].schedule_id, null);
});
