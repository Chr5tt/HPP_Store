import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useApp, useTheme } from '../app';
import { api, download, errMsg } from '../api';
import { useData } from '../hooks';
import { dayLong, dayShort, monthLong, monthShort, num, pct, rp, tzName, p2 } from '../format';
import { confirm, fail, toast } from '../bus';
import { Screen } from '../ui/layout';
import { AppText, Button, Card, Chips, Heading, Pair, Select, Small } from '../ui/base';
import { Icon } from '../ui/icons';
import { BarChart } from '../ui/charts';
import { FinanceCard } from '../ui/shared';
import { useDateTimePicker } from '../ui/datetime';
import { t } from '../i18n';

const MONTHS = [3, 6, 12, 24];
const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

export function ReportsScreen() {
  const C = useTheme();
  const { isAdmin } = useApp();
  const [mode, setMode] = useState(2); // 0 harian, 1 mingguan, 2 bulanan, 3 beberapa bulan
  const [mi, setMi] = useState(1);
  const [anchor, setAnchor] = useState(sod(new Date()));
  const [who, setWho] = useState(0);
  const [busy, setBusy] = useState('');
  const dt = useDateTimePicker();
  const owners = useData(() => (isAdmin ? api.get('api/admin/users?role=user') : Promise.resolve([])), [], false);
  const ownerList: any[] = owners.data || [];

  const [from, to] = useMemo(() => {
    const today = sod(new Date());
    if (mode === 0) return [anchor, addDays(anchor, 1)];
    if (mode === 1) { const f = addDays(anchor, -((anchor.getDay() + 6) % 7)); return [f, addDays(f, 7)]; }
    if (mode === 2) { const f = new Date(anchor.getFullYear(), anchor.getMonth(), 1); return [f, addMonths(f, 1)]; }
    const e = addDays(today, 1);
    return [new Date(e.getFullYear(), e.getMonth() - MONTHS[mi], e.getDate()), e];
  }, [mode, mi, anchor]);

  const label = useMemo(() => {
    if (mode === 0) return `${dayLong(from.getDay())}, ${from.getDate()} ${monthLong(from.getMonth())} ${from.getFullYear()}`;
    if (mode === 1) { const last = addDays(to, -1); return `${from.getDate()} ${monthShort(from.getMonth())} – ${last.getDate()} ${monthShort(last.getMonth())} ${last.getFullYear()}`; }
    if (mode === 2) return `${monthLong(from.getMonth())} ${from.getFullYear()}`;
    return `${MONTHS[mi]} ${t('bulan')} ${t('terakhir')}`;
  }, [mode, from, to, mi]);

  const params = `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}` + (isAdmin && who > 0 ? `&user_id=${ownerList[who - 1]?.id}` : '');
  const report = useData(() => api.get('api/reports/summary?' + params), [params]);

  const shift = (dir: number) => {
    const n = mode === 0 ? addDays(anchor, dir) : mode === 1 ? addDays(anchor, 7 * dir) : addMonths(anchor, dir);
    const today = new Date();
    if (n > today && !(mode === 2 && n.getMonth() === today.getMonth() && n.getFullYear() === today.getFullYear())) return;
    setAnchor(n);
  };
  const atEnd = to > sod(new Date()) && to <= addDays(sod(new Date()), 1) || (mode === 2 && from.getMonth() === new Date().getMonth() && from.getFullYear() === new Date().getFullYear());

  const data = report.data || {};
  const sum = data.summary || {};
  const sales: any[] = data.sales || [];
  const revenue = num(sum.revenue), hpp = num(sum.hpp), profit = num(sum.profit);

  // tren: per jam (harian), per hari (mingguan/bulanan), per bulan (beberapa bulan)
  const trend = useMemo(() => {
    const groups = new Map<number, { name: string; v: [number, number] }>();
    if (mode === 1) for (let i = 0; i < 7; i++) { const d = addDays(from, i); groups.set(i, { name: `${dayShort(d.getDay())} ${d.getDate()}`, v: [0, 0] }); }
    for (const s of sales) {
      const d = new Date(s.sold_at);
      let key: number, name: string;
      if (mode === 0) { key = d.getHours(); name = `${p2(key)}.00`; }
      else if (mode === 1) { key = Math.round((sod(d).getTime() - from.getTime()) / 86400000); name = groups.get(key)?.name ?? ''; }
      else if (mode === 2) { key = d.getDate(); name = String(key); }
      else { key = d.getFullYear() * 12 + d.getMonth(); name = monthShort(d.getMonth()); }
      const g = groups.get(key) || { name, v: [0, 0] as [number, number] };
      g.v[0] += s.quantity * s.unit_price;
      g.v[1] += s.quantity * (s.unit_price - s.unit_hpp);
      groups.set(key, g);
    }
    const rows = [...groups.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    return { labels: rows.map((r) => r.name), omzet: rows.map((r) => r.v[0]), laba: rows.map((r) => Math.max(0, r.v[1])) };
  }, [sales, mode, from]);

  const exportFile = async (format: 'xlsx' | 'pdf' | 'csv', name: string, mime: string) => {
    if (!(await confirm({ title: 'Unduh laporan', message: `${t('Unduh laporan')} ${name} ${label}?`, confirmText: 'Unduh' }))) return;
    setBusy(format);
    try {
      toast('Menyiapkan file...');
      const bytes = await download(`api/reports/export?format=${format}&${params}&tz=${encodeURIComponent(tzName())}&label=${encodeURIComponent(label)}`);
      const file = new File(Paths.cache, `laporan-${from.getFullYear()}${p2(from.getMonth() + 1)}${p2(from.getDate())}.${format}`);
      if (file.exists) file.delete();
      file.create();
      file.write(new Uint8Array(bytes));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: name });
      else toast(`Laporan tersimpan: ${file.uri}`);
    } catch (e) { fail(errMsg(e)); }
    setBusy('');
  };

  return (
    <Screen title="Laporan Penjualan" subtitle={isAdmin ? 'Ringkasan omzet, HPP, dan laba seluruh pengguna atau per pengguna.' : 'Ringkasan omzet, HPP, dan laba berdasarkan periode.'} refreshing={report.refreshing} onRefresh={report.refresh}>
      <Card>
        {isAdmin ? <Select label="Laporan milik" options={[t('Semua pengguna'), ...ownerList.map((u) => `${u.name} (${u.email})`)]} index={who} onChange={setWho} /> : null}
        <Chips items={['Harian', 'Mingguan', 'Bulanan', 'Beberapa bulan']} index={mode} onChange={(i) => { setMode(i); setAnchor(sod(new Date())); }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          {mode === 3 ? (
            <View style={{ flex: 1 }}><Select options={MONTHS.map((m) => `${m} ${t('bulan')} ${t('terakhir')}`)} index={mi} onChange={setMi} /></View>
          ) : (
            <>
              <Pressable hitSlop={10} onPress={() => shift(-1)} style={{ padding: 6 }}><Icon name="arrow_left" size={24} color={C.green} /></Pressable>
              <Text style={{ flex: 1, textAlign: 'center', color: C.text, fontWeight: '700', fontSize: 15 }}>{label}</Text>
              <Pressable hitSlop={10} onPress={async () => { const d = await dt.pick(anchor, { max: new Date() }); if (d) setAnchor(sod(d)); }} style={{ padding: 6 }}><Icon name="calendar" size={24} color={C.green} /></Pressable>
              <Pressable hitSlop={10} onPress={() => shift(1)} style={{ padding: 6, opacity: atEnd ? 0.3 : 1 }}><Icon name="arrowright" size={24} color={C.green} /></Pressable>
            </>
          )}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', marginHorizontal: -3 }}>
        {([['Omzet', revenue, C.soft], ['Total HPP', hpp, C.orangeBg], ['Laba', profit, C.surface]] as [string, number, string][]).map(([lb, v, bg]) => (
          <Card key={lb} bg={bg} style={{ flex: 1, marginHorizontal: 3, padding: 12 }}>
            <Small>{lb}</Small>
            <AppText size={14} bold>{rp(v)}</AppText>
          </Card>
        ))}
      </View>

      <FinanceCard revenue={revenue} cost={hpp} profit={profit} change={undefined} />

      <Card>
        <Heading>Tren omzet dan laba</Heading>
        {!trend.labels.length ? <Small>Belum ada penjualan pada periode ini.</Small> : (
          <>
            <BarChart series={[trend.omzet, trend.laba]} labels={trend.labels} />
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.barMid, marginTop: 4 }} /><Small style={{ marginLeft: 6, marginRight: 18 }}>Omzet</Small>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.green, marginTop: 4 }} /><Small style={{ marginLeft: 6 }}>Laba</Small>
            </View>
          </>
        )}
      </Card>

      <Card>
        <Heading>Ringkasan periode</Heading>
        <Pair label="Unit terjual" value={String(num(sum.units))} />
        <Pair label="Transaksi" value={String(sales.length)} />
        <Pair label="Rata-rata omzet" value={rp(sales.length ? revenue / sales.length : 0)} />
        <Pair label="Margin laba" value={revenue > 0 ? pct(Math.round((profit * 1000) / revenue) / 10) : '-'} />
        <Button title="Export Excel" icon="download" loading={busy === 'xlsx'} onPress={() => exportFile('xlsx', 'Excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')} />
        <Button title="Export PDF" icon="download" loading={busy === 'pdf'} onPress={() => exportFile('pdf', 'PDF', 'application/pdf')} />
        <Button title="Export CSV" kind="outline" icon="download" loading={busy === 'csv'} onPress={() => exportFile('csv', 'CSV', 'text/csv')} />
      </Card>
      {dt.node}
    </Screen>
  );
}
