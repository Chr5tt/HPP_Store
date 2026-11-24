import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

/** Ikon vektor (Ionicons). Warna default mengikuti tema. Daftar nama: https://icons.expo.fyi */
export default function Icon({ name, size = 22, color }) {
  const c = useTheme();
  return <Ionicons name={name} size={size} color={color || c.body} />;
}
