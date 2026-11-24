import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { emojiToIcon } from '../utils/emojiIcon';

/** Menampilkan emoji dari data sebagai ikon vektor Ionicons. */
export default function EmojiIcon({ value, fallback = 'restaurant', size = 20, color, style }) {
  const c = useTheme();
  return <Ionicons name={emojiToIcon(value, fallback)} size={size} color={color || c.link} style={style} />;
}
