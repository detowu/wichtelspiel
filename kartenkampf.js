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
  { name: "Volles Risiko", icon: "⚠", attack: 0, defense: 0, multiplier: 2 },
  { name: "Keksdose", icon: "🍪", attack: 0, defense: -2, healOnAttackFace: 4 },
  { name: "Drehstuhl", attack: 1, defense: -1, turnsNeighbors: true },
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
const manipulations = [
  { id: "mute", name: "Stummschalten", description: "Karte zählt bis Rundenende nicht", weight: 1 },
  { id: "freeze", name: "Festkleben", cardText: "Slot und Seite bleiben", description: "Karte behält Slot und Seite beim Wechsel", weight: 2 },
  { id: "boost", name: "Nachschärfen", cardText: "Aktive Seite +2", description: "Die nach dem Drehen aktive Seite erhält +2", weight: 4 },
  { id: "weaken", name: "Malus verstärken", cardText: "Kartenwert −2", description: "Negativer Wert −2", weight: 2 },
  { id: "shield", name: "Versiegeln", cardText: "Blockt Gegner-MPs und eigenen Tausch", description: "Blockt den eigenen Tausch und gegnerische MPs", weight: 1 },
  { id: "rotate", name: "Drehen", cardText: "Andere Seite zählt", description: "Beide Seiten · anderer Wert zählt", weight: 1 },
  { id: "swap", name: "Tauschen", cardText: "Ziehe eine frische Zufallskarte", description: "Beim Bestätigen eine frische Zufallskarte außerhalb der aktuellen Hand ziehen", weight: 2 },
  { id: "ban", name: "Mitnahmesperre", cardText: "Sperrt die nächste Mitnahme", description: "Eine gegnerische Karte scheidet bei der nächsten Mitnahme aus", weight: 2 },
  { id: "exchange", name: "Direkttausch", cardText: "Tauscht zwei Karten nach MP-Wahl", description: "Zwei ausgelegte Karten nach der gegnerischen MP-Wahl tauschen", weight: 1 },
];
const mpPriority = ({ id }) => id === "shield" ? 0 : id === "exchange" ? 1 : id === "swap" ? 2 : 3;
const opponentTactics = [
  { first: 4, second: 3, damageWeight: 0, reserveWeight: 0 },
  { first: 3.5, second: 2.5, damageWeight: 0.1, reserveWeight: 0 },
  { first: 3, second: 2, damageWeight: 0.2, reserveWeight: 0.25 },
  { first: 2.75, second: 1.75, damageWeight: 0.3, reserveWeight: 0.4 },
  { first: 2.5, second: 1.5, damageWeight: 0.45, reserveWeight: 0.55 },
  { first: 2, second: 1.25, damageWeight: 0.6, reserveWeight: 0.7 },
  { first: 1.75, second: 1.1, damageWeight: 0.68, reserveWeight: 0.78 },
  { first: 1.5, second: 1, damageWeight: 0.75, reserveWeight: 0.85 },
];
const standaloneTactics = { first: 2, second: 1, damageWeight: 0, reserveWeight: 0 };
const { angi, robin } = window.wichtelFigurenBasiswerte;
let traits = { player: angi, robin };
const visitors = [
  { id: "siggi", name: "Siggi", arrival: "Siggi trottet herein und schnuppert unter dem Schreibtisch.",
    stay: "Siggi hat es sich unterm Schreibtisch bequem gemacht.", leave: "Siggi zieht weiter. Irgendwo raschelt eine Tüte.",
    side: "player", stats: { miss: 12 }, effect: "Eigene MISS-Chance +12 Prozentpunkte" },
  { id: "elke", name: "Elke", arrival: "Elke kommt mit dem Staubsauger herein. Krümel fliegen aus der Deckung.",
    stay: "Elke saugt jetzt auch unter dem Schreibtisch.", leave: "Elke rollt das Kabel ein und zieht weiter.",
    side: "robin", stats: { guard: -2 }, effect: "Gegnerische Abwehr −2" },
  { id: "michaelM", name: "Michael Mack", portrait: "michael-mack", arrival: "Michael Mack gibt grünes Licht.",
    stay: "Michael Mack bleibt kurz stehen. Die Freigabe lässt sich bestimmt noch als Mail nachreichen.",
    leave: "Michael Mack ist schon auf dem Weg zum nächsten Termin.",
    side: "player", stats: { attack: 1, guard: 1 }, effect: "Eigener Angriff und eigene Abwehr +1" },
];
const slotCount = 4;
const handCount = 6;
const mpCount = 3;
const carryCount = 2;
const multiplierCarryCycles = 2;
const multiplierSlotMiss = [0, 5, 15, 25];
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
  state.visit = { visitor, remaining: 1 + Math.floor(roll() * 3), firstCycle: state.round,
    immune: visitor.id === "siggi" && player?.id === "gabriel" };
}

function visitorModifier(side, stat) {
  const visit = state.visit;
  return visit && !visit.immune && visit.visitor.side === side ? visit.visitor.stats[stat] ?? 0 : 0;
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
  const [phaseStory, phaseEffect] = (office?.round.combatEvent ?? "").split(" · ");
  const openingStory = office?.round.room === "Raum 5"
    ? office.round.enemy.id === "sabrina"
      ? "Sabrina hat den Kalender des Chefs im Griff. Ohne Termin führt der Weg über sie."
      : "VictoriA kümmert sich wie immer um alles. Heute auch darum, wer zum Chef darf."
    : enemyName() + " versperrt den Weg.";
  let story = state.round === 1 && !state.second ? openingStory
    : "Im Büro klappern die Tastaturen. Hier rascheln die Karten.";
  let visitEffect;
  if (visit) {
    story = visit.immune ? "Luke kommt dazu und hält Siggi auf Abstand."
      : visit.firstCycle === state.round && !state.second ? visit.visitor.arrival : visit.visitor.stay;
    visitEffect = (visit.immune ? "Deine MISS-Chance bleibt gleich" : visit.visitor.effect) +
      " · " + visit.remaining + (visit.remaining === 1 ? " Runde" : " Runden");
  } else if (state.departedVisitor && !finished && !state.second) {
    story = state.departedVisitor.leave;
    visitEffect = "Besuchseffekt beendet.";
  }
  if (phaseStory && !finished) story = visit || visitEffect ? story + " " + phaseStory + "!" : phaseStory + "!";
  if (finished) story = state.player ? enemyName() + " gibt den Weg frei." : "Der Büroweg endet hier.";
  if (combatText.get(byId("combat-event"))?.text !== story) byId("combat-event").scrollTop = 0;
  typeCombatText("combat-event", story);
  const { half, penalty } = state.nextDefense[state.phase === "attack" ? "robin" : "player"];
  const effect = finished ? "" : [
    visitEffect, phaseEffect,
    half && (state.phase === "attack" ? "Gegnerische Abwehr halbiert" : "Deine Abwehr halbiert"),
    penalty && "−" + penalty + " Abwehr durch Monster",
  ].filter(Boolean).join(" · ");
  byId("combat-effect").hidden = !effect;
  typeCombatText("combat-effect", effect);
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
  for (const fighter of ["player", "enemy"]) {
    const name = byId(fighter + "-name").textContent;
    byId(fighter + "-figure-stats").setAttribute("aria-label", "Kampfwerte von " + name + " öffnen");
  }
  const time = byId("combat-time");
  time.dateTime = office?.round.time ?? "12:51";
  time.textContent = time.dateTime;
  byId("combat-room").textContent = office?.roomName ?? office?.round.room ?? "Robins Büro";
  const rollCartons = office?.cartonRandom;
  const cartonCount = () => rollCartons ? Math.floor(rollCartons() * (cartonCover.max + 1)) : 0;
  state = { ...maxHealth, round: 0, aboUsed: false, keksdoseUsed: false,
    cartons: { player: cartonCount(), robin: cartonCount() },
    nextDefense: { player: { half: false, penalty: 0 }, robin: { half: false, penalty: 0 } },
    chairTurns: null, frozen: new Map(), carryBlocked: new Set(), multiplierUse: new Map(),
    mode: new URLSearchParams(location.search).get("mp") === "open" ? "open" : "hidden",
    log: "" };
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
    robinMoves: [], robinLocked: null, lastTotals: null,
  });
  if (carryIntoCycle) {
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
const boostBonus = (card, moves) =>
  (applied("boost", card) ? 2 : 0) + (robinApplied("boost", card, moves) ? 2 : 0);
function faceFor(card, stat) {
  const normalFace = state.frozen.get(card) ?? state.carryFaces.get(card) ?? stat;
  return applied("rotate", card) ? opposite(normalFace) : normalFace;
}

function odds(card, side, index, multiplying = false) {
  const slotMiss = multiplying ? multiplierSlotMiss[index] ?? 0 : 0;
  const miss = Math.min(95, Math.max(0, traits[side].miss + visitorModifier(side, "miss") + (card.miss ?? 0) + slotMiss));
  const critical = Math.min(100 - miss, Math.max(0, traits[side].critical + (card.critical ?? 0)));
  return { miss, critical };
}

function opponentScore(moves, damageWeight) {
  const enemy = total("robin", undefined, moves).value;
  const player = total("player", undefined, moves).value;
  const advantage = enemy - player;
  if (!damageWeight) return advantage;
  const enemyAttacks = state.phase === "defense";
  const hp = enemyAttacks ? state.player : state.enemy;
  const damage = enemyAttacks ? damageFrom(enemy, player) : damageFrom(player, enemy);
  // Ein möglicher K. o. wiegt mehr als zusätzliche Punkte nach dem K. o.
  const impact = Math.min(damage, hp) + (damage >= hp ? 4 : 0);
  const healing = enemyAttacks ? shieldReserveHealing(enemy, player, state.player) : 0;
  return (1 - damageWeight) * advantage + damageWeight * (enemyAttacks ? impact - healing : -impact);
}

function nextPhasePotential(id, slots, moves) {
  if (!["rotate", "mute", "boost", "weaken"].includes(id)) return 0;
  let best = 0;
  for (const side of ["player", "robin"]) {
    const stat = statFor(side);
    const sign = side === "robin" ? 1 : -1;
    const choices = slots.filter(slot => slot.side === side && canCarry(slot.target) &&
      !robinApplied("ban", slot.target, moves) &&
      !state.muted.has(slot.target) && !applied("mute", slot.target) && !robinApplied("mute", slot.target, moves))
      .map(({ target }) => {
        const face = faceAfterMps(target, stat, moves);
        const pinned = applied("freeze", target) || robinApplied("freeze", target, moves);
        const next = pinned || target.keepFace ? face
          : opposite(state.carryFaces.get(target) ?? stat);
        return { points: target[next], flip: target[opposite(next)], pinned };
      }).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.points - a.points);
    for (const { points, flip } of choices.slice(0, carryCount)) {
      const gain = id === "rotate" ? sign * (flip - points) : id === "mute" ? -sign * points
        : id === "boost" ? sign * 2 : points < 0 ? -sign * 2 : 0;
      best = Math.max(best, gain);
    }
  }
  return best;
}

function chooseRobinMoves() {
  const moves = [];
  const tactics = opponentTactics[(office?.round.position ?? 0) - 1] ?? standaloneTactics;
  const score = effects => opponentScore(effects, tactics.damageWeight);
  const slots = ["robin", "player"].flatMap(side => layoutFor(side).map((target, slot) => ({ side, slot, target })))
    .filter(({ target }) => target && !applied("shield", target));
  const unspent = state.robinMods.map((mod, index) => ({ ...mod, index }))
    .filter(({ index }) => !state.robinSpent[index]).sort((a, b) => mpPriority(a) - mpPriority(b));
  for (const mod of unspent) {
    const candidates = slots.filter(({ target }) => !moves.some(move =>
      (move.target === target || move.partner === target) &&
      (move.id === mod.id || move.id === "swap" || move.id === "exchange" ||
        (move.id === "shield" && ["swap", "exchange"].includes(mod.id)))));
    const baseline = score(moves);
    const ranked = [];
    for (const slot of candidates) {
      const { side, target } = slot;
      const stat = statFor(side);
      const points = target[faceAfterMps(target, stat, moves)];
      const move = { ...mod, ...slot };
      switch (mod.id) {
        case "shield":
          if (side === "robin") ranked.push({ move, value: points });
          break;
        case "swap": {
          if (side !== "robin") break;
          const pool = swapPool(side);
          if (pool.length) ranked.push({ move, value: pool.reduce((sum, card) => sum + card[stat], 0) / pool.length - points });
          break;
        }
        case "exchange":
          if (side !== "robin" || state.frozen.has(target) || applied("freeze", target)) break;
          for (const partner of candidates) {
            if (partner.side === side || state.frozen.has(partner.target) || applied("freeze", partner.target)) continue;
            const otherStat = statFor(partner.side);
            const value = partner.target[faceFor(partner.target, stat)] - points +
              partner.target[faceFor(partner.target, otherStat)] - target[faceFor(target, otherStat)];
            ranked.push({ move: { ...move, partner: partner.target, partnerSide: partner.side, partnerSlot: partner.slot }, value });
          }
          break;
        case "freeze":
          if (side === "robin" && canFreeze(target) &&
              layoutFor(side).filter(card => applied("freeze", card) || robinApplied("freeze", card, moves)).length < carryCount) {
            ranked.push({ move, value: points });
          }
          break;
        case "ban":
          if (side === "player" && !state.carryBlocked.has(target)) {
            ranked.push({ move, value: Math.max(target.attack, target.defense) });
          }
          break;
        default:
          if (mod.id === "weaken" && (points >= 0 || state.muted.has(target))) break;
          if (mod.id === "mute" && state.muted.has(target)) break;
          ranked.push({ move, value: score([...moves, move]) - baseline });
      }
    }
    ranked.sort((a, b) => b.value - a.value);
    const best = ranked[0];
    if (!best) continue;
    const future = !state.second && tactics.reserveWeight ? nextPhasePotential(mod.id, slots, moves) : 0;
    const minimum = state.second ? tactics.second : Math.max(tactics.first, future * tactics.reserveWeight);
    if (best.value < minimum) continue;
    moves.push(best.move);
  }
  return moves;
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

function chairTurns(side, moves) {
  const layout = layoutFor(side);
  const turns = new Set();
  for (const [index, card] of layout.entries()) {
    if (!card?.turnsNeighbors || state.muted.has(card) || applied("mute", card) || robinApplied("mute", card, moves) ||
        faceAfterMps(card, statFor(side), moves) !== "defense") continue;
    for (const neighbor of [layout[index - 1], layout[index + 1]]) {
      if (!neighbor || state.frozen.has(neighbor) || applied("freeze", neighbor) || robinApplied("freeze", neighbor, moves)) continue;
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
  const face = faceAfterMps(card, stat, moves);
  return turns?.has(card) ? opposite(face) : face;
}

function startingValue(side, stat) {
  const base = stat === "attack" ? traits[side].attack + visitorModifier(side, "attack")
    : traits[side].guard + visitorModifier(side, "guard") + (traits[side].protection ?? 0) - state.nextDefense[side].penalty;
  return base + state.cartons[side] * cartonCover[stat];
}

function total(side, roll, moves = state.robinMoves, turns = displayedTurns(side, moves)) {
  const stat = statFor(side);
  const layout = layoutFor(side);
  const base = startingValue(side, stat);
  let value = base;
  const steps = [];
  const attackTalent = side === "player" && stat === "attack" ? talent : undefined;
  let previousHit = false;
  let comboUsed = false;
  let nextDefensePenalty = 0;
  let healingCard;
  for (const [index, card] of layout.entries()) {
    if (!card || state.muted.has(card) || applied("mute", card) || robinApplied("mute", card, moves)) {
      steps.push({ value, label: card ? "Stumm" : "Leer" });
      previousHit = false;
      continue;
    }
    const face = activeFace(card, stat, moves, turns);
    if (face === "attack" && card.healOnAttackFace && !state.keksdoseUsed) healingCard = card;
    const multiplying = card.multiplier && face === "attack";
    let attackRoll = multiplying && roll ? Math.floor(roll() * 100) : undefined;
    if (multiplying && attackRoll < odds(card, side, index, true).miss) {
      steps.push({ value, label: "MISS", outcome: "MISS", attackRoll });
      previousHit = false;
      continue;
    }
    if (multiplying) value *= card.multiplier;
    let points = card[face];
    if (stat === "defense" && face === "defense" && index === 0) points += card.firstSlotDefense ?? 0;
    if (stat === "attack" && face === "attack") nextDefensePenalty += card.nextDefensePenalty ?? 0;
    points += boostBonus(card, moves);
    if (applied("weaken", card)) points -= 2;
    if (robinApplied("weaken", card, moves)) points -= 2;
    let outcome;
    let triggered;
    if (roll && stat === "attack" && card[face] > 0 && points > 0) {
      const { miss, critical } = odds(card, side);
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
    value += points;
    const label = multiplying ? "×" + card.multiplier : outcome === "CRIT" ? "CRITICAL" : outcome;
    steps.push({ value, outcome, attackRoll, triggered,
      label: label ? label + (points ? " " + signed(points) : "") : signed(points) });
  }
  if (stat === "defense" && state.nextDefense[side].half) {
    value = Math.floor(value / 2);
  }
  return { base, value: stat === "attack" ? Math.max(0, value) : value, steps, nextDefensePenalty, healingCard };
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

function makeCombatCard(card, side, phase, index, labels, onClick, face = activeFace(card, statFor(side, phase)), boost = 0) {
  const button = makeCard(card.name, "", onClick);
  button.classList.add("combat-card");
  if (card.multiplier) button.classList.add("multiplier");
  const stat = statFor(side, phase);
  const multiplying = card.multiplier && face === "attack";
  const attackPreview = index === undefined && stat === "defense" && face === "defense";
  const value = face => card.multiplier && face === "attack" ? "×" + card.multiplier : signed(card[face]);
  const top = document.createElement("span");
  top.className = "card-value active";
  top.append(makeCardExpression(multiplying ? value(face) : signed(card[face] + boost)));
  const bottom = document.createElement("span");
  bottom.className = "card-value inactive";
  const displayedRollFace = attackPreview ? "attack" : face;
  const rollsMultiplier = card.multiplier && displayedRollFace === "attack";
  if (rollsMultiplier || (attackPreview || stat === "attack") && card[displayedRollFace] > 0) {
    const { miss, critical } = odds(card, side, index, rollsMultiplier);
    const risk = document.createElement("span");
    risk.className = "card-risk";
    const missLabel = document.createElement("span");
    missLabel.className = "card-odds";
    missLabel.textContent = miss + "% MISS";
    risk.append(missLabel);
    if (rollsMultiplier && index !== undefined) {
      const slotBonus = document.createElement("span");
      slotBonus.className = "card-odds";
      slotBonus.textContent = "(+" + multiplierSlotMiss[index] + ")";
      risk.append(" ", slotBonus);
    } else if (!rollsMultiplier) {
      const criticalLabel = document.createElement("span");
      criticalLabel.className = "card-odds";
      criticalLabel.textContent = critical + "% CRIT";
      risk.append(" ", criticalLabel);
    }
    (attackPreview ? bottom : top).append(risk);
  }
  bottom.append(makeCardExpression(value(opposite(face))));
  const faceElement = document.createElement("span");
  faceElement.className = "card-face";
  const title = button.firstElementChild;
  if (card.icon) {
    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = card.icon;
    title.prepend(icon);
  }
  const caption = document.createElement("span");
  caption.className = "card-caption";
  caption.append(title);
  faceElement.append(top, caption, bottom);
  button.append(faceElement);
  if (card === abo) title.append(" · Abo");
  if (card.healOnAttackFace && face === "attack" && !state.keksdoseUsed) labels.unshift("+4 LP am Zugende");
  if (card.turnsNeighbors && face === "defense") labels.unshift("Dreht Nachbarn");
  if (card.effectLabel) labels.unshift(card.effectLabel);
  if (multiplying && boost) labels.unshift(signed(boost));
  if (multiplying && stat === "attack" && index !== undefined) labels.push("Danach ½ Abwehr");
  if (labels.length) {
    const status = document.createElement("small");
    status.textContent = labels.join(" · ");
    caption.append(status);
  }
  button.title = [card.name, ...labels].join(" · ");
  return button;
}

function chooseSlot(index) {
  const card = state.slots[index];
  if (state.step === "layout" && state.frozen.has(card)) return;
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
  if (state.carried.includes(state.slots[index])) {
    typeCombatText("hint", "Übernommene Karten bleiben in der Auslage.");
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

function canCarry(card) {
  return !state.carryBlocked.has(card) && withinCarryLimit(card);
}

function withinCarryLimit(card) {
  if (!card) return false;
  const usage = state.multiplierUse.get(card);
  return !usage || usage.cycles < multiplierCarryCycles ||
    (usage.cycles === multiplierCarryCycles && usage.round === state.round);
}

function recordMultiplierUse() {
  for (const card of [...state.slots, ...state.robin]) {
    if (!card?.multiplier) continue;
    const usage = state.multiplierUse.get(card);
    if (usage?.round !== state.round) {
      state.multiplierUse.set(card, { round: state.round, cycles: (usage?.cycles ?? 0) + 1 });
    }
  }
}

function canFreeze(card) {
  if (!state.second || !card.multiplier) return withinCarryLimit(card);
  const usage = state.multiplierUse.get(card);
  const cyclesPlayed = (usage?.cycles ?? 0) + Number(usage?.round !== state.round);
  return cyclesPlayed < multiplierCarryCycles;
}

function canTarget(mod, side, card) {
  if (!mod || mod.spent || !card) return false;
  if (state.mods.some(other => other !== mod && other.id === mod.id &&
      !other.spent && (other.target === card || other.partner === card))) return false;
  if (mod.id === "ban") return side === "robin" && !state.carryBlocked.has(card);
  if (mod.id === "exchange") {
    const movable = target => target && !state.frozen.has(target) && !applied("freeze", target) &&
      !applied("swap", target) && !state.mods.some(other => other !== mod && other.id === "exchange" &&
        !other.spent && (other.target === target || other.partner === target));
    if (!movable(card)) return false;
    if (state.exchangeFirst) return card !== state.exchangeFirst;
    return side === "player" && [...state.slots, ...state.robin].some(partner => partner !== card && movable(partner));
  }
  if ((mod.id === "swap" || mod.id === "freeze") && state.mods.some(other =>
    other.id === "exchange" && !other.spent && (other.target === card || other.partner === card))) return false;
  if (mod.id === "swap") return swapPool(side).length > 0;
  if (mod.id === "freeze") {
    if (layoutFor(side).filter(target => applied("freeze", target)).length >= carryCount) return false;
    return canFreeze(card);
  }
  if (mod.id === "mute") return !state.muted.has(card);
  if (mod.id === "weaken") return card[faceFor(card, statFor(side))] < 0 && !state.muted.has(card);
  return true;
}

function clearInvalidWeakening() {
  for (const mod of state.mods) {
    if (mod.id === "weaken" && mod.target && !canTarget(mod, cardSide(mod.target), mod.target)) mod.target = null;
  }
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
  clearInvalidWeakening();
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
  clearInvalidWeakening();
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
  const board = byId(own ? "slots" : "enemy-slots");
  board.replaceChildren();
  for (const [index, card] of layout.entries()) {
    const targeting = canTarget(state.activeMod, side, card);
    const assigned = state.mods.filter(mod => !mod.spent && (mod.target === card || mod.partner === card));
    const labels = [];
    if (card && (state.muted.has(card) || assigned.some(mod => mod.id === "mute"))) labels.push("Stumm");
    if (assigned.some(mod => mod.id === "freeze") || state.frozen.has(card)) labels.push("Fest");
    if (assigned.some(mod => mod.id === "weaken")) labels.push("−2");
    if (assigned.some(mod => mod.id === "shield")) labels.push("Versiegelt");
    if (assigned.some(mod => mod.id === "rotate")) labels.push("Gedreht");
    if (state.carryBlocked.has(card)) labels.push("Mitnahme gesperrt");
    if (state.step === "manipulate") {
      if (assigned.some(mod => mod.id === "ban")) labels.push("Mitnahmesperre geplant");
      if (assigned.some(mod => mod.id === "exchange")) labels.push("Tauschpaar");
      if (card && card === state.exchangeFirst) labels.push("Erste Tauschkarte");
    }
    if (turns?.has(card)) labels.push("Vom Drehstuhl gedreht");
    if (assigned.some(mod => mod.id === "swap")) {
      labels.push(applied("shield", card) ? "Tausch blockiert"
        : state.step === "manipulate" ? "Tausch geplant" : "Getauscht");
    }
    const pending = planned.filter(move => card && (move.target === card || move.partner === card));
    const resolved = state.robinMoves.filter(move => card && (move.target === card || move.partner === card));
    for (const move of pending) labels.push(move.name + (move.blocked ? " blockiert" : " geplant"));
    for (const move of resolved) labels.push(robinMoveLabel(move));
    const carried = own ? state.carried : state.robinCarried;
    const kept = card && carried.includes(card) && state.step !== "carry";
    const carryExpired = state.step === "carry" && card && !canCarry(card);
    const onClick = () => state.step === "manipulate" ? assign(side, card) : chooseSlot(index);
    const face = card ? activeFace(card, statFor(side), moves, turns) : null;
    const button = card ? makeCombatCard(card, side, state.phase, index, labels, onClick,
      face, boostBonus(card, moves))
      : makeCard("Slot " + (index + 1), "", onClick);
    button.classList.add("board");
    if (!own) button.classList.add("enemy");
    if (!card) button.classList.add("combat-card", "empty");
    if (card === abo) button.classList.add("abo");
    if (state.flyingCards.has(card)) button.classList.add("arriving");
    if (pending.length) button.classList.add("robin-target");
    if (own && (state.step === "carry" ? carried.includes(card)
      : state.selected === index || Boolean(card && card === state.exchangeFirst))) {
      button.classList.add("selected");
    }
    if (targeting) button.classList.add("target");
    button.disabled = state.step === "manipulate" ? !targeting
      : !own || !["layout", "carry"].includes(state.step) ||
        state.step === "layout" && state.frozen.has(card) ||
        state.step === "carry" && Boolean(carryExpired || state.frozen.has(card));
    if (own && state.step === "carry") button.setAttribute("aria-pressed", carried.includes(card));
    const slot = document.createElement("div");
    slot.className = "combat-slot";
    slot.append(button);
    const descriptions = [];
    if (own && card?.multiplier && face === "attack") {
      const risk = document.createElement("small");
      risk.id = "slot-risk-" + index;
      risk.className = "slot-risk";
      risk.textContent = "+" + multiplierSlotMiss[index] + "% MISS";
      risk.title = "+" + multiplierSlotMiss[index] + " Prozentpunkte MISS für Multiplikatoren";
      descriptions.push(risk.id);
      slot.append(risk);
    }
    if (carryExpired) {
      const notice = document.createElement("small");
      notice.id = side + "-carry-limit-" + index;
      notice.className = "carry-limit";
      const blocked = state.carryBlocked.has(card);
      notice.textContent = blocked ? "Gesperrt" : "2 Runden";
      notice.title = blocked ? "Für diese Mitnahme gesperrt" : "Nach zwei Runden nicht mehr mitnehmbar";
      button.title += " · " + notice.title;
      button.classList.add("unavailable");
      descriptions.push(notice.id);
      slot.append(notice);
    }
    if (kept) {
      const mark = document.createElement("span");
      mark.id = side + "-carry-" + index;
      mark.className = "carry-mark";
      const description = document.createElement("span");
      description.className = "visually-hidden";
      description.textContent = "Aus der vorherigen Phase übernommen.";
      if (own) description.textContent += " Bleibt beim Kartenlegen in der Auslage.";
      mark.append(description);
      button.title += " · " + description.textContent;
      descriptions.push(mark.id);
      slot.classList.add("carried-slot");
      slot.append(mark);
    }
    if (descriptions.length) button.setAttribute("aria-describedby", descriptions.join(" "));
    const attachments = state.attachments.filter(mp => mp.target === card);
    if (attachments.length) {
      const strip = document.createElement("div");
      strip.className = "attached-mps";
      strip.classList.toggle("compact", attachments.length > 2);
      for (const mp of attachments) {
        const tag = document.createElement("span");
        const status = mp.blocked ? "blockiert" : "";
        tag.textContent = mp.name + (status ? " ×" : "");
        if (mp.enemy) tag.classList.add("robin-mp");
        tag.title = (mp.enemy ? "Gegnerische MP: " : "Deine MP: ") + mp.name + (status ? " · " + status : "");
        strip.append(tag);
      }
      slot.append(strip);
    }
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
    { key: "hp", label: "LP", base: maxHealth[fighter], current: state[fighter],
      changes: [[state[fighter] - maxHealth[fighter], "Fehlende LP"]] },
    { key: "attack", label: "Angriff", base: base.attack, current: attack,
      changes: [...factors("attack"), visitor("attack"), cover("attack")] },
    { key: "guard", label: "Abwehr", base: base.guard, current: startingValue(side, "defense"),
      changes: [...factors("guard"), visitor("guard"), cover("defense"), [-defensePenalty, "Malus aus dem letzten Angriff"]],
      note: state.nextDefense[side].half ? "Gesamtabwehr nach Karten halbiert" : "" },
    { key: "miss", label: "MISS-Chance", base: base.miss, current: miss, percent: true,
      changes: [...factors("miss"), visitor("miss")] },
    { key: "critical", label: "CRITICAL-Chance", base: base.critical, current: critical, percent: true,
      changes: factors("critical") },
  ];

  byId("combat-stats-title").textContent = "Kampfwerte · " + byId(fighter + "-name").textContent;
  const values = document.createDocumentFragment();
  for (const { key, label, base, current, percent, changes, note } of rows) {
    const row = values.appendChild(document.createElement("tr"));
    row.className = "combat-stat-row";
    row.toggleAttribute("data-active", active === key);
    const heading = row.appendChild(document.createElement("th"));
    heading.scope = "row";
    heading.textContent = label;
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
      item.appendChild(document.createElement("span")).textContent = source;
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
byId("combat-stats-close").addEventListener("click", () => statsDialog.close());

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
  const own = state.lastTotals?.player ?? total("player", undefined, moves).value;
  const robin = state.lastTotals?.robin ?? total("robin", undefined, moves).value;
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
  byId("enemy-section").hidden = finished;
  byId("robin-side").hidden = finished;
  byId("enemy-heading").hidden = finished;
  const pinned = choosingCarry ? state.carried.filter(card => state.frozen.has(card)).length : 0;
  const mpHint = state.activeMod?.id === "exchange"
    ? state.exchangeFirst ? "Tippe eine zweite eigene oder eine gegnerische Karte an."
      : "Tippe zuerst eine eigene Karte für den Direkttausch an."
    : state.activeMod ? state.activeMod.description + ". Tippe eine markierte Karte an."
      : attack ? "Setze bei Bedarf MPs ein und greife an." : "Setze bei Bedarf MPs ein und wehre ab.";
  const hint = byId("hint");
  hint.hidden = step === "resolve" || step === "reveal";
  typeCombatText("hint", {
    end: "Starte einen neuen Kampf.",
    carry: state.carryGoal === 0 ? "Tippe auf Weiter, um alle Karten zu ersetzen."
      : state.carryGoal === 1 ? "Wähle eine Karte zum Behalten."
      : pinned === 2 ? "Deine zwei festgeklebten Karten bleiben liegen."
      : pinned === 1 ? "Deine festgeklebte Karte bleibt liegen. Wähle eine weitere Karte."
        : "Wähle zwei Karten zum Behalten.",
    layout: attack ? "Lege vier Karten für den Angriff fest." : "Lege vier Karten für die Abwehr fest.",
    manipulate: mpHint,
  }[step] ?? "");
  renderBoard("player", planned);
  renderBoard("robin", planned);
  byId("center-strip").scrollTop = 0;
  const preview = byId("preview");
  preview.hidden = step !== "resolve";
  if (preview.hidden || enteringStep) {
    typeCombatText("preview", preview.hidden ? "" : "Die Karten werden von links nach rechts verrechnet.");
  }
  const revealed = byId("mp-reveal");
  revealed.hidden = step !== "reveal";
  if (revealed.hidden || enteringStep) {
    typeCombatText("mp-reveal", revealed.hidden ? "" : "Die gewählten MPs werden aufgedeckt.");
  }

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
    startCard.setAttribute("aria-label", abo.name + "-Abo" + (abo.effectLabel ? " · " + abo.effectLabel : ""));
    hand.append(startCard);
    if (state.dealPending && state.round === 1 && !state.second) dealt.push(startCard);
  }
  hand.style.setProperty("--fan-count", Math.max(2, hand.children.length));
  renderMpTable(step);
  const confirm = byId("confirm");
  confirm.textContent = {
    end: "Neuer Kampf",
    carry: state.carried.length !== state.carryGoal ? state.carried.length + " von " + state.carryGoal + " gewählt"
      : ["Weiter", "1 Karte behalten", "2 Karten behalten"][state.carryGoal],
    layout: "Karten festlegen",
    manipulate: attack ? "Angreifen" : "Abwehren",
    reveal: "MPs werden aufgedeckt …",
    resolve: "Wird aufgelöst …",
  }[step];
  confirm.disabled = step === "resolve" || step === "reveal" || Boolean(state.exchangeFirst) ||
    (step === "carry" ? state.carried.length !== state.carryGoal : step === "layout" && state.slots.includes(null));
  const log = byId("log");
  log.hidden = step === "resolve" || step === "reveal" || !byId("combat-effect").hidden || !state.log;
  typeCombatText("log", log.hidden ? "" : finished ? (state.player ? "Sieg! " : "Niederlage. ") + state.log : state.log);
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
  state.carried = state.slots.filter(card => state.frozen.has(card));
  state.carryGoal = Math.min(carryCount, state.slots.filter(card => canCarry(card)).length);
  state.selected = null;
  state.lastTotals = null;
  const retained = state.second ? reserveCards() : [];
  state.hand = drawHand([...state.slots, ...state.robin], retained);
  state.dealPending = state.hand.slice(retained.length);
  state.fanFocus = -1;
}

function finishCarry() {
  const stat = statFor("robin");
  const pinnedRobin = state.robin.filter(card => state.frozen.has(card));
  const score = card => state.muted.has(card) ? 0 : card[activeFace(card, stat)];
  const ranked = state.robin.filter(card => !state.frozen.has(card) && canCarry(card)).sort((a, b) => score(b) - score(a));
  state.robinCarried = [...pinnedRobin, ...ranked.slice(0, carryCount - pinnedRobin.length)];
  const count = slotCount - state.robinCarried.length;
  const pool = swapPool("robin");
  const replacements = draw(pool, Math.min(pool.length, count));
  replacements.push(...draw(swapPool("player"), count - replacements.length));
  state.robin = state.robin.map(card => state.robinCarried.includes(card) ? card : replacements.shift());
  for (const card of state.muted) {
    if (!state.robinCarried.includes(card) && !state.carried.includes(card)) state.muted.delete(card);
  }
  state.carryBlocked.clear();
  state.hand.push(...state.carried.filter(card => cards.includes(card)));
  state.slots = state.slots.map(card => state.carried.includes(card) ? card : null);
  for (const card of state.carryFaces.keys()) {
    if (!state.carried.includes(card) && !state.robinCarried.includes(card)) state.carryFaces.delete(card);
  }
  Object.assign(state, { step: "layout", selected: null });
  state.log += " " + enemyName() + (state.robinCarried.length
    ? " behält " + state.robinCarried.map(card => "„" + card.name + "“").join(" und ") + "."
    : " ersetzt alle Karten.");
}

async function animateResolution(own, robin, attack, damage) {
  const defendingScore = attack ? "robin" : "player";
  const defender = attack ? robin : own;
  state.lastTotals = { [defendingScore]: defender.value };
  state.step = "resolve";
  render();
  for (const [index, step] of defender.steps.entries()) {
    if (step.outcome) boardCard(layoutFor(defendingScore)[index]).dataset.result = step.outcome;
  }
  const defendingSide = attack ? "enemy" : "player";
  const attackingScore = attack ? "player" : "robin";
  const defendingFighter = byId(defendingSide + "-fighter");
  const attackingFighter = byId((attack ? "player" : "enemy") + "-fighter");
  const attacker = attack ? own : robin;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const attackerSlots = byId(attack ? "slots" : "enemy-slots");
  const attackCards = attack ? state.slots : state.robin;
  function showAttack(value, previousValue, outcome) {
    drawHealth(defendingSide, { block: defender.value, incoming: value, settled: true });
    const remaining = Math.max(0, defender.value - Math.max(0, value));
    const lost = Math.min(state[defendingSide], damageFrom(value, defender.value));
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
    return remaining ? "Noch " + remaining + " Schild." : lost ? lost + " LP verloren." : "Schild aufgebraucht.";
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
    typeCombatText("preview", "Abwehr · " + defenseOutcome);
    await pause(450);
    delete defendingFighter.dataset.result;
  }
  if (attacker.base > 0) {
    typeCombatText("preview", "Grundangriff: " + attacker.base + ". " + showAttack(attacker.base, 0));
    await finishReaction(reduced ? 150 : 200);
  }
  for (const [index, step] of attacker.steps.entries()) {
    const card = attackerSlots.children[index].firstElementChild;
    card.classList.add("resolving");
    if (step.outcome) card.dataset.result = step.outcome;
    if (step.triggered) card.dataset.talent = step.triggered;
    const feedback = showAttack(step.value, attacker.steps[index - 1]?.value ?? attacker.base, step.outcome);
    typeCombatText("preview", [step.triggered, attackCards[index].name + ": " + step.label + ". " + feedback]
      .filter(Boolean).join(" · "));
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
  if (healing || shieldHealing) drawHealth("player", {
    block: attack ? 0 : defender.value, incoming: attack ? 0 : attacker.value, settled: true,
    healing: healing + shieldHealing,
  });
  if (healing) boardCard(own.healingCard).dataset.heal = "+" + healing + " LP";
  if (enemyHealing) {
    drawHealth("enemy", { block: attack ? defender.value : 0, incoming: attack ? attacker.value : 0,
      settled: true, healing: enemyHealing });
    boardCard(robin.healingCard).dataset.heal = "+" + enemyHealing + " LP";
  }
  let cartonLoss = "";
  if (attacker.value > 0 && state.cartons[defendingScore] > 0) {
    state.cartons[defendingScore]--;
    drawCartons(defendingScore);
    cartonLoss = attack ? "Ein Karton vor " + enemyName() + " geht kaputt." : "Ein Karton vor dir geht kaputt.";
  }
  typeCombatText("preview", attacker.value + " Angriff " + (defender.value < 0
    ? "+ " + (-defender.value) + " aus negativer Abwehr"
    : "− " + defender.value + " Abwehr") + " · " + damage + " Schaden" +
    (healing || enemyHealing ? " · Keksdose: +" + (healing || enemyHealing) + " LP" : "") +
    (shieldHealing ? " · Schildreserve: +" + shieldHealing + " LP" : "") +
    (cartonLoss ? " · " + cartonLoss : ""));
  const confirm = byId("confirm");
  confirm.textContent = "Weiter";
  confirm.disabled = false;
  await new Promise(resolve => { acknowledgeResult = resolve; });
  return { healing, shieldHealing, enemyHealing, cartonLoss };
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
  const slot = target.parentElement.getBoundingClientRect();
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
  const miniWidth = Math.min(42, origin.width * 0.55);
  const scale = miniWidth / origin.width;
  const miniatureHeight = origin.height * scale;
  const alreadyAttached = target.parentElement.querySelector(".attached-mps")?.children.length ?? 0;
  const x = slot.right - miniWidth / 2 - origin.left - origin.width / 2;
  const y = slot.top + slot.height * 0.16 + (miniatureHeight + 2) * Math.min(alreadyAttached, 1) +
    miniatureHeight / 2 - origin.top - origin.height / 2;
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
  if (move.id === "swap" || move.id === "exchange") return "Getauscht";
  if (move.id === "rotate") return "Von " + enemyName() + " gedreht";
  return move.name;
}

function robinMoveText(moves) {
  return enemyName() + ": " + moves.map(move => move.target.name + " · " + robinMoveLabel(move)).join(" · ");
}

function replaceCard(side, slot, pool) {
  const layout = layoutFor(side);
  const [replacement] = draw(pool, 1);
  state.carryFaces.delete(layout[slot]);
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
    async function showMp(source, target, name, enemy, caption) {
      typeCombatText("mp-reveal", caption);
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
      const flight = await showMp(source, target, mod.name, false,
        "Du spielst „" + mod.name + "“ auf „" + target.name + "“" +
          (partner ? " und „" + partner.name + "“." : "."));
      let blocked = false;
      if (mod.id === "swap") {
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
          typeCombatText("mp-reveal", target.name + " wird zu " + replacement.name + ".");
        }
      } else if (mod.id === "ban") {
        blocked = enemySeals.has(target);
        if (!blocked) {
          state.carryBlocked.add(target);
          typeCombatText("mp-reveal", "„" + target.name + "“ muss bei der nächsten Mitnahme abgelegt werden.");
        }
      } else if (mod.id === "exchange") {
        blocked = [target, partner].some(card => applied("shield", card) || enemySeals.has(card));
        if (!blocked) {
          exchangeCards(target, partner);
          typeCombatText("mp-reveal", "„" + target.name + "“ und „" + partner.name + "“ tauschen die Plätze.");
        }
        state.attachments.push({ target: partner, name: mod.name, enemy: false, blocked });
      }
      if (blocked) {
        typeCombatText("mp-reveal", "„" + mod.name + "“ auf „" + target.name + "“ wurde blockiert.");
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
      const flight = await showMp(byId("robin-mp-slots").children[move.index], move.target, move.name, true,
        enemyName() + " spielt eine verdeckte MP.");
      if (move.id === "swap" && !move.blocked) {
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
        move.blocked = !canFreeze(move.target) || layoutFor(move.side).filter(card =>
          applied("freeze", card) || robinApplied("freeze", card, state.robinMoves)).length >= carryCount;
      } else if (move.id === "weaken" && !move.blocked) {
        move.blocked = move.target[faceAfterMps(move.target, statFor(move.side), state.robinMoves)] >= 0;
      }
      state.robinSpent[move.index] = true;
      state.robinMoves.push(move);
      state.attachments.push({ target: move.target, name: move.name, enemy: true, blocked: move.blocked });
      if (move.partner) state.attachments.push({ target: move.partner, name: move.name, enemy: true, blocked: move.blocked });
      typeCombatText("mp-reveal", robinMoveText([move]));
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
        typeCombatText("mp-reveal", talent.name + " dreht „" + move.target.name + "“ zurück.");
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
    }
    typeCombatText("mp-reveal", "Der Drehstuhl dreht: " + [...state.chairTurns].map(card => card.name).join(", "));
    for (const card of state.chairTurns) animateTurn(card);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await new Promise(resolve => setTimeout(resolve, 360));
    }
  }
  const attack = state.phase === "attack";
  const own = total("player", random);
  const robin = total("robin", random);
  const damage = attack ? damageFrom(own.value, robin.value) : damageFrom(robin.value, own.value);
  const { healing, shieldHealing, enemyHealing, cartonLoss } = await animateResolution(own, robin, attack, damage);
  recordMultiplierUse();
  const attacker = attack ? own : robin;
  const attackingSide = attack ? "player" : "robin";
  const defendingSide = attack ? "robin" : "player";
  state.nextDefense[attackingSide].half ||= layoutFor(attackingSide)
    .some(card => card.multiplier && activeFace(card, "attack") === "attack");
  state.nextDefense[attackingSide].penalty += attacker.nextDefensePenalty;
  state.nextDefense[defendingSide] = { half: false, penalty: 0 };
  if (attack) {
    state.enemy = Math.max(0, state.enemy - damage);
  } else {
    state.player = Math.max(0, state.player - damage);
  }
  state.player += healing + shieldHealing;
  state.enemy += enemyHealing;
  if (healing || enemyHealing) state.keksdoseUsed = true;
  state.aboUsed ||= state.slots.includes(abo) || state.robin.includes(abo);
  state.log = (attack ? enemyName() + " erleidet " : "Du erleidest ") + damage + " Schaden.";
  if (healing || shieldHealing) state.log += " Du erhältst " + (healing + shieldHealing) + " LP zurück.";
  if (enemyHealing) state.log += " " + enemyName() + " erhält " + enemyHealing + " LP zurück.";
  if (cartonLoss) state.log += " " + cartonLoss;
  const facesBeforeSwitch = [
    ...state.slots.map(card => ({ card, side: "player", face: activeFace(card, statFor("player")) })),
    ...state.robin.map(card => ({ card, side: "robin", face: activeFace(card, statFor("robin")) })),
  ];
  const cardInPlay = card => card && layoutFor(cardSide(card)).includes(card);
  state.frozen = new Map(facesBeforeSwitch.filter(({ card }) => applied("freeze", card) ||
    robinApplied("freeze", card, state.robinMoves))
    .map(({ card, face }) => [card, face]));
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
        damage, attack: attacker.value, defense: attack ? robin.value : own.value, healing, shieldHealing, enemyHealing, usedMp,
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

function bindFanPointer(row, inspect, canInspect) {
  let finger = null;
  let suppressClick = false;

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
    if (!canInspect() || (event.pointerType !== "mouse" && finger?.id !== event.pointerId)) return;
    if (finger?.id === event.pointerId && Math.abs(event.clientX - finger.x) > 7 && !suppressClick) {
      suppressClick = true;
      row.setPointerCapture(event.pointerId);
      row.setAttribute("data-scrubbing", "");
    }
    inspect(event.clientX);
  });
  row.addEventListener("pointerup", event => {
    if (finger?.id !== event.pointerId) return;
    const tapped = !suppressClick && canInspect() ? finger.card : null;
    finger = null;
    row.removeAttribute("data-scrubbing");
    if (tapped) {
      suppressClick = true;
      tapped.click();
    }
  });
  const cancel = event => {
    if (finger?.id !== event.pointerId) return;
    finger = null;
    row.removeAttribute("data-scrubbing");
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

bindFanPointer(fan, x => openFan(fanIndex(x)), () => Boolean(state));
for (const row of [ownMps, opponentMps]) {
  bindFanPointer(row, x => inspectMp(row, x), () => ["layout", "carry", "manipulate"].includes(state?.step));
}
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
      byId("robin-mps").setAttribute("aria-label", "Gegnerische MPs");
      start();
    },
  };
} else start();
