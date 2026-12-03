import { STATUS } from '../lib/format.js';

export default function StatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`badge rounded-pill ${s.badge}`}><i className={`bi ${s.icon} me-1`} />{s.label}</span>;
}
