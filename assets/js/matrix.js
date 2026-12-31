import { $, esc, loadJSON, showError } from "./lib.js";
import { matches, parseFilters, buildQuery, validate } from "./filters.js";

const prive = new URLSearchParams(location.search).has("prive");
const THEMES = [
  { cle: "scout", nom: "Scoutisme", d: ["froissartage"], filtre: "scoutisme" },
  { cle: "info", nom: "Informatique", d: ["informatique"], filtre: "informatique" },
  { cle: "but", nom: "BUT GMP", d: ["but"], filtre: "but" },
  { cle: "lycee", nom: "Au lycée", d: ["lycee"], filtre: "lycee" },
  { cle: "perso", nom: "Projets perso", d: ["perso"], filtre: "perso" },
  { cle: "stage", nom: "Stage", d: ["stage"], filtre: "stage" },
];
const AVEC_FICHE = ["but", "perso", "lycee", "stage"];

const root = $("#matrix-root");
try {
  const [ref, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
  const { competences, situations } = ref;
  const sorted = [...preuves].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, "fr"));
  const fiche = (p) => (AVEC_FICHE.includes(p.domain) || p.page ? `${p.id}.html` : p.link || `realisations.html#${p.id}`);
  let f = validate(parseFilters(location.search), ref);

  const bouton = (k, v, texte, cls = "") => `<button type="button" class="puce ${cls}" data-k="${k}" data-v="${v}">${texte}</button>`;
  root.innerHTML = `
    <div class="mx-comp" role="group" aria-label="Filtrer par compétence">
      ${competences.map((c) => `<button type="button" class="mx-tuile" data-k="c" data-v="${c.id}" title="${esc(c.summary)}">
        <b>${c.id}</b><span>${esc(c.name)}</span><em></em><i aria-hidden="true"></i></button>`).join("")}
    </div>
    <div class="mx-filtres">
      <div role="group" aria-label="Filtrer par thème">${THEMES.map((t) => bouton("d", t.filtre, t.nom, `f-${t.cle}`)).join("")}</div>
      <div role="group" aria-label="Filtrer par situation">${situations.map((s) => bouton("s", s.id, `${s.id} <small>${esc(s.name)}</small>`)).join("")}</div>
      <input type="search" data-q placeholder="Rechercher une réalisation" aria-label="Rechercher une réalisation" autocomplete="off">
    </div>
    <p class="mx-compte"><span aria-live="polite"></span> <button type="button" class="mx-raz">Tout afficher</button></p>
    <div class="mx-liste"></div>`;

  const liste = $(".mx-liste", root), compte = $(".mx-compte span", root), raz = $(".mx-raz", root), champ = $("[data-q]", root);

  const ligne = (p, cle) => `
    <li class="mx-ligne f-${cle}" id="row-${p.id}">
      ${p.images?.length ? `<img src="assets/img/${esc(p.images[0])}-800.webp" alt="" loading="lazy">` : '<span class="mx-vide" aria-hidden="true"></span>'}
      <div class="mx-titre"><a href="${esc(fiche(p))}">${esc(p.title)}</a>
        <span>${!prive && p.period.startsWith("À compléter") ? "" : `${esc(p.period)} · `}${p.situations.join(" ")}</span></div>
      <ul class="mx-cases">${competences.map((c) => p.competencies.includes(c.id)
        ? `<li class="on" title="${esc(c.name)}">${c.id}</li>`
        : `<li aria-hidden="true">${c.id}</li>`).join("")}</ul>
    </li>`;

  const render = () => {
    const rows = sorted.filter((p) => matches(p, f, ref.domaines));
    // Un élément classé dans deux thèmes apparaît sous son thème principal, sauf si l'on filtre sur le second.
    liste.innerHTML = THEMES.map((t) => {
      const g = rows.filter((p) => (f.d && f.d === t.filtre) || ((!f.d || f.d === "scoutisme") && t.d.includes(p.domain)));
      return g.length ? `<section><h3 class="f-${t.cle}">${t.nom} <small>${g.length}</small></h3><ul>${g.map((p) => ligne(p, t.cle)).join("")}</ul></section>` : "";
    }).join("") || (rows.length ? `<section><ul>${rows.map((p) => ligne(p, "scout")).join("")}</ul></section>` : "<p>Aucune réalisation ne correspond à ces filtres.</p>");

    // Chaque tuile indique combien de réalisations (selon les autres filtres) mobilisent la compétence.
    const base = sorted.filter((p) => matches(p, { ...f, c: "" }, ref.domaines));
    competences.forEach((c) => {
      const tuile = $(`.mx-tuile[data-v="${c.id}"]`, root), n = base.filter((p) => p.competencies.includes(c.id)).length;
      tuile.querySelector("em").textContent = `${n} réalisation${n > 1 ? "s" : ""}`;
      tuile.style.setProperty("--part", `${base.length ? Math.round((100 * n) / base.length) : 0}%`);
    });
    root.querySelectorAll("[data-k]").forEach((b) => b.setAttribute("aria-pressed", String(f[b.dataset.k] === b.dataset.v)));
    compte.textContent = `${rows.length} réalisation${rows.length > 1 ? "s" : ""} sur ${sorted.length}`;
    raz.hidden = !(f.c || f.s || f.d || f.q);
  };

  const appliquer = () => {
    let q = buildQuery(f);
    if (prive) q += q ? "&prive" : "?prive";
    history.replaceState(null, "", `${location.pathname}${q}${location.hash}`);
    render();
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (b) { f[b.dataset.k] = f[b.dataset.k] === b.dataset.v ? "" : b.dataset.v; appliquer(); }
    if (e.target === raz) { f = { c: "", s: "", d: "", q: "" }; champ.value = ""; appliquer(); }
  });
  champ.value = f.q;
  champ.addEventListener("input", () => { f.q = champ.value.trim(); appliquer(); });
  render();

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
