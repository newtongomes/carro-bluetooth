import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    document.body.classList.add('login-page', 'bg-body-secondary');
    return () => document.body.classList.remove('login-page', 'bg-body-secondary');
  }, []);

  if (user) return <Navigate to={location.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="login-box">
      <div className="card card-outline card-primary shadow">
        <div className="card-header text-center py-4">
          <Link to="/" className="login-logo d-block mb-0"><img src="/logo.svg" alt="Código Kid Fortaleza" /></Link>
        </div>
        <div className="card-body login-card-body">
          <p className="login-box-msg fw-semibold">Acesso restrito à equipe</p>
          <form onSubmit={submit}>
            <div className="input-group mb-3">
              <div className="form-floating">
                <input id="email" type="email" className="form-control" placeholder="E-mail" required autoComplete="username"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <label htmlFor="email">E-mail</label>
              </div>
              <div className="input-group-text"><span className="bi bi-envelope" /></div>
            </div>
            <div className="input-group mb-3">
              <div className="form-floating">
                <input id="password" type="password" className="form-control" placeholder="Senha" required autoComplete="current-password"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <label htmlFor="password">Senha</label>
              </div>
              <div className="input-group-text"><span className="bi bi-lock-fill" /></div>
            </div>
            {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
            <div className="d-grid">
              <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>
                {sending ? 'Entrando...' : <><i className="bi bi-box-arrow-in-right me-1" />Entrar</>}
              </button>
            </div>
          </form>
          <p className="mt-3 mb-0 text-center"><Link to="/" className="small">Voltar para o site</Link></p>
        </div>
      </div>
    </div>
  );
}
