'use strict';
// Satu string SDL dari semua modul. Urutan: scalar dan tipe akar dulu, lalu modul domain.
module.exports = [
  require('./scalars'),
  require('./root'),
  require('./user'),
  require('./category'),
  require('./product'),
  require('./sale'),
  require('./store'),
  require('./setting'),
  require('./hpp'),
].join('\n');
