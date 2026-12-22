import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../app';
import { api, errMsg } from '../api';
import { useData } from '../hooks';
import { date, num, rp } from '../format';
import { ask, confirm, fail, info, secret, toast } from '../bus';
import { Screen } from '../ui/layout';
import { ListRow } from '../ui/swipe';
import { Avatar, AppText, Badge, Button, Card, Chips, Empty, Field, Heading, Loading, Pair, Select, Small, Toggle } from '../ui/base';
import { actionLabel } from '../ui/shared';
import { t } from '../i18n';

/* ---------- Pengguna ---------- */
export function UsersScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const users = useData(() => api.get('api/admin/users'));
  const [q, setQ] = useState('');
  const [role, setRole] = useState(0);
  const list = useMemo(() => (users.data || []).filter((u: any) => {
    const m = role === 0 || (role === 1 && u.role === 'user') || (role === 2 && u.role === 'admin') || (role === 3 && u.status !== 'active');
    return m && `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase());
  }), [users.data, q, role]);
  const remove = async (u: any) => {
    const w = await ask({ title: 'Hapus akun permanen', label: `Ketik HAPUS untuk menghapus ${u.email}`, confirmText: 'Hapus', danger: true });
    if (w === null) return;
    if (w !== 'HAPUS') return fail('Ketik HAPUS untuk melanjutkan.');
    try { await api.del(`api/admin/users/${u.id}`); toast('Akun berhasil dihapus.'); users.reload(); } catch (e) { fail(errMsg(e)); }
  };
  return (
    <Screen title="Manajemen Pengguna" subtitle="Kelola akun pemilik warung dan hak akses." scroll={false} fab={{ onPress: () => nav.navigate('UserDetail', { id: 0 }) }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Field value={q} onChangeText={setQ} icon="search" placeholder="Cari nama atau email" />
        <Chips items={['Semua', 'Pemilik', 'Admin', 'Nonaktif']} index={role} onChange={setRole} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(u) => String(u.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={users.refreshing} onRefresh={users.refresh} tintColor={C.green} />}
        ListEmptyComponent={users.loading ? <Loading /> : <Empty text="Pengguna tidak ditemukan." />}
        renderItem={({ item: u }) => (
          <ListRow
            icon={u.role === 'admin' ? 'shield' : 'user'}
            title={u.name}
            lines={[u.email]}
            tag={u.status === 'active' ? (u.role === 'admin' ? 'Administrator' : t('Aktif')) : t('Nonaktif')}
            actions={[{ icon: 'eye', onPress: () => nav.navigate('UserDetail', { id: u.id }) }]}
            onPress={() => nav.navigate('UserDetail', { id: u.id })}
            onDelete={() => remove(u)}
          />
        )}
      />
    </Screen>
  );
}

export function UserDetailScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const { id } = useRoute<any>().params;
  const detail = useData(() => (id ? api.get(`api/admin/users/${id}`) : Promise.resolve({})), [id], false);
  const [f, setF] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const u = id ? detail.data?.user || {} : {};
  const store = detail.data?.store || {}, stats = detail.data?.stats || {};
  const active = u.status !== 'disabled';
  useEffect(() => {
    if (f || !detail.data) return;
    setF({ name: u.name || '', email: u.email || '', phone: u.phone || '', address: u.address || '', shop: '', password: '', role: u.role === 'admin' ? 1 : 0, status: active ? 0 : 1 });
  }, [detail.data]);
  const set = (k: string) => (v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const temp = async (pw?: string) => { if (!pw) { toast('Akun dibuat.'); nav.goBack(); return; } await secret('Password sementara', pw); nav.goBack(); };

  const save = async () => {
    setBusy(true);
    const body: any = { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), address: f.address.trim(), role: ['user', 'admin'][f.role], status: ['active', 'disabled'][f.status] };
    try {
      if (!id) { body.store_name = f.shop.trim(); body.password = f.password; const r = await api.post('api/admin/users', body); await temp(r?.temporary_password); }
      else { await api.put(`api/admin/users/${id}`, body); toast('Data pengguna disimpan.'); nav.goBack(); }
    } catch (e) { fail(errMsg(e)); }
    setBusy(false);
  };
  const reset = async () => {
    if (!(await confirm({ title: 'Reset password', message: `Atur ulang password ${u.email}? Password sementara baru akan dibuat dan sesi login lamanya berakhir.` }))) return;
    try { const r = await api.post(`api/admin/users/${id}/reset-password`, {}); await temp(r?.temporary_password); } catch (e) { fail(errMsg(e)); }
  };
  const toggle = async () => {
    if (!(await confirm({ title: active ? 'Nonaktifkan akun' : 'Aktifkan', message: active ? 'Pengguna akan langsung keluar dari semua perangkat.' : u.email, confirmText: active ? 'Nonaktifkan' : 'Aktifkan', danger: active }))) return;
    try { await api.put(`api/admin/users/${id}`, { status: active ? 'disabled' : 'active' }); toast(active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.'); nav.goBack(); } catch (e) { fail(errMsg(e)); }
  };
  const remove = async () => {
    const w = await ask({ title: 'Hapus akun permanen', label: 'Ketik HAPUS untuk melanjutkan', confirmText: 'Hapus', danger: true });
    if (w === null) return;
    if (w !== 'HAPUS') return fail('Ketik HAPUS untuk melanjutkan.');
    try { await api.del(`api/admin/users/${id}`); toast('Akun berhasil dihapus.'); nav.goBack(); } catch (e) { fail(errMsg(e)); }
  };

  return (
    <Screen title={id ? 'Profil Pengguna' : 'Akun baru'}>
      {!f ? <Loading /> : (
        <>
          {id ? (
            <>
              <Card>
                <View style={{ alignItems: 'center' }}>
                  <Avatar name={u.name} size={76} />
                  <AppText size={20} bold style={{ marginTop: 8 }}>{u.name}</AppText>
                  <Small>{u.email}</Small>
                  <View style={{ marginTop: 8 }}><Badge text={active ? 'Aktif' : 'Nonaktif'} level={active ? 'good' : 'low'} /></View>
                </View>
                <Pair label="Bergabung" value={date(u.created_at)} />
                <Pair label="Login terakhir" value={u.last_login_at ? date(u.last_login_at) : t('Belum pernah')} />
                <Pair label="Password" value={u.must_change_password ? t('Sementara, belum diganti') : t('Sudah diatur pengguna')} />
              </Card>
              <Card>
                <Pair label="Produk" value={String(num(stats.products))} />
                <Pair label="Unit terjual" value={String(num(stats.units))} />
                <Pair label="Total omzet" value={rp(num(stats.revenue))} />
              </Card>
              {store.name ? (
                <Card>
                  <Heading>Toko</Heading>
                  <Pair label={store.name} value={store.open_time && store.close_time ? `${store.open_time.slice(0, 5)} - ${store.close_time.slice(0, 5)}` : ''} />
                  <Small>{store.address || t('Alamat belum diisi')}</Small>
                </Card>
              ) : null}
            </>
          ) : null}
          <Card>
            <Heading>{id ? 'Ubah Data' : 'Akun baru'}</Heading>
            <Field label="Nama" value={f.name} onChangeText={set('name')} icon="user" />
            <Field label="Email" value={f.email} onChangeText={set('email')} icon="mail" keyboardType="email-address" />
            <Field label="Telepon" value={f.phone} onChangeText={set('phone')} icon="phone" keyboardType="phone-pad" />
            <Field label="Alamat" value={f.address} onChangeText={set('address')} icon="pin" />
            {!id ? <Field label="Nama toko" value={f.shop} onChangeText={set('shop')} icon="store" /> : null}
            {!id ? <Field label="Password (kosong = dibuat otomatis)" value={f.password} onChangeText={set('password')} icon="lock" secure /> : null}
            <Select label="Role" options={['user', 'admin']} index={f.role} onChange={set('role')} />
            <Select label="Status akun" options={['active', 'disabled']} index={f.status} onChange={set('status')} />
            <Button title={id ? 'Simpan Perubahan' : 'Buat akun'} icon="check" onPress={save} loading={busy} />
          </Card>
          {id ? (
            <>
              <Button title="Reset Password" kind="outline" icon="key" onPress={reset} />
              <Button title={active ? 'Nonaktifkan akun' : 'Aktifkan'} kind="outline" icon="ban" onPress={toggle} />
              <Button title="Hapus akun" kind="danger" icon="trash" onPress={remove} />
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/* ---------- Kategori ---------- */
export function CategoriesScreen() {
  const C = useTheme();
  const cats = useData(() => api.get('api/categories'));
  const add = async () => {
    const name = await ask({ title: 'Tambah kategori', label: 'Nama kategori', confirmText: 'Tambah' });
    if (!name) return;
    try { await api.post('api/admin/categories', { name }); toast('Kategori ditambahkan.'); cats.reload(); } catch (e) { fail(errMsg(e)); }
  };
  const remove = async (c: any) => {
    if (!(await confirm({ title: 'Hapus kategori', message: `Hapus kategori "${c.name}"? Produk yang memakai kategori ini tidak ikut terhapus, tetapi kategorinya menjadi "Tanpa kategori".`, confirmText: 'Hapus', danger: true }))) return;
    try { await api.del(`api/admin/categories/${c.id}`); toast('Kategori berhasil dihapus.'); cats.reload(); } catch (e) { fail(errMsg(e)); }
  };
  return (
    <Screen title="Kategori Produk" subtitle="Atur kategori produk yang digunakan seluruh pengguna." scroll={false} fab={{ onPress: add }}>
      <FlatList
        data={cats.data || []}
        keyExtractor={(c: any) => String(c.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={cats.refreshing} onRefresh={cats.refresh} tintColor={C.green} />}
        ListEmptyComponent={cats.loading ? <Loading /> : <Empty text="Belum ada kategori." />}
        renderItem={({ item: c }) => <ListRow icon="tag" title={c.name} onDelete={() => remove(c)} />}
      />
    </Screen>
  );
}

/* ---------- Notifikasi massal ---------- */
export function BroadcastScreen() {
  const nav = useNavigation<any>();
  const users = useData(() => api.get('api/admin/users?role=user&status=active'), [], false);
  const list: any[] = users.data || [];
  const [kind, setKind] = useState(0);
  const [who, setWho] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const kinds = ['announcement', 'promo', 'direct'];
  const send = async () => {
    const single = kind === 2;
    const msg = single ? `${t('Kirim notifikasi ini ke')} ${list[who]?.name || ''}?` : t('Kirim notifikasi ini ke semua pemilik warung aktif?');
    if (!(await confirm({ title: 'Kirim broadcast', message: msg, confirmText: 'Kirim' }))) return;
    setBusy(true);
    try {
      const payload: any = { title: title.trim(), body: body.trim(), kind: kinds[kind] };
      if (single && list.length) payload.user_id = list[who].id;
      const r = await api.post('api/admin/notifications/broadcast', payload);
      toast(`${t('Terkirim ke')} ${num(r?.sent)} ${t('pengguna')}.`);
      nav.goBack();
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <Screen title="Notifikasi Massal" subtitle="Kirim pengumuman kepada seluruh pemilik warung aktif.">
      <Card>
        <Heading>Buat pengumuman</Heading>
        <Select label="Jenis pesan" options={[t('Pengumuman (semua pengguna aktif)'), t('Promo & tips (hanya yang mengaktifkan Info promo)'), t('Pesan ke satu pengguna')]} index={kind} onChange={setKind} />
        <Select label="Penerima" options={list.map((u) => u.name)} index={who} onChange={setWho} disabled={kind !== 2} />
        <Field label="Judul notifikasi" value={title} onChangeText={setTitle} />
        <Field label="Isi pesan" value={body} onChangeText={setBody} multiline />
        <Button title="Kirim" onPress={send} loading={busy} />
      </Card>
    </Screen>
  );
}

/* ---------- Audit log ---------- */
export function AuditScreen() {
  const C = useTheme();
  const logs = useData(() => api.get('api/admin/audit-logs'));
  const [q, setQ] = useState('');
  const list = useMemo(() => (logs.data || []).filter((a: any) => `${a.actor_email} ${a.action} ${actionLabel(a.action)}`.toLowerCase().includes(q.trim().toLowerCase())), [logs.data, q]);
  return (
    <Screen title="Audit Log Aktivitas" subtitle="Pantau aktivitas penting yang dilakukan pada sistem (200 terbaru)." scroll={false}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><Field value={q} onChangeText={setQ} icon="search" placeholder="Cari email atau tindakan..." /></View>
      <FlatList
        data={list}
        keyExtractor={(a: any, i) => String(a.id ?? i)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={logs.refreshing} onRefresh={logs.refresh} tintColor={C.green} />}
        ListEmptyComponent={logs.loading ? <Loading /> : <Empty text="Tidak ada data." />}
        renderItem={({ item: a }) => (
          <ListRow
            icon="shield" tone={[C.blueBg, C.blueFg]}
            title={actionLabel(a.action)}
            lines={[a.actor_email, date(a.created_at)]}
            value={a.ip}
            onPress={() => info(actionLabel(a.action), `IP: ${a.ip}\n${t('Perangkat')}: ${a.device}\n${a.entity ?? ''}\n${typeof a.meta === 'string' ? a.meta : JSON.stringify(a.meta ?? '')}`)}
          />
        )}
      />
    </Screen>
  );
}

/* ---------- Pengaturan aplikasi ---------- */
export function AppSettingsScreen() {
  const nav = useNavigation<any>();
  const cfg = useData(() => api.get('api/public/config'), [], false);
  const [f, setF] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (cfg.data && !f) { const c = cfg.data.contact || {}; setF({ open: !!cfg.data.registration_open, wa: c.whatsapp || '', email: c.email || '', ig: c.instagram || '', web: c.website || '' }); }
  }, [cfg.data]);
  const set = (k: string) => (v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const save = async () => {
    setBusy(true);
    try {
      await api.put('api/admin/app-settings', { registration_open: f.open, contact_whatsapp: f.wa.trim(), contact_email: f.email.trim(), contact_instagram: f.ig.trim(), contact_website: f.web.trim() });
      toast('Pengaturan disimpan.');
      nav.goBack();
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <Screen title="Pengaturan Aplikasi" subtitle="Kelola konfigurasi umum dan informasi kontak aplikasi.">
      {!f ? <Loading /> : (
        <>
          <Card>
            <Heading>Pendaftaran pengguna</Heading>
            <Toggle label="Izinkan pemilik warung membuat akun baru" value={f.open} onChange={set('open')} />
          </Card>
          <Card>
            <Heading>Informasi kontak</Heading>
            <Field label="WhatsApp" value={f.wa} onChangeText={set('wa')} icon="whatsapp" keyboardType="phone-pad" />
            <Field label="Email" value={f.email} onChangeText={set('email')} icon="mail" keyboardType="email-address" />
            <Field label="Instagram" value={f.ig} onChangeText={set('ig')} icon="instagram" />
            <Field label="Website" value={f.web} onChangeText={set('web')} icon="globe" keyboardType="url" />
          </Card>
          <Button title="Simpan Perubahan" icon="check" onPress={save} loading={busy} />
        </>
      )}
    </Screen>
  );
}
