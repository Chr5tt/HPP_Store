'use strict';

module.exports = {
  Query: {
    // Tanpa login mengembalikan null, bukan error.
    me: (_, __, ctx) => ctx.user || null,
  },
};
