import { el } from "./bueroweg-dom.mjs";
import { STAT_BADGES } from "./spielwerte.mjs?v=13";

export function statTag(parent, { label, color }) {
  const tag = el(parent, "span", label, "office-stat-tag");
  tag.style.setProperty("--stat-bar", color);
  return tag;
}

export function statChange(parent, { stat, label, delta, state, hint, unit = "" }) {
  const marker = el(parent, "span", "", "office-special-stat-marker");
  if (stat) {
    const badge = STAT_BADGES[stat];
    statTag(marker, { ...badge, label: label ?? badge.label });
  } else el(marker, "span", label, "office-special-marker-label");
  const value = state ?? `${delta < 0 ? "−" : "+"}${Math.abs(delta)}${unit}`;
  const amount = el(marker, "strong", value, "office-special-marker-value");
  const benefit = stat === "miss" ? -delta : delta;
  if (benefit) amount.dataset.direction = benefit > 0 ? "positive" : "negative";
  if (hint) amount.title = hint;
  return marker;
}
