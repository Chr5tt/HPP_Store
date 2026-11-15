export default function Loading({ text = 'Memuat...' }) {
  return (
    <div className="text-center text-secondary py-5">
      <div className="spinner-border spinner-border-sm me-2" role="status" />
      {text}
    </div>
  );
}
