// Rumus yang sama dengan Backend/src/lib/hpp.js, dipakai untuk pratinjau langsung di form.

export const marginLevel = (margin) => {
  if (margin === null || margin === undefined) return 'unknown';
  if (margin < 0) return 'loss';
  if (margin < 30) return 'low';
  if (margin < 50) return 'fair';
  return 'good';
};

export function calcHpp({ portions, items, sellingPrice, targetMargin = 50 }) {
  const p = Number(portions) > 0 ? Number(portions) : 0;
  let bahan = 0;
  let biaya = 0;
  for (const it of items) {
    const amount = Number(it.amount) || 0;
    if (it.kind === 'bahan') bahan += amount; else biaya += amount;
  }
  const total = bahan + biaya;
  const perPortion = p ? Math.round(total / p) : 0;
  const price = Number(sellingPrice) || 0;
  const profit = price - perPortion;
  const margin = price > 0 ? Math.round((profit / price) * 1000) / 10 : null;
  const t = Math.min(95, Math.max(0, Number(targetMargin) || 0));
  const suggested = perPortion > 0 ? Math.ceil(perPortion / (1 - t / 100) / 500) * 500 : 0;
  return { totalBahan: bahan, totalBiaya: biaya, total, perPortion, profit, margin, level: marginLevel(margin), suggested };
}

let seq = 0;
export const newItem = (kind = 'bahan') => ({ _k: ++seq, kind, name: '', emoji: '', amount: '' });

export const toPayloadItems = (items) => items.map((x) => ({ kind: x.kind, name: String(x.name).trim(), emoji: x.emoji || '', amount: Number(x.amount) || 0 }));

export const fromApiItems = (items = []) => items.map((x) => ({ _k: ++seq, kind: x.kind, name: x.name, emoji: x.emoji || '', amount: String(x.amount) }));
