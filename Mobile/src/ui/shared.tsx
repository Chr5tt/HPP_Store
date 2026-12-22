import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme, tap } from '../app';
import { Badge, Button, Card, Field, Heading, Small, AppText, Tile, Titled, marginBadge } from './base';
import { Icon, PRODUCT_GROUPS } from './icons';
import { Donut, LegendRow } from './charts';
import { calc, Cost, level } from '../hpp';
import { date, pct, rp, num } from '../format';
import { t } from '../i18n';

/** Kartu ringkasan keuangan: donat HPP vs laba dan catatan performa. */
export function FinanceCard({ revenue, cost, profit, change }: { revenue: number; cost: number; profit: number; change: number | null | undefined }) {
  const C = useTheme();
  const margin = revenue > 0 ? pct(Math.round((profit * 1000) / revenue) / 10) : '0%';
  const down = change != null && change < 0;
  return (
    <Titled title="Ringkasan keuangan" subtitle="Omzet, HPP, dan laba periode ini">
      <Donut values={[Math.max(0, profit), Math.max(0, cost)]} colors={[C.green, '#E08026']} title="Laba bersih" value={rp(profit)} sub={margin} />
      <LegendRow color="#7A8FD1" label="Omzet" value={revenue} />
      <LegendRow color="#E08026" label="Total HPP" value={cost} />
      <LegendRow color={C.green} label="Laba" value={profit} />
      {change === undefined || (change === null && revenue === 0 && cost === 0) ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: down ? C.dangerBg : C.soft, borderRadius: 14, padding: 14, marginTop: 8 }}>
          <Icon name={down ? 'trenddown' : 'trendup'} size={20} color={down ? C.danger : C.green} />
          <Text style={{ flex: 1, marginLeft: 10, color: down ? C.danger : C.green, fontWeight: '700', fontSize: 13 }}>
            {change === null ? t('Penjualan mulai tercatat pada periode ini.')
              : change > 0 ? `${t('Performa penjualan meningkat')} ${pct(change)} ${t('dari periode sebelumnya.')}`
              : change < 0 ? `${t('Performa penjualan turun')} ${pct(-change)} ${t('dari periode sebelumnya.')}`
              : t('Performa penjualan sama dengan periode sebelumnya.')}
          </Text>
        </View>
      )}
    </Titled>
  );
}

const ACTIONS: Record<string, [string, string, string]> = {
  'product.create': ['Produk baru ditambahkan', 'box', 'green'], 'product.update': ['Perhitungan HPP diperbarui', 'calc', 'blue'],
  'product.delete': ['Produk dihapus', 'trash', 'red'], 'product.stock_add': ['Stok produk ditambah', 'box', 'blue'],
  'sale.delete': ['Penjualan dihapus', 'trash', 'red'], 'auth.login': ['Login', 'key', 'blue'],
  'auth.register': ['Pendaftaran', 'userplus', 'green'], 'auth.password_reset': ['Password direset', 'lock', 'orange'],
  'auth.password_reset_request': ['Permintaan reset password', 'key', 'orange'], 'admin.user_delete': ['Akun dihapus admin', 'trash', 'red'],
  'admin.notification_broadcast': ['Broadcast dikirim', 'megaphone', 'purple'], 'category.delete': ['Kategori dihapus', 'trash', 'red'],
};
export const actionLabel = (a: string) => ACTIONS[a]?.[0] ?? a;
const tone = (C: any, k: string): [string, string] =>
  k === 'green' ? [C.greenBg, C.green] : k === 'red' ? [C.dangerBg, C.danger] : k === 'orange' ? [C.orangeBg, C.orange] : k === 'purple' ? [C.purpleBg, C.purpleFg] : [C.blueBg, C.blueFg];

export function ActivityList({ items, limit }: { items: any[]; limit: number }) {
  const C = useTheme();
  if (!items?.length) return <Small>Belum ada aktivitas.</Small>;
  return (
    <>
      {items.slice(0, limit).map((a, i) => {
        let icon = 'bell', k = 'orange', title = '', text = '';
        if (a.kind === 'sale') { icon = 'receipt'; k = 'green'; title = 'Penjualan baru'; text = `${a.name}, ${a.quantity} ${t('porsi')}, ${rp(a.amount)}`; }
        else if (a.kind === 'notif') { title = 'Notifikasi'; text = a.title; }
        else { const x = ACTIONS[a.action]; title = x ? x[0] : a.action; icon = x ? x[1] : 'info'; k = x ? x[2] : 'blue'; text = a.actor || a.name || ''; }
        const [bg, fg] = tone(C, k);
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
            <Tile icon={icon} bg={bg} fg={fg} size={42} />
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <AppText size={15} bold>{title}</AppText>
              <Small>{text}</Small>
            </View>
            <Small>{date(a.at)}</Small>
          </View>
        );
      })}
    </>
  );
}

export function TopList({ items }: { items: any[] }) {
  const C = useTheme();
  if (!items?.length) return <Small>Belum ada penjualan.</Small>;
  const max = Math.max(1, ...items.map((x) => Number(x.units) || 0));
  return (
    <>
      {items.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
          <Text style={{ color: C.muted, fontWeight: '700', width: 22 }}>{i + 1}</Text>
          <Tile icon={'p:' + (x.emoji || '')} size={40} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={{ flexDirection: 'row' }}>
              <Text numberOfLines={1} style={{ flex: 1, color: C.text, fontWeight: '700', fontSize: 14 }}>{x.name}{x.deleted ? ' ' + t('(dihapus)') : ''}</Text>
              {x.revenue !== undefined ? <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>{rp(x.revenue)}</Text> : null}
            </View>
            <Small>{`${x.units} ${t('porsi')}`}</Small>
            <View style={{ height: 6, borderRadius: 4, backgroundColor: C.green, width: `${Math.max(4, (x.units / max) * 100)}%`, marginTop: 4 }} />
          </View>
        </View>
      ))}
    </>
  );
}

/** Ringkasan HPP: total bahan, biaya, HPP per porsi, laba, margin, dan saran harga. */
export function HppSummary({ portions, costs, price, target, onSuggest }: { portions: number; costs: Cost[]; price: number; target: number; onSuggest: (n: number) => void }) {
  const C = useTheme();
  const r = calc(Math.max(1, portions), costs, price, target);
  const lvl = level(r.margin);
  const row = (a: string, b: string, bold?: boolean) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ color: C.muted, fontSize: 14 }}>{t(a)}</Text>
      <Text style={{ color: C.text, fontSize: bold ? 16 : 14, fontWeight: bold ? '800' : '700' }}>{b}</Text>
    </View>
  );
  return (
    <Card bg={C.soft}>
      <Heading>Ringkasan HPP</Heading>
      {row('Total bahan baku', rp(r.totalBahan))}
      {row('Total biaya tambahan', rp(r.totalBiaya))}
      {row('Total biaya produksi', rp(r.total))}
      {row('HPP per porsi', rp(r.perPortion), true)}
      {row('Laba per porsi', rp(r.profit))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
        <Text style={{ color: C.muted, fontSize: 14 }}>{t('Margin')}</Text>
        {marginBadge(r.margin, lvl, true)}
      </View>
      {r.suggested > 0 ? (
        <View style={{ marginTop: 8, backgroundColor: C.surface, borderRadius: 16, padding: 14 }}>
          <Small>{`${t('Harga jual saran untuk target margin')} ${pct(target)}`}</Small>
          <Text style={{ color: C.text, fontSize: 20, fontWeight: '800', marginVertical: 4 }}>{rp(r.suggested)}</Text>
          <Button title="Pakai harga ini" kind="soft" onPress={() => onSuggest(r.suggested)} style={{ height: 44, marginBottom: 0 }} />
        </View>
      ) : null}
    </Card>
  );
}

/** Dua daftar seperti di website: Bahan Baku dan Biaya Tambahan. */
export function CostEditor({ costs, onChange }: { costs: Cost[]; onChange: (c: Cost[]) => void }) {
  const C = useTheme();
  const upd = (idx: number, patch: Partial<Cost>) => onChange(costs.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  const section = (title: string, kind: 'bahan' | 'biaya') => (
    <View style={{ marginBottom: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
        <Text style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '800' }}>{t(title)}</Text>
        <Pressable hitSlop={8} onPress={() => { tap(); onChange([...costs, { kind, name: '', emoji: '', amount: 0 }]); }}>
          <Text style={{ color: C.green, fontWeight: '700' }}>{t('+ Tambah')}</Text>
        </Pressable>
      </View>
      {costs.map((c, i) => c.kind !== kind ? null : (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1.2 }}><Field value={c.name} onChangeText={(v) => upd(i, { name: v })} placeholder={kind === 'bahan' ? 'Nama bahan' : 'Nama biaya'} /></View>
          <View style={{ flex: 1, marginLeft: 8 }}><Field value={c.amount ? String(c.amount) : ''} onChangeText={(v) => upd(i, { amount: num(v) })} keyboardType="number-pad" placeholder="Rp" /></View>
          <Pressable hitSlop={8} onPress={() => onChange(costs.filter((_, j) => j !== i))} style={{ width: 40, height: 54, marginTop: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="trash" size={22} color={C.danger} />
          </Pressable>
        </View>
      ))}
    </View>
  );
  return <Card>{section('Bahan Baku', 'bahan')}{section('Biaya Tambahan', 'biaya')}</Card>;
}

/** Pemilih ikon produk berkelompok, sama dengan website. */
export function IconPicker({ visible, current, onPick, onClose }: { visible: boolean; current: string; onPick: (k: string) => void; onClose: () => void }) {
  const C = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: C.overlay }} onPress={onClose} />
      <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '72%', padding: 18 }}>
        <Text style={{ color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 6 }}>{t('Pilih ikon produk')}</Text>
        <ScrollView>
          {PRODUCT_GROUPS.map((g) => (
            <View key={g[0]}>
              <Text style={{ color: C.muted, fontWeight: '700', marginTop: 12, marginBottom: 6 }}>{t(g[0])}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {g.slice(1).filter((_, i) => i % 2 === 0).map((key) => (
                  <Pressable key={key} onPress={() => { tap(); onPick(key); }} style={{ margin: 4 }}>
                    <Tile icon={'p:' + key} size={52} bg={key === current ? C.green : C.soft} fg={key === current ? C.onGreen : C.green} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
        <Button title="Batal" kind="outline" onPress={onClose} />
      </View>
    </Modal>
  );
}
