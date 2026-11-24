import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth, useT } from '../../src/context/AuthContext';
import { errorMessage, productApi, saleApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import useFocusReload from '../../src/hooks/useFocusReload';
import { Alert, Button, Card, Input, Loading, MarginBadge, Muted, NameWithIcon, Row, Screen, SectionTitle, Strong, Title, Txt, confirm } from '../../src/components/ui';
import { dateOnly, rupiah } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

export default function ProdukDetail() {
  const t = useT();
  const c = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: p, error, loading, reload } = useFetch(() => productApi.get(id), [id]);
  useFocusReload(reload);
  const [qty, setQty] = useState('1');
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  const sell = async () => {
    setBusy(true);
    try {
      await saleApi.create(id, { quantity: Number(qty) });
      setMsg({ type: 'success', text: t('Penjualan {qty} porsi dicatat.', { qty }) });
      setQty('1');
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally { setBusy(false); }
  };

  const remove = () => confirm(t('Hapus'), t('Hapus produk "{name}"?', { name: p.name }), async () => {
    try { await productApi.remove(id); router.back(); } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); }
  }, { okText: t('Hapus'), cancelText: t('Batal'), destructive: true });

  if (loading && !p) return <Loading />;
  if (error) return <Screen><Alert>{error}</Alert></Screen>;
  if (!p) return null;

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <Card>
        <NameWithIcon emoji={p.emoji} size={20} weight="800">{p.name}</NameWithIcon>
        <Muted style={{ marginTop: 4 }}>{t('Kategori')}: {p.category?.name || t('Tanpa kategori')} • {p.portions} {t('porsi per produksi')}</Muted>
        <Muted size={12}>{t('Detail produk / Terakhir diperbarui {date}', { date: dateOnly(p.updated_at) })}</Muted>
        {isAdmin && p.User ? (
          <Txt style={{ marginTop: 8 }} color="muted">{t('Pemilik toko:')} <Txt weight="800" color="link" onPress={() => router.push(`/admin/pengguna/${p.User.id}`)}>{p.User.name}</Txt> ({p.User.email})</Txt>
        ) : null}
        <Txt weight="800" color="ok" size={16} style={{ marginTop: 12 }}>{t('Harga jual {price}', { price: rupiah(p.selling_price) })}</Txt>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Button title={t('Edit Produk')} onPress={() => router.push(`/produk/form?id=${id}`)} />
          <Button variant="danger" title={t('Hapus')} onPress={remove} />
        </View>
      </Card>

      <View style={{ backgroundColor: c.primary, borderRadius: 14, padding: 18, marginBottom: 14 }}>
        <Txt size={12} weight="800" color={c.onPrimary} style={{ opacity: 0.8 }}>{t('HPP per porsi').toUpperCase()}</Txt>
        <Txt size={28} weight="800" color={c.onPrimary}>{rupiah(p.hpp_per_portion)}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <Txt color={c.onPrimary} style={{ opacity: 0.85 }}>{t('Margin')}</Txt>
          <MarginBadge value={p.margin_percent} />
        </View>
        <Txt color={c.onPrimary} style={{ opacity: 0.85, marginTop: 6 }}>{t('Laba per porsi {price}', { price: rupiah(p.profit_per_portion) })}</Txt>
      </View>

      {!isAdmin ? (
        <Card>
          <Title style={{ marginBottom: 12 }}>{t('Catat penjualan')}</Title>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Input style={{ width: 90 }} keyboardType="number-pad" value={qty} onChangeText={(v) => setQty(v.replace(/\D/g, ''))} accessibilityLabel={t('Jumlah porsi terjual')} />
            <Button style={{ flex: 1 }} variant="soft" busy={busy} disabled={!Number(qty)} title={t('Catat penjualan')} onPress={sell} />
          </View>
          <Muted size={12}>{t('Harga jual dan HPP saat ini disimpan bersama transaksi.')}</Muted>
        </Card>
      ) : null}

      <SectionTitle>{t('Komponen biaya produksi')}</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {p.items.length === 0 ? <Muted style={{ paddingVertical: 12 }}>{t('Belum ada komponen.')}</Muted> : null}
        {p.items.map((x) => <Row key={x.id} label={`${x.kind === 'bahan' ? t('Bahan') : t('Biaya')} · ${x.name}`} value={rupiah(x.amount)} />)}
      </Card>

      <SectionTitle>{t('Riwayat perubahan HPP')}</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {p.history.map((h) => (
          <View key={h.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <View>
              <Strong size={13}>{dateOnly(h.created_at)}</Strong>
              <Muted size={12}>{t('HPP / Porsi')} {rupiah(h.hpp_per_portion)} · {t('Harga Jual')} {rupiah(h.selling_price)}</Muted>
            </View>
            <MarginBadge value={h.margin_percent} showLevel={false} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}
