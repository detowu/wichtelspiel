"use strict";

const cards = [
  { name: "Einwand", attack: 4, defense: 0, miss: 12, critical: 5 },
  { name: "Ordner", icon: "📁", attack: 3, defense: 2, miss: -4, critical: -12 },
  { name: "Rollwagen", attack: 2, defense: 3 },
  { name: "Paketband", attack: 1, defense: 4 },
  { name: "Klemmbrett", attack: 2, defense: 2 },
  { name: "Konferenzmikrofon", attack: 5, defense: -1, miss: 22, critical: 10 },
  { name: "Schreibtisch", attack: 0, defense: 5 },
  { name: "Firmenchat", attack: 3, defense: 1 },
  { name: "Thermoskanne", attack: 1, defense: 3 },
  { name: "Volles Risiko", icon: "⚠", attack: 0, defense: 0, multiplier: 2, cardText: "**×2** auf die bisherige Summe" },
  { name: "Keksdose", icon: "🍪", attack: 0, defense: -2, healOnAttackFace: 4, cardText: "**1× pro Kampf**" },
  { name: "Drehstuhl", attack: 1, defense: -1, turnsNeighbors: true, cardText: "**−1 oben** dreht beide Nachbarn" },
  { name: "Locher", attack: 2, defense: 1, breaksCartonOnHit: true, cardText: "**1 Karton extra** bei Treffer mit +2" },
  { name: "Whiteboard", attack: 1, defense: 2, emptyRightDefense: 3, cardText: "In Abwehr **+3** wenn Slot frei →" },
  { name: "Verstärker", attack: 0, defense: 1, rightMultiplier: 2, cardText: "**2× Karte** → nach dem Wurf" },
  { name: "Überlast", attack: 0, defense: 0, rightMultiplier: 2, risky: true },
];
const robinCards = [
  { name: "Aktenstapel", attack: 0, defense: 3 },
  { name: "Ansage", attack: 5, defense: 0, miss: 12, critical: 8 },
  { name: "Bürostuhl", attack: 2, defense: 2 },
  { name: "Lieferschein", attack: 1, defense: 2 },
  { name: "Zeitdruck", attack: 4, defense: 1 },
  { name: "Kabelsalat", attack: 3, defense: -2 },
];
const startCards = window.wichtelStartkarten;
let abo;
const cardForSide = (card, side) => card === abo
  ? window.wichtelAboKarteFuer(card, office?.round[side === "player" ? "player" : "enemy"].id)
  : card;
const manipulations = [
  { id: "mute", name: "Stummschalten", description: "Karte zählt bis Rundenende nicht", weight: 1 },
  { id: "freeze", name: "Festkleben", cardText: "Bleibt liegen und dreht nicht", description: "Die Karte bleibt bei der nächsten Mitnahme fest im Slot und dreht sich dabei nicht", weight: 2 },
  { id: "boost", name: "Nachschärfen", description: "Kartenwert +2", weight: 4 },
  { id: "weaken", name: "Abschwächen", description: "Kartenwert −2", weight: 2 },
  { id: "shield", name: "Versiegeln", cardText: "Blockt Tricks. Nächste Runde raus.", description: "Blockt gegnerische Tricks sowie deine Karten „Tausch“ und „Ersetzen“. Zu Beginn der nächsten Runde fällt die Karte aus der Auslage", weight: 1 },
  { id: "rotate", name: "Drehen", description: "Dreht die Karte um", weight: 1 },
  { id: "swap", name: "Ersetzen", cardText: "Neue Zufallskarte auf dem Platz", description: "Eine Zufallskarte ersetzt die gewählte Karte auf ihrem Platz", weight: 2 },
  { id: "ban", name: "Mitnahmesperre", cardText: "Sperrt die nächste Mitnahme", description: "Eine gegnerische Karte scheidet bei der nächsten Mitnahme aus", weight: 2 },
  { id: "exchange", name: "Tausch", cardText: "Zwei Karten tauschen Plätze", description: "Zwei Karten tauschen ihre Plätze in einer oder beiden Auslagen", weight: 1 },
];
const mpPriority = ({ id }) => id === "shield" ? 0 : id === "exchange" ? 1 : id === "swap" ? 2 : 3;
const { angi, robin } = window.wichtelFigurenBasiswerte;
const { groups, groupEffects } = window.wichtelFigurengruppen;

function standaloneProfile(base, opponent) {
  const profile = { ...base, base, influences: {} };
  for (const [stat, effect] of Object.entries(groupEffects(base.group, opponent.group))) {
    profile[stat] += effect[0];
    profile.influences[stat] = [effect];
  }
  return profile;
}

let traits = { player: standaloneProfile(angi, robin), robin: standaloneProfile(robin, angi) };
const visitors = [
  { id: "siggi", name: "Siggi", arrival: "Siggi trottet herein und schnuppert unter dem Schreibtisch.",
    stay: "Siggi hat es sich unterm Schreibtisch bequem gemacht.", leave: "Siggi zieht weiter. Irgendwo raschelt eine Tüte.",
    stats: { miss: 12 }, targetChance: { gabriel: 0, philip: 0, victoria: 0, david: .75, stephie: .75, viktorib: .75, wuerger: .75 },
    effect: names => `Siggi lenkt ${names} ab.` },
  { id: "elke", name: "Elke", arrival: "Elke kommt mit dem Staubsauger herein. Krümel fliegen aus der Deckung.",
    stay: "Elke saugt jetzt auch unter dem Schreibtisch.", leave: "Elke rollt das Kabel ein und zieht weiter.",
    stats: { guard: -2 }, effect: names => `Elke saugt dicht bei ${names}.` },
  { id: "michaelM", name: "Michael Mack", portrait: "michael-mack", arrival: "Michael Mack schaut zwischen zwei Terminen herein.",
    stay: "Michael Mack bleibt kurz stehen. Die Freigabe lässt sich bestimmt noch als Mail nachreichen.",
    leave: "Michael Mack ist schon auf dem Weg zum nächsten Termin.",
    stats: { attack: 1, guard: 1 }, effect: names => `Michael Mack gibt grünes Licht für ${names}.` },
  { id: "dennisG", name: "Dennis Gordt", arrival: "Dennis Gordt klappt seinen Testlaptop auf. „Nur ein kurzer Testlauf“, sagt er in seinem unnachahmlichen Ton.",
    stay: "Dennis kommentiert die Messkurve, als säße er noch im Achterbahnwagen.",
    leave: "Dennis klappt den Testlaptop zu. „Läuft.“",
    stats: { miss: -8 }, effect: names => `Die Messdaten helfen ${names} beim Zielen.` },
  { id: "christian", name: "Christian", portrait: "christian-roder",
    arrival: "Christian setzt sich kurz zu dir und formt vor deinen Augen ein kleines Low-Poly-Modell.",
    stay: "Christian arbeitet noch einen Moment still an seinem Modell.",
    leave: "Christian zieht weiter. Das kleine Modell bleibt bei dir.", healPlayer: 4 },
];
const slotCount = 4;
const handCount = 6;
const mpCount = 3;
const carryCount = 2;
const multiplierCarryCycles = 2;
const multiplierSlotMiss = [0, 5, 15, 25];
const emptyRiskPenalty = 4;
const isMultiplier = card => Boolean(card?.multiplier || card?.rightMultiplier);
const rightFactorFor = (card, face) => face === "attack" ? card.rightMultiplier : card.risky ? -card.rightMultiplier : 0;
const cartonCover = { max: 3, attack: -1, defense: 2 };
let maxHealth = { player: angi.hp, enemy: robin.hp };
const byId = id => document.getElementById(id);
const main = document.querySelector("main");
let state;
let acknowledgeResult;
let office;
let talent;
const random = () => office ? office.random() : Math.random();
const enemyName = () => office?.figures.enemy.name ?? "Robin";
const combatText = new WeakMap();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let localAudio;
let nextTypingTone = 0;

function enableTypingSound() {
  if (office?.enableAudio) {
    office.enableAudio();
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    localAudio ??= new Context();
    void localAudio.resume().catch(() => {});
  } catch {
    // Text appears even when the browser blocks audio.
  }
}

function playTypingTone() {
  const audio = office?.typingAudio ? office.typingAudio() : localAudio;
  if (audio?.state !== "running" || audio.currentTime < nextTypingTone) return;
  const start = audio.currentTime;
  nextTypingTone = start + .026;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = "triangle";
  tone.frequency.value = 680;
  gain.gain.setValueAtTime(.001, start);
  gain.gain.linearRampToValueAtTime(.025, start + .008);
  gain.gain.exponentialRampToValueAtTime(.001, start + .026);
  tone.connect(gain).connect(audio.destination);
  tone.addEventListener("ended", () => {
    tone.disconnect();
    gain.disconnect();
  }, { once: true });
  tone.start(start);
  tone.stop(start + .026);
}

function typeCombatText(id, text) {
  const box = byId(id);
  const previous = combatText.get(box);
  if (previous?.text === text) return;
  if (previous) cancelAnimationFrame(previous.frame);
  const message = { text, frame: 0 };
  combatText.set(box, message);
  if (!text || reducedMotion.matches) {
    box.textContent = text;
    return;
  }
  const layout = document.createElement("span");
  layout.className = "typing-text";
  const full = document.createElement("span");
  full.className = "typing-full";
  full.textContent = text;
  const visible = document.createElement("span");
  visible.setAttribute("aria-hidden", "true");
  layout.append(full, visible);
  box.replaceChildren(layout);
  const letters = Array.from(text);
  const interval = Math.min(20, 440 / letters.length);
  const start = performance.now();
  let shown = 0;
  function reveal(now) {
    if (reducedMotion.matches) {
      visible.remove();
      full.classList.remove("typing-full");
      return;
    }
    const count = Math.min(letters.length, Math.floor((now - start) / interval) + 1);
    if (count > shown) {
      const newLetters = letters.slice(shown, count);
      if (newLetters.some((letter, index) => (shown + index) % 4 === 0 && letter.trim())) {
        playTypingTone();
      }
      visible.textContent += newLetters.join("");
      shown = count;
    }
    if (shown < letters.length) {
      message.frame = requestAnimationFrame(reveal);
    } else {
      visible.remove();
      full.classList.remove("typing-full");
    }
  }
  message.frame = requestAnimationFrame(reveal);
}

document.addEventListener("click", enableTypingSound, { capture: true });

function advanceVisit() {
  state.departedVisitor = null;
  if (state.visit) {
    if (--state.visit.remaining === 0) {
      state.departedVisitor = state.visit.visitor;
      state.visit = null;
    }
    return;
  }
  const roll = office?.visitorRandom ?? Math.random;
  if (state.round < 2 || roll() >= 0.30) return;
  const { player, enemy, room } = office?.round ?? {};
  const available = visitors.filter(({ id }) =>
    id !== player?.id && id !== enemy?.id && (id !== "siggi" || room !== "Raum 7"));
  const visitor = available[Math.floor(roll() * available.length)];
  const remaining = 1 + Math.floor(roll() * 3);
  const participants = { player: player?.id ?? "angi", robin: enemy?.id ?? "robin" };
  const targets = visitor.stats
    ? Object.keys(participants).filter(side => roll() < (visitor.targetChance?.[participants[side]] ?? .5)) : [];
  const healing = Math.min(visitor.healPlayer ?? 0, maxHealth.player - state.player);
  state.player += healing;
  state.visit = { visitor, remaining, firstCycle: state.round, targets, healing,
    luke: visitor.id === "siggi" && Object.values(participants).includes("gabriel") };
}

function visitorModifier(side, stat) {
  const visit = state.visit;
  return visit?.targets.includes(side) ? visit.visitor.stats[stat] ?? 0 : 0;
}

function renderVisit(finished) {
  const visit = finished ? null : state.visit;
  const npc = byId("combat-visitor");
  npc.hidden = !visit;
  if (visit && npc.dataset.visitor !== visit.visitor.id) {
    const { id, name, portrait } = visit.visitor;
    npc.dataset.visitor = id;
    const image = npc.querySelector("img");
    image.hidden = !portrait;
    if (portrait) image.src = "./grafik/" + portrait + "-kopf.png";
    npc.querySelector("span").textContent = name;
  }
  if (!visit) delete npc.dataset.visitor;
  const [phaseStory] = (office?.round.combatEvent ?? "").split(" · ");
  const openingStory = office?.round.room === "Raum 5"
    ? office.round.enemy.id === "sabrina"
      ? "Sabrina hat den Kalender des Chefs im Griff. Ohne Termin führt der Weg über sie."
      : "VictoriA kümmert sich wie immer um alles. Heute auch darum, wer zum Chef darf."
    : enemyName() + " versperrt den Weg.";
  let story = state.round === 1 && !state.second ? openingStory
    : "Im Büro klappern die Tastaturen. Hier rascheln die Karten.";
  const departing = state.departedVisitor && !finished && !state.second;
  if (visit) {
    const arriving = visit.firstCycle === state.round && !state.second;
    story = arriving ? visit.visitor.arrival : visit.visitor.stay;
    if (visit.luke) story += " Luke hält Siggi von Gabriel fern.";
    if (visit.visitor.stats) {
      const names = visit.targets.map(side => side === "player" ? office?.figures.player.name ?? "Angi" : enemyName());
      story += " " + (names.length ? visit.visitor.effect(names.join(" und ")) : "Beide kämpfen unbeeinflusst weiter.");
    }
    if (arriving && visit.healing) story += ` Das Andenken gibt dir +${visit.healing} LP.`;
  } else if (departing) {
    story = state.departedVisitor.leave;
  }
  if (phaseStory && !finished) story = visit || departing ? story + " " + phaseStory + "!" : phaseStory + "!";
  if (finished) story = state.player ? enemyName() + " gibt den Weg frei." : "Der Büroweg endet hier.";
  if (combatText.get(byId("combat-event"))?.text !== story) byId("combat-event").scrollTop = 0;
  typeCombatText("combat-event", story);
}

function draw(cards, count, exclude) {
  const pool = cards.filter(card => card !== exclude);
  return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

function drawHand(excluded = [], retained = []) {
  const available = deck => deck.filter(card => !excluded.includes(card) && !retained.includes(card));
  const count = handCount - retained.length;
  const pool = available(cards);
  const ownDraw = draw(pool, Math.min(pool.length, count));
  return [...retained, ...ownDraw, ...draw(available(robinCards), count - ownDraw.length)];
}

function drawManipulations(roll = random) {
  const weight = manipulations.reduce((sum, card) => sum + card.weight, 0);
  return Array.from({ length: mpCount }, () => {
    let remaining = roll() * weight;
    const mod = manipulations.find(card => (remaining -= card.weight) < 0);
    return { ...mod, spent: false, target: null, partner: null };
  });
}

function drawCartons(side) {
  const stack = byId(side + "-cartons");
  const count = state.cartons[side];
  stack.replaceChildren(...Array.from({ length: count }, () => document.createElement("i")));
  stack.hidden = count === 0;
  const fighter = byId((side === "player" ? "player" : "enemy") + "-name").textContent;
  stack.setAttribute("aria-label", (count === 1 ? "1 Karton" : count + " Kartons") + " vor " + fighter);
}

function start() {
  abo = startCards[office?.startCard] ?? startCards.karton;
  byId("player-name").textContent = office?.figures.player.name ?? "Angi";
  byId("enemy-name").textContent = enemyName();
  for (const [fighter, profile] of [["player", angi], ["enemy", robin]]) {
    const name = byId(fighter + "-name").textContent;
    const group = office?.figures[fighter].group ?? profile.group;
    const { name: groupName, code } = groups[group];
    const badge = byId(fighter + "-group");
    badge.dataset.group = group;
    badge.textContent = code;
    badge.title = groupName;
    byId(fighter + "-figure-stats").setAttribute("aria-label", "Kampfwerte von " + name + " (" + groupName + ") öffnen");
  }
  const time = byId("combat-time");
  time.dateTime = office?.round.time ?? "12:51";
  time.textContent = time.dateTime;
  byId("combat-room").textContent = office?.roomName ?? office?.round.room ?? "Robins Büro";
  const rollCartons = office?.cartonRandom;
  const cartonCount = () => rollCartons ? Math.floor(rollCartons() * (cartonCover.max + 1)) : 0;
  state = { ...maxHealth, round: 0, aboUsed: false, aboHealingUsed: false, keksdoseUsed: false,
    cartons: { player: cartonCount(), robin: cartonCount() },
    nextDefense: { player: { half: false, penalty: 0 }, robin: { half: false, penalty: 0 } },
    chairTurns: null, frozen: new Map(), carryBlocked: new Set(), sealedForNextRound: new Set(),
    riskyLocks: new Set(),
    multiplierUse: { player: new Map(), robin: new Map() },
    mode: new URLSearchParams(location.search).get("mp") === "open" ? "open" : "hidden" };
  if (office) {
    state.player = office.round.player.hp;
    state.enemy = office.round.enemy.hp;
  }
  drawCartons("player");
  drawCartons("robin");
  newCycle();
  render();
}

function newCycle(facesBeforeSwitch) {
  const carryIntoCycle = state.round > 0;
  const firstPhase = state.round === 0 ? (random() < 0.5 ? "attack" : "defense")
    : opposite(state.firstPhase);
  const hand = carryIntoCycle ? state.hand : drawHand();
  state.round++;
  advanceVisit();
  byId("player-side").style.removeProperty("--locked-player-height");
  Object.assign(state, {
    phase: firstPhase, firstPhase, second: false, step: "layout",
    slots: carryIntoCycle ? state.slots : Array(slotCount).fill(null),
    hand, dealPending: hand, fanFocus: -1, turningCards: [],
    flyingCards: new Set(), attachments: [], robin: carryIntoCycle ? state.robin : draw(robinCards, slotCount),
    mods: drawManipulations(),
    selected: null, carried: [], robinCarried: [], activeMod: null, exchangeFirst: null,
    muted: new Set(), carryFaces: new Map(),
    robinMods: drawManipulations(), robinSpent: Array(mpCount).fill(false),
    robinMistakeRolls: Array.from({ length: 2 }, () => office?.tacticsRandom?.() ?? 1),
    robinMoves: [], robinLocked: null, lastTotals: null,
  });
  if (carryIntoCycle) {
    for (const card of state.sealedForNextRound) state.carryBlocked.add(card);
    state.sealedForNextRound.clear();
    beginCarry(facesBeforeSwitch);
  }
}

function statFor(side, phase = state.phase) {
  return (side === "player") === (phase === "attack") ? "attack" : "defense";
}

const layoutFor = side => side === "player" ? state.slots : state.robin;
const cardSide = card => state.slots.includes(card) ? "player" : "robin";

const opposite = stat => stat === "attack" ? "defense" : "attack";
const applied = (id, card) => card && state.mods.some(mod => mod.id === id && !mod.spent && mod.target === card);
const robinApplied = (id, card, moves) => moves.some(move =>
  move.id === id && move.target === card && !move.blocked && !move.countered);
const cardValueModifier = (card, moves) =>
  (applied("boost", card) ? 2 : 0) + (robinApplied("boost", card, moves) ? 2 : 0) -
  (applied("weaken", card) ? 2 : 0) - (robinApplied("weaken", card, moves) ? 2 : 0);
function faceFor(card, stat) {
  if (state.riskyLocks.has(card)) return "defense";
  const normalFace = state.frozen.get(card) ?? state.carryFaces.get(card) ?? stat;
  return applied("rotate", card) ? opposite(normalFace) : normalFace;
}

function odds(card, side, index, multiplying = false, missReduction = 0) {
  const slotMiss = multiplying ? multiplierSlotMiss[index] ?? 0 : 0;
  const miss = Math.min(95, Math.max(0, traits[side].miss + visitorModifier(side, "miss") + (card.miss ?? 0) + slotMiss - missReduction));
  const critical = Math.min(100 - miss, Math.max(0, traits[side].critical + (card.critical ?? 0)));
  return { miss, critical };
}

function plannedRobinMoves(selected = state.mode === "hidden" ? state.robinLocked ?? [] : chooseRobinMoves()) {
  return [...selected].sort((a, b) => mpPriority(a) - mpPriority(b)).map(move => {
    const target = layoutFor(move.side)[move.slot];
    const partner = move.id === "exchange" ? layoutFor(move.partnerSide)[move.partnerSlot] : null;
    const sealed = ["swap", "exchange"].includes(move.id) && selected.some(other => other.id === "shield" &&
      ((other.side === move.side && other.slot === move.slot) ||
       (other.side === move.partnerSide && other.slot === move.partnerSlot)));
    return { ...move, target, partner, blocked: applied("shield", target) || applied("shield", partner) || sealed };
  });
}

function faceAfterMps(card, stat, moves) {
  const face = faceFor(card, stat);
  return robinApplied("rotate", card, moves)
    ? opposite(face) : face;
}

function chairTurns(side, moves, layout = layoutFor(side)) {
  const turns = new Set();
  for (const [index, card] of layout.entries()) {
    if (!card?.turnsNeighbors || state.muted.has(card) || applied("mute", card) || robinApplied("mute", card, moves) ||
        faceAfterMps(card, statFor(side), moves) !== "defense") continue;
    for (const neighbor of [layout[index - 1], layout[index + 1]]) {
      if (!neighbor || state.riskyLocks.has(neighbor) || state.frozen.has(neighbor) || applied("freeze", neighbor) || robinApplied("freeze", neighbor, moves)) continue;
      if (turns.has(neighbor)) turns.delete(neighbor);
      else turns.add(neighbor);
    }
  }
  return turns;
}

function displayedTurns(side, moves) {
  if (state.step === "layout" || state.step === "manipulate") return chairTurns(side, moves);
  return state.chairTurns;
}

function activeFace(card, stat, moves = state.robinMoves, turns = state.chairTurns) {
  if (state.riskyLocks.has(card)) return "defense";
  const face = faceAfterMps(card, stat, moves);
  return turns?.has(card) ? opposite(face) : face;
}

function startingValue(side, stat) {
  const base = stat === "attack" ? traits[side].attack + visitorModifier(side, "attack")
    : traits[side].guard + visitorModifier(side, "guard") + (traits[side].protection ?? 0) - state.nextDefense[side].penalty;
  return base + state.cartons[side] * cartonCover[stat];
}

function countsInLayout(card, moves) {
  return card && !state.muted.has(card) && !applied("mute", card) && !robinApplied("mute", card, moves);
}

function whiteboardBonus(card, index, face, stat, layout) {
  return stat === "defense" && face === "defense" && index + 1 < layout.length && !layout[index + 1]
    ? card?.emptyRightDefense ?? 0 : 0;
}

const whiteboardHint = bonus => "**+" + bonus + "** wenn Slot frei →";
const overloadHint = face => face === "attack"
  ? "Überlast verdoppelt die Karte direkt rechts. Im Angriff trifft sie sicher. Nach dem Bonus bleibt Überlast im Slot und zieht im nächsten Zug rechts das Doppelte ab."
  : "Überlast macht aus dem positiven Wert rechts einen doppelten Abzug. Ohne positiven Wert kostet sie 4 Punkte.";

function coffeeBonus(side, layout, moves, turns) {
  if (statFor(side) !== "attack") return;
  const coffeeIndex = layout.indexOf(abo);
  if (coffeeIndex < 0) return;
  const reduction = cardForSide(abo, side).nextAttackMissReduction;
  if (!reduction || !countsInLayout(abo, moves) || activeFace(abo, "attack", moves, turns) !== "attack") return;
  const target = layout.find((card, index) => {
    if (index <= coffeeIndex || !countsInLayout(card, moves) || card.multiplier) return false;
    const points = card[activeFace(card, "attack", moves, turns)];
    return points > 0 && points + cardValueModifier(card, moves) > 0;
  });
  return { target, reduction };
}

function total(side, roll, moves = state.robinMoves, turns = displayedTurns(side, moves), layout = layoutFor(side), likelihood = 0) {
  const stat = statFor(side);
  const base = startingValue(side, stat);
  let value = base;
  const steps = [];
  const effects = [];
  const riskyUsed = [];
  let extraCartons = 0;
  const attackTalent = side === "player" && stat === "attack" ? talent : undefined;
  let previousHit = false;
  let comboUsed = false;
  let nextDefensePenalty = 0;
  let healingCard;
  let aboHeal = 0;
  const coffee = coffeeBonus(side, layout, moves, turns);
  const rightFactors = layout.map(card => {
    if (!card?.rightMultiplier || !countsInLayout(card, moves)) return 0;
    return rightFactorFor(card, activeFace(card, stat, moves, turns));
  });
  function applyRightEffect(index, points) {
    const factor = rightFactors[index - 1];
    if (!factor) return points;
    if (points > 0) {
      const after = points * factor;
      effects.push({ index, text: signed(points) + " → " + signed(after), negative: factor < 0,
        safe: factor > 0 && layout[index - 1].risky && stat === "attack" });
      if (factor > 0 && layout[index - 1].risky) riskyUsed.push(layout[index - 1]);
      return after;
    }
    if (factor > 0) return points;
    effects.push({ index: index - 1, text: "−" + emptyRiskPenalty + " ohne Ziel", negative: true });
    return points - emptyRiskPenalty;
  }
  for (const [index, card] of layout.entries()) {
    if (!countsInLayout(card, moves)) {
      value += applyRightEffect(index, 0);
      steps.push({ value });
      previousHit = false;
      continue;
    }
    const face = activeFace(card, stat, moves, turns);
    const values = cardForSide(card, side);
    if (face === "attack" && card.healOnAttackFace && !state.keksdoseUsed) healingCard = card;
    if (stat === "attack" && face === "attack" && !state.aboHealingUsed) aboHeal += values.aboHeal ?? 0;
    const multiplying = card.multiplier && face === "attack";
    const rightFactorActive = rightFactors[index] !== 0;
    const safeHit = rightFactors[index - 1] > 0 && layout[index - 1].risky;
    let attackRoll = multiplying && roll ? Math.floor(roll() * 100) : undefined;
    if (multiplying && attackRoll < odds(card, side, index, true).miss) {
      value += applyRightEffect(index, 0);
      steps.push({ value, outcome: "MISS", attackRoll });
      previousHit = false;
      continue;
    }
    const multiplierHit = multiplying && likelihood ? 1 - likelihood * odds(card, side, index, true).miss / 100 : 1;
    if (multiplying) value += value * (card.multiplier - 1) * multiplierHit;
    let points = values[face];
    if (card.firstSlotDefense && stat === "defense" && face === "defense" && index === 0) {
      points += card.firstSlotDefense;
      effects.push({ index, text: signed(card.firstSlotDefense) + " Abwehr aktiv" });
    }
    const emptyRightBonus = whiteboardBonus(card, index, face, stat, layout);
    if (emptyRightBonus) {
      points += emptyRightBonus;
      effects.push({ index, text: "+" + emptyRightBonus + " · Slot frei →" });
    }
    if (stat === "attack" && face === "attack") nextDefensePenalty += values.nextDefensePenalty ?? 0;
    if (!rightFactorActive) points += cardValueModifier(card, moves);
    if (multiplying) points *= multiplierHit;
    const missReduction = coffee?.target === card ? coffee.reduction : 0;
    if (!safeHit && likelihood && stat === "attack" && values[face] > 0 && points > 0) {
      const { miss, critical } = odds(card, side, index, false, missReduction);
      points *= 1 + likelihood * (critical - miss) / 100;
    }
    let outcome;
    let triggered;
    if (roll && !safeHit && stat === "attack" && values[face] > 0 && points > 0) {
      const { miss, critical } = odds(card, side, index, false, missReduction);
      attackRoll = Math.floor(roll() * 100);
      if (attackRoll < miss && !multiplying && index === layout.length - 1 && attackTalent?.id === "timing" &&
          (attackTalent.chance === 100 || roll() * 100 < attackTalent.chance)) {
        attackRoll = Math.floor(roll() * 100);
        triggered = attackTalent.name;
      }
      if (attackRoll < miss) {
        points = 0;
        outcome = "MISS";
      } else if (attackRoll < miss + critical) {
        points *= 2;
        outcome = "CRIT";
      }
    }
    const hit = !multiplying && points > 0;
    if (hit && previousHit && !comboUsed && attackTalent?.id === "pressure") {
      points += attackTalent.bonus;
      triggered = attackTalent.name;
      comboUsed = true;
    }
    previousHit = hit;
    if (stat === "attack" && face === "attack" && card.breaksCartonOnHit && hit && values[face] > 0) {
      extraCartons++;
      if (state.cartons[side === "player" ? "robin" : "player"] > 0) effects.push({ index, text: "Karton extra" });
    }
    value += applyRightEffect(index, points);
    if (index === layout.length - 1) value += applyRightEffect(index + 1, 0);
    steps.push({ value, outcome, attackRoll, triggered });
  }
  if (stat === "defense" && state.nextDefense[side].half) {
    value = Math.floor(value / 2);
  }
  return { base, value: stat === "attack" ? Math.max(0, value) : value, steps, effects, riskyUsed, extraCartons,
    nextDefensePenalty, healingCard, aboHeal };
}

function signed(value) {
  return value < 0 ? "−" + Math.abs(value) : "+" + value;
}

function makeCard(name, details, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card";
  const title = document.createElement("strong");
  title.textContent = name;
  button.append(title);
  if (details) {
    const stats = document.createElement("small");
    stats.textContent = details;
    button.append(stats);
  }
  button.addEventListener("click", onClick);
  return button;
}

function makeCardExpression(value) {
  const expression = document.createElement("span");
  expression.className = "card-expression";
  expression.dataset.effect = value.startsWith("×") ? "multiplier"
    : value.startsWith("−") ? "negative" : value === "+0" ? "neutral" : "positive";
  const operator = document.createElement("span");
  operator.className = "card-operator";
  operator.textContent = value[0];
  const number = document.createElement("span");
  number.className = "card-number";
  number.textContent = value.slice(1);
  expression.append(operator, number);
  return expression;
}

function appendCardText(element, text) {
  for (const part of text.split(/(\*\*[^*]+\*\*|[←→])/)) {
    if (part === "←" || part === "→") {
      const arrow = document.createElement("span");
      arrow.className = "effect-arrow";
      arrow.textContent = part;
      element.append(arrow);
    } else if (part.startsWith("**") && part.endsWith("**")) {
      const key = document.createElement("b");
      key.textContent = part.slice(2, -2);
      element.append(key);
    } else element.append(part);
  }
}

function makeCombatCard(card, side, phase, index, labels, onClick, face = activeFace(card, statFor(side, phase)), modifier = 0, missReduction = 0, safeHit = false) {
  const button = makeCard(card.name, "", onClick);
  const values = cardForSide(card, side);
  button.classList.add("combat-card");
  if (isMultiplier(card)) button.classList.add("multiplier");
  if (card.rightMultiplier) button.classList.add("right-multiplier");
  if (card.risky) button.classList.add("overload");
  const stat = statFor(side, phase);
  const multiplying = card.multiplier && face === "attack";
  const attackPreview = stat === "defense" && face === "defense";
  const expression = (face, modifier = 0) => {
    const rightFactor = rightFactorFor(card, face);
    const rendered = makeCardExpression(rightFactor ? "×" + (rightFactor < 0 ? signed(rightFactor) : rightFactor)
      : card.multiplier && face === "attack" ? "×" + card.multiplier : signed(values[face] + modifier));
    if (rightFactor) {
      const arrow = document.createElement("span");
      arrow.className = "card-direction";
      arrow.textContent = "→";
      rendered.append(arrow);
    }
    if (card.healOnAttackFace && face === "attack") {
      const healing = document.createElement("span");
      healing.className = "card-face-healing";
      healing.classList.toggle("used", state.keksdoseUsed);
      healing.textContent = "+" + card.healOnAttackFace + " LP";
      rendered.append(healing);
    }
    return rendered;
  };
  const top = document.createElement("span");
  top.className = "card-value active";
  const activeValue = expression(face, modifier);
  const hasSpecialEffect = isMultiplier(card) || values.healOnAttackFace || values.turnsNeighbors ||
    values.aboHeal || values.nextDefensePenalty || values.nextAttackMissReduction ||
    values.keepFace || values.firstSlotDefense || card.breaksCartonOnHit || card.emptyRightDefense;
  if (hasSpecialEffect) {
    button.classList.add("special-effect");
    const mark = document.createElement("span");
    mark.className = "special-effect-mark";
    mark.classList.toggle("empty-slot-mark", Boolean(card.emptyRightDefense));
    mark.setAttribute("role", "img");
    mark.setAttribute("aria-label", card.emptyRightDefense ? "Sondereffekt bei freiem Slot rechts" : "Sondereffekt");
    const healing = activeValue.querySelector(".card-face-healing");
    if (healing) {
      const badges = document.createElement("span");
      badges.className = "card-healing-badges";
      healing.replaceWith(badges);
      badges.append(mark, healing);
    } else activeValue.append(mark);
  }
  top.append(activeValue);
  const bottom = document.createElement("span");
  bottom.className = "card-value inactive";
  const displayedRollFace = attackPreview ? "attack" : face;
  const rollsMultiplier = card.multiplier && displayedRollFace === "attack";
  const rollValue = values[displayedRollFace];
  const rollsAttack = stat === "attack" && rollValue > 0 && rollValue + modifier > 0;
  let oddsDescription;
  if (rollsMultiplier || rollsAttack || attackPreview && rollValue > 0) {
    const rollSlot = attackPreview ? undefined : index;
    const { miss, critical } = odds(card, side, rollSlot, rollsMultiplier, missReduction);
    const risk = document.createElement("span");
    risk.className = "card-risk";
    const descriptions = [];
    function addOdds(text, description, name, tone) {
      const label = document.createElement("span");
      label.className = "card-odds";
      if (name) {
        const chance = document.createElement("span");
        chance.dataset.tone = tone;
        chance.textContent = text;
        const type = document.createElement("span");
        type.className = "card-odds-type";
        type.textContent = name;
        label.append(chance, " ", type);
      } else label.textContent = text;
      risk.append(label);
      descriptions.push(description);
    }
    if (safeHit) addOdds("Sicher", "Sicherer Treffer");
    else addOdds(miss + "%", miss + "% MISS", "MISS", miss <= 10 ? "green" : miss <= 25 ? "yellow" : "red");
    if (rollsMultiplier && rollSlot !== undefined) {
      const slotBonus = multiplierSlotMiss[rollSlot];
      addOdds("+" + slotBonus, "+" + slotBonus + " Prozentpunkte für den Slot");
    } else if (!rollsMultiplier && !safeHit) {
      addOdds(critical + "%", critical + "% CRIT", "CRIT", critical < 10 ? "red" : critical < 20 ? "yellow" : "green");
    }
    oddsDescription = descriptions.join(" · ");
    risk.setAttribute("role", "img");
    risk.setAttribute("aria-label", oddsDescription);
    bottom.append(risk);
  }
  bottom.append(expression(opposite(face)));
  const faceElement = document.createElement("span");
  faceElement.className = "card-face";
  const title = button.firstElementChild;
  const caption = document.createElement("span");
  caption.className = "card-caption";
  caption.append(title);
  faceElement.append(top, caption, bottom);
  button.append(faceElement);
  if (card === abo) title.append(" · Abo");
  const rules = [];
  if (values.aboHeal) rules.push(state.aboHealingUsed ? "**Heilung verbraucht**" : "Bis **+" + values.aboHeal + " LP** im Angriff");
  if (values.nextDefensePenalty) rules.push("Danach **−" + values.nextDefensePenalty + " Abwehr**");
  if (values.nextAttackMissReduction) rules.push("**−" + values.nextAttackMissReduction + " PP MISS** für erste Karte rechts");
  if (missReduction) labels.push("Kaffee **−" + missReduction + " PP MISS**");
  if (card.healOnAttackFace && state.keksdoseUsed) rules.push("**Heilung verbraucht**");
  if (card.turnsNeighbors && face === "defense") rules.push("Dreht **beide Nachbarn**");
  if (card.breaksCartonOnHit && face === "attack" && stat === "attack") rules.push("**1 Karton extra** bei Treffer");
  if (card.emptyRightDefense && face === "defense" && stat === "defense") rules.push(whiteboardHint(card.emptyRightDefense));
  if (card.risky) rules.push(face === "attack" ? "**2×** Karte\u00a0→\n**Sicher im Angriff**" : "**−2×** Karte\u00a0→\nSonst **−4**");
  if (values.keepFace) rules.push(values.description.replace("Klebt fest", "**Klebt fest**"));
  if (values.firstSlotDefense) rules.push("**" + signed(values.firstSlotDefense) + " Abwehr** ganz links bei " + signed(values.defense) + " oben");
  if (multiplying && modifier) labels.unshift(signed(modifier));
  const ruleText = rules.length ? rules.join(" · ") : hasSpecialEffect ? values.cardText ?? values.description : "";
  const statusText = [ruleText, ...labels].filter(Boolean).join(" · ");
  if (statusText) {
    const status = document.createElement("small");
    appendCardText(status, statusText);
    caption.append(status);
  }
  const plainStatus = statusText.replaceAll("**", "");
  button.title = [hasSpecialEffect ? card.name + " · Sondereffekt" : card.name, plainStatus].filter(Boolean).join(" · ");
  if (oddsDescription) button.title += " · " + oddsDescription;
  if (card.healOnAttackFace && !state.keksdoseUsed) button.title += " · Bis zu +" + card.healOnAttackFace + " LP am Zugende, wenn der LP-Hinweis oben steht.";
  if (hasSpecialEffect && values.description && !plainStatus.includes(values.description)) button.title += " · " + values.description;
  if (card.risky) button.title += " · " + overloadHint(face);
  return button;
}

function chooseSlot(index) {
  const card = state.slots[index];
  if (state.riskyLocks.has(card)) {
    typeCombatText("hint", "Überlast bleibt für diesen Zug im Slot. Rechts gilt ×−2, ohne positiven Wert −4.");
    return;
  }
  if (state.step === "layout" && state.frozen.has(card)) {
    typeCombatText("hint", "Festgeklebt. Diese Karte bleibt in ihrem Slot.");
    return;
  }
  if (state.step === "carry") {
    if (!canCarry(card) || state.frozen.has(card)) return;
    if (state.carried.includes(card)) state.carried = state.carried.filter(kept => kept !== card);
    else if (state.carried.length < state.carryGoal) state.carried.push(card);
  } else if (state.selected === index) {
    if (!state.carried.includes(card)) state.slots[index] = null;
    state.selected = null;
  } else if (state.selected !== null) {
    const selected = state.selected;
    [state.slots[selected], state.slots[index]] = [state.slots[index], state.slots[selected]];
    state.selected = null;
  } else if (card) {
    state.selected = index;
  }
  render();
}

function moveIntoSlot(card, index, source) {
  const animate = source && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const origin = animate ? source.getBoundingClientRect() : null;
  const flight = animate ? source.cloneNode(true) : null;
  const previous = animate ? stackPositions() : null;
  const battle = state;
  if (flight) battle.flyingCards.add(card);
  state.slots[index] = card;
  state.selected = null;
  render();
  if (!flight) return;
  animateStackShift(previous);
  const destination = boardCard(card).getBoundingClientRect();
  flight.classList.remove("fan-focus");
  flight.classList.add("slot-flight");
  flight.tabIndex = -1;
  flight.setAttribute("aria-hidden", "true");
  Object.assign(flight.style, {
    left: origin.left + "px", top: origin.top + "px",
    width: origin.width + "px", height: origin.height + "px",
  });
  main.append(flight);
  const motion = flight.animate([
    { transformOrigin: "top left", transform: "translate(0, 0) scale(1)" },
    { transformOrigin: "top left", transform: "translate(" + (destination.left - origin.left) + "px, " +
      (destination.top - origin.top) + "px) scale(" + destination.width / origin.width + ", " +
      destination.height / origin.height + ")" },
  ], { duration: 330, easing: "cubic-bezier(.22,.7,.25,1)", fill: "forwards" });
  const finish = () => {
    flight.remove();
    battle.flyingCards.delete(card);
    if (battle === state) boardCard(card)?.classList.remove("arriving");
  };
  void motion.finished.then(finish, finish);
}

function playHandCard(card, source) {
  if (state.step !== "layout") return;
  const index = state.selected ?? state.slots.indexOf(null);
  if (index < 0) return;
  if (state.riskyLocks.has(state.slots[index]) || state.carried.includes(state.slots[index])) {
    typeCombatText("hint", "Wähle einen Platz ohne übernommene Karte.");
    return;
  }
  moveIntoSlot(card, index, source);
}

function reserveCards() {
  return state.hand.filter(card => !state.slots.includes(card) && !state.robin.includes(card));
}

function swapPool(side) {
  const deck = side === "player" ? cards : robinCards;
  return deck.filter(card => !state.slots.includes(card) && !state.robin.includes(card) && !state.hand.includes(card));
}

function canCarry(card, side = cardSide(card)) {
  return state.riskyLocks.has(card) || !state.carryBlocked.has(card) && withinCarryLimit(card, side);
}

function withinCarryLimit(card, side) {
  if (!card) return false;
  const usage = state.multiplierUse[side].get(card);
  return !usage || usage.cycles < multiplierCarryCycles ||
    (usage.cycles === multiplierCarryCycles && usage.round === state.round);
}

function recordMultiplierUse() {
  for (const [side, usageByCard] of Object.entries(state.multiplierUse)) {
    for (const card of layoutFor(side)) {
      if (!isMultiplier(card)) continue;
      const usage = usageByCard.get(card);
      if (usage?.round !== state.round) {
        usageByCard.set(card, { round: state.round, cycles: (usage?.cycles ?? 0) + 1 });
      }
    }
  }
}

function canFreeze(card, side = cardSide(card)) {
  if (!state.second || !isMultiplier(card)) return withinCarryLimit(card, side);
  return multiplierRoundsIncludingCurrent(card, side) < multiplierCarryCycles;
}

function multiplierRoundsIncludingCurrent(card, side) {
  const usage = state.multiplierUse[side].get(card);
  return (usage?.cycles ?? 0) + Number(usage?.round !== state.round);
}

function carryNotice(card, side, carryExpired) {
  if (state.riskyLocks.has(card)) return null;
  if (carryExpired && state.carryBlocked.has(card)) {
    return ["Gesperrt", "Für diese Mitnahme gesperrt"];
  }
  const ownMultiplier = side === "player" && isMultiplier(card);
  if (carryExpired || ownMultiplier && !withinCarryLimit(card, side)) {
    return ["Limit erreicht", "Nach " + multiplierCarryCycles + " Einsatzrunden ist die Karte nicht mehr mitnehmbar."];
  }
  if (!ownMultiplier) return null;
  const remaining = multiplierCarryCycles - multiplierRoundsIncludingCurrent(card, side);
  if (remaining === 0) {
    return ["Letzte Runde", "Letzte Einsatzrunde. Beim nächsten Rundenwechsel endet die Mitnahme."];
  }
  if (remaining === 1) {
    return ["Noch 1 Runde", "Nach dieser Runde kann die Karte noch eine Runde mitgenommen werden."];
  }
  return null;
}

function canTarget(mod, side, card) {
  if (!mod || mod.spent || !card || state.riskyLocks.has(card)) return false;
  if (state.mods.some(other => other !== mod && other.id === mod.id &&
      !other.spent && (other.target === card || other.partner === card))) return false;
  if (mod.id === "ban") return side === "robin" && !state.carryBlocked.has(card);
  if (mod.id === "exchange") {
    const movable = target => target && !state.riskyLocks.has(target) && !state.frozen.has(target) && !applied("freeze", target) &&
      !applied("swap", target) && !state.mods.some(other => other !== mod && other.id === "exchange" &&
        !other.spent && (other.target === target || other.partner === target));
    if (!movable(card)) return false;
    if (state.exchangeFirst) return card !== state.exchangeFirst;
    return [...state.slots, ...state.robin].some(partner => partner !== card && movable(partner));
  }
  if ((mod.id === "swap" || mod.id === "freeze") && state.mods.some(other =>
    other.id === "exchange" && !other.spent && (other.target === card || other.partner === card))) return false;
  if (mod.id === "swap") return swapPool(side).length > 0;
  if (mod.id === "freeze") {
    if (layoutFor(side).filter(target => applied("freeze", target)).length >= carryCount) return false;
    return canFreeze(card, side);
  }
  if (mod.id === "mute") return !state.muted.has(card);
  if (mod.id === "weaken") return !state.muted.has(card);
  return true;
}

function animateTurn(card) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const face = boardCard(card)?.querySelector(".card-face");
  face?.animate([{ transform: "rotate(180deg)" }, { transform: "rotate(0deg)" }],
    { duration: 280, easing: "ease-out" });
}

function assign(side, card) {
  const mod = state.activeMod;
  if (!canTarget(mod, side, card)) return;
  if (mod.id === "exchange") {
    if (!state.exchangeFirst) {
      state.exchangeFirst = card;
      render();
      return;
    }
    mod.target = state.exchangeFirst;
    mod.partner = card;
    state.exchangeFirst = null;
  } else mod.target = card;
  state.activeMod = null;
  render();
  if (mod.id === "rotate") animateTurn(card);
}

function selectMod(mod) {
  const previous = mod.target;
  state.exchangeFirst = null;
  if (previous) {
    mod.target = null;
    mod.partner = null;
    state.activeMod = null;
  } else {
    state.activeMod = state.activeMod === mod ? null : mod;
  }
  render();
  if (previous && mod.id === "rotate") animateTurn(previous);
}

function hasTarget(mod) {
  return state.slots.some(card => canTarget(mod, "player", card))
    || state.robin.some(card => canTarget(mod, "robin", card));
}

function renderBoard(side, planned = []) {
  const own = side === "player";
  const layout = layoutFor(side);
  const moves = state.step === "manipulate" && state.mode === "open" ? planned : state.robinMoves;
  const turns = displayedTurns(side, moves);
  const coffee = coffeeBonus(side, layout, moves, turns);
  const forecast = state.step === "resolve" || state.step === "end" ? null : total(side, undefined, moves, turns, layout);
  const board = byId(own ? "slots" : "enemy-slots");
  board.replaceChildren();
  for (const [index, card] of layout.entries()) {
    const targeting = canTarget(state.activeMod, side, card);
    const assigned = card ? state.mods.filter(mod => !mod.spent && (mod.target === card || mod.partner === card)) : [];
    const firstExchangeTarget = Boolean(card && card === state.exchangeFirst);
    const frozen = state.frozen.has(card);
    const locked = state.riskyLocks.has(card);
    const slotEffects = forecast?.effects.filter(effect => effect.index === index) ?? [];
    const labels = [];
    if (card && (state.muted.has(card) || assigned.some(mod => mod.id === "mute"))) labels.push("Stumm");
    if (assigned.some(mod => mod.id === "freeze")) labels.push("Festkleben geplant");
    if (assigned.some(mod => mod.id === "shield")) labels.push("Versiegelt");
    if (assigned.some(mod => mod.id === "rotate")) labels.push("Gedreht");
    if (state.carryBlocked.has(card)) labels.push("Mitnahme gesperrt");
    else if (state.sealedForNextRound.has(card)) labels.push("Raus zur nächsten Runde");
    if (state.step === "manipulate") {
      if (assigned.some(mod => mod.id === "ban")) labels.push("Mitnahmesperre geplant");
      if (assigned.some(mod => mod.id === "exchange")) labels.push("Tauschpaar");
      if (firstExchangeTarget) labels.push("Erste Tauschkarte");
    }
    if (turns?.has(card)) labels.push("Vom Drehstuhl gedreht");
    if (assigned.some(mod => mod.id === "swap")) {
      labels.push(applied("shield", card) ? "Ersatz blockiert"
        : state.step === "manipulate" ? "Ersatz geplant" : "Ersetzt");
    }
    const pending = planned.filter(move => card && (move.target === card || move.partner === card));
    const resolved = state.robinMoves.filter(move => card && (move.target === card || move.partner === card));
    for (const move of pending) labels.push(move.name + (move.blocked ? " blockiert" : " geplant"));
    for (const move of resolved) labels.push(robinMoveLabel(move));
    const carried = own ? state.carried : state.robinCarried;
    const kept = card && carried.includes(card) && state.step !== "carry";
    const carryExpired = state.step === "carry" && card && !canCarry(card, side);
    const onClick = () => state.step === "manipulate" ? assign(side, card) : chooseSlot(index);
    const face = card ? activeFace(card, statFor(side), moves, turns) : null;
    if (card?.multiplier && face === "attack" && statFor(side) === "attack" && countsInLayout(card, moves)) {
      labels.push("Danach ½ Abwehr");
    }
    const button = card ? makeCombatCard(card, side, state.phase, index, labels, onClick,
      face, cardValueModifier(card, moves), coffee?.target === card ? coffee.reduction : 0, slotEffects.some(effect => effect.safe))
      : makeCard("Slot " + (index + 1), "", onClick);
    button.classList.add("board");
    if (!own) button.classList.add("enemy");
    if (!card) button.classList.add("combat-card", "empty");
    if (card === abo) button.classList.add("abo");
    if (state.flyingCards.has(card)) button.classList.add("arriving");
    if (pending.length) button.classList.add("robin-target");
    if (firstExchangeTarget || own && (state.step === "carry" ? carried.includes(card) : state.selected === index)) {
      button.classList.add("selected");
    }
    if (targeting) button.classList.add("target");
    button.disabled = state.step === "manipulate" ? !targeting
      : !own || !["layout", "carry"].includes(state.step) ||
        state.step === "carry" && Boolean(carryExpired || frozen || locked);
    if (own && state.step === "layout" && (frozen || locked)) button.setAttribute("aria-disabled", "true");
    if (own && state.step === "carry") button.setAttribute("aria-pressed", carried.includes(card));
    const slot = document.createElement("div");
    slot.className = "combat-slot";
    slot.append(button);
    const descriptions = [];
    if (frozen || locked) {
      const notice = document.createElement("small");
      notice.id = side + "-frozen-" + index;
      notice.className = "carry-limit frozen-notice";
      notice.textContent = locked ? "Slot-locked" : "Festgeklebt";
      if (locked) notice.title = "Die Karte bleibt für diesen Zug im Slot.";
      descriptions.push(notice.id);
      slot.append(notice);
    }
    if (forecast?.riskyUsed.includes(card)) {
      slotEffects.push({ text: "Danach **Slot-locked** · ×−2 →", negative: true });
    }
    if (forecast && card?.emptyRightDefense && face === "defense" && statFor(side) === "defense" &&
        countsInLayout(card, moves) && !whiteboardBonus(card, index, face, "defense", layout)) {
      slotEffects.push({ text: whiteboardHint(card.emptyRightDefense), conditional: true });
    }
    if (forecast && card?.firstSlotDefense && index > 0 && face === "defense" && statFor(side) === "defense" && countsInLayout(card, moves)) {
      slotEffects.push({ text: card.effectLabel, conditional: true });
    }
    for (const [effectIndex, effect] of slotEffects.entries()) {
      const notice = document.createElement("small");
      notice.id = side + "-card-effect-" + index + "-" + effectIndex;
      notice.className = "slot-effect";
      notice.classList.toggle("negative", Boolean(effect.negative));
      notice.classList.toggle("conditional", Boolean(effect.conditional));
      appendCardText(notice, effect.text);
      descriptions.push(notice.id);
      slot.append(notice);
    }
    if (own && card?.multiplier && face === "attack") {
      const risk = document.createElement("small");
      risk.id = "slot-risk-" + index;
      risk.className = "slot-risk";
      risk.textContent = "+" + multiplierSlotMiss[index] + "% MISS";
      risk.title = "+" + multiplierSlotMiss[index] + " Prozentpunkte MISS für Multiplikatoren";
      descriptions.push(risk.id);
      slot.append(risk);
    }
    const carryStatus = carryNotice(card, side, carryExpired);
    if (carryStatus) {
      const notice = document.createElement("small");
      notice.id = side + "-carry-limit-" + index;
      notice.className = "carry-limit";
      notice.classList.toggle("carry-warning", !carryExpired && withinCarryLimit(card, side));
      const [label, description] = carryStatus;
      notice.textContent = label;
      notice.title = description;
      notice.setAttribute("aria-label", description);
      button.title += " · " + notice.title;
      if (carryExpired) button.classList.add("unavailable");
      descriptions.push(notice.id);
      slot.append(notice);
    }
    if (kept) slot.classList.add("carried-slot");
    if (kept && !locked) {
      const mark = document.createElement("span");
      mark.id = side + "-carry-" + index;
      mark.className = "carry-mark";
      mark.classList.toggle("locked", frozen);
      const description = document.createElement("span");
      description.className = "visually-hidden";
      description.textContent = "Aus der vorherigen Phase übernommen.";
      if (own && !frozen) description.textContent += " Kann in einen anderen Slot verschoben werden.";
      mark.append(description);
      button.title += " · " + description.textContent;
      descriptions.push(mark.id);
      slot.append(mark);
    }
    const planning = state.step === "manipulate";
    const attachments = planning ? [...assigned, ...(firstExchangeTarget ? [state.activeMod] : [])]
      : state.attachments.filter(mp => mp.target === card);
    if (attachments.length) {
      const strip = document.createElement("div");
      strip.className = "attached-mps";
      strip.classList.toggle("pending-tricks", planning);
      strip.id = side + "-tricks-" + index;
      for (const mp of attachments) {
        const tag = document.createElement("span");
        const status = mp.blocked ? "blockiert" : "";
        tag.textContent = mp.name + (status ? " ×" : "");
        if (mp.enemy) tag.classList.add("robin-mp");
        tag.title = (planning ? "Vorgemerkt: " : mp.enemy ? "Gegnerische Trickkarte: " : "Deine Trickkarte: ") +
          mp.name + (status ? " · " + status : "");
        strip.append(tag);
      }
      descriptions.push(strip.id);
      slot.append(strip);
    }
    if (descriptions.length) button.setAttribute("aria-describedby", descriptions.join(" "));
    board.append(slot);
  }
}

function emptyMpSlot() {
  const slot = makeCard("Leer", "", () => {});
  slot.classList.add("mp-card", "mp-empty");
  slot.disabled = true;
  return slot;
}

function highlightMp(row, card) {
  if (row.querySelector(".mp-inspecting") === card) return;
  for (const mp of row.children) mp.classList.toggle("mp-inspecting", mp === card);
}

function inspectMp(row, clientX) {
  // Use the resting positions even while cards are raising or flying in.
  const x = clientX - row.getBoundingClientRect().left;
  let inspected = null;
  for (const card of row.children) {
    if (x < card.offsetLeft) break;
    inspected = card;
  }
  highlightMp(row, inspected?.classList.contains("mp-empty") ? null : inspected);
}

function renderMpTable(step) {
  const options = byId("manipulations");
  options.replaceChildren();
  for (const [index, mod] of state.mods.entries()) {
    if (mod.spent || step === "resolve" && mod.target) continue;
    const assigned = mod.target ? [mod.target.name, mod.partner?.name, "lösen"].filter(Boolean).join(" · ") : "";
    const details = [mod.description, assigned].filter(Boolean).join(" · ");
    const inspection = step === "layout" || step === "carry";
    const button = makeCard(mod.target ? mod.name + " ✓" : mod.name, mod.cardText ?? mod.description, () => {
      if (inspection) highlightMp(options, button);
      else if (step === "manipulate") selectMod(mod);
    });
    button.title = details;
    button.setAttribute("aria-label", mod.name + " · " + details);
    button.classList.add("mp-card", "own-mp");
    button.dataset.mpIndex = index;
    button.dataset.stackId = "mp:" + index;
    button.disabled = !inspection && (step !== "manipulate" || !mod.target && !hasTarget(mod));
    button.classList.toggle("unavailable", inspection || button.disabled);
    button.addEventListener("focus", () => highlightMp(options, button));
    button.classList.toggle("selected", mod === state.activeMod || Boolean(mod.target));
    options.append(button);
  }
  byId("player-mps").hidden = step === "end" || !options.childElementCount;
  const robinSlots = byId("robin-mp-slots");
  robinSlots.replaceChildren();
  for (const spent of state.robinSpent) {
    const card = spent ? emptyMpSlot() : makeCard("Verdeckt", "", () => {});
    if (!spent) card.classList.add("mp-card", "robin-mp", "mp-back");
    card.disabled = true;
    robinSlots.append(card);
  }
}

const damageFrom = (attack, defense) => Math.max(0, Math.max(0, attack) - defense);
const displayValue = value => String(value).replace("-", "−");
const shieldPerLP = 4;
const maxShieldHealing = 2;

function shieldReserveHealing(attack, defense, hp) {
  if (attack <= 0 || hp <= 0 || hp >= maxHealth.player) return 0;
  const surplus = Math.max(0, defense - attack);
  return Math.min(maxShieldHealing, Math.floor(surplus / shieldPerLP), maxHealth.player - hp);
}

function drawHealth(side, { block = 0, incoming = 0, settled = false, healing = 0, shieldForecast } = {}) {
  const attack = Math.max(0, incoming);
  const damage = damageFrom(attack, block);
  const healthLeft = settled ? Math.min(maxHealth[side], Math.max(0, state[side] - damage) + healing) : state[side];
  const guardLeft = Math.max(0, block - attack);
  const lpAtRisk = settled ? 0 : Math.min(damage, healthLeft);
  const guardAtRisk = settled ? 0 : Math.max(0, block) - guardLeft;
  const vitals = byId(side + "-vitals");
  const health = vitals.querySelector(".health-fill");
  const shield = vitals.querySelector(".guard-track");
  const guard = shield.querySelector(".guard-fill");
  const lpPreview = vitals.querySelector(".lp-track .damage-preview");
  const guardPreview = shield.querySelector(".damage-preview");
  const lpPercent = points => points / maxHealth[side] * 100 + "%";
  const guardPercent = points => points / Math.max(1, block) * 100 + "%";
  health.style.width = lpPercent(healthLeft);
  lpPreview.style.left = lpPercent(healthLeft - lpAtRisk);
  lpPreview.style.width = lpPercent(lpAtRisk);
  guard.style.width = guardPercent(settled ? guardLeft : Math.max(0, block));
  guardPreview.style.left = guardPercent(guardLeft);
  guardPreview.style.width = guardPercent(guardAtRisk);
  byId(side).textContent = healthLeft + " LP";
  shield.hidden = statFor(side === "enemy" ? "robin" : "player") === "attack";
  shield.querySelector(".guard-count").textContent = (block < 0 && !settled ? displayValue(block) : guardLeft) + " Abwehr";
  const damageLabel = vitals.querySelector(".damage-count");
  damageLabel.hidden = shield.hidden;
  damageLabel.textContent = damage + " Schaden";
  if (side === "player") {
    const reserve = byId("shield-heal-preview");
    const next = byId("shield-heal-next");
    reserve.hidden = shieldForecast === undefined;
    next.parentElement.hidden = shieldForecast?.missing === undefined;
    if (!reserve.hidden) {
      reserve.textContent = "+" + shieldForecast.healing + " LP";
      reserve.setAttribute("aria-label", "Schildreserve bei normalen Würfen: " + reserve.textContent);
      reserve.toggleAttribute("data-healing", shieldForecast.healing > 0);
    }
    if (!next.parentElement.hidden) {
      next.textContent = "Noch " + shieldForecast.missing + " Abwehr für +" + (shieldForecast.healing + 1) + " LP";
    }
  }
}

function drawScore(side, value) {
  const score = byId((side === "player" ? "player" : "enemy") + "-score");
  const stat = statFor(side);
  score.dataset.stat = stat;
  score.querySelector(".score-amount").textContent = displayValue(value);
  score.querySelector("small").textContent = stat === "attack" ? "Angriff" : "Abwehr";
}

function drawLayoutHeading(side, owner) {
  const heading = byId((side === "player" ? "player" : "enemy") + "-layout-title");
  const stat = statFor(side);
  const base = (traits[side].base ?? traits[side])[stat === "attack" ? "attack" : "guard"];
  const difference = startingValue(side, stat) - base;
  heading.querySelector(".layout-label").textContent = owner + (stat === "attack" ? " Angriff" : " Abwehr");
  heading.querySelector(".layout-base").textContent = displayValue(base);
  const adjustment = heading.querySelector(".layout-adjustment");
  adjustment.hidden = difference === 0;
  adjustment.textContent = difference === 0 ? "" : "(" + signed(difference) + ")";
  adjustment.toggleAttribute("data-penalty", difference < 0);
}

const statsDialog = byId("combat-stats");
const combatGuideDialog = byId("combat-guide");
const combatGuideButton = byId("combat-guide-open");
combatGuideButton.addEventListener("click", () => combatGuideDialog.showModal());
byId("combat-guide-close").addEventListener("click", () => combatGuideDialog.close());
combatGuideDialog.addEventListener("close", () => combatGuideButton.focus({ preventScroll: true }));
let statsSide;

function renderCombatStats(side) {
  const fighter = side === "player" ? "player" : "enemy";
  const profile = traits[side];
  const base = profile.base ?? profile;
  const phase = statFor(side);
  const active = phase === "attack" ? "attack" : "guard";
  const { miss, critical } = odds({}, side);
  const visitor = stat => [visitorModifier(side, stat), state.visit?.visitor.name];
  const cover = stat => [state.cartons[side] * cartonCover[stat], "Kartons vor der Figur"];
  const factors = stat => (profile.influences?.[stat] ?? []).filter(([, source]) => source !== "Grundwert");
  const attack = phase === "attack" ? startingValue(side, "attack")
    : (profile.standardAttack ?? profile.attack) + visitorModifier(side, "attack") + cover("attack")[0];
  const defensePenalty = state.nextDefense[side].penalty;
  const rows = [
    { key: "hp", base: maxHealth[fighter], current: state[fighter],
      changes: [[state[fighter] - maxHealth[fighter], "Fehlende LP"]] },
    { key: "attack", base: base.attack, current: attack,
      changes: [...factors("attack"), visitor("attack"), cover("attack")] },
    { key: "guard", base: base.guard, current: startingValue(side, "defense"),
      changes: [...factors("guard"), visitor("guard"), cover("defense"), [-defensePenalty, "Malus aus dem letzten Angriff"]],
      note: state.nextDefense[side].half ? "Gesamtabwehr nach Karten halbiert" : "" },
    { key: "miss", base: base.miss, current: miss, percent: true,
      changes: [...factors("miss"), visitor("miss")] },
    { key: "critical", base: base.critical, current: critical, percent: true,
      changes: factors("critical") },
  ];

  byId("combat-stats-title").textContent = "Kampfwerte · " + byId(fighter + "-name").textContent;
  const group = byId(fighter + "-group").cloneNode(true);
  const opponent = byId((fighter === "player" ? "enemy" : "player") + "-group").cloneNode(true);
  group.removeAttribute("id");
  opponent.removeAttribute("id");
  byId("combat-stats-group").replaceChildren(group, " vs. ", opponent);
  const values = document.createDocumentFragment();
  for (const { key, base, current, percent, changes, note } of rows) {
    const row = values.appendChild(document.createElement("tr"));
    row.className = "combat-stat-row";
    row.toggleAttribute("data-active", active === key);
    const heading = row.appendChild(document.createElement("th"));
    heading.scope = "row";
    const { label, color } = window.wichtelStatBadges[key];
    const tag = heading.appendChild(document.createElement("span"));
    tag.className = "office-stat-tag";
    tag.textContent = label;
    tag.style.setProperty("--stat-bar", color);
    for (const value of [base, current]) {
      row.insertCell().textContent = displayValue(value) + (percent ? " %" : "");
    }

    const limit = current - base - changes.reduce((sum, [amount]) => sum + amount, 0);
    const visibleChanges = [...changes, [limit, "Begrenzung"]].filter(([amount]) => amount);
    if (!visibleChanges.length && !note) continue;
    const details = values.appendChild(document.createElement("tr")).insertCell();
    details.colSpan = 3;
    const list = details.appendChild(document.createElement("ul"));
    for (const [amount, source] of visibleChanges) {
      const item = list.appendChild(document.createElement("li"));
      const label = item.appendChild(document.createElement("span"));
      if (source.startsWith("Gruppenvorteil ")) {
        const pairing = document.createElement("span");
        pairing.className = "combat-stat-pairing";
        pairing.append(group.cloneNode(true), " vs. ", opponent.cloneNode(true));
        label.append("Gruppenvorteil ", pairing);
      } else {
        label.textContent = source;
      }
      const change = item.appendChild(document.createElement("span"));
      change.textContent = signed(amount) + (percent ? " %-Pkt." : "");
      change.dataset.change = (key === "miss" ? amount < 0 : amount > 0) ? "good" : "bad";
    }
    if (note) list.appendChild(document.createElement("li")).textContent = note;
  }
  byId("combat-stats-values").replaceChildren(values);
}

for (const [fighter, side] of [["player", "player"], ["enemy", "robin"]]) {
  for (const trigger of ["figure", "base"]) {
    byId(fighter + "-" + trigger + "-stats").addEventListener("click", () => {
      statsSide = side;
      renderCombatStats(side);
      statsDialog.showModal();
    });
  }
}
statsDialog.addEventListener("click", () => statsDialog.close());

function renderPhaseValues(moves) {
  const { phase, step, lastTotals } = state;
  const attack = phase === "attack";
  const own = lastTotals?.player ?? total("player", undefined, moves).value;
  const robin = lastTotals?.robin ?? total("robin", undefined, moves).value;
  drawScore("player", own);
  drawScore("robin", robin);
  const forecast = ["layout", "manipulate", "reveal"].includes(step);
  const defender = attack ? robin : own;
  const attacker = attack ? own : robin;
  const defenseHealth = step === "resolve" ? { block: defender, settled: true }
    : forecast ? { block: defender, incoming: attacker } : {};
  if (forecast && !attack) {
    const healing = shieldReserveHealing(attacker, defender, state.player);
    const canHealMore = attacker > 0 && healing < Math.min(maxShieldHealing, maxHealth.player - state.player);
    defenseHealth.shieldForecast = {
      healing,
      missing: canHealMore ? attacker + (healing + 1) * shieldPerLP - defender : undefined,
    };
  }
  drawHealth("player", attack ? {} : defenseHealth);
  drawHealth("enemy", attack ? defenseHealth : {});
}

function render() {
  const { phase, step } = state;
  const progress = byId("combat-progress");
  const turn = "Runde " + state.round + " · Zug " + (state.second ? 2 : 1) + "/2";
  if (progress.textContent !== turn) progress.textContent = turn;
  const choosingCards = ["layout", "carry", "manipulate"].includes(step);
  if (office && choosingCards) {
    const preview = office.prepare({ phase });
    traits = { player: preview.player, robin: preview.robin };
    talent = preview.talent;
  }
  const talentLabel = byId("office-round-talent");
  talentLabel.hidden = !office || !talent;
  talentLabel.textContent = talent?.name ?? "";
  const finished = step === "end";
  renderVisit(finished);
  const attack = phase === "attack";
  drawLayoutHeading("player", attack ? "Dein" : "Deine");
  const name = enemyName();
  drawLayoutHeading("robin", name + (/[sxzß]$/i.test(name) ? "’" : "s"));
  if (statsDialog.open) renderCombatStats(statsSide);
  const choosingCarry = step === "carry";
  if (step === "manipulate" && state.mode === "hidden" && !state.robinLocked) state.robinLocked = chooseRobinMoves();
  const enteringStep = main.dataset.step !== step;
  main.dataset.step = step;
  main.toggleAttribute("data-targeting", step === "manipulate" && Boolean(state.activeMod));
  const planned = step === "manipulate" && state.mode === "open" ? plannedRobinMoves() : [];
  const moves = step === "manipulate" ? planned : state.robinMoves;
  renderPhaseValues(moves);
  byId("enemy-section").hidden = finished;
  byId("robin-side").hidden = finished;
  byId("enemy-heading").hidden = finished;
  const carryRemaining = state.carryGoal - state.carried.length;
  const turns = displayedTurns("player", moves);
  const selectedCard = state.slots[state.selected];
  const selectedOverloadHint = selectedCard?.risky && overloadHint(activeFace(selectedCard, statFor("player"), moves, turns));
  const layoutReady = state.slots.every((card, index, layout) => {
    const left = layout[index - 1];
    return card || countsInLayout(left, moves) &&
      whiteboardBonus(left, index - 1, activeFace(left, statFor("player"), moves, turns), statFor("player"), layout);
  });
  const mpHint = state.activeMod?.id === "exchange"
    ? state.exchangeFirst ? "Wähle die zweite Karte für den Tausch."
      : "Wähle die erste Karte in einer der beiden Auslagen."
    : state.activeMod ? "Tippe eine markierte Karte an."
      : attack ? "Wähle bei Bedarf Trickkarten und tippe auf „Angreifen“."
        : "Wähle bei Bedarf Trickkarten und tippe auf „Abwehren“.";
  typeCombatText("hint", {
    end: "Starte einen neuen Kampf.",
    carry: state.carryGoal === 0 ? "Tippe auf „Weiter“."
      : carryRemaining === 0 ? "Bestätige die Kartenmitnahme."
      : carryRemaining === 1 ? "Wähle noch eine Karte zum Behalten." : "Wähle zwei Karten zum Behalten.",
    layout: selectedOverloadHint || (state.selected !== null ? "Tippe zum Umsortieren auf einen anderen Slot."
      : layoutReady ? "Tippe auf „Karten festlegen“."
      : attack ? "Lege Karten für deinen Angriff." : "Lege Karten für deine Abwehr."),
    manipulate: mpHint,
    reveal: "Warte kurz.",
    resolve: acknowledgeResult ? "Tippe auf „Weiter“." : "Warte kurz.",
  }[step]);
  renderBoard("player", planned);
  renderBoard("robin", planned);
  byId("center-strip").scrollTop = 0;

  const handSection = byId("hand-section");
  const layingOut = step === "layout";
  const aboInPlay = state.slots.includes(abo) || state.robin.includes(abo);
  if (layingOut || choosingCarry || finished) byId("player-side").style.removeProperty("--locked-player-height");
  handSection.classList.toggle("hand-concealed", finished);
  handSection.inert = finished;
  const hand = byId("hand");
  const dealt = [];
  hand.replaceChildren();
  for (const card of reserveCards()) {
    const button = makeCombatCard(card, "player", phase, undefined, [], event => playHandCard(card, event.currentTarget));
    button.dataset.stackId = "hand:" + card.name;
    if (!layingOut) {
      button.classList.add("board", "unavailable");
      button.setAttribute("aria-disabled", "true");
    }
    hand.append(button);
    if (state.dealPending?.includes(card)) dealt.push(button);
  }
  if (!aboInPlay && !state.aboUsed) {
    const startCard = makeCombatCard(abo, "player", phase, undefined, [], event => playHandCard(abo, event.currentTarget));
    startCard.classList.add("abo", "board", "start-card");
    startCard.dataset.stackId = "hand:abo";
    if (!layingOut) {
      startCard.classList.add("unavailable");
      startCard.setAttribute("aria-disabled", "true");
    }
    startCard.setAttribute("aria-label", "Abo-Karte " + abo.name + " · " + cardForSide(abo, "player").description);
    hand.append(startCard);
    if (state.dealPending && state.round === 1 && !state.second) dealt.push(startCard);
  }
  hand.style.setProperty("--fan-count", Math.max(2, hand.children.length));
  renderMpTable(step);
  const confirm = byId("confirm");
  confirm.textContent = {
    end: "Neuer Kampf",
    carry: state.carried.length !== state.carryGoal ? state.carried.length + " von " + state.carryGoal + " gewählt"
      : state.carryGoal === 0 ? "Weiter" : state.carryGoal + (state.carryGoal === 1 ? " Karte behalten" : " Karten behalten"),
    layout: "Karten festlegen",
    manipulate: attack ? "Angreifen" : "Abwehren",
    reveal: "Trickkarten werden aufgedeckt …",
    resolve: "Wird aufgelöst …",
  }[step];
  confirm.disabled = step === "resolve" || step === "reveal" || Boolean(state.exchangeFirst) ||
    (step === "carry" ? carryRemaining !== 0 : step === "layout" && !layoutReady);
  fitCards();
  openFan(Math.min(state.fanFocus, hand.children.length - 1));
  if (state.dealPending && (layingOut || choosingCarry)) {
    state.dealPending = null;
    if (choosingCarry) {
      for (const card of state.turningCards) animateTurn(card);
      state.turningCards = [];
    }
    const lead = choosingCarry ? 180 : 0;
    animateDeal(dealt, lead);
    if (!state.second) {
      animateDeal(byId("manipulations").children, lead);
      animateDeal(byId("robin-mp-slots").children, lead);
    }
  }
}

function animateDeal(cards, lead) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  Array.from(cards).forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const fromLeft = -Math.max(110, rect.right + 18);
    const fromBottom = Math.max(34, innerHeight - rect.top + 10);
    const landed = { transform: "translate(0, 0) rotate(0deg) scale(1)", opacity: 1 };
    const outside = { transform: "translate(" + fromLeft + "px, " + fromBottom +
      "px) rotate(-17deg) scale(.8)", opacity: 0 };
    card.animate([
      outside,
      { transform: "translate(-16px, 6px) rotate(-4deg) scale(1.02)", opacity: 1, offset: .78 },
      landed,
    ], {
      duration: 430,
      delay: lead + index * 70,
      easing: "ease-out",
      fill: "backwards",
    });
  });
}

function stackPositions() {
  const buttons = byId("hand-section").querySelectorAll("[data-stack-id]");
  return new Map(Array.from(buttons, button => [button.dataset.stackId, button.getBoundingClientRect()]));
}

function animateStackShift(previous) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const button of byId("hand-section").querySelectorAll("[data-stack-id]")) {
    const from = previous.get(button.dataset.stackId);
    if (!from) continue;
    const to = button.getBoundingClientRect();
    const transform = getComputedStyle(button).transform;
    const base = transform === "none" ? "" : " " + transform;
    button.animate([
      { transformOrigin: "top left", transform: "translate(" + (from.left - to.left) + "px, " +
        (from.top - to.top) + "px) scale(" + from.width / to.width + ", " + from.height / to.height + ")" + base },
      { transformOrigin: "top left", transform: transform },
    ], { duration: 230, easing: "ease-out" });
  }
}

function fitCards() {
  const slots = byId("slots");
  const gap = parseFloat(getComputedStyle(slots).columnGap);
  const width = (slots.getBoundingClientRect().width - gap * (slotCount - 1)) / slotCount;
  main.style.setProperty("--card-width", width + "px");
}

function beginCarry(facesBeforeSwitch) {
  for (const card of state.frozen.keys()) {
    if (!canCarry(card)) state.frozen.delete(card);
  }
  const previousFaces = state.carryFaces;
  state.carryFaces = new Map();
  for (const { card, face } of facesBeforeSwitch) {
    if (!state.second) state.carryFaces.set(card, state.frozen.has(card) ? face : opposite(face));
    else if (card.keepFace) state.carryFaces.set(card, face);
    else if (previousFaces.has(card)) state.carryFaces.set(card, opposite(previousFaces.get(card)));
  }
  state.turningCards = facesBeforeSwitch
    .filter(({ card, side, face }) => face !== activeFace(card, statFor(side)))
    .map(({ card }) => card);
  state.step = "carry";
  state.carried = state.slots.filter(card => state.frozen.has(card) || state.riskyLocks.has(card));
  state.carryGoal = Math.max(state.carried.length, Math.min(carryCount, state.slots.filter(card => canCarry(card)).length));
  state.selected = null;
  state.lastTotals = null;
  const retained = state.second ? reserveCards() : [];
  state.hand = drawHand([...state.slots, ...state.robin], retained);
  state.dealPending = state.hand.slice(retained.length);
  state.fanFocus = -1;
}

function finishCarry() {
  state.robinCarried = chooseRobinCarry();
  const count = slotCount - state.robinCarried.length;
  const pool = swapPool("robin");
  const replacements = draw(pool, Math.min(pool.length, count));
  replacements.push(...draw(swapPool("player"), count - replacements.length));
  state.robin = state.robin.map(card => state.robinCarried.includes(card) ? card : replacements.shift());
  for (const card of state.muted) {
    if (!state.robinCarried.includes(card) && !state.carried.includes(card)) state.muted.delete(card);
  }
  for (const card of state.sealedForNextRound) {
    if (!state.robinCarried.includes(card) && !state.carried.includes(card)) state.sealedForNextRound.delete(card);
  }
  state.carryBlocked.clear();
  state.hand.push(...state.carried.filter(card => cards.includes(card)));
  state.slots = state.slots.map(card => state.carried.includes(card) ? card : null);
  for (const card of state.carryFaces.keys()) {
    if (!state.carried.includes(card) && !state.robinCarried.includes(card)) state.carryFaces.delete(card);
  }
  Object.assign(state, { step: "layout", selected: null });
}

async function animateResolution(own, robin, attack, damage) {
  const defendingScore = attack ? "robin" : "player";
  const attackingScore = attack ? "player" : "robin";
  const defender = attack ? robin : own;
  const attacker = attack ? own : robin;
  state.lastTotals = { [defendingScore]: defender.value, [attackingScore]: Math.max(0, attacker.base) };
  state.step = "resolve";
  render();
  for (const [index, step] of defender.steps.entries()) {
    if (step.outcome) boardCard(layoutFor(defendingScore)[index]).dataset.result = step.outcome;
  }
  const defendingSide = attack ? "enemy" : "player";
  const defendingFighter = byId(defendingSide + "-fighter");
  const attackingFighter = byId((attack ? "player" : "enemy") + "-fighter");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const attackerSlots = byId(attack ? "slots" : "enemy-slots");
  function showAttack(value, previousValue, outcome) {
    state.lastTotals[attackingScore] = Math.max(0, value);
    drawScore(attackingScore, state.lastTotals[attackingScore]);
    drawHealth(defendingSide, { block: defender.value, incoming: value, settled: true });
    const remaining = Math.max(0, defender.value - Math.max(0, value));
    defendingFighter.toggleAttribute("data-guarding", remaining > 0);
    if (outcome) defendingFighter.dataset.result = outcome;
    if (outcome === "MISS") {
      attackingFighter.dataset.move = "miss";
      defendingFighter.dataset.move = "dodge";
    } else if (outcome === "CRIT" || Math.max(0, value) > Math.max(0, previousValue)) {
      attackingFighter.dataset.move = "strike";
      defendingFighter.dataset.move = damageFrom(value, defender.value) > damageFrom(previousValue, defender.value)
        ? "hit" : "block";
    }
  }
  async function finishReaction(tail) {
    await pause(700);
    delete attackingFighter.dataset.move;
    delete defendingFighter.dataset.move;
    delete defendingFighter.dataset.result;
    await pause(tail);
  }
  defendingFighter.toggleAttribute("data-guarding", defender.value > 0);
  const defenseOutcome = defender.steps.find(step => step.outcome)?.outcome;
  if (defenseOutcome) {
    defendingFighter.dataset.result = defenseOutcome;
    await pause(450);
    delete defendingFighter.dataset.result;
  }
  if (attacker.base > 0) {
    showAttack(attacker.base, 0);
    await finishReaction(reduced ? 150 : 200);
  }
  for (const [index, step] of attacker.steps.entries()) {
    const card = attackerSlots.children[index].firstElementChild;
    card.classList.add("resolving");
    if (step.outcome) card.dataset.result = step.outcome;
    if (step.triggered) card.dataset.talent = step.triggered;
    showAttack(step.value, attacker.steps[index - 1]?.value ?? attacker.base, step.outcome);
    await finishReaction(reduced ? 150 : 400);
    card.removeAttribute("data-talent");
    card.classList.remove("resolving");
  }
  defendingFighter.removeAttribute("data-guarding");
  state.lastTotals = { player: own.value, robin: robin.value };
  drawScore(attackingScore, attacker.value);
  const survivingHP = state.player - (attack ? 0 : damage);
  const missingHP = maxHealth.player - survivingHP;
  const shieldHealing = attack ? 0 : shieldReserveHealing(attacker.value, defender.value, survivingHP);
  const healing = own.healingCard && survivingHP > 0
    ? Math.min(own.healingCard.healOnAttackFace, missingHP - shieldHealing) : 0;
  const survivingEnemy = state.enemy - (attack ? damage : 0);
  const enemyHealing = robin.healingCard && survivingEnemy > 0
    ? Math.min(robin.healingCard.healOnAttackFace, maxHealth.enemy - survivingEnemy) : 0;
  const aboHealing = attack
    ? Math.min(own.aboHeal, missingHP - shieldHealing - healing)
    : Math.min(robin.aboHeal, maxHealth.enemy - survivingEnemy - enemyHealing);
  if (healing || shieldHealing || (attack && aboHealing)) drawHealth("player", {
    block: attack ? 0 : defender.value, incoming: attack ? 0 : attacker.value, settled: true,
    healing: healing + shieldHealing + (attack ? aboHealing : 0),
  });
  if (healing) boardCard(own.healingCard).dataset.heal = "+" + healing + " LP";
  if (enemyHealing || (!attack && aboHealing)) {
    drawHealth("enemy", { block: attack ? defender.value : 0, incoming: attack ? attacker.value : 0,
      settled: true, healing: enemyHealing + (attack ? 0 : aboHealing) });
  }
  if (enemyHealing) boardCard(robin.healingCard).dataset.heal = "+" + enemyHealing + " LP";
  if (aboHealing) boardCard(abo).dataset.heal = "+" + aboHealing + " LP";
  const destroyedCartons = Math.min(state.cartons[defendingScore], Number(attacker.value > 0) + attacker.extraCartons);
  if (destroyedCartons > 0) {
    state.cartons[defendingScore] -= destroyedCartons;
    drawCartons(defendingScore);
  }
  typeCombatText("hint", "Tippe auf „Weiter“.");
  const confirm = byId("confirm");
  confirm.textContent = "Weiter";
  confirm.disabled = false;
  await new Promise(resolve => { acknowledgeResult = resolve; });
  return { healing, shieldHealing, enemyHealing, aboHealing };
}

function boardCard(card) {
  const side = cardSide(card);
  const index = layoutFor(side).indexOf(card);
  return byId(side === "player" ? "slots" : "enemy-slots").children[index]?.firstElementChild;
}

function clearMpSource(source, enemy) {
  if (enemy) source.replaceWith(emptyMpSlot());
  else {
    source.remove();
    byId("player-mps").hidden = !byId("manipulations").childElementCount;
  }
}

async function flyMp(source, target, name, enemy) {
  const origin = source.getBoundingClientRect();
  const destination = target.getBoundingClientRect();
  const slot = target.parentElement;
  const badges = slot.querySelector(".attached-mps") ?? slot.querySelector(".carry-limit") ?? slot.querySelector(".slot-risk");
  const clipped = enemy ? Math.max(0, byId("robin-side").getBoundingClientRect().top - origin.top) : 0;
  const startClip = "inset(" + Math.min(origin.height, clipped) + "px 0 0)";
  const flight = document.createElement("div");
  flight.className = "mp-flight " + (enemy ? "robin-mp" : "own-mp");
  flight.setAttribute("aria-hidden", "true");
  Object.assign(flight.style, {
    left: origin.left + "px", top: origin.top + "px",
    width: origin.width + "px", height: origin.height + "px",
  });
  const token = document.createElement("div");
  token.className = "mp-flight-token";
  const front = document.createElement("span");
  front.className = "mp-flight-face mp-flight-front";
  front.textContent = name;
  token.append(front);
  if (enemy) {
    const back = document.createElement("span");
    back.className = "mp-flight-face mp-flight-back";
    back.textContent = "Verdeckt";
    token.append(back);
  }
  flight.append(token);
  const width = Math.min(innerWidth, document.documentElement.clientWidth);
  const side = destination.left + destination.width / 2 < width / 2 ? 1 : -1;
  const miniWidth = Math.min(42, destination.width);
  const scale = miniWidth / origin.width;
  const miniatureHeight = origin.height * scale;
  const x = destination.left + destination.width / 2 - origin.left - origin.width / 2;
  const bottom = badges?.getBoundingClientRect().bottom ?? destination.bottom;
  const y = bottom + 2 + miniatureHeight / 2 - origin.top - origin.height / 2;
  const arrival = "translate(" + x + "px, " + y + "px) scale(" + scale + ")";
  clearMpSource(source, enemy);
  document.body.append(flight);
  const motion = flight.animate([
    { transform: "translate(0, 0) scale(1)", clipPath: startClip },
    { transform: "translate(" + (x * 0.53 + side * 26) + "px, " + (y * 0.42 - 34) + "px) rotate(" + side * 13 + "deg) scale(.8)", clipPath: "inset(0px)", offset: 0.55 },
    { transform: arrival, clipPath: "inset(0px)" },
  ], { duration: 760, easing: "ease-in-out", fill: "forwards" });
  if (enemy) {
    token.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }],
      { duration: 460, delay: 110, fill: "forwards" });
  }
  await motion.finished;
  return flight;
}

function robinMoveLabel(move) {
  if (move.blocked) return move.name + " blockiert";
  if (move.countered) return move.countered;
  if (move.id === "shield") return "Versiegelt";
  if (move.id === "swap") return "Ersetzt";
  if (move.id === "exchange") return "Getauscht";
  if (move.id === "rotate") return "Von " + enemyName() + " gedreht";
  return move.name;
}

function replaceCard(side, slot, pool) {
  const layout = layoutFor(side);
  const [replacement] = draw(pool, 1);
  state.carryFaces.delete(layout[slot]);
  state.sealedForNextRound.delete(layout[slot]);
  layout[slot] = replacement;
  return replacement;
}

function exchangeCards(first, second) {
  const firstLayout = layoutFor(cardSide(first));
  const secondLayout = layoutFor(cardSide(second));
  const firstSlot = firstLayout.indexOf(first);
  const secondSlot = secondLayout.indexOf(second);
  firstLayout[firstSlot] = second;
  secondLayout[secondSlot] = first;
}

async function resolvePhase() {
  const command = { phase: state.phase };
  if (state.visit?.firstCycle === state.round && !state.second && state.visit.healing) {
    command.visitHealing = state.visit.healing;
  }
  if (office) {
    const preview = office.prepare(command);
    traits = { player: preview.player, robin: preview.robin };
    talent = preview.talent;
    state.player = preview.playerHP;
    state.enemy = preview.enemyHP;
  }
  const playerMoves = [...state.mods.entries()].filter(([, mod]) => !mod.spent && mod.target)
    .sort(([, a], [, b]) => mpPriority(a) - mpPriority(b));
  const enemyPlan = plannedRobinMoves();
  const enemySeals = new Set(enemyPlan.filter(move => move.id === "shield" && !move.blocked).map(move => move.target));
  if (playerMoves.length || enemyPlan.length) {
    state.step = "reveal";
    render();
    window.scrollTo(0, 0);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    async function showMp(source, target, name, enemy) {
      if (!reduced) return flyMp(source, boardCard(target), name, enemy);
      clearMpSource(source, enemy);
      return null;
    }
    for (const [index, mod] of playerMoves) {
      if (!mod.target) continue;
      const target = mod.target;
      const side = cardSide(target);
      const source = byId("manipulations").querySelector('[data-mp-index="' + index + '"]');
      const partner = mod.partner;
      const flight = await showMp(source, target, mod.name, false);
      let blocked = false;
      if (mod.id === "shield") {
        state.sealedForNextRound.add(target);
      } else if (mod.id === "swap") {
        const pool = swapPool(side);
        blocked = applied("shield", target) || !pool.length;
        if (!blocked) {
          const replacement = replaceCard(side, layoutFor(side).indexOf(target), pool);
          for (const [otherIndex, other] of playerMoves) {
            if (other !== mod && other.target === target) {
              other.target = null;
              const button = byId("manipulations").querySelector('[data-mp-index="' + otherIndex + '"]');
              button.querySelector("small")?.remove();
              button.classList.remove("selected");
              button.title = other.description;
              button.setAttribute("aria-label", other.name + " · " + other.description);
            }
          }
          mod.target = replacement;
        }
      } else if (mod.id === "ban") {
        blocked = enemySeals.has(target);
        if (!blocked) {
          state.carryBlocked.add(target);
        }
      } else if (mod.id === "exchange") {
        blocked = [target, partner].some(card => applied("shield", card) || enemySeals.has(card));
        if (!blocked) {
          exchangeCards(target, partner);
        }
        state.attachments.push({ target: partner, name: mod.name, enemy: false, blocked });
      }
      state.attachments.push({ target: mod.target, name: mod.name, enemy: false, blocked });
      if (partner) {
        renderBoard("player");
        renderBoard("robin");
      } else renderBoard(side);
      flight?.remove();
      await new Promise(resolve => setTimeout(resolve, reduced ? 650 : 450));
    }
    for (const move of plannedRobinMoves(enemyPlan)) {
      move.target = layoutFor(move.side)[move.slot];
      if (move.id === "exchange") move.partner = layoutFor(move.partnerSide)[move.partnerSlot];
      const flight = await showMp(byId("robin-mp-slots").children[move.index], move.target, move.name, true);
      if (move.id === "shield" && !move.blocked) {
        state.sealedForNextRound.add(move.target);
      } else if (move.id === "swap" && !move.blocked) {
        const pool = swapPool(move.side);
        move.blocked = !pool.length;
        if (!move.blocked) move.target = replaceCard(move.side, move.slot, pool);
      } else if (move.id === "exchange" && !move.blocked) {
        move.blocked = [move.target, move.partner].some(card => applied("shield", card) ||
          applied("freeze", card) || state.frozen.has(card));
        if (!move.blocked) exchangeCards(move.target, move.partner);
      } else if (move.id === "ban" && !move.blocked) {
        state.carryBlocked.add(move.target);
      } else if (move.id === "freeze" && !move.blocked) {
        move.blocked = !canFreeze(move.target, move.side) || layoutFor(move.side).filter(card =>
          applied("freeze", card) || robinApplied("freeze", card, state.robinMoves)).length >= carryCount;
      }
      state.robinSpent[move.index] = true;
      state.robinMoves.push(move);
      state.attachments.push({ target: move.target, name: move.name, enemy: true, blocked: move.blocked });
      if (move.partner) state.attachments.push({ target: move.partner, name: move.name, enemy: true, blocked: move.blocked });
      renderBoard(move.side);
      if (move.partnerSide && move.partnerSide !== move.side) renderBoard(move.partnerSide);
      flight?.remove();
      if (move.id === "rotate" && !move.blocked) animateTurn(move.target);
      await new Promise(resolve => setTimeout(resolve, 750));
    }
    if (talent?.id === "control") {
      const candidates = state.robinMoves.filter(move => move.id === "rotate" && move.side === "player" && !move.blocked);
      if (candidates.length && random() * 100 < talent.chance) {
        const [move] = draw(candidates, 1);
        move.countered = talent.name;
        const attachment = state.attachments.findLast(mp => mp.target === move.target && mp.enemy && mp.name === "Drehen");
        attachment.name = "Drehen · zurück";
        renderBoard("player");
        animateTurn(move.target);
        await new Promise(resolve => setTimeout(resolve, 650));
      }
    }
  }
  state.chairTurns = new Set([...chairTurns("player", state.robinMoves), ...chairTurns("robin", state.robinMoves)]);
  if (state.chairTurns.size) {
    if (state.step !== "reveal") {
      state.step = "reveal";
      render();
    } else {
      renderBoard("player");
      renderBoard("robin");
      renderPhaseValues(state.robinMoves);
    }
    for (const card of state.chairTurns) animateTurn(card);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await new Promise(resolve => setTimeout(resolve, 360));
    }
  }
  const attack = state.phase === "attack";
  const own = total("player", random);
  const robin = total("robin", random);
  const damage = attack ? damageFrom(own.value, robin.value) : damageFrom(robin.value, own.value);
  const { healing, shieldHealing, enemyHealing, aboHealing } = await animateResolution(own, robin, attack, damage);
  recordMultiplierUse();
  const attacker = attack ? own : robin;
  const attackingSide = attack ? "player" : "robin";
  const defendingSide = attack ? "robin" : "player";
  state.nextDefense[attackingSide].half ||= layoutFor(attackingSide)
    .some(card => card?.multiplier && countsInLayout(card, state.robinMoves) && activeFace(card, "attack") === "attack");
  state.nextDefense[attackingSide].penalty += attacker.nextDefensePenalty;
  state.nextDefense[defendingSide] = { half: false, penalty: 0 };
  if (attack) {
    state.enemy = Math.max(0, state.enemy - damage);
  } else {
    state.player = Math.max(0, state.player - damage);
  }
  state.player += healing + shieldHealing + (attack ? aboHealing : 0);
  state.enemy += enemyHealing + (attack ? 0 : aboHealing);
  if (healing || enemyHealing) state.keksdoseUsed = true;
  if (aboHealing) state.aboHealingUsed = true;
  state.aboUsed ||= state.slots.includes(abo) || state.robin.includes(abo);
  const facesBeforeSwitch = [
    ...state.slots.map(card => ({ card, side: "player", face: activeFace(card, statFor("player")) })),
    ...state.robin.map(card => ({ card, side: "robin", face: activeFace(card, statFor("robin")) })),
  ];
  const cardInPlay = card => card && layoutFor(cardSide(card)).includes(card);
  state.frozen = new Map(facesBeforeSwitch.filter(({ card }) => applied("freeze", card) ||
    robinApplied("freeze", card, state.robinMoves))
    .map(({ card, face }) => [card, face]));
  state.riskyLocks = new Set([...own.riskyUsed, ...robin.riskyUsed]);
  for (const { card } of facesBeforeSwitch) {
    if (robinApplied("mute", card, state.robinMoves)) state.muted.add(card);
  }
  const usedMp = playerMoves.some(([, mod]) => mod.target);
  for (const mod of state.mods) {
    if (!mod.target) continue;
    if (mod.id === "mute" && cardInPlay(mod.target)) state.muted.add(mod.target);
    mod.spent = true;
    mod.target = null;
    mod.partner = null;
  }
  state.activeMod = null;
  state.chairTurns = null;
  state.attachments = [];
  state.robinMoves = [];
  state.robinLocked = null;
  if (office) {
    const next = office.complete({
      ...command, cards: {
        damage, attack: attacker.value, defense: attack ? robin.value : own.value, healing, shieldHealing, enemyHealing, aboHealing, usedMp,
        attackRoll: attacker.steps.find(step => step.attackRoll !== undefined)?.attackRoll,
        miss: attacker.value === 0 && attacker.steps.some(step => step.outcome === "MISS"),
        critical: attacker.steps.some(step => step.outcome === "CRIT"),
      },
    });
    if (!next) return;
    office.round = next;
    state.player = next.player.hp;
    state.enemy = next.enemy.hp;
  }
  if (!state.player || !state.enemy) {
    state.step = "end";
  } else if (state.second) {
    newCycle(facesBeforeSwitch);
  } else {
    state.phase = opposite(state.phase);
    state.second = true;
    beginCarry(facesBeforeSwitch);
  }
}

byId("confirm").addEventListener("click", async () => {
  if (acknowledgeResult) {
    const next = acknowledgeResult;
    acknowledgeResult = null;
    byId("confirm").disabled = true;
    next();
    return;
  }
  if (state.step === "end") {
    start();
    return;
  }
  if (state.step === "carry") {
    finishCarry();
    render();
    return;
  } else if (state.step === "layout") {
    if (state.mode === "hidden") state.robinLocked = chooseRobinMoves();
    const side = byId("player-side");
    side.style.setProperty("--locked-player-height", side.getBoundingClientRect().height + "px");
    const previous = stackPositions();
    state.fanFocus = -1;
    state.step = "manipulate";
    state.selected = null;
    render();
    animateStackShift(previous);
    return;
  } else if (state.step === "manipulate") {
    await resolvePhase();
  }
  render();
});

const fan = byId("hand");
const ownMps = byId("manipulations");
const opponentMps = byId("robin-mp-slots");

function openFan(index) {
  state.fanFocus = index;
  for (const [position, card] of Array.from(fan.children).entries()) {
    card.classList.toggle("fan-focus", position === index);
    const offset = index < 0 ? 0 : Math.sign(position - index) * 5;
    card.style.setProperty("--fan-offset", offset + "px");
  }
}

function fanIndex(x) {
  const first = fan.firstElementChild;
  const last = fan.lastElementChild;
  if (!first || first === last) return 0;
  const step = (last.offsetLeft - first.offsetLeft) / (fan.children.length - 1);
  const start = fan.getBoundingClientRect().left + 4;
  const index = Math.max(0, Math.min(fan.children.length - 1, Math.floor((x - start) / step)));
  const available = Array.from(fan.children, (card, position) => ({ card, position }))
    .filter(({ card }) => !card.classList.contains("empty"));
  return available.reduce((nearest, { position }) =>
    nearest < 0 || Math.abs(position - index) < Math.abs(nearest - index) ? position : nearest, -1);
}

function bindFanPointer({ row, inspect, canInspect }, adjacent) {
  let finger = null;
  let suppressClick = false;
  let scrubbingRow = null;

  row.addEventListener("pointerdown", event => {
    if (!event.isPrimary) return;
    suppressClick = false;
    if (event.pointerType === "mouse" || !canInspect()) return;
    finger = { id: event.pointerId, x: event.clientX, card: event.target.closest("button:not(:disabled)") };
    inspect(event.clientX);
  });
  row.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && canInspect()) inspect(event.clientX);
  });
  row.addEventListener("pointermove", event => {
    if (!canInspect()) return;
    if (event.pointerType === "mouse") {
      inspect(event.clientX);
      return;
    }
    if (finger?.id !== event.pointerId) return;

    // Pointer capture keeps the gesture on its starting row, even across the gap.
    const { clientX, clientY } = event;
    const overRow = candidate => {
      const { left, right, top, bottom } = candidate.getBoundingClientRect();
      return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
    };
    const overAdjacent = adjacent?.canInspect() && overRow(adjacent.row);
    if (!suppressClick && (overAdjacent || Math.abs(clientX - finger.x) > 7)) {
      suppressClick = true;
      row.setPointerCapture(event.pointerId);
    }
    if (adjacent && !overAdjacent && !overRow(row)) return;
    if (suppressClick) {
      const nextRow = overAdjacent ? adjacent.row : row;
      if (scrubbingRow !== nextRow) {
        scrubbingRow?.removeAttribute("data-scrubbing");
        scrubbingRow = nextRow;
        scrubbingRow.setAttribute("data-scrubbing", "");
      }
    }
    (overAdjacent ? adjacent.inspect : inspect)(clientX);
  });
  const endGesture = () => {
    finger = null;
    scrubbingRow?.removeAttribute("data-scrubbing");
    scrubbingRow = null;
  };
  row.addEventListener("pointerup", event => {
    if (finger?.id !== event.pointerId) return;
    const tapped = !suppressClick && canInspect() ? finger.card : null;
    endGesture();
    if (tapped) {
      suppressClick = true;
      tapped.click();
    }
  });
  const cancel = event => {
    if (finger?.id !== event.pointerId) return;
    endGesture();
  };
  row.addEventListener("pointercancel", cancel);
  row.addEventListener("lostpointercapture", event => {
    if (event.target === row) cancel(event);
  });
  row.addEventListener("click", event => {
    if (!suppressClick || event.detail === 0) return;
    event.stopPropagation();
    event.preventDefault();
  }, true);
}

const canInspectMps = () => ["layout", "carry", "manipulate"].includes(state?.step);
const handFan = { row: fan, inspect: x => openFan(fanIndex(x)), canInspect: () => Boolean(state) };
const ownMpFan = { row: ownMps, inspect: x => inspectMp(ownMps, x), canInspect: canInspectMps };
bindFanPointer(handFan, ownMpFan);
bindFanPointer(ownMpFan, handFan);
bindFanPointer({ row: opponentMps, inspect: x => inspectMp(opponentMps, x), canInspect: canInspectMps });
opponentMps.addEventListener("pointerleave", event => {
  if (event.pointerType === "mouse") highlightMp(opponentMps, null);
});
fan.addEventListener("focusin", event => {
  if (event.target.matches(":focus-visible")) openFan(Array.from(fan.children).indexOf(event.target));
});

window.addEventListener("resize", () => {
  if (!state) return;
  const side = byId("player-side");
  const locked = side.style.getPropertyValue("--locked-player-height");
  if (locked) side.style.removeProperty("--locked-player-height");
  fitCards();
  if (locked) side.style.setProperty("--locked-player-height", side.getBoundingClientRect().height + "px");
});

function setPortrait(side, figure) {
  const head = document.createElement(figure.portrait ? "img" : "span");
  head.className = "fighter-head";
  if (figure.portrait) {
    head.alt = "";
    head.addEventListener("error", () => setPortrait(side, {}), { once: true });
    head.src = "./grafik/" + figure.portrait + "-kopf.png";
  } else head.classList.add("portrait-placeholder");
  byId(side + "-fighter").firstElementChild.replaceWith(head);
}

if (new URLSearchParams(location.search).has("bueroweg")) {
  window.wichtelKartenkampf = {
    start(bridge) {
      office = bridge;
      maxHealth = { player: bridge.round.player.maxHP, enemy: bridge.round.enemy.maxHP };
      setPortrait("player", bridge.figures.player);
      setPortrait("enemy", bridge.figures.enemy);
      const scene = main.querySelector(".combat-scene");
      if (bridge.room) scene.style.setProperty("--combat-room", 'url("./grafik/raeume/' + bridge.room + '.jpg")');
      byId("robin-mps").setAttribute("aria-label", "Gegnerische Trickkarten");
      start();
    },
  };
} else start();
