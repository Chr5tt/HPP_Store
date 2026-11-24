import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useT } from '../../src/context/AuthContext';
import { adminApi, categoryApi, errorMessage, productApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import useDebounced from '../../src/hooks/useDebounced';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, Button, Card, EmptyState, Input, Loading, MarginBadge, Muted, NameWithIcon, PageIntro, Screen, Select, Strong, Txt } from '../../src/components/ui';
import { rupiah } from '../../src/utils/format';

const SORTS = [['newest', 'Terbaru'], ['name', 'Nama'], ['margin_desc', 'Margin tertinggi'], ['margin_asc', 'Margin terendah'], ['best_selling', 'Terlaris']];

function ProductCard({ p, owner, onPress }) {
  const t = useT();
  return (
    <Card onPress={onPress} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <NameWithIcon emoji={p.emoji} size={15}>{p.name}</NameWithIcon>
          <Muted size={12}>{[p.category?.name, owner ? p.User?.name : null].filter(Boolean).join(' · ') || '-'}</Muted>
        </View>
        <MarginBadge value={p.margin_percent} showLevel={false} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12, gap: 20 }}>
        <View><Muted size={11}>{t('HPP / Porsi')}</Muted><Txt weight="800" color="text">{rupiah(p.hpp_per_portion)}</Txt></View>
        <View><Muted size={11}>{t('Harga Jual')}</Muted><Txt weight="800" color="text">{rupiah(p.selling_price)}</Txt></View>
        {!owner ? <View><Muted size={11}>{t('Porsi')}</Muted><Txt weight="800" color="text">{p.portions}</Txt></View> : null}
      </View>
    </Card>
  );
}

/** Pemilik warung: daftar produk sendiri (dengan halaman berikutnya). */
function OwnerList() {
  const t = useT();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [key, setKey] = useState(0);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);

  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const { data, error, loading } = useFetch(
    () => productApi.list({ q: q || undefined, category_id: category || undefined, sort, page, limit: 10 }),
    [q, category, sort, page, key],
  );

  useEffect(() => {
    if (!data) return;
    setMeta(data.meta);
    setItems((prev) => (data.meta.page === 1 ? data.data : [...prev, ...data.data]));
  }, [data]);

  const restart = () => { setPage(1); setKey((k) => k + 1); };
  useFocusReload(restart);
  const empty = meta && meta.total === 0 && !q && !category;

  return (
    <Screen onRefresh={restart} refreshing={loading && page === 1 && items.length > 0}>
      <PageIntro title={t('Produk')} subtitle={t('Kelola produk, bahan, biaya, dan harga jual.')}>
        <Button title={t('+ Produk Baru')} onPress={() => router.push('/produk/form')} />
      </PageIntro>
      <Input placeholder={t('Cari nama produk...')} value={search} onChangeText={(v) => { setPage(1); setSearch(v); }} />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Select compact value={category} onChange={(v) => { setPage(1); setCategory(String(v)); }} label={t('Kategori')} options={[['', t('Semua kategori')], ...(categories || []).map((c) => [String(c.id), c.name])]} />
        </View>
        <View style={{ flex: 1 }}>
          <Select compact value={sort} onChange={(v) => { setPage(1); setSort(v); }} label={t('Urutkan: {label}', { label: '' })} options={SORTS.map(([v, l]) => [v, t('Urutkan: {label}', { label: t(l) })])} />
        </View>
      </View>

      <Alert>{error}</Alert>
      {loading && items.length === 0 ? <Loading /> : null}
      {empty ? <Card><EmptyState title={t('Belum ada produk')} description={t('Tekan tombol + Produk Baru di kanan atas untuk menambahkan produk pertama. HPP dan margin dihitung otomatis dari bahan dan biaya.')} actionLabel={t('+ Produk Baru')} onAction={() => router.push('/produk/form')} /></Card> : null}
      {meta && !empty && items.length === 0 && !loading ? <Muted style={{ textAlign: 'center', padding: 20 }}>{t('Tidak ada produk yang cocok dengan pencarian.')}</Muted> : null}
      {items.map((p) => <ProductCard key={p.id} p={p} onPress={() => router.push(`/produk/${p.id}`)} />)}
      {meta && items.length > 0 ? (
        <View style={{ alignItems: 'center', gap: 10, marginTop: 4 }}>
          <Muted size={12}>{t('Menampilkan {start}-{end} dari {total} {noun}', { start: 1, end: items.length, total: meta.total, noun: t('produk') })}</Muted>
          {meta.page < meta.pages ? <Button small variant="ghost" busy={loading} title={t('Berikutnya')} onPress={() => setPage(meta.page + 1)} /> : null}
        </View>
      ) : null}
    </Screen>
  );
}

/** Admin: semua produk dari semua toko. */
function AdminList() {
  const t = useT();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const { data, error, loading, reload } = useFetch(() => adminApi.products(), []);
  useFocusReload(reload);

  const categories = useMemo(() => [...new Set((data || []).map((p) => p.category?.name).filter(Boolean))].sort(), [data]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((p) => (!category || p.category?.name === category) && (!term || p.name.toLowerCase().includes(term) || (p.User?.name || '').toLowerCase().includes(term)));
  }, [data, q, category]);

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <PageIntro title={t('Semua Produk')} subtitle={t('Lihat, ubah, dan hapus produk dari semua toko.')} />
      <Input placeholder={t('Cari nama produk atau toko...')} value={q} onChangeText={setQ} />
      <View style={{ marginBottom: 14 }}>
        <Select compact value={category} onChange={(v) => setCategory(String(v))} label={t('Kategori')} options={[['', t('Semua kategori')], ...categories.map((c) => [c, c])]} />
      </View>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : null}
      {data && rows.length === 0 ? <Muted style={{ textAlign: 'center', padding: 20 }}>{t('Tidak ada produk.')}</Muted> : null}
      {rows.map((p) => <ProductCard key={p.id} p={p} owner onPress={() => router.push(`/produk/${p.id}`)} />)}
    </Screen>
  );
}

export default function Produk() {
  const { user } = useAuth();
  return user.role === 'admin' ? <AdminList /> : <OwnerList />;
}
