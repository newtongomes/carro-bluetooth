import fs from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { formatLongDate, hhmm } from './dates.js';

const OUTBOX = path.resolve(new URL('../../outbox', import.meta.url).pathname);
const TZ_OFFSET = process.env.TZ_OFFSET || '-03:00'; // Fortaleza: UTC-3 o ano todo

let transporter = null;
if (config.smtp.host) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
}

export const mailEnabled = () => Boolean(transporter);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toICSDate(date, time) {
  const d = new Date(`${date}T${hhmm(time)}:00${TZ_OFFSET}`);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function buildICS(b, { cancel = false } = {}) {
  const s = config.school;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Codigo Kid Fortaleza//Agendamento//PT-BR',
    `METHOD:${cancel ? 'CANCEL' : 'PUBLISH'}`, 'BEGIN:VEVENT',
    `UID:agendamento-${b.code}@codigokid`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART:${toICSDate(b.class_date, b.start_time)}`,
    `DTEND:${toICSDate(b.class_date, b.end_time)}`,
    `SUMMARY:Aula experimental - ${b.course_name}`,
    `DESCRIPTION:Aluno: ${b.student_name}\\nCódigo do agendamento: ${b.code}`,
    `LOCATION:${s.name} - ${s.address}`,
    `STATUS:${cancel ? 'CANCELLED' : 'CONFIRMED'}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete da aula experimental', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

function layout({ title, intro, booking, footerNote, accent = '#F1CB0B' }) {
  const s = config.school;
  const row = (label, value) =>
    `<tr><td style="padding:8px 12px;color:#848484;font-size:14px;white-space:nowrap">${label}</td>` +
    `<td style="padding:8px 12px;font-size:15px;color:#2b2b2b;font-weight:600">${value}</td></tr>`;
  const details = booking
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;background:#fafafa;border-radius:8px;margin:20px 0">
        ${row('Curso', esc(booking.course_name))}
        ${row('Data', esc(formatLongDate(booking.class_date)))}
        ${row('Horário', `${hhmm(booking.start_time)} às ${hhmm(booking.end_time)}`)}
        ${row('Aluno(a)', esc(booking.student_name))}
        ${row('Responsável', esc(booking.guardian_name))}
        ${row('WhatsApp', esc(booking.phone))}
        ${row('Código', `<span style="font-family:monospace">${esc(booking.code)}</span>`)}
        ${row('Local', esc(`${s.name} - ${s.address}`))}
      </table>`
    : '';
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f2f2f2;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f2f2;padding:24px 0"><tr><td align="center">
    <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden">
      <tr><td style="background:#F1CB0B;padding:20px 28px;font-size:22px;font-weight:bold;color:#2b2b2b">
        &lt;/&gt; Código Kid <span style="color:#5f5f5f;font-weight:normal">Fortaleza</span></td></tr>
      <tr><td style="height:6px;background:${accent}"></td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 12px;font-size:22px;color:#2b2b2b">${title}</h1>
        <p style="margin:0;font-size:15px;line-height:1.6;color:#444">${intro}</p>
        ${details}
        ${footerNote ? `<p style="margin:0;font-size:14px;line-height:1.6;color:#444">${footerNote}</p>` : ''}
      </td></tr>
      <tr><td style="background:#848484;color:#fff;padding:16px 28px;font-size:13px;line-height:1.5">
        ${esc(s.name)} · ${esc(s.address)}<br>Telefone/WhatsApp: ${esc(s.phone)} · ${esc(s.email)}
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

const TEMPLATES = {
  confirmation: (b) => ({
    subject: `Aula experimental agendada: ${b.course_name}`,
    html: layout({
      title: 'Agendamento recebido! 🎉',
      intro: `Olá, ${esc(b.guardian_name)}! Recebemos o agendamento da aula experimental de <b>${esc(b.student_name)}</b>. Guarde este e-mail: ele tem todos os detalhes da aula.`,
      booking: b,
      footerNote: 'Chegue com 10 minutos de antecedência. Se não puder comparecer, avise a gente pelo WhatsApp para liberar a vaga. O arquivo em anexo adiciona a aula à sua agenda.',
    }),
  }),
  reminder: (b) => ({
    subject: `Lembrete: aula experimental de ${b.course_name}`,
    html: layout({
      title: 'Lembrete da aula experimental ⏰',
      intro: `Olá, ${esc(b.guardian_name)}! Passando para lembrar da aula experimental de <b>${esc(b.student_name)}</b>.`,
      booking: b,
      footerNote: 'Estamos esperando vocês! Qualquer dúvida, responda este e-mail ou fale com a gente pelo WhatsApp.',
      accent: '#3EA9CE',
    }),
  }),
  confirmed: (b) => ({
    subject: `Aula experimental confirmada: ${b.course_name}`,
    html: layout({
      title: 'Aula confirmada ✅',
      intro: `Olá, ${esc(b.guardian_name)}! A aula experimental de <b>${esc(b.student_name)}</b> está confirmada.`,
      booking: b,
      footerNote: 'Chegue com 10 minutos de antecedência. Até lá!',
      accent: '#93C93D',
    }),
  }),
  cancelled: (b) => ({
    subject: `Aula experimental cancelada: ${b.course_name}`,
    html: layout({
      title: 'Agendamento cancelado',
      intro: `Olá, ${esc(b.guardian_name)}. O agendamento da aula experimental de <b>${esc(b.student_name)}</b> foi cancelado. Se quiser escolher outra data, é só acessar <a href="${esc(config.publicSiteUrl)}/agendar">nosso site</a>.`,
      booking: b,
      accent: '#BF2131',
    }),
  }),
};

/**
 * Envia um e-mail de agendamento. Sem SMTP configurado, o e-mail é salvo
 * em backend/outbox/ para conferência (modo de desenvolvimento).
 */
export async function sendBookingEmail(kind, booking) {
  const { subject, html } = TEMPLATES[kind](booking);
  const ics = buildICS(booking, { cancel: kind === 'cancelled' });
  const message = {
    from: config.smtp.from,
    to: booking.email,
    replyTo: config.school.email,
    subject,
    html,
    attachments: [{ filename: 'aula-experimental.ics', content: ics, contentType: 'text/calendar; charset=utf-8' }],
  };

  if (transporter) {
    await transporter.sendMail(message);
    return { delivered: true };
  }

  await fs.mkdir(OUTBOX, { recursive: true });
  const file = path.join(OUTBOX, `${Date.now()}-${kind}-${booking.code}.html`);
  await fs.writeFile(file, `<!-- Para: ${booking.email} | Assunto: ${subject} -->\n${html}`);
  console.log(`[mail] SMTP não configurado. E-mail "${subject}" para ${booking.email} salvo em ${file}`);
  return { delivered: false, preview: file };
}
