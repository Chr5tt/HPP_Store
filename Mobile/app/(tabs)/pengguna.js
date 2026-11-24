import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '../../src/context/AuthContext';
import { adminApi, errorMessage } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, Button, Card, Input, ListItem, Loading, Muted, PageIntro, Pill, Screen, Select, Title } from '../../src/components/ui';
import TempPasswordModal from '../../src/components/TempPasswordModal';
import { shortDateTime } from '../../src/utils/format';

const NEW_USER = { name: '', email: '', phone: '', role: 'user', store_name: '', password: '' };

export default function Pengguna() {
  const t = useT();
  const router = useRouter();
  const [filter, setFilter] = useState({ q: '', role: '', status: '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(NEW_USER);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [temp, setTemp] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useFetch(() => adminApi.users({ role: filter.role || undefined, status: filter.status || undefined }), [filter.role, filter.status]);
  useFocusReload(reload);
  const set = (k) => (v) => setForm({ ...form, [k]: v });

  const rows = useMemo(() => {
    const q = filter.q.trim().toLowerCase();
    return (data || []).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [data, filter.q]);

  const create = async () => {
    setBusy(true);
    try {
      const body = { ...form, email: form.email.trim() };
      if (!body.password) delete body.password;
      const r = await adminApi.createUser(body);
      setMsg({ type: 'success', text: t('Akun dibuat.') });
      setForm(NEW_USER);
      setShowForm(false);
      reload();
      if (r.temporary_password) setTemp({ email: r.user.email, password: r.temporary_password });
    } catch (e) {
      setMsg({ type: 'danger', text: errorMessage(e) });
    } finally { setBusy(false); }
  };

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <PageIntro title={t('Manajemen Pengguna')} subtitle={t('Kelola akun pemilik warung dan hak akses.')}>
        <Button title={showForm ? t('Tutup') : t('+ Tambah Pengguna')} onPress={() => setShowForm((s) => !s)} />
      </PageIntro>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      {showForm ? (
        <Card>
          <Title style={{ marginBottom: 14 }}>{t('Akun baru')}</Title>
          <Input label={t('Nama')} value={form.name} onChangeText={set('name')} />
          <Input label={t('Email')} autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={set('email')} />
          <Input label={t('Telepon')} keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          <Select label={t('Role')} value={form.role} onChange={set('role')} options={[['user', t('Pemilik warung')], ['admin', 'Admin']]} />
          {form.role === 'user' ? <Input label={t('Nama toko')} value={form.store_name} onChangeText={set('store_name')} /> : null}
          <Input label={t('Password')} placeholder={t('Kosong = dibuat otomatis')} secureTextEntry value={form.password} onChangeText={set('password')} />
          <Button block title={t('Buat Akun')} busy={busy} disabled={!form.name || !form.email} onPress={create} />
        </Card>
      ) : null}

      <Input placeholder={t('Cari nama atau email...')} value={filter.q} onChangeText={(v) => setFilter({ ...filter, q: v })} />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1 }}><Select compact label={t('Role')} value={filter.role} onChange={(v) => setFilter({ ...filter, role: v })} options={[['', t('Semua role')], ['admin', 'Admin'], ['user', t('Pemilik warung')]]} /></View>
        <View style={{ flex: 1 }}><Select compact label={t('Status')} value={filter.status} onChange={(v) => setFilter({ ...filter, status: v })} options={[['', t('Semua status')], ['active', t('Aktif')], ['disabled', t('Nonaktif')]]} /></View>
      </View>

      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : null}
      {data && rows.length === 0 ? <Muted style={{ textAlign: 'center', padding: 20 }}>{t('Tidak ada pengguna.')}</Muted> : null}
      {rows.length > 0 ? (
        <Card style={{ paddingVertical: 4 }}>
          {rows.map((u, i) => (
            <ListItem
              key={u.id}
              title={u.name}
              subtitle={`${u.email} · ${u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')}`}
              right={<View style={{ gap: 4, alignItems: 'flex-end' }}><Pill tone={u.role === 'admin' ? 'dark' : 'muted'} text={u.role === 'admin' ? 'Admin' : 'User'} /><Pill tone={u.status === 'active' ? 'good' : 'low'} text={u.status === 'active' ? t('Aktif') : t('Nonaktif')} /></View>}
              last={i === rows.length - 1}
              onPress={() => router.push(`/admin/pengguna/${u.id}`)}
            />
          ))}
        </Card>
      ) : null}
      {temp ? <TempPasswordModal email={temp.email} password={temp.password} onClose={() => setTemp(null)} /> : null}
    </Screen>
  );
}
