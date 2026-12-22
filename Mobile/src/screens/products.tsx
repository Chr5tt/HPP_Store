import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useApp, useTheme } from '../app';
import { api, errMsg } from '../api';
import { useData, useDebounced } from '../hooks';
import { num, pct, rp, date } from '../format';
import { level } from '../hpp';
import { ask, confirm, fail, toast } from '../bus';
import { Screen } from '../ui/layout';
import { ListRow } from '../ui/swipe';
import { AppText, Badge, Button, Card, Chips, Empty, Field, Heading, Loading, Pair, Small, Select, Stepper, Tile, marginBadge, levelText } from '../ui/base';
import { CostEditor, HppSummary, IconPicker } from '../ui/shared';
import { t } from '../i18n';

const SORTS = ['newest', 'best_selling', 'margin_desc', 'margin_asc', 'name'];

export function ProductsScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const { isAdmin } = useApp();
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim());
  const [sort, setSort] = useState(0);
  const [cat, setCat] = useState(0);
  const prods = useData(
    () => (isAdmin ? api.get('api/admin/products?q=' + encodeURIComponent(dq)) : api.get(`api/products?limit=100&q=${encodeURIComponent(dq)}&sort=${SORTS[sort]}`)),
    [dq, sort, isAdmin],
  );
  const cats = useData(() => api.get('api/categories'), [], false);
  const categories: any[] = cats.data || [];
  const list: any[] = useMemo(() => (prods.data || []).filter((p: any) => cat === 0 || p.category_id === cat), [prods.data, cat]);

  const remove = async (p: any) => {
    if (!(await confirm({ title: 'Hapus produk', message: `Hapus "${p.name}"? Riwayat penjualan tetap tersimpan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await api.del(`api/products/${p.id}`); toast('Produk berhasil dihapus.'); prods.reload(); } catch (e) { fail(errMsg(e)); }
  };
  const addStock = async (p: any) => {
    const v = await ask({ title: 'Tambah stok', label: 'Jumlah porsi', keyboard: 'number-pad', confirmText: 'Tambah' });
    if (v === null) return;
    try { await api.post(`api/products/${p.id}/stock`, { quantity: num(v) }); toast('Stok berhasil ditambah.'); prods.reload(); } catch (e) { fail(errMsg(e)); }
  };

  return (
    <Screen title={isAdmin ? 'Semua Produk' : 'Produk'} subtitle={isAdmin ? 'Lihat, ubah, dan hapus produk dari semua toko.' : 'Kelola produk, bahan, biaya, dan harga jual.'} scroll={false}
      fab={isAdmin ? undefined : { onPress: () => nav.navigate('ProductForm', { id: 0 }) }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Field value={q} onChangeText={setQ} icon="search" placeholder={isAdmin ? 'Cari nama produk atau toko...' : 'Cari nama produk...'} />
        <Chips items={['Semua kategori', ...categories.map((c) => c.name)]} index={Math.max(0, [0, ...categories.map((c) => c.id)].indexOf(cat))} onChange={(i) => setCat(i === 0 ? 0 : categories[i - 1].id)} />
        {!isAdmin ? <Chips items={['Terbaru', 'Terlaris', 'Margin tinggi', 'Margin rendah', 'Nama']} index={sort} onChange={setSort} /> : null}
      </View>
      <FlatList
        data={list}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={prods.refreshing} onRefresh={prods.refresh} tintColor={C.green} />}
        ListEmptyComponent={prods.loading ? <Loading /> : <Empty text={!dq && cat === 0 ? 'Belum ada produk' : 'Tidak ada produk yang cocok dengan pencarian.'} />}
        renderItem={({ item: p }) => (
          <ListRow
            icon={'p:' + p.emoji}
            title={p.name}
            tag={p.category?.name || t('Tanpa kategori')}
            value={rp(p.selling_price)}
            lines={[
              p.User ? `${t('Pemilik')}: ${p.User.name}` : '',
              `HPP: ${rp(p.hpp_per_portion)}, Margin: ${p.margin_percent == null ? '-' : pct(p.margin_percent)}`,
              isAdmin ? '' : p.stock > 0 ? `${t('Sisa Porsi')}: ${p.stock}` : t('Habis'),
            ]}
            actions={[...(isAdmin ? [] : [{ icon: 'plus', onPress: () => addStock(p) }]), { icon: 'edit', onPress: () => nav.navigate('ProductForm', { id: p.id }) }]}
            onPress={() => nav.navigate('ProductDetail', { id: p.id })}
            onDelete={() => remove(p)}
          />
        )}
      />
    </Screen>
  );
}

export function ProductDetailScreen() {
  const C = useTheme();
  const nav = useNavigation<any>();
  const { id } = useRoute<any>().params;
  const { data: p, loading, refreshing, refresh, reload } = useData(() => api.get(`api/products/${id}`), [id]);
  if (loading && !p) return <Screen title="Detail produk"><Loading /></Screen>;
  if (!p) return <Screen title="Detail produk"><Empty text="Data tidak ditemukan." /></Screen>;
  const lvl = level(p.margin_percent);
  const sell = async () => {
    const v = await ask({ title: 'Catat penjualan', label: 'Jumlah porsi', keyboard: 'number-pad', initial: '1', confirmText: 'Catat' });
    if (v === null) return;
    try { await api.post(`api/products/${p.id}/sales`, { quantity: num(v) }); toast('Penjualan dicatat.'); reload(); } catch (e) { fail(errMsg(e)); }
  };
  const addStock = async () => {
    const v = await ask({ title: 'Tambah stok', label: 'Jumlah porsi', keyboard: 'number-pad', confirmText: 'Tambah' });
    if (v === null) return;
    try { await api.post(`api/products/${p.id}/stock`, { quantity: num(v) }); toast('Stok berhasil ditambah.'); reload(); } catch (e) { fail(errMsg(e)); }
  };
  const remove = async () => {
    if (!(await confirm({ title: 'Hapus produk', message: `Hapus "${p.name}"? Riwayat penjualan tetap tersimpan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await api.del(`api/products/${p.id}`); toast('Produk berhasil dihapus.'); nav.goBack(); } catch (e) { fail(errMsg(e)); }
  };
  return (
    <Screen title="Detail produk" refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Tile icon={'p:' + p.emoji} size={72} />
          <View style={{ flex: 1, marginLeft: 16 }}>
            <AppText size={22} bold>{p.name}</AppText>
            <View style={{ marginTop: 6 }}><Badge text={p.category?.name || 'Tanpa kategori'} level="cat" /></View>
          </View>
        </View>
      </Card>
      <Card>
        <Pair label="Harga jual" value={rp(p.selling_price)} />
        <Pair label="HPP per porsi" value={rp(p.hpp_per_portion)} />
        <Pair label="Laba per porsi" value={rp(p.profit_per_portion)} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
          <Text style={{ color: C.muted, fontSize: 14 }}>{t('Margin')}</Text>
          {marginBadge(p.margin_percent, lvl, true)}
        </View>
        <Pair label="Sisa Porsi" value={`${p.stock} ${t('porsi')}`} />
      </Card>
      <Card bg={C.panel}>
        <Heading>Catat penjualan</Heading>
        <Small>Harga jual dan HPP saat ini disimpan bersama transaksi.</Small>
        <Button title="Catat penjualan" onPress={sell} style={{ marginTop: 10 }} />
        <Button title="Tambah stok" kind="soft" onPress={addStock} />
      </Card>
      <Button title="Edit Produk" kind="soft" onPress={() => nav.navigate('ProductForm', { id: p.id })} />
      <Button title="Hapus" kind="danger" icon="trash" onPress={remove} />

      <Card>
        <Heading>Komponen biaya produksi</Heading>
        {(p.items || []).map((c: any, i: number) => <Pair key={i} label={`${c.name} (${c.kind === 'bahan' ? t('Bahan') : t('Biaya')})`} value={rp(c.amount)} />)}
      </Card>

      <Card>
        <Heading>Riwayat perubahan HPP</Heading>
        <Small>Catatan setiap perubahan HPP, harga jual, dan margin produk.</Small>
        {!(p.history || []).length ? <Small style={{ marginTop: 8 }}>Belum ada riwayat.</Small> : null}
        {(p.history || []).map((h: any, i: number) => {
          const m = h.margin_percent ?? (h.selling_price > 0 ? Math.round(((h.selling_price - h.hpp_per_portion) * 1000) / h.selling_price) / 10 : null);
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.panel, borderRadius: 16, padding: 12, marginTop: 10 }}>
              <Tile icon="clock" size={40} bg={i === 0 ? C.green : C.soft} fg={i === 0 ? C.onGreen : C.green} />
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <AppText size={14} bold>{date(h.created_at) + (i === 0 ? '  ·  ' + t('Terbaru') : '')}</AppText>
                <Small>{`HPP ${rp(h.hpp_per_portion)}  ·  ${t('Harga jual')} ${rp(h.selling_price)}`}</Small>
              </View>
              {marginBadge(m, level(m))}
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

export function ProductFormScreen() {
  const nav = useNavigation<any>();
  const { id } = useRoute<any>().params;
  const cats = useData(() => api.get('api/categories'), [], false);
  const prod = useData(() => (id ? api.get(`api/products/${id}`) : Promise.resolve(null)), [id], false);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('bowl');
  const [catIdx, setCatIdx] = useState(0);
  const [portions, setPortions] = useState('1');
  const [sell, setSell] = useState('');
  const [target, setTarget] = useState('50');
  const [costs, setCosts] = useState<any[]>([{ kind: 'bahan', name: '', emoji: '', amount: 0 }]);
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const categories: any[] = cats.data || [];

  useEffect(() => {
    if (ready) return;
    if (id && !prod.data) return;
    const p = prod.data;
    if (p) {
      setName(p.name); setIcon(p.emoji || 'bowl'); setPortions(String(p.portions)); setSell(String(p.selling_price));
      if (p.items?.length) setCosts(p.items.map((c: any) => ({ kind: c.kind, name: c.name, emoji: c.emoji || '', amount: num(c.amount) })));
    }
    if (cats.data) {
      if (p) { const i = cats.data.findIndex((c: any) => c.id === p.category_id); setCatIdx(i < 0 ? 0 : i + 1); }
      setReady(true);
    }
  }, [prod.data, cats.data, ready, id]);

  const save = async () => {
    setBusy(true);
    const body = {
      name: name.trim(), emoji: icon, category_id: catIdx === 0 ? null : categories[catIdx - 1].id,
      portions: Math.max(1, Math.round(num(portions))), selling_price: num(sell), target_margin: num(target),
      items: costs.filter((c) => c.name.trim() || c.amount > 0).map((c) => ({ ...c, name: c.name.trim() })),
    };
    try {
      if (id) await api.put(`api/products/${id}`, body); else await api.post('api/products', body);
      toast('Produk tersimpan.');
      nav.goBack();
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };

  return (
    <Screen title={id ? 'Edit Produk' : 'Produk Baru'}>
      {!ready ? <Loading /> : (
        <>
          <Card>
            <Heading>Informasi produk</Heading>
            <Field label="Nama produk" value={name} onChangeText={setName} icon="tag" />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
              <Tile icon={'p:' + icon} size={56} />
              <Text onPress={() => setPicker(true)} style={{ marginLeft: 14, fontWeight: '700', fontSize: 15, color: '#0B6B45' }}>{t('Pilih ikon produk')}</Text>
            </View>
            <Select label="Kategori" options={[t('Tanpa kategori'), ...categories.map((c) => c.name)]} index={catIdx} onChange={setCatIdx} />
          </Card>
          <Card>
            <Stepper label="Jumlah Porsi" value={portions} onChange={setPortions} />
            <Field label="Harga jual per porsi (Rp)" value={sell} onChangeText={(v) => setSell(v.replace(/[^\d]/g, ''))} keyboardType="number-pad" icon="wallet" />
            <Field label="Target margin (%)" value={target} onChangeText={(v) => setTarget(v.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" />
          </Card>
          <CostEditor costs={costs} onChange={setCosts} />
          <HppSummary portions={num(portions)} costs={costs} price={num(sell)} target={num(target)} onSuggest={(n) => setSell(String(n))} />
          <Button title="Simpan Produk" icon="check" onPress={save} loading={busy} />
          <IconPicker visible={picker} current={icon} onPick={(k) => { setIcon(k); setPicker(false); }} onClose={() => setPicker(false)} />
        </>
      )}
    </Screen>
  );
}
