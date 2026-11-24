/** Baris pengaturan dengan saklar di kanan. */
export default function Switch({ id, checked, onChange, label, hint }) {
  return (
    <div className="setting-row">
      <label htmlFor={id}>
        <div className="t">{label}</div>
        {hint && <div className="d">{hint}</div>}
      </label>
      <span className="switch">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="track" />
      </span>
    </div>
  );
}
