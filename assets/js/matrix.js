import { $, esc, loadJSON, showError } from "./lib.js";

const root = $("#matrix-root");
try {
  const [{ competences, situations }, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
  const sorted = [...preuves].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, "fr"));

  const head = competences.map((c) => `<th class="mark" scope="col" title="${esc(c.summary)}">${c.id}<br><span style="font-weight:400">${esc(c.name)}</span></th>`).join("");
  root.innerHTML = `
    <div class="toolbar">
      <label>Rechercher<input id="q" type="search" placeholder="mot-clé…" autocomplete="off"></label>
      <label>Situation professionnelle<select id="sit"><option value="">Toutes</option>${situations.map((s) => `<option value="${s.id}">${s.id} · ${esc(s.name)}</option>`).join("")}</select></label>
      <label>Compétence<select id="comp"><option value="">Toutes</option>${competences.map((c) => `<option value="${c.id}">${c.id} · ${esc(c.name)}</option>`).join("")}</select></label>
    </div>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Matrice des preuves, défilement horizontal possible">
      <table class="matrix">
        <thead><tr><th scope="col">Réalisation</th><th scope="col">Situations</th>${head}</tr></thead>
        <tbody></tbody>
        <caption>Un point signale une compétence mobilisée par la réalisation. Les réalisations « avant BUT » viennent du scoutisme.</caption>
      </table>
    </div>
    <p class="count" aria-live="polite"></p>`;

  const body = $("tbody", root), count = $(".count", root);
  const q = $("#q", root), sit = $("#sit", root), comp = $("#comp", root);

  const render = () => {
    const term = q.value.trim().toLowerCase();
    const rows = sorted.filter((p) =>
      (!sit.value || p.situations.includes(sit.value)) &&
      (!comp.value || p.competencies.includes(comp.value)) &&
      (!term || [p.title, p.summary, p.ue, p.context].join(" ").toLowerCase().includes(term)));
    body.innerHTML = rows.map((p) => `
      <tr>
        <td><a href="realisations.html#${p.id}">${esc(p.title)}</a><span class="origin">${esc(p.period)} · ${esc(p.ue)}</span></td>
        <td><div class="chips">${p.situations.map((s) => `<span class="chip situation">${s}</span>`).join("")}</div></td>
        ${competences.map((c) => `<td class="mark">${p.competencies.includes(c.id) ? `<span class="dot" role="img" aria-label="${c.id} mobilisée"></span>` : '<span class="sr-only">non</span>'}</td>`).join("")}
      </tr>`).join("") || `<tr><td colspan="${2 + competences.length}">Aucune réalisation ne correspond à ces filtres.</td></tr>`;
    count.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
  };
  [q, sit, comp].forEach((el) => el.addEventListener("input", render));
  render();

  $("#referentiel-root").innerHTML = situations.map((s) => `
    <article class="card">
      <span class="tag">${s.id}</span><h3>${esc(s.name)}</h3>
      <p><strong>${esc(s.subtitle)}.</strong> ${esc(s.description)}</p>
      <ul>${competences.map((c) => `<li><strong>${c.id}</strong> — ${esc(s.actions[c.id])}</li>`).join("")}</ul>
    </article>`).join("");
} catch (error) { showError(root, error); }
