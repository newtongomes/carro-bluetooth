import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { CATEGORY, ageRange, formatLongDate, googleCalendarLink, maskPhone, whatsappLink } from '../../lib/format.js';
import Calendar from '../../components/Calendar.jsx';
import Modal from '../../components/Modal.jsx';
import Loading, { ErrorBox } from '../../components/Loading.jsx';

const STEPS = ['Curso', 'Data e horário', 'Seus dados', 'Confirmação'];
const EMPTY_FORM = { student_name: '', guardian_name: '', email: '', phone: '' };

function Stepper({ step }) {
  return (
    <ol className="stepper list-unstyled mb-4" aria-label="Etapas do agendamento">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const cls = n === step ? 'active' : n < step ? 'done' : '';
        return (
          <li key={label} className={`stepper-item ${cls}`} aria-current={n === step ? 'step' : undefined}>
            <div className="dot">{n < step ? <i className="bi bi-check-lg" /> : n}</div>
            <span className="d-none d-sm-inline">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function Booking() {
  const [params, setParams] = useSearchParams();
  const { info } = useOutletContext() || {};
  const courses = useFetch(() => api('/courses'));
  const slug = params.get('curso');
  const course = courses.data?.find((c) => c.slug === slug);

  const [date, setDate] = useState(params.get('data'));
  const [slotId, setSlotId] = useState(Number(params.get('horario')) || null);
  const [showForm, setShowForm] = useState(false);
  const [result, setResult] = useState(null);

  const chooseCourse = (s) => {
    setDate(null);
    setSlotId(null);
    setResult(null);
    setParams(s ? { curso: s } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const step = result ? 4 : showForm ? 3 : course ? 2 : 1;

  return (
    <div className="container py-4 py-md-5" style={{ maxWidth: 1100 }}>
      <div className="text-center mb-4">
        <h1 className="fw-black mb-1">Agendar aula experimental</h1>
        <p className="text-secondary mb-0">Escolha o curso, o dia e o horário. Leva menos de 2 minutos.</p>
      </div>
      <Stepper step={step} />

      {courses.loading && <Loading />}
      {courses.error && <ErrorBox error={courses.error} onRetry={courses.reload} />}

      {courses.data && !course && !result && (
        <CourseStep courses={courses.data} highlight={params.get('categoria')} onChoose={chooseCourse} />
      )}

      {course && !result && (
        <ScheduleStep
          course={course}
          date={date}
          slotId={slotId}
          onDate={(d) => {
            setDate(d);
            setSlotId(null);
            if (d && window.innerWidth < 992) setTimeout(() => document.getElementById('horarios')?.scrollIntoView({ behavior: 'smooth' }), 50);
          }}
          onSlot={(id) => { setSlotId(id); setShowForm(true); }}
          onChangeCourse={() => chooseCourse(null)}
          showForm={showForm}
          onCloseForm={() => setShowForm(false)}
          onBooked={(r) => { setShowForm(false); setResult(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        />
      )}

      {result && <SuccessStep result={result} info={info} onAnother={() => chooseCourse(null)} />}
    </div>
  );
}

/* --------------------------------------------------------------- Etapa 1 */

function CourseStep({ courses, highlight, onChoose }) {
  const order = highlight === 'games' ? ['games', 'robotica'] : ['robotica', 'games'];
  return (
    <div className="card">
      <div className="card-body p-md-4">
        <h2 className="h4 fw-bold mb-3">1. Qual curso você quer experimentar?</h2>
        {order.map((cat) => (
          <div key={cat} className="mb-4">
            <h3 className="h6 text-uppercase fw-bold text-secondary mb-3">
              <i className={`bi ${CATEGORY[cat].icon} me-2`} />{CATEGORY[cat].label}
            </h3>
            <div className="row g-3">
              {courses.filter((c) => c.category === cat).map((c) => (
                <div className="col-md-6" key={c.slug}>
                  <button type="button" className="course-option h-100" style={{ '--course-color': c.color }} onClick={() => onChoose(c.slug)}>
                    <span className="course-icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <span className="flex-grow-1">
                      <span className="d-block fw-bold">{c.name}</span>
                      <span className="d-block small text-secondary">{ageRange(c)} · {c.short_description}</span>
                    </span>
                    <i className="bi bi-chevron-right text-secondary" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Etapa 2 */

function ScheduleStep({ course, date, slotId, onDate, onSlot, onChangeCourse, showForm, onCloseForm, onBooked }) {
  const avail = useFetch(() => api(`/courses/${course.slug}/availability`), [course.slug]);
  const [notice, setNotice] = useState(null);
  const slots = avail.data?.slots || [];
  const daySlots = useMemo(() => slots.filter((s) => s.date === date), [slots, date]);
  const selectedSlot = slots.find((s) => s.date === date && s.schedule_id === slotId);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date());

  // Data vinda da URL que não tem mais vaga
  useEffect(() => {
    if (avail.data && date && !slots.some((s) => s.date === date && s.remaining > 0)) onDate(null);
  }, [avail.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Horário vindo da URL abre o formulário direto
  useEffect(() => {
    if (avail.data && slotId && !showForm && selectedSlot?.remaining > 0) onSlot(slotId);
  }, [avail.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFull = (message) => {
    onCloseForm();
    setNotice(message);
    avail.reload();
  };

  return (
    <>
      <div className="card mb-3">
        <div className="card-body d-flex flex-wrap align-items-center gap-3">
          <span className="course-icon rounded-4 d-grid text-white fs-4" style={{ width: 52, height: 52, placeItems: 'center', background: course.color }} aria-hidden="true">
            <i className={`bi ${course.icon}`} />
          </span>
          <div className="flex-grow-1">
            <div className="small text-secondary">Curso escolhido</div>
            <div className="fw-bold fs-5">{course.name}</div>
            <div className="small text-secondary">{ageRange(course)}</div>
          </div>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onChangeCourse}>
            <i className="bi bi-arrow-left-right me-1" />Trocar curso
          </button>
        </div>
      </div>

      {notice && (
        <div className="alert alert-warning alert-dismissible" role="alert">
          <i className="bi bi-exclamation-circle-fill me-2" />{notice}
          <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setNotice(null)} />
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-body p-md-4">
              <h2 className="h5 fw-bold mb-3">2. Escolha o dia</h2>
              {avail.loading && !avail.data && <Loading text="Buscando datas disponíveis..." />}
              {avail.error && <ErrorBox error={avail.error} onRetry={avail.reload} />}
              {avail.data && (slots.some((s) => s.remaining > 0) ? (
                <Calendar slots={slots} window={avail.data.window} selected={date} onSelect={onDate} today={today} />
              ) : (
                <p className="text-secondary mb-0">Este curso está sem vagas abertas nas próximas semanas. Fale com a gente pelo WhatsApp ou escolha outro curso.</p>
              ))}
            </div>
          </div>
        </div>
        <div className="col-lg-5" id="horarios" style={{ scrollMarginTop: 90 }}>
          <div className="card h-100">
            <div className="card-body p-md-4">
              <h2 className="h5 fw-bold mb-3">Escolha o horário</h2>
              {!date && <p className="text-secondary"><i className="bi bi-hand-index me-1" />Toque em um dia verde no calendário para ver os horários.</p>}
              {date && (
                <>
                  <p className="fw-semibold mb-3"><i className="bi bi-calendar-event me-2" />{formatLongDate(date, true)}</p>
                  <div className="d-grid gap-2">
                    {daySlots.map((s) => (
                      <button key={s.schedule_id} type="button" disabled={s.remaining === 0}
                        className={`slot-btn ${slotId === s.schedule_id ? 'selected' : ''}`} onClick={() => onSlot(s.schedule_id)}>
                        <span><i className="bi bi-clock me-2" />{s.start} às {s.end}</span>
                        <span className={`badge rounded-pill ${s.remaining ? 'text-bg-success' : 'text-bg-danger'}`}>
                          {s.remaining ? `${s.remaining} ${s.remaining === 1 ? 'vaga' : 'vagas'}` : 'Lotado'}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {showForm && selectedSlot && (
        <BookingForm course={course} slot={selectedSlot} onClose={onCloseForm} onBooked={onBooked} onFull={handleFull} />
      )}
    </>
  );
}

/* --------------------------------------------------------------- Etapa 3 */

function BookingForm({ course, slot, onClose, onBooked, onFull }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => {
    const value = field === 'phone' ? maskPhone(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.student_name.trim().split(/\s+/).length < 2) er.student_name = 'Informe o nome completo do aluno.';
    if (form.guardian_name.trim().length < 3) er.guardian_name = 'Informe o nome do responsável.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) er.email = 'Informe um e-mail válido.';
    if (form.phone.replace(/\D/g, '').length < 10) er.phone = 'Informe o WhatsApp com DDD.';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSending(true);
    try {
      const r = await api('/bookings', { method: 'POST', body: { ...form, schedule_id: slot.schedule_id, date: slot.date } });
      onBooked(r);
    } catch (err) {
      if (err.status === 409 && /vagas/.test(err.message)) return onFull(err.message);
      if (err.details) setErrors(err.details);
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div className="mb-3">
      <label htmlFor={`f-${name}`} className="form-label fw-semibold">{label}</label>
      <input id={`f-${name}`} className={`form-control form-control-lg ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]} onChange={set(name)} aria-invalid={Boolean(errors[name])} {...props} />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  );

  return (
    <Modal title="3. Dados para o agendamento" onClose={onClose} headerClass="bg-primary">
      <div className="alert bg-ck-yellow-light border-0 small mb-3">
        <div className="fw-bold">{course.name}</div>
        <div><i className="bi bi-calendar-event me-1" />{formatLongDate(slot.date, true)} · {slot.start} às {slot.end}</div>
      </div>
      <form onSubmit={submit} noValidate>
        {field('student_name', 'Nome completo do aluno', { autoComplete: 'off', placeholder: 'Ex.: Ana Beatriz Souza' })}
        {field('guardian_name', 'Nome do responsável', { autoComplete: 'name' })}
        {field('email', 'E-mail de contato', { type: 'email', autoComplete: 'email', inputMode: 'email', placeholder: 'voce@exemplo.com' })}
        {field('phone', 'Telefone (WhatsApp)', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '(85) 99999-9999' })}
        {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
        <p className="small text-secondary">Usaremos esses dados apenas para falar sobre a aula experimental.</p>
        <div className="d-flex gap-2 justify-content-end">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Voltar</button>
          <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>
            {sending ? <><span className="spinner-border spinner-border-sm me-2" />Enviando...</> : <><i className="bi bi-check2-circle me-1" />Confirmar agendamento</>}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- Etapa 4 */

function SuccessStep({ result, info, onAnother }) {
  const school = info?.school;
  const calendarUrl = googleCalendarLink({
    title: `Aula experimental - ${result.course_name}`,
    date: result.date,
    start: result.start,
    end: result.end,
    details: `Aluno: ${result.student_name}. Código do agendamento: ${result.code}`,
    location: school ? `${school.name} - ${school.address}` : 'Código Kid Fortaleza',
  });
  return (
    <div className="card mx-auto" style={{ maxWidth: 640 }}>
      <div className="card-body p-4 p-md-5 text-center">
        <div className="success-check mb-3"><i className="bi bi-check-lg" /></div>
        <h2 className="fw-black">Aula agendada!</h2>
        <p className="text-secondary">
          {result.email_sent
            ? <>Enviamos um e-mail de confirmação para <b>{result.email}</b> com todos os detalhes.</>
            : <>Seu agendamento foi registrado. Não conseguimos enviar o e-mail agora, mas nossa equipe entrará em contato.</>}
        </p>
        <ul className="list-group text-start my-4">
          <li className="list-group-item d-flex justify-content-between"><span className="text-secondary">Curso</span><b>{result.course_name}</b></li>
          <li className="list-group-item d-flex justify-content-between"><span className="text-secondary">Data</span><b>{formatLongDate(result.date, true)}</b></li>
          <li className="list-group-item d-flex justify-content-between"><span className="text-secondary">Horário</span><b>{result.start} às {result.end}</b></li>
          <li className="list-group-item d-flex justify-content-between"><span className="text-secondary">Aluno(a)</span><b>{result.student_name}</b></li>
          <li className="list-group-item d-flex justify-content-between"><span className="text-secondary">Código</span><b className="font-monospace">{result.code}</b></li>
        </ul>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <a href={calendarUrl} target="_blank" rel="noreferrer" className="btn btn-outline-secondary"><i className="bi bi-calendar-plus me-1" />Adicionar à agenda</a>
          {school && (
            <a href={whatsappLink(school.whatsapp, `Olá! Agendei uma aula experimental (código ${result.code}).`)} target="_blank" rel="noreferrer" className="btn btn-success text-white">
              <i className="bi bi-whatsapp me-1" />Falar no WhatsApp
            </a>
          )}
          <button type="button" className="btn btn-primary" onClick={onAnother}><i className="bi bi-plus-circle me-1" />Agendar outro curso</button>
        </div>
        <p className="mt-4 mb-0"><Link to="/">Voltar para o início</Link></p>
      </div>
    </div>
  );
}
