import { useState } from 'react';
import { adminApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { dateTime } from '../../utils/format';

export default function AuditLog() {
  const [input, setInput] = useState('');
  const [action, setAction] = useState('');
  const { data, error, loading } = useFetch(() => adminApi.auditLogs({ action: action || undefined }), [action]);

  return (
    <>
      <PageHeader title="Audit Log" subtitle="200 aktivitas terbaru" />
      <form className="d-flex gap-2 mb-3" style={{ maxWidth: 420 }} onSubmit={(e) => { e.preventDefault(); setAction(input.trim()); }}>
        <input className="form-control" placeholder="Awalan aksi, mis. admin. atau product." value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn btn-outline-secondary">Filter</button>
      </form>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="table-responsive">
          <table className="table table-sm align-middle">
            <thead><tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Objek</th><th>IP</th></tr></thead>
            <tbody>
              {data.length === 0 && <tr><td colSpan="5" className="text-center text-secondary py-4">Tidak ada data.</td></tr>}
              {data.map((l) => (
                <tr key={l.id}>
                  <td className="text-nowrap">{dateTime(l.created_at)}</td><td>{l.actor_email || '-'}</td><td><code>{l.action}</code></td>
                  <td>{l.entity ? `${l.entity} #${l.entity_id ?? ''}` : '-'}</td><td>{l.ip || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
