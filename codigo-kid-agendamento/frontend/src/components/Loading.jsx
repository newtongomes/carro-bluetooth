export default function Loading({ text = 'Carregando...' }) {
  return (
    <div className="d-flex align-items-center justify-content-center gap-2 py-5 text-secondary">
      <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
      <i className="bi bi-exclamation-triangle-fill" />
      <span className="flex-grow-1">{error?.message || 'Não foi possível carregar.'}</span>
      {onRetry && <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>Tentar de novo</button>}
    </div>
  );
}
