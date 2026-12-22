import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, useTheme, tap } from '../app';
import { api, errMsg } from '../api';
import { useData } from '../hooks';
import { change, date, num, rp, tz } from '../format';
import { Avatar, AppText, Badge, Card, Chips, Delta, Heading, MenuGroup, Pair, Small, Tile, Titled } from '../ui/base';
import { Screen, HeaderAction } from '../ui/layout';
import { BarChart } from '../ui/charts';
import { ActivityList, FinanceCard, TopList } from '../ui/shared';
import { Icon } from '../ui/icons';
import { confirm } from '../bus';
import { t } from '../i18n';

const RANGES = ['7d', '30d', '3m', '1y'];

function Stat({ icon, bg, fg, label, value, delta, showDelta }: { icon: string; bg: string; fg: string; label: string; value: string; delta?: number | null; showDelta?: boolean }) {
  return (
    <Card style={{ flex: 1, marginHorizontal: 5 }}>
      <Tile icon={icon} bg={bg} fg={fg} size={44} />
      <Small style={{ marginTop: 8 }}>{label}</Small>
      <AppText size={18} bold>{value}</AppText>
      {showDelta ? <Delta value={delta ?? null} /> : null}
    </Card>
  );
}

export function HomeScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const { isAdmin } = useApp();
  const [range, setRange] = useState(0);
  const me = useData(() => api.get('api/auth/me'));
  const over = useData(() => api.get((isAdmin ? 'api/admin/dashboard' : 'api/dashboard/overview') + `?range=${RANGES[range]}&tz=${tz()}`), [range]);
  const notes = useData(() => (isAdmin ? Promise.resolve([]) : api.get('api/notifications?limit=30')));
  const owners = useData(() => (isAdmin ? api.get('api/admin/users?role=user') : Promise.resolve([])));

  useEffect(() => {
    if (me.data?.user?.must_change_password) nav.navigate('Password', { forced: true });
  }, [me.data?.user?.must_change_password]);

  const refresh = () => { me.reload(); over.reload(); notes.reload(); owners.reload(); };
  const d = over.data || {};
  const totals = d.totals || {}, counts = d.counts || {}, prev = d.prev || {};
  const revChange = change(num(totals.revenue), num(prev.revenue));
  const unitChange = change(num(totals.units), num(prev.units));
  const series: any[] = d.series || [];
  const name = me.data?.user?.name || '';
  const unread = (notes.data || []).filter((x: any) => !x.is_read);

  const shortcut = (icon: string, label: string, to: string, params?: any) => (
    <Pressable key={label} onPress={() => { tap(); nav.navigate(to, params); }} style={{ flex: 1, alignItems: 'center', marginHorizontal: 6, paddingVertical: 6 }}>
      <Tile icon={icon} size={56} />
      <Text numberOfLines={2} style={{ color: C.text, fontSize: 11, textAlign: 'center', marginTop: 8 }}>{t(label)}</Text>
    </Pressable>
  );

  return (
    <Screen
      title={name ? `${t('Halo,')} ${name.split(' ')[0]}!` : 'Dashboard'}
      subtitle={isAdmin ? 'Ringkasan seluruh sistem.' : 'Selamat datang di WarungKu'}
      back={false}
      left={name ? <Avatar name={name} size={46} bg="#fff" fg={C.header} /> : undefined}
      right={<HeaderAction icon="bell" badge={me.data?.unread_notifications} onPress={() => nav.navigate('Notifications')} />}
      refreshing={over.refreshing}
      onRefresh={() => { over.refresh(); refresh(); }}
    >
      <View style={{ flexDirection: 'row', marginHorizontal: -5 }}>
        {isAdmin ? (
          <>
            <Stat icon="users" bg={C.greenBg} fg={C.green} label="Pemilik Warung" value={String(num(counts.users))} />
            <Stat icon="box" bg={C.blueBg} fg={C.blueFg} label="Produk Aktif" value={String(num(counts.products))} />
          </>
        ) : (
          <>
            <Stat icon="box" bg={C.greenBg} fg={C.green} label="Produk" value={String(num(counts.products))} />
            <Stat icon="wallet" bg={C.blueBg} fg={C.blueFg} label="Laba Bersih" value={rp(num(totals.profit))} />
          </>
        )}
      </View>
      <View style={{ flexDirection: 'row', marginHorizontal: -5 }}>
        <Stat icon="receipt" bg={C.orangeBg} fg={C.orange} label="Unit Terjual" value={String(num(totals.units))} delta={unitChange} showDelta />
        <Stat icon="chart" bg={C.purpleBg} fg={C.purpleFg} label="Total Omzet" value={rp(num(totals.revenue))} delta={revChange} showDelta />
      </View>

      <Card>
        <Heading>{isAdmin ? 'Omzet seluruh toko' : 'Grafik Penjualan'}</Heading>
        <Chips items={['7 Hari', '30 Hari', '3 Bulan', '1 Tahun']} index={range} onChange={setRange} />
        <View style={{ marginTop: 8 }}>
          <BarChart series={[series.map((s) => num(s.revenue))]} labels={series.map((s) => String(s.label))} />
        </View>
      </Card>

      <FinanceCard revenue={num(totals.revenue)} cost={num(totals.cost)} profit={num(totals.profit)} change={revChange} />

      {!isAdmin ? (
        <Titled title="Pintasan" subtitle="Langsung ke fitur yang sering dipakai">
          <View style={{ flexDirection: 'row', marginHorizontal: -6 }}>
            {shortcut('plus', 'Produk Baru', 'ProductForm', { id: 0 })}
            {shortcut('receipt', 'Catat Penjualan', 'Sales')}
            {shortcut('calc', 'Kalkulator', 'Calculator')}
            {shortcut('chart', 'Laporan', 'Reports')}
          </View>
        </Titled>
      ) : null}

      <Titled title="Produk terlaris" subtitle="Berdasarkan penjualan periode ini" onSeeAll={() => nav.navigate('Products')}>
        <TopList items={d.top || []} />
      </Titled>

      {!isAdmin ? (
        <Titled title="Notifikasi" onSeeAll={() => nav.navigate('Notifications')}>
          {unread.slice(0, 2).map((x: any) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
              <Tile icon="megaphone" bg={C.orangeBg} fg={C.orange} size={40} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText size={14} bold>{x.title}</AppText>
                <Small>{date(x.created_at)}</Small>
              </View>
            </View>
          ))}
          {!unread.length ? <Small>Tidak ada notifikasi baru.</Small> : null}
        </Titled>
      ) : null}

      <Titled title="Aktivitas terbaru" subtitle="Kejadian terakhir di akun Anda" onSeeAll={() => nav.navigate('Activity')}>
        <ActivityList items={d.activity || []} limit={6} />
      </Titled>

      {isAdmin ? (
        <Titled title="Pemilik warung terbaru" onSeeAll={() => nav.navigate('Users')}>
          {(owners.data || []).slice(0, 5).map((u: any) => (
            <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
              <Avatar name={u.name} size={40} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText size={14} bold>{u.name}</AppText>
                <Small>{u.email}</Small>
              </View>
              <Badge text={u.status === 'active' ? 'Aktif' : 'Nonaktif'} level={u.status === 'active' ? 'good' : 'low'} small />
            </View>
          ))}
        </Titled>
      ) : null}
    </Screen>
  );
}

export function MenuScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const { isAdmin } = useApp();
  const items: [string, string, string, string][] = isAdmin
    ? [
        ['box', 'Semua Produk', 'Lihat produk semua toko', 'Products'], ['users', 'Pengguna', 'Kelola akun dan akses', 'Users'],
        ['chart', 'Laporan', 'Per pengguna, unduh file', 'Reports'], ['tag', 'Kategori Produk', 'Atur kategori', 'Categories'],
        ['megaphone', 'Notifikasi Massal', 'Kirim pengumuman', 'Broadcast'], ['shield', 'Audit Log', 'Pantau aktivitas sistem', 'Audit'],
        ['gear', 'Pengaturan Aplikasi', 'Pendaftaran dan kontak', 'AppSettings'], ['bell', 'Notifikasi', 'Pemberitahuan Anda', 'Notifications'],
      ]
    : [
        ['box', 'Produk', 'Bahan, biaya, dan harga', 'Products'], ['receipt', 'Penjualan', 'Catat dan lihat riwayat', 'Sales'],
        ['chart', 'Laporan', 'Omzet, HPP, dan laba', 'Reports'], ['calc', 'Kalkulator HPP', 'Hitung tanpa menyimpan', 'Calculator'],
        ['bell', 'Notifikasi', 'Pemberitahuan Anda', 'Notifications'], ['clock', 'Riwayat Aktivitas', 'Kejadian terakhir', 'Activity'],
      ];
  const rows: typeof items[] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <Screen title="Menu" subtitle={isAdmin ? 'Semua fitur administrasi' : 'Semua fitur warung Anda'} back={false}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', marginHorizontal: -6 }}>
          {r.map((it) => (
            <Card key={it[1]} onPress={() => nav.navigate(it[3])} style={{ flex: 1, marginHorizontal: 6 }}>
              <Tile icon={it[0]} size={52} />
              <AppText size={15} bold style={{ marginTop: 10 }}>{it[1]}</AppText>
              <Small>{it[2]}</Small>
            </Card>
          ))}
          {r.length === 1 ? <View style={{ flex: 1, marginHorizontal: 6 }} /> : null}
        </View>
      ))}
    </Screen>
  );
}

export function ProfileScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { signOut, isAdmin } = useApp();
  const me = useData(() => api.get('api/auth/me'));
  const u = me.data?.user || {}, s = me.data?.store || {};
  const logout = async () => {
    if (!(await confirm({ title: 'Keluar?', message: 'Kamu perlu masuk lagi.', confirmText: 'Keluar', danger: true, icon: 'logout' }))) return;
    try { await api.post('api/auth/logout'); } catch {}
    await signOut();
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: C.header, paddingTop: insets.top + 12, paddingBottom: 26, alignItems: 'center', borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <Text style={{ alignSelf: 'flex-start', marginLeft: 20, color: '#fff', fontSize: 22, fontWeight: '800' }}>{t('Profil')}</Text>
        <View style={{ marginTop: 10 }}><Avatar name={u.name || '?'} size={84} bg="#fff" fg={C.header} /></View>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 10 }}>{u.name || ' '}</Text>
        <Text style={{ color: '#fff', opacity: 0.85, marginTop: 2 }}>{u.email || ' '}</Text>
        <View style={{ marginTop: 10, backgroundColor: C.greenBg, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 6 }}>
          <Text style={{ color: C.green, fontWeight: '700' }}>{t(isAdmin ? 'Administrator' : 'Pemilik Warung')}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={me.refreshing} onRefresh={me.refresh} tintColor={C.green} />}>
        <Card>
          <Pair label="Telepon" value={u.phone || '-'} />
          <Pair label="Alamat" value={u.address || '-'} />
          {!isAdmin ? <Pair label="Toko" value={s.name || '-'} /> : null}
        </Card>
        <MenuGroup items={[
          { icon: 'edit', label: 'Ubah Profil', onPress: () => nav.navigate('EditHub') },
          { icon: 'gear', label: 'Pengaturan', onPress: () => nav.navigate('Settings') },
          { icon: 'info', label: 'Bantuan', onPress: () => nav.navigate('Contact') },
        ]} />
        <MenuGroup bg={C.dangerBg} items={[{ icon: 'logout', label: 'Keluar', danger: true, onPress: logout }]} />
      </ScrollView>
    </View>
  );
}
