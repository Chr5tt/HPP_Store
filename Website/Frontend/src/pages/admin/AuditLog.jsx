import { useMemo, useState } from 'react';
import { adminApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Icon from '../../components/Icon';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { shortDateTime } from '../../utils/format';
import { useT } from '../../context/AuthContext';
import { describeDevice } from '../../utils/device';

export default function AuditLog() {
  const t = useT();
  const [q, setQ] = useState('');
  const { data, error, loading } = useFetch(() => adminApi.auditLogs(), []);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((l) => !term || (l.actor_email || '').toLowerCase().includes(term) || l.action.toLowerCase().includes(term));
  }, [data, q]);

  return (
    <>
      <PageHeader title={t('Audit Log Aktivitas')} subtitle={t('Pantau aktivitas penting yang dilakukan pada sistem (200 terbaru).')} />
      <div className="filter-bar">
        <label className="search"><Icon name="search" size={15} /><input placeholder={t('Cari email atau tindakan...')} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Waktu')}</th><th>{t('Pengguna')}</th><th>{t('Aktivitas')}</th><th>{t('Entitas')}</th><th>{t('Perangkat')}</th><th>{t('IP')}</th></tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan="6" className="tbl-empty">{t('Tidak ada data.')}</td></tr>}
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td className="strong nowrap">{shortDateTime(l.created_at)}</td>
                    <td>{l.actor_email || '-'}</td>
                    <td><code>{l.action}</code></td>
                    <td>{l.entity ? `${l.entity} #${l.entity_id ?? ''}` : '-'}</td>
                    <td title={l.user_agent || ''}>{(() => { const d = describeDevice(l.user_agent, l.device); return d ? <span className="dev" title={d.hidden ? t('Chrome menyembunyikan nama model di koneksi HTTP. Gunakan HTTPS agar nama perangkat tampil.') : undefined}><Icon name={d.kind === 'Komputer' ? 'laptop' : 'phone'} size={16} /><span>{d.model ? <b>{d.model}</b> : null}{d.model ? <br /> : null}{d.label}<small> · {t(d.kind)}</small></span></span> : <span className="muted">-</span>; })()}</td>
                    <td>{l.ip || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
