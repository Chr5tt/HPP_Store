import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useT } from '../../src/context/AuthContext';
import { Button, Card, ListItem, Muted, Pill, Screen, SectionTitle, Strong, Txt } from '../../src/components/ui';
import { useTheme } from '../../src/theme';

export default function Akun() {
  const t = useT();
  const c = useTheme();
  const router = useRouter();
  const { user, store, unread, logout } = useAuth();
  const admin = user.role === 'admin';

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Txt size={22} weight="800" color={c.onPrimary}>{user.name.charAt(0).toUpperCase()}</Txt>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Strong size={16}>{user.name}</Strong>
            <Muted>{user.email}</Muted>
            <Pill tone={admin ? 'dark' : 'muted'} text={admin ? 'Admin' : (store?.name || t('Pemilik warung'))} />
          </View>
        </View>
      </Card>

      <SectionTitle>{t('Menu Utama')}</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <ListItem icon="notifications-outline" title={t('Notifikasi')} right={unread > 0 ? <Pill tone="loss" text={String(unread)} /> : null} onPress={() => router.push('/notifikasi')} />
        {!admin ? <ListItem icon="calculator-outline" title={t('Kalkulator HPP')} subtitle={t('Simulasikan biaya produksi tanpa menyimpan produk.')} onPress={() => router.push('/kalkulator')} /> : null}
        <ListItem icon="settings-outline" title={t('Pengaturan')} subtitle={t('Atur preferensi akun dan pengalaman aplikasi.')} onPress={() => router.push('/pengaturan')} last />
      </Card>

      {admin ? (
        <>
          <SectionTitle>{t('Administrasi')}</SectionTitle>
          <Card style={{ paddingVertical: 4 }}>
            <ListItem icon="pricetag-outline" title={t('Kategori')} onPress={() => router.push('/admin/kategori')} />
            <ListItem icon="megaphone-outline" title="Broadcast" onPress={() => router.push('/admin/broadcast')} />
            <ListItem icon="construct-outline" title="App Settings" onPress={() => router.push('/admin/aplikasi')} />
            <ListItem icon="clipboard-outline" title="Audit Log" onPress={() => router.push('/admin/audit')} last />
          </Card>
        </>
      ) : null}

      <Button block variant="danger" title={t('Keluar')} onPress={logout} style={{ marginTop: 6 }} />
    </Screen>
  );
}
