import { useEffect, useState } from 'react';
import { useAuth, useT } from '../../context/AuthContext';
import { errorMessage, notificationApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import { dateTime, dayLabel } from '../../utils/format';
import { useDialog } from '../../context/DialogContext';
import { NotifIcon } from '../../components/ProductIcon';

export default function Notifikasi() {
  const t = useT();
  const { confirm } = useDialog();
  const { setUnread } = useAuth();
  const [actionError, setActionError] = useState('');
  const [opened, setOpened] = useState(null);
  const { data, error, loading, reload } = useFetch(() => notificationApi.list({ limit: 100 }), []);

  useEffect(() => { if (data) setUnread(data.meta.unread_count); }, [data, setUnread]);

  const act = async (fn) => {
    setActionError('');
    try { await fn(); reload(); } catch (e) { setActionError(errorMessage(e)); }
  };

  // Membuka notifikasi sekaligus menandainya sebagai dibaca.
  const open = (n) => {
    setOpened(n);
    if (!n.is_read) act(() => notificationApi.read(n.id));
  };

  const remove = async (n) => {
    if (!(await confirm(t('Hapus notifikasi "{title}"?', { title: n.title }), { title: t('Hapus notifikasi'), danger: true }))) return;
    setOpened(null);
    act(() => notificationApi.remove(n.id));
  };

  return (
    <>
      <PageHeader title={t('Notifikasi')} subtitle={t('Informasi aktivitas dan pembaruan akun Anda.')}>
        <button className="btn btn-primary" disabled={!data || data.meta.unread_count === 0} onClick={() => act(() => notificationApi.readAll())}>{t('Tandai semua dibaca')}</button>
      </PageHeader>
      <Alert>{error || actionError}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="card card-flush">
          {data.data.length === 0 && <div className="muted" style={{ textAlign: 'center', padding: '56px 0' }}>{t('Belum ada notifikasi.')}</div>}
          {data.data.map((n) => (
            <div key={n.id} role="button" tabIndex={0} className={`notif${n.is_read ? '' : ' unread'}`} onClick={() => open(n)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n); } }}>
              <span className="notif-icon"><NotifIcon name={n.icon} size={19} /></span>
              <div className="grow">
                <div className="notif-title">{n.title}</div>
                <div className="notif-body">{n.body}</div>
                <div className="notif-time">{dayLabel(n.created_at)}</div>
              </div>
              {!n.is_read && <button className="link-btn nowrap" onClick={(e) => { e.stopPropagation(); act(() => notificationApi.read(n.id)); }}>{t('Tandai dibaca')}</button>}
              <button type="button" className="notif-del" title={t('Hapus')} aria-label={t('Hapus notifikasi')} onClick={(e) => { e.stopPropagation(); remove(n); }} onKeyDown={(e) => e.stopPropagation()}><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </div>
      )}

      {opened && (
        <Modal title={t('Detail notifikasi')} onClose={() => setOpened(null)} footer={<><button className="btn btn-danger" onClick={() => remove(opened)}>{t('Hapus')}</button><button className="btn btn-primary" onClick={() => setOpened(null)}>{t('Tutup')}</button></>}>
          <div className="flex gap-12" style={{ alignItems: 'flex-start' }}>
            <span className="notif-icon" style={{ width: 48, height: 48 }}><NotifIcon name={opened.icon} size={22} /></span>
            <div style={{ minWidth: 0 }}>
              <div className="card-title" style={{ fontSize: 16 }}>{opened.title}</div>
              <div className="muted small" style={{ marginTop: 2 }}>{dateTime(opened.created_at)}</div>
            </div>
          </div>
          <p style={{ whiteSpace: 'pre-wrap', margin: '16px 0 8px', color: 'var(--body)', lineHeight: 1.65, wordBreak: 'break-word' }}>{opened.body}</p>
        </Modal>
      )}
    </>
  );
}
