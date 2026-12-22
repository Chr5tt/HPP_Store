import React, { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useTheme } from '../app';
import { api, errMsg } from '../api';
import { useData } from '../hooks';
import { date } from '../format';
import { confirm, fail, info, toast } from '../bus';
import { Screen } from '../ui/layout';
import { ListRow } from '../ui/swipe';
import { Button, Chips, Empty, Loading } from '../ui/base';

export function NotificationsScreen() {
  const C = useTheme();
  const [tab, setTab] = useState(0); // 0 belum dibaca, 1 semua
  const notes = useData(() => api.get('api/notifications?limit=100'));
  const all: any[] = notes.data || [];
  const unread = all.filter((n) => !n.is_read).length;
  const list = tab === 1 ? all : all.filter((n) => !n.is_read);

  const markRead = async (n: any) => { try { await api.post(`api/notifications/${n.id}/read`, {}); notes.reload(); } catch (e) { fail(errMsg(e)); } };
  const readAll = async () => {
    try { await api.post('api/notifications/read-all', {}); toast('Semua notifikasi ditandai dibaca.'); notes.reload(); } catch (e) { fail(errMsg(e)); }
  };
  const remove = async (n: any) => {
    if (!(await confirm({ title: 'Hapus notifikasi', message: `Hapus notifikasi "${n.title}"?`, confirmText: 'Hapus', danger: true }))) return;
    try { await api.del(`api/notifications/${n.id}`); toast('Notifikasi berhasil dihapus.'); notes.reload(); } catch (e) { fail(errMsg(e)); }
  };
  const open = async (n: any) => {
    if (!n.is_read) markRead(n);
    await info(n.title, n.body || n.message || n.title);
  };

  return (
    <Screen title="Notifikasi" subtitle="Informasi aktivitas dan pembaruan akun Anda." scroll={false}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Chips items={['Belum dibaca', 'Semua']} index={tab} onChange={setTab} />
        <Button title="Tandai semua dibaca" kind="soft" disabled={unread === 0} onPress={readAll} style={{ marginTop: 6 }} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={notes.refreshing} onRefresh={notes.refresh} tintColor={C.green} />}
        ListEmptyComponent={notes.loading ? <Loading /> : <Empty text={tab === 0 ? 'Tidak ada notifikasi baru.' : 'Belum ada notifikasi.'} />}
        renderItem={({ item: n }) => (
          <ListRow
            icon={n.kind === 'direct' ? 'user' : n.kind === 'promo' ? 'tag' : 'megaphone'}
            tone={n.is_read ? undefined : [C.orangeBg, C.orange]}
            title={n.title}
            lines={[n.body || n.message || '', date(n.created_at)]}
            unread={!n.is_read}
            actions={n.is_read ? [] : [{ icon: 'check', onPress: () => markRead(n) }]}
            onPress={() => open(n)}
            onDelete={() => remove(n)}
          />
        )}
      />
    </Screen>
  );
}
