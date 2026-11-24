import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useT } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';
import { PRODUCT_ICONS, emojiToIcon } from '../../src/utils/emojiIcon';
import { categoryApi, errorMessage, productApi } from '../../src/services/api';
import useFetch from '../../src/hooks/useFetch';
import { Alert, Button, Card, Input, Loading, Muted, Screen, Select, Title } from '../../src/components/ui';
import { CostEditor, HppSummary } from '../../src/components/hpp';
import { calcHpp, fromApiItems, newItem, toPayloadItems } from '../../src/utils/hpp';

const EMPTY = { name: '', emoji: '🍽️', category_id: '', portions: '1', selling_price: '', target_margin: '50' };

/** Tambah (tanpa param) atau ubah produk (?id=...). Ringkasan HPP dihitung langsung saat mengetik. */
export default function ProdukForm() {
  const t = useT();
  const colors = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const editing = Boolean(id);
  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const [form, setForm] = useState(EMPTY);
  const [items, setItems] = useState(() => [newItem('bahan'), newItem('biaya')]);
  const [loaded, setLoaded] = useState(!editing);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    productApi.get(id).then((p) => {
      setForm({ name: p.name, emoji: p.emoji || '', category_id: p.category_id ? String(p.category_id) : '', portions: String(p.portions), selling_price: String(p.selling_price), target_margin: '50' });
      setItems(fromApiItems(p.items));
      setLoaded(true);
    }).catch((e) => { setError(errorMessage(e)); setLoaded(true); });
  }, [id, editing]);

  const set = (k) => (v) => setForm({ ...form, [k]: v });
  const result = useMemo(() => calcHpp({ portions: form.portions, items, sellingPrice: form.selling_price, targetMargin: form.target_margin }), [form, items]);

  const submit = async () => {
    setBusy(true);
    setError('');
    const body = {
      name: form.name.trim(), emoji: form.emoji, category_id: form.category_id ? Number(form.category_id) : null,
      portions: Number(form.portions), selling_price: Number(form.selling_price) || 0, target_margin: Number(form.target_margin) || 50,
      items: toPayloadItems(items),
    };
    try {
      const saved = editing ? await productApi.update(id, body) : await productApi.create(body);
      if (editing) router.back(); else router.replace(`/produk/${saved.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (!loaded) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editing ? t('Ubah Produk') : t('Tambah Produk') }} />
      <Screen>
        <Alert>{error}</Alert>
        <Card>
          <Title style={{ marginBottom: 14 }}>{t('Informasi produk')}</Title>
          <Input label={t('Nama produk')} placeholder={t('Mie Ayam Spesial')} value={form.name} onChangeText={set('name')} />
          <Muted size={12} style={{ marginBottom: 6 }}>{t('Ikon')}</Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {PRODUCT_ICONS.map(([emoji, icon]) => {
              const active = emojiToIcon(form.emoji, '') === icon;
              return (
                <Pressable key={icon} onPress={() => set('emoji')(emoji)} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: active ? colors.link : colors.border2, backgroundColor: active ? colors.panel : colors.surface }}>
                  <Ionicons name={icon} size={22} color={active ? colors.link : colors.muted} />
                </Pressable>
              );
            })}
          </View>
          <Select label={t('Kategori')} value={form.category_id} onChange={(v) => set('category_id')(String(v))} options={[['', t('Tanpa kategori')], ...(categories || []).map((c) => [String(c.id), c.name])]} />
          <Input label={t('Jumlah porsi')} keyboardType="number-pad" value={form.portions} onChangeText={set('portions')} />
          <Input label={t('Harga jual per porsi (Rp)')} placeholder="15000" keyboardType="number-pad" value={form.selling_price} onChangeText={set('selling_price')} />
          <Input label={t('Target margin (%)')} keyboardType="number-pad" value={form.target_margin} onChangeText={set('target_margin')} />
        </Card>

        <Card>
          <Title style={{ marginBottom: 14 }}>{t('Bahan dan biaya produksi')}</Title>
          <CostEditor items={items} onChange={setItems} />
        </Card>

        <HppSummary result={result} title={t('Ringkasan HPP')} onUseSuggested={(v) => setForm({ ...form, selling_price: String(v) })} />
        <Button block title={busy ? t('Menyimpan...') : t('Simpan Produk')} busy={busy} disabled={!form.name.trim()} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
