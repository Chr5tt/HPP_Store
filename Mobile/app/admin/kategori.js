import { useState } from 'react';
import { View } from 'react-native';
import { useT } from '../../src/context/AuthContext';
import { adminApi, categoryApi, errorMessage } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import { Alert, Button, Card, Input, ListItem, Loading, Muted, Pill, Screen, Title } from '../../src/components/ui';

export default function Kategori() {
  const t = useT();
  const { data, error, loading, reload } = useFetch(() => categoryApi.list(), []);
  const [name, setName] = useState('');
  const [order, setOrder] = useState('');
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await adminApi.createCategory({ name: name.trim(), sort_order: Number(order) || (data?.length || 0) + 1 });
      setMsg({ type: 'success', text: t('Kategori ditambahkan.') });
      setName('');
      setOrder('');
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally { setBusy(false); }
  };

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <Muted style={{ marginBottom: 14 }}>{t('Atur kategori produk yang digunakan seluruh pengguna.')}</Muted>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <Alert>{error}</Alert>

      <Card>
        <Title style={{ marginBottom: 14 }}>{t('Tambah kategori')}</Title>
        <Input label={t('Nama kategori')} placeholder={t('Contoh: Frozen Food')} value={name} onChangeText={setName} />
        <Input label={t('Urutan')} placeholder={String((data?.length || 0) + 1)} keyboardType="number-pad" value={order} onChangeText={setOrder} />
        <Button block title={t('Simpan Kategori')} busy={busy} disabled={name.trim().length < 2} onPress={submit} />
      </Card>

      <Card style={{ paddingVertical: 4 }}>
        <Title style={{ marginVertical: 12 }}>{t('Daftar kategori')}</Title>
        {loading && !data ? <Loading /> : null}
        {data && data.length === 0 ? <Muted style={{ paddingBottom: 12 }}>{t('Belum ada kategori.')}</Muted> : null}
        {data?.map((c, i) => (
          <ListItem key={c.id} title={c.name} subtitle={`${t('Urutan')} ${c.sort_order}`} right={<Pill tone={c.is_active ? 'good' : 'muted'} text={c.is_active ? t('Aktif') : t('Nonaktif')} />} last={i === data.length - 1} />
        ))}
      </Card>
    </Screen>
  );
}
