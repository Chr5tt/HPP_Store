'use strict';

/** Tanggal ke string ISO. Tanpa ini GraphQL mengirim Date sebagai angka milidetik. */
const iso = (v) => (v ? new Date(v).toISOString() : null);

module.exports = { iso };
