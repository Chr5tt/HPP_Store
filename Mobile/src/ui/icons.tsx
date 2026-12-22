import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/** Ikon antarmuka (nama yang sama dengan aplikasi Android). */
const UI: Record<string, string> = {
  bell: 'bell-outline', plus: 'plus', edit: 'pencil-outline', trash: 'trash-can-outline', check: 'check', search: 'magnify',
  box: 'package-variant-closed', receipt: 'receipt-text-outline', calc: 'calculator-variant-outline', chart: 'chart-line',
  users: 'account-group-outline', user: 'account-outline', userplus: 'account-plus-outline', wallet: 'wallet-outline',
  tag: 'tag-outline', megaphone: 'bullhorn-outline', shield: 'shield-check-outline', gear: 'cog-outline', info: 'information-outline',
  clock: 'clock-outline', lock: 'lock-outline', key: 'key-outline', mail: 'email-outline', phone: 'phone-outline',
  pin: 'map-marker-outline', store: 'storefront-outline', eye: 'eye-outline', eyeoff: 'eye-off-outline', ban: 'cancel',
  logout: 'logout', refresh: 'refresh', download: 'download', arrowright: 'arrow-right', arrow_left: 'arrow-left',
  calendar: 'calendar-month-outline', chevron_right: 'chevron-right', chevron_down: 'chevron-down', trendup: 'trending-up',
  trenddown: 'trending-down', whatsapp: 'whatsapp', instagram: 'instagram', globe: 'web', alert: 'alert-circle-outline',
  home: 'home-outline', home_on: 'home', menu: 'view-grid-outline', menu_on: 'view-grid', user_on: 'account', close: 'close',
  sound: 'volume-high', moon: 'weather-night', language: 'translate', stock: 'package-variant',
};

/** Ikon produk: pilihan sama dengan website (kunci → ikon). */
const PRODUCT: Record<string, string> = {
  bowl: 'bowl-mix-outline', rice: 'rice', noodle: 'noodles', burger: 'hamburger', pizza: 'pizza', chicken: 'food-drumstick-outline',
  fish: 'fish', egg: 'egg-outline', leaf: 'leaf',
  coffee: 'coffee-outline', glass: 'glass-cocktail', juice: 'cup-water', bottle: 'bottle-soda-outline', boba: 'cup', can: 'beer-outline', milk: 'cup-outline',
  cookie: 'cookie-outline', donut: 'circle-double', icecream: 'ice-cream', popcorn: 'popcorn', candy: 'candycane', chips: 'food-variant', cake: 'cake-variant-outline', fries: 'french-fries',
  shirt: 'tshirt-crew-outline', dress: 'human-female-dance', cap: 'hat-fedora', shoe: 'shoe-sneaker', bag: 'bag-personal-outline', glasses: 'glasses', watch: 'watch', hanger: 'hanger',
  phone: 'cellphone', laptop: 'laptop', headphones: 'headphones', camera: 'camera-outline', tv: 'television', plug: 'power-plug-outline', bolt: 'flash-outline', speaker: 'speaker',
  spray: 'spray-bottle', broom: 'broom', bucket: 'pail-outline', lamp: 'lightbulb-outline', pot: 'pot-steam-outline', plant: 'sprout-outline', tissue: 'paper-roll-outline', sponge: 'dishwasher', basket: 'basket-outline', package: 'package-variant-closed',
};

export const productIconName = (key?: string) => PRODUCT[key || ''] || 'shape-outline';

/** "box" = ikon antarmuka; "p:bowl" = ikon produk. */
export function Icon({ name, size = 22, color }: { name: string; size?: number; color: string }) {
  const n = name.startsWith('p:') ? productIconName(name.slice(2)) : UI[name] || 'help-circle-outline';
  return <MaterialCommunityIcons name={n as any} size={size} color={color} />;
}

export const PRODUCT_GROUPS: [string, ...string[]][] = [
  ['Makanan', 'bowl', 'Mangkuk', 'rice', 'Nasi', 'noodle', 'Mie', 'burger', 'Burger', 'pizza', 'Pizza', 'chicken', 'Ayam', 'fish', 'Ikan', 'egg', 'Telur', 'leaf', 'Sayur'],
  ['Minuman', 'coffee', 'Kopi', 'glass', 'Es / Gelas', 'juice', 'Jus', 'bottle', 'Air Mineral', 'boba', 'Boba', 'can', 'Kaleng', 'milk', 'Susu'],
  ['Snack', 'cookie', 'Kue Kering', 'donut', 'Donat', 'icecream', 'Es Krim', 'popcorn', 'Popcorn', 'candy', 'Permen', 'chips', 'Keripik', 'cake', 'Kue', 'fries', 'Kentang Goreng'],
  ['Fashion', 'shirt', 'Kaos', 'dress', 'Dress', 'cap', 'Topi', 'shoe', 'Sepatu', 'bag', 'Tas', 'glasses', 'Kacamata', 'watch', 'Jam Tangan', 'hanger', 'Gantungan'],
  ['Elektronik', 'phone', 'Ponsel', 'laptop', 'Laptop', 'headphones', 'Headphone', 'camera', 'Kamera', 'tv', 'TV', 'plug', 'Charger', 'bolt', 'Daya', 'speaker', 'Speaker'],
  ['Rumah Tangga', 'spray', 'Pembersih', 'broom', 'Sapu', 'bucket', 'Ember', 'lamp', 'Lampu', 'pot', 'Panci', 'plant', 'Tanaman', 'tissue', 'Tisu / Gulungan', 'sponge', 'Spons', 'basket', 'Keranjang', 'package', 'Paket'],
];
