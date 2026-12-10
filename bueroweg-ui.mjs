import { CRITICAL_DAMAGE_BONUS, INVENTORY_SIZE, MAX_FOCUS, playOffice, roundPreview } from "./bueroweg.mjs?v=3";
import { BOSSES, FIGURES, GROUPS, ITEMS, STAT_BADGES } from "./spielwerte.mjs";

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
    ["hp", "Arbeitswille", figure.hp, 100, "Maximale Lebenspunkte"],
    ["attack", "Durchsetzungsfähigkeit", figure.attack, 10, "Schaden beim Standardangriff"],
    ["guard", "Nervenkostüm", figure.guard, 10, "Abgefangener Schaden beim Abwehren"],
    ["reliability", "Zuverlässigkeit", 100 - figure.fail, 100, "Chance auf gelungene Abwehr"],
    ["parry", "Aufmerksamkeit", figure.parry, 45, "Paradechance für extra Schutz und Fokus"],
    ["accuracy", "Perfektionismus", 100 - figure.miss, 100, "Trefferchance"],
    ["critical", "Volltreffer", figure.critical, 25, `Krit-Chance · +${CRITICAL_DAMAGE_BONUS} % Schaden`],
  ].map(([id, label, value, max, description], index) => ({
    label, value, max, description, scale: index < 3 ? max : null, ...STAT_BADGES[id],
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

function specialChoices(parent, figure, value, onSelect) {
  const row = el(parent, "div", "", "office-choices");
  for (const [index, special] of figure.specials.entries()) {
    const card = button(row, `${special.name} · ${special.cost} Fokus`, () => onSelect(index), { pressed: value === index });
    el(card, "small", special.description);
  }
}

function setup(step) {
  let position = 0;
  let swipe;
  let dragged = false;
  let moving = false;
  let cards;
  let sprite;
  let voiceId;
  let item = step.items[0];
  let special = 0;
  let radarInFront = false;
  let notePopup;
  let noteTrigger;
  let noteMotion;
  let noteClosing = false;
  let activeCard = 0;
  let cardOffsets = [0, 0, 0];
  const deck = el(panel, "div", "", "office-deck");
  const track = el(deck, "div", "", "office-deck-track");
  const picker = el(track, "section", "", "office-picker office-deck-card");
  const profile = el(picker, "section", "", "office-profile");
  profile.setAttribute("aria-label", "Spielfigur wählen");
  const identity = el(profile, "div", "", "office-figure-header");
  const name = el(identity, "h3", "", "office-figure-name");
  name.setAttribute("aria-live", "polite");
  const group = el(identity, "p", "", "office-figure-group office-group-label");
  const preview = el(profile, "div", "", "office-preview-frame");
  preview.setAttribute("role", "group");
  preview.setAttribute("aria-label", `Figurenvorschau · ${step.season}`);
  const winter = step.season === "Winter";
  const stage = el(preview, "div", "", `character-preview office-stage ${winter ? "office-preview-snow" : "office-preview-sun"}`);
  const weatherMark = el(stage, "span", winter ? "❄︎" : "", "office-weather-mark");
  if (!winter) weatherMark.classList.add("office-weather-temperature");
  weatherMark.setAttribute("aria-hidden", "true");
  const navigation = el(stage, "div", "", "office-figure-navigation");
  const previous = button(navigation, "‹", () => change(-1), { disabled: step.figures.length < 2 });
  previous.setAttribute("aria-label", "Vorherige Spielfigur");
  const next = button(navigation, "›", () => change(1), { disabled: step.figures.length < 2 });
  next.setAttribute("aria-label", "Nächste Spielfigur");
  const quote = el(preview, "p", "", "speech-bubble");
  const noteBox = el(profile, "div", "", "office-note-box");
  const noteToggle = button(noteBox, "", openNote);
  noteToggle.className = "office-note-toggle";
  noteToggle.setAttribute("aria-haspopup", "dialog");
  noteToggle.setAttribute("aria-expanded", "false");
  const noteWindow = el(noteToggle, "span", "", "office-note-window");
  const note = el(noteWindow, "span", "", "office-note-text");
  const noteArrow = el(noteToggle, "span", "⌄", "office-note-arrow");
  noteArrow.setAttribute("aria-hidden", "true");
  const values = button(profile, "", swapStatLayers);
  values.className = "office-values";
  values.setAttribute("aria-label", "Figurenwerte: Radar anzeigen");
  const summary = el(profile, "span");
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
  const back = button(picker, "↓ Zurück zur Figur", () => snapDeck(0));
  back.className = "office-deck-back";
  const loadout = el(track, "section", "", "office-specials-page office-deck-card");
  const forward = button(loadout, "", () => snapDeck(1));
  forward.className = "office-specials-teaser";
  el(forward, "span", "Spezialattacken", "office-specials-teaser-title");
  el(forward, "span", "↑", "office-specials-teaser-arrow").setAttribute("aria-hidden", "true");
  const specialsHeading = el(loadout, "h2", "Spezialattacken", "office-heading");
  specialsHeading.tabIndex = -1;
  const loadoutContent = el(loadout, "div", "", "office-loadout");
  const choices = el(loadoutContent, "div");
  const loadoutFooter = el(loadout, "div", "", "office-loadout-footer");
  const directoryBack = button(loadout, "↓ Zurück zu Spezialattacken", () => snapDeck(1));
  directoryBack.className = "office-deck-back";
  const directory = el(track, "section", "", "office-directory-page office-deck-card");
  const directoryForward = button(directory, "↑ Bürokartei", () => snapDeck(2));
  directoryForward.className = "office-directory-teaser";
  const directoryHeading = el(directory, "h2", "Bürokartei", "office-heading");
  directoryHeading.tabIndex = -1;
  const directoryContent = el(directory, "div", "", "office-directory-content");
  const directoryTabs = el(directoryContent, "div", "", "office-directory-tabs");
  const npcTab = button(directoryTabs, "NPCs", () => showDirectory(false), { pressed: true });
  const bossTab = button(directoryTabs, "Bossgegner", () => showDirectory(true), { pressed: false });
  const directoryEntries = el(directoryContent, "div", "", "office-directory-entries");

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
    const target = -cardOffsets[index];
    const distance = Math.abs(target - deckPosition());
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0 : Math.min(480, Math.max(230, distance / Math.max(0.85, Math.abs(velocity))));
    positionDeck(target, duration);
    if (activeCard === index) return;
    activeCard = index;
    if (index) stopPreviewVoice();
    updateDeckAccess();
    [forward, specialsHeading, directoryHeading][index].focus({ preventScroll: true });
  }

  function updateDeckAccess() {
    deck.classList.toggle("office-deck-specials", activeCard === 1);
    deck.classList.toggle("office-deck-directory", activeCard === 2);
    profile.inert = activeCard !== 0;
    loadoutContent.inert = loadoutFooter.inert = activeCard !== 1;
    directoryContent.inert = activeCard !== 2;
    back.hidden = activeCard !== 1;
    directoryBack.hidden = activeCard !== 2;
    forward.tabIndex = activeCard === 0 ? 0 : -1;
    forward.setAttribute("aria-expanded", activeCard === 1);
    directoryForward.tabIndex = activeCard === 1 ? 0 : -1;
    directoryForward.setAttribute("aria-expanded", activeCard === 2);
  }

  function openNote() {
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
    const details = el(card, "span", text, "office-note-popup-text");
    if (trigger === noteToggle) details.classList.add("office-note-text");
    details.id = "office-note-description";
    card.setAttribute("aria-describedby", details.id);
    const title = el(card, "strong", name, "office-note-popup-name");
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
      special = index;
      Array.from(choices.querySelectorAll("button")).forEach((card, i) => card.setAttribute("aria-pressed", i === index));
    });
    updateDeckOverflow();
    speak();
  }

  function figureAt(offset) {
    return step.figures[(position + offset + step.figures.length) % step.figures.length];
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
    if (step.figures.length < 2 || moving) return;
    function finish() {
      position = (position + direction + step.figures.length) % step.figures.length;
      special = 0;
      moving = false;
      stage.classList.remove("office-sliding");
      showFigure();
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
    dragged = false;
    if (!event.isPrimary || event.pointerType !== "touch") return;
    if (notePopup || moving || event.target.closest("input, select, textarea")) return;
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
      const bounded = Math.max(-cardOffsets[2], Math.min(0, offset));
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
    const height = window.visualViewport?.height ?? window.innerHeight;
    deck.style.height = `${Math.max(300, Math.floor(height - deck.getBoundingClientRect().top - 12))}px`;
    const heightAvailable = deck.clientHeight;
    const peek = heightAvailable - picker.offsetHeight;
    const gap = loadout.offsetTop - picker.offsetHeight;
    cardOffsets = [
      0,
      loadout.offsetTop - peek + gap,
      directory.offsetTop + directory.offsetHeight - heightAvailable,
    ];
    positionDeck(-cardOffsets[activeCard]);
    updateDeckOverflow();
    if (!moving) placeCards(0);
  }
  function updateDeckOverflow() {
    for (const card of [profile, loadoutContent, directoryContent]) {
      card.classList.toggle("office-deck-overflow", card.scrollHeight > card.clientHeight + 1);
    }
  }
  const gestures = { keydown, pointerdown, pointermove, pointerup, pointercancel: resetCards, click: suppressSwipeClick };
  document.body.classList.add("office-choosing");
  for (const [type, handler] of Object.entries(gestures)) document.addEventListener(type, handler, true);
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  leaveSetup = () => {
    removeNote();
    document.body.classList.remove("office-choosing");
    for (const [type, handler] of Object.entries(gestures)) document.removeEventListener(type, handler, true);
    window.removeEventListener("resize", resize);
    window.visualViewport?.removeEventListener("resize", resize);
  };
  const itemLabel = el(loadoutContent, "label", "Startgegenstand ", "office-select");
  const itemSelect = el(itemLabel, "select");
  for (const id of step.items) el(itemSelect, "option", ITEMS[id].name).value = id;
  itemSelect.value = item;
  itemSelect.addEventListener("change", () => { item = itemSelect.value; description.textContent = ITEMS[item].description; });
  const description = el(loadoutContent, "p", ITEMS[item].description, "office-muted");
  button(loadoutFooter, "Durchlauf starten", () => { cue(); advance({ character: step.figures[position], item, special }); }, { primary: true });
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
  portrait(card, figure);
  el(card, "strong", figure.name);
  showGroup(card, el(card, "span", "", "office-group-label"), figure);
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
  leaveSetup?.();
  leaveSetup = undefined;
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
});
panel.classList.add("office");
const seed = new URLSearchParams(location.search).get("seed");
start(seed && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? Number(seed) : randomSeed());
