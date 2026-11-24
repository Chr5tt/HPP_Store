import { useEffect, useState } from 'react';

/** Nilai yang baru berubah setelah `delay` ms tanpa perubahan input. */
export default function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
