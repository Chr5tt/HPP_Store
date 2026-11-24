import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/theme';
import { Loading } from '../src/components/ui';

function Navigator() {
  const { user, loading, t } = useAuth();
  const c = useTheme();

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}><Loading /></View>;

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.role === 'user';

  return (
    <>
      {/* Header hijau tua = teks status bar putih; layar Masuk/Daftar tanpa header mengikuti tema. */}
      <StatusBar style={user || c.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.header },
          headerTintColor: c.onHeader,
          headerTitleStyle: { fontWeight: '700', color: c.onHeader },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        {/* Belum login: hanya Masuk / Daftar. Setelah login, grup ini otomatis tertutup. */}
        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={Boolean(user)}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="notifikasi" options={{ title: t('Notifikasi') }} />
          <Stack.Screen name="pengaturan" options={{ title: t('Pengaturan') }} />
          <Stack.Screen name="produk/[id]" options={{ title: t('Detail Produk') }} />
          <Stack.Screen name="produk/form" options={{ title: t('Produk') }} />

          <Stack.Protected guard={isOwner}>
            <Stack.Screen name="kalkulator" options={{ title: t('Kalkulator HPP') }} />
          </Stack.Protected>

          <Stack.Protected guard={isAdmin}>
            <Stack.Screen name="admin/pengguna/[id]" options={{ title: t('Profil Pengguna') }} />
            <Stack.Screen name="admin/kategori" options={{ title: t('Kategori Produk') }} />
            <Stack.Screen name="admin/broadcast" options={{ title: t('Notifikasi Massal') }} />
            <Stack.Screen name="admin/aplikasi" options={{ title: t('Pengaturan Aplikasi') }} />
            <Stack.Screen name="admin/audit" options={{ title: t('Audit Log Aktivitas') }} />
          </Stack.Protected>
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Navigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
