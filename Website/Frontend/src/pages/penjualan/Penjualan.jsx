import { useEffect, useState } from 'react';
import { errorMessage, productApi, saleApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import Modal from '../../components/Modal';
import Icon from '../../components/Icon';
import PageHeader from '../../components/PageHeader';
import { dayLabel, rupiah, toLocalInput } from '../../utils/format';
import { useT } from '../../context/AuthContext';
import Select from '../../components/Select';
import DateField from '../../components/DateField';
import ProductIcon from '../../components/ProductIcon';
import { useDialog } from '../../context/DialogContext';
import { useToast } from '../../context/ToastContext';

export default function Penjualan() {
  const t = useT();
  const { confirm } = useDialog();
  const toast = useToast();
  const { data: products, reload: reloadProducts } = useFetch(() => productApi.list({ limit: 100, sort: 'name' }), []);
  const { data: sales, error, loading, reload } = useFetch(() => saleApi.list({ limit: 100 }), []);
  const [form, setForm] = useState({ product_id: '', quantity: '1', sold_at: toLocalInput() });
  // Waktu otomatis: terus mengikuti jam sekarang sampai pengguna mengatur waktu sendiri.
  const [autoTime, setAutoTime] = useState(true);
  useEffect(() => {
    if (!autoTime) return undefined;
    const id = setInterval(() => setForm((f) => { const now = toLocalInput(); return f.sold_at === now ? f : { ...f, sold_at: now }; }), 1000);
    return () => clearInterval(id);
  }, [autoTime]);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const [del, setDel] = useState(null); // { sale, reason, error, busy }

  const confirmDelete = async () => {
    const reason = del.reason.trim();
    if (reason.length < 5) { setDel({ ...del, error: t('Tulis alasan minimal 5 karakter.') }); return; }
    setDel({ ...del, busy: true, error: '' });
    try {
      await saleApi.remove(del.sale.id, reason);
      setDel(null);
      setMsg({ type: 'success', text: t('Catatan penjualan dihapus, stok porsi dikembalikan, dan admin sudah diberi tahu.') });
      reload();
      reloadProducts();
    } catch (err) {
      setDel((d) => d && { ...d, busy: false, error: errorMessage(err) });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const qty = Number(form.quantity);
    if (selected && !(await confirm(t('Catat penjualan {name} · {qty} porsi · {total}?', { name: selected.name, qty, total: rupiah(qty * selected.selling_price) }), { title: t('Catat penjualan'), confirmText: t('Catat') }))) return;
    setBusy(true);
    try {
      await saleApi.create(form.product_id, { quantity: Number(form.quantity), sold_at: new Date(autoTime ? toLocalInput() : form.sold_at).toISOString() });
      toast.success(t('Penjualan {name} · {qty} porsi berhasil dicatat.', { name: selected?.name || '', qty }));
      setForm({ ...form, quantity: '1', sold_at: toLocalInput() });
      setAutoTime(true);
      reload();
      reloadProducts();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const list = products?.data || [];
  const selected = list.find((p) => String(p.id) === String(form.product_id));

  return (
    <>
      <PageHeader title={t('Penjualan')} subtitle={t('Catat transaksi dan pantau riwayat penjualan.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="card mb-24">
        {products && list.length === 0 ? (
          <EmptyState icon="box" title={t('Belum ada produk')} description={t('Buat produk dulu supaya penjualan bisa dicatat dan laba dihitung otomatis.')} actionLabel={t('Buat Produk Pertama')} to="/produk/baru" />
        ) : (<>
          <div className="card-title mb-16">{t('Catat penjualan baru')}</div>
          <form className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,1.5fr) auto', alignItems: 'end' }} onSubmit={submit}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>{t('Pilih produk')}</label>
              <Select className="select" required value={form.product_id} onChange={set('product_id')}>
                <option value="">{t('Pilih produk')}</option>
                {list.map((p) => <option key={p.id} value={p.id} data-icon={p.emoji} disabled={p.stock < 1}>{p.name} ({rupiah(p.selling_price)}) · {p.stock > 0 ? t('sisa {n} porsi', { n: p.stock }) : t('habis')}</option>)}
              </Select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}><label>{t('Jumlah')}</label><input type="number" min="1" max={selected ? selected.stock : undefined} data-msg-max={t('Jumlah melebihi sisa porsi. Maksimal {max} porsi.')} className="input" required value={form.quantity} onChange={set('quantity')} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>{t('Tanggal & waktu')} {autoTime ? <span className="time-hint live"><i className="live-dot" />{t('otomatis')}</span> : <button type="button" className="link-btn time-hint" onClick={() => { setAutoTime(true); setForm((f) => ({ ...f, sold_at: toLocalInput() })); }}>{t('pakai waktu sekarang')}</button>}</label><DateField type="datetime-local" required value={form.sold_at} onChange={(e) => { setAutoTime(false); set('sold_at')(e); }} /></div>
            <button className="btn btn-primary" disabled={busy || (selected && selected.stock < 1)}>{t('Catat')}</button>
          </form>
        </>)}
      </div>

      <h2 className="section-title" style={{ marginTop: 0 }}>{t('Riwayat penjualan')}</h2>
      <Alert>{error}</Alert>
      {loading && !sales && <Loading />}
      {sales && (
        <div className="card card-flush" style={{ padding: 8 }}>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Waktu')}</th><th>{t('Produk')}</th><th className="num">{t('Jumlah')}</th><th className="num">{t('Harga')}</th><th className="num">{t('Omzet')}</th><th className="num">{t('Laba')}</th><th aria-label={t('Aksi')} /></tr></thead>
              <tbody>
                {sales.length === 0 && <tr><td colSpan="7" className="tbl-empty">{t('Belum ada penjualan.')}</td></tr>}
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="nowrap">{dayLabel(s.sold_at)}</td>
                    <td className="strong"><span className="pi-row"><ProductIcon name={s.product?.emoji} size={17} />{s.product?.name}</span></td>
                    <td className="num">{s.quantity}</td>
                    <td className="num">{rupiah(s.unit_price)}</td>
                    <td className="num strong">{rupiah(s.quantity * s.unit_price)}</td>
                    <td className="num strong">{rupiah(s.quantity * (s.unit_price - s.unit_hpp))}</td>
                    <td style={{ width: 48 }}><button type="button" className="notif-del" title={t('Hapus catatan')} aria-label={t('Hapus catatan penjualan')} onClick={() => setDel({ sale: s, reason: '', error: '', busy: false })}><Icon name="trash" size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {del && (
        <Modal title={t('Hapus catatan penjualan')} onClose={() => !del.busy && setDel(null)}
          footer={<><button type="button" className="btn" disabled={del.busy} onClick={() => setDel(null)}>{t('Batal')}</button><button type="button" className="btn btn-danger" disabled={del.busy} onClick={confirmDelete}>{del.busy ? t('Menghapus...') : t('Hapus')}</button></>}>
          <div className="sale-del-info">
            <b className="pi-row"><ProductIcon name={del.sale.product?.emoji} size={18} />{del.sale.product?.name}</b>
            <span>{dayLabel(del.sale.sold_at)} · {del.sale.quantity} {t('porsi')} · {rupiah(del.sale.quantity * del.sale.unit_price)}</span>
          </div>
          <p className="muted" style={{ fontSize: 12.5, margin: '12px 0' }}>{t('Stok porsi akan dikembalikan. Alasan penghapusan dikirim ke admin sebagai notifikasi.')}</p>
          <Alert>{del.error}</Alert>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="del-reason">{t('Alasan penghapusan')}</label>
            <textarea id="del-reason" className="input textarea" autoFocus maxLength={500} placeholder={t('Contoh: salah input jumlah, seharusnya 1 porsi bukan 10.')} value={del.reason} onChange={(e) => setDel({ ...del, reason: e.target.value, error: '' })} />
            <small className="muted" style={{ fontSize: 11 }}>{del.reason.trim().length}/500</small>
          </div>
        </Modal>
      )}
    </>
  );
}
