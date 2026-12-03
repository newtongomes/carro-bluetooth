import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { STATUS, WEEKDAYS_SHORT, formatDate, formatDateTime, weekdayOf } from '../../lib/format.js';
import Loading, { ErrorBox } from '../../components/Loading.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import BookingActions from './BookingActions.jsx';
import { PageHeader } from './AdminLayout.jsx';

const FILTERS = ['course_id', 'status', 'date_from', 'date_to', 'q', 'sort'];

export default function Bookings() {
  const [params, setParams] = useSearchParams();
  const courses = useFetch(() => adminApi('/courses'));
  const query = params.toString();
  const list = useFetch(() => adminApi(`/bookings?${query}`), [query]);
  const [search, setSearch] = useState(params.get('q') || '');

  useEffect(() => { setSearch(params.get('q') || ''); }, [params]);

  const setFilter = (name, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    next.delete('page');
    setParams(next);
  };
  const clear = () => setParams({});
  const hasFilters = FILTERS.some((f) => params.get(f));

  const page = Number(params.get('page') || 1);
  const totalPages = list.data ? Math.max(Math.ceil(list.data.total / list.data.page_size), 1) : 1;
  const goPage = (p) => { const next = new URLSearchParams(params); next.set('page', p); setParams(next); };

  const replaceItem = (b) => list.setData({ ...list.data, items: list.data.items.map((x) => (x.id === b.id ? { ...x, ...b } : x)) });

  return (
    <>
      <PageHeader title="Agendamentos" icon="bi-calendar-check">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={list.reload}><i className="bi bi-arrow-clockwise me-1" />Atualizar</button>
      </PageHeader>
      <div className="app-content">
        <div className="container-fluid">
          <div className="card card-outline card-primary mb-3">
            <div className="card-body">
              <form className="row g-2 align-items-end" onSubmit={(e) => { e.preventDefault(); setFilter('q', search.trim()); }}>
                <div className="col-md-6 col-xl-3">
                  <label className="form-label small fw-bold" htmlFor="f-q">Buscar</label>
                  <div className="input-group">
                    <input id="f-q" className="form-control" placeholder="Nome, e-mail, telefone ou código" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <button className="btn btn-primary" type="submit" aria-label="Buscar"><i className="bi bi-search" /></button>
                  </div>
                </div>
                <div className="col-md-6 col-xl-3">
                  <label className="form-label small fw-bold" htmlFor="f-course">Curso</label>
                  <select id="f-course" className="form-select" value={params.get('course_id') || ''} onChange={(e) => setFilter('course_id', e.target.value)}>
                    <option value="">Todos os cursos</option>
                    {courses.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="col-6 col-md-4 col-xl-2">
                  <label className="form-label small fw-bold" htmlFor="f-status">Status</label>
                  <select id="f-status" className="form-select" value={params.get('status') || ''} onChange={(e) => setFilter('status', e.target.value)}>
                    <option value="">Todos</option>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div className="col-6 col-md-4 col-xl-2">
                  <label className="form-label small fw-bold" htmlFor="f-from">Aula a partir de</label>
                  <input id="f-from" type="date" className="form-control" value={params.get('date_from') || ''} onChange={(e) => setFilter('date_from', e.target.value)} />
                </div>
                <div className="col-6 col-md-4 col-xl-2">
                  <label className="form-label small fw-bold" htmlFor="f-to">Aula até</label>
                  <input id="f-to" type="date" className="form-control" value={params.get('date_to') || ''} onChange={(e) => setFilter('date_to', e.target.value)} />
                </div>
              </form>
              <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                <span className="small text-secondary">Ordenar por:</span>
                <div className="btn-group btn-group-sm" role="group">
                  <button type="button" className={`btn ${params.get('sort') !== 'created' ? 'btn-secondary' : 'btn-outline-secondary'}`} onClick={() => setFilter('sort', '')}>Data da aula</button>
                  <button type="button" className={`btn ${params.get('sort') === 'created' ? 'btn-secondary' : 'btn-outline-secondary'}`} onClick={() => setFilter('sort', 'created')}>Mais recentes</button>
                </div>
                {hasFilters && <button type="button" className="btn btn-sm btn-link text-danger ms-auto" onClick={clear}><i className="bi bi-x-circle me-1" />Limpar filtros</button>}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header d-flex align-items-center">
              <h3 className="card-title fw-bold mb-0">{list.data ? `${list.data.total} agendamento${list.data.total === 1 ? '' : 's'}` : 'Agendamentos'}</h3>
            </div>
            <div className="card-body p-0">
              {list.loading && !list.data && <Loading />}
              {list.error && <div className="p-3"><ErrorBox error={list.error} onRetry={list.reload} /></div>}
              {list.data && list.data.items.length === 0 && <p className="p-4 mb-0 text-center text-secondary">Nenhum agendamento encontrado com esses filtros.</p>}
              {list.data && list.data.items.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover table-striped align-middle mb-0">
                    <thead>
                      <tr><th>Aluno / Responsável</th><th>Contato</th><th>Curso</th><th>Aula</th><th>Status</th><th className="text-end">Ações</th></tr>
                    </thead>
                    <tbody>
                      {list.data.items.map((b) => (
                        <tr key={b.id}>
                          <td style={{ minWidth: 190 }}>
                            <div className="fw-semibold">{b.student_name}</div>
                            <small className="text-secondary">Resp.: {b.guardian_name}</small><br />
                            <small className="text-secondary font-monospace" title={`Feito em ${formatDateTime(b.created_at)}`}>#{b.code}</small>
                          </td>
                          <td className="small">
                            <a href={`mailto:${b.email}`}>{b.email}</a><br />{b.phone}
                          </td>
                          <td style={{ minWidth: 160 }}><span className="d-flex align-items-baseline"><span className="course-dot flex-shrink-0" style={{ background: b.course_color }} />{b.course_name}</span></td>
                          <td className="text-nowrap">
                            <span className="fw-semibold">{WEEKDAYS_SHORT[weekdayOf(b.class_date)]} {formatDate(b.class_date)}</span><br />
                            <small className="text-secondary">{b.start_time} às {b.end_time}</small>
                          </td>
                          <td>
                            <StatusBadge status={b.status} />
                            {b.reminder_count > 0 && (
                              <div className="small text-secondary mt-1" title={`Último: ${formatDateTime(b.last_reminder_at)}`}>
                                <i className="bi bi-envelope-check me-1" />{b.reminder_count} lembrete{b.reminder_count > 1 ? 's' : ''}
                              </div>
                            )}
                          </td>
                          <td className="text-end"><BookingActions booking={b} onChanged={replaceItem} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            {list.data && totalPages > 1 && (
              <div className="card-footer d-flex justify-content-between align-items-center">
                <small className="text-secondary">Página {page} de {totalPages}</small>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}><button type="button" className="page-link" onClick={() => goPage(page - 1)}>Anterior</button></li>
                  <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}><button type="button" className="page-link" onClick={() => goPage(page + 1)}>Próxima</button></li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
