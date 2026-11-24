import { useState } from 'react';
import { View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth, useT } from '../../src/context/AuthContext';
import { errorMessage, publicApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import AuthShell from '../../src/components/AuthShell';
import { Alert, Button, Input, Muted, Txt } from '../../src/components/ui';

export default function Register() {
  const t = useT();
  const { register } = useAuth();
  const { data: config } = useFetch(() => publicApi.config(), []);
  const [form, setForm] = useState({ name: '', email: '', phone: '', store_name: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm({ ...form, [k]: v });
  const closed = config && config.registration_open === false;

  const submit = async () => {
    if (form.password !== form.confirm) { setError(t('Konfirmasi password tidak cocok.')); return; }
    setBusy(true);
    setError('');
    try {
      const { confirm, ...body } = form;
      await register({ ...body, email: body.email.trim() });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Selamat bergabung')} subtitle={t('Kelola HPP dan penjualan warung lebih mudah.')}>
      {closed ? <Alert type="warning">{t('Pendaftaran sedang ditutup oleh admin.')}</Alert> : null}
      <Alert>{error}</Alert>
      <Input label={t('Nama lengkap')} placeholder={t('Nama pemilik warung')} value={form.name} onChangeText={set('name')} />
      <Input label={t('Email')} placeholder={t('nama@email.com')} autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={set('email')} />
      <Input label={t('Nomor telepon')} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
      <Input label={t('Nama warung')} placeholder={t('Opsional')} value={form.store_name} onChangeText={set('store_name')} />
      <Input label={t('Password')} placeholder={t('Minimal 8 karakter')} secureTextEntry value={form.password} onChangeText={set('password')} />
      <Input label={t('Konfirmasi password')} placeholder={t('Ulangi password')} secureTextEntry value={form.confirm} onChangeText={set('confirm')} />
      <Muted size={12} style={{ marginBottom: 16 }}>{t('Password berisi huruf dan angka.')}</Muted>
      <Button block title={busy ? t('Memproses...') : t('Buat Akun')} busy={busy} disabled={closed || !form.name || !form.email || !form.password} onPress={submit} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 22 }}>
        <Txt color="muted">{t('Sudah memiliki akun?')}</Txt>
        <Link href="/login"><Txt color="link" weight="800">{t('Masuk')}</Txt></Link>
      </View>
    </AuthShell>
  );
}
