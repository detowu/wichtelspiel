export const ITEM_NAMES = {
  monster: "Monster",
  goennrgy: "Gönnrgy",
  kekse: "Kekse",
  linzerTorte: "Linzer Torte",
  tfg: "TFG",
  handy: "Handy",
};

const DEVICES = new Set(["tfg", "handy"]);
const STANDARD_ATTACK_DAMAGE = 5;
const OFFICE_ROOMS = ["Raum 1", "Raum 2", "Raum 3", "Raum 6"];
const OFFICE_ROOM_NAMES = {
  "Raum 1": "First Büro in the Büro",
  "Raum 2": "Offener Bereich",
  "Raum 3": "Pflanzenbüro",
  "Raum 4": "BOSS Büro",
  "Raum 5": "Sabrinas Büro",
  "Raum 6": "Robins Büro",
  "Raum 7": "Hardware",
  "Raum 9 · IT": "IT",
  "Lager und Versand": "Lager",
};

export function officeRoomName(room) {
  return OFFICE_ROOM_NAMES[room] ?? room;
}

const BASE_ACCURACY = {
  katha: [6, 8], samira: [8, 9], angi: [3, 15], rappl: [7, 15],
  david: [10, 12], philip: [4, 13], wuerger: [5, 10], stephan: [5, 11], gabriel: [6, 10],
  micha: [5, 12], robin: [4, 13], finale: [6, 12], hardwareFaul: [8, 9],
  tirsa: [8, 10], kim: [7, 11], victoria: [4, 12], christoph: [5, 11],
  olli: [6, 11], stephie: [5, 12], viktorib: [7, 9], hermann: [9, 8],
  daniel: [7, 12], julian: [6, 9], melissa: [5, 10], sabrina: [6, 10],
};
const ROOM_CLIMATE = {
  Sommer: { "Raum 1": "hitze", "Raum 2": "hitze" },
  Winter: { "Raum 2": "kaelte", "Raum 3": "kaelte", "Raum 4": "kaelte" },
};
const START_MINUTE = 10 * 60 + 45;
const ROUND_MINUTES = 8;
const ROOM_CHANGE_MINUTES = 15;
const LUNCH_START = 12 * 60;
const LUNCH_END = 13 * 60;
const ALARM_END = 15 * 60;
export const MAX_FOCUS = 3;
export const LUNCH_MEALS = {
  bowl: { name: "Bowl", heal: 6 },
  burrito: { name: "Burrito", heal: 20, missPoints: 20, affectedAttacks: 2, delaysSpecial: true },
  trudie: { name: "Etwas aus Trudie", focus: 2 },
  pizza: { name: "Pizza von L’ostaria", heal: 2, missPoints: -10, affectedAttacks: 1 },
};
const SMOKE_ALARM_ROUNDS = 2;
const ALARM_REACTIONS = {
  micha: { text: "ärgert sich. Da gehört ein Hitzemelder hin.", skip: "Ärger über den Rauchmelder" },
  david: { text: "geht eine rauchen.", skip: "Raucherpause" },
  samira: { text: "geht eine rauchen.", skip: "Raucherpause" },
  sabrina: { text: "muss schon wieder wegen des Alarms anrufen. Rage Mode: +3 Angriffsschaden.", damageBonus: 3 },
};
const ALARM_HEADPHONES = { text: "setzt Kopfhörer auf und kämpft weiter." };
const FOOD = {
  kekse: { heal: 8, fans: ["rappl"] },
  linzerTorte: { heal: 4, fans: ["rappl", "micha"] },
};
const FAUL_JOKE = "Früher war alles besser. Sogar die Zukunft.";
const DAVID_EMERGENCY = "Aua, mein Arm! Ruft den Notarzt!";

export const CHARACTERS = {
  katha: { name: "Katha", voice: "katha", hp: 40, drink: 2,
    special: { name: "Kindergebrüll", damage: 4, missChance: 0.5 } },
  samira: { name: "Samira", voice: "samira-proegler", hp: 39, drink: 6,
    special: { name: "Propellerkappe", damage: 9 } },
  angi: { name: "Angi", voice: "angela-schiemann", hp: 40, drink: 4,
    special: { name: "Blitzreaktion", damage: 5, missChance: 1 } },
  rappl: { name: "Rappl", voice: "dennis-rappl", hp: 40, drink: 4,
    special: { name: "Holzhammer-Methode", damage: 11 } },
  david: { name: "David", voice: "david-blunk", hp: 40, drink: 4,
    special: { name: "Armdrück-Notfall", damage: 12, selfDamage: 3 } },
  philip: { name: "Philip", voice: "philip", hp: 40, drink: 4,
    special: { name: "Im Liegen arbeiten", target: "self", heal: 5, block: 5 } },
};

const OPPONENTS = {
  rappl: { name: "Rappl", hp: 14, attack: 3, reward: "goennrgy",
    abilities: { 2: { label: "Holzhammer-Methode · Holt für einen besonders schweren Schlag aus", damageBonus: 2 } } },
  wuerger: { name: "Würger", hp: 15, attack: 3, reward: "monster" },
  philip: { name: "Philip", hp: 16, attack: 3, reward: "monster",
    abilities: { 1: { label: "Gaming-Reflexe · Arbeitet im Liegen und tippt blitzschnell eine Kombo", damageBonus: 2 } } },
  stephan: { name: "Stephan", hp: 15, attack: 3, reward: "tfg", ranged: true },
  gabriel: { name: "Gabriel", hp: 14, attack: 4, reward: "monster" },
  david: { name: "David", hp: 13, attack: 3, reward: "handy", ranged: true,
    abilities: { 2: { label: "Armdrück-Notfall · Fordert dich zum Armdrücken heraus", ranged: false, recoil: 3 } } },
  angi: { name: "Angi", hp: 14, attack: 3, reward: "handy",
    abilities: { 1: { label: "Blitzreaktion · Weicht einem Teil deines Standardangriffs aus", attackReduction: 2 } } },
  micha: { name: "Micha Heyse", hp: 22, attack: 4, reward: "tfg", ranged: true,
    abilities: { 2: { label: "Admin-Sperre · Handy und TFG sind diese Runde gesperrt", deviceLock: true } } },
  robin: { name: "Robin", hp: 22, attack: 4, reward: "handy",
    abilities: {
      2: { label: "Knockout-Konter · Bestraft einen Standardangriff mit 3 extra Schaden", counterDamage: 3 },
      3: { label: "Lindt-Erpressungsnachricht · Robin öffnet eine fehlgeleitete WhatsApp-Nachricht",
        heavy: true, damage: 36, guardBlock: 32, noCritical: true,
        line: "Die Nachricht zum Lindt-Projekt sollte wohl in einen anderen Chat." },
    } },
  hardwareFaul: { name: "Thomas Faul", hp: 22, attack: 4, reward: "tfg", ranged: true,
    abilities: { 2: { label: "Boomer-Humor · Setzt zu einer vorhersehbaren Pointe an", damageBonus: -3,
      line: FAUL_JOKE } } },
  finale: { name: "Thomas Wagner", hp: 27, attack: 5, ranged: true,
    abilities: { 2: { label: "Heizlüfter auf Anschlag · Eine Hitzewelle rollt durch den Raum",
      damageBonus: 3, guardBlock: 2 } } },
};

// Vorläufige Gegner für den Variantenvergleich der Büroroute.
const ROOM_OPPONENTS = {
  samira: { name: "Samira", hp: 14, attack: 3, reward: "monster" },
  olli: { name: "Olli", hp: 14, attack: 3, reward: "handy" },
  stephie: { name: "Stephie", hp: 13, attack: 3, reward: "goennrgy" },
  viktorib: { name: "ViktoriB", hp: 14, attack: 3, reward: "kekse" },
  katha: { name: "Katha", hp: 14, attack: 3, reward: "handy" },
  tirsa: { name: "Tirsa", hp: 15, attack: 4, reward: "goennrgy" },
  kim: { name: "Kim", hp: 14, attack: 3, reward: "monster" },
  victoria: { name: "VictoriA", hp: 16, attack: 4, reward: "handy" },
  hermann: { name: "Hermann", hp: 14, attack: 3, reward: "kekse" },
  daniel: { name: "Daniel", hp: 15, attack: 4, reward: "tfg", ranged: true },
  julian: { name: "Julian", hp: 15, attack: 3, reward: "monster", ranged: true },
  christoph: { name: "Christoph", hp: 16, attack: 4, reward: "tfg", ranged: true },
  melissa: { name: "Melissa", hp: 15, attack: 4, reward: "handy" },
  sabrina: { name: "Sabrina", hp: 15, attack: 4, reward: "handy", encounterWeight: 1 },
};

const DRINK_REACTIONS = {
  rappl: { goennrgy: { heal: 6 } },
  wuerger: { monster: { heal: 6 }, goennrgy: { damage: 3, interrupt: true } },
  philip: { monster: { damage: 9 }, goennrgy: { damage: 9 } },
  victoria: { monster: { damage: 9 }, goennrgy: { damage: 9 } },
  samira: { monster: { heal: 6 }, goennrgy: { heal: 6 } },
};

const REACTION_LINES = {
  rappl: {
    kekse: { text: "Oh, Kekse! Da nehme ich mir erst mal einen." },
    linzerTorte: { text: "Ist das die Linzer von Würgers Mama? Gib her!" },
  },
  micha: {
    linzerTorte: { text: "Von der Linzer nehme ich gern ein Stück." },
  },
  wuerger: {
    monster: { id: "dennis-toni-wuerger-monster", text: "Ah, Monster! Genau meins." },
    goennrgy: { id: "dennis-toni-wuerger-goennrgy", text: "Gönnrgy? Moment, was ist das denn für ’ne Sorte?" },
  },
};

export function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let bits = Math.imul(state ^ (state >>> 15), state | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(items, random) {
  return items[Math.floor(random() * items.length)];
}

function formatTime(minutes) {
  const hour = Math.floor(minutes / 60) % 24;
  return [hour, minutes % 60].map(value => String(value).padStart(2, "0")).join(":");
}

export function officeRoute(seed, character, branch, { cardCombat = false } = {}) {
  const random = randomSource(seed ^ 0x59d1763c);
  const occupant = ids => {
    const weighted = [].concat(...ids.map(id =>
      Array(ROOM_OPPONENTS[id]?.encounterWeight ?? 2).fill(id)));
    const selected = pick(weighted, random);
    return selected === character ?
      pick(weighted.filter(id => id !== character), randomSource(seed ^ 0x44816f20)) : selected;
  };
  const rooms = [
    occupant(["rappl", "wuerger", "philip", "samira"]),
    occupant(["olli", "stephie", "viktorib", "katha"]),
    occupant(cardCombat ? ["tirsa", "kim", "hermann"] : ["tirsa", "kim", "victoria", "hermann"]),
    "robin",
  ];
  if (branch === "hardware") {
    rooms.push(occupant(cardCombat ? ["christoph", "melissa"] : ["christoph", "melissa", "sabrina"]), "hardwareFaul");
  } else {
    const it = [].concat(...["stephan", "gabriel", "david", "julian"].map(id => Array(3).fill(id)));
    it.push("daniel", "angi");
    const selected = pick(it, random);
    rooms.push(selected === character ?
      pick(it.filter(id => id !== character), randomSource(seed ^ 0x44816f20)) : selected, "micha");
  }
  if (cardCombat) rooms.push(pick(["sabrina", "victoria"].filter(id => id !== character), random));
  return [...rooms, "finale"];
}

function setup(seed, character, branch) {
  const random = randomSource(seed);
  const route = officeRoute(seed, character, branch);
  const startItems = ["monster", "goennrgy", pick([...DEVICES], random), "kekse"];
  const lootItems = Object.keys(ITEM_NAMES).filter(item => !Object.hasOwn(FOOD, item));
  const branchRooms = branch === "hardware" ? ["Lager und Versand", "Hardware"] : ["Raum 9 · IT", "Raum 7"];
  const rooms = [...OFFICE_ROOMS, ...branchRooms, "Raum 4"];
  const encounters = route.map((id, index) => {
    const { reward } = OPPONENTS[id] ?? ROOM_OPPONENTS[id];
    return {
      id,
      room: rooms[index],
      cartons: random() < 0.6 || (branch === "hardware" && ["christoph", "melissa", "sabrina", "hardwareFaul"].includes(id)),
      rewards: reward ? [reward, pick(lootItems.filter(item => item !== reward), random)] : [],
    };
  });
  if (random() < 1 / 3) startItems.push("linzerTorte");
  return {
    startItems,
    encounters,
    weekday: pick(["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"], random),
    forgotTransmitter: random() < 1 / 5,
  };
}

function storeItem(player, item, replace, source) {
  const inventory = player.inventory;
  const device = DEVICES.has(item);
  const sameType = inventory.filter(entry => DEVICES.has(entry.item) === device);
  const full = sameType.length >= (device ? 1 : player.consumableCapacity);
  if (full && !sameType.includes(replace)) throw new Error("Ungültiger Inventartausch");
  if (!full && replace) throw new Error("Im Inventar ist noch Platz");
  if (replace) {
    inventory.splice(inventory.indexOf(replace), 1);
    replace.removed = "getauscht";
  }
  const entry = { id: player.items.length + 1, item, source, uses: 0 };
  inventory.push(entry);
  player.items.push(entry);
}

function damage(target, amount, events, reason) {
  const actual = Math.min(amount, target.hp);
  target.hp -= actual;
  events.push({ type: "damage", target: target.name, amount: actual, reason });
}

function heal(target, amount, events, reason) {
  const actual = Math.min(amount, target.maxHP - target.hp);
  target.hp += actual;
  events.push({ type: "heal", target: target.name, amount: actual, reason });
}

function makeEnemy(id) {
  const enemy = OPPONENTS[id] ?? ROOM_OPPONENTS[id];
  return { ...enemy, id, maxHP: enemy.hp };
}

function baseAccuracy(id, climate, firstAttack) {
  const [miss, critical] = BASE_ACCURACY[id] ?? [7, 10];
  const missReasons = [{ name: "Figurengrundwert", points: miss }];
  const criticalReasons = [{ name: "Figurengrundwert", points: critical }];
  if (firstAttack && climate && id !== "rappl") {
    const cold = climate === "kaelte";
    const sensitive = ["kim", "tirsa", "victoria", "finale"].includes(id);
    const name = cold ? "Kalte Finger" : "Raumhitze";
    missReasons.push({ name, points: cold ? (sensitive ? 15 : 10) : 5 });
    criticalReasons.push({ name, points: cold ? -3 : -2 });
  }
  return { missReasons, criticalReasons };
}

function attackOdds(base, { distraction = 0, distractionName = "Ablenkung", covered = false, noCritical } = {}) {
  const missReasons = [...base.missReasons];
  const criticalReasons = [...base.criticalReasons];
  if (covered) missReasons.push({ name: "Kartondeckung", points: 60 });
  if (distraction === 1) missReasons.push({ name: "Blitzreaktion", points: 100 });
  else if (distraction) {
    missReasons.push({ name: distractionName, points: Math.round(distraction * 100) });
  }
  const sum = reasons => reasons.reduce((total, { points }) => total + points, 0);
  const missChance = distraction === 1 ? 1 : Math.min(95, Math.max(0, sum(missReasons))) / 100;
  const criticalChance = noCritical ? 0 : Math.min(95, Math.max(0, sum(criticalReasons))) / 100;
  if (noCritical) criticalReasons.push({ name: noCritical, points: null });
  return { missChance, criticalChance, missReasons, criticalReasons, criticalBonus: criticalChance > 0 ? 2 : 0 };
}

export function getCharacterStats(id) {
  if (!Object.hasOwn(CHARACTERS, id)) return undefined;
  const { hp, drink, special } = CHARACTERS[id];
  const { missChance, criticalChance } = attackOdds(baseAccuracy(id));
  return {
    hp, drink, attackDamage: STANDARD_ATTACK_DAMAGE, missChance, criticalChance,
    special: { ...special, interruptAgainst: id === "katha" ? OPPONENTS.rappl.name : undefined },
  };
}

function attackRoll(actor, target, attack, events, random) {
  const missRoll = random();
  if (missRoll < attack.missChance) {
    events.push({ type: "miss", actor, target, chance: attack.missChance, roll: missRoll,
      reasons: attack.missReasons });
    return null;
  }
  const critRoll = attack.criticalChance > 0 ? random() : 1;
  if (critRoll < attack.criticalChance) {
    events.push({ type: "critical", actor, target, chance: attack.criticalChance, roll: critRoll,
      reasons: attack.criticalReasons });
    return attack.damage + attack.criticalBonus;
  }
  return attack.damage;
}

function samiraFatigue(id, minutes) {
  if (id !== "samira") return null;
  const chance = minutes >= 17 * 60 + 30 ? 0.2 : 0.05;
  return { chance, reason: `Müdigkeit um ${formatTime(minutes)} Uhr` };
}

function fallsAsleep(figure, fatigue, events, random) {
  if (!fatigue) return false;
  const roll = random();
  if (roll >= fatigue.chance) return false;
  events.push({ type: "skip", target: figure.name, reason: fatigue.reason, chance: fatigue.chance, roll });
  return true;
}

function availableActions(player, enemy, fight, intent, specialDelayed) {
  const actions = [
    { type: "attack", damage: STANDARD_ATTACK_DAMAGE + fight.counter },
    { type: "guard" },
  ];
  if (fight.cartons) actions.push({ type: "cover" });
  if (fight.special && !specialDelayed) actions.push({ type: "special", ...player.special });
  if (fight.focus >= 2) actions.push({ ...actions[0], focusCost: 2, block: 3 });
  for (const entry of player.inventory) {
    const { id, item } = entry;
    if ((item === "tfg" && fight.deviceUsed) || (item === "handy" && player.phoneUsed)) continue;
    if (DEVICES.has(item)) {
      if (!intent.deviceLock) actions.push({ type: "item", id, item, target: "enemy" });
    } else {
      const food = FOOD[item];
      actions.push({ type: "item", id, item, target: "self", heal: food?.heal ?? player.drink });
      if (!food) {
        actions.push({ type: "item", id, item, target: "enemy", ...DRINK_REACTIONS[enemy.id]?.[item] });
      } else if (food.fans.includes(enemy.id)) {
        actions.push({ type: "item", id, item, target: "enemy", interrupt: true });
      }
    }
  }
  return actions;
}

function useItem(action, player, enemy, fight, events) {
  const entry = player.inventory.find(item => item.id === action.id);
  entry.uses++;
  events.push({ type: "item", id: entry.id, item: entry.item, target: action.target });
  const line = action.target === "enemy" ? REACTION_LINES[enemy.id]?.[entry.item] : undefined;
  if (line) events.push({ type: "reaction", speaker: enemy.name, ...line });
  if (entry.item === "tfg") {
    fight.deviceUsed = true;
    return;
  }
  if (entry.item === "handy") {
    player.phoneUsed = true;
    return;
  }
  player.inventory.splice(player.inventory.indexOf(entry), 1);
  entry.removed = "verbraucht";
  const target = action.target === "self" ? player : enemy;
  if (action.heal) heal(target, action.heal, events, entry.item);
  if (action.damage) damage(target, action.damage, events, entry.item);
}

function attackDamage(action, intent) {
  const reduction = action.type === "attack" ? intent.attackReduction ?? 0 : 0;
  const boost = action.type === "attack" ? intent.attackBoost ?? 0 : 0;
  return Math.max(0, (action.damage ?? 0) - reduction + boost);
}

function playerTurn(action, player, enemy, intent, fight, events, accuracy, random) {
  switch (action.type) {
    case "attack": {
      fight.counter = 0;
      if (action.focusCost) {
        fight.focus -= action.focusCost;
        events.push({ type: "focus", change: -action.focusCost, reason: "Fokussierter Angriff" });
      }
      const hit = attackRoll(player.name, enemy.name, { ...attackOdds(accuracy),
        damage: attackDamage(action, intent) }, events, random);
      fight.playerAttacks++;
      if (hit !== null) damage(enemy, hit, events, "Standardangriff");
      break;
    }
    case "special":
      fight.special = false;
      if (action.line) events.push({ type: "reaction", speaker: player.name, text: action.line });
      if (action.damage) {
        const hit = attackRoll(player.name, enemy.name, { ...attackOdds(accuracy), damage: action.damage },
          events, random);
        fight.playerAttacks++;
        if (hit !== null) damage(enemy, hit, events, action.name);
      }
      if (action.heal) heal(player, action.heal, events, action.name);
      if (action.selfDamage) {
        events.push({ type: "reaction", speaker: player.name, text: DAVID_EMERGENCY });
        damage(player, action.selfDamage, events, "Beim Armdrücken verletzt");
      }
      break;
    case "item":
      useItem(action, player, enemy, fight, events);
      break;
  }
}

function actionResponse(action, character, enemy, opening) {
  if (opening) return { interrupt: true };
  if (action.type === "guard") return { guard: true };
  if (action.type === "cover") return { cover: true };
  if (action.item === "tfg") return { missChance: 0.75, distractionName: "TFG-Spulenfiepen" };
  const kathaInterruptsRappl = action.type === "special" && character === "katha" && enemy === "rappl";
  return {
    interrupt: action.item === "handy" || action.interrupt || kathaInterruptsRappl,
    missChance: action.missChance,
    distractionName: action.name,
    block: action.block,
    standardAttack: action.type === "attack",
  };
}

function attackImpact(attack, intent, response, accuracy) {
  const covered = response.cover && intent.ranged;
  const damage = intent.damage ?? attack + (intent.heavy ? 4 : 0) + (intent.damageBonus ?? 0);
  const counter = response.standardAttack ? intent.counterDamage ?? 0 : 0;
  const block = response.guard ? intent.guardBlock ?? (intent.heavy ? 5 : 3) : response.block ?? 0;
  return {
    damage: Math.max(0, damage + counter - block + (intent.damageAdjustment ?? 0)),
    ...attackOdds(accuracy, { covered, distraction: response.missChance, distractionName: response.distractionName,
      noCritical: covered ? "Kartondeckung" : block && !response.standardAttack ? "Abwehr" : intent.noCritical ? "Art des Angriffs" : null }),
    counterBonus: response.guard && intent.heavy ? 2 : 0,
  };
}

export function previewAction(step, action = {}) {
  const response = actionResponse(action, step.character, step.stage, step.opening || Boolean(step.intent.skipReason));
  const dealtDamage = Math.min(step.enemyHP, attackDamage(action, step.intent));
  const outgoing = action.type === "attack" || (action.type === "special" && action.damage) ?
    attackOdds(step.playerAccuracy ?? baseAccuracy(step.character)) : null;
  const missingHP = action.target === "self" ? step.playerMaxHP - step.playerHP : step.enemyMaxHP - step.enemyHP;
  const restored = Math.min(missingHP, action.heal ?? 0);
  const defeated = dealtDamage === step.enemyHP;
  const selfDamage = Math.min(step.playerHP, action.selfDamage ?? 0);
  const playerDefeated = selfDamage === step.playerHP;
  const recoil = defeated || playerDefeated || response.interrupt || response.missChance === 1 ?
    0 : Math.min(step.enemyHP - dealtDamage, step.intent.recoil ?? 0);
  const incoming = attackImpact(step.enemyAttack, step.intent, response, step.enemyAccuracy ?? baseAccuracy(step.stage));
  const remaining = step.playerHP + (action.target === "self" ? restored : 0) - selfDamage;
  const fatalHit = !defeated && !playerDefeated && !response.interrupt &&
    incoming.missChance < 1 && incoming.damage >= remaining;
  return {
    dealtDamage,
    outgoing,
    heal: restored,
    defeated,
    guaranteedDefeat: defeated && !outgoing && !step.playerFatigue,
    selfDamage,
    playerDefeated,
    recoil,
    fatalHit,
    interrupted: Boolean(response.interrupt),
    incoming,
  };
}

function enemyTurn(enemy, player, intent, response, fight, events, accuracy, fatigue, random) {
  if (enemy.hp === 0) return "besiegt";
  if (player.hp === 0) return "abgebrochen";
  if (intent.skipReason || response.interrupt) {
    events.push({ type: "skip", target: enemy.name, reason: intent.skipReason });
    return "ausgesetzt";
  }
  if (fallsAsleep(enemy, fatigue, events, random)) return "ausgesetzt";
  const attack = attackImpact(enemy.attack, intent, response, accuracy);
  const hit = attackRoll(enemy.name, player.name, attack, events, random);
  fight.enemyAttacked = true;
  if (hit === null) return "verfehlt";
  if (attack.counterBonus) {
    fight.counter = attack.counterBonus;
    if (fight.focus < MAX_FOCUS) {
      fight.focus++;
      events.push({ type: "focus", change: 1, reason: "Schweren Angriff abgewehrt" });
    }
  }
  if (intent.line) events.push({ type: "reaction", speaker: enemy.name, text: intent.line });
  damage(player, hit, events, intent.label);
  if (intent.recoil) {
    events.push({ type: "reaction", speaker: enemy.name, text: DAVID_EMERGENCY });
    damage(enemy, intent.recoil, events, "Beim Armdrücken verletzt");
  }
  return "getroffen";
}

function* combat(encounter, player, random, lunchDish, kitchenEffect, clock, season) {
  const enemy = makeEnemy(encounter.id);
  const meal = LUNCH_MEALS[lunchDish];
  const fight = { cartons: encounter.cartons, special: true, deviceUsed: false, counter: 0,
    playerAttacks: 0, focus: meal?.focus ?? 0 };
  const rounds = [];
  const climate = ROOM_CLIMATE[season][encounter.room];
  const playerAlarm = ALARM_REACTIONS[player.id] ?? ALARM_HEADPHONES;
  const enemyAlarm = ALARM_REACTIONS[enemy.id] ?? ALARM_HEADPHONES;
  let smokeAlarm;
  while (player.hp > 0 && enemy.hp > 0) {
    const number = rounds.length + 1;
    if (number > 100) throw new Error(`Kein Kampfausgang gegen ${enemy.name} nach 100 Runden`);
    const time = formatTime(clock.minutes);
    const playerFatigue = samiraFatigue(player.id, clock.minutes);
    const enemyFatigue = samiraFatigue(enemy.id, clock.minutes);
    const alarmStarted = number > 1 && clock.alarmAt !== null &&
      clock.minutes >= clock.alarmAt && clock.minutes < ALARM_END;
    if (alarmStarted) {
      smokeAlarm = { round: number, time, duration: SMOKE_ALARM_ROUNDS };
      clock.alarmAt = null;
    }
    const alarmActive = smokeAlarm && number < smokeAlarm.round + smokeAlarm.duration;
    const alarm = alarmActive ? {
      started: alarmStarted,
      siggiBlocked: true,
      roundsLeft: smokeAlarm.round + smokeAlarm.duration - number,
      reactions: [
        { target: player.name, text: playerAlarm.text },
        { target: enemy.name, text: enemyAlarm.text },
      ],
    } : undefined;
    const playerSkip = alarmStarted ? playerAlarm.skip : undefined;
    const enemySkip = alarmStarted ? enemyAlarm.skip : undefined;
    const heavy = !enemySkip && number % 3 === 2;
    const ability = enemySkip ? undefined : enemy.abilities?.[number];
    const intent = { heavy, ranged: heavy && Boolean(enemy.ranged),
      label: heavy ? (enemy.ranged ? "Bereitet einen Fernangriff vor" : "Holt aus") : "Greift an", ...ability };
    if (enemySkip) {
      intent.label = enemySkip;
      intent.skipReason = enemySkip;
    }
    if (alarmActive && enemyAlarm.damageBonus) {
      intent.damageBonus = (intent.damageBonus ?? 0) + enemyAlarm.damageBonus;
      intent.label = `Rage Mode · ${intent.label}`;
    }
    if (number === 1 && kitchenEffect === "erfrischt") intent.damageAdjustment = -2;
    if (number === 1 && kitchenEffect === "schuhsohle") intent.attackReduction = (intent.attackReduction ?? 0) + 2;
    if (number === 1 && kitchenEffect === "wach") intent.attackBoost = 2;
    const opening = lunchDish === "bowl" && player.id === "katha" && number === 1;
    const specialDelayed = Boolean(meal?.delaysSpecial && number === 1);
    const actions = playerSkip ? [{ type: "wait", reason: playerSkip }] :
      availableActions(player, enemy, fight, intent, specialDelayed);
    const playerAccuracy = baseAccuracy(player.id, climate, fight.playerAttacks === 0);
    if (meal?.affectedAttacks > fight.playerAttacks) {
      playerAccuracy.missReasons.push({ name: meal.name, points: meal.missPoints });
    }
    const enemyAccuracy = baseAccuracy(enemy.id, climate, !fight.enemyAttacked);
    const choice = yield {
      type: "action", name: enemy.name, character: player.id, characterName: player.name, inventory: player.inventory,
      room: encounter.room, kitchenEffect: number === 1 ? kitchenEffect : undefined,
      round: number, previous: rounds.at(-1), enemyMaxHP: enemy.maxHP,
      stage: encounter.id, playerHP: player.hp, playerMaxHP: player.maxHP,
      enemyHP: enemy.hp, enemyAttack: enemy.attack, intent, actions, opening, alarm, focus: fight.focus, specialDelayed,
      time, season, climate, playerFatigue, enemyFatigue, playerAccuracy, enemyAccuracy,
    };
    const action = actions[choice];
    if (!action) throw new Error("Ungültige Kampfaktion");
    const events = [];
    const before = { player: player.hp, enemy: enemy.hp };
    if (opening) events.push({ type: "ability", actor: player.name, name: "Die Katha machen" });
    if (alarmStarted) {
      events.push({ type: "smokeAlarm", duration: smokeAlarm.duration,
        reactions: alarm.reactions, siggiBlocked: alarm.siggiBlocked });
    }
    if (playerSkip) events.push({ type: "skip", target: player.name, reason: playerSkip });
    const playerSkipped = Boolean(playerSkip) || fallsAsleep(player, playerFatigue, events, random);
    if (!playerSkipped) playerTurn(action, player, enemy, intent, fight, events, playerAccuracy, random);
    const response = actionResponse(playerSkipped ? {} : action, player.id, enemy.id, opening);
    const outcome = enemyTurn(enemy, player, intent, response, fight, events, enemyAccuracy, enemyFatigue, random);
    rounds.push({ number, time, intent, action, before, after: { player: player.hp, enemy: enemy.hp },
      playerSkipped, outcome, events });
    clock.minutes += ROUND_MINUTES;
  }
  return { id: enemy.id, name: enemy.name, room: encounter.room, cartons: fight.cartons,
    won: enemy.hp === 0 && player.hp > 0, rounds, endTime: formatTime(clock.minutes), ...(smokeAlarm && { smokeAlarm }) };
}

export function* playRun(seed, { recovery = 5, controllerName = "manuell", experiment = {} } = {}) {
  const { branch = pick(["it", "hardware"], randomSource(seed ^ 0x972d4fa1)),
    kitchen = "choice", consumableCapacity = 2 } = experiment;
  const { weekday, startItems, forgotTransmitter, encounters: initialEncounters } =
    setup(seed, undefined, branch);
  const season = pick(["Sommer", "Winter"], randomSource(seed ^ 0xcc0af772));
  const time = formatTime(START_MINUTE);
  const { character, item } = yield {
    type: "start", time, weekday, season, forgotTransmitter, characters: Object.keys(CHARACTERS), items: startItems,
  };
  if (!Object.hasOwn(CHARACTERS, character) || !startItems.includes(item)) throw new Error("Ungültige Startwahl");
  const encounters = initialEncounters.some(encounter => encounter.id === character) ?
    setup(seed, character, branch).encounters : initialEncounters;
  const eventRandom = randomSource(seed ^ 0xba19368f);
  const alarmAt = eventRandom() < 1 / 6 ? LUNCH_START + Math.floor(eventRandom() * (ALARM_END - LUNCH_START)) : null;
  const clock = { minutes: START_MINUTE, alarmAt };
  const player = { ...CHARACTERS[character], id: character, maxHP: CHARACTERS[character].hp,
    inventory: [], items: [], phoneUsed: false, consumableCapacity };
  const random = randomSource(seed ^ 0xa1152026);
  const kitchenRandom = randomSource(seed ^ 0x0d73fe6b);
  const lunchRandom = randomSource(seed ^ 0x1e73704a);
  const source = { kekse: "trudie", linzerTorte: "wuerger" }[item] ?? "start";
  storeItem(player, item, undefined, source);
  const fights = [];
  let lunchOffered = false;
  let lunchDish;
  let kitchenEffect;
  for (const [index, encounter] of encounters.entries()) {
    const fight = yield* combat(encounter, player, random, lunchDish, kitchenEffect, clock, season);
    lunchDish = undefined;
    kitchenEffect = undefined;
    fights.push(fight);
    if (!fight.won) break;
    if (encounter.rewards.length === 0) continue;
    const hpBefore = player.hp;
    player.hp = Math.min(player.maxHP, player.hp + recovery);
    fight.recovery = { before: hpBefore, after: player.hp };
    let options = encounter.rewards;
    const nextEncounter = encounters[index + 1];
    const next = nextEncounter?.id;
    const nextOpponent = (OPPONENTS[next] ?? ROOM_OPPONENTS[next])?.name;
    const context = { stage: encounter.id, next, nextOpponent, nextRoom: nextEncounter?.room, time: fight.endTime,
      inventory: player.inventory.map(entry => ({ ...entry })), hp: player.hp, maxHP: player.maxHP,
      phoneUsed: player.phoneUsed };
    if (encounter.id === "robin") {
      fight.branch = branch;
      yield { type: "routeEvent", ...context, fight, branch };
    }
    if (consumableCapacity !== 2) context.consumableCapacity = consumableCapacity;
    if (kitchen && index < 3) {
      const badRoll = kitchenRandom();
      const snack = pick(Object.keys(FOOD), kitchenRandom);
      const risk = kitchen === "risk" || kitchen === "choice";
      const stop = yield { type: "kitchen", ...context, options, fight, risk };
      if (stop === "trudie") {
        const cold = risk && badRoll < 0.25;
        const loss = cold ? Math.min(3, player.hp - 1) : 0;
        player.hp -= loss;
        options = cold ? [] : [snack];
        fight.kitchen = { stop, outcome: cold ? "erfrierungen" : snack, loss };
      }
      if (stop === "schrank") {
        kitchenEffect = kitchen === "risk" && badRoll < 0.25 ? "schuhsohle" : "erfrischt";
        if (kitchen === "choice") {
          const drinkChoice = yield { type: "drink", ...context };
          if (drinkChoice === "ueberraschung") kitchenEffect = badRoll < 0.25 ? "schuhsohle" : "wach";
          else if (drinkChoice !== "wasser") throw new Error("Unbekannte Getränkewahl");
        }
        const drinks = { erfrischt: "Kühles Wasser", wach: "Zuckerfreies Koffeingetränk",
          schuhsohle: "More Zitrone – schmeckt nach Schuhsohle" };
        const drink = drinks[kitchenEffect];
        fight.kitchen = { stop, outcome: kitchenEffect, drink };
        options = [];
      }
      if (!fight.kitchen) fight.kitchen = { stop: "beute" };
      if (kitchen === "choice" && options.length === 0) {
        yield { type: "kitchenResult", ...context, hp: player.hp, kitchen: fight.kitchen };
      }
    }
    const selection = options.length > 0 ?
      yield { type: "reward", ...context, hp: player.hp, options, fight } : null;
    if (selection) {
      if (!options.includes(selection.item)) throw new Error("Ungültiger Beutefund");
      const removed = player.inventory.find(entry => entry.id === selection.replace);
      if (selection.replace !== undefined && !removed) throw new Error("Unbekannter Inventargegenstand");
      storeItem(player, selection.item, removed, fight.kitchen?.stop === "trudie" ? "trudie" : encounter.id);
    }
    fight.reward = { options, selection, nextOpponent, inventory: player.inventory.map(entry => entry.id) };
    if (!lunchOffered && clock.minutes >= LUNCH_START && clock.minutes < LUNCH_END) {
      lunchOffered = true;
      const dish = pick(Object.keys(LUNCH_MEALS), lunchRandom);
      const meal = LUNCH_MEALS[dish];
      const before = player.hp;
      const portion = Math.min(meal.heal ?? 0, player.maxHP - before);
      const kathaFirst = dish === "bowl" && player.id === "katha";
      const ate = (yield { type: "lunch", time: fight.endTime, dish, meal,
        hp: before, maxHP: player.maxHP, portion, kathaFirst }) === true;
      if (ate) {
        player.hp += portion;
        lunchDish = dish;
      }
      fight.lunch = { dish, ate, before, after: player.hp };
      if (ate && kathaFirst) fight.lunch.kathaFirst = true;
    }
    if (weekday === "Donnerstag" && encounter.id === "micha") {
      yield { type: "burgerVisit" };
      fight.burgerVisit = true;
    }
    if (nextEncounter && encounter.room !== nextEncounter.room) clock.minutes += ROOM_CHANGE_MINUTES;
  }
  const won = fights.at(-1).id === "finale" && player.hp > 0;
  const highlights = fights.flatMap(fight => fight.rounds
    .filter(round => round.events.some(event => ["item", "skip", "critical", "reaction", "ability", "smokeAlarm", "focus"].includes(event.type)))
    .map(round => ({ opponent: fight.name, round: round.number, time: round.time,
      events: round.events }))).slice(-8);
  return {
    rules: 17, seed, branch, controller: controllerName, recovery,
    start: { time, weekday, season, forgotTransmitter, offered: startItems, character, item },
    route: encounters.map(encounter => encounter.id),
    summary: { won, endTime: formatTime(clock.minutes), remainingHP: player.hp, defeated: fights.filter(fight => fight.won).map(fight => fight.name),
      lostTo: won ? null : fights.at(-1).name, itemUses: player.items.filter(entry => entry.uses).map(entry => ({
        item: entry.item, uses: entry.uses,
      })), highlights },
    items: player.items, fights,
  };
}

export function simulateRun(seed, controller, settings = {}) {
  const game = playRun(seed, { ...settings, controllerName: controller.name });
  const choose = { start: "chooseStart", action: "chooseAction", reward: "chooseReward", lunch: "chooseLunch",
    kitchen: "chooseKitchen", drink: "chooseDrink" };
  const defaults = { kitchen: "beute", drink: "wasser" };
  let step = game.next();
  while (!step.done) {
    if (["burgerVisit", "kitchenResult", "routeEvent"].includes(step.value.type)) {
      step = game.next();
      continue;
    }
    const { type } = step.value;
    const method = controller[choose[type]];
    const choice = method ? method.call(controller, step.value) : defaults[type];
    step = game.next(choice);
  }
  return step.value;
}
