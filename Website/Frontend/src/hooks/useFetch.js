import { useEffect, useState } from 'react';
import { errorMessage } from '../services/api';

/**
 * Ambil data saat dependensi berubah. `reload()` mengambil ulang.
 * Saat server mengabarkan perubahan (real-time) data diambil ulang diam-diam, tanpa layar loading.
 */
export default function useFetch(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    fn()
      .then((data) => alive && setState({ data, error: '', loading: false }))
      .catch((e) => alive && setState({ data: null, error: errorMessage(e), loading: false }));

    const onLive = () => {
      fn().then((data) => {
        if (!alive) return;
        // Bila isinya sama, pertahankan objek lama agar tidak ada render ulang atau reset tampilan.
        setState((s) => (s.loading || JSON.stringify(s.data) === JSON.stringify(data) ? s : { data, error: '', loading: false }));
      }).catch(() => { /* gangguan sesaat: biarkan data lama */ });
    };
    window.addEventListener('live:change', onLive);
    return () => { alive = false; window.removeEventListener('live:change', onLive); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
