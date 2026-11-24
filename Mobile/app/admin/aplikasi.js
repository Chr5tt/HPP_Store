import { useEffect, useState } from 'react';
import { useT } from '../../src/context/AuthContext';
import { adminApi, errorMessage, publicApi } from '../../src/services/api';
import { Alert, Button, Card, Input, Loading, Muted, Screen, SwitchRow, Title } from '../../src/components/ui';

const CONTACTS = [['whatsapp', 'WhatsApp', '+62 812-xxxx-xxxx'], ['email', 'Email', 'support@hppstore.com'], ['instagram', 'Instagram', '@warungku.hpp'], ['website', 'Website', 'https://hppstore.com']];

export default function AppSettings() {
  const t = useT();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    publicApi.config()
      .then((c) => setForm({ registration_open: c.registration_open, ...Object.fromEntries(CONTACTS.map(([k]) => [`contact_${k}`, c.contact[k] || ''])) }))
      .catch((e) => setMsg({ type: 'danger', text: errorMessage(e) }));
  }, []);

  const submit = async () => {
    setBusy(true);
    try {
      await adminApi.updateAppSettings(form);
      setMsg({ type: 'success', text: t('Pengaturan disimpan.') });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Muted style={{ marginBottom: 14 }}>{t('Kelola konfigurasi umum dan informasi kontak aplikasi.')}</Muted>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      {!form && !msg.text ? <Loading /> : null}
      {form ? (
        <>
          <Card>
            <Title>{t('Pendaftaran pengguna')}</Title>
            <SwitchRow label={t('Izinkan pemilik warung membuat akun baru')} value={form.registration_open} onChange={(v) => setForm({ ...form, registration_open: v })} />
          </Card>
          <Card>
            <Title style={{ marginBottom: 14 }}>{t('Informasi kontak')}</Title>
            {CONTACTS.map(([k, label, ph]) => (
              <Input key={k} label={label} placeholder={ph} autoCapitalize="none" value={form[`contact_${k}`]} onChangeText={(v) => setForm({ ...form, [`contact_${k}`]: v })} />
            ))}
          </Card>
          <Button block title={t('Simpan Perubahan')} busy={busy} onPress={submit} />
        </>
      ) : null}
    </Screen>
  );
}
