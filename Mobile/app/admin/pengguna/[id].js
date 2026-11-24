import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth, useT } from '../../../src/context/AuthContext';
import { adminApi, errorMessage } from '../../../src/services/api';
import useFetch from '../../../src/hooks/useFetch';
import useFocusReload from '../../../src/hooks/useFocusReload';
import { Alert, Button, Card, Input, Loading, Muted, Pill, Row, Screen, Select, StatCard, StatGrid, Strong, Title, Txt, confirm } from '../../../src/components/ui';
import TempPasswordModal from '../../../src/components/TempPasswordModal';
import { dateOnly, num, rupiah, shortDateTime } from '../../../src/utils/format';
import { useTheme } from '../../../src/theme';

export default function PenggunaDetail() {
  const t = useT();
  const c = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useFetch(() => adminApi.user(id), [id]);
  useFocusReload(reload);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [temp, setTemp] = useState(null);
  const [busy, setBusy] = useState(false);

  const u = data?.user;
  const isSelf = u && u.id === me.id;
  useEffect(() => {
    if (u) setForm({ name: u.name, email: u.email, phone: u.phone || '', address: u.address || '', role: u.role, status: u.status });
  }, [u]);
  const set = (k) => (v) => setForm({ ...form, [k]: v });

  const save = async () => {
    setBusy(true);
    try {
      await adminApi.updateUser(id, form);
      setMsg({ type: 'success', text: t('Data pengguna disimpan.') });
      setEditing(false);
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally { setBusy(false); }
  };

  const reset = () => confirm(t('Reset Password'), t('Atur ulang password {email}?', { email: u.email }), async () => {
    try {
      const r = await adminApi.resetPassword(id);
      setTemp({ email: u.email, password: r.temporary_password });
    } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); }
  }, { okText: t('Reset Password'), cancelText: t('Batal') });

  const toggleStatus = () => {
    const next = u.status === 'active' ? 'disabled' : 'active';
    const run = async () => {
      try {
        await adminApi.updateUser(id, { status: next });
        setMsg({ type: 'success', text: next === 'active' ? t('Akun diaktifkan.') : t('Akun dinonaktifkan.') });
        reload();
      } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); }
    };
    if (next === 'disabled') confirm(t('Nonaktifkan'), t('Nonaktifkan akun {email}? Pengguna akan langsung keluar dari semua perangkat.', { email: u.email }), run, { okText: t('Nonaktifkan'), cancelText: t('Batal'), destructive: true });
    else run();
  };

  if (loading && !data) return <Loading />;
  if (error) return <Screen><Alert>{error}</Alert></Screen>;
  if (!u || !form) return null;
  const { store, stats } = data;
  const active = u.status === 'active';

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Txt size={22} weight="800" color={c.onPrimary}>{u.name.charAt(0).toUpperCase()}</Txt>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Strong size={17}>{u.name}</Strong>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pill tone={u.role === 'admin' ? 'dark' : 'muted'} text={u.role === 'admin' ? 'Admin' : t('Pemilik warung')} />
              <Pill tone={active ? 'good' : 'low'} text={active ? t('Aktif') : t('Nonaktif')} />
            </View>
          </View>
        </View>

        {editing ? (
          <>
            <Input label={t('Nama')} value={form.name} onChangeText={set('name')} />
            <Input label={t('Email')} autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={set('email')} />
            <Input label={t('Telepon')} keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
            <Input label={t('Alamat')} multiline value={form.address} onChangeText={set('address')} />
            {isSelf ? <Muted size={12} style={{ marginBottom: 12 }}>{t('Anda tidak dapat mengubah role akun sendiri.')}</Muted> : (
              <>
                <Select label={t('Role')} value={form.role} onChange={set('role')} options={[['user', t('Pemilik warung')], ['admin', 'Admin']]} />
                <Select label={t('Status akun')} value={form.status} onChange={set('status')} options={[['active', t('Aktif')], ['disabled', t('Nonaktif')]]} />
              </>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button variant="ghost" title={t('Batal')} onPress={() => { setForm({ name: u.name, email: u.email, phone: u.phone || '', address: u.address || '', role: u.role, status: u.status }); setEditing(false); }} />
              <Button style={{ flex: 1 }} title={busy ? t('Menyimpan...') : t('Simpan Perubahan')} busy={busy} onPress={save} />
            </View>
          </>
        ) : (
          <>
            <Row label={t('Email')} value={u.email} />
            <Row label={t('Telepon')} value={u.phone || '-'} />
            <Row label={t('Alamat')} value={u.address || '-'} />
            <Row label={t('Bergabung')} value={dateOnly(u.created_at)} />
            <Row label={t('Login terakhir')} value={u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')} />
            <Row label={t('Password')} value={u.must_change_password ? t('Sementara, belum diganti') : t('Sudah diatur pengguna')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <Button small title={t('Ubah Data')} onPress={() => setEditing(true)} />
              <Button small variant="ghost" title={t('Reset Password')} onPress={reset} />
              {!isSelf ? <Button small variant={active ? 'danger' : 'soft'} title={active ? t('Nonaktifkan') : t('Aktifkan')} onPress={toggleStatus} /> : null}
            </View>
          </>
        )}
      </Card>

      {u.role === 'user' ? (
        <>
          <StatGrid>
            <StatCard icon="cube-outline" tint="green" label={t('Produk')} value={String(stats.products)} />
            <StatCard icon="receipt-outline" tint="blue" label={t('Unit terjual')} value={num(stats.units)} />
          </StatGrid>
          <Card><Muted>{t('Total omzet')}</Muted><Txt size={22} weight="800" color="text">{rupiah(stats.revenue)}</Txt></Card>
          <Card>
            <Title style={{ marginBottom: 8 }}>{t('Toko')}</Title>
            {store ? (
              <>
                <Strong size={15}>{store.name}</Strong>
                <Muted style={{ marginTop: 4 }}>{t('Buka {open} - {close}', { open: String(store.open_time).slice(0, 5), close: String(store.close_time).slice(0, 5) })}</Muted>
                <Muted>{store.address || t('Alamat belum diisi')}</Muted>
                <Button small variant="soft" style={{ marginTop: 12 }} title={t('Lihat semua produk')} onPress={() => router.push('/produk')} />
              </>
            ) : <Muted>{t('Belum ada data toko.')}</Muted>}
          </Card>
        </>
      ) : <Card><Title>{t('Administrator')}</Title><Muted>{t('Akun admin tidak memiliki toko atau penjualan.')}</Muted></Card>}
      {temp ? <TempPasswordModal email={temp.email} password={temp.password} onClose={() => setTemp(null)} /> : null}
    </Screen>
  );
}
