import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';

// Ikon terisi saat tab aktif, garis saat tidak aktif; warna mengikuti tabBarActive/InactiveTintColor.
const icon = (name) => ({ focused, color, size }) => <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />;

function Bell() {
  const router = useRouter();
  const { unread } = useAuth();
  const c = useTheme();
  return (
    <Pressable onPress={() => router.push('/notifikasi')} hitSlop={10} style={{ marginRight: 16 }}>
      <Ionicons name="notifications-outline" size={24} color={c.onHeader} />
      {unread > 0 ? (
        <View style={{ position: 'absolute', top: -4, right: -8, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{unread > 99 ? '99+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function TabsLayout() {
  const { user, t } = useAuth();
  const c = useTheme();
  const admin = user?.role === 'admin';
  // href: null menyembunyikan tab yang bukan untuk role ini.
  const only = (show) => (show ? {} : { href: null });

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.header },
        headerTitleStyle: { fontWeight: '800', color: c.onHeader },
        headerTintColor: c.onHeader,
        headerShadowVisible: false,
        headerRight: () => <Bell />,
        tabBarActiveTintColor: c.link,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Dashboard'), tabBarIcon: icon('grid') }} />
      <Tabs.Screen name="produk" options={{ title: admin ? t('Semua Produk') : t('Produk'), tabBarIcon: icon('cube') }} />
      <Tabs.Screen name="penjualan" options={{ title: t('Penjualan'), tabBarIcon: icon('receipt'), ...only(!admin) }} />
      <Tabs.Screen name="laporan" options={{ title: t('Laporan'), tabBarIcon: icon('bar-chart'), ...only(!admin) }} />
      <Tabs.Screen name="pengguna" options={{ title: t('Pengguna'), tabBarIcon: icon('people'), ...only(admin) }} />
      <Tabs.Screen name="akun" options={{ title: t('Akun'), tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
