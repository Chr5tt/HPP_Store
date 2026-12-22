import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useApp, useTheme } from '../app';
import { bus, DialogReq, PopupMsg, toast } from '../bus';
import { Icon } from './icons';
import { Button, Tile } from './base';
import { t } from '../i18n';

/** Pop up pemberitahuan beranimasi: muncul dari atas, ikon membesar dan berputar, lalu hilang sendiri. */
export function PopupHost() {
  const C = useTheme();
  const { anim } = useApp();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<PopupMsg | null>(null);
  const y = useRef(new Animated.Value(-140)).current;
  const op = useRef(new Animated.Value(0)).current;
  const disc = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const timer = useRef<any>(null);

  useEffect(() => { bus.onPopup(setP); return () => bus.onPopup(null); }, []);

  const hide = () => {
    clearTimeout(timer.current);
    Animated.parallel([
      Animated.timing(y, { toValue: -90, duration: 240, useNativeDriver: true }),
      Animated.timing(op, { toValue: 0, duration: 240, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) setP(null); });
  };
  useEffect(() => {
    if (!p) return;
    clearTimeout(timer.current);
    y.setValue(anim ? -140 : 0); op.setValue(anim ? 0 : 1); disc.setValue(anim ? 0 : 1); ring.setValue(0);
    if (anim) {
      Animated.parallel([
        Animated.spring(y, { toValue: 0, friction: 7, tension: 70, useNativeDriver: true }),
        Animated.timing(op, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.sequence([Animated.delay(160), Animated.spring(disc, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true })]),
        Animated.sequence([Animated.delay(280), Animated.timing(ring, { toValue: 1, duration: 750, easing: Easing.out(Easing.quad), useNativeDriver: true })]),
      ]).start();
    }
    timer.current = setTimeout(hide, Math.min(4500, 2000 + p.msg.length * 25));
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  if (!p) return null;
  const [bg, fg, icon, title] =
    p.type === 1 ? [C.dangerBg, C.danger, 'alert', 'Gagal'] : p.type === 2 ? [C.blueBg, C.blueFg, 'info', 'Info'] : [C.greenBg, C.green, 'check', 'Berhasil'];
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 999 }}>
      <Animated.View style={{ marginTop: insets.top + 8, marginHorizontal: 16, opacity: op, transform: [{ translateY: y }] }}>
        <Pressable onPress={hide} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, paddingVertical: 12, paddingLeft: 14, paddingRight: 18, elevation: 14, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
          <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: fg, opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] }} />
            <Animated.View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', transform: [{ scale: disc }, { rotate: disc.interpolate({ inputRange: [0, 1], outputRange: ['-70deg', '0deg'] }) }] }}>
              <Icon name={icon} size={25} color={fg} />
            </Animated.View>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>{t(title)}</Text>
            <Text numberOfLines={3} style={{ color: C.muted, fontSize: 13, marginTop: 1 }}>{t(p.msg)}</Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Dialog konfirmasi / isian / info / password sementara. */
export function DialogHost() {
  const C = useTheme();
  const [queue, setQueue] = useState<DialogReq[]>([]);
  const [text, setText] = useState('');
  useEffect(() => { bus.onDialog((d) => setQueue((q) => [...q, d])); return () => bus.onDialog(null); }, []);
  const cur = queue[0];
  useEffect(() => { if (cur?.kind === 'ask') setText(cur.initial ?? ''); }, [cur]);
  if (!cur) return null;
  const close = (fn?: () => void) => { setQueue((q) => q.slice(1)); fn?.(); };

  let body: React.ReactNode = null;
  let buttons: React.ReactNode = null;
  let icon = 'info', iconBg = C.soft, iconFg = C.green;
  if (cur.kind === 'confirm') {
    if (cur.danger) { icon = cur.icon || 'trash'; iconBg = C.dangerBg; iconFg = C.danger; } else icon = cur.icon || 'info';
    body = <Text style={{ color: C.muted, fontSize: 14, textAlign: 'center', marginTop: 6 }}>{cur.message}</Text>;
    buttons = (
      <View style={{ flexDirection: 'row', marginTop: 20 }}>
        <Button title="Tidak" kind="outline" onPress={() => close(() => cur.resolve(false))} style={{ flex: 1, marginRight: 8 }} />
        <Button title={cur.confirmText || 'Ya'} kind={cur.danger ? 'dangerSolid' : 'primary'} onPress={() => close(() => cur.resolve(true))} style={{ flex: 1, marginLeft: 8 }} />
      </View>
    );
  } else if (cur.kind === 'ask') {
    if (cur.danger) { icon = 'trash'; iconBg = C.dangerBg; iconFg = C.danger; } else icon = 'edit';
    body = (
      <TextInput
        autoFocus value={text} onChangeText={setText} placeholder={t(cur.label)} placeholderTextColor={C.muted}
        keyboardType={cur.keyboard} secureTextEntry={cur.secure}
        style={{ marginTop: 14, borderWidth: 1, borderColor: C.line, borderRadius: 24, paddingHorizontal: 18, height: 50, color: C.text, fontSize: 15 }}
      />
    );
    buttons = (
      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <Button title="Batal" kind="outline" onPress={() => close(() => cur.resolve(null))} style={{ flex: 1, marginRight: 8 }} />
        <Button title={cur.confirmText || 'OK'} kind={cur.danger ? 'dangerSolid' : 'primary'} onPress={() => { const v = text.trim(); close(() => cur.resolve(v)); }} style={{ flex: 1, marginLeft: 8 }} />
      </View>
    );
  } else if (cur.kind === 'info') {
    body = <Text style={{ color: C.muted, fontSize: 14, textAlign: 'center', marginTop: 6 }}>{cur.message}</Text>;
    buttons = <Button title="Tutup" onPress={() => close(cur.resolve)} style={{ marginTop: 16 }} />;
  } else {
    icon = 'key';
    body = (
      <>
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 6 }}>{t('Catat password ini dan berikan ke pengguna. Password tidak akan ditampilkan lagi.')}</Text>
        <Text selectable style={{ marginTop: 14, textAlign: 'center', fontSize: 22, fontWeight: '800', letterSpacing: 1, color: C.text, backgroundColor: C.panel, borderRadius: 16, paddingVertical: 14 }}>{cur.value}</Text>
      </>
    );
    buttons = (
      <View style={{ marginTop: 12 }}>
        <Button title="Salin" kind="soft" onPress={async () => { await Clipboard.setStringAsync(cur.value); toast('Password tersalin.'); }} />
        <Button title="Selesai" onPress={() => close(cur.resolve)} />
      </View>
    );
  }
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(() => { if (cur.kind === 'confirm') cur.resolve(false); else if (cur.kind === 'ask') cur.resolve(null); else cur.resolve(); })}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.overlay, justifyContent: 'center', padding: 26 }}>
        <View style={{ backgroundColor: C.surface, borderRadius: 30, padding: 22 }}>
          <View style={{ alignItems: 'center' }}>
            <Tile icon={icon} bg={iconBg} fg={iconFg} size={60} />
            <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', marginTop: 12, textAlign: 'center' }}>{t(cur.title)}</Text>
          </View>
          {body}
          {buttons}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
