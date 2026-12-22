import { useMemo, useState } from 'react';
import { adminApi, errorMessage, reportApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import BarChart from '../../components/BarChart';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { monthShort, num, percent, rupiah, weekdayShort } from '../../utils/format';
import { useAuth, useT } from '../../context/AuthContext';
import Select from '../../components/Select';
import DateField from '../../components/DateField';
import { useDialog } from '../../context/DialogContext';
import { useToast } from '../../context/ToastContext';

const MODES = [['day', 'Harian'], ['week', 'Mingguan'], ['month', 'Bulanan'], ['range', 'Beberapa bulan']];
const RANGES = [[3, '3 bulan'], [6, '6 bulan'], [12, '12 bulan'], [24, '24 bulan']];

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (d, o) => d.toLocaleDateString('id-ID', o);

/** Rentang [from, to) dan label untuk mode yang dipilih, dihitung di waktu lokal. Minggu dimulai Senin. */
function getRange(mode, anchor, months) {
  if (mode === 'day') {
    const from = startOfDay(anchor);
    return { from, to: addDays(from, 1), label: fmt(from, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) };
  }
  if (mode === 'week') {
    const d = startOfDay(anchor);
    const from = addDays(d, -((d.getDay() + 6) % 7));
    const last = addDays(from, 6);
    return { from, to: addDays(from, 7), label: `${fmt(from, { day: 'numeric', month: 'short' })} – ${fmt(last, { day: 'numeric', month: 'short', year: 'numeric' })}` };
  }
  if (mode === 'month') {
    const from = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    return { from, to: new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1), label: fmt(from, { month: 'long', year: 'numeric' }) };
  }
  const to = addDays(startOfDay(new Date()), 1);
  const from = new Date(to.getFullYear(), to.getMonth() - months, to.getDate());
  return { from, to, label: `${months} bulan terakhir` };
}

function shift(mode, anchor, dir) {
  if (mode === 'day') return addDays(anchor, dir);
  if (mode === 'week') return addDays(anchor, dir * 7);
  return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
}

/** Kelompokkan penjualan: per jam (harian), per hari (mingguan/bulanan), per bulan (beberapa bulan). */
function groupSales(sales, mode, range) {
  const map = new Map();
  if (mode === 'week') {
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(range.from, i);
      map.set(i, { key: i, label: `${weekdayShort(d)} ${d.getDate()}`, revenue: 0, profit: 0 });
    }
  }
  for (const s of sales) {
    const d = new Date(s.sold_at);
    let key; let label;
    if (mode === 'day') { key = d.getHours(); label = `${String(key).padStart(2, '0')}.00`; }
    else if (mode === 'week') { key = Math.round((startOfDay(d) - range.from) / 86_400_000); }
    else if (mode === 'month') { key = d.getDate(); label = String(key); }
    else { key = d.getFullYear() * 12 + d.getMonth(); label = monthShort(d); }
    const row = map.get(key) || { key, label, revenue: 0, profit: 0 };
    row.revenue += s.quantity * s.unit_price;
    row.profit += s.quantity * (s.unit_price - s.unit_hpp);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => a.key - b.key);
}

export default function Laporan() {
  const t = useT();
  const { confirm } = useDialog();
  const toast = useToast();
  const [mode, setMode] = useState('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [months, setMonths] = useState(6);
  const [msg, setMsg] = useState('');
  const range = useMemo(() => getRange(mode, anchor, months), [mode, anchor, months]);
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [who, setWho] = useState('all'); // admin: 'all' atau id pengguna
  const { data: userList } = useFetch(() => (isAdmin ? adminApi.users({ role: 'user' }) : Promise.resolve([])), [isAdmin]);
  const params = { from: range.from.toISOString(), to: range.to.toISOString(), ...(isAdmin && who !== 'all' ? { user_id: who } : {}) };
  const { data, error, loading } = useFetch(() => reportApi.summary(params), [params.from, params.to, params.user_id]);
  const rows = useMemo(() => (data ? groupSales(data.sales, mode, range) : []), [data, mode, range]);
  const isCurrent = mode !== 'range' && range.to > new Date();

  const download = async (format) => {
    const name = format === 'pdf' ? 'PDF' : 'Excel';
    if (!(await confirm(t('Unduh laporan {name} untuk periode {label}?', { name, label: range.label }), { title: t('Unduh laporan'), confirmText: t('Unduh') }))) return;
    setMsg('');
    try {
      await reportApi.download(format, { ...params, label: range.label });
      toast.success(t('Laporan {name} berhasil diunduh.', { name }));
    } catch (e) { setMsg(errorMessage(e)); }
  };

  const s = data?.summary;
  const tx = data?.sales.length || 0;

  return (
    <>
      <PageHeader title={t('Laporan Penjualan')} subtitle={isAdmin ? t('Ringkasan omzet, HPP, dan laba seluruh pengguna atau per pengguna.') : t('Ringkasan omzet, HPP, dan laba berdasarkan periode.')} />
      <div className="report-filter card mb-24">
        {isAdmin && (
          <div className="report-user">
            <label>{t('Laporan milik')}</label>
            <Select className="select" value={String(who)} onChange={(e) => setWho(e.target.value)}>
              <option value="all">{t('Semua pengguna')}</option>
              {(userList || []).map((u) => <option key={u.id} value={String(u.id)}>{u.name} ({u.email})</option>)}
            </Select>
          </div>
        )}
        <div className="seg" role="tablist">
          {MODES.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={mode === v} className={mode === v ? 'on' : ''} onClick={() => { setMode(v); setAnchor(new Date()); }}>{t(l)}</button>)}
        </div>
        <div className={`report-nav${mode === 'range' ? ' range' : ''}`}>
          {mode === 'range' ? (
            <Select className="select" style={{ width: 'auto' }} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {RANGES.map(([v, l]) => <option key={v} value={v}>{t('{label} terakhir', { label: t(l) })}</option>)}
            </Select>
          ) : (
            <>
              <button type="button" className="btn btn-sm" aria-label={t('Sebelumnya')} onClick={() => setAnchor(shift(mode, anchor, -1))}>‹</button>
              <DateField type="date" value={ymd(anchor)} max={ymd(new Date())} aria-label={t('Pilih tanggal')} onChange={(e) => { if (e.target.value) { const [y, m, d] = e.target.value.split('-').map(Number); setAnchor(new Date(y, m - 1, d)); } }} />
              <button type="button" className="btn btn-sm" aria-label={t('Berikutnya')} disabled={isCurrent} onClick={() => setAnchor(shift(mode, anchor, 1))}>›</button>
            </>
          )}
          {mode !== 'range' && <b className="report-label">{range.label}</b>}
        </div>
      </div>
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
                <button className="btn btn-primary" onClick={() => download('xlsx')}>{t('Export Excel')}</button>
                <button className="btn btn-primary" onClick={() => download('pdf')}>{t('Export PDF')}</button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
