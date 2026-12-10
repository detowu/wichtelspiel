export const GROUPS = { it: "IT & Hardware", project: "Projektleitung & Orga", art: "Artists" };
export const STAT_BADGES = {
  hp: { code: "ARB", color: "#b1d992" },
  attack: { code: "DUR", color: "#efa397" },
  guard: { code: "NER", color: "#91c8fa" },
  reliability: { code: "ZUV", color: "#d3d5ca" },
  parry: { code: "AUF", color: "#d6b1ee" },
  accuracy: { code: "PER", color: "#87d8c6" },
  critical: { code: "VOL", color: "#f7bc77" },
};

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
  katha: figure("Katha", "project", null, 43, 5, 6, 8, 26, 7, 10, "Katha hört selbst leises Spulenfiepen. Wenn irgendwo ein Netzteil fiept, hat sie die Quelle oft schon im Blick. Im Kampf pariert sie recht häufig. Mit Kindergebrüll stört sie gegnerische Treffer, und der Küchenruf verbindet Heilung mit Schutz.", [
    special("Kindergebrüll", 2, { damage: 7, miss: 35 }),
    special("Küchenruf", 3, { heal: 10, guard: 4 }),
    special("Zwei auf einmal", 4, { damage: 13, guard: 5 }),
  ]),
  samira: figure("Samira", "project", "samira-proegler", 41, 6, 5, 10, 23, 9, 12, "Wenn sich die Propellerkappe dreht, gilt Samira offiziell als wach. Ihr Arbeitswille ist eher knapp, dafür kann sie mit der Propellerkappe früh ordentlich Schaden machen. Wer lieber auf den nächsten Gegenschlag vorbereitet ist, wählt Powernap für Heilung und Schutz.", [
    special("Propellerkappe", 2, { damage: 11 }),
    special("Powernap", 3, { heal: 9, guard: 7 }),
    special("Abheben", 4, { damage: 14, miss: 25 }),
  ]),
  angi: figure("Angi", "art", "angela-schiemann", 39, 6, 5, 6, 34, 4, 17, "Angi bringt ihre Gaming-Reflexe mit ins Büro. Sie verfehlt selten und pariert besonders oft, hat aber weniger Lebenspunkte als viele im Team. Blitzreaktion kombiniert Angriff und Schutz. Die Tastatur-Kombo setzt auf einen kritischen Treffer.", [
    special("Blitzreaktion", 2, { damage: 7, guard: 6 }),
    special("Tastatur-Kombo", 3, { damage: 12, critical: 20 }),
    special("Perfektes Timing", 4, { damage: 11, miss: 50 }),
  ], false),
  rappl: figure("Rappl", "art", "rappl", 46, 7, 5, 13, 19, 11, 14, "Rappl trägt selbst im Winter kurze Hosen. Im Kampf hat er Ausdauer und haut kräftig zu, seine Abwehr ist dafür weniger zuverlässig. Die Holzhammer-Methode setzt auf frühen Schaden. Mit der Kekspause kann er sich erholen und den nächsten Gegenschlag abfedern.", [
    special("Holzhammer-Methode", 2, { damage: 12 }),
    special("Kekspause", 3, { heal: 10, guard: 4 }),
    special("Einmal richtig", 4, { damage: 16, recoil: 2 }),
  ]),
  david: figure("David", "it", "david-blunk", 45, 8, 5, 11, 20, 13, 15, "Für David gehören Server, Lizenzen und Hanteln zum Büroalltag. Seine Standardangriffe sind stark, gehen aber häufiger daneben. Beim Armdrück-Notfall kostet ihn ein Treffer auch eigene Lebenspunkte. Stabile Haltung ist die sichere Wahl, wenn er zugleich angreifen und sich schützen will.", [
    special("Armdrück-Notfall", 2, { damage: 13, recoil: 3 }),
    special("Stabile Haltung", 3, { damage: 8, guard: 8 }),
    special("Letzte Wiederholung", 4, { damage: 16, critical: 12 }),
  ], false),
  philip: figure("Philip", "project", "philip-greiner-petter", 43, 5, 6, 8, 29, 5, 15, "Philip hat den Zeitplan auch im Liegen im Griff. Seine Standardangriffe sind eher leicht, treffen aber zuverlässig, und beim Abwehren pariert er häufig. Mit der Gaming-Kombo setzt er auf kritische Treffer. Im Liegen arbeiten gibt ihm Zeit zur Heilung und fängt Schaden ab.", [
    special("Gaming-Kombo", 2, { damage: 9, critical: 15 }),
    special("Im Liegen arbeiten", 3, { heal: 10, guard: 8 }),
    special("Letzte Runde", 4, { damage: 13, guard: 5 }),
  ], false),
  wuerger: placeholder("Würger", "project", "dennis-toni-wuerger", "power", "Würger kennt für jede Pause den passenden Snack. Im Spiel setzt er auf kräftige Standardschläge, nimmt dafür aber mehr Fehlschläge und eine wackligere Abwehr in Kauf. Mit der Monsterpause kann er angreifen und sich gleichzeitig ein paar Lebenspunkte zurückholen.", ["Kuchen ist fertig", "Siggi, komm!", "Monsterpause"]),
  olli: placeholder("Olli", "project", "oliver-queck", "support", "Olli behält Termine und Übergaben im Blick. Wenn ein Plan nicht mehr aufgeht, wird neu sortiert. Im Kampf liegt seine Stärke im Durchhalten. Deadline gerettet verbindet einen Angriff mit kräftiger Heilung, wenn unterwegs schon ein paar Treffer durchgekommen sind.", ["Kurzes Update", "Umplanung", "Deadline gerettet"]),
  stephie: placeholder("Stephie", "art", "stefanie-haupt", "support", "Stephie nimmt sich Zeit für einen soliden Entwurf. Auch im Spiel lässt sie sich wenig hetzen und vertraut auf eine ordentliche Abwehr. Die Letzte Korrektur ist für Runden gedacht, in denen sie Schaden machen und zugleich verlorene Lebenspunkte zurückholen will.", ["Erster Entwurf", "Saubere Kanten", "Letzte Korrektur"]),
  viktorib: placeholder("ViktoriB", "art", "viktoria-krieger", "quick", "ViktoriB ist als Unity Artist mit Vorschauen und Materialwechseln vertraut. Ihre schnellen Angriffe verfehlen selten, und auch kritische Treffer liegen ihr. Dafür hat sie weniger Lebenspunkte als die zäheren Figuren. Extra Ketchup verbindet einen Angriff mit etwas Heilung.", ["Unity-Vorschau", "Materialwechsel", "Extra Ketchup"], false),
  tirsa: placeholder("Tirsa", "art", "tirsa-reeh", "quick", "Tirsa kann fast alles animieren und reagiert schnell, wenn sich ein Entwurf ändert. Im Kampf trifft sie zuverlässig und pariert recht häufig. Perspektivwechsel verbindet einen Treffer mit Schutz, während der Finale Export neben dem Schaden auch ein paar Lebenspunkte zurückgibt.", ["Schnellskizze", "Perspektivwechsel", "Finaler Export"]),
  kim: placeholder("Kim", "art", "kim-michelle-treib", "guard", "Kim arbeitet ruhig und sorgfältig. Im Spiel zeigt sich das an einer starken, verlässlichen Abwehr und einem guten Vorrat an Lebenspunkten. Ihre Standardschläge fallen leichter aus. Zweite Ebene ist eine gute Wahl, wenn ein Gegenschlag angekündigt ist und sie trotzdem angreifen will.", ["Farbprobe", "Zweite Ebene", "Sauberes Finish"], false),
  victoria: placeholder("VictoriA", "project", "victoria-herrmann", "guard", "VictoriAs Laufhobby passt zu ihrer Ausdauer im Spiel. Sie hält einige Treffer aus und verlässt sich auf eine starke Abwehr. Gleichmäßiger Schritt verbindet einen Angriff mit viel Schutz. Für verlorene Lebenspunkte ist Endspurt die passende Alternative.", ["Zwischenspurt", "Gleichmäßiger Schritt", "Endspurt"], false),
  hermann: placeholder("Hermann", "art", "hermann-fuchs", "guard", "Hermann bleibt auch in unruhigen Situationen gelassen. Im Kampf zeigt sich das in viel Arbeitswillen und einer verlässlichen Abwehr. Wer lieber auf die angekündigte Aktion des Gegners reagiert, kann mit Sicherer Aufbau gleichzeitig angreifen und viel Schaden abfangen.", ["Solide Basis", "Sicherer Aufbau", "Feinschliff"]),
  stephan: placeholder("Stephan", "it", "stephan-kazek", "guard", "Stephan kennt die IT-Infrastruktur seit Jahren. Ein Fehler, den es schon vor dem Umzug gab, bringt ihn so schnell nicht aus der Ruhe. Im Spiel gleicht seine starke Abwehr leichtere Standardschläge aus. Firewall bietet Schutz, ohne auf den eigenen Angriff zu verzichten.", ["Verbindungstest", "Firewall", "Wiederherstellung"]),
  gabriel: placeholder("Gabriel", "it", "gabriel-schneider", "support", "Gabriel kümmert sich um den Rest, während Luke auf Siggi aufpasst. Seine Abwehr ist solide, und mit Sicherer Neustart kann er in derselben Runde angreifen und sich deutlich heilen. Das hilft besonders, wenn er über mehrere Kämpfe hinweg durchhalten soll.", ["Kurzer Eingriff", "Luke passt auf", "Sicherer Neustart"]),
  daniel: placeholder("Daniel", "it", "daniel-hilpert", "quick", "Daniel kennt Unity gut. Bei Gaussian Splats fängt seine Erklärung gern ganz vorne an. Im Spiel dagegen ist er schnell auf den Punkt: Er trifft zuverlässig und pariert häufig, muss mit seinem kleineren Vorrat an Lebenspunkten aber gut haushalten.", ["Unity-Shortcut", "Gaussian Splats", "Lichttechnik"], false),
  julian: placeholder("Julian", "it", "julian-herbold", "support", "Julian löst Fehler Schritt für Schritt, bis es auch auf deinem Rechner läuft. Im Kampf hält er sich mit solider Abwehr und Heilung im Spiel. Abgesicherter Modus kombiniert Schaden mit Schutz, und Update fertig gibt ihm beim Angriff verlorene Lebenspunkte zurück.", ["Fehlersuche", "Abgesicherter Modus", "Update fertig"]),
  christoph: placeholder("Christoph", "it", "christoph-marchetti", "power", "Christoph kümmert sich um Hardware und Inbetriebnahmen. Sein kräftiger Standardangriff ist im Spiel eine Stärke, solange er nicht daneben geht. Mit dem Hardware-Test kann er früh Schaden machen. Die Inbetriebnahme gibt ihm beim Angriff etwas Ausdauer zurück.", ["Hardware-Test", "Solides Gehäuse", "Inbetriebnahme"]),
  melissa: placeholder("Melissa", "project", "melissa-marie-dannewitz", "support", "Melissa behält Lieferungen, Übergaben und die Reihenfolge der Tickets im Blick. Ihre solide Abwehr hilft ihr, bis zur nächsten guten Gelegenheit im Kampf durchzuhalten. Paket angekommen ist die Wahl, wenn sie gleichzeitig angreifen und verlorene Lebenspunkte zurückgewinnen will.", ["Lieferschein", "Doppelt geprüft", "Paket angekommen"], false),
  sabrina: placeholder("Sabrina", "project", "sabrina-arslantepe", "power", "Sabrina greift schnell ein, wenn im Büro etwas schiefläuft. Im Kampf bringt sie kräftige Standardschläge mit, muss sich aber auf gelegentliche Fehlschläge einstellen. Kurzer Anruf ist ihre günstige Angriffsoption. Rage Mode verbindet einen Treffer mit etwas Heilung.", ["Kurzer Anruf", "Zuständigkeit geklärt", "Rage Mode"]),
  leon: placeholder("Leon", "it", "leon-beckmann", "quick", "Leon probiert neue Varianten aus und schaut, welche funktioniert. Als Kämpfer trifft er zuverlässig und hat eine gute Chance auf kritische Treffer, hält dafür weniger aus. Variantenvergleich ist nützlich, wenn er gleichzeitig angreifen und sich auf die Reaktion des Gegners vorbereiten will.", ["Erster Versuch", "Variantenvergleich", "Trefferquote"]),
  dennisG: placeholder("Dennis Gordt", "it", null, "guard", "Dennis schaut lieber zuerst auf den Testlaptop. Im Spiel belohnt sein Profil dieselbe Vorsicht mit einer starken, zuverlässigen Abwehr. Die Spezialattacke Test-Laptop gibt ihm Schutz und fügt dem Gegner zugleich Schaden zu.", ["Testlauf", "Test-Laptop", "Stabiler Build"]),
  michaelM: placeholder("Michael Mack", "project", "michael-mack", "support", "Eine kurze Freigabe kann bei Michael viel in Bewegung setzen. Im Kampf ist er mit solider Abwehr und Heilung auf längere Begegnungen eingestellt. Projekt freigegeben verbindet einen Angriff mit Heilung, wenn die bisherigen Runden schon Kraft gekostet haben.", ["Kurze Freigabe", "Neue Priorität", "Projekt freigegeben"]),
  elke: placeholder("Elke", "project", null, "guard", "Elke schafft auch dann Ordnung, wenn gerade viel los ist. Im Spiel hält sie einiges aus und kann sich auf ihre Abwehr verlassen. Freie Bahn gibt ihr ein Zeitfenster, in dem sie angreifen und den Gegenschlag abfedern kann.", ["Platz da", "Freie Bahn", "Alles sauber"], false),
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
  !["elke", "dennisG", "michaelM", "christian", "robin", "micha", "hardwareFaul", "finale"].includes(id));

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
