import React, { useRef } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import { useTheme, tap } from '../app';
import { Icon } from './icons';
import { Tile, Badge } from './base';
import { t } from '../i18n';

/**
 * Geser baris ke kiri/kanan untuk menghapus. Baris SELALU kembali sendiri saat dilepas;
 * bila geserannya cukup jauh, konfirmasi hapus ditampilkan setelahnya (tidak ada baris yang tersangkut).
 */
export function SwipeRow({ children, onDelete }: { children: React.ReactNode; onDelete?: () => void }) {
  const C = useTheme();
  const x = useRef(new Animated.Value(0)).current;
  const width = useRef(300);
  const cb = useRef(onDelete);
  cb.current = onDelete;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !!cb.current && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const max = width.current * 0.45;
        x.setValue(Math.max(-max, Math.min(max, g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        const far = Math.abs(g.dx) >= width.current * 0.3;
        Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 0, speed: 18 }).start();
        if (far) setTimeout(() => cb.current?.(), 160);
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
    }),
  ).current;
  if (!onDelete) return <>{children}</>;
  const iconOpacity = (dir: 1 | -1) => x.interpolate({ inputRange: dir === 1 ? [0, 60] : [-60, 0], outputRange: dir === 1 ? [0, 1] : [1, 0], extrapolate: 'clamp' });
  return (
    <View style={{ marginVertical: 7 }} onLayout={(e) => { width.current = e.nativeEvent.layout.width; }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 22, backgroundColor: C.redBtn, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 }}>
        <Animated.View style={{ opacity: iconOpacity(1) }}><Icon name="trash" size={26} color="#fff" /></Animated.View>
        <Animated.View style={{ opacity: iconOpacity(-1) }}><Icon name="trash" size={26} color="#fff" /></Animated.View>
      </View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>{children}</Animated.View>
    </View>
  );
}

export type RowAction = { icon: string; onPress: () => void; danger?: boolean };
type RowProps = {
  icon: string; title: string; lines?: string[]; value?: string; tag?: string; actions?: RowAction[]; onPress?: () => void; onDelete?: () => void;
  tone?: [string, string]; unread?: boolean;
};
/** Baris daftar standar: ikon, judul, keterangan, harga, label, dan tombol aksi. Penghapusan lewat geser. */
export function ListRow({ icon, title, lines = [], value, tag, actions = [], onPress, onDelete, tone, unread }: RowProps) {
  const C = useTheme();
  return (
    <SwipeRow onDelete={onDelete}>
      <Pressable
        onPress={() => { if (onPress) { tap(); onPress(); } }}
        style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14 }}
      >
        <View style={{ flexDirection: 'row' }}>
          <Tile icon={icon} size={56} bg={tone?.[0] ?? C.soft} fg={tone?.[1] ?? C.green} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text numberOfLines={2} style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '700' }}>{t(title)}</Text>
              {value ? <Text style={{ color: C.text, fontSize: 15, fontWeight: '800', marginLeft: 8 }}>{value}</Text> : null}
            </View>
            {tag ? <View style={{ marginTop: 5 }}><Badge text={tag} level="cat" small /></View> : null}
            {lines.map((l, i) => l ? <Text key={i} style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{l}</Text> : null)}
          </View>
        </View>
        {actions.length ? (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
            {actions.map((a, i) => (
              <Pressable key={i} hitSlop={6} onPress={() => { tap(); a.onPress(); }} style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={a.icon} size={24} color={a.danger ? C.danger : C.green} />
              </Pressable>
            ))}
          </View>
        ) : null}
        {unread ? <View style={{ position: 'absolute', top: 12, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: C.orange }} /> : null}
      </Pressable>
    </SwipeRow>
  );
}
