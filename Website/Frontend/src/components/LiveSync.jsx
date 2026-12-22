import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL, tokenStore } from '../services/api';
import { emitLive } from '../utils/live';

/**
 * Menjaga semua perangkat tetap sinkron: membuka aliran Server-Sent Events ke /api/events.
 * Saat server mengabarkan perubahan (notifikasi, penjualan, produk, dan lain-lain), data di layar diambil ulang
 * tanpa perlu reload. Otomatis tersambung kembali bila koneksi putus atau HP baru dibuka dari layar kunci.
 */
export default function LiveSync() {
  const { user, sync } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    let stopped = false;
    let controller = null;
    let retry = 1000;

    const changed = () => { sync(); emitLive(); };

    async function connect() {
      const token = tokenStore.get();
      if (!token || stopped) return;
      controller = new AbortController();
      try {
        const res = await fetch(`${API_URL}/events`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal: controller.signal });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        let first = true;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          retry = 1000;
          buf += decoder.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const block = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const ev = /^event: (.+)$/m.exec(block)?.[1];
            if (ev === 'ready') { if (!first) changed(); first = false; } // tersambung ulang: segarkan yang terlewat
            else if (ev === 'change') changed();
          }
        }
      } catch { /* putus: coba lagi di bawah */ }
      if (stopped) return;
      setTimeout(connect, retry);
      retry = Math.min(retry * 2, 15000);
    }
    connect();

    // HP yang tidurnya lama memutus koneksi: segarkan saat tab kembali terlihat.
    const onVisible = () => { if (document.visibilityState === 'visible') changed(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; controller?.abort(); document.removeEventListener('visibilitychange', onVisible); };
  }, [userId, sync]);

  return null;
}
