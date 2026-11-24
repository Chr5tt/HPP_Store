import { useColorScheme } from 'react-native';
import { useAuth } from './context/AuthContext';

// Token warna sama dengan index.css versi web.
// Warna header/status bar = warna sidebar & header website (token --dark di index.css).
export const HEADER_COLOR = '#172B25';

export const light = {
  dark: '#172B25', header: HEADER_COLOR, onHeader: '#FFFFFF', lime: '#D9F27A', link: '#52712D', panel: '#F2F7E9',
  bar: '#D9E8BE', barMid: '#B8D18B', barHi: '#A7C96A', barDark: '#3B8060',
  bg: '#F7F9F6', surface: '#FFFFFF', head: '#F8FAFC', border: '#E8ECF2', border2: '#DDE3EC',
  text: '#172033', body: '#344054', muted: '#7B8797',
  ok: '#267348', okBg: '#E6F5EA', warn: '#986A14', warnBg: '#FFF3D8',
  danger: '#B54747', dangerBg: '#FCE8E8', info: '#2B6CB0', infoBg: '#E6F1FF',
  primary: '#172B25', onPrimary: '#D9F27A', soft: '#F0F6E8', onSoft: '#52712D', isDark: false,
};

export const dark = {
  ...light,
  surface: '#14221D', head: '#101D18', bg: '#0E1814', border: '#26382F', border2: '#2E433A',
  text: '#EAF1ED', body: '#C9D6CF', muted: '#8FA79A', panel: '#1B2E25', link: '#B8D18B', bar: '#3B5E4A',
  ok: '#7BD39C', okBg: '#1B3A2A', warn: '#E8C26A', warnBg: '#3A2F14',
  danger: '#F08A8A', dangerBg: '#3C1F1F', info: '#86B9F0', infoBg: '#17304A',
  primary: '#D9F27A', onPrimary: '#172B25', soft: '#223A2E', onSoft: '#D9F27A', isDark: true,
};

/** Mode gelap mengikuti pengaturan akun (sinkron dengan web); sebelum login mengikuti sistem. */
export function useTheme() {
  const { settings } = useAuth();
  const system = useColorScheme();
  const isDark = settings ? Boolean(settings.dark_mode) : system === 'dark';
  return isDark ? dark : light;
}
