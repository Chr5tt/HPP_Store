'use strict';
const { E } = require('./errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

/**
 * Validasi objek terhadap skema sederhana.
 * rule: { type, required, min, max, values, of, allowEmpty, pattern, label }
 * partial=true melewati pengecekan "required" (untuk PUT/PATCH).
 */
function validate(input, schema, { partial = false, prefix = '' } = {}) {
  const errors = {};
  const out = {};
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};

  for (const [field, rule] of Object.entries(schema)) {
    const key = prefix + field;
    const label = rule.label || field;
    let val = src[field];

    if (val === undefined || val === null) {
      if (rule.required && !partial) errors[key] = `${label} wajib diisi.`;
      continue;
    }

    switch (rule.type) {
      case 'string':
      case 'email':
      case 'phone':
      case 'time': {
        if (typeof val !== 'string') { errors[key] = `${label} harus berupa teks.`; break; }
        val = val.trim();
        if (val === '') {
          if (rule.allowEmpty) { out[field] = ''; break; }
          errors[key] = `${label} wajib diisi.`;
          break;
        }
        if (rule.type === 'email') {
          val = val.toLowerCase();
          if (val.length > 254 || !EMAIL_RE.test(val)) { errors[key] = 'Format email tidak valid.'; break; }
        } else if (rule.type === 'phone') {
          if (!PHONE_RE.test(val)) { errors[key] = 'Nomor telepon tidak valid.'; break; }
        } else if (rule.type === 'time') {
          if (!TIME_RE.test(val)) { errors[key] = `${label} harus berformat HH:MM.`; break; }
          if (val.length === 5) val += ':00';
        }
        const min = rule.min ?? 1;
        const max = rule.max ?? (rule.type === 'time' ? 8 : 255);
        if (val.length < min) { errors[key] = `${label} minimal ${min} karakter.`; break; }
        if (val.length > max) { errors[key] = `${label} maksimal ${max} karakter.`; break; }
        if (rule.pattern && !rule.pattern.test(val)) { errors[key] = `${label} tidak valid.`; break; }
        out[field] = val;
        break;
      }
      case 'number':
      case 'money': {
        let n = val;
        if (typeof n === 'string' && n.trim() !== '') n = Number(n.trim());
        if (typeof n !== 'number' || !Number.isFinite(n)) { errors[key] = `${label} harus berupa angka.`; break; }
        if (rule.type === 'money') n = Math.round(n);
        const min = rule.type === 'money' ? Math.max(0, rule.min ?? 0) : rule.min;
        const max = rule.max ?? (rule.type === 'money' ? 1e13 : undefined);
        if (min !== undefined && n < min) { errors[key] = `${label} minimal ${min}.`; break; }
        if (max !== undefined && n > max) { errors[key] = `${label} maksimal ${max}.`; break; }
        out[field] = n;
        break;
      }
      case 'int': {
        let n = val;
        if (typeof n === 'string' && /^-?\d+$/.test(n.trim())) n = Number(n.trim());
        if (typeof n !== 'number' || !Number.isInteger(n)) { errors[key] = `${label} harus berupa bilangan bulat.`; break; }
        if (rule.min !== undefined && n < rule.min) { errors[key] = `${label} minimal ${rule.min}.`; break; }
        if (rule.max !== undefined && n > rule.max) { errors[key] = `${label} maksimal ${rule.max}.`; break; }
        out[field] = n;
        break;
      }
      case 'bool': {
        if (val === true || val === 1 || val === 'true') out[field] = true;
        else if (val === false || val === 0 || val === 'false') out[field] = false;
        else errors[key] = `${label} harus berupa true atau false.`;
        break;
      }
      case 'enum': {
        if (!rule.values.includes(val)) errors[key] = `${label} harus salah satu dari: ${rule.values.join(', ')}.`;
        else out[field] = val;
        break;
      }
      case 'datetime': {
        const t = typeof val === 'string' ? Date.parse(val) : NaN;
        if (Number.isNaN(t)) errors[key] = `${label} harus berupa tanggal yang valid.`;
        else out[field] = new Date(t).toISOString();
        break;
      }
      case 'array': {
        if (!Array.isArray(val)) { errors[key] = `${label} harus berupa daftar.`; break; }
        if (rule.min !== undefined && val.length < rule.min) { errors[key] = `${label} minimal ${rule.min} item.`; break; }
        if (rule.max !== undefined && val.length > rule.max) { errors[key] = `${label} maksimal ${rule.max} item.`; break; }
        const items = [];
        val.forEach((item, i) => {
          const r = validate(item, rule.of, { prefix: `${key}[${i}].` });
          Object.assign(errors, r.errors);
          items.push(r.value);
        });
        out[field] = items;
        break;
      }
      default:
        throw new Error(`Tipe validasi tidak dikenal: ${rule.type}`);
    }
  }
  return { value: out, errors };
}

/** Validasi dan lempar 422 bila gagal. */
function check(input, schema, opts) {
  const { value, errors } = validate(input, schema, opts);
  if (Object.keys(errors).length) throw E.validation(errors);
  return value;
}

/** Aturan password: minimal 8 karakter, mengandung huruf dan angka. */
function checkPasswordPolicy(password, field = 'new_password') {
  const problems = [];
  if (typeof password !== 'string' || password.length < 8) problems.push('minimal 8 karakter');
  else {
    if (password.length > 128) problems.push('maksimal 128 karakter');
    if (!/[A-Za-z]/.test(password)) problems.push('harus mengandung huruf');
    if (!/\d/.test(password)) problems.push('harus mengandung angka');
  }
  if (problems.length) throw E.validation({ [field]: `Password ${problems.join(', ')}.` });
}

function pageParams(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

function likePattern(q) {
  return `%${String(q).replace(/[\\%_]/g, (c) => '\\' + c)}%`;
}

module.exports = { validate, check, checkPasswordPolicy, pageParams, likePattern };
