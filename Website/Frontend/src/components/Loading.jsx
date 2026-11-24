import { useT } from '../context/AuthContext';

export default function Loading({ text }) {
  const t = useT();
  return <div className="loading"><span className="spinner" />{text ?? t('Memuat...')}</div>;
}
