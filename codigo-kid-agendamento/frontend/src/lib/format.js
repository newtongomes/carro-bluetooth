export const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const CATEGORY = {
  robotica: { label: 'Robótica', icon: 'bi-robot', color: '#BF2131' },
  games: { label: 'Desenvolvimento de Games', icon: 'bi-controller', color: '#3EA9CE' },
};

export const STATUS = {
  agendado: { label: 'Agendado', badge: 'text-bg-warning', icon: 'bi-hourglass-split' },
  confirmado: { label: 'Confirmado', badge: 'text-bg-success', icon: 'bi-check-circle-fill' },
  cancelado: { label: 'Cancelado', badge: 'text-bg-danger', icon: 'bi-x-circle-fill' },
};

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const parseISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m: m - 1, d }; };
export const weekdayOf = (iso) => { const { y, m, d } = parseISO(iso); return new Date(Date.UTC(y, m, d)).getUTCDay(); };

/** 12/12/2026 */
export const formatDate = (iso) => { const { y, m, d } = parseISO(iso); return `${pad(d)}/${pad(m + 1)}/${y}`; };
/** sábado, 12 de dezembro */
export const formatLongDate = (iso, withYear = false) => {
  const { y, m, d } = parseISO(iso);
  return `${WEEKDAYS[weekdayOf(iso)]}, ${d} de ${MONTHS[m].toLowerCase()}${withYear ? ` de ${y}` : ''}`;
};
export const formatDateTime = (ts) => new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const ageRange = (c) => `${c.age_min} a ${c.age_max} anos`;
export const duration = (min) => (min % 60 === 0 ? `${min / 60}h` : min > 60 ? `${Math.floor(min / 60)}h${pad(min % 60)}` : `${min} min`);

/** Máscara de telefone: (85) 99999-9999 */
export function maskPhone(value) {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Link do WhatsApp para um telefone brasileiro, com mensagem pronta */
export function whatsappLink(phone, text) {
  let d = String(phone).replace(/\D/g, '');
  if (d.length <= 11) d = `55${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

/** Link "Adicionar ao Google Agenda" */
export function googleCalendarLink({ title, date, start, end, details, location }) {
  const stamp = (t) => `${date.replace(/-/g, '')}T${t.replace(':', '')}00`;
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, details, location, ctz: 'America/Fortaleza',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** true para cores claras (texto escuro por cima) */
export function isLightColor(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}
