import { officeRoute, randomSource } from "./kampf.mjs";
import { startingTalentBranch, talentEffects, updateTalents } from "./spielertalente.mjs?v=2";
import { aboCardFor, BOSSES, CARD_ITEMS, CARTON_COVER, CONSUMABLES, FIGURES, ITEMS, MEALS, PLAYABLE, START_CARDS, START_ITEMS, groupEffects } from "./spielwerte.mjs?v=21";

export const MAX_FOCUS = 5;
export const INVENTORY_SIZE = 4;
export const CRITICAL_DAMAGE_BONUS = 30;

export function criticalDamage(damage) {
  return Math.round(damage * (100 + CRITICAL_DAMAGE_BONUS) / 100);
}
const ROOMS = {
  it: ["Raum 1", "Raum 2", "Raum 3", "Raum 6", "Raum 9 · IT", "Raum 7", "Raum 4"],
  hardware: ["Raum 1", "Raum 2", "Raum 3", "Raum 6", "Lager und Versand", "Hardware", "Raum 4"],
};
const BRANCH_NAMES = { it: "IT", hardware: "Lager" };
const CARD_ENCOUNTER_BALANCE = [
  { scale: 0.55, miss: 10, critical: -7 },
  { scale: 0.65, miss: 7, critical: -5 },
  { scale: 0.78, miss: 4, critical: -3 },
  { scale: 1, miss: 0, critical: 0 },
  { scale: 0.9, miss: 2, critical: -2 },
  { scale: 1.05, miss: -1, critical: 2 },
  { scale: 1.1, miss: -2, critical: 3 },
  { scale: 1.15, miss: -3, critical: 5 },
];
const CLIMATE = {
  Sommer: { "Raum 1": "Hitze", "Raum 2": "Hitze", "Raum 7": "Hitze" },
  Winter: { "Raum 2": "Kälte", "Raum 3": "Kälte", "Raum 4": "Kälte", "Lager und Versand": "Kälte" },
};

const limit = (value, min, max) => Math.min(max, Math.max(min, value));
const pick = (items, random) => items[Math.floor(random() * items.length)];
const roll = random => Math.floor(random() * 100);
const copyState = state => typeof structuredClone === "function" ?
  structuredClone(state) : JSON.parse(JSON.stringify(state));
const clock = (stage, useCards) => {
  // Sabrinas Büro teilt die letzte Etappe des Bürowegs in zwei Kämpfe.
  const progress = useCards && stage > 6 ? 6 + (stage - 6) / 2 : stage;
  const minutes = 540 + Math.round(540 * progress / 7);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

function itemOptions(state, locked) {
  const canUse = id => id !== "karton" || state.cartons < CARTON_COVER.max;
  const options = state.inventory.map((id, index) => ({ id, index }))
    .filter(option => canUse(option.id));
  if (!locked && !state.gearUsed && ITEMS[state.gear]?.effect && canUse(state.gear)) {
    options.push({ id: state.gear, index: "gear" });
  }
  return options;
}

function actionPower(action, traits, modifiers) {
  if (action.type === "special") return action.special.damage ?? 0;
  if (action.type !== "attack") return 0;
  return Math.max(1, traits.attack + (modifiers.attack ?? 0) + Number(action.boost));
}

function chanceSheet(actor, opponent, action, opposingAction, own, other, climate, opening, ownItem, otherItem, items) {
  const figure = FIGURES[actor.id];
  const traits = actor.baseStats ? { ...figure, ...actor.baseStats } : figure;
  const opponentTraits = FIGURES[opponent.id];
  const passive = items[actor.gear]?.passive ?? {};
  const { stats: talents } = talentEffects(actor.id, actor.talents);
  const group = groupEffects(traits.group, opponentTraits.group);
  const groupGuard = items === CARD_ITEMS ? group.guard : undefined;
  const passiveFactors = key => [[passive[key], "Ausrüstung"]];
  const activeFactors = (effect, item, key, label) => [[(effect[key] ?? 0) - (item[key] ?? 0), label], [item[key], "Gewählter Gegenstand"]];
  const attackMiss = [
    [traits.miss, "Grundwert"], [talents.miss, "Talente"], ...passiveFactors("miss"), ...activeFactors(own, ownItem, "miss", "Aktiver Effekt"),
    ...activeFactors(other, otherItem, "enemyMiss", "Gegnerischer Effekt"), [opposingAction.special?.miss, "Gegnerische Spezialattacke"],
    [opponent.cartons * CARTON_COVER.missPerCarton, "Kartondeckung"], [opening?.miss, "Auftakt"],
    [climate === "Kälte" ? 6 : 0, "Kälte"],
    group.miss ?? [],
  ];
  const criticalFactors = [
    [traits.critical, "Grundwert"], [talents.critical, "Talente"], ...passiveFactors("critical"), [action.special?.critical, "Spezialattacke"],
    group.critical ?? [],
  ];
  const parryFactors = items === ITEMS ? [
    [traits.parry, "Grundwert"], ...passiveFactors("parry"), ...activeFactors(own, ownItem, "parry", "Aktiver Effekt"),
    [traits.group === "project" && opponentTraits.group === "art" ? 8 : 0, "Projektleitungs-Vorteil"],
  ] : [];
  const total = factors => factors.reduce((sum, [value]) => sum + (value ?? 0), 0);
  const fail = traits.fail;
  const parry = limit(total(parryFactors), 0, 100 - fail);
  const miss = limit(total(attackMiss), 0, 95);
  const critical = limit(total(criticalFactors), 0, 100 - miss);
  const block = Math.max(0, traits.guard + talents.guard + (passive.block ?? 0) + (own.block ?? 0) -
    Number(climate === "Hitze") + Number(action.type === "guard" && action.boost) + (groupGuard?.[0] ?? 0));
  const attackModifiers = {
    attack: talents.attack + (own.attack ?? 0) + (passive.attack ?? 0) - (actor.attackPenalty ?? 0),
  };
  const damage = actionPower(action, traits, attackModifiers);
  const cartonProtection = actor.cartons === CARTON_COVER.max ? CARTON_COVER.fullProtection : 0;
  return {
    miss, critical, hit: 100 - miss - critical, block,
    ...(items === ITEMS ? { fail, parry, guard: 100 - fail - parry } : {
      base: { attack: traits.attack, guard: traits.guard, miss: traits.miss, critical: traits.critical },
      standardAttack: actionPower({ type: "attack" }, traits, attackModifiers),
    }),
    damage, cartonProtection,
    influences: { miss: attackMiss.filter(([value]) => value), critical: criticalFactors.filter(([value]) => value),
      parry: parryFactors.filter(([value]) => value),
      attack: [[traits.attack, "Grundwert"], [talents.attack, "Talente"], ...passiveFactors("attack"), ...activeFactors(own, ownItem, "attack", "Aktiver Effekt"), [-(actor.attackPenalty ?? 0), "Angriffsmalus"], [Number(action.boost), "Fokus"]].filter(([value]) => value),
      block: [[traits.guard, "Grundwert"], [talents.guard, "Talente"], ...passiveFactors("block"), ...activeFactors(own, ownItem, "block", "Aktiver Effekt"), [climate === "Hitze" ? -1 : 0, "Hitze"], [Number(action.type === "guard" && action.boost), "Fokus"], groupGuard ?? []].filter(([value]) => value) },
  };
}

function effectivePlayer(player, selection, items) {
  const effect = items[selection?.id]?.effect ?? {};
  return {
    ...player,
    ...(items === ITEMS ? { focus: limit(player.focus + (effect.focus ?? 0), 0, MAX_FOCUS) } : {}),
    cartons: player.cartons + (effect.carton ?? 0),
  };
}

function mergeEffects(active, itemEffect) {
  const merged = { ...active };
  for (const [effect, value] of Object.entries(itemEffect ?? {})) {
    merged[effect] = typeof value === "number" ? (merged[effect] ?? 0) + value : value;
  }
  return merged;
}

export function roundPreview(step, command = {}, items = ITEMS) {
  const selection = step.options.find(option => option.index === command.item);
  const player = effectivePlayer(step.player, selection, items);
  const enemy = effectivePlayer(step.enemy, step.intent.item, items);
  const type = ["attack", "guard", "special"].includes(command.type) ? command.type : "attack";
  const boost = items === ITEMS && type !== "special" && !!command.boost && player.focus >= 1;
  const action = { type, boost, special: type === "special" ? FIGURES[player.id].specials[player.special] : undefined };
  const ownItem = items[selection?.id]?.effect ?? {};
  const otherItem = items[step.intent.item?.id]?.effect ?? {};
  const own = mergeEffects(step.player.active, ownItem);
  const other = mergeEffects(step.enemy.active, otherItem);
  const enemyAction = step.intent.action;
  return {
    action, enemyAction, selection, player, enemy, own, other,
    allowed: type !== "special" || player.focus >= action.special.cost,
    outgoing: chanceSheet(player, enemy, action, enemyAction, own, other, step.climate, step.opening, ownItem, otherItem, items),
    incoming: chanceSheet(enemy, player, enemyAction, action, other, own, step.climate, undefined, otherItem, ownItem, items),
  };
}

function visitHealing(command) {
  const amount = command.visitHealing;
  return Number.isInteger(amount) && amount >= 1 && amount <= 4 ? amount : 0;
}

export function officeCardPreview(step, command = {}) {
  const attack = command.phase === "attack";
  const fits = (move, attacking) => attacking || !move.damage || move.guard || move.heal || move.miss || move.lock;
  const enemySpecial = step.intent.action.special;
  const enemyAction = enemySpecial && fits(enemySpecial, !attack) ? step.intent.action
    : { type: attack ? "guard" : "attack", boost: false };
  const selection = itemOptions(step.player, enemyAction.special?.lock);
  const cardStep = { ...step, options: selection, intent: { ...step.intent, action: enemyAction } };
  const plan = roundPreview(cardStep, { item: command.item, type: attack ? "attack" : "guard" }, CARD_ITEMS);
  const profile = (sheet, action, effects, attacking) => {
    const protection = [
      [sheet.cartonProtection, "Kartondeckung"],
      [action.special?.guard ?? 0, action.special?.name],
      [effects.guard ?? 0, "Aktiver Schutz"],
    ].filter(([value]) => value);
    return {
      attack: sheet.damage, guard: sheet.block, standardAttack: sheet.standardAttack,
      base: sheet.base,
      miss: sheet.miss, critical: sheet.critical,
      protection: protection.reduce((sum, [value]) => sum + value, 0),
      influences: {
        attack: attacking && action.special ? [[sheet.damage - sheet.base.attack, action.special.name]] : sheet.influences.attack,
        guard: [...sheet.influences.block, ...protection],
        miss: sheet.influences.miss,
        critical: sheet.influences.critical,
      },
    };
  };
  const hpAfter = (actor, chosenItem, action, healing = 0) =>
    Math.min(actor.maxHP, actor.hp + healing + (CARD_ITEMS[chosenItem?.id]?.effect?.heal ?? 0) + (action.special?.heal ?? 0));
  return {
    plan, options: selection,
    talent: talentEffects(step.player.id, step.player.talents).ability,
    player: profile(plan.outgoing, plan.action, plan.own, attack),
    robin: profile(plan.incoming, plan.enemyAction, plan.other, !attack),
    playerHP: hpAfter(step.player, plan.selection, plan.action, visitHealing(command)),
    enemyHP: hpAfter(step.enemy, step.intent.item, plan.enemyAction),
  };
}

function cardStrikes(player, enemy, command, plan) {
  const attack = command.phase === "attack";
  const attacker = attack ? player : enemy;
  const defender = attack ? enemy : player;
  const action = attack ? plan.action : plan.enemyAction;
  const result = command.cards ?? {};
  const damage = Number.isFinite(result.damage) ? limit(result.damage, 0, defender.hp) : 0;
  const strike = {
    attacker: attacker.id, defender: defender.id, attackRoll: result.attackRoll ?? null,
    miss: !!result.miss && !damage, critical: !!result.critical, damage,
    recoil: result.attack > 0 ? action.special?.recoil ?? 0 : 0,
  };
  const idle = { attacker: defender.id, defender: attacker.id, attackRoll: null,
    miss: false, critical: false, damage: 0, recoil: 0 };
  return attack ? [strike, idle] : [idle, strike];
}

function applyHeal(actor, amount) {
  actor.hp = Math.min(actor.maxHP, actor.hp + (amount ?? 0));
}

function useItem(actor, selection, effect, round, notes) {
  if (!selection) return;
  if (selection.index === "gear") actor.gearUsed = true;
  else actor.inventory.splice(selection.index, 1);
  applyHeal(actor, effect.heal);
  if (effect.delayedHeal) actor.pending.push({ round: round + 2, heal: effect.delayedHeal });
  actor.next = { ...actor.next, ...effect.later };
  notes.push(`${FIGURES[actor.id].name} nutzt ${ITEMS[selection.id].name}.`);
}

function intentFor(enemy, round, random, useCards) {
  const boss = BOSSES[enemy.id];
  const specials = FIGURES[enemy.id].specials;
  const item = boss && round >= 2 && !enemy.gearUsed ? { id: enemy.gear, index: "gear" } : undefined;
  const index = boss?.schedule[round] ?? 0;
  const special = specials[index];
  const scheduled = boss?.schedule[round] !== undefined;
  const useSpecial = useCards ? scheduled : (scheduled || round % 3 === 0) &&
    limit(enemy.focus + (ITEMS[item?.id]?.effect?.focus ?? 0), 0, MAX_FOCUS) >= special.cost;
  if (useSpecial) {
    return { action: { type: "special", special, boost: false }, item };
  }
  return { action: { type: round % 4 === 0 || random() < 0.12 ? "guard" : "attack", boost: false }, item };
}

function strike(attacker, defender, attack, defend, odds, defense, effects, random) {
  const attackRoll = odds.damage ? roll(random) : null;
  const defenseRoll = attackRoll !== null && defend.type === "guard" ? roll(random) : null;
  const miss = attackRoll !== null && attackRoll < odds.miss;
  const critical = attackRoll !== null && !miss && attackRoll < odds.miss + odds.critical;
  const guarded = defenseRoll !== null && defenseRoll >= defense.fail;
  const parried = guarded && !miss && defenseRoll < defense.fail + defense.parry;
  const protection = defense.cartonProtection + (guarded ? defense.block : 0) + (parried ? 2 : 0)
    + (defend.special?.guard ?? 0) + (effects.guard ?? 0);
  const attackValue = miss ? 0 : critical ? criticalDamage(odds.damage) : odds.damage;
  const damage = attackValue ? Math.max(0, attackValue - protection) : 0;
  const focus = effects.noGuardFocus ? 0 : parried ? 3 : guarded ? 1 : 0;
  return { attacker: attacker.id, defender: defender.id, attackRoll, defenseRoll, miss, critical, guarded, parried,
    damage, attackValue, protection, focus, recoil: attackRoll !== null && !miss ? attack.special?.recoil ?? 0 : 0 };
}

function activatePending(actor, round, notes) {
  actor.active = actor.next;
  actor.next = {};
  for (const effect of actor.pending.filter(entry => entry.round === round)) {
    const before = actor.hp;
    applyHeal(actor, effect.heal);
    notes.push(`Pausensnack wirkt. +${actor.hp - before} LP für ${FIGURES[actor.id].name}.`);
  }
  actor.pending = actor.pending.filter(entry => entry.round > round);
}

function randomCombatEvent(player, enemy, random, useCards) {
  const event = roll(random) % 4;
  if (useCards && event !== 0) return;
  switch (event) {
    case 0:
      player.active.miss = (player.active.miss ?? 0) + 10;
      enemy.active.miss = (enemy.active.miss ?? 0) + 10;
      enemy.next.miss = 10;
      player.next.miss = 10;
      return "Rauchalarm · Beide haben zwei " + (useCards ? "Züge" : "Runden") + " lang +10 Prozentpunkte MISS.";
    case 1:
      if (player.id !== "gabriel") player.active.miss = (player.active.miss ?? 0) + 12;
      return player.id === "gabriel" ? "Siggi schaut rein. Luke hält ihn auf Abstand." :
        "Siggi schaut rein · Deine MISS-Chance steigt diese Runde um 12 Prozentpunkte.";
    case 2:
      enemy.active.miss = (enemy.active.miss ?? 0) + 18;
      return "Elke saugt im Büro · Der Gegner wird abgelenkt.";
    default:
      player.focus = Math.min(MAX_FOCUS, player.focus + 1);
      return "Kurze Freigabe von Michael Mack · +1 Fokus.";
  }
}

function* fight(state, encounter, context, random, useCards) {
  const { stage, id, room, climate } = encounter;
  const boss = BOSSES[id];
  const figure = FIGURES[id];
  const balance = useCards ? CARD_ENCOUNTER_BALANCE[stage] : undefined;
  const enemyHP = balance ? Math.round(figure.hp * balance.scale) : boss ? (id === "finale" ? 32 : 21 + stage) : 13 + stage * 2;
  const enemy = { id, hp: enemyHP, maxHP: enemyHP, gear: boss?.equipment,
    inventory: [], pending: [], special: 0 };
  if (balance) {
    enemy.baseStats = {
      attack: Math.round(figure.attack * balance.scale),
      guard: Math.round(figure.guard * balance.scale),
      miss: Math.max(0, figure.miss + balance.miss),
      critical: Math.max(0, figure.critical + balance.critical),
    };
  } else {
    enemy.attackPenalty = 1;
    enemy.focus = boss ? MAX_FOCUS : 0;
  }
  const player = state;
  if (useCards) Object.assign(player, { keksdoseUsed: false, aboHealingUsed: false });
  const startCartons = () => pick([0, 0, 1, 1, 2], random);
  for (const actor of [player, enemy]) {
    Object.assign(actor, { cartons: startCartons(), gearUsed: false, next: {}, active: {}, pending: [] });
  }
  if (!useCards) {
    player.focus = limit(player.openingFocus, 0, MAX_FOCUS);
    player.openingFocus = 0;
  }
  const opening = player.opening;
  player.opening = {};
  const targetRounds = boss ? 6 : 4;
  const eventRound = random() < 0.38 ? pick([2, 3, 4], random) : 0;
  const rounds = [];
  const startingHP = player.hp;
  let damageTaken = 0;
  let attacks = 0;
  let usedMp = false;
  let bestAttack = 0;
  let bestDefense = 0;
  const MAX_ROUNDS = 40;
  for (let round = 1; round <= MAX_ROUNDS && player.hp && enemy.hp; round++) {
    const notes = [];
    activatePending(player, round, notes);
    activatePending(enemy, round, notes);
    const combatEvent = round === eventRound ? randomCombatEvent(player, enemy, random, useCards) : undefined;
    if (combatEvent) notes.push(combatEvent);
    const intent = intentFor(enemy, round, random, useCards);
    const snapshot = { type: useCards ? "card-round" : "round", ...context, ...encounter, position: stage + 1, round, targetRounds,
      opening: round === 1 ? opening : undefined, player: copyState(player), enemy: copyState(enemy),
      intent, options: itemOptions(player, intent.action.special?.lock), notes, combatEvent, previous: rounds[rounds.length - 1], time: clock(stage, useCards) };
    let command = (yield snapshot) ?? {};
    const preview = command => useCards ? officeCardPreview(snapshot, command).plan : roundPreview(snapshot, command);
    let plan = preview(command);
    while (!plan.allowed) {
      command = (yield { ...snapshot, error: "Für diese Spezialattacke fehlt Fokus." }) ?? {};
      plan = preview(command);
    }
    const { action, enemyAction, outgoing, incoming, selection, own, other } = plan;
    player.cartons = plan.player.cartons;
    if (!useCards) {
      player.focus = plan.player.focus - (action.special?.cost ?? Number(action.boost));
      enemy.focus = plan.enemy.focus - (enemyAction.special?.cost ?? 0);
    }
    const healingFromVisit = useCards ? visitHealing(command) : 0;
    if (healingFromVisit) {
      const before = player.hp;
      applyHeal(player, healingFromVisit);
      if (player.hp > before) notes.push(`Christians Andenken · +${player.hp - before} LP.`);
    }
    useItem(player, selection, own, round, notes);
    useItem(enemy, intent.item, other, round, notes);
    applyHeal(player, action.special?.heal);
    applyHeal(enemy, enemyAction.special?.heal);
    let dealt;
    let received;
    if (useCards) {
      [dealt, received] = cardStrikes(player, enemy, command, plan);
    } else {
      dealt = strike(player, enemy, action, enemyAction, outgoing, incoming, other, random);
    }
    if (!useCards && dealt.damage >= enemy.hp) {
      // Keep later seeded events stable without executing the defeated opponent's strike.
      if (incoming.damage) {
        roll(random);
        if (action.type === "guard") roll(random);
      }
      received = { attacker: enemy.id, defender: player.id, attackRoll: null, defenseRoll: null,
        miss: false, critical: false, guarded: false, parried: false, damage: 0, focus: 0, recoil: 0,
        skipped: "besiegt" };
    } else if (!useCards) {
      received = strike(enemy, player, enemyAction, action, incoming, outgoing, own, random);
    }
    if (useCards) {
      const { attack, defense } = command.cards ?? {};
      usedMp ||= command.cards?.usedMp === true;
      if (command.phase === "attack") {
        attacks++;
        if (Number.isFinite(attack)) bestAttack = Math.max(bestAttack, attack);
      }
      if (command.phase === "defense" && Number.isFinite(defense)) {
        bestDefense = Math.max(bestDefense, defense);
      }
    } else {
      bestAttack = Math.max(bestAttack, dealt.attackValue);
      bestDefense = Math.max(bestDefense, received.protection ?? 0);
    }
    damageTaken += received.damage + dealt.recoil;
    player.hp = Math.max(0, player.hp - received.damage - dealt.recoil);
    enemy.hp = Math.max(0, enemy.hp - dealt.damage - received.recoil);
    const shieldHealing = command.cards?.shieldHealing;
    if (useCards && command.phase === "defense" && command.cards.attack > 0 && received.damage === 0 &&
        player.hp > 0 && player.hp < player.maxHP && [1, 2].includes(shieldHealing)) {
      const before = player.hp;
      applyHeal(player, shieldHealing);
      notes.push("Schildreserve · +" + (player.hp - before) + " LP.");
    }
    const cookieHealing = command.cards?.healing;
    const enemyCookieHealing = command.cards?.enemyHealing;
    if (useCards && !player.keksdoseUsed && !enemy.keksdoseUsed) {
      for (const [fighter, healing] of [[player, cookieHealing], [enemy, enemyCookieHealing]]) {
        if (fighter.hp <= 0 || fighter.hp >= fighter.maxHP || !Number.isInteger(healing) ||
            healing <= 0 || healing > 4) continue;
        const before = fighter.hp;
        applyHeal(fighter, healing);
        fighter.keksdoseUsed = true;
        notes.push("Keksdose · +" + (fighter.hp - before) + " LP.");
        break;
      }
    }
    const aboHealing = command.cards?.aboHealing;
    if (useCards && !player.aboHealingUsed && Number.isInteger(aboHealing) && aboHealing > 0) {
      const fighter = command.phase === "attack" ? player : enemy;
      const card = aboCardFor(START_CARDS[player.startCard], fighter.id);
      if (fighter.hp > 0 && fighter.hp < fighter.maxHP && aboHealing <= (card.aboHeal ?? 0)) {
        const before = fighter.hp;
        applyHeal(fighter, aboHealing);
        player.aboHealingUsed = true;
        notes.push(card.name + " · +" + (fighter.hp - before) + " LP.");
      }
    }
    if (!useCards) {
      player.focus = Math.min(MAX_FOCUS, player.focus + received.focus);
      enemy.focus = Math.min(MAX_FOCUS, enemy.focus + dealt.focus);
    }
    rounds.push({ round, action: action.special?.name ?? action.type, enemyAction: enemyAction.special?.name ?? enemyAction.type,
      item: selection?.id, enemyItem: intent.item?.id, notes, outgoing, incoming, dealt, received, boost: action.boost,
      playerHP: player.hp, enemyHP: enemy.hp, ...(useCards ? {} : { focus: player.focus }) });
  }
  return { won: enemy.hp === 0 && player.hp > 0, rounds, damageTaken, netDamage: Math.max(0, startingHP - player.hp),
    targetRounds, bestAttack, bestDefense, ...(useCards ? { attacks, usedMp } : {}),
    cartons: player.cartons, timedOut: player.hp > 0 && enemy.hp > 0, ...encounter };
}

function overtimeAwards(result, useCards) {
  const steps = result.rounds.length;
  const rounds = useCards ? Math.ceil(steps / 2) : steps;
  const quickFight = useCards ? result.targetRounds / 2 : result.targetRounds;
  const duration = `${rounds} ${rounds === 1 ? "Runde" : "Runden"}`;
  const attackGoal = useCards ? 16 : 8;
  const defenseGoal = useCards ? 12 : 5;
  const longFight = quickFight * 2 + (useCards ? 1 : 2);
  const boss = Boolean(BOSSES[result.id]);
  return [
    { name: "Sieg", detail: result.won ? "Kampf gewonnen" : "Kampf verloren", value: 10 },
    { name: "Bossbonus", detail: boss ? "Bosskampf" : "Reguläre Begegnung", value: boss ? 5 : 0 },
    { name: "Starker Angriff", detail: `${result.bestAttack} Angriff · Ziel ${attackGoal}`, value: result.bestAttack >= attackGoal ? 3 : 0 },
    { name: "Starke Abwehr", detail: `${result.bestDefense} Abwehr · Ziel ${defenseGoal}`, value: result.bestDefense >= defenseGoal ? 3 : 0 },
    { name: "Schneller Sieg", detail: `${duration} · höchstens ${quickFight}`, value: rounds <= quickFight ? 5 : 0 },
    ...(useCards ? [
      { name: "Blitzkrieg",
        detail: result.attacks === 1 ? "1 eigener Angriff" : `${result.attacks} eigene Angriffe · Ziel 1`,
        value: result.attacks === 1 ? 5 : 0 },
      { name: "Sieg ohne Trickkarten",
        detail: result.usedMp ? "Eigene Trickkarte eingesetzt" : "Keine eigene Trickkarte eingesetzt",
        value: result.usedMp ? 0 : 5 },
    ] : []),
    { name: "Sieg ohne Schaden", detail: `${result.netDamage} LP Verlust nach Heilung`, value: result.netDamage === 0 ? 5 : 0 },
    { name: "Langer Kampf", detail: `${duration} · mindestens ${longFight}`, value: rounds >= longFight ? 2 : 0 },
  ].map(award => result.won ? award : { ...award, value: 0 });
}

function shopOffers(state, stage, random, useCards) {
  if (useCards) {
    return [
      { station: "Regeneration", name: "Wasserpause", heal: 5, price: 6 },
      { station: "Regeneration", name: "Kekspause", heal: 10, price: 10 },
      { station: "Regeneration", name: "Linzer Torte", heal: 16, price: 15 },
    ];
  }
  if (stage < 3) {
    return [
      { station: "Trudie", item: "kekse", price: 8 },
      { station: "Trudie", item: pick(["linzer", "snack"], random), price: 12 },
      { station: "Getränkeschrank", item: "wasser", price: 6 },
      { station: "Getränkeschrank", item: "energy", price: 10 },
    ];
  }
  return [
    FIGURES[state.id].coffee ?
      { station: "Kaffeemaschine", name: "Kaffee", description: "+2 Startfokus", openingFocus: 2, price: 10 } :
      { station: "Kaffeemaschine", name: "Tee", description: "+1 Startfokus und −4 Prozentpunkte MISS beim Auftakt", openingFocus: 1, opening: { miss: -4 }, price: 9 },
    { station: "Kaffeemaschine", name: "Wasser", description: "+5 LP sofort", heal: 5, price: 7 },
  ];
}

function take(state, id, replace) {
  if (ITEMS[id].kind) {
    state.gear = id;
    state.gearIsSubscription = false;
    return true;
  }
  if (state.inventory.length < INVENTORY_SIZE) {
    state.inventory.push(id);
    return true;
  }
  if (!Number.isInteger(replace) || !state.inventory[replace]) return false;
  state.inventory[replace] = id;
  return true;
}

function lootFor(id, random) {
  const boss = BOSSES[id];
  const first = boss ? (boss.rare && random() < 0.18 ? boss.rare : boss.loot) : pick(CONSUMABLES, random);
  const other = pick([...CONSUMABLES, "tfg", "tuer", "handy", "hantel", "stift"].filter(item => item !== first), random);
  return [first, other];
}

function betweenEvent(stage, random, useCards) {
  if (stage === 1) {
    const meal = pick(MEALS, random);
    if (useCards && meal.openingFocus) return { name: meal.name, title: "Mittagessen", description: "+6 LP.", heal: 6 };
    return { ...meal, title: "Mittagessen" };
  }
  if (random() >= 0.28) return undefined;
  return pick([
    { title: "1857 Burger ist da", name: "Smashburger", description: "+8 LP.", heal: 8 },
    useCards
      ? { title: "Ein ruhiger Moment", name: "Christians Low-Poly-Modell", description: "−4 Prozentpunkte MISS beim Auftakt.", opening: { miss: -4 } }
      : { title: "Ein ruhiger Moment", name: "Christians Low-Poly-Modell", description: "Ein Modell als Andenken. +1 Startfokus.", openingFocus: 1 },
  ], random);
}

function applyOffer(state, offer) {
  applyHeal(state, offer.heal);
  if (offer.openingFocus) state.openingFocus += offer.openingFocus;
  state.opening.miss = (state.opening.miss ?? 0) + (offer.opening?.miss ?? 0);
}

export function* playOffice(seed, { recovery = 8, combat = "classic" } = {}) {
  const random = randomSource(seed);
  const season = pick(["Sommer", "Winter"], random);
  const branch = pick(["it", "hardware"], random);
  const context = { seed, season };
  const useCards = combat === "cards";
  const items = useCards ? Object.keys(START_CARDS) : START_ITEMS;
  const choice = (yield { type: "setup", figures: PLAYABLE, items, combat, ...context, time: clock(0) }) ?? {};
  const id = PLAYABLE.includes(choice.character) ? choice.character : PLAYABLE[0];
  const selectsStartCard = useCards && items.includes(choice.item);
  const legacyItem = START_ITEMS.includes(choice.item) || choice.item === "energy" ? choice.item : undefined;
  const item = useCards ? (selectsStartCard ? undefined : legacyItem) : (legacyItem ?? START_ITEMS[0]);
  const special = [0, 1, 2].includes(choice.special) ? choice.special : 0;
  const state = { id, hp: FIGURES[id].hp, maxHP: FIGURES[id].hp,
    hours: 0, inventory: [], gear: item, gearIsSubscription: !!item && !ITEMS[item].kind, opening: {} };
  if (!useCards) Object.assign(state, { focus: 0, special, openingFocus: 0 });
  if (useCards) Object.assign(state, {
    startCard: selectsStartCard ? choice.item : "karton",
    talents: { points: 1, levels: { [startingTalentBranch(id, choice.talentBranch)]: 1 }, equipped: null },
  });
  const route = officeRoute(seed, id, branch, { cardCombat: useCards });
  const rooms = ROOMS[branch].slice();
  if (useCards) rooms.splice(-1, 0, "Raum 5");
  const encounters = route.map((opponent, stage) =>
    ({ id: opponent, stage, room: rooms[stage], climate: CLIMATE[season][rooms[stage]] ?? "Angenehm" }));
  const fights = [];
  let complete = false;
  for (const encounter of encounters) {
    const { stage, id: opponent } = encounter;
    const result = yield* fight(state, encounter, context, random, useCards);
    const awards = overtimeAwards(result, useCards);
    if (result.won && state.talents) state.talents.points++;
    const previousHours = state.hours;
    state.hours += awards.reduce((total, award) => total + award.value, 0);
    const loot = result.won && !useCards ? lootFor(opponent, random) : [];
    const finished = stage === encounters.length - 1;
    const reward = (yield { type: "result", ...context, result, awards, loot, previousHours, finished,
      player: copyState(state), time: clock(stage + Number(result.won), useCards) }) ?? {};
    if (result.won && state.talents) state.talents = updateTalents(id, state.talents, reward.talents);
    result.awards = awards;
    result.loot = loot;
    result.taken = loot.includes(reward.item) && take(state, reward.item, reward.replace) ? reward.item : null;
    fights.push(result);
    if (!result.won || finished) {
      complete = result.won;
      break;
    }
    applyHeal(state, recovery);
    const next = encounters[stage + 1];
    if (opponent === "robin") {
      const change = (yield { type: "route", branch, branchName: BRANCH_NAMES[branch], next, player: copyState(state),
        ...context, time: clock(stage + 1, useCards) }) ?? {};
      if (!useCards && [0, 1, 2].includes(change.special)) state.special = change.special;
    }
    const event = betweenEvent(stage, random, useCards);
    const offers = shopOffers(state, stage, random, useCards);
    const purchase = (yield { type: "pause", next, event, offers, player: copyState(state), ...context, time: clock(stage + 1, useCards) }) ?? {};
    if (event && purchase.acceptEvent) applyOffer(state, event);
    const offer = offers[purchase.offer];
    if (offer && state.hours >= offer.price && (!useCards || state.hp < state.maxHP) &&
        (!offer.item || take(state, offer.item, purchase.replace))) {
      state.hours -= offer.price;
      applyOffer(state, offer);
      result.purchase = offer.item ?? offer.name;
    }
    if (purchase.acceptEvent && event) result.event = event.name;
  }
  return { ...context, branch, route, start: { character: id, item, special },
    summary: { won: complete, remainingHP: state.hp, hours: state.hours, time: clock(fights.filter(entry => entry.won).length, useCards) },
    fights };
}

export function simulateOffice(seed, controller, settings) {
  const run = playOffice(seed, settings);
  let step = run.next();
  while (!step.done) step = run.next(controller(step.value));
  return step.value;
}
