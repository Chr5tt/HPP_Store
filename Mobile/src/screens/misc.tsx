import React, { useEffect, useState } from 'react';
import { BackHandler, View, Text } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useApp, useTheme } from '../app';
import { api, errMsg } from '../api';
import { useData } from '../hooks';
import { num } from '../format';
import { fail, toast } from '../bus';
import { Screen } from '../ui/layout';
import { Button, Card, Chips, Field, Heading, Loading, MenuGroup, Pair, Small, Stepper, Toggle } from '../ui/base';
import { Icon } from '../ui/icons';
import { ActivityList, CostEditor, HppSummary } from '../ui/shared';
import { Cost } from '../hpp';
import { tz } from '../format';
import { APP_VERSION } from '../config';
import { t } from '../i18n';

export function CalculatorScreen() {
  const C = useTheme();
  const [portions, setPortions] = useState('1');
  const [price, setPrice] = useState('');
  const [target, setTarget] = useState('50');
  const [costs, setCosts] = useState<Cost[]>([{ kind: 'bahan', name: '', emoji: '', amount: 0 }]);
  return (
    <Screen title="Kalkulator HPP" subtitle="Simulasikan biaya produksi tanpa menyimpan produk.">
      <Card bg={C.soft}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Icon name="info" size={22} color={C.green} />
          <Text style={{ flex: 1, marginLeft: 10, color: C.text, fontSize: 14 }}>{t('Hitung HPP dengan mudah tanpa menyimpan produk.')}</Text>
        </View>
      </Card>
      <Card>
        <Heading>Input perhitungan</Heading>
        <Stepper label="Jumlah porsi" value={portions} onChange={setPortions} />
        <Field label="Harga jual (Rp)" value={price} onChangeText={(v) => setPrice(v.replace(/[^\d]/g, ''))} keyboardType="number-pad" icon="wallet" />
        <Field label="Target margin (%)" value={target} onChangeText={(v) => setTarget(v.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" />
      </Card>
      <CostEditor costs={costs} onChange={setCosts} />
      <HppSummary portions={num(portions)} costs={costs} price={num(price)} target={num(target)} onSuggest={(n) => setPrice(String(n))} />
      <Button title="Hitung Lagi" kind="outline" icon="refresh" onPress={() => { setPortions('1'); setPrice(''); setTarget('50'); setCosts([{ kind: 'bahan', name: '', emoji: '', amount: 0 }]); }} />
    </Screen>
  );
}

export function ActivityScreen() {
  const { data, refreshing, refresh } = useData(() => api.get(`api/dashboard/overview?tz=${tz()}`));
  return (
    <Screen title="Aktivitas terbaru" subtitle="Kejadian terakhir di akun Anda" refreshing={refreshing} onRefresh={refresh}>
      <Card><ActivityList items={data?.activity || []} limit={50} /></Card>
    </Screen>
  );
}

export function EditHubScreen() {
  const nav = useNavigation<any>();
  const { isAdmin } = useApp();
  return (
    <Screen title="Ubah Profil" subtitle="Perbarui data akun Anda">
      <MenuGroup items={[
        { icon: 'user', label: 'Profil akun', onPress: () => nav.navigate('EditProfile') },
        ...(isAdmin ? [] : [{ icon: 'store', label: 'Data toko', onPress: () => nav.navigate('Store') }]),
        { icon: 'lock', label: 'Ganti Password', onPress: () => nav.navigate('Password') },
      ]} />
    </Screen>
  );
}

export function EditProfileScreen() {
  const nav = useNavigation<any>();
  const me = useData(() => api.get('api/auth/me'), [], false);
  const [f, setF] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (me.data && !f) setF({ name: me.data.user.name || '', email: me.data.user.email || '', phone: me.data.user.phone || '', address: me.data.user.address || '' }); }, [me.data]);
  const set = (k: string) => (v: string) => setF((s: any) => ({ ...s, [k]: v }));
  const save = async () => {
    setBusy(true);
    try { await api.put('api/profile', { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), address: f.address.trim() }); toast('Profil tersimpan.'); nav.goBack(); }
    catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <Screen title="Profil akun" subtitle="Data pribadi yang tampil di akun Anda.">
      {!f ? <Loading /> : (
        <Card>
          <Field label="Nama" value={f.name} onChangeText={set('name')} icon="user" />
          <Field label="Email" value={f.email} onChangeText={set('email')} icon="mail" keyboardType="email-address" />
          <Field label="Telepon" value={f.phone} onChangeText={set('phone')} icon="phone" keyboardType="phone-pad" />
          <Field label="Alamat" value={f.address} onChangeText={set('address')} icon="pin" />
          <Button title="Simpan Perubahan" icon="check" onPress={save} loading={busy} />
        </Card>
      )}
    </Screen>
  );
}

export function StoreScreen() {
  const nav = useNavigation<any>();
  const store = useData(() => api.get('api/store'), [], false);
  const [f, setF] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const cut = (s?: string) => (s && s.length > 5 ? s.slice(0, 5) : s || '');
  useEffect(() => { if (store.data && !f) setF({ name: store.data.name || '', open: cut(store.data.open_time), close: cut(store.data.close_time), address: store.data.address || '' }); }, [store.data]);
  const set = (k: string) => (v: string) => setF((s: any) => ({ ...s, [k]: v }));
  const save = async () => {
    setBusy(true);
    const body: any = { name: f.name.trim(), address: f.address.trim() };
    if (f.open.trim()) body.open_time = f.open.trim();
    if (f.close.trim()) body.close_time = f.close.trim();
    try { await api.put('api/store', body); toast('Data warung tersimpan.'); nav.goBack(); } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <Screen title="Data toko" subtitle="Nama, jam operasional, dan alamat warung Anda.">
      {!f ? <Loading /> : (
        <Card>
          <Field label="Nama toko" value={f.name} onChangeText={set('name')} icon="store" />
          <Field label="Jam buka (HH:MM)" value={f.open} onChangeText={set('open')} icon="clock" keyboardType="numbers-and-punctuation" />
          <Field label="Jam tutup (HH:MM)" value={f.close} onChangeText={set('close')} icon="clock" keyboardType="numbers-and-punctuation" />
          <Field label="Alamat toko" value={f.address} onChangeText={set('address')} icon="pin" />
          <Button title="Simpan Perubahan" icon="check" onPress={save} loading={busy} />
        </Card>
      )}
    </Screen>
  );
}

export function PasswordScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const forced = !!useRoute<any>().params?.forced;
  const [old, setOld] = useState('');
  const [fresh, setFresh] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!forced) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { BackHandler.exitApp(); return true; });
    return () => sub.remove();
  }, [forced]);
  const save = async () => {
    setBusy(true);
    try {
      await api.post('api/auth/change-password', { current_password: old, new_password: fresh, confirm_password: confirm });
      toast('Password diganti.');
      if (nav.canGoBack()) nav.goBack(); else nav.replace('Tabs');
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <Screen title="Ganti password" subtitle="Gunakan password yang kuat dan belum pernah Anda pakai." back={!forced}>
      <Card>
        {forced ? <Text style={{ color: C.danger, fontWeight: '700', marginBottom: 8 }}>{t('Anda memakai password sementara. Buat password baru untuk melanjutkan.')}</Text> : null}
        <Field label="Password saat ini" value={old} onChangeText={setOld} icon="lock" secure />
        <Field label="Password baru" value={fresh} onChangeText={setFresh} icon="key" secure />
        <Field label="Ulangi password baru" value={confirm} onChangeText={setConfirm} icon="key" secure />
        <Small>Minimal 8 karakter, berisi huruf dan angka.</Small>
        <Button title="Ganti Password" icon="check" onPress={save} loading={busy} style={{ marginTop: 10 }} />
      </Card>
    </Screen>
  );
}

export function SettingsScreen() {
  const C = useTheme();
  const { isAdmin, dark, setDark, lang, setLang, anim, setAnim, haptics, setHaptics } = useApp();
  const { data: s, loading, setData } = useData(() => api.get('api/settings'), [], false);
  const setRemote = async (key: string, value: any) => {
    setData({ ...(s || {}), [key]: value });
    try { await api.put('api/settings', { [key]: value }); toast('Pengaturan berhasil disimpan.'); } catch (e) { fail(errMsg(e)); }
  };
  const on = (k: string) => !!s?.[k];
  const remote = (key: string, label: string) => <Toggle key={key} label={label} value={on(key)} onChange={(v) => setRemote(key, v)} />;
  return (
    <Screen title="Pengaturan" subtitle="Atur preferensi akun dan pengalaman aplikasi.">
      {loading && !s ? <Loading /> : (
        <>
          <Card>
            <Heading>Tampilan aplikasi</Heading>
            <Small>Sesuaikan tampilan sesuai kenyamanan Anda.</Small>
            <Toggle label="Mode Gelap" value={dark} onChange={(v) => { setDark(v); api.put('api/settings', { dark_mode: v }).catch(() => {}); }} />
            <Toggle label="Animasi" value={anim} onChange={(v) => { setAnim(v); api.put('api/settings', { animations: v }).catch(() => {}); }} />
            <Toggle label="Suara Klik" value={haptics} onChange={(v) => { setHaptics(v); api.put('api/settings', { click_sound: v }).catch(() => {}); }} />
          </Card>
          <Card>
            <Heading>Bahasa</Heading>
            <Small>Pilih bahasa antarmuka aplikasi.</Small>
            <View style={{ marginTop: 8 }}>
              <Chips items={['Indonesia', 'English']} index={lang === 'en' ? 1 : 0} onChange={(i) => { const code = i === 1 ? 'en' : 'id'; setLang(code); api.put('api/settings', { language: code }).catch(() => {}); }} />
            </View>
          </Card>
          <Card>
            <Heading>{isAdmin ? 'Notifikasi admin' : 'Preferensi notifikasi'}</Heading>
            <Small>{isAdmin ? 'Pilih aktivitas pengguna yang ingin Anda terima sebagai notifikasi.' : 'Pilih notifikasi yang ingin Anda terima.'}</Small>
            {isAdmin ? (
              <>
                {remote('notif_admin_product_new', 'Produk baru')}
                {remote('notif_admin_product_edit', 'Produk diubah')}
                {remote('notif_admin_sale', 'Penjualan')}
              </>
            ) : (
              <>
                {remote('notif_orders', 'Pesanan dan penjualan')}
                {remote('notif_hpp', 'Perubahan HPP')}
                {remote('notif_weekly', 'Ringkasan mingguan')}
                {remote('notif_promo', 'Info promo')}
              </>
            )}
          </Card>
          <Card>
            <Heading>Tentang Aplikasi</Heading>
            <Pair label="WarungKu HPP" value={APP_VERSION} />
          </Card>
        </>
      )}
    </Screen>
  );
}
