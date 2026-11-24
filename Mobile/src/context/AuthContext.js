import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, onAuthExpired, tokenStore } from '../services/api';
import { setLang, translate } from '../i18n/core';

const AuthContext = createContext(null);
const EMPTY = { user: null, store: null, settings: null, unread: 0 };

export function AuthProvider({ children }) {
  const [state, setState] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const d = await authApi.me();
      setState({ user: d.user, store: d.store, settings: d.settings, unread: d.unread_notifications });
    } catch {
      await tokenStore.clear();
      setState(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  const setUnread = useCallback((n) => setState((s) => (s.unread === n ? s : { ...s, unread: n })), []);

  useEffect(() => {
    (async () => {
      if (await tokenStore.load()) await refresh(); else setLoading(false);
    })();
  }, [refresh]);

  useEffect(() => onAuthExpired(() => setState(EMPTY)), []);

  const lang = state.settings?.language === 'en' ? 'en' : 'id';
  setLang(lang);
  const t = useMemo(() => (text, vars) => translate(lang, text, vars), [lang]);

  const value = useMemo(() => ({
    ...state, lang, t, loading, refresh, setUnread,
    async login(email, password, remember = true) {
      const r = await authApi.login({ email, password });
      await tokenStore.set(r.token, remember);
      await refresh();
    },
    async register(body) {
      const r = await authApi.register(body);
      await tokenStore.set(r.token, true);
      await refresh();
    },
    async logout() {
      try { await authApi.logout(); } catch { /* sesi mungkin sudah habis */ }
      await tokenStore.clear();
      setState(EMPTY);
    },
  }), [state, lang, t, loading, refresh, setUnread]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const useT = () => useContext(AuthContext).t;
