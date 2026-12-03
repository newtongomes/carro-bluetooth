import { useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { WEEKDAYS, formatDate, formatLongDate } from '../../lib/format.js';
import Loading, { ErrorBox } from '../../components/Loading.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { PageHeader } from './AdminLayout.jsx';

const EMPTY = { course_id: '', weekday: '6', start_time: '09:00', end_time: '10:00', capacity: 6, active: true };

export default function Schedules() {
  const notify = useToast();
  const courses = useFetch(() => adminApi('/courses'));
  const schedules = useFetch(() => adminApi('/schedules'));
  const [courseFilter, setCourseFilter] = useState('');
  const [editing, setEditing] = useState(null); // objeto do formulário
  const [removing, setRemoving] = useState(null);

  const toggleActive = async (s) => {
    try {
      await adminApi(`/schedules/${s.id}`, { method: 'PUT', body: { ...s, active: !s.active } });
      notify(s.active ? 'Horário pausado: ele não aparece mais no site.' : 'Horário reativado.');
      schedules.reload();
    } catch (err) { notify(err.message, 'danger'); }
  };

  const remove = async () => {
    try {
      await adminApi(`/schedules/${removing.id}`, { method: 'DELETE' });
      notify('Horário removido.');
      setRemoving(null);
      schedules.reload();
    } catch (err) { notify(err.message, 'danger'); }
  };

  const visible = (schedules.data || []).filter((s) => !courseFilter || String(s.course_id) === courseFilter);
  const grouped = (courses.data || [])
    .map((c) => ({ course: c, items: visible.filter((s) => s.course_id === c.id) }))
    .filter((g) => !courseFilter || String(g.course.id) === courseFilter);

  return (
    <>
      <PageHeader title="Horários" icon="bi-clock-history">
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY, course_id: courseFilter })}>
          <i className="bi bi-plus-lg me-1" />Adicionar horário
        </button>
      </PageHeader>
      <div className="app-content">
        <div className="container-fluid">
          <div className="callout callout-info mb-3">
            <p className="mb-0">Cada horário se repete toda semana no dia escolhido. O site mostra as próximas datas desse dia como disponíveis até completar a capacidade.
              Pause um horário para escondê-lo sem apagar, ou bloqueie datas específicas (feriados, recesso) no quadro ao lado.</p>
          </div>

          {(courses.error || schedules.error) && <ErrorBox error={courses.error || schedules.error} onRetry={() => { courses.reload(); schedules.reload(); }} />}
          {(courses.loading || schedules.loading) && !schedules.data && <Loading />}

          {courses.data && schedules.data && (
            <div className="row">
              <div className="col-xl-8">
                <div className="mb-3">
                  <select className="form-select w-auto" aria-label="Filtrar por curso" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                    <option value="">Todos os cursos</option>
                    {courses.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                {grouped.map(({ course, items }) => (
                  <div className="card mb-3" key={course.id} style={{ borderTop: `4px solid ${course.color}` }}>
                    <div className="card-header d-flex align-items-center">
                      <h3 className="card-title fw-bold mb-0"><i className={`bi ${course.icon} me-2`} />{course.name}</h3>
                      <button type="button" className="btn btn-sm btn-outline-secondary ms-auto" onClick={() => setEditing({ ...EMPTY, course_id: String(course.id) })}>
                        <i className="bi bi-plus-lg" /><span className="d-none d-sm-inline ms-1">Horário</span>
                      </button>
                    </div>
                    <div className="card-body p-0">
                      {items.length === 0 ? <p className="p-3 mb-0 text-secondary small">Nenhum horário cadastrado. Este curso não aparece como disponível no site.</p> : (
                        <div className="table-responsive">
                          <table className="table align-middle mb-0">
                            <thead><tr><th>Dia</th><th>Horário</th><th className="text-center">Capacidade</th><th className="text-center">Agendados<br /><small className="fw-normal text-secondary">próximas aulas</small></th><th>Ativo</th><th className="text-end">Ações</th></tr></thead>
                            <tbody>
                              {items.map((s) => (
                                <tr key={s.id} className={s.active ? '' : 'opacity-50'}>
                                  <td className="fw-semibold text-nowrap">{WEEKDAYS[s.weekday]}</td>
                                  <td className="text-nowrap">{s.start_time} às {s.end_time}</td>
                                  <td className="text-center">{s.capacity} alunos</td>
                                  <td className="text-center">{s.upcoming_bookings}</td>
                                  <td>
                                    <div className="form-check form-switch mb-0">
                                      <input className="form-check-input" type="checkbox" role="switch" checked={s.active} onChange={() => toggleActive(s)}
                                        aria-label={`${s.active ? 'Pausar' : 'Ativar'} horário de ${WEEKDAYS[s.weekday]} ${s.start_time}`} />
                                    </div>
                                  </td>
                                  <td className="text-end text-nowrap">
                                    <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => setEditing({ ...s, course_id: String(s.course_id), weekday: String(s.weekday) })} title="Editar">
                                      <i className="bi bi-pencil" />
                                    </button>
                                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setRemoving(s)} title="Remover"><i className="bi bi-trash" /></button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="col-xl-4"><BlockedDates /></div>
            </div>
          )}
        </div>
      </div>

      {editing && courses.data && (
        <ScheduleForm initial={editing} courses={courses.data} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); schedules.reload(); }} />
      )}

      {removing && (
        <Modal title="Remover horário" onClose={() => setRemoving(null)}
          footer={<>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setRemoving(null)}>Voltar</button>
            <button type="button" className="btn btn-danger" onClick={remove}><i className="bi bi-trash me-1" />Remover</button>
          </>}>
          <p>Remover o horário de <b>{removing.course_name}</b> às <b>{WEEKDAYS[removing.weekday].toLowerCase()}, {removing.start_time}–{removing.end_time}</b>?</p>
          {removing.upcoming_bookings > 0 ? (
            <div className="alert alert-warning mb-0">
              <i className="bi bi-exclamation-triangle-fill me-1" />
              Há <b>{removing.upcoming_bookings}</b> agendamento(s) futuro(s) nesse horário. Eles continuarão na lista de agendamentos;
              avise as famílias ou cancele-os, se for o caso. Se quiser só parar de receber novos agendamentos, pause o horário.
            </div>
          ) : <p className="text-secondary mb-0">Ele deixará de aparecer no site imediatamente.</p>}
        </Modal>
      )}
    </>
  );
}

function ScheduleForm({ initial, courses, onClose, onSaved }) {
  const notify = useToast();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(initial.id);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setErrors({});
    const body = { ...form, course_id: Number(form.course_id), weekday: Number(form.weekday), capacity: Number(form.capacity) };
    try {
      await adminApi(isEdit ? `/schedules/${initial.id}` : '/schedules', { method: isEdit ? 'PUT' : 'POST', body });
      notify(isEdit ? 'Horário atualizado.' : 'Horário adicionado.');
      onSaved();
    } catch (err) {
      setError(err.message);
      if (err.details) setErrors(err.details);
    } finally {
      setSaving(false);
    }
  };

  const invalid = (n) => (errors[n] ? 'is-invalid' : '');
  const feedback = (n) => errors[n] && <div className="invalid-feedback">{errors[n]}</div>;

  return (
    <Modal title={isEdit ? 'Editar horário' : 'Adicionar horário'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="mb-3">
          <label className="form-label fw-semibold" htmlFor="s-course">Curso</label>
          <select id="s-course" className={`form-select ${invalid('course_id')}`} value={form.course_id} onChange={set('course_id')} required>
            <option value="">Escolha...</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {feedback('course_id')}
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold" htmlFor="s-weekday">Dia da semana</label>
          <select id="s-weekday" className={`form-select ${invalid('weekday')}`} value={form.weekday} onChange={set('weekday')}>
            {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
          </select>
          {feedback('weekday')}
        </div>
        <div className="row g-3 mb-3">
          <div className="col-6">
            <label className="form-label fw-semibold" htmlFor="s-start">Início</label>
            <input id="s-start" type="time" className={`form-control ${invalid('start_time')}`} value={form.start_time} onChange={set('start_time')} required />
            {feedback('start_time')}
          </div>
          <div className="col-6">
            <label className="form-label fw-semibold" htmlFor="s-end">Fim</label>
            <input id="s-end" type="time" className={`form-control ${invalid('end_time')}`} value={form.end_time} onChange={set('end_time')} required />
            {feedback('end_time')}
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold" htmlFor="s-cap">Capacidade (alunos por aula experimental)</label>
          <input id="s-cap" type="number" min="1" max="100" className={`form-control ${invalid('capacity')}`} value={form.capacity} onChange={set('capacity')} required />
          {feedback('capacity')}
        </div>
        <div className="form-check form-switch mb-3">
          <input className="form-check-input" type="checkbox" role="switch" id="s-active" checked={form.active} onChange={set('active')} />
          <label className="form-check-label" htmlFor="s-active">Disponível para agendamento no site</label>
        </div>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

function BlockedDates() {
  const notify = useToast();
  const list = useFetch(() => adminApi('/blocked-dates'));
  const [form, setForm] = useState({ date: '', reason: '' });

  const add = async (e) => {
    e.preventDefault();
    try {
      await adminApi('/blocked-dates', { method: 'POST', body: form });
      notify(`Dia ${formatDate(form.date)} bloqueado.`);
      setForm({ date: '', reason: '' });
      list.reload();
    } catch (err) { notify(err.message, 'danger'); }
  };
  const remove = async (date) => {
    try {
      await adminApi(`/blocked-dates/${date}`, { method: 'DELETE' });
      list.reload();
    } catch (err) { notify(err.message, 'danger'); }
  };

  return (
    <div className="card card-outline card-danger">
      <div className="card-header"><h3 className="card-title fw-bold mb-0"><i className="bi bi-calendar-x me-2" />Datas sem aula</h3></div>
      <div className="card-body">
        <p className="small text-secondary">Feriados e recessos: nenhum horário fica disponível nesses dias.</p>
        <form onSubmit={add} className="row g-2 mb-3">
          <div className="col-12 col-sm-5 col-xl-12 col-xxl-5">
            <input type="date" className="form-control" aria-label="Data" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="col">
            <input className="form-control" placeholder="Motivo (opcional)" aria-label="Motivo" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="col-auto"><button className="btn btn-danger" type="submit" aria-label="Bloquear data"><i className="bi bi-plus-lg" /></button></div>
        </form>
        {list.loading && !list.data && <Loading />}
        {list.data?.length === 0 && <p className="small text-secondary mb-0">Nenhuma data bloqueada.</p>}
        <ul className="list-group">
          {list.data?.map((d) => (
            <li key={d.date} className="list-group-item d-flex align-items-center">
              <div className="flex-grow-1">
                <div className="fw-semibold">{formatLongDate(d.date, true)}</div>
                {d.reason && <small className="text-secondary">{d.reason}</small>}
              </div>
              <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => remove(d.date)} aria-label="Desbloquear"><i className="bi bi-x-lg" /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
