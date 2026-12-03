import { useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { formatLongDate, whatsappLink } from '../../lib/format.js';
import Modal from '../../components/Modal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useToast } from '../../components/Toasts.jsx';

const ACTIONS = {
  confirmado: { title: 'Confirmar agendamento', button: 'Confirmar', cls: 'btn-success', icon: 'bi-check-lg', mail: 'Enviar e-mail avisando que a aula está confirmada' },
  cancelado: { title: 'Cancelar agendamento', button: 'Cancelar agendamento', cls: 'btn-danger', icon: 'bi-x-lg', mail: 'Enviar e-mail avisando o cancelamento' },
  agendado: { title: 'Voltar para "agendado"', button: 'Reabrir', cls: 'btn-warning', icon: 'bi-arrow-counterclockwise' },
};

export function reminderText(b) {
  return `Olá, ${b.guardian_name}! Aqui é da Código Kid Fortaleza. Passando para lembrar da aula experimental de ${b.course_name} `
    + `de ${b.student_name}: ${formatLongDate(b.class_date)}, das ${b.start_time} às ${b.end_time}. Até lá! 😊`;
}

/** Botões de ação rápida de um agendamento + diálogo de confirmação. */
export default function BookingActions({ booking: b, onChanged, compact = false }) {
  const notify = useToast();
  const [pending, setPending] = useState(null); // status a aplicar
  const [notifyMail, setNotifyMail] = useState(true);
  const [busy, setBusy] = useState(false);

  const changeStatus = async () => {
    setBusy(true);
    try {
      const r = await adminApi(`/bookings/${b.id}/status`, { method: 'PATCH', body: { status: pending, notify: notifyMail } });
      const msg = pending === 'confirmado' ? 'Agendamento confirmado.' : pending === 'cancelado' ? 'Agendamento cancelado.' : 'Agendamento reaberto.';
      notify(r.email_sent === false ? `${msg} ${r.email_error}` : `${msg}${r.email_sent ? ' E-mail enviado ao responsável.' : ''}`, r.email_sent === false ? 'warning' : 'success');
      setPending(null);
      onChanged?.(r.booking);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const sendReminder = async () => {
    setBusy(true);
    try {
      const r = await adminApi(`/bookings/${b.id}/reminder`, { method: 'POST' });
      notify(`Lembrete enviado para ${b.email}.`);
      onChanged?.(r.booking);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const size = compact ? 'btn-sm' : 'btn-sm';
  const a = pending && ACTIONS[pending];

  return (
    <>
      <div className="btn-group table-actions" role="group" aria-label={`Ações para ${b.student_name}`}>
        {b.status === 'agendado' && (
          <button type="button" className={`btn ${size} btn-success`} disabled={busy} onClick={() => setPending('confirmado')} title="Confirmar">
            <i className="bi bi-check-lg" />{!compact && <span className="d-none d-xl-inline ms-1">Confirmar</span>}
          </button>
        )}
        {b.status !== 'cancelado' && (
          <>
            <button type="button" className={`btn ${size} btn-info text-white`} disabled={busy} onClick={sendReminder} title="Enviar lembrete por e-mail">
              <i className="bi bi-envelope" />{!compact && <span className="d-none d-xl-inline ms-1">Lembrete</span>}
            </button>
            <a className={`btn ${size} btn-outline-success`} href={whatsappLink(b.phone, reminderText(b))} target="_blank" rel="noreferrer" title="Enviar lembrete pelo WhatsApp">
              <i className="bi bi-whatsapp" />
            </a>
            <button type="button" className={`btn ${size} btn-outline-danger`} disabled={busy} onClick={() => setPending('cancelado')} title="Cancelar">
              <i className="bi bi-x-lg" />{!compact && <span className="d-none d-xl-inline ms-1">Cancelar</span>}
            </button>
          </>
        )}
        {b.status === 'cancelado' && (
          <button type="button" className={`btn ${size} btn-outline-secondary`} disabled={busy} onClick={() => setPending('agendado')} title="Reabrir agendamento">
            <i className="bi bi-arrow-counterclockwise" />{!compact && <span className="ms-1">Reabrir</span>}
          </button>
        )}
      </div>

      {a && (
        <Modal title={a.title} onClose={() => setPending(null)}
          footer={<>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setPending(null)}>Voltar</button>
            <button type="button" className={`btn ${a.cls}`} onClick={changeStatus} disabled={busy}><i className={`bi ${a.icon} me-1`} />{a.button}</button>
          </>}>
          <dl className="row mb-3">
            <dt className="col-4">Aluno</dt><dd className="col-8">{b.student_name}</dd>
            <dt className="col-4">Curso</dt><dd className="col-8">{b.course_name}</dd>
            <dt className="col-4">Data</dt><dd className="col-8">{formatLongDate(b.class_date, true)}, {b.start_time}</dd>
            <dt className="col-4">Status atual</dt><dd className="col-8"><StatusBadge status={b.status} /></dd>
          </dl>
          {a.mail && (
            <div className="form-check">
              <input className="form-check-input" type="checkbox" id={`notify-${b.id}`} checked={notifyMail} onChange={(e) => setNotifyMail(e.target.checked)} />
              <label className="form-check-label" htmlFor={`notify-${b.id}`}>{a.mail} ({b.email})</label>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
