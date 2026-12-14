import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const exists = (p) => existsSync(new URL(`../${p}`, import.meta.url));

const pieces = load("pieces");
const steps = load("assemblage");
const referentiel = load("competences");
const preuves = load("preuves");
const site = load("site");

test("liste des pièces : 14 références, 39 pièces, 81,4 m (PDF version D)", () => {
  assert.equal(pieces.length, 14);
  assert.equal(pieces.reduce((s, p) => s + p.qty, 0), 39);
  const total = pieces.reduce((s, p) => s + p.qty * p.length, 0);
  assert.ok(Math.abs(total - 81.4) < 1e-9, `total ${total}`);
});

test("chaque pièce a une coupe égale à quantité × longueur", () => {
  for (const p of pieces) assert.ok(Math.abs(p.cut - p.qty * p.length) < 1e-9, p.ref);
});

test("assemblage : 16 étapes numérotées, cumul croissant jusqu'à 39 pièces", () => {
  assert.equal(steps.length, 16);
  steps.forEach((s, i) => assert.equal(s.step, i + 1));
  let prev = 0;
  for (const s of steps) { assert.ok(s.cumul >= prev, `étape ${s.step}`); prev = s.cumul; }
  assert.equal(steps[14].cumul, 39);
});

test("assemblage : les quantités par référence recoupent la liste des pièces", () => {
  const used = {};
  for (const s of steps) for (const [ref, q] of Object.entries(s.pieces)) used[ref] = (used[ref] || 0) + q;
  for (const p of pieces) assert.equal(used[p.id] || 0, p.qty, `quantité de ${p.id}`);
  for (const ref of Object.keys(used)) assert.ok(pieces.some((p) => p.id === ref), `référence inconnue ${ref}`);
});

test("chaque étape a une image", () => {
  for (const s of steps) assert.ok(exists(`assets/img/etapes/${String(s.step).padStart(2, "0")}.webp`), `étape ${s.step}`);
});

test("référentiel : C1..C4 et BE, BM, OPI", () => {
  assert.deepEqual(referentiel.competences.map((c) => c.id), ["C1", "C2", "C3", "C4"]);
  assert.deepEqual(referentiel.situations.map((s) => s.id), ["BE", "BM", "OPI"]);
});

test("preuves : compétences, situations, images et documents valides", () => {
  const cIds = referentiel.competences.map((c) => c.id);
  const sIds = referentiel.situations.map((s) => s.id);
  const ids = new Set();
  for (const p of preuves) {
    assert.ok(!ids.has(p.id), `id en double ${p.id}`); ids.add(p.id);
    assert.ok(p.competencies.length > 0, p.id);
    p.competencies.forEach((c) => assert.ok(cIds.includes(c), `${p.id}: ${c}`));
    p.situations.forEach((s) => assert.ok(sIds.includes(s), `${p.id}: ${s}`));
    (p.images || []).forEach((i) => { assert.ok(exists(`assets/img/${i}-800.webp`), i); assert.ok(typeof p.alt?.[i] === "string", `alt manquant ${i}`); });
    (p.docs || []).forEach((d) => assert.ok(exists(d.href), d.href));
  }
});

test("identité : nom et e-mail renseignés, e-mail bien formé, aucun e-mail dans les autres données", () => {
  assert.notEqual(site.name, "Prénom Nom");
  assert.match(site.email, /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
  assert.ok(!JSON.stringify([preuves, referentiel, pieces, steps]).includes("@"));
});
