"use strict";

globalThis.wichtelFigurengruppen = (() => {
  const groups = {
    it: { name: "IT & Hardware", code: "IT&HW" },
    project: { name: "Projektleitung & Orga", code: "PL&O" },
    art: { name: "Artists", code: "ART" },
    management: { name: "Geschäftsführung", code: "CEO" },
  };

  function groupEffects(group, opponent) {
    if (opponent === "management" && ["it", "project", "art"].includes(group)) {
      return { miss: [8, "Gruppenvorteil " + groups.management.code] };
    }
    if (group === "project" && opponent === "it") return { miss: [8, "Gruppenvorteil " + groups.it.code] };
    if (group === "art" && opponent === "it") return { critical: [8, "Gruppenvorteil " + groups.art.code] };
    if (group === "project" && opponent === "art") return { guard: [2, "Gruppenvorteil " + groups.project.code] };
    return {};
  }

  return { groups, groupEffects };
})();
