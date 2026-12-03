import { useMemo, useState } from 'react';
import { MONTHS, WEEKDAYS_SHORT, parseISO, toISO } from '../lib/format.js';

/**
 * Calendário mensal. Só os dias com vagas (definidos pelos horários do painel)
 * podem ser clicados.
 */
export default function Calendar({ slots, window: win, selected, onSelect, today }) {
  const byDate = useMemo(() => {
    const map = new Map();
    for (const s of slots) {
      const e = map.get(s.date) || { remaining: 0, total: 0 };
      e.remaining += s.remaining;
      e.total += 1;
      map.set(s.date, e);
    }
    return map;
  }, [slots]);

  const firstAvailable = slots.find((s) => s.remaining > 0)?.date || win.first;
  const start = parseISO(selected || firstAvailable);
  const [view, setView] = useState({ y: start.y, m: start.m });

  const min = parseISO(win.first);
  const max = parseISO(win.last);
  const canPrev = view.y > min.y || (view.y === min.y && view.m > min.m);
  const canNext = view.y < max.y || (view.y === max.y && view.m < max.m);
  const move = (delta) => setView(({ y, m }) => {
    const d = new Date(Date.UTC(y, m + delta, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });

  const firstWeekday = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toISO(view.y, view.m, d));

  return (
    <div className="ck-calendar">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <button type="button" className="btn btn-light" onClick={() => move(-1)} disabled={!canPrev} aria-label="Mês anterior">
          <i className="bi bi-chevron-left" />
        </button>
        <h5 className="mb-0 fw-bold" aria-live="polite">{MONTHS[view.m]} {view.y}</h5>
        <button type="button" className="btn btn-light" onClick={() => move(1)} disabled={!canNext} aria-label="Próximo mês">
          <i className="bi bi-chevron-right" />
        </button>
      </div>
      <div className="cal-grid" role="grid">
        {WEEKDAYS_SHORT.map((w) => <div key={w} className="cal-weekday">{w}</div>)}
        {cells.map((iso, i) => {
          if (!iso) return <div key={`e${i}`} />;
          const info = byDate.get(iso);
          const available = info && info.remaining > 0;
          const full = info && info.remaining === 0;
          const cls = ['cal-day', available && 'available', full && 'full', selected === iso && 'selected', today === iso && 'today']
            .filter(Boolean).join(' ');
          const day = Number(iso.slice(8));
          return (
            <button
              key={iso}
              type="button"
              className={cls}
              disabled={!available}
              onClick={() => onSelect(iso)}
              aria-pressed={selected === iso}
              aria-label={`${day} de ${MONTHS[view.m]}${available ? `, ${info.remaining} vagas` : full ? ', lotado' : ', sem aula'}`}
            >
              {day}
              {available && <span className="cal-badge">{info.remaining}<span className="d-none d-sm-inline"> {info.remaining === 1 ? 'vaga' : 'vagas'}</span></span>}
              {full && <span className="cal-badge">lotado</span>}
            </button>
          );
        })}
      </div>
      <div className="cal-legend d-flex flex-wrap gap-3 small text-secondary mt-3">
        <span className="l-available">Com vagas</span>
        <span className="l-full">Lotado</span>
        <span className="l-selected">Selecionado</span>
      </div>
    </div>
  );
}
