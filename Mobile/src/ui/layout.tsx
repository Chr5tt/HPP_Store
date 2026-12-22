import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, tap } from '../app';
import { Icon } from './icons';
import { t } from '../i18n';

export function HeaderAction({ icon, badge, onPress }: { icon: string; badge?: number; onPress: () => void }) {
  const C = useTheme();
  return (
    <Pressable onPress={() => { tap(); onPress(); }} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
      <Icon name={icon} size={23} color="#fff" />
      {badge ? (
        <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Header({ title, subtitle, back, right, left }: { title: string; subtitle?: string; back?: boolean; right?: React.ReactNode; left?: React.ReactNode }) {
  const C = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.header, paddingTop: insets.top + 10, paddingBottom: 22, paddingHorizontal: 18, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {back ? (
          <Pressable onPress={() => nav.goBack()} hitSlop={10} style={{ marginRight: 14 }}>
            <Icon name="arrow_left" size={26} color="#fff" />
          </Pressable>
        ) : left ? <View style={{ marginRight: 12 }}>{left}</View> : null}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{t(title)}</Text>
          {subtitle ? <Text numberOfLines={2} style={{ color: C.onHeader, opacity: 0.85, fontSize: 13, marginTop: 2 }}>{t(subtitle)}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row' }}>{right}</View>
      </View>
    </View>
  );
}

type Props = {
  title: string; subtitle?: string; back?: boolean; right?: React.ReactNode; left?: React.ReactNode;
  scroll?: boolean; children?: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; fab?: { icon?: string; onPress: () => void };
  bottomPad?: number;
};
/** Kerangka halaman: header hijau melengkung + isi (bisa digulir atau tidak). */
export function Screen({ title, subtitle, back = true, right, left, scroll = true, children, refreshing, onRefresh, fab, bottomPad = 28 }: Props) {
  const C = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <Header title={title} subtitle={subtitle} back={back} right={right} left={left} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + (back ? insets.bottom : 0) }}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.green} colors={[C.green]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : <View style={{ flex: 1 }}>{children}</View>}
      </KeyboardAvoidingView>
      {fab ? (
        <Pressable onPress={() => { tap(); fab.onPress(); }} style={({ pressed }) => ({ position: 'absolute', right: 20, bottom: 24 + (back ? insets.bottom : 0), width: 60, height: 60, borderRadius: 20, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, opacity: pressed ? 0.85 : 1 })}>
          <Icon name={fab.icon || 'plus'} size={28} color={C.onGreen} />
        </Pressable>
      ) : null}
    </View>
  );
}
