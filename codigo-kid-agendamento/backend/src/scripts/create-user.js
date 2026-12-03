// Uso: npm run create-user -- "Nome" email@escola.com senha
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) {
  console.error('Uso: npm run create-user -- "Nome" email@escola.com senha (mínimo 8 caracteres)');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 10);
await pool.query(
  `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
   ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
  [name, email.toLowerCase(), hash],
);
console.log(`Usuário ${email} salvo.`);
await pool.end();
