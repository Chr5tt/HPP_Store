import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

/** Muat ulang data saat layar kembali difokuskan (mis. setelah menyimpan di layar lain), supaya semua tab tetap terhubung. */
export default function useFocusReload(reload) {
  const first = useRef(true);
  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []));
}
