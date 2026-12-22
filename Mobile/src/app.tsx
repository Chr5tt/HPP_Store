import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';
import { store } from './store';
import { dark as darkPalette, light as lightPalette, Palette } from './theme';
import { notify } from './bus';
import { setUnauthorizedHandler } from './api';
import { startRealtime, stopRealtime } from './realtime';

type Ctx = {
  C: Palette; dark: boolean; lang: 'id' | 'en'; anim: boolean; haptics: boolean;
  signedIn: boolean; isAdmin: boolean;
  setDark: (v: boolean) => void; setLang: (v: 'id' | 'en') => void; setAnim: (v: boolean) => void; setHaptics: (v: boolean) => void;
  signIn: (token: string, role: string) => Promise<void>; signOut: (message?: string) => Promise<void>;
};
const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);
export const useTheme = () => useContext(AppCtx).C;

let hapticsOn = true;
/** Getaran kecil saat menekan tombol penting (pengganti "Suara Klik"). */
export const tap = () => { if (hapticsOn) Haptics.selectionAsync().catch(() => {}); };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [, force] = useState(0);
  const [darkFlag, setDarkFlag] = useState<boolean | null>(store.get('dark') === undefined ? null : store.get('dark') === '1');
  const [lang, setLangState] = useState<'id' | 'en'>(store.lang());
  const [anim, setAnimState] = useState(store.flag('animations', true));
  const [haptics, setHapticsState] = useState(store.flag('haptics', true));
  const [token, setToken] = useState<string | null>(store.token());
  const [role, setRole] = useState<string>(store.get('role') || 'user');
  hapticsOn = haptics;
  const isDark = darkFlag === null ? system === 'dark' : darkFlag;

  const signOut = useCallback(async (message?: string) => {
    stopRealtime();
    await store.del('token');
    await store.del('role');
    setToken(null);
    if (message) setTimeout(() => notify(message, 1), 400);
  }, []);
  const signIn = useCallback(async (tk: string, r: string) => {
    await store.set('token', tk);
    await store.set('role', r);
    setRole(r);
    setToken(tk);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => signOut('Sesi berakhir. Silakan login lagi.'));
    return () => setUnauthorizedHandler(null);
  }, [signOut]);
  useEffect(() => { if (token) startRealtime(); else stopRealtime(); return stopRealtime; }, [token]);

  const value = useMemo<Ctx>(() => ({
    C: isDark ? darkPalette : lightPalette, dark: isDark, lang, anim, haptics, signedIn: !!token, isAdmin: role === 'admin',
    setDark: (v) => { store.set('dark', v ? '1' : '0'); setDarkFlag(v); },
    setLang: (v) => { store.set('lang', v); setLangState(v); force((n) => n + 1); },
    setAnim: (v) => { store.set('animations', v ? '1' : '0'); setAnimState(v); },
    setHaptics: (v) => { store.set('haptics', v ? '1' : '0'); setHapticsState(v); },
    signIn, signOut,
  }), [isDark, lang, anim, haptics, token, role, signIn, signOut]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
