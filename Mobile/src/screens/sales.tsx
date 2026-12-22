import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useTheme } from '../app';
import { api, errMsg } from '../api';
import { useData } from '../hooks';
import { dateTimeLong, num, rp, date, tzName } from '../format';
import { ask, confirm, fail, toast } from '../bus';
import { Screen } from '../ui/layout';
import { ListRow } from '../ui/swipe';
import { AppText, Button, Card, Chips, Empty, Field, Heading, Loading, Select, Small, Stepper } from '../ui/base';
import { Icon } from '../ui/icons';
import { useDateTimePicker } from '../ui/datetime';
import { t } from '../i18n';

const saleName = (s: any) => (s.product ? s.product.name : t('Produk dihapus'));

export function SalesScreen() {
  const C = useTheme();
  const sales = useData(() => api.get('api/sales?limit=200'));
  const prods = useData(() => api.get('api/products?limit=100'));
  const [pi, setPi] = useState(0);
  const [qty, setQty] = useState('1');
  const [at, setAt] = useState<Date | null>(null); // null = otomatis (waktu saat dicatat)
  const [range, setRange] = useState(0);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const dt = useDateTimePicker();
  const products: any[] = prods.data || [];

  const options = [t('Pilih produk'), ...products.map((p) => `${p.name} (${rp(p.selling_price)}), ${p.stock > 0 ? t('sisa {n} porsi').replace('{n}', String(p.stock)) : t('habis')}`)];

  const { list, sum, profit } = useMemo(() => {
    const days = [0, 6, 29];
    let from = 0;
    if (range < 3) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days[range]); from = d.getTime(); }
    const needle = q.trim().toLowerCase();
    let sum = 0, profit = 0;
    const list = (sales.data || []).filter((s: any) => new Date(s.sold_at).getTime() >= from && saleName(s).toLowerCase().includes(needle));
    for (const s of list) { sum += s.quantity * s.unit_price; profit += s.quantity * (s.unit_price - s.unit_hpp); }
    return { list, sum, profit };
  }, [sales.data, range, q]);

  const record = async () => {
    if (pi === 0) return fail('Pilih produk terlebih dahulu.');
    const p = products[pi - 1];
    const n = Math.max(1, Math.round(num(qty)));
    if (!(await confirm({ title: 'Catat penjualan', message: `${t('Catat penjualan')} ${p.name}, ${n} ${t('porsi')}, ${rp(n * p.selling_price)}?`, confirmText: 'Catat' }))) return;
    setBusy(true);
    try {
      await api.post(`api/products/${p.id}/sales`, { quantity: n, sold_at: (at ?? new Date()).toISOString() });
      toast('Penjualan dicatat.');
      setQty('1'); setAt(null);
      sales.reload(); prods.reload();
    } catch (e) { fail(errMsg(e)); }
    setBusy(false);
  };
  const remove = async (s: any) => {
    const reason = await ask({ title: 'Hapus catatan penjualan', label: 'Alasan (min. 5 huruf)', confirmText: 'Hapus', danger: true });
    if (reason === null) return;
    try {
      await api.del(`api/sales/${s.id}`, { reason, tz: tzName() });
      toast('Catatan penjualan dihapus, stok porsi dikembalikan, dan admin sudah diberi tahu.');
      sales.reload(); prods.reload();
    } catch (e) { fail(errMsg(e)); }
  };

  const header = (
    <View>
      <Card>
        <Heading>Catat penjualan baru</Heading>
        <Select label="Pilih produk" options={options} index={pi} onChange={setPi} />
        <Stepper label="Jumlah" value={qty} onChange={setQty} />
        <Small style={{ marginTop: 8, marginLeft: 6 }}>Tanggal & waktu</Small>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <View style={{ flex: 1, marginLeft: 6 }}>
            <AppText size={15} bold>{dateTimeLong(at ?? new Date())}</AppText>
            {!at ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}><Icon name="clock" size={16} color={C.green} /><Text style={{ color: C.green, fontWeight: '700', marginLeft: 5 }}>{t('otomatis')}</Text></View> : null}
          </View>
          {at ? <Pressable onPress={() => setAt(null)} hitSlop={8} style={{ marginRight: 14 }}><Text style={{ color: C.green, fontWeight: '700' }}>{t('Otomatis')}</Text></Pressable> : null}
          <Pressable hitSlop={8} onPress={async () => { const d = await dt.pick(at ?? new Date(), { time: true, max: new Date() }); if (d) setAt(d); }}>
            <Icon name="calendar" size={28} color={C.green} />
          </Pressable>
        </View>
        <Button title="Catat" onPress={record} loading={busy} style={{ marginTop: 12 }} />
      </Card>
      <Chips items={['Hari ini', '7 Hari', '30 Hari', 'Semua']} index={range} onChange={setRange} />
      <Card bg={C.header} style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.navIndicator, alignItems: 'center', justifyContent: 'center' }}><Icon name="wallet" size={24} color="#fff" /></View>
          <View style={{ marginLeft: 12 }}>
            <Text style={{ color: '#fff', opacity: 0.8, fontSize: 13 }}>{t('Total Penjualan')}</Text>
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{rp(sum)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          {[['receipt', 'Transaksi', String(list.length)], ['trendup', 'Laba', rp(profit)]].map(([ic, lb, v], i) => (
            <View key={lb} style={{ flex: 1, backgroundColor: C.navIndicator, borderRadius: 14, padding: 12, marginLeft: i ? 10 : 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={ic} size={14} color="#fff" /><Text style={{ color: '#fff', opacity: 0.85, fontSize: 12, marginLeft: 5 }}>{t(lb)}</Text></View>
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 4 }}>{v}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Field value={q} onChangeText={setQ} icon="search" placeholder="Cari penjualan" />
      <AppText size={18} bold style={{ marginTop: 8 }}>Riwayat penjualan</AppText>
    </View>
  );

  return (
    <Screen title="Penjualan" subtitle="Catat transaksi dan pantau riwayat penjualan." scroll={false}>
      <FlatList
        data={list}
        keyExtractor={(s) => String(s.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={sales.refreshing} onRefresh={() => { sales.refresh(); prods.reload(); }} tintColor={C.green} />}
        ListHeaderComponent={header}
        ListEmptyComponent={sales.loading ? <Loading /> : <Empty text="Belum ada penjualan." />}
        renderItem={({ item: s }) => (
          <ListRow
            icon={'p:' + (s.product?.emoji || '')}
            title={saleName(s)}
            value={rp(s.quantity * s.unit_price)}
            lines={[date(s.sold_at), `${s.quantity} ${t('porsi')} · ${t('Laba')} ${rp(s.quantity * (s.unit_price - s.unit_hpp))}`]}
            onDelete={() => remove(s)}
          />
        )}
      />
      {dt.node}
    </Screen>
  );
}
