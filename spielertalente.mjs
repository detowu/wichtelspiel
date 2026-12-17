import { ANGI_TALENTS } from "./angi-talente.mjs?v=3";
import { FIGURES, PLAYABLE, SPECIAL_ATTACK_OPENINGS } from "./spielwerte.mjs?v=13";

// Reihenfolge der bisherigen Fähigkeiten für Kontrolle, Druck und Timing.
const abilityOrder = {
  katha: [1, 2, 0],
  wuerger: [1, 2, 0],
  viktorib: [1, 2, 0],
};

const playerTrees = new Map(PLAYABLE.map(character => {
  if (character === "angi") return [character, { branches: ANGI_TALENTS, provisional: false }];
  const { specials } = FIGURES[character];
  const order = abilityOrder[character] ?? [1, 0, 2];
  const branches = ANGI_TALENTS.map((branch, index) => {
    const ability = specials[order[index]]?.name ?? branch.ability;
    const opening = SPECIAL_ATTACK_OPENINGS[ability];
    return { ...branch, ability, story: opening ? opening + "." : "Ein erster Entwurf für " + FIGURES[character].name + "." };
  });
  return [character, { branches, provisional: true }];
}));

export const playerSkilltree = character => playerTrees.get(character);

export function startingTalentBranch(character, requestedBranch) {
  const { branches } = playerSkilltree(character);
  return branches.find(branch => branch.id === requestedBranch)?.id ?? branches[0].id;
}

export function updateTalents(character, tree, changes) {
  if (!changes?.levels) return tree;
  const levels = {};
  let spent = 0;
  for (const { id, levels: stages } of playerSkilltree(character).branches) {
    const level = changes.levels[id] ?? 0;
    if (!Number.isInteger(level) || level < 0 || level > stages.length) return tree;
    levels[id] = level;
    spent += level;
  }
  if (spent > tree.points) return tree;
  const equipped = levels[changes.equipped] >= 3 ? changes.equipped : null;
  return { points: tree.points, levels, equipped };
}

export function talentEffects(character, tree) {
  const stats = { attack: 0, guard: 0, critical: 0, miss: 0 };
  let ability;
  if (!tree) return { stats, ability };
  for (const branch of playerSkilltree(character).branches) {
    const level = tree.levels[branch.id] ?? 0;
    const effects = branch.levels[level - 1];
    if (!effects) continue;
    for (const stat of Object.keys(stats)) stats[stat] += effects[stat] ?? 0;
    if (level >= 3 && tree.equipped === branch.id) {
      ability = { id: branch.id, name: branch.ability, chance: effects.chance, bonus: effects.bonus };
    }
  }
  return { stats, ability };
}
