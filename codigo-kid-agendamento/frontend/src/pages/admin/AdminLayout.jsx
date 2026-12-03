import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';
import Loading from '../../components/Loading.jsx';
import ChangePassword from './ChangePassword.jsx';

const MENU = [
  { to: '/admin', icon: 'bi-speedometer2', label: 'Dashboard', end: true },
  { to: '/admin/agendamentos', icon: 'bi-calendar-check', label: 'Agendamentos' },
  { to: '/admin/horarios', icon: 'bi-clock-history', label: 'Horários' },
];

const BODY_CLASSES = ['layout-fixed', 'sidebar-expand-lg', 'bg-body-tertiary'];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.body.classList.add(...BODY_CLASSES);
    return () => document.body.classList.remove(...BODY_CLASSES, 'sidebar-collapse', 'sidebar-open');
  }, []);

  // Fecha o menu lateral no celular ao trocar de página
  useEffect(() => { document.body.classList.remove('sidebar-open'); setMenuOpen(false); }, [pathname]);

  const toggleSidebar = (e) => {
    e.preventDefault();
    if (window.innerWidth >= 992) document.body.classList.toggle('sidebar-collapse');
    else document.body.classList.toggle('sidebar-open');
  };

  if (loading) return <Loading text="Verificando acesso..." />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: pathname }} />;

  return (
    <div className="app-wrapper">
      <nav className="app-header navbar navbar-expand bg-body">
        <div className="container-fluid">
          <ul className="navbar-nav">
            <li className="nav-item">
              <a className="nav-link" href="#menu" role="button" onClick={toggleSidebar} aria-label="Mostrar ou esconder o menu"><i className="bi bi-list fs-5" /></a>
            </li>
            <li className="nav-item d-none d-md-block"><Link to="/" className="nav-link" target="_blank"><i className="bi bi-box-arrow-up-right me-1" />Ver site</Link></li>
          </ul>
          <ul className="navbar-nav ms-auto">
            <li className={`nav-item dropdown ${menuOpen ? 'show' : ''}`}>
              <a href="#usuario" className="nav-link dropdown-toggle" role="button" aria-expanded={menuOpen} onClick={(e) => { e.preventDefault(); setMenuOpen(!menuOpen); }}>
                <i className="bi bi-person-circle me-1" /><span className="d-none d-sm-inline">{user.name}</span>
              </a>
              <ul className={`dropdown-menu dropdown-menu-end ${menuOpen ? 'show' : ''}`}>
                <li><span className="dropdown-item-text small text-secondary">{user.email}</span></li>
                <li><hr className="dropdown-divider" /></li>
                <li><button type="button" className="dropdown-item" onClick={() => { setMenuOpen(false); setShowPassword(true); }}><i className="bi bi-key me-2" />Alterar senha</button></li>
                <li><button type="button" className="dropdown-item text-danger" onClick={logout}><i className="bi bi-box-arrow-right me-2" />Sair</button></li>
              </ul>
            </li>
          </ul>
        </div>
      </nav>

      <aside className="app-sidebar bg-body-secondary shadow" data-bs-theme="dark">
        <div className="sidebar-brand">
          <Link to="/admin" className="brand-link">
            <img src="/logo-mark.svg" alt="" className="brand-image" />
            <span className="brand-text">Código Kid</span>
          </Link>
        </div>
        <div className="sidebar-wrapper">
          <nav className="mt-2" aria-label="Menu principal">
            <ul className="nav sidebar-menu flex-column" role="menu">
              <li className="nav-header">AGENDAMENTO</li>
              {MENU.map((m) => (
                <li className="nav-item" key={m.to}>
                  <NavLink to={m.to} end={m.end} className="nav-link"><i className={`nav-icon bi ${m.icon}`} /><p>{m.label}</p></NavLink>
                </li>
              ))}
              <li className="nav-header">SITE</li>
              <li className="nav-item"><Link to="/" target="_blank" className="nav-link"><i className="nav-icon bi bi-globe" /><p>Ver site público</p></Link></li>
            </ul>
          </nav>
        </div>
      </aside>

      <main className="app-main"><Outlet context={{ user }} /></main>

      <footer className="app-footer small">
        <strong>Código Kid Fortaleza</strong> · Painel de agendamento de aulas experimentais
      </footer>
      <div className="sidebar-overlay" onClick={() => document.body.classList.remove('sidebar-open')} />

      {showPassword && <ChangePassword onClose={() => setShowPassword(false)} />}
    </div>
  );
}

export function PageHeader({ title, icon, children }) {
  return (
    <div className="app-content-header">
      <div className="container-fluid">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h1 className="mb-0 h3 fw-bold"><i className={`bi ${icon} me-2 text-ck-yellow`} />{title}</h1>
          <div className="d-flex gap-2">{children}</div>
        </div>
      </div>
    </div>
  );
}
