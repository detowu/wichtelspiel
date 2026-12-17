import "./figuren-basiswerte.js?v=2";
import "./figurengruppen.js?v=2";
import "./startkarten.js?v=1";

const { angi, robin } = (typeof globalThis === "object" ? globalThis : self).wichtelFigurenBasiswerte;
export const START_CARDS = (typeof globalThis === "object" ? globalThis : self).wichtelStartkarten;

export const { groups: GROUPS, groupEffects } = globalThis.wichtelFigurengruppen;
export const STAT_BADGES = {
  hp: { label: "LP", color: "#b1d992" },
  attack: { label: "Angriff", color: "#efa397" },
  guard: { label: "Abwehr", color: "#91c8fa" },
  miss: { label: "MISS-Chance", color: "#87d8c6" },
  critical: { label: "CRITICAL-Chance", color: "#f7bc77" },
};

export const SPECIAL_ATTACK_OPENINGS = {
  "Kindergebrüll": "Bei dem Geschrei kann doch niemand arbeiten",
  "Küchenruf": "Aus der Küche ruft jemand, dass noch ein Stück Kuchen da ist",
  "Zwei auf einmal": "Dein Gegner kommt mit einer Sache gerade so hinterher, und du legst ihm die zweite auf den Tisch",
  "Propellerkappe": "Die Propellerkappe dreht schon auf Hochtouren, während dein Gegner noch auf den Startknopf wartet",
  "Powernap": "Du machst im Bürostuhl kurz die Augen zu, und für einen Moment will niemand etwas von dir",
  "Abheben": "Die Propellerkappe hebt ab, und dein Gegner schaut ihr eine Spur zu lange hinterher",
  "Blitzreaktion": "Du reagierst schneller, als der Bildschirm aus dem Standby kommt",
  "Tastatur-Kombo": "Du haust die Tastenkombi so schnell rein, dass dein Gegner noch nach der Strg-Taste sucht",
  "Perfektes Timing": "Du legst genau in dem Moment los, in dem dein Gegner wegguckt",
  "Holzhammer-Methode": "Für Feinarbeit fehlt dir heute die Geduld, und der Holzhammer liegt schon bereit",
  "Kekspause": "Beim ersten Keks löst sich der halbe Bürofrust in Krümel auf",
  "Einmal richtig": "Du holst einmal richtig aus, und dein Gegner erkennt erst beim zweiten Blick, wie ernst es dir ist",
  "Armdrück-Notfall": "Du räumst gerade genug Platz auf dem Tisch frei, um den Ellenbogen aufzusetzen",
  "Stabile Haltung": "Beide Füße stehen fest auf dem Boden, während der Bürostuhl deines Gegners noch wegrollt",
  "Letzte Wiederholung": "Du hast die Hantel schon fast abgelegt und ziehst doch noch eine Wiederholung durch",
  "Gaming-Kombo": "Du drückst die Knöpfe in der richtigen Reihenfolge, und dein Gegner merkt zu spät, dass die Kombo schon läuft",
  "Im Liegen arbeiten": "Du erledigst die Sache im Liegen, und ausnahmsweise ist die bequemste Lösung auch die beste",
  "Letzte Runde": "Du sagst „letzte Runde“ und ziehst das Tempo noch einmal an",
  "Kuchen ist fertig": "Du rufst, dass der Kuchen fertig ist, und schon ist der halbe Raum mit den Gedanken in der Küche",
  "Siggi, komm!": "Ein kurzer Ruf nach Siggi genügt, damit dein Gegner sich umdreht",
  "Monsterpause": "Du ziehst die Lasche der Dose hoch, und dein Gegner hört schon am Zischen, dass die Pause vorbei ist",
  "Kurzes Update": "Dein Gegner rechnet mit zwei Sätzen, und du klappst die nächste Folie auf",
  "Umplanung": "Du schiebst einen Termin im Kalender, und bei deinem Gegner fallen gleich drei um",
  "Deadline gerettet": "Du schickst die Datei raus, Sekunden bevor dein Gegner die Frist für vorbei erklärt",
  "Erster Entwurf": "Du legst die Skizze hin, und dein Gegner muss zugeben, dass die Idee schon im ersten Anlauf funktioniert",
  "Saubere Kanten": "Du ziehst die Linie in einem Zug, und daneben fällt deinem Gegner jede eigene Schieflage auf",
  "Letzte Korrektur": "Dein Gegner hat innerlich schon abgegeben, da entdeckst du noch die eine Stelle",
  "Unity-Vorschau": "Du drückst auf Play, und dein Gegner sieht den Fehler plötzlich in voller Größe",
  "Materialwechsel": "Du tauschst das Material aus, und dein Gegner erkennt sein eigenes Modell kaum wieder",
  "Extra Ketchup": "Du drückst einmal zu kräftig auf die Flasche, und dein Gegner denkt nur noch an sein weißes Shirt",
  "Schnellskizze": "Du hast die Idee in drei Strichen auf dem Papier, während dein Gegner noch einen Stift sucht",
  "Perspektivwechsel": "Du drehst die Kamera, und der sichere Plan deines Gegners sieht von hinten ganz anders aus",
  "Finaler Export": "Der Ladebalken springt auf hundert, und dein Gegner hat keine Ausrede mehr",
  "Farbprobe": "Du hältst die passende Farbe daneben, und dein Gegner kann den Unterschied plötzlich nicht mehr übersehen",
  "Zweite Ebene": "Du legst eine zweite Ebene an und ziehst deinem Gegner damit den Boden unter dem Entwurf weg",
  "Sauberes Finish": "Du entfernst den letzten kleinen Fleck, den dein Gegner längst als Textur durchgehen lassen wollte",
  "Zwischenspurt": "Du ziehst mitten auf der Strecke an, während dein Gegner noch mit gemütlichem Tempo rechnet",
  "Gleichmäßiger Schritt": "Du hältst dein Tempo, und dein Gegner verschätzt sich beim Versuch aufzuholen",
  "Endspurt": "Du ziehst auf den letzten Metern noch einmal an, als dein Gegner sich schon im Ziel sieht",
  "Solide Basis": "Du rückst das Fundament gerade, und der ganze wacklige Aufbau deines Gegners fällt auf",
  "Sicherer Aufbau": "Du ziehst die letzte Schraube fest, und dein Gegner hat nichts mehr, woran er rütteln kann",
  "Feinschliff": "Du schleifst die raue Stelle glatt, die dein Gegner gerade noch als Designentscheidung verkauft hat",
  "Verbindungstest": "Du ziehst probehalber ein Kabel, und bei deinem Gegner geht genau das falsche Lämpchen aus",
  "Firewall": "Der Zugriff deines Gegners landet genau an der Stelle, an der du gerade die Firewall hochgezogen hast",
  "Wiederherstellung": "Du holst den letzten brauchbaren Stand zurück, und deinem Gegner bleibt nur seine kaputte Kopie",
  "Kurzer Eingriff": "Du korrigierst eine einzige Einstellung, und der ganze Plan deines Gegners hängt plötzlich daran",
  "Luke passt auf": "Luke behält die Sache im Auge, und dein Gegner findet keine unbeobachtete Sekunde",
  "Sicherer Neustart": "Du fährst sauber runter und wieder hoch, während dein Gegner noch auf seinen eingefrorenen Bildschirm starrt",
  "Unity-Shortcut": "Du bist mit einem Tastendruck am Ziel, und dein Gegner klickt sich noch durchs Menü",
  "Gaussian Splats": "Du drehst die Punktwolke, und dein Gegner verliert in der neuen Ansicht den Überblick",
  "Lichttechnik": "Du richtest den Scheinwerfer neu aus, und plötzlich liegt der Fehler deines Gegners im besten Licht",
  "Fehlersuche": "Du gehst den Ablauf Schritt für Schritt durch, bis dein Gegner beim fehlerhaften Klick angekommen ist",
  "Abgesicherter Modus": "Du startest nur das Nötigste, und der ganze Schnickschnack deines Gegners bleibt draußen",
  "Update fertig": "Du meldest das Update als fertig, und deinem Gegner gehen die Gründe fürs Aufschieben aus",
  "Hardware-Test": "Du steckst den ersten Prüfling ein, und das rote Lämpchen verrät deinem Gegner die Antwort",
  "Solides Gehäuse": "Du schraubst den Deckel fest, und dein Gegner kommt mit seinem Einwand nicht mehr an die Platine",
  "Inbetriebnahme": "Du drückst den Einschalter, und das saubere Brummen beendet die Zweifel deines Gegners",
  "Lieferschein": "Du hast den Lieferschein zur Hand, während dein Gegner noch darüber streitet, was im Karton sein sollte",
  "Doppelt geprüft": "Du hast die Nummer zweimal verglichen, und der Einwand deines Gegners scheitert schon an der ersten Ziffer",
  "Paket angekommen": "Du stellst das vermisste Paket auf den Tisch, und dein Gegner kann seine Ausrede wieder einpacken",
  "Kurzer Anruf": "Du klärst die Sache in einem kurzen Anruf, während dein Gegner noch die Mail formuliert",
  "Zuständigkeit geklärt": "Du nennst den richtigen Namen, und dein Gegner kann die Sache nicht noch einmal weiterreichen",
  "Rage Mode": "Du hast das dritte „kurz zur Erinnerung“ gelesen, und dein Gegner bekommt die Antwort sofort",
  "Erster Versuch": "Du probierst es einfach aus, und dein Gegner hatte für einen Treffer im ersten Anlauf keinen Plan",
  "Variantenvergleich": "Du legst beide Varianten nebeneinander, und plötzlich sieht dein Gegner, welche er verteidigt hat",
  "Trefferquote": "Du zählst die Treffer nach, und die Excel-Tabelle ist deinem Gegner keine Hilfe mehr",
  "Testlauf": "Der erste Testlauf findet den Fehler, den dein Gegner schon für erledigt erklärt hatte",
  "Test-Laptop": "Du klappst den Test-Laptop auf, und dein Gegner muss zusehen, wie der Fehler sich wiederholen lässt",
  "Stabiler Build": "Dein Build läuft beim ersten Start, und dein Gegner kann die Fehlersuche abbrechen",
  "Kurze Freigabe": "Du gibst die Sache mit einem Satz frei, und dein Gegner verliert seinen letzten Grund fürs Warten",
  "Neue Priorität": "Du sortierst die Aufgaben um, und der Lieblingspunkt deines Gegners rutscht ans Ende",
  "Projekt freigegeben": "Die Freigabe geht raus, und dein Gegner sitzt auf einem ganzen Stapel überflüssiger Rückfragen",
  "Platz da": "Du räumst den Tisch in einem Zug frei, und dein Gegner muss seine sorgfältig verteilten Zettel einsammeln",
  "Freie Bahn": "Du machst den Gang frei, und dein Gegner steht mit der falschen Kiste im Weg",
  "Alles sauber": "Du findest den letzten klebrigen Fleck, an dem dein Gegner im Vorbeigehen hängenbleibt",
  "Skizze": "Du setzt zwei Striche, und dein Gegner erkennt gegen seinen Willen sofort, was gemeint ist",
  "Low-Poly-Modell": "Du baust das Ding mit wenigen Flächen, und dein Gegner sucht vergeblich nach der unnötigen Million darüber",
  "Kleines Andenken": "Du stellst ein kleines Modell auf den Tisch, und dein Gegner vergisst einen Augenblick, was er sagen wollte",
  "Knockout-Konter": "Du wartest auf den Moment, in dem dein Gegner die Deckung einen Spalt zu weit öffnet",
  "Lindt-Erpressungsnachricht": "Du weißt, wo die gute Schokolade liegt, und dein Gegner hat die Nachricht bereits gelesen",
  "Letzter Konter": "Dein Gegner hält die Runde für erledigt und lässt genau im falschen Moment die Hände sinken",
  "Admin-Sperre": "Du setzt den Zugriff auf gesperrt, und dein Gegner kommt nicht einmal mehr an sein Werkzeug",
  "Systemprüfung": "Du lässt die Prüfung laufen, und dein Gegner sieht im Protokoll genau die Zeile, die er übersprungen hat",
  "Harter Neustart": "Du hältst den Schalter gedrückt, und dein Gegner hat seine Arbeit ausgerechnet jetzt noch offen",
  "Boomer-Humor": "Du bringst den alten Spruch zum dritten Mal, und dein Gegner ist zu beschäftigt mit Augenrollen",
  "Hardwareprüfung": "Du prüfst jedes Teil zweimal, und dein Gegner scheitert schon an der ersten losen Schraube",
  "Versandbereit": "Du klebst das letzte Etikett auf, und die Beschwerden deines Gegners kommen nach Abholschluss",
  "Heizlüfter auf Anschlag": "Du drehst den Heizlüfter auf Anschlag, und dein Gegner beginnt schon die Ärmel hochzukrempeln",
  "Zweite Hitzewelle": "Du legst noch eine Stufe drauf, und vor lauter Flimmern kann dein Gegner kaum zielen",
  "Feierabendansage": "Du kündigst den Feierabend an, und dein Gegner merkt, dass er seine letzte Chance verpasst hat",
};

function special(name, cost, effects) {
  return { name, cost, ...effects };
}

function figure(name, group, portrait, hp, attack, guard, fail, parry, miss, critical, note, specials, coffee = true) {
  return { name, group, portrait, hp, attack, guard, fail, parry, miss, critical, note, specials, coffee };
}

const statValues = ({ hp, attack, guard, fail, parry, miss, critical }) =>
  [hp, attack, guard, fail, parry, miss, critical];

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
  angi: figure("Angi", angi.group, "angela-schiemann", ...statValues(angi), "Angi bringt ihre Gaming-Reflexe mit ins Büro. Sie verfehlt selten und pariert besonders oft, hat aber weniger Lebenspunkte als viele im Team. Blitzreaktion kombiniert Angriff und Schutz. Die Tastatur-Kombo setzt auf einen kritischen Treffer.", [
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
  robin: figure("Robin", robin.group, null, ...statValues(robin), "Robin setzt seine Kampfsporterfahrung ein.", [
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

export const CARTON_COVER = { max: 3, missPerCarton: 5, fullProtection: 3 };

export const ITEMS = {
  karton: {
    name: "Karton",
    description: `+1 Karton für diesen Kampf, maximal ${CARTON_COVER.max}. Pro Karton verliert dein Gegner ${CARTON_COVER.missPerCarton} Prozentpunkte Trefferchance. Die fertige Pyramide gibt dir bei jeder Aktion ${CARTON_COVER.fullProtection} Schutz nach dem Volltrefferbonus.`,
    startDescription: `Du meldest den Karton als flexible Raumaufteilung. Jeder Karton senkt die Trefferchance deines Gegners bis zum Kampfende um ${CARTON_COVER.missPerCarton} %-Pkt. Du kannst maximal ${CARTON_COVER.max} Kartons stapeln. Die fertige Pyramide fängt bei jeder deiner Aktionen ${CARTON_COVER.fullProtection} Schaden ab, auch nach einem Volltreffer.`,
    effect: { carton: 1 },
  },
  energy: { name: "Energydose", description: "+2 Fokus. In der nächsten Runde −10 Prozentpunkte Parade.", effect: { focus: 2, later: { parry: -10 } },
    startDescription: "Ein Schluck, und selbst die ungelesenen Mails wirken lösbar. Du gewinnst sofort Fokus, aber in der nächsten Runde zittern dir die Hände und du parierst schlechter." },
  monster: { name: "Monster",
    description: "+3 Fokus. In der nächsten Runde −10 Prozentpunkte Parade.",
    effect: { focus: 3, later: { parry: -10 } },
    startDescription: "Ein Schluck Monster, und die ungelesenen Mails sehen endlich nach einer machbaren Aufgabe aus. Der Fokus ist sofort da. In der nächsten Runde zittern dir die Hände, und du parierst schlechter." },
  goennrgy: { name: "Gönnrgy",
    description: "+2 Fokus und bis zu 4 Arbeitswille zurück. In dieser Runde −8 Prozentpunkte Trefferchance.",
    effect: { focus: 2, heal: 4, miss: 8 },
    startDescription: "Eine kalte Dose Gönnrgy macht dich wieder wach und bringt etwas Arbeitswillen zurück. Die Kohlensäure sorgt für einen Schluckauf, und in dieser Runde zielst du schlechter." },
  kekse: { name: "Kekse", subscriptionName: "Keks-Abo", description: "+7 LP. In dieser Runde kein Fokus durch Abwehr.", effect: { heal: 7, noGuardFocus: true },
    startDescription: "Mit einem Keks kommt der Arbeitswille zurück. Weil du diese Runde noch Krümel vom Pulli klopfst, bringt dir Abwehren keinen Fokus." },
  linzer: { name: "Linzer Torte", description: "+10 LP. In dieser Runde +8 Prozentpunkte eigener MISS.", effect: { heal: 10, miss: 8 },
    startDescription: "Ein Stück Linzer Torte macht sogar die nächste Besprechung erträglich und bringt Arbeitswillen zurück. Mit den klebrigen Fingern zielst du diese Runde schlechter." },
  wasser: { name: "Wasser", description: "+2 Schutz in dieser Runde. Standardangriff −1 Schaden.", effect: { guard: 2, attack: -1 },
    startDescription: "Du hältst die Wasserflasche zwischen dich und deinen Gegner. Sie fängt etwas Schaden ab, aber dein Standardangriff fällt mit der Flasche in der Hand schwächer aus." },
  snack: { name: "Pausensnack", description: "Nach zwei Runden +12 LP. Jetzt +8 Prozentpunkte eigener MISS.", effect: { miss: 8, delayedHeal: 12 },
    startDescription: "Mit klebrigen Fingern zielst du in dieser Runde schlechter. Zwei Runden später ist der Snack verdaut, und dein Arbeitswille kommt zurück." },
  tfg: { name: "TFG", kind: "active", description: "Gegnerischer MISS +25, eigener MISS +8 Prozentpunkte.", effect: { enemyMiss: 25, miss: 8 },
    startDescription: "Das TFG fiept so, dass dein Gegner häufiger danebenhaut. Du stehst direkt daneben und triffst ebenfalls schlechter." },
  tuer: { name: "Türöffner", kind: "active", description: "+3 Schutz, +10 Prozentpunkte eigener MISS in dieser Runde.", effect: { guard: 3, miss: 10 },
    startDescription: "Du hältst den Türöffner gedrückt und gehst hinter dem Türblatt in Deckung. Mit einer Hand am Knopf triffst du in dieser Runde schlechter." },
  handy: { name: "Handy", kind: "active", description: "+1 Fokus. In der nächsten Runde −1 Abwehrstärke.", effect: { focus: 1, later: { block: -1 } } },
  hantel: { name: "Hantel", kind: "passive", description: "Standardangriff +1, Abwehrstärke −1.", passive: { attack: 1, block: -1 },
    startDescription: "Mit der Hantel in der Hand haust du beim Standardangriff kräftiger zu. Beim Abwehren merkst du, dass du diese Hand dafür gern frei hättest." },
  stift: { name: "Kugelschreiber", kind: "passive", description: "Eigener MISS −4, Parade −4 Prozentpunkte.", passive: { miss: -4, parry: -4 },
    startDescription: "Du markierst dir, wo du treffen willst. Beim Gegenschlag suchst du noch die Kappe und parierst seltener." },
  handschuh: { name: "Robins Trainingshandschuh", kind: "passive", description: "+1 Abwehrstärke, −4 Prozentpunkte CRITICAL.", passive: { block: 1, critical: -4 } },
  handschuhSelten: { name: "Robins Wettkampfhandschuh", kind: "passive", rare: true, description: "+2 Abwehrstärke, −8 Prozentpunkte CRITICAL.", passive: { block: 2, critical: -8 } },
  admin: { name: "Admin-Schlüssel", kind: "active", description: "+2 Fokus, in der nächsten Runde −1 Abwehrstärke.", effect: { focus: 2, later: { block: -1 } } },
  tester: { name: "Fauls Testgerät", kind: "active", description: "Gegnerischer MISS +32, eigener MISS +12 Prozentpunkte.", effect: { enemyMiss: 32, miss: 12 } },
  thermostat: { name: "Wagners Thermostat", kind: "active", description: "+2 Schutz für diese Runde, danach −1 Abwehrstärke.", effect: { guard: 2, later: { block: -1 } } },
};

const cardItemChanges = {
  energy: { effect: { attack: 2, later: { block: -1 } }, description: "+2 Angriff in dieser Phase. In der nächsten Phase −1 Grundabwehr." },
  monster: { effect: { attack: 3, later: { block: -1 } }, description: "+3 Angriff in dieser Phase. In der nächsten Phase −1 Grundabwehr." },
  goennrgy: { effect: { attack: 2, heal: 4, miss: 8 }, description: "+2 Angriff, bis zu +4 LP und +8 Prozentpunkte MISS-Chance in dieser Phase." },
  kekse: { effect: { heal: 7 }, description: "Bis zu +7 LP." },
  handy: { effect: { attack: 1, later: { block: -1 } }, description: "+1 Angriff in dieser Phase. In der nächsten Phase −1 Grundabwehr." },
  stift: { passive: { miss: -4, block: -1 }, description: "−4 Prozentpunkte MISS-Chance und −1 Grundabwehr." },
  admin: { effect: { attack: 2, later: { block: -1 } }, description: "+2 Angriff in dieser Phase. In der nächsten Phase −1 Grundabwehr." },
};

export const CARD_ITEMS = Object.fromEntries(Object.entries(ITEMS).map(([id, item]) => [
  id, cardItemChanges[id] ? { ...item, ...cardItemChanges[id], startDescription: undefined } : item,
]));

export const CONSUMABLES = Object.keys(ITEMS).filter(id => !ITEMS[id].kind);
export const START_ITEMS = [
  "monster", "goennrgy",
  ...CONSUMABLES.filter(id => id !== "energy" && id !== "monster" && id !== "goennrgy"),
  "tfg", "tuer", "hantel", "stift",
];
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
