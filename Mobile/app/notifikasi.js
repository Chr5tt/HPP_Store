import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useAuth, useT } from '../src/context/AuthContext';
import { errorMessage, notificationApi } from '../src/services/api';
import useFetch from '../src/hooks/useFetch';
import { Alert, Button, Card, Loading, Muted, Screen, Strong, Title, Txt } from '../src/components/ui';
import { dateTime, dayLabel } from '../src/utils/format';
import { useTheme } from '../src/theme';
import EmojiIcon from '../src/components/EmojiIcon';

export default function Notifikasi() {
  const t = useT();
  const c = useTheme();
  const { setUnread, refresh } = useAuth();
  const [actionError, setActionError] = useState('');
  const [opened, setOpened] = useState(null);
  const { data, error, loading, reload } = useFetch(() => notificationApi.list({ limit: 100 }), []);

  // Badge lonceng di semua tab ikut sinkron dengan jumlah belum dibaca dari server.
  useEffect(() => { if (data) setUnread(data.meta.unread_count); }, [data, setUnread]);

  const act = async (fn) => {
    setActionError('');
    try { await fn(); reload(); } catch (e) { setActionError(errorMessage(e)); }
  };

  const open = (n) => {
    setOpened(n);
    if (!n.is_read) act(() => notificationApi.read(n.id));
  };

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <View style={{ marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Muted style={{ flex: 1 }}>{t('Informasi aktivitas dan pembaruan akun Anda.')}</Muted>
        <Button small disabled={!data || data.meta.unread_count === 0} title={t('Tandai semua dibaca')} onPress={() => act(() => notificationApi.readAll())} />
      </View>
      <Alert>{error || actionError}</Alert>
      {loading && !data ? <Loading /> : null}
      {data && data.data.length === 0 ? <Muted style={{ textAlign: 'center', padding: 50 }}>{t('Belum ada notifikasi.')}</Muted> : null}
      {data?.data.map((n) => (
        <Card key={n.id} onPress={() => open(n)} style={{ marginBottom: 10, borderColor: n.is_read ? c.border : c.barDark, backgroundColor: n.is_read ? c.surface : c.panel }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.head, alignItems: 'center', justifyContent: 'center' }}><EmojiIcon value={n.icon} fallback="notifications" size={20} /></View>
            <View style={{ flex: 1 }}>
              <Strong>{n.title}</Strong>
              <Muted numberOfLines={2} style={{ marginTop: 2 }}>{n.body}</Muted>
              <Muted size={11.5} style={{ marginTop: 6 }}>{dayLabel(n.created_at)}</Muted>
            </View>
            {!n.is_read ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, marginTop: 4 }} /> : null}
          </View>
        </Card>
      ))}

      <Modal visible={Boolean(opened)} transparent animationType="fade" onRequestClose={() => setOpened(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.5)', justifyContent: 'center', padding: 20 }} onPress={() => setOpened(null)}>
          <Pressable style={{ backgroundColor: c.surface, borderRadius: 16, padding: 18, maxHeight: '80%' }} onPress={() => {}}>
            {opened ? (
              <>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <View style={{ width: 46, height: 46, borderRadius: 13, backgroundColor: c.head, alignItems: 'center', justifyContent: 'center' }}><EmojiIcon value={opened.icon} fallback="notifications" size={22} /></View>
                  <View style={{ flex: 1 }}><Title>{opened.title}</Title><Muted size={12}>{dateTime(opened.created_at)}</Muted></View>
                </View>
                <ScrollView style={{ marginVertical: 14 }}><Txt style={{ lineHeight: 22 }} selectable>{opened.body}</Txt></ScrollView>
                <Button block title={t('Tutup')} onPress={() => setOpened(null)} />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
