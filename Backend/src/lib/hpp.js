'use strict';
const { check } = require('./validate');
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

// Skema masukan bersama untuk REST dan GraphQL.
const calcItemSchema = {
  kind: { type: 'enum', values: ['bahan', 'biaya'], required: true, label: 'Jenis' },
  amount: { type: 'money', required: true, label: 'Nominal' },
};
const productItemSchema = {
  ...calcItemSchema,
  name: { type: 'string', required: true, max: 191, label: 'Nama item' },
  emoji: { type: 'string', allowEmpty: true, max: 32, label: 'Emoji' },
};
const calcSchema = {
  portions: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah porsi' },
  items: { type: 'array', required: true, max: 200, of: calcItemSchema, label: 'Daftar biaya' },
  selling_price: { type: 'money', label: 'Harga jual' },
  target_margin: { type: 'number', label: 'Target margin' },
};

/** Validasi masukan kalkulasi HPP dan kembalikan hasil perhitungannya. */
function calculateChecked(input) {
  const v = check(input, calcSchema);
  return calculate({ portions: v.portions, items: v.items, selling_price: v.selling_price ?? 0, target_margin: v.target_margin ?? 50 });
}

module.exports = { calculate, calculateChecked, marginLevel, MARGIN_LEVELS, productItemSchema, calcSchema };
