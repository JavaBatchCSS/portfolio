// Logique pure des filtres partagés (matrice, réalisations, liens entre pages). Sans accès au DOM.
export const KEYS = ["c", "s", "d", "q"];
const EMPTY = () => ({ c: "", s: "", d: "", q: "" });

/** "?c=c2&d=Froissartage" → { c: "C2", s: "", d: "froissartage", q: "" } */
export function parseFilters(search) {
  const params = new URLSearchParams(search);
  const f = EMPTY();
  f.c = (params.get("c") ?? "").trim().toUpperCase();
  f.s = (params.get("s") ?? "").trim().toUpperCase();
  f.d = (params.get("d") ?? "").trim().toLowerCase();
  f.q = (params.get("q") ?? "").trim();
  return f;
}

/** Chaîne de requête stable (ordre c, s, d, q) ; "" si aucun filtre actif. */
export function buildQuery(filters) {
  const params = new URLSearchParams();
  for (const k of KEYS) if (filters[k]) params.set(k, filters[k]);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export const href = (page, filters = {}, hash = "") => `${page}${buildQuery(filters)}${hash ? `#${hash}` : ""}`;

/** Vide les valeurs qui ne correspondent à aucun identifiant du référentiel. */
export function validate(filters, ref) {
  const out = { ...EMPTY(), ...filters };
  if (!ref.competences.some((x) => x.id === out.c)) out.c = "";
  if (!ref.situations.some((x) => x.id === out.s)) out.s = "";
  if (!ref.domaines.some((x) => x.id === out.d)) out.d = "";
  return out;
}

/** Une preuve satisfait-elle tous les filtres actifs (ET) ? Le domaine parent couvre ses branches. */
export function matches(preuve, filters, domaines) {
  if (filters.c && !preuve.competencies.includes(filters.c)) return false;
  if (filters.s && !preuve.situations.includes(filters.s)) return false;
  if (filters.d) {
    const parent = domaines.find((x) => x.id === preuve.domain)?.parent;
    if (preuve.domain !== filters.d && parent !== filters.d && !preuve.aussi?.includes(filters.d)) return false;
  }
  if (filters.q) {
    const haystack = [preuve.title, preuve.summary, preuve.context].join(" ").toLowerCase();
    if (!haystack.includes(filters.q.toLowerCase())) return false;
  }
  return true;
}
