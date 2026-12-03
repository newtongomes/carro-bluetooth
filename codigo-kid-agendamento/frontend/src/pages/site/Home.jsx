import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { CATEGORY } from '../../lib/format.js';
import CourseCard from '../../components/CourseCard.jsx';
import Loading, { ErrorBox } from '../../components/Loading.jsx';

const STEPS = [
  { icon: 'bi-grid', color: '#F1CB0B', title: 'Escolha o curso', text: 'São 7 opções entre Robótica e Desenvolvimento de Games.' },
  { icon: 'bi-calendar-week', color: '#3EA9CE', title: 'Escolha data e horário', text: 'O calendário mostra só os horários com vagas.' },
  { icon: 'bi-envelope-check', color: '#93C93D', title: 'Receba a confirmação', text: 'Enviamos um e-mail com todos os detalhes da aula.' },
];

const GROUP_INTRO = {
  robotica: 'Montar, programar e ver o robô ganhar vida. Do primeiro contato com peças de encaixe até eletrônica com Arduino.',
  games: 'Do primeiro jogo de plataforma até mundos 3D: a criança aprende a programar criando os próprios jogos.',
};

export default function Home() {
  const { data: courses, error, loading, reload } = useFetch(() => api('/courses'));

  return (
    <>
      <section className="hero">
        <div className="container position-relative" style={{ zIndex: 1 }}>
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <span className="pill mb-3"><i className="bi bi-stars" /> Aula experimental</span>
              <h1 className="mb-3">Seu filho criando robôs e games de verdade</h1>
              <p className="lead mb-4">
                Cursos de Robótica e Desenvolvimento de Games para crianças e adolescentes em Fortaleza.
                Agende uma aula experimental e conheça a Código Kid.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/agendar" className="btn btn-dark btn-lg"><i className="bi bi-calendar-check me-2" />Agendar uma aula experimental</Link>
                <a href="#robotica" className="btn btn-outline-dark btn-lg">Conhecer os cursos</a>
              </div>
            </div>
            <div className="col-lg-5 text-center d-none d-lg-block">
              <HeroArt />
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4 steps">
          {STEPS.map((s, i) => (
            <div className="col-md-4" key={s.title}>
              <div className="d-flex gap-3 align-items-start">
                <span className="step-number" style={{ background: s.color, color: i === 0 ? '#3a3a3a' : '#fff' }}>{i + 1}</span>
                <div>
                  <h3 className="h5 fw-bold mb-1"><i className={`bi ${s.icon} me-1`} />{s.title}</h3>
                  <p className="text-secondary mb-0">{s.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {loading && <Loading text="Carregando cursos..." />}
      {error && <div className="container"><ErrorBox error={error} onRetry={reload} /></div>}

      {courses && ['robotica', 'games'].map((cat, idx) => (
        <section id={cat} key={cat} className={`py-5 ${idx === 0 ? 'bg-ck-yellow-light' : ''}`} style={{ scrollMarginTop: 80 }}>
          <div className="container">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
              <div>
                <h2 className="section-title mb-2">
                  <span className="section-icon" style={{ background: CATEGORY[cat].color }}><i className={`bi ${CATEGORY[cat].icon}`} /></span>
                  {CATEGORY[cat].label}
                </h2>
                <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>{GROUP_INTRO[cat]}</p>
              </div>
              <Link to={`/agendar?categoria=${cat}`} className="btn btn-primary"><i className="bi bi-calendar-check me-1" />Agendar uma aula experimental</Link>
            </div>
            <div className="row g-4">
              {courses.filter((c) => c.category === cat).map((c) => (
                <div className={`col-sm-6 ${cat === 'robotica' ? 'col-xl-3' : 'col-lg-4'}`} key={c.slug}><CourseCard course={c} /></div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="container py-5">
        <div className="callout callout-info bg-body-tertiary p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h3 className="h4 fw-bold mb-1">Não sabe qual curso escolher?</h3>
            <p className="mb-0 text-secondary">Cada curso indica a faixa etária sugerida. Na aula experimental, nossa equipe ajuda a encontrar a turma ideal.</p>
          </div>
          <Link to="/agendar" className="btn btn-info btn-lg text-white fw-bold">Agendar agora</Link>
        </div>
      </section>
    </>
  );
}

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 360 300" role="img" aria-label="Ilustração de um robô e um controle de videogame">
      <rect x="20" y="210" width="320" height="16" rx="8" fill="#3a3a3a" opacity=".12" />
      <g>
        <rect x="70" y="70" width="140" height="110" rx="26" fill="#fff" stroke="#3a3a3a" strokeWidth="6" />
        <rect x="92" y="96" width="96" height="46" rx="14" fill="#3a3a3a" />
        <circle cx="118" cy="119" r="9" fill="#93C93D" />
        <circle cx="162" cy="119" r="9" fill="#93C93D" />
        <rect x="118" y="152" width="44" height="8" rx="4" fill="#848484" />
        <line x1="140" y1="70" x2="140" y2="40" stroke="#3a3a3a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="140" cy="34" r="10" fill="#BF2131" />
        <rect x="88" y="180" width="26" height="34" rx="8" fill="#3a3a3a" />
        <rect x="166" y="180" width="26" height="34" rx="8" fill="#3a3a3a" />
        <rect x="44" y="100" width="26" height="54" rx="12" fill="#3EA9CE" />
        <rect x="210" y="100" width="26" height="54" rx="12" fill="#3EA9CE" />
      </g>
      <g transform="translate(220 150) rotate(-12)">
        <rect x="0" y="0" width="120" height="66" rx="30" fill="#3a3a3a" />
        <rect x="24" y="27" width="28" height="10" rx="3" fill="#fff" />
        <rect x="33" y="18" width="10" height="28" rx="3" fill="#fff" />
        <circle cx="86" cy="24" r="7" fill="#F1CB0B" stroke="#fff" strokeWidth="2" />
        <circle cx="100" cy="40" r="7" fill="#BF2131" />
        <circle cx="74" cy="42" r="7" fill="#93C93D" />
      </g>
      <text x="250" y="70" fontFamily="monospace" fontSize="44" fontWeight="bold" fill="#3a3a3a">&lt;/&gt;</text>
    </svg>
  );
}
