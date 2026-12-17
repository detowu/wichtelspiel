import { CHARACTERS, ITEM_NAMES, LUNCH_MEALS, MAX_FOCUS, getCharacterStats, officeRoomName, playRun, previewAction } from "./kampf.mjs";

const panel = document.querySelector("#game");
const seedInput = document.querySelector("#seed");
const runSettings = document.querySelector(".run-settings");
const speechSound = document.querySelector("#speech-sound");
const logButton = document.querySelector("#open-log");
const device = item => item === "tfg" || item === "handy";
const consumableCapacity = 2;
const deviceCapacity = 1;
const roomBackdrops = {
  "Raum 1": "raum-1",
  "Raum 2": "raum-2",
  "Raum 3": "raum-3",
  "Raum 4": "raum-4",
  "Raum 6": "raum-6",
  "Raum 7": "raum-7",
  "Raum 9 · IT": "raum-9",
  "Lager und Versand": "lager",
  Hardware: "hardware",
  Küche: "kueche",
};
const portraits = {
  Samira: ["samira-proegler", 73], Rappl: ["rappl", 72], Würger: ["dennis-toni-wuerger", 74],
  Philip: ["philip-greiner-petter", 71], Stephan: ["stephan-kazek", 72], Gabriel: ["gabriel-schneider", 74],
  David: ["david-blunk", 76], "Micha Heyse": ["michael-heyse", 68],
  Angi: ["angela-schiemann", 84], "Thomas Faul": ["thomas-faul", 80],
  "Thomas Wagner": ["thomas-wagner", 74], Olli: ["oliver-queck", 73],
  Kim: ["kim-michelle-treib", 73], Tirsa: ["tirsa-reeh", 73], Stephie: ["stefanie-haupt", 73],
  VictoriA: ["victoria-herrmann", 73], ViktoriB: ["viktoria-krieger", 73],
  Christoph: ["christoph-marchetti", 73], Melissa: ["melissa-marie-dannewitz", 73],
  Sabrina: ["sabrina-arslantepe", 64],
};
const characterNotes = {
  katha: "Katha hört hohe Töne besonders gut, etwa Spulenfiepen und das Fiepen von Elektroautos.",
  samira: "Samira trägt eine bunte Propellerkappe und wird im Lauf des Tages zunehmend müde.",
  angi: "Angi spielt sehr gut und reagiert blitzschnell. Sie arbeitet im Homeoffice.",
  faul: "Thomas ist für die Hardware zuständig und arbeitet besonders vorsichtig.",
  rappl: "Rappl verträgt Hitze und Kälte gut. Er kommt sogar im Winter in kurzen Hosen ins Büro.",
  david: "David drückt gern Arme. Einmal musste danach der Notarzt kommen.",
  philip: "Philip arbeitet im Liegen und reagiert beim Spielen besonders schnell.",
};
const wuergerLines = {
  monster: "Ah, Monster! Genau meins.",
  goennrgy: "Gönnrgy? Moment, was ist das denn für ’ne Sorte?",
};
const speechDuration = 1280;
const narratorDuration = 440;
const feedbackTimers = new Set();
const activeTones = new Set();
let audioContext;
let previewVoice;
let game;
let currentHeading;
let combatRounds = [];
let logFights = [];
let completedFights = [];
let player;
let consumableSlots;

let lastAnimatedRound;

function add(parent, tag, content = "", className) {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function heading(text, parent = panel) {
  currentHeading = add(parent, "h2", text);
  currentHeading.tabIndex = -1;
}

function roomView(parent, room, time, className) {
  const view = add(parent, "div", "", `room-view ${className}`);
  const backdrop = roomBackdrops[room];
  if (backdrop) view.style.setProperty("--room-image", `url("./grafik/raeume/${backdrop}.jpg")`);
  const clock = add(view, "time", time, "room-clock");
  clock.dateTime = time;
  clock.setAttribute("aria-label", `Spielzeit: ${time} Uhr`);
  return view;
}

function kitchenView(time) {
  roomView(panel, "Küche", time, "room-view--kitchen");
}

function button(parent, label, action, primary = false) {
  const node = add(parent, "button", label, primary ? "primary" : undefined);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function scheduleFeedback(delay, callback) {
  const timer = setTimeout(() => {
    feedbackTimers.delete(timer);
    callback();
  }, delay);
  feedbackTimers.add(timer);
}

function stopTones() {
  for (const tone of activeTones) tone.stop();
  activeTones.clear();
}

function stopPreviewVoice() {
  const audio = previewVoice;
  previewVoice = undefined;
  audio?.pause();
}

function stopFeedback() {
  feedbackTimers.forEach(timer => clearTimeout(timer));
  feedbackTimers.clear();
  stopTones();
}

function enableSpeechSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || !speechSound.checked) return;
  try {
    audioContext ??= new Context();
    void audioContext.resume().catch(() => {});
  } catch {
    // Text and mouth animation also work without Web Audio.
  }
}

function playTone(frequency, delay, duration, type, volume) {
  if (!speechSound.checked || previewVoice || audioContext?.state !== "running") return;
  const tone = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;
  tone.type = type;
  tone.frequency.value = frequency;
  tone.connect(gain).connect(audioContext.destination);
  gain.gain.setValueAtTime(.001, start);
  gain.gain.linearRampToValueAtTime(volume, start + .008);
  gain.gain.exponentialRampToValueAtTime(.001, start + duration);
  activeTones.add(tone);
  tone.addEventListener("ended", () => {
    activeTones.delete(tone);
    tone.disconnect();
    gain.disconnect();
  }, { once: true });
  tone.start(start);
  tone.stop(start + duration);
}

function narrate(text, parent = panel) {
  const box = add(parent, "div", "", "narrator");
  box.setAttribute("role", "status");
  const full = add(box, "span", text, "narrator-full");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  full.classList.add("narrator-accessible");
  const visible = add(box, "span", "");
  visible.setAttribute("aria-hidden", "true");
  const letters = Array.from(text);
  const interval = Math.min(20, narratorDuration / letters.length);
  letters.forEach((letter, index) => {
    scheduleFeedback(index * interval, () => {
      visible.textContent += letter;
      if (letter.trim() && index % 4 === 0) playTone(680, 0, .026, "triangle", .025);
    });
  });
}

function combatNarration(step) {
  const round = step.previous;
  if (!round) return `${step.name} versperrt den Weg.`;
  const sleepy = round.events.find(event => event.type === "skip" && event.chance !== undefined);
  if (sleepy) return `${sleepy.target} nickt ein und setzt den Zug aus.`;
  const item = round.events.find(event => event.type === "item");
  if (item) {
    return device(item.item) ? `${ITEM_NAMES[item.item]} eingesetzt.`
      : `${ITEM_NAMES[item.item]} aufgebraucht. Der Platz ist frei.`;
  }
  if (round.action.type === "guard") {
    const lost = round.before.player - round.after.player;
    return lost > 0 ? `Abwehr fängt Schaden ab. Du verlierst ${lost} LP.` : "Geblockt. Du verlierst keine LP.";
  }
  if (round.outcome === "verfehlt") return "Der Angriff geht daneben. Du bist wieder am Zug.";
  const dealt = round.before.enemy - round.after.enemy;
  if (dealt > 0) return `${step.name} verliert ${dealt} LP. Du bist wieder am Zug.`;
  return "Die Runde ist vorbei. Du bist wieder am Zug.";
}

function eventText(event) {
  switch (event.type) {
    case "damage": return `${event.target} verliert ${event.amount} LP (${event.reason}).`;
    case "heal": return `${event.target} erhält ${event.amount} LP (${event.reason}).`;
    case "focus": return `Fokus ${event.change > 0 ? "+" : "−"}${Math.abs(event.change)} (${event.reason}).`;
    case "skip": {
      const reason = event.reason ? ` ${event.reason}.` : "";
      const chance = event.chance === undefined ? "" : ` Chance: ${percent(event.chance)}.`;
      return `${event.target} setzt den Zug aus.${reason}${chance}`;
    }
    case "smokeAlarm": {
      const reactions = event.reactions.map(({ target, text }) => `${target} ${text}`).join(" ");
      const siggi = event.siggiBlocked ? " Siggi bleibt draußen." : "";
      return `Rauchalarm für ${event.duration} Runden.${siggi} ${reactions}`;
    }
    case "miss": return `${event.actor} verfehlt ${event.target}. ${percent(event.chance)} MISS · ${reasonText(event.reasons)}`;
    case "critical": return `${event.actor} trifft ${event.target} kritisch. ${percent(event.chance)} bei Treffer · ${reasonText(event.reasons)}`;
    case "ability": return `${event.actor} setzt „${event.name}“ ein.`;
    case "item": return `${ITEM_NAMES[event.item]} eingesetzt.`;
    case "reaction": return `${event.speaker} sagt: „${event.text}“`;
    case "ability": return `${event.actor} steht nach der Pause als Erste auf. Fähigkeit „${event.name}“ aktiviert.`;
  }
}

function showEvents(parent, events) {
  const list = add(parent, "ul");
  for (const event of events) {
    add(list, "li", eventText(event), event.type === "reaction" ? "reaction" : undefined);
  }
}

function opponentLine(round, stage, opponent, item) {
  const { events, after, outcome } = round;
  if (item?.target === "enemy" && stage === "wuerger" && wuergerLines[item.item]) {
    // Older rounds record the item use without the dialogue event.
    return wuergerLines[item.item];
  }
  if (after.enemy === 0) return "Ich geb auf!";
  if (item?.target === "enemy") {
    const heal = events.find(event => event.type === "heal" && event.target === opponent);
    if (heal) return heal.amount > 0 ? "Das tut gut!" : "Danke, ich bin schon fit.";
    if (outcome === "ausgesetzt") return "Hä? Was war das?";
    if (device(item.item)) return outcome === "verfehlt" ? "Hä? Was war das?" : "Das lenkt mich nicht ab.";
    if (!events.some(event => event.type === "damage" && event.target === opponent)) {
      return "Was soll ich denn damit?";
    }
  }
  if (events.some(event => event.type === "damage" && event.target === opponent && event.amount > 0)) {
    return "Autsch!";
  }
}

function playerLine(round, item) {
  const { events, action, after, outcome } = round;
  if (after.player === 0) return "Ich kann nicht mehr.";
  if (item?.target === "self") {
    const heal = events.find(event => event.type === "heal" && event.target === player.name);
    if (heal) return heal.amount > 0 ? "Das tut gut!" : "Meine LP sind schon voll.";
  }
  if (outcome === "verfehlt") return action.type === "cover" ? "Hinter den Kartons bin ich sicher!" : "Puh, daneben!";
  const hit = events.find(event => event.type === "damage" && event.target === player.name);
  if (hit && action.type === "guard") return hit.amount ? "Den hab ich abgefedert." : "Sauber abgewehrt!";
  if (hit?.amount) return "Aua!";
}

function roundEvents(round, stage, opponent) {
  const events = [...round.events];
  const item = events.find(event => event.type === "item");
  const lines = [
    { speaker: opponent, line: () => opponentLine(round, stage, opponent, item) },
    { speaker: player.name, line: () => playerLine(round, item) },
  ];
  for (const { speaker, line } of lines) {
    if (events.some(event => event.type === "reaction" && event.speaker === speaker)) continue;
    const text = line();
    if (text) events.push({ type: "reaction", speaker, text });
  }
  return events;
}

function setCombatLog(fights) {
  logFights = fights;
  logButton.hidden = !fights.some(fight => fight.rounds.length);
}

function openInfo(title) {
  const dialog = add(panel, "dialog", "", "item-dialog info-dialog");
  add(dialog, "h3", title).id = "info-title";
  dialog.setAttribute("aria-labelledby", "info-title");
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  return dialog;
}

logButton.addEventListener("click", () => {
  const entries = logFights.flatMap(fight => fight.rounds.map(round => ({ fight, round })));
  if (!entries.length) return;
  const dialog = openInfo("Rundenprotokoll");
  let index = entries.length - 1;
  const body = add(dialog, "div", "", "log-entry");
  body.setAttribute("aria-live", "polite");
  const navigation = add(dialog, "div", "", "log-navigation");
  const previous = button(navigation, "‹", () => { index--; render(); });
  previous.setAttribute("aria-label", "Vorherige Runde");
  const count = add(navigation, "span", "", "log-position");
  const next = button(navigation, "›", () => { index++; render(); });
  next.setAttribute("aria-label", "Nächste Runde");
  button(navigation, "Schließen", () => dialog.close());
  function render() {
    const { fight, round } = entries[index];
    body.replaceChildren();
    const room = fight.room ? ` · ${officeRoomName(fight.room)}` : "";
    add(body, "h4", `${fight.name}${room} · Runde ${round.number} · ${round.time} Uhr`);
    add(body, "p", `${actionLabel(round.action)} · danach ${round.after.player} LP`);
    showEvents(body, roundEvents(round, fight.id, fight.name));
    if (round === fight.rounds.at(-1)) showFightNotes(body, fight);
    count.textContent = `${index + 1} / ${entries.length}`;
    previous.disabled = index === 0;
    next.disabled = index === entries.length - 1;
  }
  render();
  dialog.showModal();
});

function entranceScreen(step) {
  if (!step.forgotTransmitter) {
    startScreen(step);
    return;
  }
  heading("Vor der Bürotür");
  add(panel, "p", "Du hast deinen RF-Transmitter vergessen. Klingel unten, damit dir jemand aus dem Büro öffnet.");
  button(panel, "Unten klingeln", () => {
    panel.replaceChildren();
    startScreen(step);
    currentHeading.focus();
  }, true);
}

function setupHeading(title, step) {
  const top = add(panel, "div", "", "setup-heading");
  heading(title, top);
  add(top, "p", `Schritt ${step} von 2`, "setup-step");
}

function startScreen(step, selected = step.characters[0]) {
  panel.dataset.screen = "character";
  setupHeading("Spielfigur wählen", 1);
  const selection = chooseCharacter(step.characters, selected);
  const navigation = add(panel, "div", "", "setup-navigation");
  button(navigation, "Figurdetails", selection.showDetails);
  button(navigation, "Weiter", () => {
    stopPreviewVoice();
    stopFeedback();
    enableSpeechSound();
    panel.replaceChildren();
    equipmentScreen(step, selection.selectedId());
    currentHeading.focus({ preventScroll: true });
  }, true);
}

function equipmentScreen(step, character) {
  panel.dataset.screen = "equipment";
  setupHeading("Ausrüstung wählen", 2);
  const layout = add(panel, "div", "", "equipment-layout");
  const selection = add(layout, "div");
  add(selection, "p", `${CHARACTERS[character].name} · ${step.time} Uhr`, "muted setup-character");
  narrate("Wähle einen Gegenstand für den Start.", selection);
  const choices = add(selection, "div", "", "choices equipment-choices");
  for (const item of step.items) {
    button(choices, item === "kekse" ? "Kekse aufbacken und eine Portion nehmen" : ITEM_NAMES[item], () => advance({ character, item }));
  }
  showInventory([], [], false, undefined, layout);
  button(add(panel, "div", "", "setup-navigation"), "Zurück zur Figur", () => {
    stopFeedback();
    panel.replaceChildren();
    startScreen(step, character);
    currentHeading.focus({ preventScroll: true });
  });
}

function renderCharacterStats(section, stats) {
  section.replaceChildren();
  add(section, "h4", "Kampfwerte");
  const values = add(section, "dl", "", "character-stat-grid");
  const rows = [
    ["Max. LP", stats.hp == null ? null : `${stats.hp} LP`],
    ["Standardangriff", stats.attackDamage == null ? null : `${stats.attackDamage} Schaden`],
    ["Kritisch bei Treffer", stats.criticalChance == null ? "Noch offen" : percent(stats.criticalChance)],
    ["Fehlschlag", stats.missChance == null ? "Noch offen" : percent(stats.missChance)],
    ["Energydrink", stats.drink == null ? null : `bis zu +${stats.drink} LP`],
  ];
  for (const [label, value] of rows) {
    if (value == null) continue;
    const row = add(values, "div");
    add(row, "dt", label);
    add(row, "dd", value);
  }
  if (stats.special?.name) add(section, "p", `Spezial · ${stats.special.name}`, "item-note");
}

function showCharacterDetails(profile, stats, note) {
  const section = openInfo(profile.name);
  add(section, "p", "Die Trefferchancen sind Grundwerte vor situativen Effekten. Energydrinks heilen beim Selbsttrinken.", "item-note");
  const special = stats.special;
  if (special?.name) {
    const effects = [];
    if (special.damage > 0) effects.push(`${special.damage} Schaden`);
    if (special.heal > 0) effects.push(`bis zu +${special.heal} LP`);
    if (special.block > 0) effects.push(`fängt bis zu ${special.block} Schaden ab`);
    if (special.selfDamage > 0) effects.push(`kostet bis zu ${special.selfDamage} eigene LP`);
    if (special.missChance === 1) effects.push("Gegnerangriff verfehlt sicher");
    else if (special.missChance > 0) effects.push(`+${Math.round(special.missChance * 100)} Prozentpunkte für gegnerischen Fehlschlag`);
    if (special.interrupt) effects.push("Gegner setzt aus");
    if (special.interruptAgainst) effects.push(`${special.interruptAgainst} setzt aus`);
    add(section, "h4", `Spezial · ${special.name}`);
    add(section, "p", ["Einmal pro Kampf", ...effects].join(" · "), "item-note");
  }

  if (note) {
    add(section, "h4", "Aus dem Steckbrief");
    add(section, "p", note, "item-note");
  }
  button(section, "Schließen", () => section.close());
  section.showModal();
}

function chooseCharacter(ids, selected) {
  let index = ids.indexOf(selected);
  let sprite;
  let swipe;
  const chooser = add(panel, "section", "", "character-picker");
  chooser.setAttribute("aria-label", "Spielfigur wählen");
  const carousel = add(chooser, "div", "", "character-carousel");
  const previous = button(carousel, "‹", () => select(-1));
  previous.setAttribute("aria-label", "Vorherige Spielfigur");
  const stage = add(carousel, "div", "", "character-preview");
  const next = button(carousel, "›", () => select(1));
  next.setAttribute("aria-label", "Nächste Spielfigur");
  const quote = add(carousel, "p", "", "speech-bubble");
  quote.setAttribute("aria-live", "polite");
  previous.disabled = next.disabled = ids.length < 2;
  const caption = add(chooser, "div", "", "character-caption");
  caption.setAttribute("aria-live", "polite");
  const name = add(caption, "h3");
  const stats = add(chooser, "section", "", "character-stats");
  const audioStatus = add(chooser, "p", "", "character-audio-status");
  audioStatus.setAttribute("role", "status");

  function speak() {
    stopPreviewVoice();
    stopTones();
    sprite.classList.remove("fighter--talking");
    audioStatus.textContent = "";
    if (!speechSound.checked) return;

    const profile = CHARACTERS[ids[index]];
    const puppet = sprite;
    const audio = new Audio(figurenstimmeDatei(profile.voice));
    // The clips were synthesized at 1.2×. The prototype raises pitch with 1.15× browser playback.
    audio.defaultPlaybackRate = audio.playbackRate = 1.15;
    audio.preservesPitch = false;
    audio.webkitPreservesPitch = false;
    previewVoice = audio;
    const closeMouth = () => puppet.classList.remove("fighter--talking");
    audio.addEventListener("playing", () => puppet.classList.add("fighter--talking"));
    audio.addEventListener("waiting", closeMouth);
    audio.addEventListener("pause", closeMouth);
    audio.addEventListener("ended", () => {
      closeMouth();
      if (previewVoice === audio) previewVoice = undefined;
    });
    audio.play().catch(error => {
      if (previewVoice !== audio) return;
      stopPreviewVoice();
      closeMouth();
      if (error.name !== "NotAllowedError") {
        audioStatus.textContent = "Die Figurenstimme konnte nicht abgespielt werden.";
      }
    });
  }

  function render() {
    const id = ids[index];
    const profile = CHARACTERS[id];
    stage.replaceChildren();
    sprite = fighterSprite(stage, profile.name);
    quote.textContent = `„${figurenstimmen[profile.voice]}“`;
    name.textContent = profile.name;
    renderCharacterStats(stats, statsFor(id));
  }

  function select(direction) {
    if (ids.length < 2) return;
    index = (index + direction + ids.length) % ids.length;
    render();
    speak();
  }

  chooser.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    select(event.key === "ArrowLeft" ? -1 : 1);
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
    if (Math.abs(x) >= 34 && Math.abs(x) > Math.abs(y)) select(x > 0 ? -1 : 1);
  });
  stage.addEventListener("pointercancel", () => { swipe = undefined; });
  render();
  speak();
  function statsFor(id) {
    return getCharacterStats(id);
  }
  return {
    selectedId: () => ids[index],
    showDetails: () => {
      const id = ids[index];
      showCharacterDetails(CHARACTERS[id], statsFor(id), characterNotes[id]);
    },
  };
}

function actionLabel(action) {
  switch (action.type) {
    case "attack": return action.focusCost ? "Fokussiert angreifen" : "Angreifen";
    case "guard": return "Abwehren";
    case "wait": return `${action.reason} · Zug aussetzen`;
    case "cover": return "Hinter Kartons";
    case "special": return action.name;
    case "item": {
      if (action.item === "kekse") return action.target === "self" ? "Kekse essen" : "Rappl Kekse anbieten";
      if (action.item === "linzerTorte") return action.target === "self" ? "Linzer Torte essen" : "Linzer Torte anbieten";
      const target = action.target === "self" ? "selbst nutzen" : "gegen Gegner";
      return device(action.item) ? ITEM_NAMES[action.item] : `${ITEM_NAMES[action.item]} · ${target}`;
    }
  }
}

function incomingDamage({ damage, criticalBonus }) {
  const critical = criticalBonus ? `, kritisch ${damage + criticalBonus}` : "";
  return `${damage} Schaden${critical}`;
}

function percent(chance) {
  return `${Math.round(chance * 100)} %`;
}

function reasonText(reasons) {
  return reasons.map(({ name, points }) =>
    points === null ? `${name} verhindert kritische Treffer` :
      `${name} ${points < 0 ? "−" : "+"}${Math.abs(points)} Prozentpunkte`).join(", ");
}

function oddsText(odds) {
  return `${percent(odds.missChance)} MISS · ${percent(odds.criticalChance)} kritisch bei Treffer`;
}

function showOdds(parent, odds) {
  add(parent, "span", oddsText(odds), "attack-odds");
}

function actionEffects(step, action, preview) {
  const effects = [];
  if (preview.dealtDamage) effects.push(`${preview.dealtDamage} Schaden für ${step.name}`);
  if (preview.outgoing?.criticalBonus && !preview.defeated) {
    effects.push(`Kritisch bis zu ${Math.min(step.enemyHP, preview.dealtDamage + preview.outgoing.criticalBonus)}`);
  }
  if (action.focusCost) effects.push(`Kostet ${action.focusCost} Fokus · fängt bis zu ${action.block} Schaden ab`);
  else if (action.block) effects.push(`Blockt bis zu ${action.block} Schaden und verhindert kritische Treffer`);
  if (preview.selfDamage) effects.push(`Du verlierst selbst ${preview.selfDamage} LP`);
  if (action.type === "attack" && step.intent.attackReduction && step.stage === "angi" && step.round === 1) {
    effects.push("Blitzreaktion schwächt den Angriff ab");
  }
  if (action.heal !== undefined) {
    const self = action.target === "self";
    if (preview.heal) effects.push(`${self ? "Du erhältst" : `${step.name} erhält`} ${preview.heal} LP`);
    else effects.push(`Heilt bis zu ${action.heal} LP · ${self ? "deine LP sind voll" : `${step.name} hat volle LP`}`);
  }
  if (preview.incoming.counterBonus && !preview.interrupted) {
    effects.push(`Nächster Standardangriff +${preview.incoming.counterBonus} Schaden`);
    if (step.focus < MAX_FOCUS) effects.push("+1 Fokus bei abgefangenem Treffer");
  }
  if (action.type === "cover" && !step.intent.ranged) effects.push("Deckung schützt nur vor Fernangriffen");
  if (action.type === "item" && !device(action.item)) {
    if (!preview.dealtDamage && action.heal === undefined && !preview.interrupted) {
      effects.push(`Keine Wirkung auf ${step.name}`);
    }
    effects.push("Wird verbraucht");
  }
  return effects.join(" · ");
}

function enemyReaction(step, preview) {
  if (preview.playerDefeated) return "Du scheidest durch die eigene Attacke aus.";
  if (preview.guaranteedDefeat) return `${step.name} ist besiegt und greift nicht mehr an.`;
  if (preview.interrupted) return `${step.name} setzt den Angriff aus.`;
  const { incoming } = preview;
  if (incoming.missChance === 1) return "Du weichst dem Angriff aus.";
  const condition = preview.defeated ? "Bei einem Treffer besiegt. Sonst " : "";
  const recoil = preview.recoil ? ` Beim Treffer verliert ${step.name} selbst ${preview.recoil} LP.` : "";
  const danger = preview.fatalHit ? " Ein Treffer beendet deinen Durchlauf." : "";
  const announced = previewAction(step).incoming;
  const changesOdds = incoming.criticalChance !== announced.criticalChance || incoming.missChance !== announced.missChance;
  const odds = changesOdds ? ` · ${oddsText(incoming)}` : "";
  return `${condition}Gegnerangriff: ${incomingDamage(incoming)}${odds}.${recoil}${danger}`;
}

function chooseItemTarget(item, targets, step) {
  const dialog = add(panel, "dialog", "", "item-dialog");
  add(dialog, "h3", ITEM_NAMES[item]).id = "item-dialog-title";
  dialog.setAttribute("aria-labelledby", "item-dialog-title");
  add(dialog, "p", "Wird beim Einsatz verbraucht.", "item-note");
  const choices = add(dialog, "div", "", "item-targets");
  for (const { action, index } of targets) {
    const option = button(choices, "", () => {
      dialog.close();
      advance(index);
    });
    add(option, "strong", action.target === "self" ? "Selbst nutzen" : "Gegen Gegner");
    const preview = previewAction(step, action);
    const effects = actionEffects(step, action, preview);
    if (effects) add(option, "span", effects);
    add(option, "span", enemyReaction(step, preview));
  }
  button(dialog, "Abbrechen", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.showModal();
}

function showInventory(inventory, actions = [], phoneUsed = false, step, parent = panel) {
  const section = add(parent, "section", "", "inventory");
  const consumables = new Map(inventory.filter(entry => !device(entry.item)).map(entry => [entry.id, entry]));
  const equipment = inventory.find(entry => device(entry.item));
  const itemActions = actions
    .map((action, index) => ({ action, index }))
    .filter(({ action }) => action.type === "item");

  consumableSlots = consumableSlots.map(id => consumables.has(id) ? id : undefined);
  for (const id of consumables.keys()) {
    if (!consumableSlots.includes(id)) consumableSlots[consumableSlots.indexOf(undefined)] = id;
  }

  const title = add(section, "div", "", "inventory-title");
  add(title, "h3", "Inventar");
  add(title, "p", `${consumables.size}/${consumableCapacity} Verbrauch · ${equipment ? 1 : 0}/${deviceCapacity} Gerät`, "item-note");
  const slots = add(section, "ul", "", "inventory-slots");
  consumableSlots.forEach((id, slotIndex) => {
    const entry = consumables.get(id);
    const cell = add(slots, "li");
    const targets = itemActions.filter(({ action }) => action.id === id);
    const slot = targets.length ? button(cell, "", () => chooseItemTarget(entry.item, targets, step)) : add(cell, "div");
    slot.className = entry ? "inventory-slot" : "inventory-slot inventory-slot--empty";
    add(slot, "span", `Platz ${slotIndex + 1}`, "slot-label");
    add(slot, "strong", entry ? ITEM_NAMES[entry.item] : "Frei");
    if (targets.length) {
      add(slot, "span", "Nutzen", "slot-command");
      slot.setAttribute("aria-label", `${ITEM_NAMES[entry.item]} nutzen · wird verbraucht`);
      slot.setAttribute("aria-haspopup", "dialog");
    }
  });

  const gear = add(slots, "li");
  const option = equipment && itemActions.find(({ action }) => action.id === equipment.id);
  const slot = option ? button(gear, "", () => advance(option.index)) : add(gear, "div");
  slot.className = equipment ? "inventory-slot inventory-slot--gear" : "inventory-slot inventory-slot--empty";
  add(slot, "span", "Gerät", "slot-label");
  add(slot, "strong", equipment ? ITEM_NAMES[equipment.item] : "Frei");
  if (!equipment) {
    return;
  }
  const phone = equipment.item === "handy";
  const useLimit = phone ? "1× pro Durchlauf" : "1× pro Kampf";
  const waiting = actions[0]?.type === "wait";
  const used = (phone && phoneUsed) || (actions.length > 0 && !option && !waiting);
  add(slot, "span", waiting ? "Zug ausgesetzt" : used ? "Benutzt" : useLimit, "item-note");
  if (option) {
    slot.setAttribute("aria-label", `${ITEM_NAMES[equipment.item]} einsetzen · ${useLimit}`);
    add(slot, "span", enemyReaction(step, previewAction(step, option.action)), "item-note");
  }
}

function fighterSprite(parent, name) {
  const sprite = add(parent, "div", "", "fighter-sprite");
  sprite.setAttribute("aria-hidden", "true");
  const portrait = add(sprite, "div", "", "fighter-head");
  const placeholder = add(portrait, "span", "", "portrait-placeholder");
  if (portraits[name]) {
    const [file, jawCut] = portraits[name];
    portrait.style.setProperty("--jaw", `${jawCut}%`);
    const face = add(portrait, "img", "", "head-face");
    const jaw = add(portrait, "img", "", "head-jaw");
    face.alt = jaw.alt = "";
    face.addEventListener("load", () => placeholder.remove(), { once: true });
    face.addEventListener("error", () => {
      face.remove();
      jaw.remove();
    }, { once: true });
    face.src = jaw.src = `./grafik/${file}-kopf.png`;
  }
  const body = add(sprite, "div", "", "stick-body");
  add(body, "span", "", "stick-arm stick-arm--left");
  add(body, "span", "", "stick-arm stick-arm--right");
  add(body, "span", "", "stick-legs");
  return sprite;
}

function fighter(parent, role, name, hp, max, enemy = false) {
  const card = add(parent, "section", "", enemy ? "fighter fighter--enemy" : "fighter fighter--player");
  card.toggleAttribute("data-defeated", hp === 0);
  fighterSprite(card, name);
  const status = add(card, "div", "", "fighter-status");
  const statusHeading = add(status, "h3", name);
  statusHeading.setAttribute("aria-label", `${role} · ${name}`);
  add(status, "span", `${hp} / ${max} LP`, "health-value");
  const bar = add(status, "progress");
  bar.max = max;
  bar.value = hp;
  bar.setAttribute("aria-label", `Lebenspunkte von ${name}`);
  return card;
}

function showReactions(round, stage, opponent, playerCard, enemyCard, delay) {
  const events = roundEvents(round, stage, opponent);
  let speakerIndex = 0;
  for (const [name, card] of [[player.name, playerCard], [opponent, enemyCard]]) {
    const reaction = events.find(event => event.type === "reaction" && event.speaker === name);
    if (!reaction) continue;
    scheduleFeedback(delay, () => {
      const bubble = add(card, "p", `„${reaction.text}“`, "speech-bubble combat-reaction");
      bubble.setAttribute("role", "status");
      bubble.setAttribute("aria-label", eventText(reaction));
      scheduleFeedback(5000, () => bubble.remove());
    });
    scheduleFeedback(delay + speakerIndex * speechDuration, () => {
      card.classList.add("fighter--talking");
      if (reaction.id && speechSound.checked) {
        const voice = new Audio(`./audio/reaktionen/${reaction.id}.mp3`);
        previewVoice = voice;
        voice.play().catch(() => {
          if (previewVoice === voice) stopPreviewVoice();
        });
      }
      scheduleFeedback(speechDuration, () => card.classList.remove("fighter--talking"));
    });
    speakerIndex++;
  }
}

function animateFighter(card, delay, motion, label) {
  scheduleFeedback(delay, () => {
    card.dataset.motion = motion;
    scheduleFeedback(320, () => {
      if (card.dataset.motion === motion) delete card.dataset.motion;
    });
    if (!label) return;
    const result = add(card, "span", label, `fighter-impact fighter-impact--${motion}`);
    result.setAttribute("aria-hidden", "true");
    scheduleFeedback(500, () => result.remove());
  });
}

function showRoundFeedback(round, stage, opponent, playerCard, enemyCard) {
  if (!round || round === lastAnimatedRound) return;
  lastAnimatedRound = round;
  const attack = !round.playerSkipped && ["attack", "special"].includes(round.action.type);
  const enemyDamage = round.events.find(event => event.type === "damage" && event.target === opponent && event.amount > 0);
  const playerDamage = round.events.find(event => event.type === "damage" && event.target === player.name);
  const missed = round.outcome === "verfehlt";
  const playerMissed = round.events.some(event => event.type === "miss" && event.actor === player.name);
  const enemyAttack = playerDamage || missed;
  const enemyDelay = attack || enemyDamage ? 340 : 0;
  if (attack) animateFighter(playerCard, 0, "attack");
  if (enemyDamage) animateFighter(enemyCard, 105, "hit", `−${enemyDamage.amount} LP`);
  if (playerMissed) animateFighter(enemyCard, 105, "miss", "Verfehlt");
  if (enemyAttack) {
    animateFighter(enemyCard, enemyDelay, "attack");
    const contact = enemyDelay + 110;
    if (round.action.type === "guard" && playerDamage) {
      const label = playerDamage.amount ? `Abgefedert · −${playerDamage.amount} LP` : "Geblockt";
      animateFighter(playerCard, contact, "guard", label);
    } else if (playerDamage?.amount) {
      animateFighter(playerCard, contact, "hit", `−${playerDamage.amount} LP`);
    } else if (missed) {
      const cover = round.events.some(event => event.type === "miss" &&
        event.reasons?.some(reason => reason.name === "Kartondeckung"));
      animateFighter(playerCard, contact, cover ? "guard" : "miss", cover ? "In Deckung" : "Verfehlt");
    }
  }
  showReactions(round, stage, opponent, playerCard, enemyCard, enemyAttack ? enemyDelay + 560 : 540);
}

function actionScreen(step) {
  player = { name: step.characterName, maxHP: step.playerMaxHP };
  if (!step.previous) {
    combatRounds = [];
  }
  else combatRounds.push(step.previous);

  const scene = add(panel, "div", "", "game-scene");
  const hud = add(scene, "div", "", "combat-hud");
  heading(`${officeRoomName(step.room)} · Runde ${step.round}`, hud);

  const arena = roomView(scene, step.room, step.time, "arena");
  const playerCard = fighter(arena, "Spielfigur", player.name, step.playerHP, player.maxHP);
  const outgoing = previewAction(step, step.actions[0]).outgoing;
  if (outgoing) showOdds(playerCard, outgoing);
  if (step.playerFatigue) add(playerCard, "p", `${percent(step.playerFatigue.chance)} Einschlafen`, "attack-odds");
  const enemy = fighter(arena, "Gegner", step.name, step.enemyHP, step.enemyMaxHP, true);
  const intent = add(enemy, "div", "", "intent");
  add(intent, "span", "Nächste Aktion", "intent-label");
  add(intent, "span", step.intent.label);
  const incoming = previewAction(step).incoming;
  const interrupted = step.opening || step.intent.skipReason;
  add(intent, "span", interrupted ? "Setzt den Zug aus." : incomingDamage(incoming));
  if (!interrupted) showOdds(intent, incoming);
  if (step.enemyFatigue) add(intent, "span", `${percent(step.enemyFatigue.chance)} Einschlafen`, "attack-odds");
  showRoundFeedback(step.previous, step.stage, step.name, playerCard, enemy);
  if (step.alarm) {
    const { started, roundsLeft, reactions, siggiBlocked } = step.alarm;
    const status = add(scene, "div", "", "intent smoke-alarm");
    status.setAttribute("role", "status");
    add(status, "strong", started ? "Rauchalarm · Die Pfanne raucht!" : "Rauchalarm · Letzte Runde");
    if (started) {
      const siggi = siggiBlocked ? " Siggi bleibt draußen." : "";
      add(status, "span", `Der Alarm läuft ${roundsLeft} Runden.${siggi}`);
      for (const { target, text } of reactions) add(status, "span", `${target} ${text}`);
    }
    for (const [frequency, delay] of [[880, 0], [660, .18], [880, .36]]) {
      playTone(frequency, delay, .15, "square", .055);
    }
  } else narrate(combatNarration(step), scene);
  if (step.kitchenEffect) add(scene, "p", kitchenEffectText(step.kitchenEffect), "muted");
  const conditions = add(scene, "details", "", "chance-details");
  add(conditions, "summary", "Einflüsse auf die Trefferchance");
  for (const [label, odds] of [[player.name, outgoing], [step.name, interrupted ? undefined : incoming]]) {
    if (odds) add(conditions, "p", `${label} · MISS: ${reasonText(odds.missReasons)}. Kritisch: ${reasonText(odds.criticalReasons)}.`);
  }

  const side = add(panel, "div", "", "game-controls");
  const controls = add(side, "section", "", "combat-controls");
  add(controls, "h3", "Kampfaktionen");
  add(controls, "p", `Fokus ${step.focus}/${MAX_FOCUS}`, "item-note");
  if (step.specialDelayed) add(controls, "p", "Burrito · Spezialattacke ab Runde 2", "item-note");
  const choices = add(controls, "div", "", "choices combat-actions");
  step.actions.forEach((action, index) => {
    if (action.type === "item") return;
    const preview = previewAction(step, action);
    const option = button(choices, "", () => advance(index), (action.type === "attack" && !action.focusCost) || action.type === "wait");
    add(option, "strong", actionLabel(action));
    const effects = actionEffects(step, action, preview);
    if (effects) add(option, "span", effects);
    add(option, "span", enemyReaction(step, preview));
  });
  showInventory(step.inventory, step.actions, false, step, side);
  setCombatLog([...completedFights, { id: step.stage, name: step.name, room: step.room, rounds: combatRounds }]);
}

function showFinalExchange(fight, parent) {
  const round = fight.rounds.at(-1);
  const arena = roomView(parent, fight.room, fight.endTime, "arena arena--result");
  const playerCard = fighter(arena, "Spielfigur", player.name, round.after.player, player.maxHP);
  const enemy = fighter(arena, "Gegner", fight.name, round.after.enemy, fight.rounds[0].before.enemy, true);
  showRoundFeedback(round, fight.id, fight.name, playerCard, enemy);
}

function victoryInfo(step) {
  if (completedFights.at(-1) !== step.fight) completedFights.push(step.fight);
  setCombatLog(completedFights);
  const scene = add(panel, "div", "", "game-scene");
  heading(`${step.fight.name} besiegt`, scene);
  showFinalExchange(step.fight, scene);
  const side = add(panel, "div", "", "game-controls");
  const recovered = step.fight.recovery.after - step.fight.recovery.before;
  add(scene, "p", `Du hast ${step.hp} / ${step.maxHP} LP${recovered ? ` (+${recovered} Erholung)` : ""}.`, "result-summary");
  if (step.inventory) showInventory(step.inventory, [], step.phoneUsed, undefined, side);
  if (step.nextOpponent) {
    const room = step.nextRoom ? ` · ${officeRoomName(step.nextRoom)}` : "";
    add(side, "p", `Nächster Gegner · ${step.nextOpponent}${room}`, "intent");
  }
  return side;
}

function choiceCard(choices, title, description, choose) {
  const option = button(choices, "", choose);
  add(option, "strong", title);
  add(option, "span", description);
}

function routeEventScreen(step) {
  const side = victoryInfo(step);
  const it = step.branch === "it";
  add(side, "h3", it ? "Störung in der IT" : "Lieferung im Lager");
  add(side, "p", it
    ? "Im Firmenchat meldet Micha einen Ausfall. Er braucht dich in Raum 9."
    : "Unten klingelt der Paketdienst. Das Lager braucht dich beim Annehmen der Hardwarelieferung.");
  button(side, "Weiter", () => advance(), true);
}

function kitchenScreen(step) {
  const side = victoryInfo(step);
  add(side, "h3", "Beute oder Küchenstopp?");
  add(side, "p", "Wählst du einen Küchenstopp, lässt du die reguläre Beute liegen.", "muted");
  const choices = add(side, "div", "", "choices combat-choices");
  choiceCard(choices, "Beute", step.options.map(item => ITEM_NAMES[item]).join(" oder "), () => advance("beute"));
  choiceCard(choices, "Trudie", "Zufälliger Snack. Zu 25 % bekommst du Erfrierungen und verlierst bis zu 3 LP.",
    () => advance("trudie"));
  choiceCard(choices, "Getränkeschrank", "Wähle Wasser oder greif blind zu. Im Schrank stehen nur zuckerfreie Getränke.",
    () => advance("schrank"));
}

function drinkScreen(step) {
  heading("Getränkeschrank");
  kitchenView(step.time);
  add(panel, "p", "Du trinkst das Getränk gleich hier. Es braucht keinen Platz im Inventar.");
  const choices = add(panel, "div", "", "choices combat-choices");
  choiceCard(choices, "Kühles Wasser", "In der nächsten ersten Kampfrunde bekommst du 2 Schaden weniger.",
    () => advance("wasser"));
  choiceCard(choices, "Überraschungsgriff", "In der nächsten ersten Kampfrunde macht dein Standardangriff 2 Schaden mehr. Zu 25 % macht er 2 Schaden weniger.",
    () => advance("ueberraschung"));
}

function kitchenEffectText(effect) {
  if (effect === "erfrischt") return "Erfrischt · In der ersten Runde bekommst du 2 Schaden weniger.";
  if (effect === "wach") return "Wach · Dein Standardangriff macht in der ersten Runde 2 Schaden mehr.";
  if (effect === "schuhsohle") return "Schuhsohle · Dein Standardangriff macht in der ersten Runde 2 Schaden weniger.";
  return "";
}

function kitchenResultText(kitchen) {
  if (kitchen.outcome === "erfrierungen") return `Erfrierungen beim Griff in Trudie · −${kitchen.loss} LP`;
  if (kitchen.stop === "trudie") return `In Trudie gefunden · ${ITEM_NAMES[kitchen.outcome]}`;
  return `${kitchen.drink}. ${kitchenEffectText(kitchen.outcome)}`;
}

function kitchenResultScreen(step) {
  heading(step.kitchen.stop === "trudie" ? "Trudie" : "Getränkeschrank");
  kitchenView(step.time);
  add(panel, "p", kitchenResultText(step.kitchen));
  add(panel, "p", `Du hast ${step.hp} / ${step.maxHP} LP.`, "muted");
  button(panel, "Weiter", () => advance(), true);
}

function rewardScreen(step) {
  const side = victoryInfo(step);
  if (step.fight.kitchen?.stop === "trudie") add(side, "p", kitchenResultText(step.fight.kitchen), "intent");
  add(side, "h3", "Einen Fund mitnehmen", "loot-title");
  const choices = add(side, "div", "", "choices reward-choices");
  for (const item of step.options) {
    const sameType = step.inventory.filter(entry => device(entry.item) === device(item));
    if (sameType.length < (device(item) ? 1 : 2)) {
      button(choices, ITEM_NAMES[item], () => advance({ item }));
      continue;
    }
    for (const entry of sameType) {
      if (entry.item === item) continue;
      button(choices, `${ITEM_NAMES[entry.item]} gegen ${ITEM_NAMES[item]} tauschen`,
        () => advance({ item, replace: entry.id }));
    }
  }
  const skip = step.fight.kitchen?.stop === "trudie" ? "Fund liegen lassen" : "Weiter ohne Beute";
  button(choices, skip, () => advance(null)).classList.add("skip-loot");
}

function lunchScreen(step) {
  const { meal } = step;
  heading("Mittagessen");
  kitchenView(step.time);
  add(panel, "h3", meal.name);
  add(panel, "p", `Du hast ${step.hp} / ${step.maxHP} LP.`);
  if (meal.heal) {
    const heal = step.portion ? `Du erhältst ${step.portion} LP.` : "Deine LP sind voll.";
    add(panel, "p", heal);
  }
  if (meal.focus) add(panel, "p", `Du startest den nächsten Kampf mit ${meal.focus} Fokus.`);
  if (meal.delaysSpecial) {
    add(panel, "p", `Im nächsten Kampf ist deine Spezialattacke erst ab Runde 2 verfügbar. Deine ersten zwei Angriffe verfehlen mit ${meal.missPoints} Prozentpunkten höherer Chance.`);
  } else if (meal.missPoints) {
    add(panel, "p", `Dein erster Angriff im nächsten Kampf hat ${Math.abs(meal.missPoints)} Prozentpunkte weniger Fehlschlagchance.`);
  }
  if (step.kathaFirst) {
    add(panel, "p", "Die Katha machen · Wenn du mitisst, setzt dein nächster Gegner seinen ersten Zug aus.");
  }
  const choices = add(panel, "div", "", "choices");
  button(choices, "Mitessen", () => advance(true), true);
  button(choices, "Weiter", () => advance(false));
}

function burgerVisitScreen() {
  heading("Burger-Donnerstag");
  add(panel, "p", "Philips Freund von 1857 Burger ist da. Es gibt Smashburger und Pommes.");
  add(panel, "p", "Micha findet wie fast jeden Donnerstag etwas zu meckern und isst trotzdem einen Smashburger. Alle außer Würger lieben die Pommes. Ausgerechnet Würger isst ViktoriB jedes Mal ihre Pommes weg.");
  add(panel, "p", "Sauce ist heilig und kostet Geld. ViktoriB hat ihre eigenen Saucen. Sie und Würger lieben Ketchup, und Würger kauft immer die ganz große Flasche.");
  button(panel, "Weiter", () => advance(), true);
}

function showFightNotes(parent, fight) {
  if (fight.branch) add(parent, "p", fight.branch === "it" ? "Weg gewählt · IT" : "Weg gewählt · Hardware");
  if (fight.kitchen && fight.kitchen.stop !== "beute") add(parent, "p", kitchenResultText(fight.kitchen));
  if (fight.lunch) {
    const { dish, ate, before, after, kathaFirst } = fight.lunch;
    const meal = LUNCH_MEALS[dish];
    const effect = ate && meal.focus ? ` · ${meal.focus} Fokus im nächsten Kampf` :
      ate && after > before ? ` · +${after - before} LP` : "";
    add(parent, "p", `Mittagessen · ${meal.name} · ${ate ? "Mitgegessen" : "Ausgelassen"}${effect}`);
    if (kathaFirst) add(parent, "p", "Die Katha machen · Als Erste vom Tisch aufgestanden.");
  }
  if (fight.smokeAlarm) add(parent, "p", `Rauchalarm um ${fight.smokeAlarm.time} Uhr, ab Runde ${fight.smokeAlarm.round}.`);
  if (fight.burgerVisit) add(parent, "p", "Burger-Donnerstag · 1857 Burger war da.");
}

function finish(run) {
  const summary = run.summary;
  const scene = add(panel, "div", "", "game-scene");
  heading(summary.won ? "Feierabend mit Weihnachtsfreigabe" : `Bei ${summary.lostTo} ausgeschieden`, scene);
  showFinalExchange(run.fights.at(-1), scene);
  narrate(summary.won ? "Du hast den letzten Kampf gewonnen." : "Der Durchlauf endet hier.", scene);
  const side = add(panel, "div", "", "game-controls");
  add(side, "p", `${CHARACTERS[run.start.character].name} · ${summary.remainingHP} LP · ${summary.defeated.length} besiegt · Seed ${run.seed}`, "result-summary");
  if (summary.itemUses.length) {
    add(side, "p", `Eingesetzt · ${summary.itemUses.map(entry => `${ITEM_NAMES[entry.item]} ×${entry.uses}`).join(", ")}`, "item-note");
  }
  button(add(side, "div", "", "setup-navigation"), "Neuer Zufallsdurchlauf", () => begin(randomSeed()), true);
  setCombatLog(run.fights);
}

const screens = {
  start: entranceScreen, action: actionScreen, reward: rewardScreen, lunch: lunchScreen,
  burgerVisit: burgerVisitScreen, routeEvent: routeEventScreen, kitchen: kitchenScreen, drink: drinkScreen,
  kitchenResult: kitchenResultScreen,
};

function advance(action) {
  stopPreviewVoice();
  stopFeedback();
  const previousCombat = panel.classList.contains("panel--combat");
  if (action !== undefined) enableSpeechSound();
  const step = game.next(action);
  const ongoingCombat = !step.done && step.value.type === "action";
  panel.classList.toggle("panel--combat", ongoingCombat);
  panel.dataset.screen = step.done ? "finish" : step.value.type;
  panel.replaceChildren();
  if (step.done) finish(step.value);
  else screens[step.value.type](step.value);
  currentHeading.focus({ preventScroll: previousCombat && ongoingCombat });
}

function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

function begin(seed) {
  runSettings.open = false;
  completedFights = [];
  setCombatLog([]);
  consumableSlots = Array(consumableCapacity).fill(undefined);
  seedInput.value = seed;
  lastAnimatedRound = undefined;
  game = playRun(seed);
  advance();
}

function parseSeed(value) {
  const seed = Number(value);
  if (/^\d+$/.test(value) && Number.isSafeInteger(seed) && seed <= 0xffffffff) return seed;
  return undefined;
}

document.querySelector("#new-game").addEventListener("submit", event => {
  event.preventDefault();
  const seed = parseSeed(seedInput.value);
  if (seed !== undefined) begin(seed);
  else {
    seedInput.setCustomValidity("Bitte eine ganze Zahl zwischen 0 und 4294967295 eingeben.");
    seedInput.reportValidity();
  }
});
seedInput.addEventListener("input", () => seedInput.setCustomValidity(""));
speechSound.addEventListener("change", () => {
  if (speechSound.checked) enableSpeechSound();
  else {
    stopPreviewVoice();
    stopTones();
  }
});
document.querySelector("#random-game").addEventListener("click", () => begin(randomSeed()));
const params = new URLSearchParams(location.search);
const requestedSeed = params.get("seed") ?? "";
begin(parseSeed(requestedSeed) ?? randomSeed());
