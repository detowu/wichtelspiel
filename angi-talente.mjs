export const ANGI_TALENTS = [
  {
    id: "control", name: "Kontrolle", ability: "Gegenreaktion",
    story: "Angi ist so selten im Büro, dass ihr Platz fast als frei gilt. Kaum dreht jemand ihre Karte, ist sie schon wieder am Zug.",
    description: "Dreht nach dem Aufdecken der Trickkarten eine eigene, vom Gegner gedrehte Karte zurück.",
    levels: [
      { guard: 1, critical: -2 },
      { guard: 2, critical: -4 },
      { guard: 3, critical: -6, chance: 25 },
      { guard: 4, critical: -8, chance: 35 },
    ],
  },
  {
    id: "pressure", name: "Druck", ability: "Tastatur-Kombo",
    story: "Die Tastatur aus dem Homeoffice hat Angi dabei. Zwei Eingaben später sucht der Gegner immer noch die Strg-Taste.",
    description: "Zwei aufeinanderfolgende Trefferkarten ohne Multiplikator erhöhen einmal pro Angriff die Summe.",
    levels: [
      { attack: 1, guard: -1 },
      { attack: 2, guard: -1 },
      { attack: 2, guard: -2, bonus: 1 },
      { attack: 3, guard: -3, bonus: 2 },
    ],
  },
  {
    id: "timing", name: "Timing", ability: "Perfektes Timing",
    story: "Beim Modellieren fällt Angi jeder Ruckler auf. Im Kampf reicht ihr der eine Frame, in dem der Gegner aufs Renderfenster schaut.",
    description: "Eine positive Angriffskarte rechts darf einen Fehlschlag einmal neu würfeln.",
    levels: [
      { critical: 5, miss: 3 },
      { critical: 9, miss: 6 },
      { critical: 13, miss: 9, chance: 50 },
      { critical: 17, miss: 12, chance: 100 },
    ],
  },
];
