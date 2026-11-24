import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '../../src/context/AuthContext';
import { errorMessage, productApi, saleApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, Button, Card, EmptyState, Input, ListItem, Loading, Muted, NameWithIcon, PageIntro, Screen, SectionTitle, Select, Strong, Title, Txt } from '../../src/components/ui';
import { dayLabel, rupiah, toLocalInput } from '../../src/utils/format';

export default function Penjualan() {
  const t = useT();
  const router = useRouter();
  const products = useFetch(() => productApi.list({ limit: 100, sort: 'name' }), []);
  const sales = useFetch(() => saleApi.list({ limit: 100 }), []);
  const [form, setForm] = useState({ product_id: '', quantity: '1', sold_at: toLocalInput() });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const reloadAll = () => { products.reload(); sales.reload(); };
  useFocusReload(reloadAll);

  const list = products.data?.data || [];

  const submit = async () => {
    const when = new Date(form.sold_at.replace(' ', 'T'));
    if (Number.isNaN(when.getTime())) { setMsg({ type: 'danger', text: t('Tanggal & waktu') + ' (YYYY-MM-DD HH:MM)' }); return; }
    setBusy(true);
    try {
      await saleApi.create(form.product_id, { quantity: Number(form.quantity), sold_at: when.toISOString() });
      setMsg({ type: 'success', text: t('Penjualan dicatat.') });
      setForm({ ...form, quantity: '1', sold_at: toLocalInput() });
      sales.reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen onRefresh={reloadAll} refreshing={sales.loading && Boolean(sales.data)}>
      <PageIntro title={t('Penjualan')} subtitle={t('Catat transaksi dan pantau riwayat penjualan.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <Card>
        {products.data && list.length === 0 ? (
          <EmptyState title={t('Belum ada produk')} description={t('Buat produk dulu supaya penjualan bisa dicatat dan laba dihitung otomatis.')} actionLabel={t('Buat Produk Pertama')} onAction={() => router.push('/produk/form')} />
        ) : (
          <>
            <Title style={{ marginBottom: 14 }}>{t('Catat penjualan baru')}</Title>
            <Select label={t('Pilih produk')} placeholder={t('Pilih produk')} value={form.product_id} onChange={(v) => setForm({ ...form, product_id: String(v) })} options={list.map((p) => [String(p.id), `${p.name} (${rupiah(p.selling_price)})`])} />
            <Input label={t('Jumlah')} keyboardType="number-pad" value={form.quantity} onChangeText={(v) => setForm({ ...form, quantity: v.replace(/\D/g, '') })} />
            <Input label={t('Tanggal & waktu')} hint="YYYY-MM-DD HH:MM" autoCapitalize="none" value={form.sold_at.replace('T', ' ')} onChangeText={(v) => setForm({ ...form, sold_at: v })} />
            <Button block title={t('Catat')} busy={busy} disabled={!form.product_id || !Number(form.quantity)} onPress={submit} />
          </>
        )}
      </Card>

      <SectionTitle>{t('Riwayat penjualan')}</SectionTitle>
      <Alert>{sales.error}</Alert>
      {sales.loading && !sales.data ? <Loading /> : null}
      {sales.data && sales.data.length === 0 ? <Muted style={{ textAlign: 'center', padding: 16 }}>{t('Belum ada penjualan.')}</Muted> : null}
      {sales.data?.map((s) => (
        <Card key={s.id} style={{ marginBottom: 10 }} onPress={s.product_id ? () => router.push(`/produk/${s.product_id}`) : undefined}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <NameWithIcon emoji={s.product?.emoji}>{s.product?.name}</NameWithIcon>
              <Muted size={12}>{dayLabel(s.sold_at)} · {s.quantity} × {rupiah(s.unit_price)}</Muted>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt weight="800" color="text">{rupiah(s.quantity * s.unit_price)}</Txt>
              <Muted size={11.5}>{t('Laba')} {rupiah(s.quantity * (s.unit_price - s.unit_hpp))}</Muted>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
