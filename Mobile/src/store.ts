import * as SecureStore from 'expo-secure-store';
import { DEFAULT_URL } from './config';

/** Penyimpanan sesi terenkripsi (Keychain / Keystore). Dibaca sekali saat aplikasi mulai, lalu disimpan di memori. */
const KEYS = ['token', 'role', 'url', 'lang', 'dark', 'animations', 'haptics'];
const mem: Record<string, string | undefined> = {};
const k = (key: string) => 'ws_' + key;

export const store = {
  async init() {
    await Promise.all(
      KEYS.map(async (key) => {
        try {
          mem[key] = (await SecureStore.getItemAsync(k(key))) ?? undefined;
        } catch {
          mem[key] = undefined;
        }
      }),
    );
  },
  get: (key: string) => mem[key],
  async set(key: string, value: string) {
    mem[key] = value;
    try {
      await SecureStore.setItemAsync(k(key), value);
    } catch {}
  },
  async del(key: string) {
    mem[key] = undefined;
    try {
      await SecureStore.deleteItemAsync(k(key));
    } catch {}
  },
  token: () => mem.token ?? null,
  url: () => mem.url || DEFAULT_URL,
  lang: () => (mem.lang === 'en' ? 'en' : 'id'),
  isAdmin: () => mem.role === 'admin',
  flag: (key: string, def: boolean) => (mem[key] === undefined ? def : mem[key] === '1'),
};
