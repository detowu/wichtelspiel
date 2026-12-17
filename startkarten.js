"use strict";

// Derselbe Kartenkatalog gilt für die Ausrüstungswahl und den Einzelkampf per Datei.
(typeof globalThis === "object" ? globalThis : self).wichtelStartkarten = Object.freeze({
  karton: { name: "Karton", icon: "📦", attack: 1, defense: 5,
    description: "Hinter dem Versandkarton hast du gute Deckung. Zum Zuschlagen taugt er wenig." },
  monster: { name: "Monster", icon: "🥫", attack: 6, defense: -2, nextDefensePenalty: 2,
    effectLabel: "Nach Angriff: −2 Abwehr",
    description: "Nach der Dose legst du los. Zählt im Angriff die Angriffsseite, kostet dich das in deiner nächsten Abwehrphase 2 Abwehr, auch bei einem MISS." },
  klebeband: { name: "Klebeband", icon: "🩹", attack: 1, defense: 4, keepFace: true,
    effectLabel: "Mitnahme hält die Seite fest",
    description: "Nimmst du die Karte mit, bleibt ihre zuletzt aktive Seite oben. So bleiben auch die schwachen +1 kleben, wenn du sie aus dem Angriff mitnimmst." },
  aktentasche: { name: "Aktentasche", icon: "💼", attack: -2, defense: 4, firstSlotDefense: 2,
    effectLabel: "Links: +2 Abwehr",
    description: "Hältst du die Tasche im linken Slot mit der Abwehrseite nach vorn, gibt sie dir +2 Abwehr extra. Beim Angriff ist sie dir im Weg." },
});
