import { INVENTORY_SIZE, MAX_FOCUS, playOffice, roundPreview } from "./bueroweg.mjs?v=2";
import { FIGURES, GROUPS, ITEMS } from "./spielwerte.mjs";

const panel = document.querySelector("#game");
const seedInput = document.querySelector("#seed");
const logButton = document.querySelector("#open-log");
const sound = document.querySelector("#speech-sound");
const paths = {
  "Raum 1": "raum-1", "Raum 2": "raum-2", "Raum 3": "raum-3", "Raum 4": "raum-4",
  "Raum 6": "raum-6", "Raum 7": "raum-7", "Raum 9 · IT": "raum-9", "Lager und Versand": "lager",
  Hardware: "hardware", Küche: "kueche",
};
const labels = { attack: "Angriff", guard: "Abwehr", special: "Spezialattacke" };
const hours = tenths => (tenths / 10).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
let game;
let screen;
let log = [];
let currentTimers = [];
let audio;
let previewVoice;
const voiceIds = {
  katha: "katha", rappl: "dennis-rappl", philip: "philip", viktorib: "viktorib",
  victoria: "victoria", sabrina: "sabrina", dennisG: "dennis-gordt", elke: "elke",
};
const jawCuts = { angi: 84, samira: 73, rappl: 72, philip: 71, david: 76, sabrina: 64 };

function el(parent, tag, content = "", className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  parent.append(node);
  return node;
}

function button(parent, text, click, options = {}) {
  const node = el(parent, "button", text, options.primary ? "office-primary" : "");
  node.type = "button";
  node.disabled = !!options.disabled;
  if (options.pressed !== undefined) node.setAttribute("aria-pressed", options.pressed);
  node.addEventListener("click", click);
  return node;
}

function clearTimers() {
  for (const id of currentTimers) clearTimeout(id);
  currentTimers = [];
}

function later(time, work) {
  currentTimers.push(setTimeout(work, time));
}

function cue(reward = false) {
  if (!sound.checked || !window.AudioContext) return;
  audio ??= new AudioContext();
  void audio.resume().catch(() => {});
  const now = audio.currentTime;
  for (const [index, frequency] of (reward ? [523, 659, 784] : [392]).entries()) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const start = now + index * 0.06;
    tone.frequency.value = frequency;
    gain.gain.value = 0.018;
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.17);
  }
}

function status(step, location) {
  const row = el(panel, "div", "", "office-status");
  el(row, "span", [location, step.season].filter(Boolean).join(" · "));
  el(row, "time", step.time);
  if (step.player) el(row, "span", `${hours(step.player.hours)} Überstunden`);
}

function heading(step, title, location) {
  status(step, location);
  el(panel, "h2", title, "office-heading");
}

function portrait(parent, figure) {
  if (figure.portrait) {
    const img = el(parent, "img", "", "office-portrait");
    img.src = `./grafik/${figure.portrait}-kopf.png`;
    img.alt = "";
    return img;
  }
  const face = el(parent, "span", figure.name.split(/\s+/).slice(0, 2).map(name => name[0]).join(""), "office-initial");
  face.setAttribute("aria-hidden", "true");
  return face;
}

function figureValues(figure) {
  return [
    ["LP", figure.hp, 55], ["Angriff", figure.attack, 10], ["Abwehr", figure.guard, 9],
    ["Zuverlässigkeit", 100 - figure.fail, 100, "Sicherheit"], ["Parade", figure.parry, 45, "Parade"],
    ["Präzision", 100 - figure.miss, 100, "Präzision"], ["Kritisch", figure.critical, 25, "Kritisch"],
  ];
}

function radar(parent, axes) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 210 180");
  svg.setAttribute("aria-hidden", "true");
  parent.append(svg);
  const point = (index, radius) => [
    105 + Math.sin(index * 2 * Math.PI / axes.length) * radius,
    90 - Math.cos(index * 2 * Math.PI / axes.length) * radius,
  ];
  function shape(tag, attributes, text = "") {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    node.textContent = text;
    svg.append(node);
  }
  for (const radius of [14, 28, 42, 56]) {
    shape("circle", { cx: 105, cy: 90, r: radius, class: "radar-grid" });
  }
  for (const [index, [name, , , shortName]] of axes.entries()) {
    const [x, y] = point(index, 56);
    shape("line", { x1: 105, y1: 90, x2: x, y2: y, class: "radar-grid" });
    const [labelX, labelY] = point(index, 77);
    shape("text", { x: labelX, y: labelY + 4, "text-anchor": "middle" }, shortName ?? name);
  }
  shape("polygon", {
    points: axes.map(([, value, maximum], index) => point(index, 56 * value / maximum).join(",")).join(" "),
    class: "radar-shape",
  });
}

function stopPreviewVoice() {
  previewVoice?.pause();
  previewVoice = undefined;
}

function previewSprite(parent, figure, character) {
  const sprite = el(parent, "div", "", "fighter-sprite");
  sprite.setAttribute("aria-hidden", "true");
  const head = el(sprite, "div", "", "fighter-head");
  const fallback = el(head, "span", "", "portrait-placeholder");
  if (figure.portrait) {
    head.style.setProperty("--jaw", `${jawCuts[character] ?? 73}%`);
    const face = el(head, "img", "", "head-face");
    const jaw = el(head, "img", "", "head-jaw");
    face.alt = jaw.alt = "";
    face.addEventListener("load", () => fallback.remove(), { once: true });
    face.addEventListener("error", () => { face.remove(); jaw.remove(); }, { once: true });
    face.src = jaw.src = `./grafik/${figure.portrait}-kopf.png`;
  }
  const body = el(sprite, "div", "", "stick-body");
  el(body, "span", "", "stick-arm stick-arm--left");
  el(body, "span", "", "stick-arm stick-arm--right");
  el(body, "span", "", "stick-legs");
  return sprite;
}

function specialChoices(parent, figure, value, onSelect) {
  const row = el(parent, "div", "", "office-choices");
  for (const [index, special] of figure.specials.entries()) {
    const card = button(row, `${special.name} · ${special.cost} Fokus`, () => onSelect(index), { pressed: value === index });
    el(card, "small", special.description);
  }
}

function setup(step) {
  heading(step, "Figur und Ausrüstung wählen");
  let position = 0;
  let swipe;
  let sprite;
  let voiceId;
  let item = step.items[0];
  let special = 0;
  const profile = el(panel, "section", "", "office-profile");
  profile.setAttribute("aria-label", "Spielfigur wählen");
  const carousel = el(profile, "div", "", "character-carousel");
  const previous = button(carousel, "‹", () => change(-1), { disabled: step.figures.length < 2 });
  previous.setAttribute("aria-label", "Vorherige Spielfigur");
  const stage = el(carousel, "div", "", "character-preview");
  const next = button(carousel, "›", () => change(1), { disabled: step.figures.length < 2 });
  next.setAttribute("aria-label", "Nächste Spielfigur");
  const quote = el(carousel, "p", "", "speech-bubble");
  const name = el(profile, "h3", "", "office-figure-name");
  name.setAttribute("aria-live", "polite");
  const replay = button(profile, "Signatursatz abspielen", speak);
  replay.classList.add("office-replay");
  const note = el(profile, "p", "", "office-muted");
  const values = el(profile, "div", "", "office-values");
  const loadout = el(panel, "section");
  el(loadout, "h3", "Spezialattacke");
  el(loadout, "p", "Die Effekte gelten beim Einsatz der Attacke.", "office-muted");
  const choices = el(loadout, "div");

  function speak() {
    stopPreviewVoice();
    if (!sound.checked) return;
    const talking = sprite;
    const clip = new Audio(figurenstimmeDatei(voiceId));
    clip.defaultPlaybackRate = clip.playbackRate = 1.15;
    clip.preservesPitch = clip.webkitPreservesPitch = false;
    previewVoice = clip;
    const closeMouth = () => talking.classList.remove("fighter--talking");
    clip.addEventListener("playing", () => talking.classList.add("fighter--talking"));
    for (const event of ["pause", "ended", "waiting", "error"]) clip.addEventListener(event, closeMouth);
    void clip.play()?.catch(closeMouth);
  }

  function showFigure() {
    const character = step.figures[position];
    const figure = FIGURES[character];
    voiceId = voiceIds[character] ?? figure.portrait;
    stage.textContent = "";
    sprite = previewSprite(stage, figure, character);
    quote.textContent = `„${figurenstimmen[voiceId]}“`;
    name.textContent = `${figure.name} · ${GROUPS[figure.group]}`;
    note.textContent = figure.note;
    values.textContent = "";
    const list = el(values, "div", "", "office-stat-list");
    const axes = figureValues(figure);
    for (const [index, [label, value, max]] of axes.entries()) {
      const row = el(list, "div");
      const caption = el(row, "div", "", "office-stat-label");
      el(caption, "span", label);
      el(caption, "strong", index >= 3 ? `${value} %` : value);
      const bar = el(row, "meter");
      bar.max = max;
      bar.value = value;
      bar.setAttribute("aria-hidden", "true");
    }
    radar(values, axes);
    choices.textContent = "";
    specialChoices(choices, figure, special, index => {
      special = index;
      Array.from(choices.querySelectorAll("button")).forEach((card, i) => card.setAttribute("aria-pressed", i === index));
    });
    speak();
  }

  function change(direction) {
    if (step.figures.length < 2) return;
    position = (position + direction + step.figures.length) % step.figures.length;
    special = 0;
    showFigure();
  }

  carousel.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    change(event.key === "ArrowLeft" ? -1 : 1);
  });
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.pointerType !== "touch") return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointerup", event => {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(x) >= 34 && Math.abs(x) > Math.abs(y)) change(x > 0 ? -1 : 1);
  });
  stage.addEventListener("pointercancel", () => { swipe = undefined; });
  replay.disabled = !sound.checked;
  const itemLabel = el(loadout, "label", "Startgegenstand ", "office-select");
  const itemSelect = el(itemLabel, "select");
  for (const id of step.items) el(itemSelect, "option", ITEMS[id].name).value = id;
  itemSelect.value = item;
  itemSelect.addEventListener("change", () => { item = itemSelect.value; description.textContent = ITEMS[item].description; });
  const description = el(loadout, "p", ITEMS[item].description, "office-muted");
  button(loadout, "Durchlauf starten", () => { cue(); advance({ character: step.figures[position], item, special }); }, { primary: true });
  showFigure();
}

function arena(parent, step, room) {
  const scene = el(parent, "div", "", `office-arena ${step.season === "Winter" ? "office-winter" : "office-summer"}`);
  const path = paths[room];
  if (path) scene.style.setProperty("--room", `url("./grafik/raeume/${path}.jpg")`);
  return scene;
}

function fighter(parent, state) {
  const figure = FIGURES[state.id];
  const card = el(parent, "div", "", "office-fighter");
  portrait(card, figure);
  el(card, "strong", figure.name);
  el(card, "small", `${state.hp}/${state.maxHP} LP · Fokus ${state.focus}/${MAX_FOCUS}`);
  const meter = el(card, "meter");
  meter.max = state.maxHP;
  meter.value = state.hp;
  meter.setAttribute("aria-label", `Lebenspunkte von ${figure.name}`);
  if (state.cartons) {
    const stack = el(card, "div", "", "office-cartons");
    stack.setAttribute("aria-label", `${state.cartons} Kartons`);
    for (let index = 0; index < state.cartons; index++) el(stack, "i");
  }
}

function outcome(strike) {
  if (strike.attackRoll === null) return "";
  if (strike.miss) return strike.focus ? `MISS · Abwehr +${strike.focus} Fokus` : "MISS";
  const tokens = [strike.critical && "CRITICAL", strike.parried && "Parade",
    strike.guarded && !strike.parried && "Abwehr", `${strike.damage} Schaden`,
    strike.recoil && `${strike.recoil} LP Rückstoß`, strike.focus && `+${strike.focus} Fokus durch Abwehr`];
  return tokens.filter(Boolean).join(" · ");
}

function roundReport(parent, step) {
  for (const note of step.notes) el(parent, "p", note);
  for (const [name, strike] of [["Ausgeteilt", step.dealt], ["Eingesteckt", step.received]]) {
    const text = outcome(strike);
    if (text) el(parent, "p", `${name} · ${text}`);
  }
}

function roundScreen(step) {
  heading(step, `${step.room} · Runde ${step.round}`, `Kampf ${step.position}/7`);
  const scene = arena(panel, step, step.room);
  const pair = el(scene, "div", "", "office-fighters");
  fighter(pair, step.player);
  fighter(pair, step.enemy);
  const announced = step.intent.action.special?.name ?? labels[step.intent.action.type];
  const extra = step.intent.item ? ` · nutzt ${ITEMS[step.intent.item.id].name}` : "";
  el(panel, "p", `${FIGURES[step.enemy.id].name} kündigt ${announced} an${extra}.`, "office-intent");
  el(panel, "p", ({ Kälte: "Kälte · +6 Prozentpunkte MISS auf beiden Seiten.", Hitze: "Hitze · −1 Abwehrstärke auf beiden Seiten." })[step.climate] ??
    "Angenehme Raumtemperatur", "office-muted");
  for (const note of step.notes) el(panel, "p", note, "office-event");
  for (const pending of step.player.pending) el(panel, "p", `Pausensnack wirkt in Runde ${pending.round}.`, "office-muted");
  if (step.previous) {
    const previous = el(panel, "details", "", "office-last");
    el(previous, "summary", `Runde ${step.previous.round} · Ergebnis`);
    roundReport(previous, step.previous);
  }
  if (step.error) el(panel, "p", step.error, "office-event");
  const consumables = el(panel, "div", "", "office-choices office-inventory");
  const actions = el(panel, "div", "", "office-actions");
  let selectedItem;
  let boost = false;
  function draw() {
    consumables.textContent = "";
    actions.textContent = "";
    const addItem = (id, index, enabled, title) => {
      const card = button(consumables, title, () => { selectedItem = selectedItem === index ? undefined : index; draw(); },
        { pressed: selectedItem === index, disabled: !enabled });
      if (id) el(card, "small", ITEMS[id].description);
    };
    for (let index = 0; index < INVENTORY_SIZE; index++) {
      const id = step.player.inventory[index];
      addItem(id, index, step.options.some(option => option.index === index), id ? ITEMS[id].name : "Freier Slot");
    }
    const gear = step.player.gear;
    addItem(gear, "gear", step.options.some(option => option.index === "gear"),
      gear ? `Ausrüstung · ${ITEMS[gear].name}` : "Kein Gegenstand ausgerüstet");
    const preview = roundPreview(step, { item: selectedItem });
    button(actions, "1 Fokus für Angriff oder Abwehr einsetzen", () => { boost = !boost; draw(); },
      { pressed: boost && preview.player.focus > 0, disabled: preview.player.focus < 1 });
    for (const type of ["attack", "guard", "special"]) {
      const action = { type, boost, item: selectedItem };
      const plan = roundPreview(step, action);
      const { outgoing, incoming } = plan;
      const special = plan.action.special;
      const card = button(actions, special ? `${special.name} · ${special.cost} Fokus` : labels[type],
        () => { cue(); advance(action); }, { primary: type === "attack", disabled: !plan.allowed });
      if (special) el(card, "small", special.description);
      if (outgoing.damage) el(card, "small", `${outgoing.damage} Grundschaden · MISS ${outgoing.miss} % · CRITICAL ${outgoing.critical} %`);
      if (type === "guard") el(card, "small", `${outgoing.block} Schutz · Fehler ${outgoing.fail} % · Parade ${outgoing.parry} %`);
      if (incoming.damage) el(card, "small", `Gegner ${incoming.damage} Grundschaden · MISS ${incoming.miss} % · CRITICAL ${incoming.critical} %`);
    }
  }
  draw();
}

function offerCard(parent, label, description, activate, disabled) {
  const card = button(parent, label, activate, { disabled });
  el(card, "small", description);
  return card;
}

function chooseReplacement(parent, items, item, callback) {
  if (!item || ITEMS[item].kind || items.length < INVENTORY_SIZE) {
    callback();
    return;
  }
  const dialog = el(parent, "dialog", "", "office-dialog");
  el(dialog, "h3", "Inventar voll");
  el(dialog, "p", `Platz schaffen für ${ITEMS[item].name}`);
  for (const [index, id] of items.entries()) {
    button(dialog, `${ITEMS[id].name} ersetzen`, () => { dialog.remove(); callback(index); });
  }
  button(dialog, "Zurück", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

function resultScreen(step) {
  log.push(step.result);
  logButton.hidden = false;
  heading(step, step.result.won ? (step.finished ? "Feierabend!" : "Kampf gewonnen") : "Ausgeschieden", step.result.room);
  const scene = arena(panel, step, step.result.room);
  const defeated = el(scene, "div", "", "office-defeated");
  const opponent = FIGURES[step.result.id];
  portrait(defeated, opponent);
  if (step.result.won) {
    const dizzy = el(defeated, "span", "✦ ✧ ✦", "office-dizzy");
    dizzy.setAttribute("aria-hidden", "true");
  }
  el(defeated, "strong", opponent.name);
  const count = el(panel, "div", `${hours(step.previousHours)} Überstunden`, "office-counter");
  const summary = el(panel, "p", `${step.result.rounds.length} Runden · ${step.result.damageTaken} Schaden erlitten · ${step.player.hp} LP übrig`);
  if (step.result.timedOut) el(summary, "small", " · Das Kampflimit wurde erreicht.");
  const reasons = el(panel, "ul", "", "office-awards");
  const choices = el(panel, "div", "", "office-choices office-loot");
  choices.hidden = true;
  const after = el(panel, "div", "", "office-after");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimers();
    skip?.remove();
    scene.querySelectorAll(".loot-star").forEach(star => star.remove());
    reasons.textContent = "";
    for (const award of step.awards) el(reasons, "li", `+${hours(award.value)} · ${award.name}`);
    count.textContent = `${hours(step.player.hours)} Überstunden`;
    if (step.awards.length) {
      el(reasons, "li", `In diesem Kampf verdient · +${hours(step.player.hours - step.previousHours)}`);
    }
    choices.hidden = false;
    for (const id of step.loot) {
      const item = ITEMS[id];
      const suffix = item.rare ? " · Selten" : item.kind ? " · Ausrüstung" : "";
      offerCard(choices, item.name + suffix, item.description, () =>
        chooseReplacement(panel, step.player.inventory, id, replace => advance({ item: id, replace })));
    }
    button(after, step.finished || !step.result.won ? "Durchlauf ansehen" : "Weitergehen", () => advance({}), { primary: true });
  }
  const skip = step.result.won && !reduced ? button(after, "Animation überspringen", reveal) : undefined;
  if (!skip) { reveal(); return; }
  let total = step.previousHours;
  step.awards.forEach((award, index) => later(230 + index * 330, () => {
    total += award.value;
    count.textContent = `${hours(total)} Überstunden`;
    el(reasons, "li", `+${hours(award.value)} · ${award.name}`);
    cue();
  }));
  later(460 + step.awards.length * 330, () => {
    for (const side of ["left", "right"]) {
      const flight = el(scene, "div", "", `loot-star loot-star-${side}`);
      el(flight, "span", "✦");
      for (let index = 0; index < 6; index++) el(flight, "i", "✧").style.setProperty("--particle", index);
    }
    later(1120, () => { cue(true); reveal(); });
  });
}

function routeScreen(step) {
  heading(step, `Weiter ins ${step.branchName === "IT" ? "IT-Büro" : "Lager"}`);
  el(panel, "p", `Nächster Kampf · ${FIGURES[step.next.id].name} · ${step.next.room}`, "office-intent");
  let selected = step.player.special;
  const choices = el(panel, "div");
  function renderChoices() {
    choices.textContent = "";
    specialChoices(choices, FIGURES[step.player.id], selected, index => { selected = index; renderChoices(); });
  }
  renderChoices();
  button(panel, "Spezialattacke bestätigen", () => advance({ special: selected }), { primary: true });
}

function pauseScreen(step) {
  heading(step, "Pause", `Nächster Kampf · ${FIGURES[step.next.id].name}`);
  const scene = arena(panel, step, "Küche");
  scene.classList.add("office-break");
  let acceptEvent = false;
  if (step.event) {
    el(panel, "h3", step.event.title);
    const toggle = button(panel, `${step.event.name} · ${step.event.description}`, () => {
      acceptEvent = !acceptEvent;
      toggle.setAttribute("aria-pressed", acceptEvent);
    }, { pressed: false });
  }
  for (const station of new Set(step.offers.map(offer => offer.station))) {
    el(panel, "h3", station);
    const row = el(panel, "div", "", "office-choices");
    for (const [index, offer] of step.offers.entries()) {
      if (offer.station !== station) continue;
      const item = ITEMS[offer.item];
      offerCard(row, `${item?.name ?? offer.name} · ${hours(offer.price)} Std.`, item?.description ?? offer.description,
        () => chooseReplacement(panel, step.player.inventory, offer.item, replace => advance({ offer: index, replace, acceptEvent })),
        step.player.hours < offer.price);
    }
  }
  button(panel, "Weiter ohne Einkauf", () => advance({ acceptEvent }), { primary: true });
}

function showLog() {
  const dialog = el(document.body, "dialog", "", "office-dialog");
  el(dialog, "h2", "Kampfprotokoll");
  for (const fight of log) {
    const section = el(dialog, "details");
    el(section, "summary", `${fight.room} · ${FIGURES[fight.id].name} · ${fight.won ? "Gewonnen" : "Ausgeschieden"}`);
    for (const round of fight.rounds) {
      const row = el(section, "div", "", "office-log-round");
      el(row, "strong", `Runde ${round.round} · ${labels[round.action] ?? round.action}`);
      roundReport(row, round);
      for (const [title, odds, hit, defense] of [
        ["Dein Angriff", round.outgoing, round.dealt, round.received],
        ["Gegner", round.incoming, round.received, round.dealt],
      ]) {
        const detail = el(row, "details");
        el(detail, "summary", `${title} · Chancen und Würfe`);
        el(detail, "p", `MISS ${odds.miss} % · CRITICAL ${odds.critical} % · Angriffswurf ${hit.attackRoll ?? "–"}`);
        el(detail, "p", `Abwehrfehler ${odds.fail} % · Parade ${odds.parry} % · Abwehrwurf ${defense.defenseRoll ?? "–"}`);
        for (const [kind, influences] of Object.entries(odds.influences)) {
          if (influences.length) el(detail, "p", `${{ miss: "MISS", critical: "CRITICAL", parry: "Parade" }[kind]} · ${influences.map(([value, name]) => `${name} ${value > 0 ? "+" : ""}${value}`).join(", ")}`);
        }
      }
    }
  }
  button(dialog, "Schließen", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

function finished(run) {
  heading(run.summary, run.summary.won ? "Feierabend!" : "Durchlauf beendet");
  el(panel, "p", `${FIGURES[run.start.character].name} · ${run.fights.filter(entry => entry.won).length}/7 Siege`);
  el(panel, "p", `${run.summary.remainingHP} LP · ${hours(run.summary.hours)} Überstunden · Seed ${run.seed}`);
  button(panel, "Neuer Zufallsdurchlauf", () => start(randomSeed()), { primary: true });
  button(panel, "Gleichen Seed wiederholen", () => start(run.seed));
}

const screens = { setup, round: roundScreen, route: routeScreen, pause: pauseScreen, result: resultScreen };

function advance(action) {
  clearTimers();
  stopPreviewVoice();
  screen = game.next(action);
  panel.textContent = "";
  (screen.done ? finished : screens[screen.value.type])(screen.value);
}

const randomSeed = () => Math.floor(Math.random() * 0x100000000);
function start(seed) {
  game = playOffice(seed);
  log = [];
  logButton.hidden = true;
  seedInput.value = seed;
  document.querySelector(".run-settings").open = false;
  advance();
  try {
    const url = new URL(location.href);
    url.searchParams.set("seed", seed);
    history.replaceState(null, "", url.href);
  } catch {
    // Manche eingebetteten Browser erlauben keine Änderung der Adresszeile.
  }
}

document.querySelector("#new-game").addEventListener("submit", event => {
  event.preventDefault();
  if (/^\d+$/.test(seedInput.value) && Number(seedInput.value) <= 0xffffffff) start(Number(seedInput.value));
});
document.querySelector("#random-game").addEventListener("click", () => start(randomSeed()));
logButton.addEventListener("click", showLog);
sound.addEventListener("change", () => {
  if (!sound.checked) stopPreviewVoice();
  const replay = panel.querySelector(".office-replay");
  if (replay) replay.disabled = !sound.checked;
});
panel.classList.add("office");
const seed = new URLSearchParams(location.search).get("seed");
start(seed && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? Number(seed) : randomSeed());
