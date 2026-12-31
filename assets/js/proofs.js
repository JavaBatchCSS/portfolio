import { $, esc, loadJSON, picture, showError, text } from "./lib.js";
import { matches, href } from "./filters.js";
import { mountToolbar, describe } from "./filters-ui.js";
import { competenceChip, situationChip, domainChip } from "./chips.js";

// En version publique, les champs encore à rédiger ne sont pas affichés.
const prive = new URLSearchParams(location.search).has("prive");
const ligne = (nom, t) => (!prive && String(t).startsWith("À compléter") ? "" : `<dt>${nom}</dt><dd>${text(t)}</dd>`);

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
        <span class="tag">${!prive && p.period.startsWith("À compléter") ? "" : `${esc(p.period)} · `}${domainChip(dById[p.domain])}</span>
        <h3>${esc(p.title)}</h3>
        <div class="chips">${p.competencies.map((c) => competenceChip(c, cName[c])).join("")}${p.situations.map((s) => situationChip(s, sName[s])).join("")}</div>
      </header>
      ${(p.images || []).length >= 3 ? `<div class="gallery gallery-grid">${p.images.map((i) => `<figure><a href="assets/img/${esc(i)}-1600.webp">${picture(i, p.alt[i], "(min-width: 900px) 25vw, 50vw")}</a><figcaption>${esc(p.alt[i])}</figcaption></figure>`).join("")}</div>` : (p.images || []).length ? `<div class="gallery">${p.images.map((i) => `<figure>${picture(i, p.alt[i], "(min-width: 900px) 33vw, 100vw")}</figure>`).join("")}</div>` : ""}
      <dl>
        <dt>Contexte</dt><dd>${esc(p.context)}</dd>
        <dt>Résultat</dt><dd>${esc(p.summary)}</dd>
        ${ligne("Mon rôle", p.role)}
        ${ligne("Retour", p.reflection)}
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
    const groups = (ref.themes || []).map((t) => ({ t, rows: rows.filter((p) => p.theme === t.id) })).filter((g) => g.rows.length);
    const index = groups.length > 1 ? `<nav class="theme-index" aria-label="Thèmes">${groups.map((g) => `<a href="#theme-${g.t.id}">${esc(g.t.name)} <b>${g.rows.length}</b></a>`).join("")}</nav>` : "";
    root.innerHTML = index + groups.map((g) => `<section class="theme" id="theme-${g.t.id}"><h2>${esc(g.t.name)}</h2><p class="theme-sum">${esc(g.t.summary)}</p><div class="theme-cards">${g.rows.map(card).join("")}</div></section>`).join("") || '<p>Aucune réalisation ne correspond à ces filtres. <a href="realisations.html">Réinitialiser</a></p>';
    count.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
    summary.textContent = describe(f, ref);
  };
  mountToolbar($("#proofs-toolbar"), ref, render);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) { showError(root, error); }
