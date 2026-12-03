import { query } from '../db.js';
import { addDays, bookingWindow, hhmm, weekdayOf } from './dates.js';

/**
 * Lista as vagas de um curso entre duas datas (limitadas à janela de agendamento).
 * Retorna [{ date, schedule_id, start, end, capacity, booked, remaining }].
 */
export async function getAvailability(courseId, { from, to } = {}) {
  const win = bookingWindow();
  const start = from && from > win.first ? from : win.first;
  const end = to && to < win.last ? to : win.last;
  if (start > end) return [];

  const [{ rows: schedules }, { rows: counts }, { rows: blocked }] = await Promise.all([
    query('SELECT id, weekday, start_time, end_time, capacity FROM schedules WHERE course_id = $1 AND active ORDER BY start_time', [courseId]),
    query(
      `SELECT schedule_id, class_date, count(*)::int AS n FROM bookings
       WHERE course_id = $1 AND status <> 'cancelado' AND class_date BETWEEN $2 AND $3
       GROUP BY schedule_id, class_date`,
      [courseId, start, end],
    ),
    query('SELECT date FROM blocked_dates WHERE date BETWEEN $1 AND $2', [start, end]),
  ]);

  const booked = new Map(counts.map((c) => [`${c.schedule_id}|${c.class_date}`, c.n]));
  const blockedSet = new Set(blocked.map((b) => b.date));
  const slots = [];

  for (let date = start; date <= end; date = addDays(date, 1)) {
    if (blockedSet.has(date)) continue;
    const wd = weekdayOf(date);
    for (const s of schedules) {
      if (s.weekday !== wd) continue;
      const n = booked.get(`${s.id}|${date}`) || 0;
      slots.push({
        date,
        schedule_id: s.id,
        start: hhmm(s.start_time),
        end: hhmm(s.end_time),
        capacity: s.capacity,
        booked: n,
        remaining: Math.max(s.capacity - n, 0),
      });
    }
  }
  return slots;
}
