import { useMemo, useState } from 'react';
import { errorMessage, reportApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import BarChart from '../../components/BarChart';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { monthShort, num, percent, rupiah } from '../../utils/format';
import { useT } from '../../context/AuthContext';

const PERIODS = [[1, '1 bulan'], [3, '3 bulan'], [6, '6 bulan'], [12, '12 bulan'], [24, '24 bulan']];

/** Kelompokkan penjualan per bulan (waktu lokal), urut dari terlama. */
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
  const [months, setMonths] = useState(6);
  const [msg, setMsg] = useState('');
  const { data, error, loading } = useFetch(() => reportApi.summary(months), [months]);
  const rows = useMemo(() => (data ? byMonth(data.sales) : []), [data]);

  const download = async (format) => {
    setMsg('');
    try { await reportApi.download(format); } catch (e) { setMsg(errorMessage(e)); }
  };

  const s = data?.summary;
  const tx = data?.sales.length || 0;

  return (
    <>
      <PageHeader title={t('Laporan Penjualan')} subtitle={t('Ringkasan omzet, HPP, dan laba berdasarkan periode.')}>
        <select className="select" style={{ width: 'auto' }} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{t('{label} terakhir', { label: t(l) })}</option>)}
        </select>
      </PageHeader>
      <Alert>{error || msg}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="grid grid-3 mb-24">
            {[['Omzet', s.revenue], ['Total HPP', s.hpp], ['Laba', s.profit]].map(([l, v]) => (
              <div className="card" key={l}><div className="panel-title" style={{ color: 'var(--muted-2)' }}>{t(l)}</div><div className="stat-value">{rupiah(v)}</div></div>
            ))}
          </div>
          <div className="split split-wide">
            <div className="card">
              <div className="flex between items-center wrap gap-8">
                <div className="card-title">{t('Tren omzet dan laba')}</div>
                <div className="legend"><span><i style={{ background: 'var(--bar-mid)' }} />{t('Omzet')}</span><span><i style={{ background: 'var(--bar-dark)' }} />{t('Laba')}</span></div>
              </div>
              {rows.length === 0 ? <div className="muted" style={{ padding: '56px 0', textAlign: 'center' }}>{t('Belum ada penjualan pada periode ini.')}</div> : (
                <div className="mt-16">
                  <BarChart groups={rows.map((r) => ({ key: r.key, label: r.label, bars: [{ value: r.revenue, tone: 'mid', name: t('Omzet') }, { value: Math.max(0, r.profit), tone: 'dark', name: t('Laba') }] }))} />
                </div>
              )}
            </div>
            <div className="card">
              <div className="card-title mb-16">{t('Ringkasan periode')}</div>
              {[['Unit terjual', num(s.units)], ['Transaksi', num(tx)], ['Rata-rata omzet', rupiah(tx ? s.revenue / tx : 0)], ['Margin laba', s.revenue ? percent(Math.round((s.profit / s.revenue) * 1000) / 10) : '-']].map(([l, v]) => (
                <div className="sum-row" key={l} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}><span>{t(l)}</span><b>{v}</b></div>
              ))}
              <div className="grid grid-2 mt-16">
                <button className="btn btn-primary" onClick={() => download('csv')}>{t('Export CSV')}</button>
                <button className="btn btn-primary" onClick={() => download('pdf')}>{t('Export PDF')}</button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
