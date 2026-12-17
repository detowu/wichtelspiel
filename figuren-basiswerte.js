"use strict";

// Diese Werte werden sowohl als klassisches Skript als auch aus Spielmodulen geladen.
(typeof globalThis === "object" ? globalThis : self).wichtelFigurenBasiswerte = Object.freeze({
  angi: Object.freeze({ group: "art", hp: 39, attack: 6, guard: 5, fail: 6, parry: 34, miss: 4, critical: 17 }),
  robin: Object.freeze({ group: "project", hp: 47, attack: 7, guard: 6, fail: 8, parry: 25, miss: 9, critical: 12 }),
});
