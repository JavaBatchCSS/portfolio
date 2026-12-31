import { $, esc, loadJSON, showError } from "./lib.js";
import { matches } from "./filters.js";
import { mountToolbar, describe } from "./filters-ui.js";
import { competenceChip, situationChip } from "./chips.js";

const prive = new URLSearchParams(location.search).has("prive");

const root = $("#matrix-root");
try {
  const [ref, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
  const { competences, situations, domaines } = ref;
  const domainName = Object.fromEntries(domaines.map((d) => [d.id, d.name]));
  const sorted = [...preuves].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, "fr"));

  const head = competences.map((c) => `<th class="mark" scope="col" title="${esc(c.summary)}"><a href="competences.html?c=${c.id}#matrice">${c.id}</a><br><span style="font-weight:400">${esc(c.name)}</span></th>`).join("");
  root.innerHTML = `
    <div class="toolbar" id="toolbar"></div>
    <p class="active-filters" aria-live="polite"></p>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Matrice des preuves, défilement horizontal possible">
      <table class="matrix">
        <thead><tr><th scope="col">Réalisation</th><th scope="col">Situations</th>${head}</tr></thead>
        <tbody></tbody>
        <caption>Un point signale une compétence mobilisée ; cliquer sur un point ouvre la preuve. Chaque pastille filtre la matrice.</caption>
      </table>
    </div>
    <p class="count" aria-live="polite"></p>`;

  const body = $("tbody", root), count = $(".count", root), summary = $(".active-filters", root);

  const render = (f) => {
    const rows = sorted.filter((p) => matches(p, f, domaines));
    body.innerHTML = rows.map((p) => `
      <tr id="row-${p.id}">
        <td><a href="realisations.html#${p.id}">${esc(p.title)}</a>
          <span class="origin">${!prive && p.period.startsWith("À compléter") ? "" : `${esc(p.period)} · `}<a href="realisations.html?d=${p.domain}">${esc(domainName[p.domain])}</a></span></td>
        <td><div class="chips">${p.situations.map((s) => situationChip(s, situations.find((x) => x.id === s)?.name)).join("")}</div></td>
        ${competences.map((c) => `<td class="mark${p.competencies.includes(c.id) ? " on" : ""}" data-c="${c.id}">${p.competencies.includes(c.id)
          ? `<a class="dot-link" href="realisations.html#${p.id}" aria-label="${c.id} mobilisée : voir la preuve « ${esc(p.title)} »"><span class="dot"></span></a>`
          : '<span class="sr-only">non</span>'}</td>`).join("")}
      </tr>`).join("") || `<tr><td colspan="${2 + competences.length}">Aucune réalisation ne correspond à ces filtres. <a href="competences.html">Réinitialiser</a></td></tr>`;
    count.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
    summary.textContent = describe(f, ref);
  };
  mountToolbar($("#toolbar", root), ref, render);

  // Lien profond vers une ligne : competences.html#row-<id>
  const target = location.hash.startsWith("#row-") ? document.getElementById(location.hash.slice(1)) : null;
  if (target) { target.scrollIntoView({ block: "center" }); target.classList.add("flash"); }

  $("#referentiel-root").innerHTML = situations.map((s) => `
    <article class="card" id="situation-${s.id}">
      <span class="tag"><a href="competences.html?s=${s.id}#matrice">${s.id} · voir les réalisations</a></span><h3>${esc(s.name)}</h3>
      <p><strong>${esc(s.subtitle)}.</strong> ${esc(s.description)}</p>
      <ul>${competences.map((c) => `<li><a href="competences.html?c=${c.id}&amp;s=${s.id}#matrice"><strong>${c.id}</strong></a> — ${esc(s.actions[c.id])}</li>`).join("")}</ul>
    </article>`).join("");
} catch (error) { showError(root, error); }
