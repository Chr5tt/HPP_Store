import { useState } from 'react';
import { useT } from '../src/context/AuthContext';
import { errorMessage, productApi } from '../src/services/api';
import { Alert, Button, Card, Input, Screen, Title } from '../src/components/ui';
import { CostEditor, HppSummary } from '../src/components/hpp';
import { marginLevel, newItem, toPayloadItems } from '../src/utils/hpp';

const ZERO = { totalBahan: 0, totalBiaya: 0, total: 0, perPortion: 0, profit: 0, margin: null, suggested: 0 };

/** Hitung HPP lewat API backend tanpa menyimpan produk. */
export default function Kalkulator() {
  const t = useT();
  const [form, setForm] = useState({ portions: '10', selling_price: '', target_margin: '50' });
  const [items, setItems] = useState(() => [newItem('bahan'), newItem('biaya')]);
  const [result, setResult] = useState(ZERO);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm({ ...form, [k]: v });

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await productApi.calculate({
        portions: Number(form.portions), selling_price: Number(form.selling_price) || 0, target_margin: Number(form.target_margin) || 50,
        items: toPayloadItems(items),
      });
      setResult({ totalBahan: r.total_bahan, totalBiaya: r.total_biaya, total: r.hpp_total, perPortion: r.hpp_per_portion, profit: r.profit_per_portion, margin: r.margin_percent, level: marginLevel(r.margin_percent), suggested: r.suggested_price });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Alert>{error}</Alert>
      <Card>
        <Title style={{ marginBottom: 14 }}>{t('Input perhitungan')}</Title>
        <Input label={t('Jumlah porsi')} keyboardType="number-pad" value={form.portions} onChangeText={set('portions')} />
        <Input label={t('Harga jual (Rp)')} placeholder={t('Opsional')} keyboardType="number-pad" value={form.selling_price} onChangeText={set('selling_price')} />
        <Input label={t('Target margin (%)')} keyboardType="number-pad" value={form.target_margin} onChangeText={set('target_margin')} />
        <Title style={{ marginVertical: 8, fontSize: 14 }}>{t('Bahan baku dan biaya produksi')}</Title>
        <CostEditor items={items} onChange={setItems} />
      </Card>
      <HppSummary result={result} title={t('Hasil perhitungan')} />
      <Button block title={busy ? t('Menghitung...') : t('Hitung HPP')} busy={busy} onPress={submit} />
    </Screen>
  );
}
