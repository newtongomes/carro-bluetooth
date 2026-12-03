import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container py-5 text-center">
      <div className="display-1 fw-black text-ck-yellow">404</div>
      <h1 className="h3 fw-bold">Página não encontrada</h1>
      <p className="text-secondary">O endereço que você acessou não existe ou foi alterado.</p>
      <Link to="/" className="btn btn-primary">Voltar para o início</Link>
    </div>
  );
}
