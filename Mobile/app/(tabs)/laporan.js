import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useT } from '../../src/context/AuthContext';
import { reportApi } from '../../src/services/api';
import { downloadReport } from '../../src/services/report';
import useFetch from '../../src/hooks/useFetch';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, BarChart, Button, Card, Loading, Muted, PageIntro, Row, Screen, Select, Title, Txt } from '../../src/components/ui';
import { monthShort, num, percent, rupiah } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

const PERIODS = [[1, '1 bulan'], [3, '3 bulan'], [6, '6 bulan'], [12, '12 bulan'], [24, '24 bulan']];

function byMonth(sales) {
  const map = new Map();
  for (const s of sales) {
    const d = new Date(s.sold_at);
    const key = d.getFullYear() * 12 + d.getMonth();
    const row = map.get(key) || { key, label: monthShort(d), revenue: 0, profit: 0 };
    row.revenue += s.quantity * s.unit_price;
    row.profit += s.quantity * (s.unit_price - s.unit_hpp);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => a.key - b.key);
}

export default function Laporan() {
  const t = useT();
  const c = useTheme();
  const [months, setMonths] = useState(6);
  const [msg, setMsg] = useState('');
  const [busyFmt, setBusyFmt] = useState('');
  const { data, error, loading, reload } = useFetch(() => reportApi.summary(months), [months]);
  useFocusReload(reload);
  const rows = useMemo(() => (data ? byMonth(data.sales) : []), [data]);

  const download = async (format) => {
    setMsg('');
    setBusyFmt(format);
    try { await downloadReport(format); } catch (e) { setMsg(e.message || t('Terjadi kesalahan.')); } finally { setBusyFmt(''); }
  };

  const s = data?.summary;
  const tx = data?.sales.length || 0;

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <PageIntro title={t('Laporan Penjualan')} subtitle={t('Ringkasan omzet, HPP, dan laba berdasarkan periode.')} />
      <Select value={months} onChange={(v) => setMonths(Number(v))} label={t('Periode')} options={PERIODS.map(([v, l]) => [v, t('{label} terakhir', { label: t(l) })])} />
      <Alert>{error || msg}</Alert>
      {loading && !data ? <Loading /> : null}
      {data ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            {[['Omzet', s.revenue], ['Total HPP', s.hpp], ['Laba', s.profit]].map(([l, v]) => (
              <Card key={l} style={{ flex: 1, minWidth: '30%', marginBottom: 0, padding: 12 }}>
                <Muted size={11.5}>{t(l)}</Muted>
                <Txt weight="800" size={15} color="text" numberOfLines={1} style={{ marginTop: 2 }}>{rupiah(v)}</Txt>
              </Card>
            ))}
          </View>

          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title>{t('Tren omzet dan laba')}</Title>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: c.barMid }} /><Muted size={11}>{t('Omzet')}</Muted></View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: c.barDark }} /><Muted size={11}>{t('Laba')}</Muted></View>
              </View>
            </View>
            {rows.length === 0 ? <Muted style={{ textAlign: 'center', paddingVertical: 40 }}>{t('Belum ada penjualan pada periode ini.')}</Muted> : (
              <BarChart groups={rows.map((r) => ({ key: r.key, label: r.label, bars: [{ value: r.revenue, tone: 'mid' }, { value: Math.max(0, r.profit), tone: 'dark' }] }))} />
            )}
          </Card>

          <Card>
            <Title style={{ marginBottom: 6 }}>{t('Ringkasan periode')}</Title>
            <Row label={t('Unit terjual')} value={num(s.units)} />
            <Row label={t('Transaksi')} value={num(tx)} />
            <Row label={t('Rata-rata omzet')} value={rupiah(tx ? s.revenue / tx : 0)} />
            <Row label={t('Margin laba')} value={s.revenue ? percent(Math.round((s.profit / s.revenue) * 1000) / 10) : '-'} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button style={{ flex: 1 }} title={t('Export CSV')} busy={busyFmt === 'csv'} onPress={() => download('csv')} />
              <Button style={{ flex: 1 }} title={t('Export PDF')} busy={busyFmt === 'pdf'} onPress={() => download('pdf')} />
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
