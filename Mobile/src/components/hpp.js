import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useT } from '../context/AuthContext';
import { rupiah } from '../utils/format';
import { newItem } from '../utils/hpp';
import { Button, Input, MarginBadge, Muted, Select, Txt } from './ui';

/** Ringkasan hasil HPP. result memakai bentuk hasil calcHpp(). */
export function HppSummary({ result, title, onUseSuggested }) {
  const c = useTheme();
  const t = useT();
  const row = (label, value) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}>
      <Txt color="muted">{label}</Txt>
      {typeof value === 'string' ? <Txt weight="700" color="text">{value}</Txt> : value}
    </View>
  );
  return (
    <View style={{ backgroundColor: c.panel, borderRadius: 14, padding: 16, marginBottom: 14 }}>
      <Txt size={12} weight="800" color="muted" style={{ letterSpacing: 0.6, marginBottom: 6 }}>{(title ?? t('Ringkasan HPP')).toUpperCase()}</Txt>
      {row(t('Total bahan'), rupiah(result.totalBahan))}
      {row(t('Total biaya'), rupiah(result.totalBiaya))}
      <View style={{ backgroundColor: c.primary, borderRadius: 12, padding: 14, marginVertical: 8 }}>
        <Text style={{ color: c.onPrimary, opacity: 0.8, fontSize: 11.5, fontWeight: '700' }}>{t('HPP total')}</Text>
        <Text style={{ color: c.onPrimary, fontSize: 24, fontWeight: '800' }}>{rupiah(result.total)}</Text>
      </View>
      {row(t('HPP per porsi'), rupiah(result.perPortion))}
      {row(t('Laba per porsi'), rupiah(result.profit))}
      {row(t('Margin'), <MarginBadge value={result.margin} />)}
      {row(t('Saran harga jual'), (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt weight="800" color="ok" size={15}>{rupiah(result.suggested)}</Txt>
          {onUseSuggested && result.suggested > 0 ? <Pressable onPress={() => onUseSuggested(result.suggested)}><Txt color="link" weight="800">{t('Pakai')}</Txt></Pressable> : null}
        </View>
      ))}
    </View>
  );
}

/** Editor daftar bahan dan biaya. items berisi { _k, kind, name, amount }. */
export function CostEditor({ items, onChange }) {
  const c = useTheme();
  const t = useT();
  const set = (key, patch) => onChange(items.map((x) => (x._k === key ? { ...x, ...patch } : x)));
  const remove = (key) => onChange(items.filter((x) => x._k !== key));
  const kinds = [['bahan', t('Bahan')], ['biaya', t('Biaya')]];

  return (
    <View>
      {items.length === 0 ? <Muted style={{ marginBottom: 12 }}>{t('Belum ada item. Tambahkan bahan atau biaya.')}</Muted> : null}
      {items.map((it) => (
        <View key={it._k} style={{ borderWidth: 1, borderColor: c.border, borderRadius: 12, padding: 10, marginBottom: 10, backgroundColor: c.head }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <View style={{ width: 110 }}><Select value={it.kind} options={kinds} onChange={(v) => set(it._k, { kind: v })} compact /></View>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => remove(it._k)} hitSlop={10} accessibilityLabel={t('Hapus item')}><Ionicons name="trash-outline" size={19} color={c.danger} /></Pressable>
          </View>
          <Input placeholder={t('Nama (mis. Beras 500g)')} value={it.name} onChangeText={(v) => set(it._k, { name: v })} style={{ marginBottom: 8 }} />
          <Input placeholder="Rp" keyboardType="numeric" value={String(it.amount)} onChangeText={(v) => set(it._k, { amount: v.replace(/[^\d.]/g, '') })} />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button small variant="soft" title={t('+ Tambah bahan')} onPress={() => onChange([...items, newItem('bahan')])} />
        <Button small variant="soft" title={t('+ Tambah biaya')} onPress={() => onChange([...items, newItem('biaya')])} />
      </View>
    </View>
  );
}
