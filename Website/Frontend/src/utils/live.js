// Penghubung antara aliran real-time (LiveSync) dan hook useFetch.
let timer = null;

/** Beri tahu semua data di layar agar diambil ulang (digabung bila datang beruntun). */
export function emitLive(topic = 'data') {
  clearTimeout(timer);
  timer = setTimeout(() => window.dispatchEvent(new CustomEvent('live:change', { detail: { topic } })), 250);
}
