import { officeCardPreview, playOffice } from "./bueroweg.mjs?v=46";
import { button, el } from "./bueroweg-dom.mjs";
import { createOfficeHelp } from "./bueroweg-hilfe.mjs?v=2";
import { showSkilltree, talentEditor } from "./bueroweg-skilltree.mjs?v=9";
import { statChange, statTag } from "./bueroweg-stat-tags.mjs?v=2";
import { officeRoomName, randomSource } from "./kampf.mjs";
import { aboCardFor, BOSSES, FIGURES, GROUPS, START_CARDS, STAT_BADGES } from "./spielwerte.mjs?v=24";

const panel = document.querySelector("#game");
const help = createOfficeHelp(panel);
const seedInput = document.querySelector("#seed");
const sound = document.querySelector("#speech-sound");
const paths = {
  "Raum 1": "raum-1", "Raum 2": "raum-2", "Raum 3": "raum-3", "Raum 4": "raum-4", "Raum 5": "raum-5",
  "Raum 6": "raum-6", "Raum 7": "raum-7", "Raum 9 · IT": "raum-9", "Lager und Versand": "lager",
  Hardware: "hardware", Küche: "kueche",
};
const labels = { attack: "Angriff", guard: "Abwehr", special: "Spezialattacke" };
const siggi = { name: "Siggi" };
const directoryNotes = {
  siggi: "Würgers Hund trottet herein und schnuppert unterm Schreibtisch. Wen er ablenkt, trifft für die Dauer des Besuchs seltener. David, Stephie, ViktoriB und Würger lassen sich besonders leicht ablenken. Philip und VictoriA arbeiten einfach weiter, und bei Gabriel hält Luke Siggi auf Abstand. Im Hardware-Raum bleibt Siggi draußen.",
  elke: "Wenn Elke mit dem Staubsauger ins Büro kommt, fliegen selbst unter dem Schreibtisch noch Krümel hervor. Je nachdem, wo sie gerade saugt, verteidigen sich eine Figur oder beide schlechter. Manchmal kommt Elke an beiden vorbei. Nach ein bis drei Runden rollt sie das Kabel ein und zieht weiter.",
  michaelM: "Michael Mack schaut zwischen zwei Terminen herein. Wer von ihm grünes Licht bekommt, geht für die Dauer des Besuchs mit etwas mehr Angriff und Abwehr in die Züge. Er kann einer Figur oder beiden die Freigabe geben. Manchmal bleibt es bei einem kurzen Besuch.",
  dennisG: "Achterbahningenieur Dennis Gordt ließ für die frühen VR-Testfahrten Laptop-Halterungen für die Achterbahnsitze anfertigen. Seine Stimme hat eine so witzige Betonung, dass schon „Nur ein kurzer Testlauf“ wie eine Pointe klingt. Heute klappt er seinen Testlaptop mitten im Kartenkampf auf. Wer seine Messdaten zu sehen bekommt, trifft für ein bis drei Runden zuverlässiger.",
  christian: "Christian war ein außergewöhnlich schneller und kreativer 3D-Modeller und ist für Hermann bis heute ein Vorbild. Sein Besuch ist ein ruhiger Moment mitten im Kartenkampf. Christian setzt sich zu dir und formt vor deinen Augen ein kleines Low-Poly-Modell. Das Andenken gibt deiner Spielfigur bei seiner Ankunft einmalig verlorene LP bis zum Maximum zurück.",
  robin: "Um 12:51 Uhr wartet nach den ersten drei Kämpfen Robin in seinem Büro. Seine Kampfsporterfahrung bringt er auch an den Schreibtisch mit. Hier ist die Arena offen, die Kartons aus den ersten Büros bleiben zurück. Nach dem Sieg führt dich der Büroweg je nach Durchlauf in die IT oder ins Lager.",
  micha: "Auf der IT-Route wartet Micha Heyse um 15:26 Uhr im Hardware-Raum. Du triffst ihn direkt nach dem Kampf im IT-Büro. Micha kennt die Technik bis ins Detail und findet selbst beim Burger-Donnerstag meistens noch etwas zu beanstanden. Nach dem Sieg geht es weiter zu Sabrinas Büro.",
  hardwareFaul: "Wenn der Büroweg über das Lager führt, wartet um 15:26 Uhr Thomas Faul im Hardware-Raum. Er trägt die Verantwortung für die Geräte und schaut lieber zweimal hin, bevor er etwas freigibt. Zwischendurch verteilt er WÜRTH-Gummibärchen. Wer an ihm vorbeikommt, steht als Nächstes in Sabrinas Büro.",
  finale: "Um 17:21 Uhr wartet Thomas Wagner im BOSS Büro auf dich. Im Winter läuft bei ihm fast immer ein Heizlüfter. Du erreichst ihn nach dem Kampf gegen Sabrina oder VictoriA. Als Geschäftsführung erhöht er die Fehlschlagchance jeder anderen Gruppe. Mit dem Sieg über Thomas ist um 18:00 Uhr Feierabend.",
};
const directoryEffects = {
  siggi: [{ stat: "miss", delta: 12, unit: " PP", hint: "Prozentpunkte" }],
  elke: [{ stat: "guard", delta: -2 }],
  michaelM: [{ stat: "attack", delta: 1 }, { stat: "guard", delta: 1 }],
  dennisG: [{ stat: "miss", delta: -8, unit: " PP", hint: "Prozentpunkte" }],
  christian: [{ stat: "hp", delta: 4, hint: "Einmalig bis zu 4 LP für deine Spielfigur" }],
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

function clearTimers() {
  for (const id of currentTimers) clearTimeout(id);
  currentTimers = [];
}

function later(time, work) {
  currentTimers.push(setTimeout(work, time));
}

function enableAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!sound.checked || !Context) return;
  try {
    audio ??= new Context();
    void audio.resume().catch(() => {});
    return audio;
  } catch {
    // The game can continue without sound.
  }
}

function cue(reward = false) {
  if (!enableAudio()) return;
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

function status(time, room, phase, guideContext) {
  const row = el(panel, "div", "", "office-result-status");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Spielstatus");
  el(row, "time", time).dateTime = time;
  el(row, "span", officeRoomName(room));
  el(row, "span", phase);
  help.addGuide(row, guideContext);
}

function deckLink(parent, title, action, isBack = false) {
  const link = button(parent, "", action);
  link.className = isBack ? "office-deck-back office-arrow-back" : "office-deck-teaser";
  el(link, "span", "‹", "office-deck-arrow").setAttribute("aria-hidden", "true");
  el(link, "span", title, isBack ? "" : "office-loadout-title");
  el(link, "span", "›", "office-deck-arrow").setAttribute("aria-hidden", "true");
  return link;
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
    ["attack", figure.attack, 10, "Grundwert vor Angriffskarten"],
    ["guard", figure.guard, 10, "Grundwert vor Abwehrkarten"],
    ["miss", figure.miss, 25, "Chance, dass eine Angriffskarte verfehlt"],
    ["critical", figure.critical, 25, "Chance auf den doppelten Beitrag einer Angriffskarte"],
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
  const outerWidth = 96;
  const leftEdge = 6;
  const rightEdge = 2 * cx - leftEdge;
  const top = cy - radius - outerGap - outerHeight;
  const middle = cy - middleHeight - 4;
  const bottom = cy + radius + outerGap;
  const bottomInset = 18;
  const calloutBoxes = [
    { x: 110, y: top, w: 100, h: outerHeight, edge: "bottom" },
    { x: rightEdge - 94, y: middle, w: 94, h: middleHeight, edge: "left" },
    { x: rightEdge - outerWidth - bottomInset, y: bottom, w: outerWidth, h: outerHeight, edge: "top" },
    { x: leftEdge + bottomInset, y: bottom, w: outerWidth, h: outerHeight, edge: "top" },
    { x: leftEdge, y: middle, w: 94, h: middleHeight, edge: "right" },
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
  for (const [index, { label, value, scale, color }] of axes.entries()) {
    const [axisX, axisY] = point(index, radius);
    const { x, y, w, h, edge } = calloutBoxes[index];
    const textX = x + w / 2;
    const edgeX = edge === "left" ? x : edge === "right" ? x + w : textX;
    const edgeY = edge === "top" ? y : edge === "bottom" ? y + h : y + h / 2;
    const callout = shape(labels, "g", { class: "radar-callout", style: `--radar-color:${color}` });
    shape(callout, "line", { x1: axisX, y1: axisY, x2: edgeX, y2: edgeY });
    shape(callout, "circle", { cx: axisX, cy: axisY, r: 2 });
    shape(callout, "rect", { x, y, width: w, height: h, rx: 5, class: "radar-card" });
    const reading = shape(callout, "text", { x: textX, y: y + 17, "text-anchor": "middle", class: "radar-value" });
    readouts.push(shape(reading, "tspan", {}, statValue(value, index)));
    if (scale) shape(reading, "tspan", { class: "office-stat-scale" }, ` / ${scale}`);
    const labelY = y + (h === middleHeight ? 39 : 44);
    shape(callout, "rect", { x: x + 5, y: labelY - 13, width: w - 10, height: 19, rx: 4, class: "radar-label-tag" });
    shape(callout, "text", { x: textX, y: labelY,
      "text-anchor": "middle", class: "radar-label" }, label);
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
      for (const effect of rowEffects) statChange(markers, effect);
      if (condition) el(markers, "span", condition, "office-special-marker-condition");
    }
  }
  return groups;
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
  const stats = initialAxes.map(({ label, description, color }) => {
    const row = el(list, "span", "", "office-stat-row");
    row.style.setProperty("--stat-bar", color);
    const caption = el(row, "span", "", "office-stat-label");
    const title = el(caption, "span", "", "office-stat-title");
    statTag(title, { label, color });
    el(caption, "span", description, "office-stat-description");
    const rail = el(row, "span", "", "office-stat-rail");
    const track = el(rail, "span", "", "office-stat-track");
    const reading = el(rail, "span", "", "office-stat-value");
    const number = el(reading, "strong");
    const denominator = el(reading, "span", "", "office-stat-scale");
    return { number, denominator, fill: el(track, "span") };
  });
  const updateRadar = radar(el(plot, "span", "", "office-radar-layer"), initialAxes);
  const back = selectionDeckLink(picker, "Zurück", 0, true);
  const loadout = el(track, "section", "", "office-specials-page office-deck-card");
  const forward = selectionDeckLink(loadout, "Skilltree", 1);
  const skilltreeHeading = el(loadout, "h2", "Skilltree", "office-heading office-loadout-title");
  skilltreeHeading.tabIndex = -1;
  const loadoutContent = el(loadout, "div", "", "office-loadout office-skilltree-scroll");
  const skilltree = el(loadoutContent, "section", "", "office-skilltree");
  const equipmentBack = selectionDeckLink(loadout, "Zurück", 1, true);
  const equipment = el(track, "section", "", "office-equipment-page office-deck-card");
  const equipmentForward = selectionDeckLink(equipment, "Abo-Karte", 2);
  const skilltreeAtEnd = () => loadoutContent.scrollHeight - loadoutContent.clientHeight - loadoutContent.scrollTop <= 2;
  let endSwipe;
  loadoutContent.addEventListener("wheel", event => {
    if (activeCard !== 1 || !skilltreeAtEnd() || event.deltaY <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    snapDeck(2);
  }, { passive: false });
  loadoutContent.addEventListener("touchstart", event => {
    endSwipe = undefined;
    if (activeCard !== 1 || event.touches.length !== 1 || event.target.closest(".office-skilltree-levels") ||
        loadoutContent.scrollHeight <= loadoutContent.clientHeight || !skilltreeAtEnd()) return;
    endSwipe = event.touches[0];
  }, { passive: true });
  loadoutContent.addEventListener("touchend", event => {
    const start = endSwipe;
    endSwipe = undefined;
    if (activeCard !== 1 || !start) return;
    const touch = Array.from(event.changedTouches).find(point => point.identifier === start.identifier);
    if (!touch) return;
    const up = start.clientY - touch.clientY;
    if (up > 32 && up > Math.abs(touch.clientX - start.clientX)) snapDeck(2);
  }, { passive: true });
  loadoutContent.addEventListener("touchcancel", () => { endSwipe = undefined; });
  const equipmentHeading = el(equipment, "h2", "Abo-Karte", "office-heading office-loadout-title");
  equipmentHeading.tabIndex = -1;
  const equipmentContent = el(equipment, "div", "", "office-loadout");
  el(equipmentContent, "p", "Deine Abo-Karte ist in jedem Kampf verfügbar. Du kannst sie pro Kampf einmal ausspielen und beim Zugwechsel mitnehmen.", "office-abo-rule office-muted");
  const equipmentLayout = el(equipmentContent, "div", "", "office-equipment-layout");
  const itemGallery = el(equipmentLayout, "div", "", "office-item-gallery");
  itemGallery.setAttribute("role", "region");
  itemGallery.setAttribute("aria-label", "Abo-Karte wählen");
  itemGallery.tabIndex = 0;
  const equipmentFooter = el(equipment, "div", "", "office-loadout-footer");
  let startingBranch;
  const start = button(equipmentFooter, "Durchlauf starten", () => {
    help.hide();
    cue();
    advance({ character: figureAt(0), item, talentBranch: startingBranch });
  }, { primary: true, disabled: true });
  const directoryBack = selectionDeckLink(equipment, "Zurück zur Abo-Karte", 2, true);
  const directory = el(track, "section", "", "office-directory-page office-deck-card");
  const directoryTitle = "Begegnungen";
  const directoryForward = selectionDeckLink(directory, directoryTitle, 3);
  const directoryHeading = el(directory, "h2", directoryTitle, "office-heading office-loadout-title");
  directoryHeading.tabIndex = -1;
  const directoryContent = el(directory, "div", "", "office-directory-content");
  const directoryLayout = el(directoryContent, "div");
  const directoryTabs = el(directoryLayout, "div", "", "office-directory-tabs");
  const npcTab = button(directoryTabs, "NPCs", () => showDirectory(false), { pressed: true });
  const bossTab = button(directoryTabs, "Bossgegner", () => showDirectory(true), { pressed: false });
  const directoryEntries = el(directoryLayout, "div", "", "office-directory-entries");
  const deckCards = [picker, loadout, equipment, directory];

  function selectionDeckLink(parent, title, index, isBack = false) {
    return deckLink(parent, title, () => {
      if (activeCard !== index) snapDeck(index);
    }, isBack);
  }

  function showDirectory(bosses) {
    npcTab.setAttribute("aria-pressed", !bosses);
    bossTab.setAttribute("aria-pressed", bosses);
    directoryEntries.textContent = "";
    const ids = bosses ? Object.keys(BOSSES) : Object.keys(directoryNotes).filter(id => !BOSSES[id]);
    for (const id of ids) {
      const figure = id === "siggi" ? siggi : FIGURES[id];
      const entry = button(directoryEntries, "", () => showNote(entry, figure.name, directoryNotes[id], directoryEffects[id]));
      entry.className = "office-directory-entry";
      entry.setAttribute("aria-haspopup", "dialog");
      portrait(entry, figure);
      el(entry, "strong", figure.name);
      if (bosses) showGroup(entry, el(entry, "span", "", "office-group-label"), figure);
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
    if (help.step && index !== activeCard &&
        !(help.step === "treeLink" && index === 1) &&
        !(help.step === "aboLink" && index === 2)) return;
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
    [forward, skilltreeHeading, equipmentHeading, directoryHeading][index].focus({ preventScroll: true });
    if (help.step === "treeLink" && index === 1) help.show("branch", loadoutContent, {
      label: "Ast übernehmen",
      proceed: () => help.show("aboLink", equipmentForward),
    });
    if (help.step === "aboLink" && index === 2) help.show("abo", equipmentContent);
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

  function showNote(trigger, name, text, effects) {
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
    if (effects) {
      const markers = el(details, "span", "", "office-special-summary-markers office-note-effects");
      for (const effect of effects) statChange(markers, effect);
    }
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
    skilltreeHeading.setAttribute("aria-label", "Skilltree von " + figure.name);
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
    skilltree.replaceChildren();
    showSkilltree(skilltree, character, startingBranch, branch => {
      startingBranch = branch;
      if (help.step === "branch") help.show("aboLink", equipmentForward);
    });
    loadoutContent.scrollTop = 0;
    if (item !== undefined) showItemDescription(item);
    updateLoadoutSelection();
    fitProfile();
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
    if (help.active) return;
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
    if (!help.allows(event.target) || event.target.closest("dialog")) return;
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
    if (!event.isPrimary || event.pointerType !== "touch" || !deck.contains(event.target) || !help.allows(event.target)) return;
    if (notePopup || moving || event.target.closest("input, select, textarea")) return;
    if (event.target.closest(".office-skilltree-levels")) return;
    if (loadoutContent.contains(event.target) && loadoutContent.scrollHeight > loadoutContent.clientHeight) return;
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
  function fitProfile() {
    const style = getComputedStyle(noteWindow);
    const lineHeight = parseFloat(style.lineHeight);
    const availableLines = parseFloat(style.getPropertyValue("--note-lines"));
    const textLines = Math.round(note.offsetHeight / lineHeight);
    const previewLines = Math.min(availableLines, Math.max(.5, textLines - .5));
    noteWindow.style.setProperty("--note-preview", `${previewLines * lineHeight}px`);
    fitSelectionContent(profile, profileContent);
  }
  function fitSelection() {
    fitProfile();
    fitSelectionContent(directoryContent, directoryLayout);
  }
  function updateLoadoutSelection() {
    itemChoices.classList.toggle("office-item-pending", item === undefined);
    itemChoices.classList.toggle("office-item-selected", item !== undefined);
    start.disabled = item === undefined;
  }
  const gestures = { keydown, pointerdown, pointermove, pointerup, pointercancel: resetCards, click: suppressSwipeClick };
  document.body.classList.add("office-choosing");
  const helpSize = new ResizeObserver(resize);
  helpSize.observe(panel.previousElementSibling);
  for (const [type, handler] of Object.entries(gestures)) document.addEventListener(type, handler, true);
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  leaveSetup = () => {
    window.clearTimeout(deckHintTimer);
    window.clearTimeout(startHintTimer);
    deckHint?.cancel();
    removeNote();
    helpSize.disconnect();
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
      if (help.step === "abo") help.show("start", equipmentFooter);
    }, { pressed: false });
    const previewSlot = el(card, "span", "", "office-item-preview");
    previewSlot.setAttribute("aria-hidden", "true");
    el(card, "span", START_CARDS[id].name);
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
  const description = el(itemDetail, "p", "Tippe eine Karte an, um ihre Wirkung für deine Figur zu sehen.", "office-muted");
  function showItemDescription(id) {
    const card = aboCardFor(START_CARDS[id], figureAt(0));
    description.textContent = card.description + (card.aboHeal ? " Einmal pro Kampf, sobald LP fehlen." : "");
    itemSummary.replaceChildren();
    renderEffectSummary(itemSummary, [
      { target: "self", stat: "attack", delta: card.attack },
      { target: "self", stat: "guard", delta: card.defense },
    ]);
    itemSummary.hidden = false;
  }
  showDirectory(false);
  showFigure();
  updateDeckAccess();
  resize();
  help.show("figure", preview, {
    label: "Figur wählen",
    proceed: () => help.show("treeLink", forward),
  });
}

function arena(parent, step, room) {
  const scene = el(parent, "div", "", `office-arena ${step.season === "Winter" ? "office-winter" : "office-summer"}`);
  const path = paths[room];
  if (path) scene.style.setProperty("--room", `url("./grafik/raeume/${path}.jpg")`);
  return scene;
}

function showGroup(card, label, figure) {
  card.dataset.group = figure.group;
  const { name: groupName, code } = GROUPS[figure.group];
  label.title = groupName;
  label.textContent = "";
  el(label, "span", groupName, "office-group-name");
  el(label, "span", code, "office-group-code").setAttribute("aria-hidden", "true");
}

function outcome(strike) {
  if (strike.attackRoll === null && !strike.damage && !strike.recoil && !strike.miss && !strike.critical) return "";
  if (strike.miss) return "MISS";
  const tokens = [strike.critical && "CRITICAL", `${strike.damage} Schaden`,
    strike.recoil && `${strike.recoil} LP Rückstoß`];
  return tokens.filter(Boolean).join(" · ");
}

function roundReport(parent, step) {
  for (const note of step.notes) el(parent, "p", note);
  for (const [name, strike] of [["Ausgeteilt", step.dealt], ["Eingesteckt", step.received]]) {
    const text = outcome(strike);
    if (text) el(parent, "p", `${name} · ${text}`);
  }
}

function resultScreen(step) {
  const { result, player } = step;
  log.push(result);
  const turns = result.rounds.length;
  let guideContext = "result";
  status(step.time, result.room, `Runde ${Math.ceil(turns / 2)} · Zug ${(turns - 1) % 2 + 1}/2`, () => guideContext);

  const deck = el(panel, "div", "", "office-result-deck");
  const overview = el(deck, "div", "", "office-result-overview");
  const scene = arena(overview, step, result.room);
  scene.classList.add("office-result-arena");
  if (!result.won) scene.classList.add("office-result-lost");
  const summary = el(scene, "div", "", "office-result-summary");
  el(summary, "h2", result.won ? "SIEG!" : "NIEDERLAGE!");
  if (result.won && step.finished) el(summary, "p", "Feierabend!");
  if (result.timedOut) el(summary, "p", "Kampflimit erreicht.");
  el(summary, "p", `${result.damageTaken} LP verloren`);
  el(summary, "p", `${player.hp} LP übrig`);
  const defeated = el(scene, "div", "", "office-defeated");
  const defeatedId = result.won ? result.id : player.id;
  const figure = FIGURES[defeatedId];
  const sprite = previewSprite(defeated, figure, defeatedId);
  const head = sprite.querySelector(".fighter-head");
  for (const [index, star] of ["✦", "✧", "✦"].entries()) {
    const orbit = el(head, "span", star, "office-result-star");
    orbit.style.setProperty("--orbit-index", index);
  }
  el(defeated, "strong", figure.name);
  const statement = el(overview, "section", "", "office-statement");
  el(statement, "h3", "Überstundenabrechnung");
  const balance = el(statement, "p", `Kontostand vor dem Kampf ${hours(step.previousHours)} Std.`, "office-statement-balance");
  const reasons = el(statement, "ul", "", "office-awards");
  reasons.setAttribute("role", "list");
  const amount = value => `${value > 0 ? "+" : ""}${hours(value)}`;
  const rows = step.awards.map(award => {
    const row = el(reasons, "li");
    const description = el(row, "div");
    el(description, "strong", award.name);
    el(description, "small", award.detail);
    el(row, "span", amount(award.value), "office-award-amount");
    row.dataset.earned = String(award.value > 0);
    return row;
  });
  const totalRow = el(statement, "div", "", "office-statement-total");
  el(totalRow, "strong", "Summe für den Kampf");
  const count = el(totalRow, "strong", `${amount(0)} Std.`);
  const talents = result.won && player.talents ? el(deck, "section", "", "office-result-talents") : null;
  if (talents) talents.hidden = true;
  if (help.active && !talents) help.finish();
  const footer = el(panel, "div", "", "office-result-footer");
  const after = el(footer, "div", "", "office-after");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let revealed = false;
  let openTalents;
  let closeTalents;
  let teaser;
  let touchStart;
  deck.addEventListener("touchstart", event => {
    if (event.touches.length !== 1 || event.target.closest("button")) { touchStart = undefined; return; }
    const { clientX, clientY } = event.touches[0];
    touchStart = { clientX, clientY, atTop: !talents?.querySelector(".office-talents")?.scrollTop };
  }, { passive: true });
  deck.addEventListener("touchend", event => {
    if (!touchStart || !openTalents) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 55) {
      if (talents.hidden && dy < 0 && deck.scrollHeight <= deck.clientHeight + 1) openTalents();
      else if (!talents.hidden && dy > 0 && touchStart.atTop) closeTalents();
    }
    touchStart = undefined;
  }, { passive: true });
  deck.addEventListener("touchcancel", () => { touchStart = undefined; });
  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimers();
    skip?.remove();
    scene.querySelectorAll(".loot-star").forEach(star => star.remove());
    rows.forEach(row => row.removeAttribute("data-current"));
    count.textContent = `${amount(step.player.hours - step.previousHours)} Std.`;
    balance.textContent = `Neuer Kontostand ${hours(step.player.hours)} Std.`;
    let draft;
    if (talents) {
      const editor = el(talents, "div", "", "office-talents office-skilltree");
      draft = talentEditor(editor, player.id, player.talents);
      const title = editor.querySelector("h2");
      title.tabIndex = -1;
      const navigation = el(footer, "div", "", "office-result-navigation");
      teaser = deckLink(navigation, "Skilltree", () => openTalents());
      const back = deckLink(navigation, "Überstundenabrechnung", () => closeTalents(), true);
      back.hidden = true;
      openTalents = () => {
        guideContext = "skilltree";
        overview.hidden = true;
        talents.hidden = false;
        teaser.hidden = true;
        back.hidden = false;
        deck.scrollTop = 0;
        title.focus({ preventScroll: true });
        if (help.step === "resultTree") help.show("point", talents);
      };
      talents.addEventListener("click", event => {
        if (help.step === "point" && event.target.closest(".office-skilltree-increase")) help.finish();
      });
      closeTalents = () => {
        guideContext = "result";
        talents.hidden = true;
        overview.hidden = false;
        back.hidden = true;
        teaser.hidden = false;
        teaser.focus({ preventScroll: true });
      };
    }
    button(after, step.finished || !result.won ? "Durchlauf ansehen" : "Weitergehen",
      () => advance({ talents: draft }), { primary: true });
  }
  const skip = step.result.won && !reduced ? button(after, "Animation überspringen", reveal) : undefined;
  if (talents) help.show("statement", statement, { proceed: () => {
    reveal();
    help.show("resultTree", teaser);
  } });
  if (help.step === "statement") deck.scrollTop = statement.offsetTop - overview.offsetTop;
  if (!skip) { reveal(); return; }
  let total = 0;
  step.awards.forEach((award, index) => later(160 + index * 220, () => {
    rows[index - 1]?.removeAttribute("data-current");
    rows[index].setAttribute("data-current", "");
    total += award.value;
    count.textContent = `${amount(total)} Std.`;
    if (award.value) cue();
  }));
  later(160 + step.awards.length * 220, () => {
    rows[rows.length - 1].removeAttribute("data-current");
    for (const side of ["left", "right"]) {
      const flight = el(scene, "div", "", `loot-star loot-star-${side}`);
      el(flight, "span", "✦");
      for (let index = 0; index < 6; index++) el(flight, "i", "✧").style.setProperty("--particle", index);
    }
    later(1120, () => { cue(true); reveal(); });
  });
}

function routeScreen(step) {
  status(step.time, step.next.room, "Büroweg", () => "route");
  el(panel, "h2", `Weiter ins ${step.branchName === "IT" ? "IT-Büro" : "Lager"}`, "office-heading");
  el(panel, "p", `Nächster Kampf · ${FIGURES[step.next.id].name} · ${hours(step.player.hours)} Überstunden`, "office-intent");
  button(panel, "Weitergehen", () => advance({}), { primary: true });
}

function pauseScreen(step) {
  status(step.time, "Küche", "Pause", () => "pause");
  el(panel, "h2", "Pause", "office-heading");
  el(panel, "p", `Nächster Kampf · ${FIGURES[step.next.id].name}`, "office-muted");
  const scene = arena(panel, step, "Küche");
  scene.classList.add("office-break");
  let acceptEvent = false;
  if (step.event) {
    el(panel, "h3", step.event.title);
    const toggle = button(panel, `${step.event.name} · ${step.event.description}`, () => {
      acceptEvent = !acceptEvent;
      toggle.setAttribute("aria-pressed", acceptEvent);
      updateRegeneration();
    }, { pressed: false });
  }
  el(panel, "h3", "Regeneration");
  const regeneration = el(panel, "p", "", "office-muted");
  regeneration.setAttribute("role", "status");
  const row = el(panel, "div", "", "office-choices");
  const offers = step.offers.map((offer, index) => {
    const buy = button(row, `${offer.name} · ${hours(offer.price)} Std.`, () => advance({ offer: index, acceptEvent }));
    return { offer, buy, effect: el(buy, "small") };
  });
  function updateRegeneration() {
    const { hp, maxHP, hours: budget } = step.player;
    const healedHP = Math.min(maxHP, hp + (acceptEvent ? step.event.heal ?? 0 : 0));
    const missing = maxHP - healedHP;
    regeneration.textContent = `${healedHP} / ${maxHP} LP · ${hours(budget)} Überstunden`;
    for (const { offer, buy, effect } of offers) {
      effect.textContent = `+${Math.min(missing, offer.heal)} LP sofort`;
      buy.disabled = missing === 0 || budget < offer.price;
    }
  }
  updateRegeneration();
  button(panel, "Weiter ohne Einkauf", () => advance({ acceptEvent }), { primary: true });
}

function showLog() {
  const dialog = el(document.body, "dialog", "", "office-dialog");
  el(dialog, "h2", "Kampfprotokoll");
  for (const fight of log) {
    const section = el(dialog, "details");
    el(section, "summary", `${officeRoomName(fight.room)} · ${FIGURES[fight.id].name} · ${fight.won ? "Gewonnen" : "Ausgeschieden"}`);
    for (const round of fight.rounds) {
      const row = el(section, "div", "", "office-log-round");
      const combatRound = Math.ceil(round.round / 2);
      const turn = (round.round - 1) % 2 + 1;
      el(row, "strong", `Runde ${combatRound} · Zug ${turn} · ${labels[round.action] ?? round.action}`);
      roundReport(row, round);
      for (const [title, odds, hit] of [
        ["Dein Angriff", round.outgoing, round.dealt],
        ["Gegner", round.incoming, round.received],
      ]) {
        const detail = el(row, "details");
        el(detail, "summary", `${title} · Chancen und Würfe`);
        el(detail, "p", `MISS ${odds.miss} % · CRITICAL ${odds.critical} % · Angriffswurf ${hit.attackRoll ?? "–"}`);
        for (const [kind, influences] of Object.entries(odds.influences)) {
          if (influences.length) el(detail, "p", `${{ miss: "MISS", critical: "CRITICAL", attack: "Angriff", block: "Abwehr" }[kind]} · ${influences.map(([value, name]) => `${name} ${value > 0 ? "+" : ""}${value}`).join(", ")}`);
        }
      }
    }
  }
  button(dialog, "Schließen", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

function finished(run) {
  const last = run.fights[run.fights.length - 1];
  status(run.summary.time, last.room, run.summary.won ? "Feierabend" : "Ende", () => "finished");
  el(panel, "h2", run.summary.won ? "Feierabend!" : "Durchlauf beendet", "office-heading");
  el(panel, "p", run.summary.won ? "Geschafft ? der Arbeitstag ist vorbei!" : "Dein Durchlauf ist zu Ende. Du kannst es erneut versuchen.", "office-event");
  el(panel, "p", `${FIGURES[run.start.character].name} · ${run.fights.filter(entry => entry.won).length}/${run.route.length} Siege`);
  el(panel, "p", `${run.summary.remainingHP} LP · ${hours(run.summary.hours)} Überstunden · Seed ${run.seed}`);
  button(panel, "Neuer Zufallsdurchlauf", () => start(randomSeed()), { primary: true });
  button(panel, "Gleichen Seed wiederholen", () => start(run.seed));
  if (log.length) button(panel, "Kampfprotokoll", showLog);
}

let disposeCardRoundLayout;

function cardRoundScreen(step) {
  window.scrollTo(0, 0);
  const frame = el(panel, "iframe", "", "office-card-frame");
  frame.title = "Kartenkampf gegen " + FIGURES[step.enemy.id].name;
  const run = game;
  let stopWatching;
  frame.addEventListener("load", () => {
    if (game !== run || !frame.isConnected) return;
    const cards = frame.contentWindow.wichtelKartenkampf;
    if (!cards) {
      frame.replaceWith(el(panel, "p", "Der Kartenkampf konnte nicht geladen werden.", "office-event"));
      help.finish();
      return;
    }
    cards.start({
      round: step,
      startCard: step.player.startCard,
      room: paths[step.room],
      roomName: officeRoomName(step.room),
      figures: { player: FIGURES[step.player.id], enemy: FIGURES[step.enemy.id] },
      enableAudio,
      typingAudio: () => sound.checked ? audio : undefined,
      random: randomSource((step.seed ^ Math.imul(step.position, 0x9e3779b9)) >>> 0),
      tacticsRandom: randomSource((step.seed ^ Math.imul(step.position, 0x27d4eb2d)) >>> 0),
      visitorRandom: randomSource((step.seed ^ Math.imul(step.position, 0x85ebca6b)) >>> 0),
      cartonRandom: step.position <= 3 ? randomSource((step.seed ^ Math.imul(step.position, 0xc2b2ae35)) >>> 0) : null,
      prepare: command => officeCardPreview(screen.value, command),
      complete: command => {
        if (game !== run || !frame.isConnected) return null;
        screen = game.next(command);
        if (screen.value?.type === "card-round") return screen.value;
        showScreen();
        return null;
      },
    });
    stopWatching = help.watchCombat(frame);
  }, { once: true });
  frame.src = "./kartenkampf.html?bueroweg=84";
  const viewport = window.visualViewport;
  const fitFrame = () => {
    const height = viewport?.scale === 1 ? viewport.height : window.innerHeight;
    const top = frame.getBoundingClientRect().top + window.scrollY;
    frame.style.setProperty("--office-card-height", Math.max(0, Math.floor(height - top)) + "px");
  };
  const resize = new ResizeObserver(fitFrame);
  resize.observe(document.querySelector("main > header"));
  resize.observe(panel.previousElementSibling);
  window.addEventListener("resize", fitFrame);
  viewport?.addEventListener("resize", fitFrame);
  disposeCardRoundLayout = () => {
    stopWatching?.();
    resize.disconnect();
    window.removeEventListener("resize", fitFrame);
    viewport?.removeEventListener("resize", fitFrame);
  };
  fitFrame();
}

const screens = { setup, "card-round": cardRoundScreen, route: routeScreen, pause: pauseScreen, result: resultScreen };

function showScreen() {
  help.hide();
  disposeCardRoundLayout?.();
  disposeCardRoundLayout = undefined;
  panel.classList.toggle("office-card-mode", screen.value?.type === "card-round");
  panel.classList.toggle("office-result-mode", screen.value?.type === "result");
  panel.textContent = "";
  (screen.done ? finished : screens[screen.value.type])(screen.value);
  if (screen.value?.type === "result") window.scrollTo(0, 0);
}

function advance(action) {
  clearTimers();
  leaveSetup?.();
  leaveSetup = undefined;
  stopPreviewVoice();
  screen = game.next(action);
  showScreen();
}

const randomSeed = () => Math.floor(Math.random() * 0x100000000);
function titleScreen(seed) {
  document.body.classList.add("office-title-screen");
  panel.textContent = "";
  const heading = el(panel, "h1", "", "office-title-logo");
  const logo = el(heading, "img");
  logo.src = "./grafik/showdown-startlogo.jpg";
  logo.alt = "Showdown unterm Weihnachtsbaum";
  logo.width = 1200;
  logo.height = 1200;
  const play = button(panel, "Spielen", () => {
    enableAudio();
    start(seed ?? randomSeed());
    if (help.active) return;
    const name = panel.querySelector(".office-figure-name");
    name.tabIndex = -1;
    name.focus({ preventScroll: true });
  });
  play.className = "office-title-play";
  if (help.canReplay) button(panel, "Tutorial wiederholen", () => {
    help.replay();
    play.click();
  }).className = "office-title-replay";
}

export function start(seed, run) {
  document.body.classList.remove("office-title-screen");
  help.begin(run === undefined);
  game = run ?? playOffice(seed, { combat: "cards" });
  log = [];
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
sound.addEventListener("change", () => {
  if (sound.checked) enableAudio();
  else stopPreviewVoice();
});
panel.classList.add("office");
const seed = new URLSearchParams(location.search).get("seed");
titleScreen(seed && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? Number(seed) : undefined);
