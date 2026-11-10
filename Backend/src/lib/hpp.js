'use strict';
/**
 * Mesin perhitungan HPP. Semua nilai uang berupa bilangan bulat rupiah.
 *
 *   total HPP        = total bahan baku + total biaya tambahan
 *   HPP per porsi    = total HPP / jumlah porsi (dibulatkan ke rupiah terdekat)
 *   untung per porsi = harga jual - HPP per porsi
 *   margin           = untung per porsi / harga jual x 100   (satu angka desimal)
 */

const MARGIN_LEVELS = { GOOD: 'good', FAIR: 'fair', LOW: 'low', LOSS: 'loss', UNKNOWN: 'unknown' };

function marginLevel(margin) {
  if (margin === null || margin === undefined) return MARGIN_LEVELS.UNKNOWN;
  if (margin < 0) return MARGIN_LEVELS.LOSS;
  if (margin < 30) return MARGIN_LEVELS.LOW;
  if (margin < 50) return MARGIN_LEVELS.FAIR;
  return MARGIN_LEVELS.GOOD;
}

function roundTo(value, step) {
  return Math.ceil(value / step) * step;
}

function calculate({ portions, items, selling_price = 0, target_margin = 50 }) {
  let totalBahan = 0;
  let totalBiaya = 0;
  for (const it of items) {
    if (it.kind === 'bahan') totalBahan += it.amount;
    else totalBiaya += it.amount;
  }
  const total = totalBahan + totalBiaya;
  const perPortion = Math.round(total / portions);
  const profit = selling_price - perPortion;
  const margin = selling_price > 0 ? Math.round((profit / selling_price) * 1000) / 10 : null;
  const t = Math.min(95, Math.max(0, target_margin));
  const suggested = perPortion > 0 ? roundTo(perPortion / (1 - t / 100), 500) : 0;

  return {
    portions,
    total_bahan: totalBahan,
    total_biaya: totalBiaya,
    hpp_total: total,
    hpp_per_portion: perPortion,
    selling_price,
    profit_per_portion: profit,
    margin_percent: margin,
    margin_level: marginLevel(margin),
    target_margin: t,
    suggested_price: suggested,
  };
}

module.exports = { calculate, marginLevel, MARGIN_LEVELS };
