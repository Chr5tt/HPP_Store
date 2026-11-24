import { Modal, Pressable, View } from 'react-native';
import { useT } from '../context/AuthContext';
import { useTheme } from '../theme';
import { Button, Muted, Title, Txt } from './ui';

/** Password sementara hanya tampil sekali. Teks bisa ditahan lama untuk disalin. */
export default function TempPasswordModal({ email, password, onClose }) {
  const t = useT();
  const c = useTheme();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.5)', justifyContent: 'center', padding: 20 }} onPress={() => {}}>
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 18 }}>
          <Title style={{ marginBottom: 8 }}>{t('Password sementara')}</Title>
          <Muted>{t('Berikan password ini kepada {email}. Pengguna wajib menggantinya saat login pertama.', { email })}</Muted>
          <View style={{ backgroundColor: c.panel, borderRadius: 10, padding: 14, marginVertical: 12 }}>
            <Txt size={20} weight="800" color="text" selectable style={{ letterSpacing: 1 }}>{password}</Txt>
          </View>
          <Muted size={12} style={{ marginBottom: 14 }}>{t('Catat sekarang. Password ini tidak akan ditampilkan lagi.')}</Muted>
          <Button block title={t('Selesai')} onPress={onClose} />
        </View>
      </Pressable>
    </Modal>
  );
}
