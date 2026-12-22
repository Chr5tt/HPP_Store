import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, Text, View, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, useTheme } from '../app';
import { api, errMsg } from '../api';
import { fail, info, toast, ask } from '../bus';
import { store } from '../store';
import { Button, Field, AppText, Small } from '../ui/base';
import { Icon } from '../ui/icons';
import { ContactBar } from './contact';
import { t } from '../i18n';
import { APP_VERSION } from '../config';

const logo = require('../../assets/logo.png');

function AuthFrame({ big, title, sub, children }: { big?: boolean; title?: string; sub?: string; children: React.ReactNode }) {
  const C = useTheme();
  const { anim } = useApp();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(anim ? 0 : 1)).current;
  const rise = useRef(new Animated.Value(anim ? 0 : 1)).current;
  useEffect(() => {
    if (!anim) return;
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 480, delay: 150, useNativeDriver: true }),
    ]).start();
  }, []);
  const size = big ? 150 : 76;
  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <LinearGradient colors={[C.header, '#1E8F5F']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ paddingTop: insets.top + 24, paddingBottom: 40, paddingHorizontal: 24, alignItems: 'center', borderBottomLeftRadius: 44, borderBottomRightRadius: 44, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', top: -70, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.09)' }} />
            <View style={{ position: 'absolute', bottom: -30, left: -30, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.09)' }} />
            {!big ? (
              <Pressable onPress={() => nav.goBack()} hitSlop={12} style={{ position: 'absolute', top: insets.top + 14, left: 18 }}>
                <Icon name="arrow_left" size={26} color="#fff" />
              </Pressable>
            ) : null}
            <Animated.View style={{ width: size, height: size, borderRadius: 34, backgroundColor: '#fff', padding: big ? 12 : 6, elevation: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, transform: [{ scale: pop }] }}>
              <Image source={logo} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </Animated.View>
            <Animated.View style={{ alignItems: 'center', opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
              <Text style={{ color: '#fff', fontSize: big ? 34 : 24, fontWeight: '800', marginTop: 16, textAlign: 'center' }}>{big ? 'WarungKu' : t(title || '')}</Text>
              <Text style={{ color: '#fff', opacity: 0.85, fontSize: 14, marginTop: 4, textAlign: 'center' }}>{big ? t('Kelola warung Anda lebih mudah dan efisien') : t(sub || '')}</Text>
            </Animated.View>
          </LinearGradient>
          <Animated.View style={{ padding: 24, paddingBottom: 36, opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
            {children}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function WelcomeScreen({ navigation }: any) {
  const C = useTheme();
  const [contact, setContact] = useState<any>(null);
  const [, tick] = useState(0);
  useEffect(() => { api.get('api/public/config').then((d) => setContact(d?.contact)).catch(() => {}); }, [tick]);
  const server = async () => {
    const v = await ask({ title: 'Server', label: 'Alamat server', initial: store.url(), keyboard: 'url', confirmText: 'Simpan' });
    if (v === null) return;
    const full = v.endsWith('/') ? v : v + '/';
    if (!/^https?:\/\/[^\s/]+/i.test(full)) return fail('Alamat tidak valid.');
    await store.set('url', full);
    toast('Alamat server disimpan.');
    tick((n) => n + 1);
  };
  return (
    <AuthFrame big>
      <AppText size={20} bold center>Selamat datang</AppText>
      <Small center style={{ marginTop: 4, marginBottom: 10 }}>Masuk atau buat akun untuk mulai mengelola HPP, stok, dan penjualan warungmu.</Small>
      <Button title="Login" icon="arrowright" onPress={() => navigation.navigate('Login')} />
      <Button title="Registrasi" kind="soft" onPress={() => navigation.navigate('Register')} />
      <Pressable onPress={server} style={{ paddingTop: 18, paddingBottom: 10 }}><Text style={{ color: C.green, fontWeight: '700', textAlign: 'center' }}>{t('Atur alamat server')}</Text></Pressable>
      {contact && Object.values(contact).some(Boolean) ? (
        <View style={{ marginTop: 6 }}>
          <Small center style={{ marginBottom: 8 }}>Butuh bantuan?</Small>
          <ContactBar contact={contact} />
        </View>
      ) : null}
      <Small center style={{ marginTop: 18 }}>{`${t('Versi')} ${APP_VERSION}`}</Small>
    </AuthFrame>
  );
}

export function LoginScreen({ navigation }: any) {
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !pass) return fail('Email dan password harus diisi.');
    setBusy(true);
    try {
      const r = await api.post('api/auth/login', { email: email.trim(), password: pass });
      await signIn(r.token, r.user?.role || 'user');
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <AuthFrame title="Masuk ke warungmu" sub="Lanjutkan mengelola warungmu">
      <Field label="Email" value={email} onChangeText={setEmail} icon="mail" keyboardType="email-address" />
      <Field label="Password" value={pass} onChangeText={setPass} icon="lock" secure />
      <Button title="Login" onPress={submit} loading={busy} style={{ marginTop: 12 }} />
      <Button title="Lupa password?" kind="soft" onPress={() => navigation.navigate('Forgot')} />
    </AuthFrame>
  );
}

export function RegisterScreen() {
  const { signIn } = useApp();
  const [f, setF] = useState({ name: '', store: '', phone: '', email: '', pass: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const submit = async () => {
    if (f.pass !== f.confirm) return fail('Konfirmasi password tidak cocok.');
    setBusy(true);
    try {
      const body: any = { name: f.name.trim(), store_name: f.store.trim(), email: f.email.trim(), password: f.pass };
      if (f.phone.trim()) body.phone = f.phone.trim();
      const r = await api.post('api/auth/register', body);
      await signIn(r.token, r.user?.role || 'user');
    } catch (e) { fail(errMsg(e)); setBusy(false); }
  };
  return (
    <AuthFrame title="Buat akun warung" sub="Daftar gratis dan mulai catat HPP">
      <Field label="Nama lengkap" value={f.name} onChangeText={set('name')} icon="user" />
      <Field label="Nama warung" value={f.store} onChangeText={set('store')} icon="store" />
      <Field label="Telepon" value={f.phone} onChangeText={set('phone')} icon="phone" keyboardType="phone-pad" />
      <Field label="Email" value={f.email} onChangeText={set('email')} icon="mail" keyboardType="email-address" />
      <Field label="Password (min. 8, huruf dan angka)" value={f.pass} onChangeText={set('pass')} icon="lock" secure />
      <Field label="Ulangi password" value={f.confirm} onChangeText={set('confirm')} icon="lock" secure />
      <Button title="Daftar" onPress={submit} loading={busy} style={{ marginTop: 12 }} />
    </AuthFrame>
  );
}

export function ForgotScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const r = await api.post('api/auth/forgot-password', { email: email.trim() });
      await info('Cek email', r?.message || 'Jika email terdaftar, link reset sudah dikirim.');
    } catch (e) { fail(errMsg(e)); }
    setBusy(false);
  };
  return (
    <AuthFrame title="Lupa password" sub="Kami bantu atur ulang passwordmu">
      <Small style={{ marginBottom: 8 }}>Kami kirim link reset ke email Anda. Link berlaku 30 menit.</Small>
      <Field label="Email" value={email} onChangeText={setEmail} icon="mail" keyboardType="email-address" />
      <Button title="Kirim link reset" onPress={send} loading={busy} style={{ marginTop: 10 }} />
      <Button title="Saya sudah punya link reset" kind="soft" onPress={() => navigation.navigate('Reset')} />
    </AuthFrame>
  );
}

export function ResetScreen({ navigation }: any) {
  const [link, setLink] = useState('');
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    // menerima link lengkap (…?token=abc) atau token saja
    const m = link.match(/token=([^&\s]+)/);
    const token = m ? decodeURIComponent(m[1]) : link.trim();
    if (pass !== confirm) return fail('Konfirmasi password tidak cocok.');
    setBusy(true);
    try {
      await api.post('api/auth/reset-password', { token, password: pass, confirm_password: confirm });
      toast('Password diganti. Silakan login.');
      navigation.navigate('Login');
    } catch (e) { fail(errMsg(e)); }
    setBusy(false);
  };
  return (
    <AuthFrame title="Password baru" sub="Buat password baru yang kuat">
      <Field label="Link atau token reset" value={link} onChangeText={setLink} icon="key" autoCapitalize="none" />
      <Field label="Password baru" value={pass} onChangeText={setPass} icon="lock" secure />
      <Field label="Ulangi password baru" value={confirm} onChangeText={setConfirm} icon="lock" secure />
      <Small style={{ marginBottom: 6 }}>Minimal 8 karakter, berisi huruf dan angka.</Small>
      <Button title="Simpan password" onPress={submit} loading={busy} />
    </AuthFrame>
  );
}
