import { useMemo, useState } from 'react';
import { errorMessage, reportApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { rupiah } from '../../utils/format';

const PERIODS = [[1, '1 bulan'], [3, '3 bulan'], [6, '6 bulan'], [12, '12 bulan'], [24, '24 bulan']];

/** Kelompokkan penjualan per bulan (waktu lokal). */
function byMonth(sales) {
  const map = new Map();
  for (const s of sales) {
    const d = new Date(s.sold_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const row = map.get(key) || { key, units: 0, revenue: 0, profit: 0 };
    row.units += Number(s.quantity);
    row.revenue += s.quantity * s.unit_price;
    row.profit += s.quantity * (s.unit_price - s.unit_hpp);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export default function Laporan() {
  const [months, setMonths] = useState(6);
  const [msg, setMsg] = useState('');
  const { data, error, loading } = useFetch(() => reportApi.summary(months), [months]);
  const rows = useMemo(() => (data ? byMonth(data.sales) : []), [data]);
  const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));

  const download = async (format) => {
    setMsg('');
    try { await reportApi.download(format); } catch (e) { setMsg(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Laporan" subtitle="Omzet, HPP, dan laba penjualan">
        <select className="form-select" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{l} terakhir</option>)}
        </select>
        <button className="btn btn-outline-success text-nowrap" onClick={() => download('csv')}>CSV</button>
        <button className="btn btn-outline-danger text-nowrap" onClick={() => download('pdf')}>PDF</button>
      </PageHeader>
      <Alert>{error || msg}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="row g-3 mb-4">
            {[['Unit terjual', data.summary.units], ['Omzet', rupiah(data.summary.revenue)], ['Total HPP', rupiah(data.summary.hpp)], ['Laba', rupiah(data.summary.profit)]].map(([l, v]) => (
              <div className="col-6 col-lg-3" key={l}><div className="card"><div className="card-body"><div className="text-secondary small">{l}</div><div className="stat-value">{v}</div></div></div></div>
            ))}
          </div>
          <div className="table-responsive">
            <table className="table align-middle">
              <thead><tr><th>Bulan</th><th className="text-end">Unit</th><th className="text-end">Omzet</th><th className="text-end">Laba</th><th style={{ width: '25%' }} /></tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan="5" className="text-center text-secondary py-4">Belum ada penjualan pada periode ini.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td>{r.key}</td><td className="text-end">{r.units}</td><td className="text-end">{rupiah(r.revenue)}</td><td className="text-end">{rupiah(r.profit)}</td>
                    <td><div className="bar" style={{ width: `${(r.revenue / maxRevenue) * 100}%` }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
