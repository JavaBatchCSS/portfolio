import { esc } from "./lib.js";
import { buildQuery, parseFilters, validate } from "./filters.js";

/**
 * Barre de filtres commune (matrice, réalisations).
 * L'état vit dans l'URL (?c=&s=&d=&q=) : chaque vue filtrée est un lien partageable.
 */
export function mountToolbar(root, ref, onChange) {
  const options = (items, label) => `<option value="">${label}</option>${items.join("")}`;
  const domainOptions = ref.domaines.map((d) => `<option value="${d.id}">${d.parent ? "↳ " : ""}${esc(d.name)}</option>`);
  root.innerHTML = `
    <label>Rechercher<input data-f="q" type="search" placeholder="mot-clé…" autocomplete="off"></label>
    <label>Domaine<select data-f="d">${options(domainOptions, "Tous")}</select></label>
    <label>Situation<select data-f="s">${options(ref.situations.map((s) => `<option value="${s.id}">${s.id} · ${esc(s.name)}</option>`), "Toutes")}</select></label>
    <label>Compétence<select data-f="c">${options(ref.competences.map((c) => `<option value="${c.id}">${c.id} · ${esc(c.name)}</option>`), "Toutes")}</select></label>
    <a class="reset" href="${location.pathname.split("/").pop() || "index.html"}">Réinitialiser</a>`;

  const field = (k) => root.querySelector(`[data-f="${k}"]`);
  const read = () => Object.fromEntries(["c", "s", "d", "q"].map((k) => [k, field(k).value.trim()]));
  const write = (f) => ["c", "s", "d", "q"].forEach((k) => { field(k).value = f[k]; });

  const initial = validate(parseFilters(location.search), ref);
  write(initial);
  root.addEventListener("input", () => {
    const f = read();
    let q = buildQuery(f);
    if (new URLSearchParams(location.search).has("prive")) q += q ? "&prive" : "?prive";
    history.replaceState(null, "", `${location.pathname}${q}${location.hash}`);
    onChange(f);
  });
  onChange(initial);
  return { read, write };
}

/** Résumé des filtres actifs, en clair, pour lecteurs d'écran et relecture. */
export function describe(f, ref) {
  const parts = [];
  if (f.d) parts.push(`domaine : ${ref.domaines.find((d) => d.id === f.d)?.name}`);
  if (f.s) parts.push(`situation : ${f.s}`);
  if (f.c) parts.push(`compétence : ${f.c}`);
  if (f.q) parts.push(`mot-clé : « ${f.q} »`);
  return parts.join(" · ");
}
