"use strict";

// Derselbe Kartenkatalog gilt für die Ausrüstungswahl und den Einzelkampf per Datei.
const aboCardCatalog = Object.freeze({
  karton: { name: "Karton", icon: "📦", attack: 1, defense: 5,
    description: "Hinter dem Versandkarton hast du gute Deckung. Zum Zuschlagen taugt er wenig." },
  monster: { name: "Monster", icon: "🥫", attack: 6, defense: -2, nextDefensePenalty: 2,
    effectLabel: "Nach Angriff: −2 Abwehr",
    description: "Nach der Dose legst du los. Zählt im Angriff die Angriffsseite, kostet dich das in deiner nächsten Abwehrphase 2 Abwehr, auch bei einem MISS.",
    reactions: {
      wuerger: { aboHeal: 3, description: "Würger holt aus seinem Lieblingsdrink beim Angriff bis zu 3 LP zurück. In seiner nächsten Abwehrphase verliert er trotzdem 2 Abwehr." },
      samira: { aboHeal: 2, description: "Samira holt beim Angriff bis zu 2 LP zurück. In ihrer nächsten Abwehrphase verliert sie 2 Abwehr." },
      philip: { attack: 3, description: "Philips Angriff fällt mit Monster schwächer aus. In seiner nächsten Abwehrphase verliert er 2 Abwehr." },
      victoria: { attack: 0, defense: 0, nextDefensePenalty: 0, effectLabel: "", description: "VictoriA lässt die Dose stehen. In ihrem Slot zählt sie auf beiden Seiten 0." },
    } },
  goennrgy: { name: "Gönnrgy", icon: "🥫", attack: 3, defense: 1, aboHeal: 2,
    description: "Auf der Angriffsseite stellt Gönnrgy im eigenen Angriff bis zu 2 LP wieder her.",
    reactions: {
      rappl: { aboHeal: 4, description: "Rappl mag Gönnrgy besonders gern. Auf der Angriffsseite stellt es im eigenen Angriff bis zu 4 LP wieder her." },
      wuerger: { attack: 0, aboHeal: 0, description: "Gönnrgy lenkt Würger ab. Die Angriffsseite zählt 0, die Abwehrseite gibt weiterhin +1." },
      samira: { aboHeal: 4, description: "Samira holt mit Gönnrgy im eigenen Angriff bis zu 4 LP zurück." },
      philip: { aboHeal: 0, nextDefensePenalty: 2, effectLabel: "Nach Angriff: −2 Abwehr", description: "Philip mag Gönnrgy nicht. Nach der Angriffsseite im Angriff verliert er in seiner nächsten Abwehrphase 2 Abwehr." },
      victoria: { attack: 0, defense: 0, aboHeal: 0, description: "VictoriA lässt die Dose stehen. In ihrem Slot zählt sie auf beiden Seiten 0." },
    } },
  filterkaffee: { name: "Filterkaffee", icon: "☕", attack: 2, defense: 2, nextAttackMissReduction: 8,
    description: "In deinem Angriff senkt die aktive Angriffsseite die MISS-Chance der ersten gewöhnlichen Angriffskarte rechts davon um 8 Prozentpunkte.",
    reactions: {
      samira: { nextAttackMissReduction: 12, description: "Für Samira ist der Kaffee ein Wachmacher. Die erste gewöhnliche Angriffskarte rechts davon hat in diesem Angriff 12 Prozentpunkte weniger MISS." },
    } },
  klebeband: { name: "Klebeband", icon: "🩹", attack: 1, defense: 4, keepFace: true,
    effectLabel: "Mitnahme hält die Seite fest",
    description: "Nimmst du die Karte mit, bleibt ihre zuletzt aktive Seite oben. So bleiben auch die schwachen +1 kleben, wenn du sie aus dem Angriff mitnimmst." },
  aktentasche: { name: "Aktentasche", icon: "💼", attack: -2, defense: 4, firstSlotDefense: 2,
    effectLabel: "Links: +2 Abwehr",
    description: "Hältst du die Tasche im linken Slot mit der Abwehrseite nach vorn, gibt sie dir +2 Abwehr extra. Beim Angriff ist sie dir im Weg." },
});

globalThis.wichtelStartkarten = aboCardCatalog;
globalThis.wichtelAboKarteFuer = (card, figureId) => {
  const reaction = card.reactions?.[figureId];
  return reaction ? { ...card, ...reaction } : card;
};
