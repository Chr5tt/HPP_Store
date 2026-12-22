import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useTheme } from '../app';
import { Tile, Card, Heading, Pair, Small } from '../ui/base';
import { fail } from '../bus';
import { Screen } from '../ui/layout';
import { useData } from '../hooks';
import { api } from '../api';

/** Nomor WhatsApp lokal (08...) diubah ke format internasional (62...). */
export function waNumber(raw: string) {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d;
}
export const KINDS: [string, string, string][] = [['whatsapp', 'whatsapp', 'WhatsApp'], ['mail', 'email', 'Email'], ['instagram', 'instagram', 'Instagram'], ['globe', 'website', 'Website']];

export async function openContact(key: string, value: string) {
  let url: string;
  if (key === 'whatsapp') url = 'https://wa.me/' + waNumber(value);
  else if (key === 'mail') url = 'mailto:' + value;
  else if (key === 'instagram') url = value.includes('instagram.com') ? value : 'https://www.instagram.com/' + value.replace('@', '') + '/';
  else url = value.startsWith('http') ? value : 'https://' + value;
  try { await Linking.openURL(url); } catch { fail('Tidak ada aplikasi untuk membuka kontak ini.'); }
}

/** Baris ikon bulat; setiap ikon membuka aplikasinya. */
export function ContactBar({ contact }: { contact: any }) {
  const C = useTheme();
  const items = KINDS.filter((k) => contact?.[k[1]]);
  if (!items.length) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {items.map((k) => (
        <Pressable key={k[0]} onPress={() => openContact(k[0], contact[k[1]])} style={{ marginHorizontal: 8 }}>
          <Tile icon={k[0]} size={52} />
        </Pressable>
      ))}
    </View>
  );
}

export function ContactScreen() {
  const { data } = useData(() => api.get('api/public/config'), [], false);
  const c = data?.contact || {};
  return (
    <Screen title="Bantuan" subtitle="Hubungi kami lewat salah satu kontak berikut.">
      <Card>
        <Heading>Hubungi kami</Heading>
        <ContactBar contact={c} />
      </Card>
      <Card>
        {KINDS.filter((k) => c[k[1]]).map((k) => <Pair key={k[0]} label={k[2]} value={c[k[1]]} onPress={() => openContact(k[0], c[k[1]])} />)}
        {!KINDS.some((k) => c[k[1]]) ? <Small>Belum ada kontak.</Small> : null}
      </Card>
    </Screen>
  );
}
