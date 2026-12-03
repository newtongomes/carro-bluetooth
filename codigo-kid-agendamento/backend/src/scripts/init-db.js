import { initDb } from '../lib/init-db.js';
import { pool } from '../db.js';

await initDb();
console.log('Banco de dados pronto.');
await pool.end();
