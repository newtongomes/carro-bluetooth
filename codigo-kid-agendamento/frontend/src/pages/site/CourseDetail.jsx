import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { CATEGORY, WEEKDAYS, ageRange, duration, formatLongDate, isLightColor } from '../../lib/format.js';
import Loading, { ErrorBox } from '../../components/Loading.jsx';
import NotFound from './NotFound.jsx';

export default function CourseDetail() {
  const { slug } = useParams();
  const course = useFetch(() => api(`/courses/${slug}`), [slug]);
  const avail = useFetch(() => api(`/courses/${slug}/availability`), [slug]);

  if (course.loading) return <Loading />;
  if (course.error?.status === 404) return <NotFound />;
  if (course.error) return <div className="container py-5"><ErrorBox error={course.error} onRetry={course.reload} /></div>;

  const c = course.data;
  const next = (avail.data?.slots || []).filter((s) => s.remaining > 0).slice(0, 6);
  const light = isLightColor(c.color);

  return (
    <>
      <section className={`course-hero ${light ? 'on-light' : ''}`} style={{ '--course-color': c.color }}>
        <div className="container">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-3">
              <li className="breadcrumb-item"><Link to="/" className={light ? 'text-dark' : 'text-white'}>Início</Link></li>
              <li className="breadcrumb-item"><a href={`/#${c.category}`} className={light ? 'text-dark' : 'text-white'}>{CATEGORY[c.category].label}</a></li>
              <li className={`breadcrumb-item active ${light ? 'text-dark' : 'text-white'}`} aria-current="page">{c.name}</li>
            </ol>
          </nav>
          <div className="d-flex flex-wrap align-items-center gap-4">
            <div className="course-icon-lg" aria-hidden="true"><i className={`bi ${c.icon}`} /></div>
            <div className="flex-grow-1">
              <h1 className="mb-2">{c.name}</h1>
              <p className="lead mb-0">{c.short_description}</p>
            </div>
            <Link to={`/agendar?curso=${c.slug}`} className={`btn btn-lg ${light ? 'btn-dark' : 'btn-light'} fw-bold`}>
              <i className="bi bi-calendar-check me-2" />Agendar aula experimental
            </Link>
          </div>
        </div>
      </section>

      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-header"><h2 className="card-title h5 fw-bold mb-0"><i className="bi bi-journal-text me-2" />Sobre o curso</h2></div>
              <div className="card-body">
                <p className="fs-6">{c.description}</p>
                <h3 className="h6 fw-bold mt-4">O que o aluno vai aprender</h3>
                <ul className="list-unstyled row g-2 mb-0">
                  {c.topics.map((t) => (
                    <li key={t} className="col-sm-6"><i className="bi bi-check-circle-fill text-success me-2" />{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h2 className="card-title h5 fw-bold mb-0"><i className="bi bi-clock me-2" />Horários disponíveis para aula experimental</h2></div>
              <div className="card-body p-0">
                {c.schedules.length === 0 ? (
                  <p className="p-3 mb-0 text-secondary">No momento não há horários abertos para este curso. Fale com a gente pelo WhatsApp.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-striped align-middle mb-0">
                      <thead><tr><th>Dia da semana</th><th>Horário</th><th className="text-end">Alunos por turma</th></tr></thead>
                      <tbody>
                        {c.schedules.map((s) => (
                          <tr key={s.id}>
                            <td className="fw-semibold">{WEEKDAYS[s.weekday]}</td>
                            <td>{s.start_time} às {s.end_time}</td>
                            <td className="text-end">até {s.capacity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="row g-3 mb-4">
              <div className="col-6 col-lg-12">
                <div className="info-box mb-0">
                  <span className="info-box-icon text-bg-info"><i className="bi bi-people-fill" /></span>
                  <div className="info-box-content"><span className="info-box-text">Faixa etária</span><span className="info-box-number fs-5">{ageRange(c)}</span></div>
                </div>
              </div>
              <div className="col-6 col-lg-12">
                <div className="info-box mb-0">
                  <span className="info-box-icon text-bg-success"><i className="bi bi-hourglass-split" /></span>
                  <div className="info-box-content"><span className="info-box-text">Duração da aula</span><span className="info-box-number fs-5">{duration(c.duration_minutes)}</span></div>
                </div>
              </div>
            </div>

            <div className="card card-outline card-primary">
              <div className="card-header"><h2 className="card-title h6 fw-bold mb-0">Próximas datas com vagas</h2></div>
              <div className="list-group list-group-flush">
                {avail.loading && <Loading />}
                {!avail.loading && next.length === 0 && <p className="p-3 mb-0 text-secondary small">Sem vagas abertas nas próximas semanas.</p>}
                {next.map((s) => (
                  <Link key={`${s.date}-${s.schedule_id}`} to={`/agendar?curso=${c.slug}&data=${s.date}&horario=${s.schedule_id}`}
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center">
                    <span><span className="fw-semibold">{formatLongDate(s.date)}</span><br /><small className="text-secondary">{s.start} às {s.end}</small></span>
                    <span className="badge text-bg-success rounded-pill">{s.remaining} {s.remaining === 1 ? 'vaga' : 'vagas'}</span>
                  </Link>
                ))}
              </div>
              <div className="card-footer">
                <Link to={`/agendar?curso=${c.slug}`} className="btn btn-primary w-100">Ver calendário completo</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
