/** Rumus HPP yang sama dengan website dan backend. */
export type Cost = { kind: 'bahan' | 'biaya'; name: string; emoji: string; amount: number };
export type HppResult = { totalBahan: number; totalBiaya: number; total: number; perPortion: number; profit: number; suggested: number; margin: number | null };
export type Level = 'good' | 'fair' | 'low' | 'loss' | 'unknown';

export function level(m: number | null | undefined): Level {
  if (m === null || m === undefined) return 'unknown';
  if (m < 0) return 'loss';
  if (m < 30) return 'low';
  if (m < 50) return 'fair';
  return 'good';
}
export function calc(portions: number, items: Cost[], price: number, target: number): HppResult {
  let totalBahan = 0, totalBiaya = 0;
  for (const c of items) if (c.kind === 'bahan') totalBahan += c.amount; else totalBiaya += c.amount;
  const total = totalBahan + totalBiaya;
  const perPortion = portions > 0 ? Math.round(total / portions) : 0;
  const profit = price - perPortion;
  const margin = price > 0 ? Math.round((profit * 1000) / price) / 10 : null;
  const t = Math.min(95, Math.max(0, target));
  const suggested = perPortion > 0 ? Math.ceil(perPortion / (1 - t / 100) / 500) * 500 : 0;
  return { totalBahan, totalBiaya, total, perPortion, profit, suggested, margin };
}
