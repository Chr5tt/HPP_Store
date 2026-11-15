import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { errorMessage, notificationApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { dateTime } from '../../utils/format';

export default function Notifikasi() {
  const { setUnread } = useAuth();
  const { data, error, loading, reload } = useFetch(() => notificationApi.list({ limit: 100 }), []);

  useEffect(() => { if (data) setUnread(data.meta.unread_count); }, [data, setUnread]);

  const act = async (fn) => {
    try { await fn(); reload(); } catch (e) { window.alert(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Notifikasi" subtitle={data ? `${data.meta.unread_count} belum dibaca` : ''}>
        <button className="btn btn-outline-secondary" disabled={!data || data.meta.unread_count === 0} onClick={() => act(() => notificationApi.readAll())}>Tandai semua dibaca</button>
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && data.data.length === 0 && <div className="text-secondary text-center py-5">Belum ada notifikasi.</div>}
      <div className="list-group">
        {data?.data.map((n) => (
          <button key={n.id} type="button" className={`list-group-item list-group-item-action ${n.is_read ? '' : 'fw-semibold border-start border-primary border-3'}`}
            onClick={() => !n.is_read && act(() => notificationApi.read(n.id))}>
            <div className="d-flex justify-content-between">
              <span>{n.icon} {n.title}</span>
              <small className="text-secondary fw-normal">{dateTime(n.created_at)}</small>
            </div>
            <div className="fw-normal text-secondary">{n.body}</div>
          </button>
        ))}
      </div>
    </>
  );
}
