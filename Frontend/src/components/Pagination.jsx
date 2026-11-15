export default function Pagination({ meta, onChange }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav className="d-flex justify-content-between align-items-center mt-3">
      <span className="text-secondary small">Halaman {meta.page} dari {meta.pages} ({meta.total} data)</span>
      <div className="btn-group">
        <button className="btn btn-outline-secondary btn-sm" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>Sebelumnya</button>
        <button className="btn btn-outline-secondary btn-sm" disabled={meta.page >= meta.pages} onClick={() => onChange(meta.page + 1)}>Berikutnya</button>
      </div>
    </nav>
  );
}
