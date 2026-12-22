import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { errMsg } from './api';
import { fail } from './bus';
import { subscribe } from './realtime';

/**
 * Memuat data dari API: saat layar dibuka, saat kembali ke layar, saat tarik-untuk-segarkan,
 * dan otomatis saat ada perubahan realtime dari server.
 */
export function useData<T>(loader: () => Promise<T>, deps: any[] = [], live = true) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const ref = useRef(loader);
  ref.current = loader;
  const seq = useRef(0);
  const focused = useIsFocused();

  const load = useCallback(async (quiet = false) => {
    const n = ++seq.current;
    try {
      const d = await ref.current();
      if (n !== seq.current) return;
      // data yang sama tidak diteruskan lagi, supaya layar tidak berkedip saat sinkron realtime
      setData((prev) => (JSON.stringify(prev) === JSON.stringify(d) ? prev : d));
    } catch (e: any) {
      if (n === seq.current && !quiet) fail(errMsg(e));
    } finally {
      if (n === seq.current) { setLoading(false); setRefreshing(false); }
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load(); }, [load, ...deps]));
  useEffect(() => {
    if (!live || !focused) return;
    return subscribe(() => load(true));
  }, [live, focused, load]);

  const refresh = useCallback(() => { setRefreshing(true); load(); }, [load]);
  return { data, loading, refreshing, reload: () => load(), refresh, setData };
}

export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}
