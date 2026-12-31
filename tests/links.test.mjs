import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { parseFilters, validate } from "../assets/js/filters.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));
const referentiel = JSON.parse(read("data/competences.json"));
const preuves = JSON.parse(read("data/preuves.json"));
const proofIds = new Set(preuves.map((p) => p.id));

test("pages HTML : socle, sous-pages de la tente et une page par preuve BUT ou perso", () => {
  const base = [...Array.from({ length: 10 }, (_, i) => `annee-${2017 + i}.html`), "arbre-installation.html", "boutique-gdb.html", "but-gmp.html", "competences.html", "index.html", "lycee.html", "perso.html", "profil.html", "projet-tente.html", "realisations.html", "recherche.html", "scoutisme-apport.html", "scoutisme.html", "service-informatique.html", "tente-2023.html", "tente-2024.html", "tente-2025.html", "tente-2026.html"];
  const proofPages = preuves.filter((p) => ["but", "perso", "lycee", "stage"].includes(p.domain) || p.page).map((p) => `${p.id}.html`);
  assert.deepEqual([...pages].sort(), [...base, ...proofPages].sort());
});

const idsOf = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
// Ancres générées par le JavaScript : une par preuve (réalisations) et une ligne par preuve (matrice).
const dynamic = (path, hash) => (path === "realisations.html" && proofIds.has(hash)) || (path === "competences.html" && hash.startsWith("row-") && proofIds.has(hash.slice(4)));

test("tous les liens, images et scripts locaux existent ; ancres résolues", () => {
  for (const page of pages) {
    const html = read(page);
    const ids = idsOf(html);
    for (const [, , url] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(url)) continue;
      const [rest, hash] = url.split("#");
      const path = rest.split("?")[0];
      if (path === "") { if (hash) assert.ok(ids.has(hash), `${page}: ancre #${hash}`); continue; }
      assert.ok(existsSync(new URL(path, root)), `${page}: ${path} introuvable`);
      if (hash && path.endsWith(".html")) assert.ok(idsOf(read(path)).has(hash) || dynamic(path, hash), `${page}: ${path}#${hash}`);
    }
  }
});

test("liens de preuves (champ link) : page et ancre existent", () => {
  for (const p of preuves) {
    if (!p.link) continue;
    const [path, hash] = p.link.split("#");
    assert.ok(existsSync(new URL(path, root)), `${p.id}: ${path}`);
    if (hash) assert.ok(idsOf(read(path)).has(hash), `${p.id}: ${p.link}`);
  }
});

test("tous les filtres ?c= ?s= ?d= des liens sont valides", () => {
  const ref = referentiel;
  let seen = 0;
  const files = [...pages, "data/competences.json", "data/preuves.json"];
  for (const f of files) {
    for (const [, query] of read(f).matchAll(/\.html\?([^"#]+)/g)) {
      const params = new URLSearchParams(query.replace(/&amp;/g, "&"));
      const filters = parseFilters(`?${params}`);
      assert.deepEqual(validate(filters, ref), filters, `${f}: ?${query}`);
      seen++;
    }
  }
  assert.ok(seen > 20, `seulement ${seen} liens filtrés`);
});

test("aucune ressource externe au chargement (hors liens sortants)", () => {
  for (const page of pages) assert.ok(!/\ssrc="https?:\/\//.test(read(page)) && !/<link\b[^>]*href="https?:\/\//.test(read(page)), `${page} charge une ressource externe`);
});

test("chaque image a un texte alternatif", () => {
  for (const page of pages) for (const [tag] of read(page).matchAll(/<img\b[^>]*>/g)) assert.match(tag, /site-logo/.test(tag) ? /\balt="[^"]*"/ : /\balt="[^"]+"/, `${page}: ${tag.slice(0, 80)}`);
});

test("aucun lien Apps Script privé ni identifiant de document dans le dépôt", () => {
  const walk = (dir) => readdirSync(new URL(dir, root)).flatMap((n) => {
    if ([".git", "node_modules", "vendor"].includes(n)) return [];
    const rel = dir + n;
    return statSync(new URL(rel, root)).isDirectory() ? walk(rel + "/") : [rel];
  });
  for (const f of walk("").filter((x) => /\.(html|json|js|mjs|md|css|svg|py)$/.test(x) && !x.startsWith("docs/") && x !== "tests/links.test.mjs")) {
    assert.ok(!/script\.google\.com/i.test(read(f)), `${f} contient un lien script.google.com`);
  }
});

test("aucune métadonnée d'auteur de tiers dans les PDF publiés", () => {
  for (const f of readdirSync(new URL("assets/docs/", root)).filter((n) => n.endsWith(".pdf"))) {
    assert.ok(!/C[ée]cile/i.test(readFileSync(new URL(`assets/docs/${f}`, root)).toString("latin1")), f);
  }
});
