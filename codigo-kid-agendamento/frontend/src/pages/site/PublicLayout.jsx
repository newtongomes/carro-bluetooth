import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { whatsappLink } from '../../lib/format.js';

export default function PublicLayout() {
  const [info, setInfo] = useState(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { api('/info').then(setInfo).catch(() => {}); }, []);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const school = info?.school;
  return (
    <div className="d-flex flex-column min-vh-100 bg-white">
      <nav className="navbar navbar-expand-md site-navbar sticky-top">
        <div className="container">
          <Link className="navbar-brand" to="/"><img src="/logo.svg" alt="Código Kid Fortaleza" /></Link>
          <button className="navbar-toggler" type="button" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
            <ul className="navbar-nav ms-auto align-items-md-center gap-md-2">
              <li className="nav-item"><NavLink className="nav-link" to="/" end>Início</NavLink></li>
              <li className="nav-item"><a className="nav-link" href="/#robotica">Robótica</a></li>
              <li className="nav-item"><a className="nav-link" href="/#games">Games</a></li>
              <li className="nav-item ms-md-2">
                <NavLink className="btn btn-primary" to="/agendar"><i className="bi bi-calendar-check me-1" />Agendar aula</NavLink>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1"><Outlet context={{ info }} /></main>

      <footer className="site-footer pt-5 pb-4 mt-5">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-5">
              <div className="d-flex align-items-center gap-2 mb-2">
                <img src="/logo-mark.svg" alt="" width="40" height="40" />
                <span className="fs-5 fw-black">Código Kid Fortaleza</span>
              </div>
              <p className="mb-0 opacity-75">Robótica e desenvolvimento de games para crianças e adolescentes.</p>
            </div>
            <div className="col-md-4">
              <h6 className="fw-bold text-uppercase small opacity-75">Contato</h6>
              {school && (
                <ul className="list-unstyled mb-0">
                  <li><i className="bi bi-geo-alt me-2" />{school.address}</li>
                  <li><i className="bi bi-whatsapp me-2" /><a href={whatsappLink(school.whatsapp, 'Olá! Gostaria de saber mais sobre os cursos.')} target="_blank" rel="noreferrer">{school.phone}</a></li>
                  <li><i className="bi bi-envelope me-2" /><a href={`mailto:${school.email}`}>{school.email}</a></li>
                </ul>
              )}
            </div>
            <div className="col-md-3">
              <h6 className="fw-bold text-uppercase small opacity-75">Equipe</h6>
              <Link to="/admin" className="small"><i className="bi bi-lock me-1" />Painel administrativo</Link>
            </div>
          </div>
          <hr className="border-secondary my-4" />
          <p className="small mb-0 opacity-75">© {new Date().getFullYear()} Código Kid Fortaleza. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
