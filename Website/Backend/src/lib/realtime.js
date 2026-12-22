'use strict';
/**
 * Pembaruan real-time lewat Server-Sent Events (SSE). Setiap perangkat yang login membuka satu aliran
 * GET /api/events; saat data berubah, server mengirim event "change" dan frontend mengambil ulang datanya.
 */
const clients = new Set(); // { res, id, role }

const send = (pred, topic) => {
  const msg = `event: change\ndata: ${JSON.stringify({ topic, at: Date.now() })}\n\n`;
  for (const c of clients) if (pred(c)) { try { c.res.write(msg); } catch { clients.delete(c); } }
};

const emitUser = (id, topic = 'data') => send((c) => c.id === Number(id), topic);
const emitAdmins = (topic = 'data') => send((c) => c.role === 'admin', topic);
const emitAll = (topic = 'data') => send(() => true, topic);

/** Tutup semua aliran milik pengguna (mis. akunnya dihapus). */
function closeUser(id) {
  for (const c of [...clients]) if (c.id === Number(id)) { try { c.res.end(); } catch { /* sudah tertutup */ } clients.delete(c); }
}

/** Handler GET /api/events (wajib login). */
function stream(req, res) {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  res.write('retry: 3000\n\n');
  const client = { res, id: req.user.id, role: req.user.role };
  clients.add(client);
  res.write(`event: ready\ndata: {}\n\n`);
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch { /* ditutup */ } }, 25_000);
  req.on('close', () => { clearInterval(ping); clients.delete(client); });
}

/**
 * Setelah setiap perubahan data yang berhasil (POST/PUT/PATCH/DELETE), beri tahu perangkat lain milik pengguna
 * yang sama, dan admin (agar dasbor admin ikut segar). Perubahan oleh admin dikabarkan ke semua.
 */
function liveMiddleware(req, res, next) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode >= 400) return;
      const u = req.user;
      if (u) {
        emitUser(u.id, 'data');
        if (u.role === 'admin') emitAll('data'); else emitAdmins('data');
      } else emitAdmins('data'); // pendaftaran / reset password publik
    });
  }
  next();
}

module.exports = { emitUser, emitAdmins, emitAll, closeUser, stream, liveMiddleware, clientCount: () => clients.size };
