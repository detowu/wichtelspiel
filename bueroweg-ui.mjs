import { CRITICAL_DAMAGE_BONUS, INVENTORY_SIZE, MAX_FOCUS, playOffice, roundPreview } from "./bueroweg.mjs?v=14";
import { BOSSES, CARTON_COVER, FIGURES, GROUPS, ITEMS, SPECIAL_ATTACK_OPENINGS, STAT_BADGES } from "./spielwerte.mjs?v=8";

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
const groupCodes = { it: "IT", project: "PL", art: "ART" };
const directoryNotes = {
  dennisG: "Dennis prüft neue Stände am Testlaptop. Wenn sich ein Fehler dort wiederholen lässt, weiß das Team, wo es mit der Suche anfangen kann.",
  michaelM: "Michael gibt Projekten die nötige Freigabe und entscheidet, was Vorrang hat, wenn mehrere Dinge gleichzeitig fertig werden müssen.",
  elke: "Elke sorgt dafür, dass im Büro alles an seinem Platz bleibt, auch wenn gerade viel los ist.",
  christian: "Christian taucht als Andenken auf. Das Modellieren gehört zu seiner Rolle im Büro.",
  robin: "Robin bringt seine Kampfsporterfahrung mit. In Raum 6 stellt er sich dir in den Weg.",
  micha: "Micha Heyse kümmert sich um die IT. Du triffst ihn, wenn dein Weg durch die IT führt.",
  hardwareFaul: "Thomas Faul lässt sich ein Gerät lieber zweimal zeigen. Er erwartet dich auf dem Weg durch den Hardwarebereich.",
  finale: "Thomas Wagner beheizt sein Büro lieber selbst, wenn es ihm zu kalt wird. Er wartet am Ende des Büro-Rundgangs.",
};
const hours = tenths => (tenths / 10).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
let game;
let screen;
let log = [];
let currentTimers = [];
let audio;
let previewVoice;
let leaveSetup;
const voiceIds = {
  katha: "katha", rappl: "dennis-rappl", philip: "philip", viktorib: "viktorib",
  victoria: "victoria", sabrina: "sabrina", dennisG: "dennis-gordt", elke: "elke",
};
const jawCuts = { angi: 84, samira: 73, rappl: 72, philip: 71, david: 76, sabrina: 64 };
const statValue = (value, index) => index >= 3 ? `${value} %` : String(value);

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
    ["hp", figure.hp, 100, "Maximale Lebenspunkte"],
    ["attack", figure.attack, 10, "Schaden beim Standardangriff"],
    ["guard", figure.guard, 10, "Abgefangener Schaden beim Abwehren"],
    ["reliability", 100 - figure.fail, 100, "Chance auf gelungene Abwehr"],
    ["parry", figure.parry, 45, "Paradechance für extra Schutz und Fokus"],
    ["accuracy", 100 - figure.miss, 100, "Trefferchance"],
    ["critical", figure.critical, 25, `Krit-Chance · +${CRITICAL_DAMAGE_BONUS} % Schaden`],
  ].map(([id, value, max, description], index) => ({
    value, max, description, scale: index < 3 ? max : null, ...STAT_BADGES[id],
  }));
}

function radar(parent, axes) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 320 276");
  svg.setAttribute("aria-hidden", "true");
  parent.append(svg);
  const cx = 160;
  const cy = 138;
  const radius = 54;
  const outerGap = 15;
  const outerHeight = 66;
  const middleHeight = 54;
  const tagWidth = 42;
  const tagHeight = 18;
  const outerWidth = 96;
  const leftEdge = 6;
  const rightEdge = 2 * cx - leftEdge;
  const top = cy - radius - outerGap - outerHeight;
  const middle = cy - middleHeight / 2;
  const bottom = cy + radius + outerGap;
  const bottomInset = 18;
  const calloutBoxes = [
    { x: 110, y: top, w: 100, h: outerHeight, edge: "bottom" },
    { x: rightEdge - outerWidth, y: top, w: outerWidth, h: outerHeight, edge: "bottom" },
    { x: rightEdge - 94, y: middle, w: 94, h: middleHeight, edge: "left" },
    { x: rightEdge - outerWidth - bottomInset, y: bottom, w: outerWidth, h: outerHeight, edge: "top" },
    { x: leftEdge + bottomInset, y: bottom, w: outerWidth, h: outerHeight, edge: "top" },
    { x: leftEdge, y: middle, w: 94, h: middleHeight, edge: "right" },
    { x: leftEdge, y: top, w: outerWidth, h: outerHeight, edge: "bottom" },
  ];
  const point = (index, distance) => [
    cx + Math.sin(index * 2 * Math.PI / axes.length) * distance,
    cy - Math.cos(index * 2 * Math.PI / axes.length) * distance,
  ];
  function shape(layer, tag, attributes, text = "") {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    node.textContent = text;
    layer.append(node);
    return node;
  }
  const plot = shape(svg, "g", { class: "radar-plot" });
  const labels = shape(svg, "g", { class: "radar-labels" });
  for (const fraction of [.25, .5, .75, 1]) {
    shape(plot, "circle", { cx, cy, r: radius * fraction, class: "radar-grid" });
  }
  for (const index of axes.keys()) {
    const [x, y] = point(index, radius);
    shape(plot, "line", { x1: cx, y1: cy, x2: x, y2: y, class: "radar-grid" });
  }
  const polygon = shape(plot, "polygon", { class: "radar-shape" });
  const readouts = [];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let ratios = axes.map(({ value, max }) => value / max);
  let frame;

  function drawPolygon() {
    polygon.setAttribute("points", ratios.map((ratio, index) => point(index, radius * ratio).join(",")).join(" "));
  }

  drawPolygon();
  for (const [index, { label, value, scale, code, color }] of axes.entries()) {
    const [axisX, axisY] = point(index, radius);
    const { x, y, w, h, edge } = calloutBoxes[index];
    const textX = x + w / 2;
    const edgeX = edge === "left" ? x : edge === "right" ? x + w : textX;
    const edgeY = edge === "top" ? y : edge === "bottom" ? y + h : y + h / 2;
    const callout = shape(labels, "g", { class: "radar-callout", style: `--radar-color:${color}` });
    shape(callout, "line", { x1: axisX, y1: axisY, x2: edgeX, y2: edgeY });
    shape(callout, "circle", { cx: axisX, cy: axisY, r: 2 });
    shape(callout, "rect", { x, y, width: w, height: h, rx: 5, class: "radar-card" });
    shape(callout, "path", {
      d: `M ${x} ${y + 5} a 5 5 0 0 1 5 -5 h ${tagWidth - 5} v ${tagHeight - 4} q 0 4 -4 4 H ${x} Z`,
      class: "radar-code-tag",
    });
    const headerY = y + 14;
    shape(callout, "text", { x: x + tagWidth / 2, y: headerY, "text-anchor": "middle", class: "radar-code" }, code);
    const reading = shape(callout, "text", { x: x + w - 6, y: headerY, "text-anchor": "end", class: "radar-value" });
    readouts.push(shape(reading, "tspan", {}, statValue(value, index)));
    if (scale) shape(reading, "tspan", { class: "office-stat-scale" }, ` / ${scale}`);
    const twoLines = label === "Durchsetzungsfähigkeit";
    const titleY = y + (twoLines ? 36 : h === middleHeight ? 40 : 44);
    const title = shape(callout, "text", { x: textX, y: titleY, "text-anchor": "middle", class: "radar-label" });
    if (twoLines) {
      shape(title, "tspan", {}, "Durchsetzungs-");
      shape(title, "tspan", { x: textX, dy: 12 }, "fähigkeit");
    } else title.textContent = label;
  }

  return function update(nextAxes) {
    const target = nextAxes.map(({ value, max }) => value / max);
    nextAxes.forEach(({ value }, index) => {
      readouts[index].textContent = statValue(value, index);
    });
    cancelAnimationFrame(frame);
    if (reducedMotion.matches || ratios.every((ratio, index) => ratio === target[index])) {
      ratios = target;
      drawPolygon();
      return;
    }

    const from = ratios;
    const start = performance.now();
    function animate(now) {
      if (!polygon.isConnected) return;
      const progress = Math.min(1, (now - start) / 260);
      ratios = progress === 1 ? target : from.map((ratio, index) => ratio + (target[index] - ratio) * progress);
      drawPolygon();
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  };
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

const specialTitleMeasure = document.createElement("canvas").getContext("2d");
if (specialTitleMeasure) specialTitleMeasure.font = "750 100px system-ui";

function renderSpecial(card, { name, cost, damage, guard, heal, miss, recoil, critical, lock }, { showChanceModifiers = true } = {}) {
  card.classList.add("office-special-card");
  const heading = el(card, "span", "", "office-special-heading");
  const title = el(heading, "span", name, "office-special-name");
  const titleWidth = specialTitleMeasure?.measureText(name.toLocaleUpperCase("de")).width;
  if (titleWidth > 0) title.style.setProperty("--special-title-fit", `${9850 / titleWidth}cqw`);
  const price = el(card, "span", "", "office-special-price");
  price.dataset.costTier = cost < 3 ? "low" : cost < 4 ? "medium" : "high";
  el(price, "span", "Kostet ");
  el(price, "strong", `${cost} Fokus `);
  el(price, "span", "pro Benutzung", "office-special-price-unit");
  const opening = SPECIAL_ATTACK_OPENINGS[name];
  const mainEffect = damage ? "damage" : "heal";
  function effectText(key, plain, consequence) {
    const lead = key === "miss" && name === "Kindergebrüll" ? "An {stat} ist nicht zu denken" : key === mainEffect ? opening : "";
    return lead ? `${lead}, darum ${consequence}` : plain;
  }
  const effects = [
    guard && {
      target: "self",
      label: "Schutz",
      delta: guard,
      text: "Gut abgeschirmt – du fängst diese Runde bis zu {value} Schaden ab.",
      detail: "Du bekommst den Schutz auch ohne Abwehraktion.",
    },
    heal && { target: "self", stat: "hp", delta: heal,
      text: effectText("heal", "Du gewinnst bis zu {value} {stat}n zurück.", "gewinnst du bis zu {value} {stat}n zurück.") },
    recoil && { target: "self", stat: "hp", delta: -recoil,
      text: "Wenn du triffst, spürst du den Rückstoß selbst und verlierst {value} {stat}n." },
    critical && {
      target: "self",
      stat: "critical",
      delta: critical,
      unit: " %-Pkt.",
      text: showChanceModifiers
        ? `Deine Chance auf einen {stat} ${critical > 0 ? "steigt" : "sinkt"} bei diesem Angriff um {value}.`
        : `Mit diesem Angriff gelingt dir ${critical > 0 ? "leichter" : "seltener"} ein {stat}.`,
    },
    damage && {
      target: "opponent",
      stat: "hp",
      delta: -damage,
      hint: "Grundschaden vor Abwehr",
      text: effectText("damage", "Der {stat} deines Gegners sinkt um {value}.", "sinkt der {stat} deines Gegners um {value}."),
    },
    miss && {
      target: "opponent",
      stat: "accuracy",
      delta: -miss,
      unit: " %-Pkt.",
      text: showChanceModifiers
        ? effectText("miss",
          `Der {stat} deines Gegners ${miss > 0 ? "leidet" : "zahlt sich aus"}. Seine Trefferchance ${miss > 0 ? "sinkt" : "steigt"} diese Runde um {value}.`,
          `${miss > 0 ? "sinkt" : "steigt"} die Trefferchance deines Gegners diese Runde um {value}.`)
        : `Dein Gegner trifft diese Runde ${miss > 0 ? "seltener" : "häufiger"}, weil sein {stat} ${miss > 0 ? "sinkt" : "steigt"}.`,
    },
    lock && { target: "opponent", label: "Gegenstand", state: "gesperrt", text: "Dein Gegner kann seinen ausgerüsteten Gegenstand diese Runde nicht einsetzen." },
  ].filter(Boolean);
  const groups = renderEffectSummary(heading, effects, { showChanceModifiers });
  const description = el(card, "small", "", "office-special-effects");
  for (const group of groups) {
    const section = el(description, "span", "", "office-special-effect-group");
    for (const entry of group.effects) {
      const effect = el(section, "span");
      renderSpecialSentence(effect, entry.text, entry);
      if (entry.detail) renderSpecialSentence(el(effect, "span", "", "office-special-detail"), entry.detail, entry);
    }
  }
}

function renderEffectSummary(parent, effects, { showChanceModifiers = true } = {}) {
  const groups = [
    { title: "Du", effects: effects.filter(effect => effect.target === "self") },
    { title: "Gegner", effects: effects.filter(effect => effect.target === "opponent") },
  ].filter(group => group.effects.length);
  const visibleGroups = groups
    .map(group => ({ ...group, effects: showChanceModifiers ? group.effects : group.effects.filter(effect => !effect.unit) }))
    .filter(group => group.effects.length);
  if (!visibleGroups.length) return groups;
  const summary = el(parent, "span", "", "office-special-summary");
  for (const group of visibleGroups) {
    const rowsByTime = new Map();
    for (const effect of group.effects) {
      const time = effect.when ?? effect.condition ?? "";
      if (!rowsByTime.has(time)) rowsByTime.set(time, []);
      rowsByTime.get(time).push(effect);
    }
    for (const rowEffects of rowsByTime.values()) {
      const { when, condition } = rowEffects[0];
      const row = el(summary, "span", "", "office-special-summary-row");
      const title = when && group.title === "Du" ? when : [group.title, when].filter(Boolean).join(" · ");
      const label = el(row, "span", title, "office-special-marker-target");
      if (when) label.classList.add("office-effect-row-time");
      const markers = el(row, "span", "", "office-special-summary-markers");
      for (const effect of rowEffects) renderEffectMarker(markers, effect);
      if (condition) el(markers, "span", condition, "office-special-marker-condition");
    }
  }
  return groups;
}

function renderEffectMarker(parent, { stat, label, delta, state, hint, unit = "" }) {
  const marker = el(parent, "span", "", "office-special-stat-marker");
  if (stat) specialStatBadge(marker, STAT_BADGES[stat]);
  else el(marker, "span", label, "office-special-marker-label");
  const value = state ?? `${delta < 0 ? "−" : "+"}${Math.abs(delta)}${unit}`;
  const amount = el(marker, "strong", value, "office-special-marker-value");
  amount.dataset.direction = delta > 0 ? "positive" : "negative";
  if (hint) amount.title = hint;
}

function itemEffectMarkers({ effect = {}, passive = {} }) {
  const markers = [
    ...itemModifierMarkers(effect),
    ...itemModifierMarkers(effect.later ?? {}, "in 1 Rd."),
    ...itemModifierMarkers(passive),
  ];
  if (effect.delayedHeal) {
    markers.push({ target: "self", stat: "hp", delta: effect.delayedHeal, when: "in 2 Rd." });
  }
  if (effect.noGuardFocus) {
    markers.push({ target: "self", label: "Abwehrfokus", state: "aus", hint: "Diese Runde kein Fokus durch Abwehr" });
  }
  if (effect.carton) {
    markers.push(
      { target: "opponent", stat: "accuracy", delta: -effect.carton * CARTON_COVER.missPerCarton, unit: " %-Pkt." },
      { target: "self", condition: `bei ${CARTON_COVER.max} Kartons`, label: "Schutz", delta: CARTON_COVER.fullProtection,
        hint: "Schutz bei jeder Aktion nach dem Volltrefferbonus" },
    );
  }
  return markers;
}

function personalItemName({ name, kind, subscriptionName }) {
  return subscriptionName ?? (kind ? name : `${name}-Abo`);
}

function itemModifierMarkers({ heal, attack, guard, block, miss, enemyMiss, parry, critical, focus, carton }, when) {
  return [
    heal && { stat: "hp", delta: heal },
    attack && { stat: "attack", delta: attack },
    guard && { label: "Schutz", delta: guard },
    block && { stat: "guard", delta: block },
    miss && { stat: "accuracy", delta: -miss, unit: " %-Pkt." },
    parry && { stat: "parry", delta: parry, unit: " %-Pkt." },
    critical && { stat: "critical", delta: critical, unit: " %-Pkt." },
    focus && { label: "Fokus", delta: focus },
    carton && { label: "Karton", delta: carton },
    enemyMiss && { target: "opponent", stat: "accuracy", delta: -enemyMiss, unit: " %-Pkt." },
  ].filter(Boolean).map(marker => ({ target: "self", when, ...marker }));
}

function specialStatBadge(parent, { code, color, label }) {
  const badge = el(parent, "abbr", code, "office-stat-code office-special-stat-code");
  badge.title = label;
  badge.style.setProperty("--stat-bar", color);
}

function renderSpecialSentence(parent, text, { stat, delta, unit }) {
  for (const part of text.split(/(\{stat\}|\{value\})/)) {
    if (part === "{stat}") {
      const badge = STAT_BADGES[stat];
      const word = el(parent, "span", "", "office-special-stat-name");
      specialStatBadge(word, badge);
      word.append(badge.label.slice(badge.code.length));
    } else if (part === "{value}") {
      const amount = el(parent, "strong", `${Math.abs(delta)}${unit ? "%-Punkte" : " Punkte"}`, "office-special-marker-value");
      amount.dataset.direction = delta > 0 ? "positive" : "negative";
    } else {
      parent.append(part);
    }
  }
}

function specialChoices(parent, figure, value, onSelect) {
  const row = el(parent, "div", "", "office-choices");
  for (const [index, special] of figure.specials.entries()) {
    const card = button(row, "", () => onSelect(index), { pressed: value === index });
    renderSpecial(card, special);
  }
}

function setup(step) {
  const figures = [...step.figures];
  for (let index = figures.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [figures[index], figures[other]] = [figures[other], figures[index]];
  }
  let position = 0;
  let swipe;
  let dragged = false;
  let moving = false;
  let cards;
  let sprite;
  let voiceId;
  let item;
  let special;
  let deckHintTimer;
  let startHintTimer;
  const hintDelay = 5000;
  const nextDeckHintAt = [];
  let deckHint;
  let radarInFront = false;
  let notePopup;
  let noteTrigger;
  let noteMotion;
  let noteClosing = false;
  let activeCard = 0;
  let cardOffsets = [];
  const deck = el(panel, "div", "", "office-deck");
  const track = el(deck, "div", "", "office-deck-track");
  const picker = el(track, "section", "", "office-picker office-deck-card");
  const profile = el(picker, "section", "", "office-profile");
  profile.setAttribute("aria-label", "Spielfigur wählen");
  const profileContent = el(profile, "div", "", "office-profile-content");
  const identity = el(profileContent, "div", "", "office-figure-header");
  const name = el(identity, "h3", "", "office-figure-name");
  name.setAttribute("aria-live", "polite");
  const group = el(identity, "p", "", "office-figure-group office-group-label");
  const preview = el(profileContent, "div", "", "office-preview-frame");
  preview.setAttribute("role", "group");
  preview.setAttribute("aria-label", `Figurenvorschau · ${step.season}`);
  const winter = step.season === "Winter";
  const stage = el(preview, "div", "", `character-preview office-stage ${winter ? "office-preview-snow" : "office-preview-sun"}`);
  const weatherMark = el(stage, "span", winter ? "❄︎" : "", "office-weather-mark");
  if (!winter) weatherMark.classList.add("office-weather-temperature");
  weatherMark.setAttribute("aria-hidden", "true");
  const navigation = el(stage, "div", "", "office-figure-navigation");
  const previous = button(navigation, "‹", () => change(-1), { disabled: figures.length < 2 });
  previous.setAttribute("aria-label", "Vorherige Spielfigur");
  const next = button(navigation, "›", () => change(1), { disabled: figures.length < 2 });
  next.setAttribute("aria-label", "Nächste Spielfigur");
  const quote = el(preview, "p", "", "speech-bubble");
  const noteBox = el(profileContent, "div", "", "office-note-box");
  const noteToggle = button(noteBox, "", openNote);
  noteToggle.className = "office-note-toggle";
  noteToggle.setAttribute("aria-haspopup", "dialog");
  noteToggle.setAttribute("aria-expanded", "false");
  const noteWindow = el(noteToggle, "span", "", "office-note-window");
  const note = el(noteWindow, "span", "", "office-note-text");
  const values = button(profileContent, "", swapStatLayers);
  values.className = "office-values";
  values.setAttribute("aria-label", "Figurenwerte: Radar anzeigen");
  const summary = el(profileContent, "span");
  summary.id = "office-stat-summary";
  summary.hidden = true;
  values.setAttribute("aria-describedby", summary.id);
  const plot = el(values, "span", "", "office-stat-plot");
  const list = el(plot, "span", "", "office-stat-list");
  list.setAttribute("aria-hidden", "true");
  const initialAxes = figureValues(FIGURES[figureAt(0)]);
  const stats = initialAxes.map(({ label, description, code, color }) => {
    const row = el(list, "span", "", "office-stat-row");
    row.style.setProperty("--stat-bar", color);
    const caption = el(row, "span", "", "office-stat-label");
    const title = el(caption, "span", "", "office-stat-title");
    el(title, "span", code, "office-stat-code");
    el(title, "span", label);
    el(caption, "span", description, "office-stat-description");
    const rail = el(row, "span", "", "office-stat-rail");
    const track = el(rail, "span", "", "office-stat-track");
    const reading = el(rail, "span", "", "office-stat-value");
    const number = el(reading, "strong");
    const denominator = el(reading, "span", "", "office-stat-scale");
    return { number, denominator, fill: el(track, "span") };
  });
  const updateRadar = radar(el(plot, "span", "", "office-radar-layer"), initialAxes);
  const back = deckLink(picker, "Zurück", 0, true);
  const loadout = el(track, "section", "", "office-specials-page office-deck-card");
  const forward = deckLink(loadout, "Spezialattacken", 1);
  const specialsHeading = el(loadout, "h2", "Spezialattacken", "office-heading office-loadout-title");
  specialsHeading.tabIndex = -1;
  const loadoutContent = el(loadout, "div", "", "office-loadout");
  const loadoutLayout = el(loadoutContent, "div", "", "office-loadout-layout");
  const attacks = el(loadoutLayout, "section", "", "office-loadout-attacks");
  el(attacks, "p", "Du sammelst Fokus beim erfolgreichen Abwehren und verbrauchst ihn für Spezialattacken.", "office-muted");
  const choices = el(attacks, "div", "", "office-special-choices");
  const equipmentBack = deckLink(loadout, "Zurück", 1, true);
  const equipment = el(track, "section", "", "office-equipment-page office-deck-card");
  const equipmentForward = deckLink(equipment, "Persönliche Ausrüstung", 2);
  const equipmentHeading = el(equipment, "h2", "Persönliche Ausrüstung", "office-heading office-loadout-title");
  equipmentHeading.tabIndex = -1;
  const equipmentContent = el(equipment, "div", "", "office-loadout");
  const equipmentLayout = el(equipmentContent, "div", "", "office-equipment-layout");
  const itemGallery = el(equipmentLayout, "div", "", "office-item-gallery");
  itemGallery.setAttribute("role", "region");
  itemGallery.setAttribute("aria-label", "Persönliche Ausrüstung wählen");
  itemGallery.tabIndex = 0;
  const equipmentFooter = el(equipment, "div", "", "office-loadout-footer");
  const start = button(equipmentFooter, "Durchlauf starten", () => {
    cue();
    advance({ character: figureAt(0), item, special });
  }, { primary: true, disabled: true });
  const directoryBack = button(equipment, "↓ Zurück zur persönlichen Ausrüstung", () => snapDeck(2));
  directoryBack.className = "office-deck-back";
  const directory = el(track, "section", "", "office-directory-page office-deck-card");
  const directoryForward = button(directory, "↑ Bürokartei", () => snapDeck(3));
  directoryForward.className = "office-directory-teaser";
  const directoryHeading = el(directory, "h2", "Bürokartei", "office-heading");
  directoryHeading.tabIndex = -1;
  const directoryContent = el(directory, "div", "", "office-directory-content");
  const directoryLayout = el(directoryContent, "div");
  const directoryTabs = el(directoryLayout, "div", "", "office-directory-tabs");
  const npcTab = button(directoryTabs, "NPCs", () => showDirectory(false), { pressed: true });
  const bossTab = button(directoryTabs, "Bossgegner", () => showDirectory(true), { pressed: false });
  const directoryEntries = el(directoryLayout, "div", "", "office-directory-entries");
  const deckCards = [picker, loadout, equipment, directory];

  function deckLink(parent, title, index, isBack = false) {
    const link = button(parent, "", () => snapDeck(index));
    link.className = isBack ? "office-deck-back office-arrow-back" : "office-deck-teaser";
    el(link, "span", "‹", "office-deck-arrow").setAttribute("aria-hidden", "true");
    el(link, "span", title, isBack ? "" : "office-loadout-title");
    el(link, "span", "›", "office-deck-arrow").setAttribute("aria-hidden", "true");
    return link;
  }

  function showDirectory(bosses) {
    npcTab.setAttribute("aria-pressed", !bosses);
    bossTab.setAttribute("aria-pressed", bosses);
    directoryEntries.textContent = "";
    const ids = bosses ? Object.keys(BOSSES) : Object.keys(directoryNotes).filter(id => !BOSSES[id]);
    for (const id of ids) {
      const figure = FIGURES[id];
      const entry = button(directoryEntries, "", () => showNote(entry, figure.name, directoryNotes[id]));
      entry.className = "office-directory-entry";
      entry.setAttribute("aria-haspopup", "dialog");
      portrait(entry, figure);
      el(entry, "strong", figure.name);
      showGroup(entry, el(entry, "span", "", "office-group-label"), figure);
    }
    fitSelectionContent(directoryContent, directoryLayout);
  }

  function swapStatLayers() {
    radarInFront = !radarInFront;
    values.setAttribute("aria-label", radarInFront ? "Figurenwerte: Balken anzeigen" : "Figurenwerte: Radar anzeigen");
    values.classList.toggle("office-radar-front", radarInFront);
  }

  function deckPosition() {
    const transform = getComputedStyle(track).transform;
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  }

  function positionDeck(offset, duration = 0) {
    track.style.transitionDuration = `${duration}ms`;
    track.style.transform = `translateY(${offset}px)`;
  }

  function snapDeck(index, velocity = 0) {
    deckHint?.cancel();
    const target = -cardOffsets[index];
    const distance = Math.abs(target - deckPosition());
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0 : Math.min(480, Math.max(230, distance / Math.max(0.85, Math.abs(velocity))));
    positionDeck(target, duration);
    if (activeCard === index) return;
    activeCard = index;
    if (index) stopPreviewVoice();
    scheduleDeckHint(duration);
    updateDeckAccess();
    fitSelection();
    [forward, specialsHeading, equipmentHeading, directoryHeading][index].focus({ preventScroll: true });
  }

  function updateDeckAccess() {
    deck.classList.toggle("office-deck-specials", activeCard === 1);
    deck.classList.toggle("office-deck-equipment", activeCard === 2);
    deck.classList.toggle("office-deck-directory", activeCard === 3);
    deckCards.forEach((card, index) => { card.dataset.active = String(index === activeCard); });
    profile.inert = activeCard !== 0;
    loadoutContent.inert = activeCard !== 1;
    equipmentContent.inert = equipmentFooter.inert = activeCard !== 2;
    directoryContent.inert = activeCard !== 3;
    back.hidden = activeCard !== 1;
    equipmentBack.hidden = activeCard !== 2;
    directoryBack.hidden = activeCard !== 3;
    forward.tabIndex = activeCard === 0 ? 0 : -1;
    forward.setAttribute("aria-expanded", activeCard === 1);
    equipmentForward.tabIndex = activeCard === 1 ? 0 : -1;
    equipmentForward.setAttribute("aria-expanded", activeCard === 2);
    directoryForward.tabIndex = activeCard === 2 ? 0 : -1;
    directoryForward.setAttribute("aria-expanded", activeCard === 3);
  }

  function openNote() {
    deckHint?.cancel();
    const figure = FIGURES[figureAt(0)];
    showNote(noteToggle, figure.name, figure.note);
  }

  function showNote(trigger, name, text) {
    if (notePopup) return;
    noteTrigger = trigger;
    const source = trigger.getBoundingClientRect();
    notePopup = el(document.body, "dialog", "", "office-note-popup");
    notePopup.setAttribute("aria-label", `Figureninfo zu ${name}`);
    const card = button(notePopup, "", closeNote);
    card.className = "office-note-popup-card";
    card.setAttribute("aria-label", "Figureninfo schließen");
    const isPlayerNote = trigger === noteToggle;
    const details = el(card, "span", text, "office-note-popup-text");
    if (isPlayerNote) details.classList.add("office-note-text");
    details.id = "office-note-description";
    card.setAttribute("aria-describedby", details.id);
    const title = el(card, "strong", isPlayerNote ? "SPIELRINFO" : name, "office-note-popup-name");
    if (isPlayerNote) title.classList.add("office-player-note-title");
    card.prepend(title);
    el(card, "span", "×", "office-note-popup-close").setAttribute("aria-hidden", "true");
    notePopup.addEventListener("cancel", event => { event.preventDefault(); closeNote(); });
    notePopup.addEventListener("click", event => { if (event.target === notePopup) closeNote(); });
    notePopup.showModal();
    trigger.setAttribute("aria-expanded", "true");
    trigger.classList.add("office-note-away");

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = notePopup.getBoundingClientRect();
    const x = source.left + source.width / 2 - target.left - target.width / 2;
    const y = source.top + source.height / 2 - target.top - target.height / 2;
    noteMotion = notePopup.animate([
      { transform: `translate(${x}px, ${y}px) scale(${source.width / target.width}, ${source.height / target.height})` },
      { transform: "none" },
    ], { duration: 285, easing: "cubic-bezier(.22, .75, .28, 1)", fill: "both" });
  }

  function closeNote() {
    if (!notePopup || noteClosing) return;
    noteClosing = true;
    if (noteMotion) {
      noteMotion.onfinish = removeNote;
      noteMotion.reverse();
    } else removeNote();
  }

  function removeNote() {
    if (!notePopup) return;
    noteMotion?.cancel();
    noteMotion = undefined;
    noteTrigger.classList.remove("office-note-away");
    noteTrigger.setAttribute("aria-expanded", "false");
    notePopup.close();
    notePopup.remove();
    notePopup = undefined;
    noteTrigger = undefined;
    noteClosing = false;
  }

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
    const character = figureAt(0);
    const figure = FIGURES[character];
    voiceId = voiceIds[character] ?? figure.portrait;
    stage.querySelectorAll(".office-preview-card").forEach(card => card.remove());
    cards = [-1, 0, 1].map(offset => {
      const id = figureAt(offset);
      const neighbor = FIGURES[id];
      const card = offset ? el(stage, "div") : button(stage, "", speak);
      card.className = "office-preview-card";
      card.dataset.group = neighbor.group;
      const figureIndex = step.figures.indexOf(id);
      const cycle = 3.15 + figureIndex * .085;
      card.style.setProperty("--idle-duration", `${cycle}s`);
      card.style.setProperty("--idle-offset", `-${(figureIndex * .91 + .21) % cycle}s`);
      card.style.setProperty("--gesture-duration", `${12 + figureIndex * .38}s`);
      card.style.setProperty("--gesture-offset", `-${(figureIndex * 3.7 + 1.2) % 12}s`);
      if (offset) card.setAttribute("aria-hidden", "true");
      else card.setAttribute("aria-label", `Signatursatz von ${figure.name} abspielen`);
      const puppet = previewSprite(card, neighbor, id);
      if (winter) {
        const hat = el(puppet, "span", "", "office-winter-hat");
        el(hat, "span");
      } else {
        el(puppet, "span", "", "office-sweat-drop");
        el(puppet, "span", "", "office-sweat-drop office-sweat-drop-secondary");
      }
      if (!offset) sprite = puppet;
      return card;
    });
    placeCards(0);
    quote.textContent = `„${figurenstimmen[voiceId]}“`;
    name.textContent = "";
    el(name, "span", figure.name);
    specialsHeading.setAttribute("aria-label", `Spezialattacken von ${figure.name}`);
    showGroup(picker, group, figure);
    note.textContent = figure.note;
    noteToggle.setAttribute("aria-label", `Figureninfo zu ${figure.name} öffnen`);
    const axes = figureValues(figure);
    summary.textContent = axes.map(({ label, value, scale, description }, index) =>
      `${label}: ${statValue(value, index)}${scale ? ` auf einer Skala bis ${scale}` : ""}, ${description}.`).join(" ");
    axes.forEach(({ value, max, scale }, index) => {
      const { number, denominator, fill } = stats[index];
      number.textContent = statValue(value, index);
      denominator.textContent = scale ? ` / ${scale}` : "";
      fill.style.transform = `scaleX(${value / max})`;
    });
    updateRadar(axes);
    choices.textContent = "";
    specialChoices(choices, figure, special, index => {
      if (special === undefined) {
        nextDeckHintAt[1] = performance.now() + hintDelay;
        scheduleDeckHint();
      }
      special = index;
      Array.from(choices.querySelectorAll("button")).forEach((card, i) => card.setAttribute("aria-pressed", i === index));
      updateLoadoutSelection();
    });
    updateLoadoutSelection();
    fitSelectionContent(profile, profileContent);
    speak();
  }

  function figureAt(offset) {
    return figures[(position + offset + figures.length) % figures.length];
  }

  function placeCards(progress) {
    cards.forEach((card, index) => {
      const offset = index - 1 + progress;
      const distance = Math.min(1, Math.abs(offset));
      card.style.transform = `translateX(-50%) translateX(${offset * stage.clientWidth * .36}px) scale(${1 - distance * .25})`;
      card.style.opacity = 1 - distance * .58;
    });
  }

  function change(direction) {
    if (figures.length < 2 || moving) return;
    window.clearTimeout(deckHintTimer);
    deckHint?.cancel();
    function finish() {
      position = (position + direction + figures.length) % figures.length;
      special = undefined;
      nextDeckHintAt[1] = undefined;
      moving = false;
      stage.classList.remove("office-sliding");
      showFigure();
      nextDeckHintAt[0] = performance.now() + hintDelay;
      scheduleDeckHint();
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    moving = true;
    stage.classList.add("office-sliding");
    placeCards(-direction);
    later(180, finish);
  }

  function scheduleDeckHint(minimumDelay = 0) {
    window.clearTimeout(deckHintTimer);
    const nextHint = nextDeckHintAt[activeCard];
    if (nextHint === undefined) return;
    deckHintTimer = window.setTimeout(hintAtNextCard, Math.max(minimumDelay, nextHint - performance.now()));
  }

  function hintAtNextCard() {
    nextDeckHintAt[activeCard] = performance.now() + hintDelay;
    scheduleDeckHint();
    if (document.hidden || swipe || moving || notePopup || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const offset = -cardOffsets[activeCard];
    deckHint = track.animate([
      { transform: `translateY(${offset}px)` },
      { transform: `translateY(${offset - 16}px)`, offset: .42 },
      { transform: `translateY(${offset}px)` },
    ], { duration: 540, easing: "ease-in-out" });
  }

  function keydown(event) {
    if (notePopup) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        closeNote();
      }
      return;
    }
    if (activeCard !== 0) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input, select, textarea, [contenteditable]")) return;
    event.preventDefault();
    change(event.key === "ArrowLeft" ? -1 : 1);
  }
  function pointerdown(event) {
    deckHint?.cancel();
    dragged = false;
    if (!event.isPrimary || event.pointerType !== "touch") return;
    if (notePopup || moving || event.target.closest("input, select, textarea")) return;
    if (itemGallery.contains(event.target) || (itemDetail.contains(event.target) && itemDetail.scrollHeight > itemDetail.clientHeight)) return;
    stage.classList.remove("office-sliding");
    swipe = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      lastY: event.clientY, lastTime: event.timeStamp, velocity: 0,
    };
  }
  function pointermove(event) {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (!swipe.axis && Math.max(Math.abs(x), Math.abs(y)) < 10) return;
    if (!swipe.axis) {
      swipe.axis = Math.abs(x) > Math.abs(y) ? "horizontal" : "vertical";
      if (swipe.axis === "vertical") swipe.start = deckPosition();
    }
    dragged = true;
    if (swipe.axis === "vertical") {
      const elapsed = Math.max(8, event.timeStamp - swipe.lastTime);
      swipe.velocity = (event.clientY - swipe.lastY) / elapsed;
      swipe.lastY = event.clientY;
      swipe.lastTime = event.timeStamp;
      const offset = swipe.start + y;
      const bounded = Math.max(-cardOffsets[cardOffsets.length - 1], Math.min(0, offset));
      positionDeck(bounded + Math.max(-24, Math.min(24, (offset - bounded) * .28)));
      return;
    }
    if (activeCard !== 0) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      placeCards(Math.max(-1, Math.min(1, x / Math.max(1, stage.clientWidth * .36))));
    }
  }
  function pointerup(event) {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (swipe.axis === "vertical") {
      const velocity = event.timeStamp - swipe.lastTime < 85 ? Math.max(-2.6, Math.min(2.6, swipe.velocity)) : 0;
      const direction = y < 0 ? 1 : -1;
      const next = activeCard + direction;
      const projected = -direction * (y + velocity * 145);
      const switchCard = next >= 0 && next < cardOffsets.length && Math.abs(y) >= 24
        && projected >= Math.abs(cardOffsets[next] - cardOffsets[activeCard]) * .31;
      swipe = undefined;
      snapDeck(switchCard ? next : activeCard, velocity);
      return;
    }
    swipe = undefined;
    if (activeCard === 0 && Math.abs(x) >= 34 && Math.abs(x) > Math.abs(y)) {
      dragged = true;
      change(x > 0 ? -1 : 1);
    } else resetCards();
  }
  function resetCards() {
    if (swipe?.axis === "vertical") snapDeck(activeCard);
    swipe = undefined;
    if (moving) return;
    stage.classList.add("office-sliding");
    placeCards(0);
  }
  function suppressSwipeClick(event) {
    if (!dragged || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    dragged = false;
  }
  function resize() {
    if (swipe) return;
    deckHint?.cancel();
    const viewport = window.visualViewport;
    const height = viewport && viewport.scale === 1 ? viewport.height : window.innerHeight;
    deck.style.height = `${Math.max(0, Math.floor(height - deck.getBoundingClientRect().top - 12))}px`;
    const heightAvailable = deck.clientHeight;
    const peek = heightAvailable - picker.offsetHeight;
    const gap = loadout.offsetTop - picker.offsetHeight;
    cardOffsets = deckCards.map((card, index) => {
      if (index === 0) return 0;
      if (index === deckCards.length - 1) return card.offsetTop + card.offsetHeight - heightAvailable;
      return card.offsetTop - peek + gap;
    });
    positionDeck(-cardOffsets[activeCard]);
    fitSelection();
    if (!moving) placeCards(0);
  }
  function fitSelectionContent(viewport, content) {
    content.style.transform = "";
    const { paddingTop, paddingBottom } = getComputedStyle(viewport);
    const availableHeight = viewport.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
    const neededHeight = content.scrollHeight;
    if (neededHeight > availableHeight && availableHeight > 0) {
      content.style.transform = `scale(${availableHeight / neededHeight})`;
    }
  }
  function fitSelection() {
    fitSelectionContent(profile, profileContent);
    fitSelectionContent(loadoutContent, loadoutLayout);
    fitSelectionContent(directoryContent, directoryLayout);
  }
  function updateLoadoutSelection() {
    const needsSpecial = special === undefined;
    choices.classList.toggle("office-special-pending", needsSpecial);
    itemChoices.classList.toggle("office-item-pending", !needsSpecial && item === undefined);
    itemChoices.classList.toggle("office-item-selected", item !== undefined);
    start.disabled = needsSpecial || item === undefined;
    fitSelectionContent(loadoutContent, loadoutLayout);
  }
  const gestures = { keydown, pointerdown, pointermove, pointerup, pointercancel: resetCards, click: suppressSwipeClick };
  document.body.classList.add("office-choosing");
  for (const [type, handler] of Object.entries(gestures)) document.addEventListener(type, handler, true);
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  leaveSetup = () => {
    window.clearTimeout(deckHintTimer);
    window.clearTimeout(startHintTimer);
    deckHint?.cancel();
    removeNote();
    document.body.classList.remove("office-choosing");
    for (const [type, handler] of Object.entries(gestures)) document.removeEventListener(type, handler, true);
    window.removeEventListener("resize", resize);
    window.visualViewport?.removeEventListener("resize", resize);
  };
  const itemChoices = el(itemGallery, "div", "", "office-item-choices");
  const itemButtons = step.items.map(id => {
    const card = button(itemChoices, "", () => {
      if (item === undefined) {
        startHintTimer = window.setTimeout(() => start.classList.add("office-start-hint"), hintDelay);
      }
      item = id;
      itemButtons.forEach((choice, index) => choice.setAttribute("aria-pressed", step.items[index] === item));
      showItemDescription(id);
      updateLoadoutSelection();
    }, { pressed: false });
    const previewSlot = el(card, "span", "", "office-item-preview");
    previewSlot.setAttribute("aria-hidden", "true");
    el(card, "span", personalItemName(ITEMS[id]));
    return card;
  });
  for (let index = 0; index < 4; index++) {
    const placeholder = el(itemChoices, "div", "", "office-item-placeholder");
    placeholder.setAttribute("aria-hidden", "true");
    el(placeholder, "span", "", "office-item-preview");
  }
  const itemDetail = el(equipmentLayout, "div", "", "office-item-detail");
  itemDetail.setAttribute("aria-live", "polite");
  const itemSummary = el(itemDetail, "div", "", "office-item-summary");
  itemSummary.hidden = true;
  const description = el(itemDetail, "p", "Wähle deine persönliche Ausrüstung. Aktive Effekte kannst du einmal pro Kampf einsetzen. Passive wirken dauerhaft.", "office-muted");
  function showItemDescription(id) {
    const entry = ITEMS[id];
    const availability = entry.passive ? "Wirkt in jedem Kampf dauerhaft." : "Einmal pro Kampf verfügbar.";
    description.textContent = `${entry.startDescription ?? entry.description} ${availability}`;
    itemSummary.replaceChildren();
    renderEffectSummary(itemSummary, itemEffectMarkers(entry));
    itemSummary.hidden = !itemSummary.childElementCount;
  }
  showDirectory(false);
  showFigure();
  updateDeckAccess();
  resize();
}

function arena(parent, step, room) {
  const scene = el(parent, "div", "", `office-arena ${step.season === "Winter" ? "office-winter" : "office-summer"}`);
  const path = paths[room];
  if (path) scene.style.setProperty("--room", `url("./grafik/raeume/${path}.jpg")`);
  return scene;
}

function showGroup(card, label, figure) {
  card.dataset.group = figure.group;
  const groupName = GROUPS[figure.group];
  label.title = groupName;
  label.textContent = "";
  el(label, "span", groupName, "office-group-name");
  el(label, "span", groupCodes[figure.group], "office-group-code").setAttribute("aria-hidden", "true");
}

function fighter(parent, state) {
  const figure = FIGURES[state.id];
  const card = el(parent, "div", "", "office-fighter");
  el(card, "strong", figure.name);
  showGroup(card, el(card, "span", "", "office-group-label"), figure);
  const stage = el(card, "div", "", "office-fighter-stage");
  previewSprite(stage, figure, state.id);
  const stats = el(card, "div", "", "office-fighter-stats");
  const hpTag = el(stats, "span", "", "office-special-stat-marker");
  specialStatBadge(hpTag, STAT_BADGES.hp);
  const hpValue = el(hpTag, "strong", `${state.hp}/${state.maxHP}`, "office-special-marker-value");
  const focusTag = el(stats, "span", "", "office-special-stat-marker");
  el(focusTag, "span", "FOKUS", "office-special-marker-label");
  el(focusTag, "strong", `${state.focus}/${MAX_FOCUS}`, "office-special-marker-value");
  const bar = el(card, "div", "", "office-will-bar");
  bar.setAttribute("role", "meter");
  bar.setAttribute("aria-label", `Arbeitswille von ${figure.name}`);
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", String(state.maxHP));
  bar.setAttribute("aria-valuenow", String(state.hp));
  const fill = el(bar, "span", "", "office-will-fill");
  const previous = screen?.value?.previous;
  const loss = previous?.received?.defender === state.id ? previous.received.damage + previous.dealt.recoil
    : previous?.dealt?.defender === state.id ? previous.dealt.damage + previous.received.recoil : 0;
  const priorHP = Math.min(state.maxHP, state.hp + loss);
  fill.style.width = `${100 * state.hp / state.maxHP}%`;
  if (loss > 0) {
    const delay = state.id === screen.value.player.id ? 1040 : 290;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      hpValue.textContent = `${priorHP}/${state.maxHP}`;
      bar.setAttribute("aria-valuenow", String(priorHP));
      setTimeout(() => {
        hpValue.textContent = `${state.hp}/${state.maxHP}`;
        bar.setAttribute("aria-valuenow", String(state.hp));
      }, delay);
    }
  }
  if (loss > 0) {
    const lost = el(bar, "span", "", "office-will-loss");
    lost.style.animationDelay = state.id === screen.value.player.id ? "1.04s" : ".29s";
    lost.style.left = `${100 * state.hp / state.maxHP}%`;
    lost.style.width = `${100 * (priorHP - state.hp) / state.maxHP}%`;
  }
  if (state.cartons) {
    const stack = el(stage, "div", "", "office-cartons");
    stack.setAttribute("role", "img");
    stack.setAttribute("aria-label", `${figure.name}: ${state.cartons} Kartons in Deckung`);
    for (let index = 0; index < state.cartons; index++) el(stack, "i");
  }
  return card;
}

function outcome(strike) {
  if (strike.attackRoll === null) return "";
  if (strike.miss) return strike.focus ? `MISS · Abwehr +${strike.focus} Fokus` : "MISS";
  const tokens = [strike.critical && "CRITICAL", strike.parried && "Parade",
    strike.guarded && !strike.parried && "Abwehr", `${strike.damage} Schaden`,
    strike.recoil && `${strike.recoil} LP Rückstoß`, strike.focus && `+${strike.focus} Fokus durch Abwehr`];
  return tokens.filter(Boolean).join(" · ");
}

function story(parent, text, className = "office-story") {
  const box = el(parent, "div", "", className);
  box.setAttribute("aria-live", "polite");
  const content = el(box, "span", "", "office-story-content");
  const chunks = [];
  for (const chunk of text.split(/(<strong>.*?<\/strong>)/g)) {
    if (!chunk) continue;
    const strong = chunk.startsWith("<strong>") && chunk.endsWith("</strong>");
    const value = strong ? chunk.slice(8, -9) : chunk;
    const node = document.createTextNode("");
    if (strong) el(content, "strong").append(node);
    else content.append(node);
    chunks.push({ node, characters: Array.from(value) });
  }
  const reserve = content.cloneNode(true);
  reserve.className = "office-story-reserve";
  reserve.setAttribute("aria-hidden", "true");
  const reserveNodes = document.createTreeWalker(reserve, NodeFilter.SHOW_TEXT);
  for (const chunk of chunks) {
    const node = reserveNodes.nextNode();
    if (node) node.data = chunk.characters.join("");
  }
  box.append(reserve);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const chunk of chunks) chunk.node.data = chunk.characters.join("");
    return box;
  }
  let chunkIndex = 0;
  let charIndex = 0;
  let revealed = 0;
  function revealNext() {
    const chunk = chunks[chunkIndex];
    if (!chunk || !box.isConnected) return;
    const char = chunk.characters[charIndex++];
    chunk.node.appendData(char);
    if (sound.checked && char.trim() && revealed % 3 === 0) cue();
    revealed++;
    if (charIndex === chunk.characters.length) { chunkIndex++; charIndex = 0; }
    if (chunkIndex < chunks.length) later(24, revealNext);
  }
  revealNext();
  return box;
}

function statBreakdown(parent, stat, base, current, factors, percent = false) {
  const section = el(parent, "details", "", "office-breakdown");
  const summary = el(section, "summary");
  const tag = el(summary, "span", "", "office-special-stat-marker");
  if (STAT_BADGES[stat]) specialStatBadge(tag, STAT_BADGES[stat]);
  else el(tag, "span", stat, "office-special-marker-label");
  const delta = current - base;
  const value = el(tag, "strong", `${current}${percent ? " %" : ""}${delta ? ` (${delta > 0 ? "+" : "−"}${Math.abs(delta)}${percent ? " %-Pkt." : ""})` : ""}`, "office-special-marker-value");
  if (delta) value.dataset.direction = delta > 0 ? "positive" : "negative";
  el(section, "p", `Basis: ${base}${percent ? " %" : ""}`);
  for (const [amount, source] of factors) if (source !== "Grundwert" && amount) {
    el(section, "p", `${source}: ${amount > 0 ? "+" : "−"}${Math.abs(amount)}${percent ? " %-Pkt." : ""}`);
  }
  const sum = factors.reduce((result, [amount]) => result + (amount || 0), 0);
  if (sum !== current) el(section, "p", `Begrenzung: ${current - sum > 0 ? "+" : "−"}${Math.abs(current - sum)}${percent ? " %-Pkt." : ""}`);
}

function roundReport(parent, step) {
  for (const note of step.notes) el(parent, "p", note);
  for (const [name, strike] of [["Ausgeteilt", step.dealt], ["Eingesteckt", step.received]]) {
    const text = outcome(strike);
    if (text) el(parent, "p", `${name} · ${text}`);
  }
}

function roundChanceSummary(card, label, changes, effect) {
  const row = el(card, "small", "", "office-chance-row");
  el(row, "span", label, "office-chance-label");
  const markers = el(row, "span", "", "office-chance-markers");
  if (effect) renderEffectMarker(markers, effect);
  for (const [stat, before, after] of changes) {
    const delta = after - before;
    const text = `${after}%${delta ? ` (${delta > 0 ? "+" : "−"}${Math.abs(delta)})` : ""}`;
    const chance = el(markers, "span", "", "office-special-stat-marker");
    specialStatBadge(chance, STAT_BADGES[stat]);
    const amount = el(chance, "strong", text, "office-special-marker-value");
    if (delta) amount.title = `Änderung um ${delta > 0 ? "+" : "−"}${Math.abs(delta)} Prozentpunkte`;
    if (delta) amount.dataset.direction = delta > 0 ? "positive" : "negative";
  }
}

function roundScreen(step) {
  status(step, `${step.room} \u00b7 Runde ${step.round}`);
  const combatView = el(panel, "section", "", "office-combat-view");
  story(combatView, step.combatEvent ?? `Kampf gegen ${FIGURES[step.enemy.id].name} \u00b7 Runde ${step.round}.`, "office-event office-story");
  const scene = arena(combatView, step, step.room);
  scene.classList.add("office-combat-scene");
  if (step.combatEvent) {
    const name = step.combatEvent.startsWith("Siggi") ? "Siggi" : step.combatEvent.startsWith("Elke") ? "Elke" : step.combatEvent.includes("Michael Mack") ? "Michael Mack" : null;
    if (name) {
      const placeholder = el(scene, "div", "", "office-event-figure");
      placeholder.setAttribute("aria-label", `${name} erscheint beim Ereignis`);
      el(placeholder, "strong", name);
      el(placeholder, "span", "?", "office-event-figure-art");
    }
  }
  const pair = el(scene, "div", "", "office-fighters");
  const playerCard = fighter(pair, step.player);
  const enemyCard = fighter(pair, step.enemy);
  const eventFigure = scene.querySelector(".office-event-figure");
  if (eventFigure) {
    const stage = playerCard.querySelector(".office-fighter-stage");
    const alignEventFigure = () => {
      if (!scene.isConnected) { observer.disconnect(); return; }
      const sceneBottom = scene.getBoundingClientRect().bottom;
      const stageBottom = stage.getBoundingClientRect().bottom;
      const scale = stage.getBoundingClientRect().width / stage.offsetWidth;
      eventFigure.style.bottom = `${sceneBottom - stageBottom + .45 * 16 * scale}px`;
    };
    const observer = new ResizeObserver(alignEventFigure);
    observer.observe(scene);
    observer.observe(stage);
    alignEventFigure();
  }
  if (step.previous) {
    for (const [result, side, motion] of [[step.previous.dealt, "enemy", "player"], [step.previous.received, "player", "enemy"]]) {
      if (result.attackRoll === null) continue;
      pair.classList.add(`office-${motion}-strike`);
      if (result.guarded) pair.classList.add(`office-${side}-guard`);
      const fx = el(scene, "div", "", `office-hit-fx office-hit-${side} ${result.miss ? "is-miss" : result.critical ? "is-critical" : "is-hit"}`);
      el(fx, "strong", result.miss ? "MISS" : result.parried ? "PARADE" : result.guarded ? "ABWEHR" : result.critical ? "KRIT!" : "TREFFER");
      if (!result.miss) el(fx, "span", `−${result.damage} ARB`);
    }
  }
  const announced = step.intent.action.special?.name ?? labels[step.intent.action.type];
  const extra = step.intent.item ? `; ich nutze ${ITEMS[step.intent.item.id].name}` : "";
  if (!step.resolving) {
    const speech = el(scene, "div", `Ich w\u00e4hle ${announced}${extra}!`, "office-enemy-speech");
    speech.setAttribute("aria-label", `${FIGURES[step.enemy.id].name}: ${speech.textContent}`);
  }
  const narrative = step.resolving ? [] : step.notes.filter(note => note !== step.combatEvent);
  if (!step.previous && !step.resolving) {
    const enemy = FIGURES[step.enemy.id];
    const player = FIGURES[step.player.id];
    const entrances = {
      robin: "Robin tritt in den Weg und lockert schon mal die F\u00e4uste.",
      micha: "Micha erscheint. Hoffentlich hat er die Adminrechte nicht dabei.",
      hardwareFaul: "Faul taucht auf. Ein Testger\u00e4t blinkt verd\u00e4chtig.",
      finale: "Wagner erscheint. Das Thermostat steht auf Konfrontation.",
    };
    narrative.unshift(`${entrances[step.enemy.id] ?? `${enemy.name} erscheint und ist bereit f\u00fcr eine Runde B\u00fcrokr\u00e4fte-Messen.`} ${player.name} stellt sich dem Duell.`);
  }
  if (step.previous) {
    for (const [label, strike] of [["Dein Angriff", step.previous.dealt], ["Gegnerangriff", step.previous.received]]) {
      if (strike.miss) narrative.push(`${label}: <strong>MISS</strong>.`);
      else if (strike.attackRoll !== null) narrative.push(`${label}: ${strike.critical ? "<strong>Kritischer Treffer</strong>" : "Treffer"} · <strong>${strike.damage} Schaden</strong>${strike.guarded ? " · abgewehrt" : ""}.`);
    }
  }
  story(combatView, narrative.join(" "));
  if (step.resolving) return;
  const climate = ({ Kälte: "Kälte · +6 Prozentpunkte MISS auf beiden Seiten.", Hitze: "Hitze · −1 Abwehrstärke auf beiden Seiten." })[step.climate] ?? "Angenehme Raumtemperatur";
  for (const pending of step.player.pending) el(panel, "p", `Pausensnack wirkt in Runde ${pending.round}.`, "office-muted");
  if (step.error) el(panel, "p", step.error, "office-event");
  const inventory = el(panel, "section", "", "office-inventory-frame");
  inventory.setAttribute("aria-label", "Ausrüstung und Inventar");
  const consumables = el(inventory, "div", "", "office-choices office-inventory");
  const itemSummary = document.createElement("div");
  itemSummary.className = "office-combat-item-summary";
  const actions = el(panel, "div", "", "office-actions");
  panel.style.setProperty("--combat-top", `${Math.max(0, panel.getBoundingClientRect().top)}px`);
  let selectedItem;
  let boost = false;
  function draw() {
    consumables.textContent = "";
    itemSummary.textContent = "";
    actions.textContent = "";
    const addItem = (id, index, enabled, title) => {
      const card = button(consumables, title, () => { selectedItem = selectedItem === index ? undefined : index; draw(); },
        { pressed: selectedItem === index, disabled: !enabled });
      return card;
    };
    for (let index = 0; index < INVENTORY_SIZE; index++) {
      const id = step.player.inventory[index];
      const slot = addItem(id, index, step.options.some(option => option.index === index), "");
      slot.setAttribute("aria-label", id ? `Inventarplatz ${index + 1}: ${ITEMS[id].name}` : `Inventarplatz ${index + 1}: leer`);
      el(slot, "span", id ? ITEMS[id].name : "Leer", "office-slot-name");
    }
    const gear = step.player.gear;
    const gearEntry = ITEMS[gear];
    const gearName = gearEntry && (step.player.gearIsSubscription ? personalItemName(gearEntry) : gearEntry.name);
    const gearSlot = addItem(gear, "gear", step.options.some(option => option.index === "gear"), "");
    gearSlot.classList.add("office-personal-slot");
    gearSlot.setAttribute("aria-label", gear ? `Ausrüstung: ${gearName}` : "Keine Ausrüstung");
    el(gearSlot, "span", "AUSR.", "office-slot-badge");
    el(gearSlot, "span", gearName ?? "Leer", "office-slot-name");
    if (gearEntry) el(gearSlot, "span", gearEntry.passive ? "Permanent" : "1× pro Kampf", "office-slot-duration");
    if (gearEntry?.passive) gearSlot.classList.add("office-passive-slot");
    consumables.append(itemSummary);
    const selected = step.options.find(option => option.index === selectedItem);
    const shownItem = selected?.id;
    if (shownItem) {
      renderEffectSummary(itemSummary, itemEffectMarkers(ITEMS[shownItem]));
    }
    const preview = roundPreview(step, { item: selectedItem });
    const focusButton = button(actions, "FOKUS BOOST", () => { boost = !boost; draw(); },
      { pressed: boost && preview.player.focus > 0, disabled: preview.player.focus < 1 });
    focusButton.classList.add("office-focus-toggle");
    const boostTitle = el(focusButton, "span", "Fokus\nBoost", "office-action-title");
    focusButton.firstChild.remove();
    renderEffectSummary(focusButton, [
      { target: "self", stat: "attack", delta: 1 },
      { target: "self", stat: "guard", delta: 1 },
    ]);
    const boostPrice = el(focusButton, "span", "", "office-special-price");
    boostPrice.dataset.costTier = "low";
    el(boostPrice, "span", "Kostet");
    el(boostPrice, "strong", "1 Fokus");
    el(boostPrice, "span", "pro Benutzung", "office-special-price-unit");
    focusButton.setAttribute("aria-label", "Einen Fokus einsetzen: plus 1 Angriffsschaden oder Abwehrstärke, nicht für Spezialattacken");
    for (const type of ["attack", "guard", "special"]) {
      const action = { type, boost, item: selectedItem };
      const plan = roundPreview(step, action);
      const { outgoing, incoming } = plan;
      const special = plan.action.special;
      const card = button(actions, special ? special.name : labels[type],
        () => { cue(); advance(action); }, { primary: type === "attack", disabled: !plan.allowed });
      card.classList.add(`office-action-${type}`);
      if (type === "attack") actions.insertBefore(card, focusButton);
      if (special) {
        card.classList.add("office-combat-special");
        const title = el(card, "span", special.name, "office-action-title");
        card.firstChild.remove();
        const price = el(card, "span", "", "office-special-price");
        price.dataset.costTier = special.cost < 3 ? "low" : special.cost < 4 ? "medium" : "high";
        el(price, "span", "Kostet");
        el(price, "strong", `${special.cost} Fokus`);
        el(price, "span", "pro Benutzung", "office-special-price-unit");
        renderEffectSummary(card, [
          special.heal && { target: "self", stat: "hp", delta: special.heal },
          special.guard && { target: "self", label: "Schutz", delta: special.guard },
          special.recoil && { target: "self", stat: "hp", delta: -special.recoil },
          special.damage && { target: "opponent", stat: "hp", delta: -special.damage, hint: "Grundschaden vor Abwehr" },
          special.miss && { target: "opponent", stat: "accuracy", delta: -special.miss, unit: " %-Pkt." },
          special.critical && { target: "self", stat: "critical", delta: special.critical, unit: " %-Pkt." },
          special.lock && { target: "opponent", label: "Gegenstand", state: "gesperrt" },
        ].filter(Boolean));
      }
      if (type === "attack") {
        const protection = incoming.cartonProtection + (plan.other.guard ?? 0) + (plan.enemyAction.special?.guard ?? 0)
          + (plan.enemyAction.type === "guard" ? incoming.block : 0);
        renderEffectMarker(el(card, "span", "", "office-action-value"), { label: "Schaden", state: String(Math.max(0, outgoing.damage - protection)), hint: "Schaden bei einem normalen Treffer und erfolgreicher gegnerischer Abwehr, falls angek\u00fcndigt" });
      }
      if (type === "guard") {
        if (!incoming.damage) el(card, "small", "Gegner greift nicht an", "office-damage-secondary");
        else {
          const damage = Math.max(0, incoming.damage - outgoing.cartonProtection - (plan.own.guard ?? 0) - outgoing.block);
          renderEffectMarker(el(card, "span", "", "office-action-value"), { label: "Schaden", state: String(damage), hint: "Schaden bei einem normalen Treffer und erfolgreicher Abwehr" });
        }
      }
    }
  }
  const details = el(panel, "dialog", "", "office-dialog office-effects-dialog");
  el(details, "h3", "Aktive Effekte und Werte");
  el(details, "p", `ARB ${step.player.hp}/${step.player.maxHP} · Fokus ${step.player.focus}/${MAX_FOCUS} · Kartons ${step.player.cartons ?? 0}`);
  function showEffects(showPlayer) {
    details.replaceChildren();
    el(details, "h3", "Effektübersicht");
    const plan = roundPreview(step, { item: selectedItem, boost });
    el(details, "p", "Vorschau für den Standardangriff. Tippe auf einen Wert für seine Berechnung.", "office-muted");
    for (const [label, state, sheet, isPlayer] of [["Du", plan.player, plan.outgoing, true], ["Gegner", plan.enemy, plan.incoming, false]]) {
      if (isPlayer !== showPlayer) continue;
      const traits = FIGURES[state.id];
      el(details, "h4", `${label} · ${traits.name}`);
      const grid = el(details, "div", "", "office-breakdown-grid");
      statBreakdown(grid, "MISS", traits.miss, sheet.miss, sheet.influences.miss, true);
      statBreakdown(grid, "critical", traits.critical, sheet.critical, sheet.influences.critical, true);
      statBreakdown(grid, "parry", traits.parry, sheet.parry, sheet.influences.parry, true);
      statBreakdown(grid, "guard", traits.guard, sheet.block, sheet.influences.block);
      const standardAttack = Math.max(1, sheet.influences.attack.reduce((sum, [value]) => sum + (value || 0), 0));
      statBreakdown(grid, "attack", traits.attack, standardAttack, sheet.influences.attack);
      statBreakdown(grid, "reliability", 100 - traits.fail, 100 - sheet.fail, [[100 - traits.fail, "Grundwert"]], true);
      if (state.gear) el(details, "p", `Ausr\u00fcstung: ${ITEMS[state.gear]?.name ?? state.gear}`, "office-muted");
      el(details, "p", `ARB ${state.hp}/${state.maxHP} · Fokus ${state.focus}/${MAX_FOCUS} · SCHUTZ ${sheet.cartonProtection}`, "office-muted");
      const selection = isPlayer ? plan.selection : step.intent.item;
      const effect = ITEMS[selection?.id]?.effect;
      if (effect) {
        const group = el(details, "div", "", "office-effect-details");
        el(group, "strong", `${ITEMS[selection.id].name} · bei Einsatz`);
        renderEffectSummary(group, itemEffectMarkers(ITEMS[selection.id]));
      }
      if (state.active?.guard || state.active?.noGuardFocus) el(details, "p", `Aktiver Schutz: ${state.active.guard ?? 0}${state.active.noGuardFocus ? " · kein Abwehrfokus" : ""}`);
      for (const pending of state.pending ?? []) el(details, "p", `Runde ${pending.round}: ARB +${pending.heal}`);
      if (Object.keys(state.next ?? {}).length) {
        const laterEffects = itemModifierMarkers(state.next, "Nächste Runde");
        renderEffectSummary(details, laterEffects);
      }
    }
    button(details, "Schließen", () => details.close());
    details.showModal();
  }
  for (const [card, isPlayer] of [[playerCard, true], [enemyCard, false]]) {
    const open = () => showEffects(isPlayer);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Stats von ${FIGURES[(isPlayer ? step.player : step.enemy).id].name} anzeigen`);
    card.addEventListener("click", open);
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });
    el(card, "span", "Stats", "office-fighter-info").setAttribute("aria-hidden", "true");
  }
  const strengthRows = [playerCard, enemyCard].map(card => {
    const row = document.createElement("div");
    row.className = "office-fighter-stats office-enemy-strengths";
    card.querySelector(".office-will-bar").after(row);
    return row;
  });
  function updateEnemyStats() {
    const plan = roundPreview(step, { item: selectedItem, boost });
    for (const [row, sheet] of [[strengthRows[0], plan.outgoing], [strengthRows[1], plan.incoming]]) {
      row.replaceChildren();
      const attack = Math.max(1, sheet.influences.attack.reduce((sum, [value]) => sum + (value || 0), 0));
      for (const [stat, value] of [["attack", attack], ["guard", sheet.block]]) {
        const tag = el(row, "span", "", "office-special-stat-marker");
        specialStatBadge(tag, STAT_BADGES[stat]);
        el(tag, "strong", String(value), "office-special-marker-value");
      }
    }
  }
  const oldDraw = draw;
  draw = () => { oldDraw(); updateEnemyStats(); };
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
  el(panel, "p", step.result.won ? `${FIGURES[step.result.id].name} ist besiegt${step.finished ? " ? Feierabend!" : "."}` : "Der Kampf ist verloren. Dein Durchlauf endet hier.", "office-event");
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
      const currentGear = ITEMS[step.player.gear];
      const replacement = item.kind && currentGear ? `Ersetzt ${step.player.gearIsSubscription ? personalItemName(currentGear) : currentGear.name}. ` : "";
      offerCard(choices, item.name + suffix, replacement + item.description, () =>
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
          if (influences.length) el(detail, "p", `${{ miss: "MISS", critical: "CRITICAL", parry: "Parade", attack: "Angriff", block: "Abwehrstärke" }[kind]} · ${influences.map(([value, name]) => `${name} ${value > 0 ? "+" : ""}${value}`).join(", ")}`);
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
  el(panel, "p", run.summary.won ? "Geschafft ? der Arbeitstag ist vorbei!" : "Dein Durchlauf ist zu Ende. Du kannst es erneut versuchen.", "office-event");
  el(panel, "p", `${FIGURES[run.start.character].name} · ${run.fights.filter(entry => entry.won).length}/7 Siege`);
  el(panel, "p", `${run.summary.remainingHP} LP · ${hours(run.summary.hours)} Überstunden · Seed ${run.seed}`);
  button(panel, "Neuer Zufallsdurchlauf", () => start(randomSeed()), { primary: true });
  button(panel, "Gleichen Seed wiederholen", () => start(run.seed));
}

const screens = { setup, round: roundScreen, route: routeScreen, pause: pauseScreen, result: resultScreen };

function advance(action) {
  clearTimers();
  leaveSetup?.();
  leaveSetup = undefined;
  stopPreviewVoice();
  const previousScreen = screen;
  screen = game.next(action);
  if (previousScreen?.value?.type === "round" && screen.value?.type === "result") {
    const resultScreenState = screen;
    const last = screen.value.result.rounds.at(-1);
    const prior = previousScreen.value;
    const resolution = { ...prior, resolving: true, previous: last,
      player: { ...prior.player, hp: last.playerHP, focus: last.focus },
      enemy: { ...prior.enemy, hp: last.enemyHP } };
    screen = { done: false, value: resolution };
    panel.textContent = "";
    roundScreen(resolution);
    const continueToResult = () => {
      clearTimers();
      screen = resultScreenState;
      panel.textContent = "";
      resultScreen(screen.value);
    };
    button(panel, "Weiter zum Ergebnis", continueToResult);
    later(6000, continueToResult);
    return;
  }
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
});
panel.classList.add("office");
const seed = new URLSearchParams(location.search).get("seed");
start(seed && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? Number(seed) : randomSeed());
