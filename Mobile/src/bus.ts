/** Penghubung sederhana antara fungsi biasa (toast, konfirmasi, dsb.) dan komponen host di akar aplikasi. */
export type PopupType = 0 | 1 | 2; // 0 berhasil, 1 gagal, 2 info
export type PopupMsg = { id: number; msg: string; type: PopupType };
export type DialogReq =
  | { kind: 'confirm'; title: string; message: string; confirmText?: string; danger?: boolean; icon?: string; resolve: (ok: boolean) => void }
  | { kind: 'ask'; title: string; label: string; initial?: string; keyboard?: any; confirmText?: string; danger?: boolean; secure?: boolean; resolve: (v: string | null) => void }
  | { kind: 'info'; title: string; message: string; resolve: () => void }
  | { kind: 'secret'; title: string; value: string; resolve: () => void };

let popupHandler: ((p: PopupMsg) => void) | null = null;
let dialogHandler: ((d: DialogReq) => void) | null = null;
let seq = 0;
let lastShown = 0;
export const popupCount = () => lastShown;

export const bus = {
  onPopup: (fn: ((p: PopupMsg) => void) | null) => { popupHandler = fn; },
  onDialog: (fn: ((d: DialogReq) => void) | null) => { dialogHandler = fn; },
};

/** Jenis pesan ditebak dari isinya: gagal / berhasil / info. */
export function guess(m: string): PopupType {
  const s = (m || '').toLowerCase();
  for (const w of ['gagal', 'tidak ', 'harus', 'melebihi', 'ketik', 'pilih', 'konfirmasi', 'terlalu', 'kesalahan', 'salah', 'berakhir', 'belum', 'minimal', 'min.'])
    if (s.includes(w)) return 1;
  for (const w of ['dicatat', 'disimpan', 'tersimpan', 'diganti', 'ditambah', 'tersalin', 'berhasil', 'dibuat', 'diperbarui', 'dikirim', 'terkirim', 'diubah', 'dikembalikan', 'diaktifkan', 'dinonaktifkan', 'dihapus', 'ditandai'])
    if (s.includes(w)) return 0;
  return 2;
}

export function notify(msg: string, type?: PopupType) {
  lastShown++;
  popupHandler?.({ id: ++seq, msg, type: type ?? guess(msg) });
}
export const toast = (msg: string) => notify(msg);
export const fail = (msg: string) => notify(msg, 1);

export const confirm = (o: { title: string; message: string; confirmText?: string; danger?: boolean; icon?: string }) =>
  new Promise<boolean>((resolve) => (dialogHandler ? dialogHandler({ kind: 'confirm', ...o, resolve }) : resolve(false)));
export const ask = (o: { title: string; label: string; initial?: string; keyboard?: any; confirmText?: string; danger?: boolean; secure?: boolean }) =>
  new Promise<string | null>((resolve) => (dialogHandler ? dialogHandler({ kind: 'ask', ...o, resolve }) : resolve(null)));
export const info = (title: string, message: string) =>
  new Promise<void>((resolve) => (dialogHandler ? dialogHandler({ kind: 'info', title, message, resolve }) : resolve()));
export const secret = (title: string, value: string) =>
  new Promise<void>((resolve) => (dialogHandler ? dialogHandler({ kind: 'secret', title, value, resolve }) : resolve()));
