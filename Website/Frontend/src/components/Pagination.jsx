import { useT } from '../context/AuthContext';

export default function Pagination({ meta, onChange, noun = 'data' }) {
  const t = useT();
  if (!meta) return null;
  const start = meta.total ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = Math.min(meta.page * meta.limit, meta.total);
  return (
    <div className="pager">
      <span>{t('Menampilkan {start}-{end} dari {total} {noun}', { start, end, total: meta.total, noun: t(noun) })}</span>
      {meta.pages > 1 && (
        <div className="flex gap-8">
          <button className="btn btn-ghost btn-sm" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>{t('Sebelumnya')}</button>
          <button className="btn btn-ghost btn-sm" disabled={meta.page >= meta.pages} onClick={() => onChange(meta.page + 1)}>{t('Berikutnya')}</button>
        </div>
      )}
    </div>
  );
}
