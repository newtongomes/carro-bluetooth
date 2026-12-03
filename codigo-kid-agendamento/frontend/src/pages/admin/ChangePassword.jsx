import { useState } from 'react';
import { adminApi } from '../../lib/api.js';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toasts.jsx';

export default function ChangePassword({ onClose }) {
  const notify = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) return setError('As senhas novas não conferem.');
    setSaving(true);
    try {
      await adminApi('/password', { method: 'POST', body: { current: form.current, next: form.next } });
      notify('Senha alterada com sucesso.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const input = (name, label) => (
    <div className="mb-3">
      <label className="form-label" htmlFor={`pw-${name}`}>{label}</label>
      <input id={`pw-${name}`} type="password" className="form-control" required minLength={name === 'current' ? 1 : 8}
        value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} autoComplete={name === 'current' ? 'current-password' : 'new-password'} />
    </div>
  );

  return (
    <Modal title="Alterar senha" onClose={onClose}>
      <form onSubmit={submit}>
        {input('current', 'Senha atual')}
        {input('next', 'Nova senha (mínimo 8 caracteres)')}
        {input('confirm', 'Repita a nova senha')}
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <div className="text-end">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar nova senha'}</button>
        </div>
      </form>
    </Modal>
  );
}
