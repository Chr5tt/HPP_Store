import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStore } from '../services/api';
import { getLang, setLang, translate } from '../i18n/core';
import { setClickSound } from '../utils/clickSound';

const AuthContext = createContext(null);
const EMPTY = { user: null, store: null, settings: null, unread: 0 };

export function AuthProvider({ children }) {
  const [state, setState] = useState(EMPTY);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const refresh = useCallback(async () => {
    try {
      const d = await authApi.me();
      setState({ user: d.user, store: d.store, settings: d.settings, unread: d.unread_notifications });
    } catch {
      tokenStore.clear();
      setState(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  // Penyegaran senyap untuk real-time: hanya memperbarui state bila berhasil, tidak pernah mengeluarkan pengguna karena gangguan jaringan.
  const sync = useCallback(async () => {
    try {
      const d = await authApi.me();
      setState({ user: d.user, store: d.store, settings: d.settings, unread: d.unread_notifications });
    } catch { /* 401 ditangani interceptor; gangguan jaringan diabaikan */ }
  }, []);

  // Identitas fungsi harus stabil dan tidak mengubah state bila nilainya sama,
  // supaya useEffect([setUnread]) di halaman Notifikasi tidak berulang tanpa henti.
  const setUnread = useCallback((n) => setState((s) => (s.unread === n ? s : { ...s, unread: n })), []);

  useEffect(() => { if (tokenStore.get()) refresh(); }, [refresh]);

  useEffect(() => {
    const onExpired = () => setState(EMPTY);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings?.dark_mode ? 'dark' : 'light');
    // Setelan "Animasi" dan "Suara klik" di Pengaturan > Preferensi.
    document.documentElement.dataset.motion = state.settings && !state.settings.animations ? 'off' : 'on';
    setClickSound(Boolean(state.settings?.click_sound));
  }, [state.settings]);

  // Bahasa mengikuti pengaturan akun. Sebelum login memakai bahasa terakhir yang tersimpan.
  const lang = state.settings ? (state.settings.language === 'en' ? 'en' : 'id') : getLang();
  setLang(lang); // sinkron saat render supaya tr() di luar React ikut berganti
  const t = useMemo(() => (text, vars) => translate(lang, text, vars), [lang]);

  const value = useMemo(() => ({
    ...state,
    lang,
    t,
    loading,
    refresh,
    sync,
    setUnread,
    async login(email, password, remember = true) {
      const r = await authApi.login({ email, password });
      tokenStore.set(r.token, remember);
      await refresh();
    },
    async register(body) {
      const r = await authApi.register(body);
      tokenStore.set(r.token);
      await refresh();
    },
    async logout() {
      try { await authApi.logout(); } catch { /* sesi mungkin sudah habis */ }
      tokenStore.clear();
      setState(EMPTY);
    },
  }), [state, lang, t, loading, refresh, sync, setUnread]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
/** Fungsi terjemahan untuk komponen. Komponen ikut dirender ulang saat bahasa berganti. */
export const useT = () => useContext(AuthContext).t;
