import { useState } from 'react';
import { useT } from '../../src/context/AuthContext';
import { adminApi, errorMessage } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import { Alert, Button, Card, Input, Muted, Screen, Title, Txt, confirm } from '../../src/components/ui';

export default function Broadcast() {
  const t = useT();
  const { data: recipients } = useFetch(() => adminApi.users({ role: 'user', status: 'active' }), []);
  const [form, setForm] = useState({ title: '', body: '' });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const count = recipients ? recipients.length : null;

  const send = async () => {
    setBusy(true);
    try {
      const r = await adminApi.broadcast(form);
      setMsg({ type: 'success', text: t('Terkirim ke {count} pengguna.', { count: r.sent }) });
      setForm({ title: '', body: '' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally { setBusy(false); }
  };

  const submit = () => confirm(t('Notifikasi Massal'), t('Kirim notifikasi ini ke semua pemilik warung aktif?'), send, { okText: t('Kirim ke semua pengguna aktif'), cancelText: t('Batal') });

  return (
    <Screen>
      <Muted style={{ marginBottom: 14 }}>{t('Kirim pengumuman kepada seluruh pemilik warung aktif.')}</Muted>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <Card>
        <Muted size={12}>{t('Penerima')}</Muted>
        <Txt size={20} weight="800" color="text">{count === null ? '...' : t('{count} pengguna aktif', { count })}</Txt>
        <Muted style={{ marginTop: 6 }}>{t('Notifikasi akan dikirim ke seluruh akun pemilik warung dengan status aktif.')}</Muted>
      </Card>
      <Card>
        <Title style={{ marginBottom: 14 }}>{t('Buat pengumuman')}</Title>
        <Input label={t('Judul notifikasi')} maxLength={191} placeholder={t('Informasi pemeliharaan sistem')} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
        <Input label={t('Isi pesan')} multiline maxLength={2000} placeholder={t('Tuliskan informasi yang ingin disampaikan...')} value={form.body} onChangeText={(v) => setForm({ ...form, body: v })} style={{ minHeight: 120 }} />
        <Button block title={busy ? t('Mengirim...') : t('Kirim ke semua pengguna aktif')} busy={busy} disabled={form.title.trim().length < 2 || form.body.trim().length < 2} onPress={submit} />
      </Card>
    </Screen>
  );
}
