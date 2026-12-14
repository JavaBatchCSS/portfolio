import { $, esc, loadJSON, picture, showError, text } from "./lib.js";
import { matches, href } from "./filters.js";
import { mountToolbar, describe } from "./filters-ui.js";
import { competenceChip, situationChip, domainChip } from "./chips.js";

const root = $("#proofs-root");
try {
  const [ref, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
  const { competences, situations, domaines } = ref;
  const cName = Object.fromEntries(competences.map((c) => [c.id, c.name]));
  const sName = Object.fromEntries(situations.map((s) => [s.id, s.name]));
  const dById = Object.fromEntries(domaines.map((d) => [d.id, d]));
  const sorted = [...preuves].sort((a, b) => b.year - a.year);

  $("#proofs-toolbar").className = "toolbar";
  const summary = $("#proofs-summary"), count = $("#proofs-count");

  const card = (p) => `
    <article class="proof" id="${p.id}">
      <header>
        <span class="tag">${esc(p.period)} · ${domainChip(dById[p.domain])}</span>
        <h2>${esc(p.title)}</h2>
        <div class="chips">${p.competencies.map((c) => competenceChip(c, cName[c])).join("")}${p.situations.map((s) => situationChip(s, sName[s])).join("")}</div>
      </header>
      ${(p.images || []).length ? `<div class="gallery">${p.images.map((i) => `<figure>${picture(i, p.alt[i], "(min-width: 900px) 33vw, 100vw")}</figure>`).join("")}</div>` : ""}
      <dl>
        <dt>Contexte</dt><dd>${esc(p.context)}</dd>
        <dt>Résultat</dt><dd>${esc(p.summary)}</dd>
        <dt>Mon rôle</dt><dd>${text(p.role)}</dd>
        <dt>Retour</dt><dd>${text(p.reflection)}</dd>
        <dt>Naviguer</dt><dd class="links">${[
          p.link ? `<a href="${esc(p.link)}">Voir dans l'étude de cas</a>` : "",
          `<a href="competences.html#row-${p.id}">Voir dans la matrice</a>`,
          `<a href="${href("realisations.html", { d: p.domain })}">Autres réalisations : ${esc(dById[p.domain].name)}</a>`,
          ...(p.docs || []).map((d) => `<a href="${esc(d.href)}">${esc(d.label)}</a>`),
        ].filter(Boolean).join(" · ")}</dd>
      </dl>
    </article>`;

  const render = (f) => {
    const rows = sorted.filter((p) => matches(p, f, domaines));
    root.innerHTML = rows.map(card).join("") || '<p>Aucune réalisation ne correspond à ces filtres. <a href="realisations.html">Réinitialiser</a></p>';
    count.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
    summary.textContent = describe(f, ref);
  };
  mountToolbar($("#proofs-toolbar"), ref, render);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) { showError(root, error); }
