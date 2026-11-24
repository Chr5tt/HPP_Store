import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, useT } from '../../src/context/AuthContext';
import { errorMessage } from '../../src/services/api';
import AuthShell from '../../src/components/AuthShell';
import { Alert, Button, Input, Txt } from '../../src/components/ui';
import { useTheme } from '../../src/theme';

export default function Login() {
  const t = useT();
  const c = useTheme();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password, remember);
      // Setelah login berhasil, penjaga rute di app/_layout.js otomatis membuka dashboard.
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Selamat datang kembali')} subtitle={t('Kelola HPP dan penjualan warung lebih mudah.')}>
      <Alert>{error}</Alert>
      <Input label={t('Email')} placeholder={t('nama@email.com')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
      <Input label={t('Password')} placeholder={t('Masukkan password')} secureTextEntry value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} onSubmitEditing={submit} />
      <Pressable onPress={() => setRemember((r) => !r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 22 }}>
        <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: c.border2, backgroundColor: remember ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {remember ? <Ionicons name="checkmark" size={14} color={c.onPrimary} /> : null}
        </View>
        <Txt color="body">{t('Ingat saya')}</Txt>
      </Pressable>
      <Button block title={busy ? t('Memproses...') : t('Masuk ke Dashboard')} busy={busy} disabled={!form.email || !form.password} onPress={submit} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 22 }}>
        <Txt color="muted">{t('Belum punya akun?')}</Txt>
        <Link href="/register"><Txt color="link" weight="800">{t('Daftar sekarang')}</Txt></Link>
      </View>
    </AuthShell>
  );
}
