import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useT } from '../../src/context/AuthContext';
import { adminApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import { Alert, Card, Input, Loading, Muted, Screen, Strong, Txt } from '../../src/components/ui';
import { shortDateTime } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

export default function AuditLog() {
  const t = useT();
  const c = useTheme();
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useFetch(() => adminApi.auditLogs(), []);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((l) => !term || (l.actor_email || '').toLowerCase().includes(term) || l.action.toLowerCase().includes(term));
  }, [data, q]);

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <Muted style={{ marginBottom: 14 }}>{t('Pantau aktivitas penting yang dilakukan pada sistem (200 terbaru).')}</Muted>
      <Input placeholder={t('Cari email atau tindakan...')} autoCapitalize="none" value={q} onChangeText={setQ} />
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : null}
      {data && rows.length === 0 ? <Muted style={{ textAlign: 'center', padding: 20 }}>{t('Tidak ada data.')}</Muted> : null}
      {rows.map((l) => (
        <Card key={l.id} style={{ marginBottom: 10, padding: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ backgroundColor: c.head, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}><Txt size={12} weight="700" color="text">{l.action}</Txt></View>
            <Muted size={11.5}>{shortDateTime(l.created_at)}</Muted>
          </View>
          <Strong size={13} style={{ marginTop: 8 }}>{l.actor_email || '-'}</Strong>
          <Muted size={12}>{l.entity ? `${l.entity} #${l.entity_id ?? ''}` : '-'}{l.ip ? ` · ${l.ip}` : ''}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
