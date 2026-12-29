/* Coral Autoclave - Level Registry (5 Playable Levels) */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  const defs = (CA.LEVEL_DEFS || []).slice().sort((a, b) => a.id - b.id);

  CA.Levels = {
    all() {
      return defs;
    },

    count() {
      return defs.length;
    },

    get(index) {
      return defs[index] || defs[0];
    },

    getById(id) {
      return defs.find((lvl) => lvl.id === id) || null;
    },
  };
})(window);
