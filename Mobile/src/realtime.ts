import EventSource from 'react-native-sse';
import { baseUrl } from './api';
import { store } from './store';

/**
 * Realtime dengan website: mendengarkan GET /api/events (Server-Sent Events).
 * Setiap ada perubahan data (dari web atau HP lain), layar aktif memuat ulang datanya.
 */
const listeners = new Set<() => void>();
let source: any = null;
let timer: any = null;

const fire = () => {
  clearTimeout(timer);
  timer = setTimeout(() => listeners.forEach((fn) => fn()), 300);
};
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export function startRealtime() {
  stopRealtime();
  const token = store.token();
  if (!token) return;
  try {
    source = new (EventSource as any)(baseUrl() + 'api/events', { headers: { Authorization: `Bearer ${token}` }, pollingInterval: 4000 });
    source.addEventListener('change', fire);
    source.addEventListener('ready', fire);
  } catch {}
}
export function stopRealtime() {
  try { source?.removeAllEventListeners?.(); source?.close?.(); } catch {}
  source = null;
}
