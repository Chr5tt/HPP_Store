import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleProp, Switch, Text, TextInput, TextStyle, View, ViewStyle } from 'react-native';
import { useApp, useTheme, tap } from '../app';
import { Icon } from './icons';
import { t } from '../i18n';
import { Level } from '../hpp';
import { initials, pct } from '../format';

export const AppText = ({ children, size = 14, color, bold, style, lines, center }: { children: any; size?: number; color?: string; bold?: boolean; style?: StyleProp<TextStyle>; lines?: number; center?: boolean }) => {
  const C = useTheme();
  return (
    <Text numberOfLines={lines} style={[{ fontSize: size, color: color ?? C.text, fontWeight: bold ? '700' : '400', textAlign: center ? 'center' : undefined }, style]}>
      {typeof children === 'string' ? t(children) : children}
    </Text>
  );
};
export const Small = ({ children, style, center }: { children: any; style?: StyleProp<TextStyle>; center?: boolean }) => {
  const C = useTheme();
  return <AppText size={13} color={C.muted} style={style} center={center}>{children}</AppText>;
};
export const Heading = ({ children, style }: { children: any; style?: StyleProp<TextStyle> }) => <AppText size={17} bold style={[{ marginBottom: 4 }, style]}>{children}</AppText>;

export function Card({ children, style, bg, onPress }: { children?: any; style?: StyleProp<ViewStyle>; bg?: string; onPress?: () => void }) {
  const C = useTheme();
  const s: ViewStyle = { backgroundColor: bg ?? C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginVertical: 7 };
  if (onPress) return <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>;
  return <View style={[s, style]}>{children}</View>;
}

export function Tile({ icon, bg, fg, size = 44 }: { icon: string; bg?: string; fg?: string; size?: number }) {
  const C = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg ?? C.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={Math.round(size * 0.52)} color={fg ?? C.green} />
    </View>
  );
}
export function Avatar({ name, size = 44, bg, fg }: { name: string; size?: number; bg?: string; fg?: string }) {
  const C = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? C.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: fg ?? C.green, fontWeight: '800', fontSize: size * 0.36 }}>{initials(name)}</Text>
    </View>
  );
}

export type BtnKind = 'primary' | 'outline' | 'soft' | 'danger' | 'dangerSolid' | 'dangerOutline';
export function Button({ title, onPress, kind = 'primary', icon, disabled, loading, style }: { title: string; onPress?: () => void; kind?: BtnKind; icon?: string; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> }) {
  const C = useTheme();
  const map: Record<BtnKind, { bg: string; fg: string; border?: string }> = {
    primary: { bg: C.green, fg: C.onGreen },
    outline: { bg: C.surface, fg: C.green, border: C.line },
    soft: { bg: C.greenBg, fg: C.green },
    danger: { bg: C.dangerBg, fg: C.danger },
    dangerSolid: { bg: C.redBtn, fg: '#fff' },
    dangerOutline: { bg: C.surface, fg: C.danger, border: C.line },
  };
  const m = map[kind];
  const off = disabled || loading;
  return (
    <Pressable
      disabled={off}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [
        { height: 54, borderRadius: 27, backgroundColor: m.bg, borderWidth: m.border ? 1 : 0, borderColor: m.border, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginVertical: 6, opacity: off ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={m.fg} /> : (
        <>
          {icon ? <View style={{ marginRight: 8 }}><Icon name={icon} size={20} color={m.fg} /></View> : null}
          <Text style={{ color: m.fg, fontWeight: '700', fontSize: 15 }}>{t(title)}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, icon, keyboardType, secure, multiline, placeholder, editable = true, autoCapitalize }: { label?: string; value: string; onChangeText?: (s: string) => void; icon?: string; keyboardType?: any; secure?: boolean; multiline?: boolean; placeholder?: string; editable?: boolean; autoCapitalize?: any }) {
  const C = useTheme();
  const [hide, setHide] = useState(!!secure);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginVertical: 6 }}>
      {label ? <Text style={{ color: C.muted, fontSize: 12, marginBottom: 5, marginLeft: 6 }}>{t(label)}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', borderWidth: focus ? 2 : 1, borderColor: focus ? C.green : C.line, backgroundColor: C.surface, borderRadius: multiline ? 20 : 28, paddingHorizontal: 16, minHeight: 54 }}>
        {icon ? <View style={{ marginRight: 10, marginTop: multiline ? 14 : 0 }}><Icon name={icon} size={20} color={C.muted} /></View> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          placeholder={placeholder ? t(placeholder) : undefined}
          placeholderTextColor={C.muted}
          keyboardType={keyboardType}
          secureTextEntry={hide}
          multiline={multiline}
          autoCapitalize={autoCapitalize ?? (keyboardType === 'email-address' || secure ? 'none' : 'sentences')}
          autoCorrect={false}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{ flex: 1, color: C.text, fontSize: 15, paddingVertical: 12, minHeight: multiline ? 90 : undefined, textAlignVertical: multiline ? 'top' : 'center' }}
        />
        {secure ? <Pressable hitSlop={10} onPress={() => setHide(!hide)}><Icon name={hide ? 'eye' : 'eyeoff'} size={21} color={C.muted} /></Pressable> : null}
      </View>
    </View>
  );
}

export function Stepper({ label, value, onChange, min = 1 }: { label: string; value: string; onChange: (s: string) => void; min?: number }) {
  const C = useTheme();
  const n = Number(value) || 0;
  const btn = (txt: string, fn: () => void) => (
    <Pressable onPress={() => { tap(); fn(); }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.green, fontSize: 22, fontWeight: '700' }}>{txt}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginVertical: 6 }}>
      <Text style={{ color: C.muted, fontSize: 12, marginBottom: 5, marginLeft: 6 }}>{t(label)}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 28, padding: 5, backgroundColor: C.surface }}>
        {btn('−', () => onChange(String(Math.max(min, n - 1))))}
        <TextInput value={value} onChangeText={(s) => onChange(s.replace(/[^\d]/g, ''))} keyboardType="number-pad" style={{ flex: 1, textAlign: 'center', color: C.text, fontSize: 17, fontWeight: '700' }} />
        {btn('+', () => onChange(String(n + 1)))}
      </View>
    </View>
  );
}

export function Chips({ items, index, onChange }: { items: string[]; index: number; onChange: (i: number) => void }) {
  const C = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }} style={{ flexGrow: 0 }}>
      {items.map((s, i) => {
        const on = i === index;
        return (
          <Pressable key={s + i} onPress={() => { tap(); onChange(i); }} style={{ paddingHorizontal: 18, height: 42, borderRadius: 14, marginRight: 8, justifyContent: 'center', backgroundColor: on ? C.green : C.surface, borderWidth: 1, borderColor: on ? C.green : C.line }}>
            <Text style={{ color: on ? C.onGreen : C.text, fontWeight: '600', fontSize: 14 }}>{t(s)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Badge({ text, level, small }: { text: string; level?: Level | 'warn' | 'cat'; small?: boolean }) {
  const C = useTheme();
  const map: Record<string, [string, string]> = {
    good: [C.greenBg, C.green], fair: [C.orangeBg, C.orange], low: [C.orangeBg, C.orange], loss: [C.dangerBg, C.danger],
    unknown: [C.panel, C.muted], warn: [C.orangeBg, C.orange], cat: [C.orangeBg, C.orange],
  };
  const [bg, fg] = map[level || 'unknown'];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 16, paddingHorizontal: small ? 10 : 14, paddingVertical: small ? 3 : 5 }}>
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 12 : 13 }}>{t(text)}</Text>
    </View>
  );
}
export const levelText = (l: Level) => ({ good: 'Good', fair: 'Fair', low: 'Low', loss: 'Loss', unknown: '-' }[l]);
export const marginBadge = (m: number | null | undefined, lvl: Level, withLevel = false) =>
  <Badge text={m == null ? '-' : pct(m) + (withLevel ? ' · ' + levelText(lvl) : '')} level={lvl} small={!withLevel} />;

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const C = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
      <Text style={{ flex: 1, color: C.text, fontSize: 15 }}>{t(label)}</Text>
      <Switch value={value} onValueChange={(v) => { tap(); onChange(v); }} trackColor={{ true: C.green, false: C.line }} thumbColor="#fff" />
    </View>
  );
}

export function Pair({ label, value, onPress, bold }: { label: string; value: string; onPress?: () => void; bold?: boolean }) {
  const C = useTheme();
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9 }}>
      <Text style={{ color: C.muted, fontSize: 14, flexShrink: 1 }}>{t(label)}</Text>
      <Text style={{ color: C.text, fontSize: 14, fontWeight: '700', marginLeft: 12, flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
}

export function Divider() {
  const C = useTheme();
  return <View style={{ height: 1, backgroundColor: C.line, marginLeft: 52 }} />;
}

/** Kartu berjudul dengan tautan "Lihat semua". */
export function Titled({ title, subtitle, onSeeAll, children }: { title: string; subtitle?: string; onSeeAll?: () => void; children?: any }) {
  const C = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <AppText size={17} bold>{title}</AppText>
          {subtitle ? <Small>{subtitle}</Small> : null}
        </View>
        {onSeeAll ? <Pressable onPress={onSeeAll} hitSlop={8}><Text style={{ color: C.green, fontWeight: '700' }}>{t('Lihat semua')}</Text></Pressable> : null}
      </View>
      {children}
    </Card>
  );
}

export function Delta({ value }: { value: number | null }) {
  const C = useTheme();
  if (value === null) return <Text style={{ color: C.green, fontSize: 12, fontWeight: '700', marginTop: 4 }}>{t('Baru')}</Text>;
  const up = value >= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
      <Icon name={up ? 'trendup' : 'trenddown'} size={15} color={up ? C.green : C.danger} />
      <Text style={{ color: up ? C.green : C.danger, fontSize: 12, fontWeight: '700', marginLeft: 3 }}>{pct(Math.abs(value))}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  const C = useTheme();
  return <View style={{ paddingVertical: 36, alignItems: 'center' }}><Text style={{ color: C.muted, fontSize: 14, textAlign: 'center' }}>{t(text)}</Text></View>;
}
export function Loading() {
  const C = useTheme();
  return <View style={{ paddingVertical: 40 }}><ActivityIndicator color={C.green} size="large" /></View>;
}

/** Pemilih dari daftar (pengganti Spinner Android). */
export function Select({ label, options, index, onChange, disabled }: { label?: string; options: string[]; index: number; onChange: (i: number) => void; disabled?: boolean }) {
  const C = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginVertical: 6, opacity: disabled ? 0.45 : 1 }}>
      {label ? <Text style={{ color: C.muted, fontSize: 12, marginBottom: 5, marginLeft: 6 }}>{t(label)}</Text> : null}
      <Pressable disabled={disabled} onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 28, paddingHorizontal: 18, minHeight: 54 }}>
        <Text numberOfLines={1} style={{ flex: 1, color: C.text, fontSize: 15 }}>{t(options[index] ?? '')}</Text>
        <Icon name="chevron_down" size={22} color={C.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: C.overlay, justifyContent: 'center', padding: 24 }} onPress={() => setOpen(false)}>
          <View style={{ backgroundColor: C.surface, borderRadius: 24, maxHeight: '70%', paddingVertical: 8 }}>
            <FlatList
              data={options}
              keyExtractor={(_, i) => String(i)}
              renderItem={({ item, index: i }) => (
                <Pressable onPress={() => { setOpen(false); onChange(i); }} style={{ paddingHorizontal: 22, paddingVertical: 15, flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ flex: 1, color: i === index ? C.green : C.text, fontWeight: i === index ? '700' : '400', fontSize: 15 }}>{t(item)}</Text>
                  {i === index ? <Icon name="check" size={20} color={C.green} /> : null}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Daftar menu dalam satu kotak, dipisah garis tipis. */
export function MenuGroup({ items, bg }: { items: { icon: string; label: string; onPress: () => void; danger?: boolean }[]; bg?: string }) {
  const C = useTheme();
  return (
    <Card bg={bg} style={{ paddingVertical: 6, paddingHorizontal: 18 }}>
      {items.map((it, i) => (
        <View key={it.label}>
          {i > 0 ? <Divider /> : null}
          <Pressable onPress={() => { tap(); it.onPress(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, opacity: pressed ? 0.6 : 1 })}>
            <Tile icon={it.icon} size={40} bg={it.danger ? C.white : C.soft} fg={it.danger ? C.danger : C.green} />
            <Text style={{ flex: 1, marginLeft: 12, fontSize: 15, fontWeight: it.danger ? '700' : '500', color: it.danger ? C.danger : C.text }}>{t(it.label)}</Text>
            <Icon name="chevron_right" size={20} color={it.danger ? C.danger : C.muted} />
          </Pressable>
        </View>
      ))}
    </Card>
  );
}
