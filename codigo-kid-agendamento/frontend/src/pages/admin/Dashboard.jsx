import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Line } from 'react-chartjs-2';
import {
  BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { adminApi } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { formatDate, formatDateTime, formatLongDate } from '../../lib/format.js';
import Loading, { ErrorBox } from '../../components/Loading.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import BookingActions from './BookingActions.jsx';
import { PageHeader } from './AdminLayout.jsx';

ChartJS.register(BarElement, CategoryScale, LinearScale, LineElement, PointElement, Tooltip, Legend, Filler);
ChartJS.defaults.font.family = 'Nunito, system-ui, sans-serif';
ChartJS.defaults.color = '#5f5f5f';

// Tons da paleta ajustados para contraste em gráfico (validados para daltonismo)
const SERIES = { pendentes: '#B39400', confirmados: '#2E8CB0' };
const GRID = 'rgba(0,0,0,.06)';

export default function Dashboard() {
  const { data, error, loading, reload } = useFetch(() => adminApi('/dashboard'));
  const [showTable, setShowTable] = useState(false);

  return (
    <>
      <PageHeader title="Dashboard" icon="bi-speedometer2">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={reload} disabled={loading}><i className="bi bi-arrow-clockwise me-1" />Atualizar</button>
      </PageHeader>
      <div className="app-content">
        <div className="container-fluid">
          {loading && !data && <Loading />}
          {error && <ErrorBox error={error} onRetry={reload} />}
          {data && (
            <>
              <div className="row">
                <StatBox color="text-bg-primary" icon="bi-calendar-check" value={data.totals.total} label="Agendamentos ativos" to="/admin/agendamentos" />
                <StatBox color="text-bg-warning" icon="bi-hourglass-split" value={data.totals.pendentes} label="Pendentes de confirmação" to="/admin/agendamentos?status=agendado" />
                <StatBox color="text-bg-success" icon="bi-check-circle" value={data.totals.confirmados} label="Confirmados" to="/admin/agendamentos?status=confirmado" />
                <StatBox color="text-bg-danger" icon="bi-x-circle" value={data.totals.cancelados} label="Cancelados" to="/admin/agendamentos?status=cancelado" light />
              </div>

              <div className="row">
                <div className="col-lg-7">
                  <div className="card mb-4">
                    <div className="card-header d-flex align-items-center">
                      <h3 className="card-title fw-bold mb-0">Agendamentos por curso</h3>
                      <div className="card-tools ms-auto">
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowTable(!showTable)}>
                          <i className={`bi ${showTable ? 'bi-bar-chart' : 'bi-table'} me-1`} />{showTable ? 'Ver gráfico' : 'Ver tabela'}
                        </button>
                      </div>
                    </div>
                    <div className="card-body">
                      {showTable ? <CourseTable rows={data.by_course} /> : <CourseChart rows={data.by_course} />}
                    </div>
                  </div>
                </div>
                <div className="col-lg-5">
                  <div className="card mb-4">
                    <div className="card-header"><h3 className="card-title fw-bold mb-0">Novos agendamentos (últimos 30 dias)</h3></div>
                    <div className="card-body"><PerDayChart rows={data.per_day} /></div>
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-xl-7">
                  <div className="card mb-4">
                    <div className="card-header d-flex align-items-center">
                      <h3 className="card-title fw-bold mb-0">Agendamentos recentes</h3>
                      <Link to="/admin/agendamentos?sort=created" className="btn btn-sm btn-link ms-auto">Ver todos</Link>
                    </div>
                    <div className="card-body p-0">
                      {data.recent.length === 0 ? <p className="p-3 mb-0 text-secondary">Nenhum agendamento ainda.</p> : (
                        <div className="table-responsive">
                          <table className="table table-hover align-middle mb-0">
                            <thead><tr><th>Aluno / Curso</th><th>Aula</th><th>Status</th><th className="text-end">Ações</th></tr></thead>
                            <tbody>
                              {data.recent.map((b) => (
                                <tr key={b.id}>
                                  <td style={{ minWidth: 200 }}>
                                    <div className="fw-semibold">{b.student_name}</div>
                                    <small className="text-secondary"><span className="course-dot" style={{ background: b.course_color }} />{b.course_name}</small>
                                    <div className="small text-secondary">feito em {formatDateTime(b.created_at)}</div>
                                  </td>
                                  <td className="text-nowrap">{formatDate(b.class_date)}<br /><small className="text-secondary">{b.start_time}</small></td>
                                  <td><StatusBadge status={b.status} /></td>
                                  <td className="text-end"><BookingActions booking={b} compact onChanged={reload} /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="col-xl-5">
                  <div className="card mb-4">
                    <div className="card-header"><h3 className="card-title fw-bold mb-0">Próximas aulas (7 dias)</h3></div>
                    <ul className="list-group list-group-flush">
                      {data.upcoming.length === 0 && <li className="list-group-item text-secondary">Nenhuma aula experimental nos próximos 7 dias.</li>}
                      {data.upcoming.map((b) => (
                        <li key={b.id} className="list-group-item d-flex align-items-center gap-3">
                          <div className="text-center rounded-3 bg-ck-yellow-light px-2 py-1" style={{ minWidth: 64 }}>
                            <div className="fw-black">{b.class_date.slice(8)}/{b.class_date.slice(5, 7)}</div>
                            <small>{b.start_time}</small>
                          </div>
                          <div className="flex-grow-1">
                            <div className="fw-semibold">{b.student_name}</div>
                            <small className="text-secondary"><span className="course-dot" style={{ background: b.course_color }} />{b.course_name} · {formatLongDate(b.class_date).split(',')[0]}</small>
                          </div>
                          <StatusBadge status={b.status} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function StatBox({ color, icon, value, label, to, light = false }) {
  return (
    <div className="col-6 col-lg-3">
      <div className={`small-box ${color}`}>
        <div className="inner">
          <h3>{value}</h3>
          <p>{label}</p>
        </div>
        <i className={`small-box-icon bi ${icon}`} style={{ fontSize: '4rem', position: 'absolute', right: 15, top: 10 }} aria-hidden="true" />
        <Link to={to} className={`small-box-footer ${light ? 'link-light' : 'link-dark'} link-underline-opacity-0 link-underline-opacity-50-hover`}>
          Ver lista <i className="bi bi-arrow-right-circle" />
        </Link>
      </div>
    </div>
  );
}

function CourseChart({ rows }) {
  const data = {
    labels: rows.map((r) => r.name.replace('Desenvolvimento de Games', 'Games')),
    datasets: [
      { label: 'Pendentes', data: rows.map((r) => r.pendentes), backgroundColor: SERIES.pendentes },
      { label: 'Confirmados', data: rows.map((r) => r.confirmados), backgroundColor: SERIES.confirmados },
    ].map((d) => ({ ...d, borderColor: '#fff', borderWidth: { top: 0, right: 2, bottom: 0, left: 0 }, borderSkipped: false, borderRadius: 4, barThickness: 16 })),
  };
  const options = {
    indexAxis: 'y',
    maintainAspectRatio: false,
    interaction: { mode: 'index', axis: 'y', intersect: false },
    plugins: {
      legend: { position: 'top', align: 'start', labels: { usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10 } },
      tooltip: { callbacks: { footer: (items) => `Total: ${items.reduce((s, i) => s + i.parsed.x, 0)}` } },
    },
    scales: {
      x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: GRID }, border: { display: false } },
      y: { stacked: true, grid: { display: false } },
    },
  };
  return <div style={{ height: 300 }} role="img" aria-label="Gráfico de agendamentos pendentes e confirmados por curso"><Bar data={data} options={options} /></div>;
}

function CourseTable({ rows }) {
  return (
    <div className="table-responsive" style={{ minHeight: 300 }}>
      <table className="table table-sm align-middle mb-0">
        <thead><tr><th>Curso</th><th className="text-end">Pendentes</th><th className="text-end">Confirmados</th><th className="text-end">Total ativo</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}><td><span className="course-dot" style={{ background: r.color }} />{r.name}</td>
              <td className="text-end">{r.pendentes}</td><td className="text-end">{r.confirmados}</td><td className="text-end fw-bold">{r.total}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PerDayChart({ rows }) {
  const data = {
    labels: rows.map((r) => `${r.date.slice(8)}/${r.date.slice(5, 7)}`),
    datasets: [{
      label: 'Agendamentos feitos',
      data: rows.map((r) => r.n),
      borderColor: SERIES.confirmados,
      backgroundColor: 'rgba(46,140,176,.12)',
      fill: true,
      borderWidth: 2,
      tension: 0.3,
      pointRadius: 0,
      pointHoverRadius: 5,
    }],
  };
  const options = {
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 6 } },
      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: GRID }, border: { display: false } },
    },
  };
  return <div style={{ height: 300 }} role="img" aria-label="Gráfico de novos agendamentos por dia"><Line data={data} options={options} /></div>;
}
