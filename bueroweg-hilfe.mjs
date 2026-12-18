import { button, el } from "./bueroweg-dom.mjs";

const storageKey = "wichtelspiel:tutorial";
const tutorialEnabled = false;
const steps = {
  figure: ["Figur wählen", "Wische seitlich oder tippe auf die Pfeile. Mit deiner Figur bestreitest du acht Kämpfe bis zum Feierabend."],
  treeLink: ["Zum Skilltree", "Tippe unten auf „Skilltree“. Dort wählst du die erste Stärke deiner Figur."],
  branch: ["Startast wählen", "Tippe auf Kontrolle, Druck oder Timing. Die Stufen zeigen dir, was der Ast später freischaltet."],
  aboLink: ["Zur Ausrüstung", "Tippe unten auf „Abo-Karte“."],
  abo: ["Abo-Karte wählen", "Tippe auf eine Karte. Sie steht in jedem Kampf einmal zur Verfügung."],
  start: ["Ins erste Büro", "Mit „Durchlauf starten“ beginnt dein erster Kampf."],
  hand: ["Karten auslegen", "Tippe auf Karten in deiner Hand. Sie füllen die vier Slots deiner Auslage für Angriff oder Abwehr."],
  lock: ["Auslage bestätigen", "Tippe auf „Karten festlegen“."],
  tricks: ["Trickkarten", "Tippe für einen Trick auf eine Karte oder gehe weiter. Danach löst „Angreifen“ oder „Abwehren“ den Zug aus."],
  carry: ["Karten mitnehmen", "Tippe auf die Karten, die du im nächsten Zug behalten willst. Die freien Slots füllst du danach wieder auf."],
  carryConfirm: ["Mitnahme bestätigen", "Bestätige die Auswahl mit dem Aktionsknopf."],
  statement: ["Überstundenabrechnung", "Hier steht, wie viele Überstunden dir der Sieg bringt. In der Pause kannst du sie für Heilung ausgeben."],
  resultTree: ["Zum Skilltree", "Öffne unten den Skilltree. Für den Sieg hast du einen Talentpunkt bekommen."],
  point: ["Talentpunkt verteilen", "Tippe auf das Plus eines Asts. Die neue Stufe zählt ab dem nächsten Kampf."],
};

const guides = {
  result: ["Überstundenabrechnung", "Die Liste zeigt, wofür du Überstunden bekommen hast. Nach einem Sieg kannst du unten den Skilltree öffnen und deinen neuen Talentpunkt verteilen."],
  skilltree: ["Skilltree", "Verteile Talentpunkte mit + und −. Ab Stufe 3 kannst du die Fähigkeit des Asts ausrüsten. Deine Auswahl wirkt ab dem nächsten Kampf."],
  route: ["Büroweg", "Die Statuszeile zeigt den Raum des nächsten Kampfs. Mit „Weitergehen“ geht es zuerst in die Pause."],
  pause: ["Pause", "Gib Überstunden für sofortige Heilung aus. Wenn ein Pausenereignis angeboten wird, kannst du es antippen und danach mit oder ohne Einkauf weitergehen."],
  finished: ["Durchlaufübersicht", "Hier siehst du deine Siege, verbleibende Lebenspunkte und Überstunden. Mit demselben Seed spielst du die Route erneut. Das Kampfprotokoll zeigt die Einzelheiten."],
};

export function createOfficeHelp(panel) {
  const bar = el(panel.parentElement, "div", "", "office-help-bar");
  panel.before(bar);
  bar.hidden = true;
  const controls = el(bar, "div", "", "office-help-controls");
  const skip = button(controls, "Überspringen", finish);
  const hint = el(bar, "div", "", "office-tutorial-hint");
  hint.hidden = true;
  const heading = el(hint, "h2");
  heading.tabIndex = -1;
  const explanation = el(hint, "p");
  explanation.id = "office-tutorial-explanation";
  heading.setAttribute("aria-describedby", explanation.id);
  const next = button(hint, "Weiter", () => continueStep?.(), { primary: true });

  const shade = el(document.body, "div", "", "office-tutorial-shade");
  shade.setAttribute("aria-hidden", "true");
  shade.hidden = true;
  const guide = el(document.body, "dialog", "", "office-dialog office-quick-guide");
  guide.id = "office-quick-guide";
  const guideTitle = el(guide, "h2", "Kurzanleitung");
  guideTitle.id = "office-quick-guide-title";
  guide.setAttribute("aria-labelledby", guideTitle.id);
  guideTitle.tabIndex = -1;
  const guideText = el(guide, "p");
  const actions = el(guide, "div", "", "office-quick-guide-actions");
  button(actions, "Schließen", () => guide.close(), { primary: true });

  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* Speicher kann gesperrt sein. */ }
  let active = false;
  let step;
  let target;
  let continueStep;
  let focusHint;
  let animation;
  let clip;
  let guideButton;
  let combatGuide;

  new ResizeObserver(() => {
    bar.parentElement.style.setProperty("--office-help-height", bar.offsetHeight + "px");
  }).observe(bar);

  function remember(value) {
    saved = value;
    try { localStorage.setItem(storageKey, value); } catch { /* Die Sitzung bleibt spielbar. */ }
  }

  function addGuide(row, context) {
    guideButton = button(row, "Anleitung", () => {
      [guideTitle.textContent, guideText.textContent] = guides[context()];
      guide.showModal();
      guideTitle.focus();
    });
    guideButton.className = "office-status-guide";
    guideButton.setAttribute("aria-haspopup", "dialog");
    guideButton.setAttribute("aria-controls", guide.id);
  }

  function cutout(element, barBottom) {
    if (!element?.isConnected) return "";
    const doc = element.ownerDocument;
    const frame = doc === document ? null : doc.defaultView.frameElement;
    const offset = frame?.getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    let left = bounds.left, top = bounds.top, right = bounds.right, bottom = bounds.bottom;
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = doc.defaultView.getComputedStyle(parent);
      if (style.overflowX === "visible" && style.overflowY === "visible") continue;
      const rect = parent.getBoundingClientRect();
      if (style.overflowX !== "visible") {
        left = Math.max(left, rect.left);
        right = Math.min(right, rect.right);
      }
      if (style.overflowY !== "visible") {
        top = Math.max(top, rect.top);
        bottom = Math.min(bottom, rect.bottom);
      }
    }
    left = Math.max(0, left + (offset?.left ?? 0));
    right = Math.min(offset?.right ?? innerWidth, right + (offset?.left ?? 0));
    top = Math.max(barBottom, top + (offset?.top ?? 0));
    bottom = Math.min(offset?.bottom ?? innerHeight, bottom + (offset?.top ?? 0));
    top -= barBottom;
    bottom -= barBottom;
    return right > left && bottom > top
      ? `, ${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px, ${left}px ${top}px, 0 0`
      : "";
  }

  function draw() {
    animation = undefined;
    if (!target?.isConnected) return;
    const barBottom = Math.max(0, Math.ceil(bar.getBoundingClientRect().bottom));
    const shadeTop = barBottom + "px";
    if (shade.style.top !== shadeTop) shade.style.top = shadeTop;
    const holes = cutout(target, barBottom) + cutout(guideButton, barBottom);
    const path = holes ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0${holes})` : "none";
    if (clip !== path) shade.style.clipPath = clip = path;
    if (focusHint && !guide.open && !combatGuide?.open) {
      heading.focus({ preventScroll: true });
      focusHint = false;
    }
    animation = requestAnimationFrame(draw);
  }

  function show(id, element, { proceed, label = "Weiter" } = {}) {
    if (!active) return;
    step = id;
    target = element;
    continueStep = proceed;
    [heading.textContent, explanation.textContent] = steps[id];
    next.textContent = label;
    next.hidden = !proceed;
    hint.hidden = shade.hidden = false;
    focusHint = true;
    if (animation === undefined) draw();
  }

  function hide() {
    cancelAnimationFrame(animation);
    animation = step = target = undefined;
    hint.hidden = shade.hidden = true;
  }

  function finish() {
    if (!active) return;
    hide();
    active = false;
    bar.hidden = true;
    remember("gesehen");
    if (!guide.open && !combatGuide?.open && guideButton?.isConnected) guideButton.focus({ preventScroll: true });
  }

  function begin(isRegularRun) {
    hide();
    active = tutorialEnabled && isRegularRun && saved !== "gesehen";
    bar.hidden = !active;
    if (active && saved === "erneut") remember("offen");
  }

  function allows(element) {
    return !step || bar.contains(element) || guide.contains(element) || combatGuide?.contains(element) ||
      guideButton?.contains(element) || target.contains(element);
  }

  function preventOutside(event) {
    if (!allows(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function keepFocus(event) {
    if (event.target === target?.ownerDocument.defaultView.frameElement) return;
    if (!allows(event.target)) heading.focus({ preventScroll: true });
  }

  function keys(event) {
    if (!step || guide.open || combatGuide?.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      finish();
      return;
    }
    if (event.key !== "Tab") {
      preventOutside(event);
      return;
    }
    const selector = "button:not([disabled]), a[href], [tabindex]:not([tabindex^='-'])";
    const gameControls = [target, ...target.querySelectorAll(selector)].filter(element =>
      element.matches(selector) && element.tabIndex >= 0 && !element.closest("[hidden], [inert]") && element.getClientRects().length);
    const options = [skip, ...(guideButton?.isConnected ? [guideButton] : []), ...(next.hidden ? [] : [next]), ...gameControls];
    const index = options.indexOf(event.target);
    const offset = event.shiftKey ? -1 : 1;
    event.preventDefault();
    options[(index < 0 && event.shiftKey ? options.length - 1 : (index + offset + options.length) % options.length)].focus();
  }

  const listeners = { pointerdown: preventOutside, click: preventOutside, focusin: keepFocus, keydown: keys };
  for (const [type, handler] of Object.entries(listeners)) document.addEventListener(type, handler, true);

  function watchCombat(frame) {
    const doc = frame.contentDocument;
    const combatButton = doc.querySelector("#combat-guide-open");
    const dialog = doc.querySelector("#combat-guide");
    if (combatButton && dialog) {
      guideButton = combatButton;
      combatGuide = dialog;
      combatButton.removeAttribute("aria-controls");
      document.body.append(dialog);
    }
    const main = doc.querySelector("main");
    const confirm = doc.querySelector("#confirm");
    const board = doc.querySelector(".combat-board");
    let tricksSeen = false;
    let carrySeen = false;
    function revealSpot() {
      if (!target || !board.contains(target)) return;
      const bounds = target.getBoundingClientRect();
      const view = board.getBoundingClientRect();
      if (bounds.height >= view.height || bounds.top < view.top) board.scrollTop += bounds.top - view.top;
      else if (bounds.bottom > view.bottom) board.scrollTop += bounds.bottom - view.bottom;
    }
    function highlight(id, element, options) {
      if (step === id) return;
      show(id, element, options);
      revealSpot();
    }
    function finishTricks() {
      tricksSeen = true;
      hide();
    }
    function sync() {
      if (!active) return;
      if (main.dataset.step === "carry" && !carrySeen) {
        if (confirm.disabled) highlight("carry", doc.querySelector("#slots"));
        else highlight("carryConfirm", confirm);
      } else if (main.dataset.step === "layout" && !tricksSeen) {
        if (confirm.disabled) highlight("hand", doc.querySelector("#hand").parentElement);
        else highlight("lock", confirm);
      } else if (main.dataset.step === "manipulate" && !tricksSeen) {
        if (main.hasAttribute("data-targeting")) finishTricks();
        else highlight("tricks", doc.querySelector("#player-mps"), { proceed: finishTricks });
      } else if (step === "carryConfirm" && main.dataset.step !== "carry") {
        carrySeen = true;
        hide();
      }
    }
    const observer = new MutationObserver(sync);
    const boardSize = new ResizeObserver(revealSpot);
    boardSize.observe(board);
    observer.observe(main, { attributeFilter: ["data-step", "data-targeting"] });
    observer.observe(confirm, { attributeFilter: ["disabled"] });
    for (const [type, handler] of Object.entries(listeners)) doc.addEventListener(type, handler, true);
    sync();
    return () => {
      observer.disconnect();
      boardSize.disconnect();
      for (const [type, handler] of Object.entries(listeners)) doc.removeEventListener(type, handler, true);
      dialog?.remove();
      combatGuide = undefined;
    };
  }

  return {
    get active() { return active; },
    get step() { return step; },
    get canReplay() { return tutorialEnabled && saved === "gesehen"; },
    replay: () => remember("offen"),
    addGuide, allows, begin, finish, hide, show, watchCombat,
  };
}
