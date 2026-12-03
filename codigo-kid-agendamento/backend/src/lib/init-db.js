import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { config } from '../config.js';
import { COURSES, SAMPLE_SCHEDULES } from '../data/courses.js';

/**
 * Cria as tabelas, sincroniza o conteúdo dos cursos e, na primeira execução,
 * cadastra horários de exemplo e o usuário administrador.
 */
export async function initDb({ log = console.log } = {}) {
  const schema = await fs.readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);

  const { rows: [{ count }] } = await pool.query('SELECT count(*)::int AS count FROM courses');
  const firstRun = count === 0;

  for (const c of COURSES) {
    await pool.query(
      `INSERT INTO courses (slug, name, category, short_description, description, age_min, age_max,
                            duration_minutes, topics, icon, color, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name, category = EXCLUDED.category,
         short_description = EXCLUDED.short_description, description = EXCLUDED.description,
         age_min = EXCLUDED.age_min, age_max = EXCLUDED.age_max,
         duration_minutes = EXCLUDED.duration_minutes, topics = EXCLUDED.topics,
         icon = EXCLUDED.icon, color = EXCLUDED.color, sort_order = EXCLUDED.sort_order`,
      [c.slug, c.name, c.category, c.short_description, c.description, c.age_min, c.age_max,
        c.duration_minutes, c.topics, c.icon, c.color, c.sort_order],
    );
  }

  if (firstRun && process.env.SEED_SAMPLE_SCHEDULES !== 'false') {
    for (const [slug, list] of Object.entries(SAMPLE_SCHEDULES)) {
      for (const s of list) {
        await pool.query(
          `INSERT INTO schedules (course_id, weekday, start_time, end_time, capacity)
           SELECT id, $2, $3, $4, $5 FROM courses WHERE slug = $1`,
          [slug, s.weekday, s.start, s.end, s.capacity],
        );
      }
    }
    log('[db] Horários de exemplo cadastrados.');
  }

  const { rows: [{ users }] } = await pool.query('SELECT count(*)::int AS users FROM users');
  if (users === 0) {
    const hash = await bcrypt.hash(config.admin.password, 10);
    await pool.query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
      [config.admin.name, config.admin.email.toLowerCase(), hash]);
    log(`[db] Usuário administrador criado: ${config.admin.email}`);
  }
}
