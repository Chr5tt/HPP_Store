import en from './en.json';
import { store } from './store';

const dict = en as Record<string, string>;
/** Kamus Indonesia → Inggris yang sama dengan website dan aplikasi Android. */
export function t(s: string): string {
  if (!s || store.lang() !== 'en') return s;
  return dict[s] ?? s;
}
