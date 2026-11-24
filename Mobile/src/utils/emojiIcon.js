// Emoji -> nama ikon Ionicons. Data produk/notifikasi dari website tetap berisi emoji,
// tetapi di aplikasi selalu ditampilkan sebagai ikon vektor (konsisten di semua HP).
const GROUPS = {
  restaurant: '🍜🍝🍲🥘🍛🍚🍙🍱🥣🍽🥡🍴🥟🍢🍡🥙🍞🥐🥞🧇',
  'fast-food': '🍔🍟🌭🥪🌮🌯🥓',
  pizza: '🍕',
  cafe: '☕🍵🫖🧋',
  beer: '🍺🍻',
  wine: '🍷🍸🍹🥂🥃',
  water: '💧🥤🧃🥛🧊',
  'ice-cream': '🍦🍨🍧🍰🎂🧁🍩🍪🍫🍬🍭🍮🍯',
  fish: '🐟🍤🦐🦑🍣🦀🦞',
  egg: '🥚🍳',
  nutrition: '🍎🍏🍌🍇🍉🍊🍋🍓🍒🍑🥭🍍🥕🥔🍅🌽🥦🍆',
  leaf: '🌿🌱🥗🥬🍃☘',
  flame: '🍗🍖🥩🔥🌶',
  cube: '📦',
  gift: '🎁🎉',
  cart: '🛒',
  'bag-handle': '🛍👜',
  notifications: '🔔',
  megaphone: '📢📣',
  warning: '⚠',
  'checkmark-circle': '✅✔☑',
  'close-circle': '❌✖',
  'information-circle': 'ℹ💡',
  cash: '💰💵💸💳🪙',
  'trending-up': '📈',
  'trending-down': '📉',
  'bar-chart': '📊',
  person: '👤🙋',
  people: '👥',
  settings: '⚙🛠🔧',
  'lock-closed': '🔒🔑',
  receipt: '🧾📝',
  time: '⏰🕒⏳',
  star: '⭐🌟',
  heart: '❤💚💛',
  sparkles: '✨',
};

const LOOKUP = {};
for (const [icon, chars] of Object.entries(GROUPS)) {
  for (const ch of Array.from(chars)) LOOKUP[ch] = icon;
}

/** Ambil emoji pertama dari teks lalu cari ikonnya; kalau tidak ada pakai fallback. */
export function emojiToIcon(value, fallback = 'restaurant') {
  const first = Array.from(String(value || '').replace(/\uFE0F/g, '').trim())[0];
  return LOOKUP[first] || fallback;
}

const EMOJI_RE = /[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
/** Hapus emoji dari teks biasa (mis. label dropdown) supaya tidak muncul sebagai emoji. */
export const stripEmoji = (s) => String(s ?? '').replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();

/** Pilihan ikon di form produk. Yang disimpan tetap emoji, jadi website ikut tampil benar. */
export const PRODUCT_ICONS = [
  ['🍜', 'restaurant'], ['🍔', 'fast-food'], ['🍕', 'pizza'], ['☕', 'cafe'],
  ['🍺', 'beer'], ['🍷', 'wine'], ['🥤', 'water'], ['🍦', 'ice-cream'],
  ['🐟', 'fish'], ['🥚', 'egg'], ['🍎', 'nutrition'], ['🥗', 'leaf'],
  ['🍗', 'flame'], ['📦', 'cube'], ['🎁', 'gift'], ['🛒', 'cart'],
];
