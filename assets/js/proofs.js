import { $, esc, loadJSON, picture, showError, text } from "./lib.js";
import { matches } from "./filters.js";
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

  const AVEC_FICHE = ["but", "perso", "lycee", "stage"];
  const card = (p) => {
    const imgs = p.images || [];
    const fiche = AVEC_FICHE.includes(p.domain) || p.page ? `${p.id}.html` : p.link;
    // Une seule vignette au repos ; les autres apparaissent avec les détails. Un clic agrandit.
    const photos = imgs.length ? `<div class="pr-photos gallery-grid">${imgs.map((i) => `<figure><a href="assets/img/${esc(i)}-1600.webp" aria-label="Agrandir : ${esc(p.alt[i])}">${picture(i, p.alt[i], "150px")}</a><figcaption class="sr-only">${esc(p.alt[i])}</figcaption></figure>`).join("")}${imgs.length > 1 ? `<span class="pr-nb" aria-hidden="true">${imgs.length} photos</span>` : ""}</div>` : '<span class="pr-photos pr-vide" aria-hidden="true"></span>';
    return `
    <article class="proof" id="${p.id}">
      ${photos}
      <div class="pr-corps">
        <span class="tag">${!prive && p.period.startsWith("À compléter") ? "" : `${esc(p.period)} · `}${domainChip(dById[p.domain])}</span>
        <h3>${fiche ? `<a href="${esc(fiche)}">${esc(p.title)}</a>` : esc(p.title)}</h3>
        <p class="pr-resume">${esc(p.summary)}</p>
        <details>
          <summary>Détails</summary>
          <dl>
            <dt>Contexte</dt><dd>${esc(p.context)}</dd>
            ${ligne("Mon rôle", p.role)}
            ${ligne("Retour", p.reflection)}
          </dl>
          <div class="chips">${p.competencies.map((c) => competenceChip(c, cName[c])).join("")}${p.situations.map((s) => situationChip(s, sName[s])).join("")}</div>
          <p class="links">${[
            fiche ? `<a href="${esc(fiche)}">Lire la fiche</a>` : "",
            `<a href="competences.html#row-${p.id}">Voir dans la matrice</a>`,
            ...(p.docs || []).map((d) => `<a href="${esc(d.href)}">${esc(d.label)}</a>`),
          ].filter(Boolean).join(" · ")}</p>
        </details>
      </div>
    </article>`;
  };

  const render = (f) => {
    const rows = sorted.filter((p) => matches(p, f, domaines));
    const groups = (ref.themes || []).map((t) => ({ t, rows: rows.filter((p) => p.theme === t.id) })).filter((g) => g.rows.length);
    const index = groups.length > 1 ? `<nav class="theme-index" aria-label="Thèmes">${groups.map((g) => `<a href="#theme-${g.t.id}">${esc(g.t.name)} <b>${g.rows.length}</b></a>`).join("")}</nav>` : "";
    root.innerHTML = index + groups.map((g) => `<section class="theme" id="theme-${g.t.id}"><h2>${esc(g.t.name)}</h2><p class="theme-sum">${esc(g.t.summary)}</p><div class="theme-cards">${g.rows.map(card).join("")}</div></section>`).join("") || '<p>Aucune réalisation ne correspond à ces filtres. <a href="realisations.html">Réinitialiser</a></p>';
    count.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
    summary.textContent = describe(f, ref);
  };
  mountToolbar($("#proofs-toolbar"), ref, render);
  const vise = location.hash && document.getElementById(location.hash.slice(1));
  if (vise) { const d = vise.querySelector("details"); if (d) d.open = true; vise.scrollIntoView(); }
} catch (error) { showError(root, error); }
