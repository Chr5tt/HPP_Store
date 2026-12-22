import { Link } from 'react-router-dom';
import { useT } from '../context/AuthContext';
import { dayLabel, num, rupiah } from '../utils/format';
import Icon from './Icon';
import ProductIcon from './ProductIcon';

export const RANGES = [['7d', '7 Hari'], ['30d', '30 Hari'], ['3m', '3 Bulan'], ['1y', '1 Tahun']];
export const RANGE_LONG = { '7d': '7 Hari Terakhir', '30d': '30 Hari Terakhir', '3m': '3 Bulan Terakhir', '1y': '1 Tahun Terakhir' };

/** Persen perubahan; null bila periode sebelumnya 0 tetapi sekarang ada isi. */
export const pctChange = (cur, prev) => (!prev ? (cur ? null : 0) : Math.round(((cur - prev) / prev) * 1000) / 10);

export function DeltaBadge({ value }) {
  const t = useT();
  if (value === null) return <span className="delta up"><Icon name="trendup" size={13} />{t('baru')}</span>;
  const up = value > 0; const down = value < 0;
  return <span className={`delta ${up ? 'up' : down ? 'down' : 'flat'}`}>{(up || down) && <Icon name={up ? 'trendup' : 'trenddown'} size={13} />}{up ? '+' : ''}{String(value).replace('.', ',')}%</span>;
}

/** Garis mini dengan area di bawahnya. */
export function Sparkline({ values, className = '' }) {
  const v = values.length > 1 ? values : [0, 0];
  const max = Math.max(...v); const min = Math.min(...v);
  const span = max - min || 1;
  const pts = v.map((y, i) => [(i / (v.length - 1)) * 100, max === min ? 28 : 30 - ((y - min) / span) * 26]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg className={className} viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L100 34 L0 34 Z`} fill="currentColor" opacity=".14" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Donat: segments [{ value, color }]. children tampil di tengah. */
export function Donut({ segments, size = 150, stroke = 20, children }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  const total = segments.reduce((a, s) => a + s.value, 0);
  let offset = 0;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--head)" strokeWidth={stroke} />
        {total > 0 && segments.map((s, i) => {
          const len = (s.value / total) * c; const el = (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`} strokeDashoffset={-offset} strokeLinecap="butt" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
          ); offset += len; return el;
        })}
      </svg>
      <div className="donut-center">{children}</div>
    </div>
  );
}

export function RangeTabs({ value, onChange }) {
  const t = useT();
  return (
    <div className="seg seg-sm" role="tablist">
      {RANGES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{t(l)}</button>)}
    </div>
  );
}

/** Kartu ringkasan keuangan: donat HPP vs laba, rincian, dan catatan performa. */
export function FinanceCard({ totals, prev }) {
  const t = useT();
  const change = pctChange(totals.revenue, prev.revenue);
  const note = change === null ? t('Penjualan mulai tercatat pada periode ini.') : change > 0 ? t('Performa penjualan meningkat {n}% dari periode sebelumnya.', { n: String(change).replace('.', ',') }) : change < 0 ? t('Performa penjualan turun {n}% dari periode sebelumnya.', { n: String(Math.abs(change)).replace('.', ',') }) : t('Performa penjualan sama dengan periode sebelumnya.');
  return (
    <div className="card finance">
      <div className="card-title">{t('Ringkasan keuangan')}</div>
      <div className="card-sub">{t('Omzet, HPP, dan laba periode ini')}</div>
      <div className="finance-body">
        <Donut segments={[{ value: Math.max(0, totals.profit), color: 'var(--accent)' }, { value: Math.max(0, totals.cost), color: '#E08026' }]}>
          <small>{t('Laba bersih')}</small>
          <b>{rupiah(totals.profit)}</b>
          <small>≈ {String(totals.margin).replace('.', ',')}%</small>
        </Donut>
        <div className="fin-legend">
          <div><i style={{ background: '#7A8FD1' }} />{t('Omzet')}<b>{rupiah(totals.revenue)}</b></div>
          <div><i style={{ background: '#E08026' }} />{t('Total HPP')}<b>{rupiah(totals.cost)}</b></div>
          <div><i style={{ background: 'var(--accent)' }} />{t('Laba')}<b>{rupiah(totals.profit)}</b></div>
        </div>
      </div>
      <div className={`finance-note ${change !== null && change < 0 ? 'down' : 'up'}`}><Icon name={change !== null && change < 0 ? 'trenddown' : 'trendup'} size={18} /><span>{note}</span></div>
    </div>
  );
}

/** Produk terlaris dengan batang proporsi dan omzet. */
export function TopList({ items, linkFor, onOpen, all }) {
  const t = useT();
  const max = Math.max(1, ...items.map((p) => p.units));
  return (
    <div className="card">
      <div className="card-head"><div><div className="card-title">{t('Produk terlaris')}</div><div className="card-sub">{t('Berdasarkan penjualan periode ini')}</div></div>{all && <Link to={all} className="see-all">{t('Lihat Semua')}<Icon name="arrowright" size={14} /></Link>}</div>
      {items.length === 0 && <div className="muted">{t('Belum ada penjualan.')}</div>}
      {items.map((p, i) => (
        <Link to={linkFor(p)} key={p.id} className={`top-row${p.deleted ? ' gone' : ''}`} onClick={(e) => onOpen(e, p)}>
          <span className="top-no">{i + 1}</span>
          <span className="rank-icon"><ProductIcon name={p.emoji} size={18} /></span>
          <span className="top-main">
            <span className="top-line"><b>{p.name}{p.deleted && <span className="gone-tag">{t('dihapus')}</span>}</b><b>{rupiah(p.revenue)}</b></span>
            <span className="top-sub">{t('{count} porsi', { count: num(p.units) })}</span>
            <span className="top-bar"><i style={{ width: `${(p.units / max) * 100}%` }} /></span>
          </span>
        </Link>
      ))}
    </div>
  );
}

const ACTION_TEXT = {
  'product.create': ['Produk baru ditambahkan', 'box', 'green'], 'product.update': ['Perhitungan HPP diperbarui', 'calc', 'blue'],
  'product.delete': ['Produk dihapus', 'trash', 'red'], 'product.stock_add': ['Stok produk ditambah', 'box', 'blue'],
  'sale.delete': ['Penjualan dihapus', 'trash', 'red'], 'auth.login': ['Login', 'key', 'blue'], 'auth.register': ['Pendaftaran', 'userplus', 'green'],
  'auth.password_reset': ['Password direset', 'lock', 'orange'], 'auth.password_reset_request': ['Permintaan reset password', 'key', 'orange'],
  'admin.user_delete': ['Akun dihapus admin', 'trash', 'red'], 'admin.notification_broadcast': ['Broadcast dikirim', 'megaphone', 'purple'],
  'category.delete': ['Kategori dihapus', 'trash', 'red'],
};

export function ActivityList({ items, all }) {
  const t = useT();
  return (
    <div className="card">
      <div className="card-head"><div><div className="card-title">{t('Aktivitas terbaru')}</div><div className="card-sub">{t('Kejadian terakhir di akun Anda')}</div></div>{all && <Link to={all} className="see-all">{t('Lihat Semua')}<Icon name="arrowright" size={14} /></Link>}</div>
      {items.length === 0 && <div className="muted">{t('Belum ada aktivitas.')}</div>}
      <div className="timeline">
        {items.map((a, i) => {
          let icon = 'bell'; let tone = 'orange'; let title; let text = '';
          if (a.kind === 'sale') { icon = 'receipt'; tone = 'green'; title = t('Penjualan baru'); text = `${a.name} ×${a.quantity} · ${rupiah(a.amount)}`; }
          else if (a.kind === 'notif') { title = t('Notifikasi'); text = a.title; }
          else { const [label, ic, tn] = ACTION_TEXT[a.action] || [a.action, 'info', 'blue']; icon = ic; tone = tn; title = t(label); text = a.actor || a.name || ''; }
          return (
            <div className="tl-row" key={i}>
              <span className={`tl-ic tone-${tone}`}><Icon name={icon} size={16} /></span>
              <span className="tl-main"><b>{title}</b><span>{text}</span></span>
              <span className="tl-time">{dayLabel(a.at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
