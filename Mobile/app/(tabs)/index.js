import { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useT } from '../../src/context/AuthContext';
import { adminApi, dashboardApi, saleApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, BarChart, Button, Card, ListItem, Loading, Muted, PageIntro, Pill, Screen, SectionTitle, StatCard, StatGrid, Strong, Txt, Title } from '../../src/components/ui';
import { dayLabel, num, rupiah, shortDateTime, weekdayShort } from '../../src/utils/format';

const pad2 = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Omzet 7 hari terakhir dari daftar penjualan. */
function lastSevenDays(sales) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ key: isoDay(d), label: weekdayShort(d), revenue: 0 });
  }
  for (const s of sales) {
    const row = days.find((x) => x.key === isoDay(new Date(s.sold_at)));
    if (row) row.revenue += s.quantity * s.unit_price;
  }
  return days;
}

/** Baris harian dari server (kunci YYYY-MM-DD) dipetakan ke 7 hari terakhir. */
function daysFromDaily(daily) {
  const byDay = new Map(daily.map((r) => [r.day, r.revenue]));
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ key: isoDay(d), label: weekdayShort(d), revenue: byDay.get(isoDay(d)) || 0 });
  }
  return out;
}

const sevenDayGroups = (days) => {
  const hi = days.reduce((a, d) => (d.revenue > a.revenue ? d : a), days[0] || { revenue: 0 });
  return days.map((d) => ({ key: d.key, label: d.label, bars: [{ value: d.revenue, tone: d === hi && d.revenue > 0 ? 'hi' : '' }] }));
};

function topProducts(sales, fallback) {
  const map = new Map();
  for (const s of sales) {
    const row = map.get(s.product_id) || { id: s.product_id, name: s.product?.name || fallback, emoji: s.product?.emoji || '🍽️', qty: 0 };
    row.qty += s.quantity;
    map.set(s.product_id, row);
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 4);
}

function PasswordBanner() {
  const { user } = useAuth();
  const t = useT();
  const router = useRouter();
  if (!user.must_change_password) return null;
  return (
    <Alert type="warning">
      {t('Password Anda masih sementara.')}{' '}
      <Txt color="warn" weight="800" onPress={() => router.push('/pengaturan?tab=password')}>{t('Ganti password sekarang')}</Txt>.
    </Alert>
  );
}

function UserDashboard() {
  const t = useT();
  const router = useRouter();
  const d = useFetch(() => dashboardApi.get(), []);
  const s = useFetch(() => saleApi.list({ limit: 200 }), []);
  const reloadAll = () => { d.reload(); s.reload(); };
  useFocusReload(reloadAll);
  const sales = s.data || [];
  const groups = useMemo(() => sevenDayGroups(lastSevenDays(sales)), [s.data]);
  const top = useMemo(() => topProducts(sales, t('Produk')), [s.data]);
  const data = d.data;

  return (
    <Screen onRefresh={reloadAll} refreshing={d.loading && Boolean(data)}>
      <PageIntro title="Dashboard" subtitle={t('Pantau performa warung Anda hari ini.')}>
        <Button title={t('+ Produk Baru')} onPress={() => router.push('/produk/form')} />
        <Button variant="soft" title={t('Kalkulator HPP')} onPress={() => router.push('/kalkulator')} />
      </PageIntro>
      <PasswordBanner />
      <Alert>{d.error}</Alert>
      {d.loading && !data ? <Loading /> : null}
      {data ? (
        <StatGrid>
          <StatCard icon="cube-outline" tint="green" label={t('Total Produk')} value={String(data.products_count)} onPress={() => router.push('/produk')} />
          <StatCard icon="receipt-outline" tint="blue" label={t('Unit Terjual')} value={num(data.total_sales)} onPress={() => router.push('/penjualan')} />
          <StatCard icon="trending-up-outline" tint="orange" label={t('Total Omzet')} value={rupiah(data.total_revenue)} onPress={() => router.push('/laporan')} />
          <StatCard icon="notifications-outline" tint="purple" label={t('Notifikasi Baru')} value={String(data.unread_notifications)} hint={data.unread_notifications > 0 ? t('Perlu ditinjau') : t('Semua sudah dibaca')} onPress={() => router.push('/notifikasi')} />
        </StatGrid>
      ) : null}

      <Card>
        <Title>{t('Ringkasan penjualan')}</Title>
        <Muted>{t('Performa omzet 7 hari terakhir')}</Muted>
        <BarChart groups={groups} />
      </Card>

      <Card>
        <Title>{t('Produk terlaris')}</Title>
        <Muted style={{ marginBottom: 6 }}>{t('Berdasarkan penjualan terbaru')}</Muted>
        {top.length === 0 ? <Muted style={{ paddingVertical: 8 }}>{t('Belum ada penjualan.')}</Muted> : null}
        {top.map((p, i) => (
          <ListItem key={p.id} left={p.emoji} title={p.name} subtitle={t('{count} porsi', { count: p.qty })} last={i === top.length - 1} onPress={() => router.push(`/produk/${p.id}`)} />
        ))}
      </Card>

      <SectionTitle>{t('Aktivitas terbaru')}</SectionTitle>
      <Card>
        {sales.length === 0 ? <Muted>{t('Belum ada aktivitas penjualan.')}</Muted> : null}
        {sales.slice(0, 5).map((x, i) => (
          <ListItem key={x.id} icon="checkmark-circle" title={t('Penjualan {name} · {qty} porsi', { name: x.product?.name, qty: x.quantity })} subtitle={dayLabel(x.sold_at)} last={i === Math.min(sales.length, 5) - 1} />
        ))}
      </Card>
    </Screen>
  );
}

function AdminDashboard() {
  const t = useT();
  const router = useRouter();
  const { user } = useAuth();
  const tz = -new Date().getTimezoneOffset();
  const st = useFetch(() => adminApi.stats(), []);
  const ov = useFetch(() => adminApi.overview({ days: 7, tz }), [tz]);
  const ow = useFetch(() => adminApi.users({ role: 'user' }), []);
  const reloadAll = () => { st.reload(); ov.reload(); ow.reload(); };
  useFocusReload(reloadAll);
  const groups = useMemo(() => sevenDayGroups(daysFromDaily(ov.data?.daily || [])), [ov.data]);
  const data = st.data;

  return (
    <Screen onRefresh={reloadAll} refreshing={st.loading && Boolean(data)}>
      <PageIntro title="Dashboard" subtitle={t('Halo, {name}. Ringkasan seluruh sistem.', { name: user.name })} />
      <PasswordBanner />
      <Alert>{st.error}</Alert>
      {st.loading && !data ? <Loading /> : null}
      {data ? (
        <StatGrid>
          <StatCard icon="people-outline" tint="green" label={t('Pemilik Warung')} value={num(data.users)} onPress={() => router.push('/pengguna')} />
          <StatCard icon="cube-outline" tint="blue" label={t('Produk Aktif')} value={num(data.products)} onPress={() => router.push('/produk')} />
          <StatCard icon="receipt-outline" tint="orange" label={t('Unit Terjual')} value={num(data.sales)} />
          <StatCard icon="trending-up-outline" tint="purple" label={t('Total Omzet')} value={rupiah(data.revenue)} />
        </StatGrid>
      ) : null}

      <Card>
        <Title>{t('Omzet seluruh toko')}</Title>
        <Muted>{t('Performa omzet 7 hari terakhir')}</Muted>
        {ov.data ? <BarChart groups={groups} /> : <Loading />}
      </Card>

      <Card>
        <Title>{t('Produk terlaris')}</Title>
        <Muted style={{ marginBottom: 6 }}>{t('Dari seluruh toko')}</Muted>
        {ov.data && ov.data.top_products.length === 0 ? <Muted>{t('Belum ada penjualan.')}</Muted> : null}
        {ov.data?.top_products.map((p, i, arr) => (
          <ListItem key={p.id} left={p.emoji || '🍽️'} title={p.name} subtitle={t('{count} porsi', { count: num(p.units) })} last={i === arr.length - 1} onPress={() => router.push(`/produk/${p.id}`)} />
        ))}
      </Card>

      <SectionTitle action={t('Lihat semua')} onAction={() => router.push('/pengguna')}>{t('Pemilik warung terbaru')}</SectionTitle>
      <Card>
        {ow.data && ow.data.length === 0 ? <Muted>{t('Belum ada pemilik warung.')}</Muted> : null}
        {ow.data?.slice(0, 5).map((u, i, arr) => (
          <ListItem key={u.id} title={u.name} subtitle={`${u.email} · ${u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')}`} right={<Pill tone={u.status === 'active' ? 'good' : 'low'} text={u.status === 'active' ? t('Aktif') : t('Nonaktif')} />} last={i === arr.length - 1} onPress={() => router.push(`/admin/pengguna/${u.id}`)} />
        ))}
      </Card>
    </Screen>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  return user.role === 'admin' ? <AdminDashboard /> : <UserDashboard />;
}
