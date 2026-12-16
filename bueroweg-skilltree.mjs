import { playerSkilltree } from "./spielertalente.mjs";
import { FIGURES } from "./spielwerte.mjs?v=13";
import { button, el } from "./bueroweg-dom.mjs";
import { statChange } from "./bueroweg-stat-tags.mjs?v=2";

function talentLevelEffects({ attack, guard, critical, miss, chance, bonus }) {
  return [
    attack && { stat: "attack", delta: attack },
    guard && { stat: "guard", delta: guard },
    critical && { stat: "critical", delta: critical, unit: " %-Pkt." },
    miss && { stat: "miss", delta: miss, unit: " %-Pkt." },
    chance && { label: "Auslösechance", delta: chance, state: chance + " %" },
    bonus && { stat: "attack", label: "Kombo-Angriff", delta: bonus },
  ].filter(Boolean);
}

function talentLevelPicker(card, header, branch) {
  const row = el(header, "div", "", "office-skilltree-levels");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", branch.name + " · Stufe ansehen");
  let selected = 1;
  let unlocked = 0;
  let touchPointer;
  let dragged = false;
  const buttons = branch.levels.map((_, index) => {
    const level = button(row, "", event => {
      if (!dragged || event.detail === 0) preview(index);
    }, { pressed: false });
    el(level, "span", String(index + 1), "office-skilltree-circle");
    return level;
  });
  const effects = el(card, "p", "", "office-skilltree-effects");
  effects.setAttribute("aria-live", "polite");
  const ability = el(card, "p", "", "office-skilltree-ability");
  const name = el(ability, "strong");
  const description = el(ability, "span", branch.description);

  function preview(index) {
    if (index >= 0 && selected !== index + 1) update(unlocked, index + 1);
  }
  function previewAt(x, y) {
    const target = document.elementFromPoint(x, y);
    const index = buttons.findIndex(level => level.contains(target));
    if (index >= 0 && selected !== index + 1) {
      dragged = true;
      preview(index);
    }
  }
  buttons.forEach((level, index) => {
    level.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") preview(index);
    });
    level.addEventListener("focus", () => {
      if (level.matches(":focus-visible")) preview(index);
    });
  });
  row.addEventListener("pointerdown", event => {
    if (!event.isPrimary) return;
    dragged = false;
    const index = buttons.findIndex(level => level.contains(event.target));
    if (event.pointerType !== "touch" || index < 0) return;
    touchPointer = event.pointerId;
    preview(index);
  });
  row.addEventListener("pointermove", event => {
    if (event.pointerId === touchPointer) previewAt(event.clientX, event.clientY);
  });
  row.addEventListener("pointerup", event => {
    if (event.pointerId !== touchPointer) return;
    previewAt(event.clientX, event.clientY);
    touchPointer = undefined;
  });
  row.addEventListener("pointercancel", event => {
    if (event.pointerId === touchPointer) touchPointer = undefined;
  });

  function update(activeLevel, previewLevel = selected) {
    unlocked = activeLevel;
    selected = previewLevel;
    buttons.forEach((levelButton, index) => {
      const level = index + 1;
      levelButton.classList.toggle("office-skilltree-locked", level > unlocked);
      levelButton.setAttribute("aria-label", branch.name + " · Stufe " + level + " · " +
        (level > unlocked ? "Vorschau" : "freigeschaltet"));
      levelButton.setAttribute("aria-pressed", level === selected);
    });
    effects.replaceChildren();
    for (const effect of talentLevelEffects(branch.levels[selected - 1])) statChange(effects, effect);
    name.textContent = branch.ability + (selected < 3 ? " ab Stufe 3" : "");
    description.hidden = selected < 3;
  }
  return update;
}

export function showSkilltree(parent, character) {
  const tree = playerSkilltree(character);
  el(parent, "p", tree.provisional ? "Vorläufige Werte und Fähigkeiten. Talentpunkte gibt es nach Siegen."
    : "Stufen ansehen. Freischalten kannst du sie nach einem Sieg.", "office-muted");
  let selectedCard;
  let selectedButton;
  for (const branch of tree.branches) {
    const card = el(parent, "article", "", "office-talent-branch office-special-card");
    card.dataset.talentBranch = branch.id;
    function mark() {
      if (selectedCard === card) return;
      selectedCard?.removeAttribute("data-selected");
      selectedButton?.setAttribute("aria-pressed", "false");
      card.setAttribute("data-selected", "");
      select.setAttribute("aria-pressed", "true");
      selectedCard = card;
      selectedButton = select;
    }
    const select = button(card, "", mark, { pressed: false });
    select.className = "office-skilltree-card-button";
    select.setAttribute("aria-label", branch.name + " markieren");
    let touchStart;
    select.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch" && event.isPrimary) touchStart = event;
    });
    select.addEventListener("pointerup", event => {
      if (event.pointerId !== touchStart?.pointerId) return;
      const distance = Math.hypot(event.clientX - touchStart.clientX, event.clientY - touchStart.clientY);
      touchStart = undefined;
      if (distance < 10 && select.contains(document.elementFromPoint(event.clientX, event.clientY))) mark();
    });
    select.addEventListener("pointercancel", () => { touchStart = undefined; });
    const header = el(card, "div", "", "office-skilltree-card-header");
    el(header, "h3", branch.name, "office-special-name");
    el(card, "p", branch.story, "office-skilltree-story");
    const update = talentLevelPicker(card, header, branch);
    update(0);
  }
}

export function talentEditor(parent, character, tree) {
  const draft = { levels: { ...tree.levels }, equipped: tree.equipped };
  el(parent, "h3", "Skilltree · " + FIGURES[character].name);
  const points = el(parent, "p", "", "office-muted");
  points.setAttribute("role", "status");
  const available = () => tree.points - Object.values(draft.levels).reduce((sum, level) => sum + level, 0);
  const branches = playerSkilltree(character).branches.map(branch => {
    const card = el(parent, "article", "", "office-talent-branch office-special-card");
    card.dataset.talentBranch = branch.id;
    const header = el(card, "div", "", "office-skilltree-card-header");
    el(header, "h4", branch.name, "office-special-name");
    const updatePreview = talentLevelPicker(card, header, branch);
    const actions = el(card, "div", "", "office-talent-actions");
    const controls = el(actions, "div", "", "office-talent-points");
    const decrease = button(controls, "−", () => change(-1));
    decrease.setAttribute("aria-label", branch.name + " um eine Stufe senken");
    const level = el(controls, "span", "", "office-talent-level");
    const increase = button(controls, "+", () => change(1));
    increase.setAttribute("aria-label", branch.name + " um eine Stufe steigern");
    const initial = draft.levels[branch.id] ?? 0;
    updatePreview(initial, Math.max(initial, 1));
    const equip = button(actions, "", () => {
      draft.equipped = draft.equipped === branch.id ? null : branch.id;
      refresh();
    }, { pressed: false });
    function change(amount) {
      draft.levels[branch.id] = (draft.levels[branch.id] ?? 0) + amount;
      if (draft.equipped === branch.id && draft.levels[branch.id] < 3) draft.equipped = null;
      updatePreview(draft.levels[branch.id], Math.max(draft.levels[branch.id], 1));
      refresh();
    }
    return () => {
      const activeLevel = draft.levels[branch.id] ?? 0;
      const equipped = draft.equipped === branch.id;
      level.textContent = activeLevel + " / " + branch.levels.length;
      decrease.disabled = activeLevel === 0;
      increase.disabled = activeLevel >= branch.levels.length || available() === 0;
      equip.textContent = equipped ? branch.ability + " ablegen"
        : branch.ability + (activeLevel < 3 ? " ab Stufe 3" : " ausrüsten");
      equip.disabled = activeLevel < 3;
      equip.setAttribute("aria-pressed", equipped);
    };
  });
  function refresh() {
    const free = available();
    points.textContent = free === 1 ? "1 freier Talentpunkt" : free + " freie Talentpunkte";
    branches.forEach(update => update());
  }
  refresh();
  return draft;
}
