import { esc } from "./lib.js";
import { href } from "./filters.js";

// Pastilles cliquables : chaque pastille mène à la vue filtrée correspondante.
export const competenceChip = (c, name = "") =>
  `<a class="chip" href="${href("competences.html", { c: c.id ?? c }, "matrice")}" title="Voir toutes les réalisations ${esc(c.id ?? c)}">${esc(c.id ?? c)}${name ? ` ${esc(name)}` : ""}</a>`;

export const situationChip = (s, name = "") =>
  `<a class="chip situation" href="${href("competences.html", { s: s.id ?? s }, "matrice")}" title="Voir toutes les réalisations ${esc(s.id ?? s)}${name ? ` · ${esc(name)}` : ""}">${esc(s.id ?? s)}</a>`;

export const domainChip = (d, page = "realisations.html") =>
  `<a class="chip domain" href="${href(page, { d: d.id })}">${esc(d.name)}</a>`;
