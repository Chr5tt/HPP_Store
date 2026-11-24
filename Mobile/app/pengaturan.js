import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth, useT } from '../src/context/AuthContext';
import { authApi, errorMessage, profileApi } from '../src/services/api';
import { Alert, Button, Card, Input, Muted, Screen, Select, SwitchRow, Title, Txt } from '../src/components/ui';
import { useTheme } from '../src/theme';

function useSubmit(action) {
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setMsg({ type: 'success', text: await action() }); } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); } finally { setBusy(false); }
  };
  return { msg, busy, run, clear: () => setMsg((m) => ({ ...m, text: '' })) };
}

function ProfilTab() {
  const t = useT();
  const { user, refresh } = useAuth();
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.update(f); await refresh(); return t('Profil disimpan.'); });
  return (
    <Card>
      <Title>{t('Profil akun')}</Title>
      <Muted style={{ marginBottom: 14 }}>{t('Data pribadi yang tampil di akun Anda.')}</Muted>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Input label={t('Nama')} value={f.name} onChangeText={set('name')} />
      <Input label={t('Email')} autoCapitalize="none" keyboardType="email-address" value={f.email} onChangeText={set('email')} />
      <Input label={t('Telepon')} keyboardType="phone-pad" value={f.phone} onChangeText={set('phone')} />
      <Input label={t('Alamat')} multiline value={f.address} onChangeText={set('address')} />
      <Button block title={t('Simpan Perubahan')} busy={busy} onPress={run} />
    </Card>
  );
}

function TokoTab() {
  const t = useT();
  const { store, refresh } = useAuth();
  const [f, setF] = useState({ name: store?.name || '', open_time: (store?.open_time || '08:00').slice(0, 5), close_time: (store?.close_time || '21:00').slice(0, 5), address: store?.address || '' });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateStore(f); await refresh(); return t('Data toko disimpan.'); });
  return (
    <Card>
      <Title>{t('Data toko')}</Title>
      <Muted style={{ marginBottom: 14 }}>{t('Nama, jam operasional, dan alamat warung Anda.')}</Muted>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Input label={t('Nama toko')} value={f.name} onChangeText={set('name')} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Input label={t('Jam buka')} hint="HH:MM" keyboardType="numbers-and-punctuation" value={f.open_time} onChangeText={set('open_time')} /></View>
        <View style={{ flex: 1 }}><Input label={t('Jam tutup')} hint="HH:MM" keyboardType="numbers-and-punctuation" value={f.close_time} onChangeText={set('close_time')} /></View>
      </View>
      <Input label={t('Alamat toko')} multiline value={f.address} onChangeText={set('address')} />
      <Button block title={t('Simpan Perubahan')} busy={busy} onPress={run} />
    </Card>
  );
}

const NOTIF = [['notif_orders', 'Notifikasi pesanan', 'Kabar saat ada penjualan baru.'], ['notif_hpp', 'Perubahan HPP', 'Kabar saat margin produk berubah.'], ['notif_weekly', 'Ringkasan mingguan', 'Rekap performa setiap minggu.'], ['notif_promo', 'Info promo', 'Pengumuman dan tips dari WarungKu.']];
const DISPLAY = [['dark_mode', 'Mode gelap', 'Ganti tampilan menjadi gelap.'], ['animations', 'Animasi', 'Transisi halus antar tampilan.'], ['click_sound', 'Suara klik', 'Bunyi singkat saat menekan tombol.']];

function PreferensiTab() {
  const t = useT();
  const { settings, refresh } = useAuth();
  const keys = [...NOTIF, ...DISPLAY].map(([k]) => k);
  const [f, setF] = useState({ ...Object.fromEntries(keys.map((k) => [k, Boolean(settings?.[k])])), language: settings?.language || 'id' });
  // Disimpan ke akun yang sama dengan web, jadi mode gelap & bahasa ikut berubah di website.
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateSettings(f); await refresh(); return t('Pengaturan disimpan.'); });
  const group = (rows) => rows.map(([k, label, hint]) => <SwitchRow key={k} label={t(label)} hint={t(hint)} value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />);
  return (
    <View>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Card><Title>{t('Preferensi notifikasi')}</Title><Muted>{t('Pilih notifikasi yang ingin Anda terima.')}</Muted>{group(NOTIF)}</Card>
      <Card><Title>{t('Tampilan aplikasi')}</Title><Muted>{t('Sesuaikan tampilan sesuai kenyamanan Anda.')}</Muted>{group(DISPLAY)}</Card>
      <Card>
        <Title>{t('Bahasa')}</Title>
        <Muted style={{ marginBottom: 12 }}>{t('Pilih bahasa antarmuka aplikasi.')}</Muted>
        <Select label={t('Bahasa aplikasi')} value={f.language} onChange={(v) => setF({ ...f, language: v })} options={[['id', 'Bahasa Indonesia'], ['en', 'English']]} />
      </Card>
      <Button block title={t('Simpan Pengaturan')} busy={busy} onPress={run} />
    </View>
  );
}

function PasswordTab() {
  const t = useT();
  const { refresh } = useAuth();
  const [f, setF] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const { msg, busy, run, clear } = useSubmit(async () => {
    await authApi.changePassword(f);
    setF({ current_password: '', new_password: '', confirm_password: '' });
    await refresh();
    return t('Password diganti. Sesi di perangkat lain keluar otomatis.');
  });
  return (
    <Card>
      <Title>{t('Ganti password')}</Title>
      <Muted style={{ marginBottom: 14 }}>{t('Gunakan password yang kuat dan belum pernah Anda pakai.')}</Muted>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Input label={t('Password saat ini')} secureTextEntry value={f.current_password} onChangeText={set('current_password')} />
      <Input label={t('Password baru')} hint={t('Minimal 8 karakter, berisi huruf dan angka.')} secureTextEntry value={f.new_password} onChangeText={set('new_password')} />
      <Input label={t('Ulangi password baru')} secureTextEntry value={f.confirm_password} onChangeText={set('confirm_password')} />
      <Button block title={t('Ganti Password')} busy={busy} onPress={run} />
    </Card>
  );
}

export default function Pengaturan() {
  const t = useT();
  const c = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const tabs = [['profil', 'Profil', ProfilTab], ...(user.role === 'user' ? [['toko', 'Toko', TokoTab]] : []), ['preferensi', 'Preferensi', PreferensiTab], ['password', 'Password', PasswordTab]];
  const [key, setKey] = useState(() => (tabs.some(([k]) => k === params.tab) ? params.tab : 'profil'));
  const Active = (tabs.find(([k]) => k === key) || tabs[0])[2];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', backgroundColor: c.head, borderRadius: 12, padding: 4, marginBottom: 14, borderWidth: 1, borderColor: c.border }}>
        {tabs.map(([k, label]) => (
          <Pressable key={k} onPress={() => setKey(k)} style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center', backgroundColor: key === k ? c.primary : 'transparent' }}>
            <Txt size={12.5} weight="700" color={key === k ? c.onPrimary : 'muted'}>{t(label)}</Txt>
          </Pressable>
        ))}
      </View>
      <Active key={key} />
    </Screen>
  );
}
