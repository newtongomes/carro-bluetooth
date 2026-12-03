import 'dotenv/config';
import crypto from 'node:crypto';

const env = process.env;

let jwtSecret = env.JWT_SECRET;
if (!jwtSecret) {
  if (env.NODE_ENV === 'production') {
    throw new Error('Defina JWT_SECRET no arquivo .env antes de rodar em produção.');
  }
  jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[config] JWT_SECRET não definido: usando um segredo temporário (os logins expiram ao reiniciar).');
}

export const config = {
  port: Number(env.PORT || 3001),
  databaseUrl: env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/codigokid',
  jwtSecret,
  timezone: env.TZ_ESCOLA || 'America/Fortaleza',
  // Antecedência mínima e janela máxima para agendar (em dias)
  minDaysAhead: Number(env.MIN_DAYS_AHEAD ?? 1),
  maxDaysAhead: Number(env.MAX_DAYS_AHEAD ?? 60),
  corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
  publicSiteUrl: env.PUBLIC_SITE_URL || 'http://localhost:5173',
  school: {
    name: env.SCHOOL_NAME || 'Código Kid Fortaleza',
    address: env.SCHOOL_ADDRESS || 'Fortaleza - CE',
    phone: env.SCHOOL_PHONE || '(85) 90000-0000',
    whatsapp: env.SCHOOL_WHATSAPP || '5585900000000',
    email: env.SCHOOL_EMAIL || 'contato@codigokid.com.br',
  },
  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT || 587),
    secure: env.SMTP_SECURE === 'true',
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.MAIL_FROM || 'Código Kid Fortaleza <nao-responda@codigokid.com.br>',
  },
  admin: {
    name: env.ADMIN_NAME || 'Administrador',
    email: env.ADMIN_EMAIL || 'admin@codigokid.com.br',
    password: env.ADMIN_PASSWORD || 'codigokid123',
  },
};
