"use strict";

const opponentTactics = [
  { first: 4, second: 3, damage: 0, carry: 0.3, reserve: 0, mistake: 0.22, budget: 1 },
  { first: 3.5, second: 2.5, damage: 0.1, carry: 0.4, reserve: 0, mistake: 0.16, budget: 1 },
  { first: 3, second: 2, damage: 0.2, carry: 0.5, reserve: 0.25, mistake: 0.11, budget: 2 },
  { first: 2.75, second: 1.75, damage: 0.3, carry: 0.6, reserve: 0.4, mistake: 0.07, budget: 2 },
  { first: 2.5, second: 1.5, damage: 0.45, carry: 0.7, reserve: 0.55, mistake: 0.04, budget: 3 },
  { first: 2, second: 1.25, damage: 0.6, carry: 0.8, reserve: 0.7, mistake: 0.02, budget: 3 },
  { first: 1.75, second: 1.1, damage: 0.68, carry: 0.9, reserve: 0.78, mistake: 0, budget: 3 },
  { first: 1.5, second: 1, damage: 0.75, carry: 1, reserve: 0.85, mistake: 0, budget: 3 },
];
const standaloneTactics = { first: 2, second: 1, damage: 0, carry: 0.6, reserve: 0, mistake: 0, budget: 3 };
const replacementValue = 2;
const currentOpponentTactics = () => opponentTactics[(office?.round.position ?? 0) - 1] ?? standaloneTactics;

function forecastOpponentLayouts(moves) {
  const layouts = { robin: [...layoutFor("robin")], player: [...layoutFor("player")] };
  for (const move of moves) {
    if (move.id !== "exchange") continue;
    const first = layouts[move.side];
    const second = layouts[move.partnerSide];
    [first[move.slot], second[move.partnerSlot]] = [second[move.partnerSlot], first[move.slot]];
  }
  return layouts;
}

function opponentCarryForecast(side, layout, moves, turns) {
  const stat = statFor(side);
  const choices = layout.filter(card => card && canCarry(card, side) && (!state.second || canFreeze(card, side)) &&
    !robinApplied("ban", card, moves) &&
    !(applied("ban", card) && !robinApplied("shield", card, moves)) &&
    !(state.second && (state.sealedForNextRound.has(card) || applied("shield", card) || robinApplied("shield", card, moves))))
    .map(card => {
      const current = activeFace(card, stat, moves, turns);
      const pinned = applied("freeze", card) || robinApplied("freeze", card, moves);
      let face = current;
      if (!pinned && state.second) face = opposite(current);
      else if (!pinned && !card.keepFace) face = opposite(state.carryFaces.get(card) ?? stat);
      const muted = !state.second && (state.muted.has(card) ||
        applied("mute", card) || robinApplied("mute", card, moves));
      const values = cardForSide(card, side);
      const points = face => muted ? 0 : values[face] + (card.multiplier && face === "attack" ? 4 : 0);
      return { pinned, muted, points: points(face), flipped: points(opposite(face)) };
    });
  return choices.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.points - a.points).slice(0, carryCount);
}

function opponentScore(moves, tactics, layouts = forecastOpponentLayouts(moves)) {
  const enemyTurns = chairTurns("robin", moves, layouts.robin);
  const playerTurns = chairTurns("player", moves, layouts.player);
  const enemy = total("robin", undefined, moves, enemyTurns, layouts.robin, tactics.damage).value;
  const player = total("player", undefined, moves, playerTurns, layouts.player, tactics.damage).value;
  const enemyAttacks = state.phase === "defense";
  const hp = enemyAttacks ? state.player : state.enemy;
  const damage = enemyAttacks ? damageFrom(enemy, player) : damageFrom(player, enemy);
  const swing = (enemyAttacks ? 1 : -1) * (Math.min(damage, hp) + (damage >= hp ? 12 : 0));
  const healing = enemyAttacks ? shieldReserveHealing(enemy, player, state.player) : 0;
  const current = (1 - tactics.damage) * (enemy - player) + tactics.damage * (swing - healing);
  if (tactics.damage >= 0.45 && damage >= hp) return current;

  const carryScore = (side, turns) => opponentCarryForecast(side, layouts[side], moves, turns)
    .reduce((sum, { pinned, points }) =>
      sum + (pinned ? points - replacementValue : Math.max(0, points - replacementValue)), 0);
  return current + tactics.carry * (carryScore("robin", enemyTurns) - carryScore("player", playerTurns));
}

function reserveTrickValue(id, layouts, moves) {
  if (!["rotate", "mute", "boost", "weaken"].includes(id)) return 0;
  let best = 0;
  for (const side of ["robin", "player"]) {
    const layout = layouts[side];
    const turns = chairTurns(side, moves, layout);
    const sign = side === "robin" ? 1 : -1;
    for (const { points, flipped, muted } of opponentCarryForecast(side, layout, moves, turns)) {
      if (muted) continue;
      const gain = id === "rotate" ? sign * (flipped - points) : id === "mute" ? -sign * points
        : id === "boost" ? sign * 2 : -sign * 2;
      best = Math.max(best, gain);
    }
  }
  return best;
}

function chooseRobinMoves() {
  const tactics = currentOpponentTactics();
  const advanced = tactics.damage >= 0.45;
  const moves = [];
  const unspent = state.robinMods.map((mod, index) => ({ ...mod, index }))
    .filter(({ index }) => !state.robinSpent[index]).sort((a, b) => mpPriority(a) - mpPriority(b));
  const mistakeRoll = state.robinMistakeRolls[Number(state.second)];
  let mayBlunder = mistakeRoll < tactics.mistake;
  for (const mod of unspent) {
    if (moves.length >= tactics.budget) break;
    const layouts = forecastOpponentLayouts(moves);
    const baseline = opponentScore(moves, tactics, layouts);
    const difference = (move, forecast) => opponentScore([...moves, move], tactics, forecast) - baseline;
    const slots = ["robin", "player"].flatMap(side => layouts[side].map((target, slot) => ({ side, slot, target })))
      .filter(({ side, slot, target }) => target && !state.riskyLocks.has(target) && !applied("shield", target) &&
        !moves.some(move => move.id === "swap" && move.side === side && move.slot === slot) &&
        !moves.some(move => move.id === mod.id && (move.target === target || move.partner === target)));
    const exchangeable = ({ side, slot, target }) => !state.frozen.has(target) && !applied("freeze", target) &&
      !moves.some(move => move.id === "exchange" && ((move.side === side && move.slot === slot) ||
        (move.partnerSide === side && move.partnerSlot === slot))) && !robinApplied("shield", target, moves);
    const ranked = [];
    for (const [index, slot] of slots.entries()) {
      const { side, target } = slot;
      const move = { ...mod, ...slot };
      switch (mod.id) {
        case "shield": {
          if (side !== "robin" && !(advanced && state.second)) break;
          const value = difference(move, layouts);
          const exposure = side === "robin" ? Math.max(0, -difference({ ...move, id: "mute" }, layouts),
            -difference({ ...move, id: "rotate" }, layouts)) : 0;
          // Ein Siegel versichert gegen einen möglichen gegnerischen Zug.
          ranked.push({ move, value: value + Math.min(5, exposure * 0.7) });
          break;
        }
        case "swap": {
          if ((side !== "robin" && !advanced) || robinApplied("shield", target, moves)) break;
          const pool = swapPool(side);
          if (!pool.length) break;
          const value = pool.reduce((sum, card) => {
            const replacement = [...layouts[side]];
            replacement[slot.slot] = card;
            return sum + difference(move, { ...layouts, [side]: replacement });
          }, 0) / pool.length;
          ranked.push({ move, value });
          break;
        }
        case "exchange":
          if (!exchangeable(slot)) break;
          for (const partner of slots.slice(index + 1)) {
            if (!exchangeable(partner) || !advanced && partner.side === side) continue;
            const exchange = { ...move, partner: partner.target, partnerSide: partner.side, partnerSlot: partner.slot };
            ranked.push({ move: exchange, value: difference(exchange) });
          }
          break;
        case "freeze":
          if ((side === "robin" || advanced) && canFreeze(target, side) &&
              layouts[side].filter(card => applied("freeze", card) || robinApplied("freeze", card, moves)).length < carryCount) {
            ranked.push({ move, value: difference(move, layouts) });
          }
          break;
        case "ban":
          if (side === "player" && canCarry(target, side)) ranked.push({ move, value: difference(move, layouts) });
          break;
        default:
          if (mod.id === "mute" && state.muted.has(target)) break;
          ranked.push({ move, value: difference(move, layouts) });
      }
    }
    ranked.sort((a, b) => b.value - a.value);
    const best = ranked[0];
    if (!best) continue;
    const reserve = !state.second && tactics.reserve ? reserveTrickValue(mod.id, layouts, moves) : 0;
    const minimum = state.second ? tactics.second : Math.max(tactics.first, reserve * tactics.reserve);
    if (mayBlunder) {
      const weaker = ranked.filter(({ value }) => value >= -3 && value < minimum && value <= best.value - 1);
      if (weaker.length) {
        moves.push(weaker[Math.floor(mistakeRoll / tactics.mistake * weaker.length)].move);
        mayBlunder = false;
        continue;
      }
    }
    if (best.value >= minimum) moves.push(best.move);
  }
  return moves;
}

function chooseRobinCarry() {
  const stat = statFor("robin");
  const tactics = currentOpponentTactics();
  const pinned = state.robin.filter(card => state.frozen.has(card) || state.riskyLocks.has(card));
  const score = card => {
    if (state.muted.has(card)) return 0;
    const face = activeFace(card, stat);
    if (tactics.damage < 0.3) return card[face];
    const index = state.robin.indexOf(card);
    const multiplying = card.multiplier && face === "attack";
    const { miss, critical } = odds(card, "robin", index, multiplying);
    if (multiplying) {
      const base = Math.max(0, startingValue("robin", stat) + index * 2);
      const defenseCost = stat === "attack" ? traits.robin.guard / 2 : 0;
      return base * (1 - miss / 100) - defenseCost;
    }
    return stat === "attack" && card[face] > 0 ? card[face] * (1 + (critical - miss) / 100) : card[face];
  };
  const ranked = state.robin.filter(card => !pinned.includes(card) && canCarry(card)).sort((a, b) => score(b) - score(a));
  return [...pinned, ...ranked.slice(0, Math.max(0, carryCount - pinned.length))];
}
