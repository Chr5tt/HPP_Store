import { useState } from 'react';
import {
  ActivityIndicator, Alert as RNAlert, Modal, Pressable, RefreshControl, ScrollView,
  Switch as RNSwitch, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import EmojiIcon from './EmojiIcon';
import { useT } from '../context/AuthContext';
import { compactRupiah, percent } from '../utils/format';
import { marginLevel } from '../utils/hpp';

/** Halaman yang bisa di-scroll, dengan tarik-untuk-muat-ulang. */
export function Screen({ children, onRefresh, refreshing = false, padded = true, style }) {
  const c = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[{ padding: padded ? 16 : 0, paddingBottom: 40 }, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.link} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress }) {
  const c = useTheme();
  const base = { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 14 };
  if (onPress) return <Pressable onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>{children}</Pressable>;
  return <View style={[base, style]}>{children}</View>;
}

export function Txt({ children, style, size = 14, weight = '400', color = 'body', numberOfLines, onPress, selectable }) {
  const c = useTheme();
  return <Text onPress={onPress} selectable={selectable} numberOfLines={numberOfLines} style={[{ fontSize: size, fontWeight: weight, color: c[color] || color }, style]}>{children}</Text>;
}

export const Title = ({ children, style }) => <Txt size={16} weight="700" color="text" style={style}>{children}</Txt>;
export const Muted = ({ children, style, size = 13 }) => <Txt size={size} color="muted" style={style}>{children}</Txt>;
export const Strong = ({ children, style, size = 14 }) => <Txt size={size} weight="700" color="text" style={style}>{children}</Txt>;

export function SectionTitle({ children, action, onAction }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, marginBottom: 10 }}>
      <Txt size={17} weight="800" color="text">{children}</Txt>
      {action ? <Pressable onPress={onAction}><Txt size={13} weight="700" color="link">{action}</Txt></Pressable> : null}
    </View>
  );
}

export function PageIntro({ title, subtitle, children }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {title ? <Txt size={22} weight="800" color="text">{title}</Txt> : null}
      {subtitle ? <Muted style={{ marginTop: 2 }}>{subtitle}</Muted> : null}
      {children ? <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>{children}</View> : null}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', busy = false, disabled = false, small = false, style, block = false }) {
  const c = useTheme();
  const map = {
    primary: { bg: c.primary, fg: c.onPrimary, bd: 'transparent' },
    soft: { bg: c.soft, fg: c.onSoft, bd: 'transparent' },
    ghost: { bg: c.surface, fg: c.body, bd: c.border2 },
    danger: { bg: c.dangerBg, fg: c.danger, bd: 'transparent' },
  }[variant];
  const off = disabled || busy;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [{
        backgroundColor: map.bg, borderColor: map.bd, borderWidth: 1, borderRadius: 11,
        paddingVertical: small ? 8 : 13, paddingHorizontal: small ? 12 : 18, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, opacity: off ? 0.55 : pressed ? 0.85 : 1, alignSelf: block ? 'stretch' : 'flex-start',
      }, style]}
    >
      {busy ? <ActivityIndicator size="small" color={map.fg} /> : null}
      <Text style={{ color: map.fg, fontWeight: '700', fontSize: small ? 12.5 : 14 }}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, children, style }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Txt size={12.5} weight="700" color="text" style={{ marginBottom: 6 }}>{label}</Txt> : null}
      {children}
      {hint ? <Muted size={11.5} style={{ marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Input({ label, hint, style, multiline, secureTextEntry, ...props }) {
  const c = useTheme();
  const t = useT();
  const [show, setShow] = useState(false);
  const field = (
    <TextInput
      placeholderTextColor={c.muted}
      multiline={multiline}
      {...(secureTextEntry ? { autoCapitalize: 'none', autoCorrect: false } : null)}
      {...props}
      secureTextEntry={Boolean(secureTextEntry) && !show}
      style={[{
        backgroundColor: c.surface, borderColor: c.border2, borderWidth: 1, borderRadius: 10, color: c.text,
        paddingHorizontal: 12, paddingVertical: multiline ? 10 : 11, fontSize: 14, minHeight: multiline ? 72 : undefined,
        textAlignVertical: multiline ? 'top' : 'center',
      }, secureTextEntry ? { paddingRight: 46 } : null, style]}
    />
  );
  // Kolom password: ada tombol mata untuk menampilkan / menyembunyikan isi.
  const input = secureTextEntry ? (
    <View style={{ justifyContent: 'center' }}>
      {field}
      <Pressable
        onPress={() => setShow((s) => !s)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={show ? t('Sembunyikan password') : t('Tampilkan password')}
        style={{ position: 'absolute', right: 12, height: '100%', justifyContent: 'center' }}
      >
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={21} color={c.muted} />
      </Pressable>
    </View>
  ) : field;
  if (!label && !hint) return input;
  return <Field label={label} hint={hint}>{input}</Field>;
}

/** Pilihan dropdown berupa lembar bawah. options: [[value, label], ...] */
export function Select({ label, value, options, onChange, placeholder, style, compact = false }) {
  const c = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  const current = options.find(([v]) => String(v) === String(value));
  const box = (
    <Pressable
      onPress={() => setOpen(true)}
      style={[{ backgroundColor: c.surface, borderColor: c.border2, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: compact ? 8 : 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, style]}
    >
      <Txt color={current ? 'text' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>{current ? current[1] : (placeholder || '')}</Txt>
      <Txt color="muted" size={11}>▼</Txt>
    </Pressable>
  );
  return (
    <>
      {label ? <Field label={label}>{box}</Field> : box}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: c.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '70%', paddingBottom: 24 }} onPress={() => {}}>
            <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: c.border, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={15} weight="800" color="text">{label || placeholder || ''}</Txt>
              <Pressable onPress={() => setOpen(false)}><Txt color="link" weight="700">{t('Tutup')}</Txt></Pressable>
            </View>
            <ScrollView>
              {options.map(([v, l]) => {
                const active = String(v) === String(value);
                return (
                  <Pressable key={String(v)} onPress={() => { onChange(v); setOpen(false); }} style={{ paddingVertical: 14, paddingHorizontal: 16, backgroundColor: active ? c.panel : 'transparent', flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt color="text" weight={active ? '700' : '400'} style={{ flex: 1 }}>{l}</Txt>
                    {active ? <Ionicons name="checkmark" size={18} color={c.link} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function SwitchRow({ label, hint, value, onChange }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Strong>{label}</Strong>
        {hint ? <Muted size={12}>{hint}</Muted> : null}
      </View>
      <RNSwitch value={Boolean(value)} onValueChange={onChange} trackColor={{ true: c.barDark, false: c.border2 }} thumbColor="#fff" />
    </View>
  );
}

export function Pill({ text, tone = 'muted' }) {
  const c = useTheme();
  const map = {
    good: [c.okBg, c.ok], fair: [c.infoBg, c.info], low: [c.warnBg, c.warn], loss: [c.dangerBg, c.danger],
    muted: [c.head, c.muted], dark: [c.primary, c.onPrimary],
  }[tone] || [c.head, c.muted];
  return (
    <View style={{ backgroundColor: map[0], borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color: map[1], fontSize: 11.5, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

const LEVEL = { good: 'Good', fair: 'Fair', low: 'Low', loss: 'Loss' };
export function MarginBadge({ value, showLevel = true }) {
  const n = value === null || value === undefined ? null : Number(value);
  const level = marginLevel(n);
  if (level === 'unknown') return <Pill text="-" />;
  return <Pill tone={level} text={`${percent(n)}${showLevel ? ` · ${LEVEL[level]}` : ''}`} />;
}

export function Alert({ type = 'danger', children, onClose }) {
  const c = useTheme();
  if (!children) return null;
  const map = { danger: [c.dangerBg, c.danger], success: [c.okBg, c.ok], warning: [c.warnBg, c.warn], info: [c.infoBg, c.info] }[type];
  return (
    <View style={{ backgroundColor: map[0], borderRadius: 11, padding: 12, marginBottom: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Text style={{ color: map[1], flex: 1, fontSize: 13, lineHeight: 19 }}>{children}</Text>
      {onClose ? <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={18} color={map[1]} /></Pressable> : null}
    </View>
  );
}

export function Loading() {
  const c = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.link} /></View>;
}

export function EmptyState({ emoji = '📦', title, description, actionLabel, onAction }) {
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 6 }}>
      <EmojiIcon value={emoji} fallback="cube" size={44} />
      <Strong size={15}>{title}</Strong>
      {description ? <Muted style={{ textAlign: 'center' }}>{description}</Muted> : null}
      {actionLabel ? <View style={{ marginTop: 10 }}><Button title={actionLabel} onPress={onAction} /></View> : null}
    </View>
  );
}

export function StatCard({ emoji, icon, label, value, hint, onPress, tint = 'green' }) {
  const c = useTheme();
  const bg = { green: c.okBg, blue: c.infoBg, orange: c.warnBg, purple: c.panel }[tint] || c.panel;
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: '46%', marginBottom: 0 }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
        {icon ? <Ionicons name={icon} size={19} color={c.link} /> : <EmojiIcon value={emoji} size={19} />}
      </View>
      <Muted size={12}>{label}</Muted>
      <Txt size={20} weight="800" color="text" numberOfLines={1} style={{ marginTop: 2 }}>{value}</Txt>
      {hint ? <Muted size={11.5} style={{ marginTop: 2 }}>{hint}</Muted> : null}
    </Card>
  );
}

export const StatGrid = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>{children}</View>;

export function Row({ label, value, bold = false }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border, gap: 12 }}>
      <Muted style={{ flexShrink: 1 }}>{label}</Muted>
      {typeof value === 'string' || typeof value === 'number' ? <Txt weight="700" color="text" style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Txt> : value}
    </View>
  );
}

/** Baris daftar yang bisa ditekan. */
export function ListItem({ left, icon, title, subtitle, right, onPress, last = false }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 4, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border, opacity: pressed && onPress ? 0.7 : 1 })}>
      {icon ? <Ionicons name={icon} size={22} color={c.link} style={{ width: 26, textAlign: 'center' }} /> : left ? <EmojiIcon value={left} size={22} style={{ width: 26, textAlign: 'center' }} /> : null}
      <View style={{ flex: 1 }}>
        <Strong numberOfLines={1}>{title}</Strong>
        {subtitle ? <Muted size={12}>{subtitle}</Muted> : null}
      </View>
      {right}
      {onPress ? <Ionicons name="chevron-forward" size={18} color={c.muted} /> : null}
    </Pressable>
  );
}

/** Diagram batang, angka di atas tiap batang. groups: [{ key, label, bars: [{ value, tone, name }] }] */
export function BarChart({ groups, height = 190 }) {
  const c = useTheme();
  const t = useT();
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...groups.flatMap((g) => g.bars.map((b) => b.value)));
  const tones = { '': c.bar, mid: c.barMid, hi: c.barHi, dark: c.barDark };

  // Lebar batang mengikuti jumlah grup (bulan/hari): sedikit grup = tebal, banyak grup = ramping.
  const n = Math.max(1, groups.length);
  const per = Math.max(1, ...groups.map((g) => g.bars.length));
  const base = n <= 1 ? 76 : n === 2 ? 56 : n === 3 ? 44 : n <= 5 ? 34 : n <= 7 ? 26 : 18;
  const barMax = per > 1 ? Math.round(base * 0.8) : base;
  const gap = 4;
  const groupMax = per * barMax + (per - 1) * gap + 28;
  const groupW = width ? Math.min(groupMax, width / n) : groupMax;
  const showValues = (groupW - 4) / per >= 34; // angka di atas batang disembunyikan bila terlalu sempit

  return (
    <View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', height, marginTop: 14 }}
      >
        {groups.map((g) => (
          <View key={g.key} style={{ flex: 1, maxWidth: groupMax, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap, flex: 1, width: '100%', paddingHorizontal: 2 }}>
              {g.bars.map((b, i) => (
                <View key={i} style={{ alignItems: 'center', justifyContent: 'flex-end', flex: 1 }}>
                  {showValues ? <Text style={{ fontSize: 9, color: c.muted, marginBottom: 2 }} numberOfLines={1}>{compactRupiah(b.value)}</Text> : null}
                  <View style={{ width: '100%', maxWidth: barMax, height: Math.max(3, (Math.max(0, b.value) / max) * (height - 44)), backgroundColor: tones[b.tone || ''], borderRadius: n <= 2 ? 8 : 5 }} />
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 10.5, color: c.muted, marginTop: 6 }} numberOfLines={1}>{g.label}</Text>
          </View>
        ))}
      </View>
      <Muted size={11} style={{ marginTop: 10 }}>{t('Angka di atas batang dalam rupiah (rb = ribu, jt = juta).')}</Muted>
    </View>
  );
}

/** Dialog konfirmasi bawaan sistem. */
export const confirm = (title, message, onOk, { okText = 'OK', cancelText, destructive = false } = {}) => {
  RNAlert.alert(title, message, [
    { text: cancelText || 'Batal', style: 'cancel' },
    { text: okText, style: destructive ? 'destructive' : 'default', onPress: onOk },
  ]);
};

/** Nama + ikon (pengganti "{emoji} {nama}"). Emoji dari data ditampilkan sebagai ikon vektor. */
export function NameWithIcon({ emoji, children, size = 15, weight = '700', color = 'text', iconSize }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <EmojiIcon value={emoji} size={iconSize || size + 3} />
      <Txt size={size} weight={weight} color={color} style={{ flexShrink: 1 }}>{children}</Txt>
    </View>
  );
}
