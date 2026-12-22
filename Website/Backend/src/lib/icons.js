'use strict';
/** Kunci ikon produk yang valid (harus sama dengan Frontend/src/components/productIcons.jsx). */
const KEYS = ["bowl", "rice", "noodle", "burger", "pizza", "chicken", "fish", "egg", "leaf", "coffee", "glass", "juice", "bottle", "boba", "can", "milk", "cookie", "donut", "icecream", "popcorn", "candy", "chips", "cake", "fries", "shirt", "dress", "cap", "shoe", "bag", "glasses", "watch", "hanger", "phone", "laptop", "headphones", "camera", "tv", "plug", "bolt", "speaker", "spray", "broom", "bucket", "lamp", "pot", "plant", "tissue", "sponge", "basket", "package"];
const DEFAULT_ICON = 'bowl';
const LEGACY = {"🍗": "chicken", "🍜": "noodle", "🍝": "noodle", "🍲": "bowl", "🍚": "rice", "🍛": "rice", "🍔": "burger", "🍕": "pizza", "🍟": "fries", "🌭": "burger", "🥪": "burger", "🍣": "fish", "🐟": "fish", "🥚": "egg", "🍳": "egg", "🥗": "leaf", "🥬": "leaf", "🍰": "cake", "🎂": "cake", "🧁": "cake", "🍩": "donut", "🍪": "cookie", "🍦": "icecream", "🍨": "icecream", "🍿": "popcorn", "🍬": "candy", "🍭": "candy", "☕": "coffee", "🍵": "coffee", "🧋": "boba", "🥤": "glass", "🧃": "juice", "🍹": "juice", "🍺": "glass", "🥛": "milk", "💧": "bottle", "🍶": "bottle", "👕": "shirt", "👗": "dress", "🧢": "cap", "👟": "shoe", "👜": "bag", "👓": "glasses", "⌚": "watch", "📱": "phone", "💻": "laptop", "🎧": "headphones", "📷": "camera", "📺": "tv", "🔌": "plug", "🔋": "bolt", "🧹": "broom", "🪣": "bucket", "💡": "lamp", "🌱": "plant", "🧼": "sponge", "🧺": "basket", "📦": "package", "🍽": "bowl"};
const NOTIF_LEGACY = {"📢": "megaphone", "🗑": "trash", "👋": "userplus", "🔒": "lock", "🔑": "key", "🔔": "bell"};
const strip = (v) => String(v || '').replace(/\uFE0F/g, '').trim();

/** Ubah nilai apa pun (kunci baru, emoji lama, kosong) menjadi kunci ikon yang valid. */
function normalizeIcon(v) {
  const s = strip(v);
  if (KEYS.includes(s)) return s;
  return LEGACY[s] || DEFAULT_ICON;
}
function normalizeNotifIcon(v) {
  const s = strip(v);
  if (/^[a-z]+$/.test(s)) return s;
  return NOTIF_LEGACY[s] || 'bell';
}
module.exports = { KEYS, DEFAULT_ICON, normalizeIcon, normalizeNotifIcon };
