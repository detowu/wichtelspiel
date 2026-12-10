export const GROUPS = { it: "IT", project: "Projektleitung", art: "Artists" };

function special(name, cost, effects) {
  const descriptions = [
    effects.damage && `${effects.damage} Grundschaden`,
    effects.guard && `${effects.guard} Schutz in dieser Runde`,
    effects.heal && `${effects.heal} LP Heilung`,
    effects.miss && `+${effects.miss} Prozentpunkte gegnerische MISS-Chance`,
    effects.recoil && `${effects.recoil} LP Rückstoß bei Treffer`,
    effects.critical && `+${effects.critical} Prozentpunkte CRITICAL`,
    effects.lock && "sperrt den ausgerüsteten Gegenstand in dieser Runde",
  ];
  return { name, cost, ...effects, description: descriptions.filter(Boolean).join(" · ") };
}

function figure(name, group, portrait, hp, attack, guard, fail, parry, miss, critical, note, specials, coffee = true) {
  return { name, group, portrait, hp, attack, guard, fail, parry, miss, critical, note, specials, coffee };
}

function placeholder(name, group, portrait, style, note, labels, coffee = true) {
  const stats = {
    power: [43, 7, 5, 12, 19, 13, 14],
    guard: [45, 5, 7, 7, 27, 8, 8],
    quick: [40, 6, 5, 9, 29, 5, 16],
    support: [42, 5, 6, 8, 25, 7, 11],
  };
  const attacks = [
    [2, { damage: style === "power" ? 11 : 9 }],
    [3, { damage: 6, guard: style === "guard" ? 8 : 5 }],
    [4, { damage: 8, heal: style === "support" ? 9 : 5 }],
  ];
  return figure(name, group, portrait, ...stats[style], note,
    labels.map((label, index) => special(label, ...attacks[index])), coffee);
}

export const FIGURES = {
  katha: figure("Katha", "project", null, 43, 5, 6, 8, 26, 7, 10, "Katha hört selbst leises Spulenfiepen und reagiert schnell auf Ablenkung.", [
    special("Kindergebrüll", 2, { damage: 7, miss: 35 }),
    special("Küchenruf", 3, { heal: 10, guard: 4 }),
    special("Zwei auf einmal", 4, { damage: 13, guard: 5 }),
  ]),
  samira: figure("Samira", "project", "samira-proegler", 41, 6, 5, 10, 23, 9, 12, "Die Propellerkappe gibt Samira einen schnellen Auftakt. Lange Bürotage kosten sie Kraft.", [
    special("Propellerkappe", 2, { damage: 11 }),
    special("Powernap", 3, { heal: 9, guard: 7 }),
    special("Abheben", 4, { damage: 14, miss: 25 }),
  ]),
  angi: figure("Angi", "art", "angela-schiemann", 39, 6, 5, 6, 34, 4, 17, "Ihre Gaming-Reflexe machen Angis Abwehr schnell und präzise.", [
    special("Blitzreaktion", 2, { damage: 7, guard: 6 }),
    special("Tastatur-Kombo", 3, { damage: 12, critical: 20 }),
    special("Perfektes Timing", 4, { damage: 11, miss: 50 }),
  ], false),
  rappl: figure("Rappl", "art", "rappl", 46, 7, 5, 13, 19, 11, 14, "Rappl setzt auf viel Kraft und trägt selbst im Winter kurze Hosen.", [
    special("Holzhammer-Methode", 2, { damage: 12 }),
    special("Kekspause", 3, { heal: 10, guard: 4 }),
    special("Einmal richtig", 4, { damage: 16, recoil: 2 }),
  ]),
  david: figure("David", "it", "david-blunk", 45, 8, 5, 11, 20, 13, 15, "Davids Krafttraining macht seine Angriffe stark. Beim Armdrücken kann er sich überfordern.", [
    special("Armdrück-Notfall", 2, { damage: 13, recoil: 3 }),
    special("Stabile Haltung", 3, { damage: 8, guard: 8 }),
    special("Letzte Wiederholung", 4, { damage: 16, critical: 12 }),
  ], false),
  philip: figure("Philip", "project", "philip-greiner-petter", 43, 5, 6, 8, 29, 5, 15, "Philip arbeitet im Liegen und reagiert beim Spielen blitzschnell.", [
    special("Gaming-Kombo", 2, { damage: 9, critical: 15 }),
    special("Im Liegen arbeiten", 3, { heal: 10, guard: 8 }),
    special("Letzte Runde", 4, { damage: 13, guard: 5 }),
  ], false),
  wuerger: placeholder("Würger", "project", "dennis-toni-wuerger", "power", "Würger kennt für jede Pause den passenden Snack.", ["Kuchen ist fertig", "Siggi, komm!", "Monsterpause"]),
  olli: placeholder("Olli", "project", "oliver-queck", "support", "Olli behält Termine und Übergaben im Blick.", ["Kurzes Update", "Umplanung", "Deadline gerettet"]),
  stephie: placeholder("Stephie", "art", "stefanie-haupt", "support", "Stephie nimmt sich Zeit für einen soliden Entwurf.", ["Erster Entwurf", "Saubere Kanten", "Letzte Korrektur"]),
  viktorib: placeholder("ViktoriB", "art", "viktoria-krieger", "quick", "ViktoriB arbeitet als Unity Artist und bringt ihre eigenen Saucen mit.", ["Unity-Vorschau", "Materialwechsel", "Extra Ketchup"], false),
  tirsa: placeholder("Tirsa", "art", "tirsa-reeh", "quick", "Tirsa reagiert schnell auf Änderungen.", ["Schnellskizze", "Perspektivwechsel", "Finaler Export"]),
  kim: placeholder("Kim", "art", "kim-michelle-treib", "guard", "Kim arbeitet ruhig und sorgfältig.", ["Farbprobe", "Zweite Ebene", "Sauberes Finish"], false),
  victoria: placeholder("VictoriA", "project", "victoria-herrmann", "guard", "VictoriAs Laufhobby erklärt ihre Ausdauer.", ["Zwischenspurt", "Gleichmäßiger Schritt", "Endspurt"], false),
  hermann: placeholder("Hermann", "art", "hermann-fuchs", "guard", "Hermann bleibt auch in unruhigen Situationen gelassen.", ["Solide Basis", "Sicherer Aufbau", "Feinschliff"]),
  stephan: placeholder("Stephan", "it", "stephan-kazek", "guard", "Stephan kennt die IT-Infrastruktur seit Jahren.", ["Verbindungstest", "Firewall", "Wiederherstellung"]),
  gabriel: placeholder("Gabriel", "it", "gabriel-schneider", "support", "Gabriel arbeitet ruhig und kann sich auf Luke verlassen.", ["Kurzer Eingriff", "Luke passt auf", "Sicherer Neustart"]),
  daniel: placeholder("Daniel", "it", "daniel-hilpert", "quick", "Daniel kennt Unity gut und gerät bei Gaussian Splats ins Erzählen.", ["Unity-Shortcut", "Gaussian Splats", "Lichttechnik"], false),
  julian: placeholder("Julian", "it", "julian-herbold", "support", "Julian löst Fehler Schritt für Schritt.", ["Fehlersuche", "Abgesicherter Modus", "Update fertig"]),
  christoph: placeholder("Christoph", "it", "christoph-marchetti", "power", "Christoph kümmert sich um Hardware und Inbetriebnahmen.", ["Hardware-Test", "Solides Gehäuse", "Inbetriebnahme"]),
  melissa: placeholder("Melissa", "project", "melissa-marie-dannewitz", "support", "Melissa behält Lieferungen und Übergaben im Blick.", ["Lieferschein", "Doppelt geprüft", "Paket angekommen"], false),
  sabrina: placeholder("Sabrina", "project", "sabrina-arslantepe", "power", "Sabrina greift schnell ein, wenn im Büro etwas schiefläuft.", ["Kurzer Anruf", "Zuständigkeit geklärt", "Rage Mode"]),
  leon: placeholder("Leon", "art", "leon-beckmann", "quick", "Leon probiert neue Varianten schnell aus.", ["Erster Versuch", "Variantenvergleich", "Trefferquote"]),
  dennisG: placeholder("Dennis Gordt", "it", null, "guard", "Dennis prüft Dinge lieber einmal am Test-Laptop.", ["Testlauf", "Test-Laptop", "Stabiler Build"]),
  michaelM: placeholder("Michael Mack", "project", "michael-mack", "support", "Eine kurze Freigabe kann viel in Bewegung setzen.", ["Kurze Freigabe", "Neue Priorität", "Projekt freigegeben"]),
  elke: placeholder("Elke", "project", null, "guard", "Elke schafft Ordnung, auch wenn gerade viel los ist.", ["Platz da", "Freie Bahn", "Alles sauber"], false),
  christian: placeholder("Christian", "art", "christian-roder", "support", "Christian erscheint als Andenken und modelliert etwas für dich.", ["Skizze", "Low-Poly-Modell", "Kleines Andenken"]),
  robin: figure("Robin", "project", null, 47, 7, 6, 8, 25, 9, 12, "Robin setzt seine Kampfsporterfahrung ein.", [
    special("Knockout-Konter", 2, { damage: 7, guard: 4 }),
    special("Lindt-Erpressungsnachricht", 3, { damage: 12 }),
    special("Letzter Konter", 4, { damage: 12, guard: 6 }),
  ]),
  micha: figure("Micha Heyse", "it", "michael-heyse", 48, 7, 6, 8, 25, 8, 12, "Micha kennt jede Admin-Sperre im Büro.", [
    special("Admin-Sperre", 2, { damage: 7, lock: true }),
    special("Systemprüfung", 3, { damage: 10, guard: 5 }),
    special("Harter Neustart", 4, { damage: 14 }),
  ]),
  hardwareFaul: figure("Thomas Faul", "it", "thomas-faul", 49, 7, 7, 7, 22, 10, 10, "Faul prüft Hardware doppelt und hat immer einen alten Spruch parat.", [
    special("Boomer-Humor", 2, { damage: 7, miss: 20 }),
    special("Hardwareprüfung", 3, { damage: 10, guard: 5 }),
    special("Versandbereit", 4, { damage: 14, guard: 3 }),
  ]),
  finale: figure("Thomas Wagner", "project", "thomas-wagner", 51, 8, 6, 8, 24, 9, 12, "Thomas dreht den Heizlüfter auf, wenn es im Raum zu kalt wird.", [
    special("Heizlüfter auf Anschlag", 2, { damage: 10 }),
    special("Zweite Hitzewelle", 3, { damage: 12, miss: 15 }),
    special("Feierabendansage", 4, { damage: 14, guard: 4 }),
  ]),
};

export const PLAYABLE = Object.keys(FIGURES).filter(id =>
  !["christian", "robin", "micha", "hardwareFaul", "finale"].includes(id));

export const ITEMS = {
  karton: { name: "Karton", description: "Baut einen Karton Deckung auf. Maximal drei.", effect: { carton: 1 } },
  energy: { name: "Energydose", description: "+2 Fokus. In der nächsten Runde −10 Prozentpunkte Parade.", effect: { focus: 2, later: { parry: -10 } } },
  kekse: { name: "Kekse", description: "+7 LP. In dieser Runde kein Fokus durch Abwehr.", effect: { heal: 7, noGuardFocus: true } },
  linzer: { name: "Linzer Torte", description: "+10 LP. In dieser Runde +8 Prozentpunkte eigener MISS.", effect: { heal: 10, miss: 8 } },
  wasser: { name: "Wasser", description: "+2 Schutz in dieser Runde. Standardangriff −1 Schaden.", effect: { guard: 2, attack: -1 } },
  snack: { name: "Pausensnack", description: "Nach zwei Runden +12 LP. Jetzt +8 Prozentpunkte eigener MISS.", effect: { miss: 8, delayedHeal: 12 } },
  tfg: { name: "TFG", kind: "active", description: "Gegnerischer MISS +25, eigener MISS +8 Prozentpunkte.", effect: { enemyMiss: 25, miss: 8 } },
  tuer: { name: "Türöffner", kind: "active", description: "+3 Schutz, +10 Prozentpunkte eigener MISS in dieser Runde.", effect: { guard: 3, miss: 10 } },
  handy: { name: "Handy", kind: "active", description: "+1 Fokus. In der nächsten Runde −1 Abwehrstärke.", effect: { focus: 1, later: { block: -1 } } },
  hantel: { name: "Hantel", kind: "passive", description: "Standardangriff +1, Abwehrstärke −1.", passive: { attack: 1, block: -1 } },
  stift: { name: "Kugelschreiber", kind: "passive", description: "Eigener MISS −4, Parade −4 Prozentpunkte.", passive: { miss: -4, parry: -4 } },
  handschuh: { name: "Robins Trainingshandschuh", kind: "passive", description: "+1 Abwehrstärke, −4 Prozentpunkte CRITICAL.", passive: { block: 1, critical: -4 } },
  handschuhSelten: { name: "Robins Wettkampfhandschuh", kind: "passive", rare: true, description: "+2 Abwehrstärke, −8 Prozentpunkte CRITICAL.", passive: { block: 2, critical: -8 } },
  admin: { name: "Admin-Schlüssel", kind: "active", description: "+2 Fokus, in der nächsten Runde −1 Abwehrstärke.", effect: { focus: 2, later: { block: -1 } } },
  tester: { name: "Fauls Testgerät", kind: "active", description: "Gegnerischer MISS +32, eigener MISS +12 Prozentpunkte.", effect: { enemyMiss: 32, miss: 12 } },
  thermostat: { name: "Wagners Thermostat", kind: "active", description: "+2 Schutz für diese Runde, danach −1 Abwehrstärke.", effect: { guard: 2, later: { block: -1 } } },
};

export const START_ITEMS = ["energy", "kekse", "karton", "snack", "tfg", "tuer", "hantel", "stift"];
export const CONSUMABLES = Object.keys(ITEMS).filter(id => !ITEMS[id].kind);
export const BOSSES = {
  robin: { equipment: "tuer", loot: "handschuh", rare: "handschuhSelten", schedule: { 2: 0, 3: 1 } },
  micha: { equipment: "admin", loot: "admin", schedule: { 2: 0, 4: 1 } },
  hardwareFaul: { equipment: "tester", loot: "tester", schedule: { 2: 0, 4: 1 } },
  finale: { equipment: "thermostat", loot: "thermostat", schedule: { 2: 0, 4: 1, 6: 2 } },
};

export const MEALS = [
  { name: "Bowl", description: "+9 LP.", heal: 9 },
  { name: "Burrito", description: "+15 LP, beim nächsten Auftakt +10 Prozentpunkte MISS.", heal: 15, opening: { miss: 10 } },
  { name: "Etwas aus Trudie", description: "+2 Fokus beim nächsten Kampf.", openingFocus: 2 },
  { name: "Pizza von L’ostaria", description: "+5 LP und beim nächsten Auftakt −8 Prozentpunkte MISS.", heal: 5, opening: { miss: -8 } },
];
