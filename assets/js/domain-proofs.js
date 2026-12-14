import { $$, esc, loadJSON } from "./lib.js";
import { matches, href } from "./filters.js";
import { competenceChip, situationChip } from "./chips.js";

// <div data-proofs-domain="froissartage"> : liste compacte des preuves d'un domaine, avec liens.
const targets = $$("[data-proofs-domain]");
if (targets.length) {
  try {
    const [ref, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
    for (const el of targets) {
      const d = el.dataset.proofsDomain;
      const rows = preuves.filter((p) => matches(p, { d }, ref.domaines)).sort((a, b) => b.year - a.year);
      el.innerHTML = `<ul class="proof-list">${rows.map((p) => `
        <li><a href="realisations.html#${p.id}"><strong>${esc(p.title)}</strong></a>
          <span class="chips">${p.competencies.map((c) => competenceChip(c)).join("")}${p.situations.map((s) => situationChip(s)).join("")}</span></li>`).join("")}</ul>
        <p><a href="${href("realisations.html", { d })}">Toutes les réalisations de ce domaine →</a> · <a href="${href("competences.html", { d }, "matrice")}">Les voir dans la matrice →</a></p>`;
    }
  } catch (error) { console.error(error); }
}
