import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFilters, buildQuery, matches, href, validate } from "../assets/js/filters.js";

const domaines = [
  { id: "scoutisme", name: "Scoutisme" },
  { id: "froissartage", name: "Froissartage", parent: "scoutisme" },
  { id: "informatique", name: "Service informatique", parent: "scoutisme" },
  { id: "but", name: "BUT GMP" },
];
const ref = {
  competences: [{ id: "C1" }, { id: "C2" }, { id: "C3" }, { id: "C4" }],
  situations: [{ id: "BE" }, { id: "BM" }, { id: "OPI" }],
  domaines,
};
const p = (o) => ({ id: "x", title: "Titre", summary: "Résumé", context: "", competencies: ["C2"], situations: ["BE"], domain: "froissartage", ...o });

test("parseFilters normalise la casse et ignore les paramètres inconnus", () => {
  assert.deepEqual(parseFilters("?c=c2&s=bm&d=Froissartage&q=%20tente%20&zzz=1"), { c: "C2", s: "BM", d: "froissartage", q: "tente" });
  assert.deepEqual(parseFilters(""), { c: "", s: "", d: "", q: "" });
});

test("buildQuery : ordre stable, valeurs vides omises, encodage", () => {
  assert.equal(buildQuery({ c: "", s: "", d: "", q: "" }), "");
  assert.equal(buildQuery({ q: "mi-bois é", d: "but", s: "BM", c: "C2" }), "?c=C2&s=BM&d=but&q=mi-bois+%C3%A9");
});

test("aller-retour parse ∘ build", () => {
  const f = { c: "C3", s: "OPI", d: "informatique", q: "boutique gdb" };
  assert.deepEqual(parseFilters(buildQuery(f)), f);
});

test("href assemble page, filtres et ancre", () => {
  assert.equal(href("competences.html", { c: "C1", s: "BE" }, "matrice"), "competences.html?c=C1&s=BE#matrice");
  assert.equal(href("realisations.html", {}), "realisations.html");
});

test("matches : une preuve peut relever d'un second thème (aussi)", () => {
  const x = p({ domain: "froissartage", aussi: ["perso"] });
  assert.ok(matches(x, { d: "perso" }, domaines));
  assert.ok(matches(x, { d: "froissartage" }, domaines));
  assert.ok(!matches(x, { d: "but" }, domaines));
});
test("matches : le domaine parent (scoutisme) couvre ses branches", () => {
  assert.ok(matches(p({ domain: "froissartage" }), { d: "scoutisme" }, domaines));
  assert.ok(matches(p({ domain: "informatique" }), { d: "scoutisme" }, domaines));
  assert.ok(!matches(p({ domain: "but" }), { d: "scoutisme" }, domaines));
  assert.ok(!matches(p({ domain: "informatique" }), { d: "froissartage" }, domaines));
});

test("matches : critères combinés en ET, texte insensible à la casse", () => {
  const x = p({ competencies: ["C2", "C3"], situations: ["BM"], title: "Gamme d'assemblage" });
  assert.ok(matches(x, { c: "C3", s: "BM" }, domaines));
  assert.ok(!matches(x, { c: "C1" }, domaines));
  assert.ok(!matches(x, { c: "C3", s: "BE" }, domaines));
  assert.ok(matches(x, { q: "ASSEMBLAGE" }, domaines));
  assert.ok(!matches(x, { q: "introuvable" }, domaines));
  assert.ok(matches(x, {}, domaines));
});

test("validate vide les identifiants inconnus", () => {
  assert.deepEqual(validate({ c: "C9", s: "BM", d: "nimporte", q: "a" }, ref), { c: "", s: "BM", d: "", q: "a" });
});
