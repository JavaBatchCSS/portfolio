import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));

test("cinq pages HTML présentes", () => {
  assert.deepEqual(pages.sort(), ["competences.html", "index.html", "profil.html", "projet-tente.html", "realisations.html"]);
});

test("tous les liens, images et scripts locaux existent ; ancres résolues", () => {
  for (const page of pages) {
    const html = readFileSync(new URL(page, root), "utf8");
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, , url] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(url)) continue;
      const [path, hash] = url.split("#");
      if (path === "") { if (hash) assert.ok(ids.has(hash), `${page}: ancre #${hash}`); continue; }
      assert.ok(existsSync(new URL(path, root)), `${page}: ${path} introuvable`);
      if (hash && path.endsWith(".html")) {
        const target = readFileSync(new URL(path, root), "utf8");
        assert.ok(new RegExp(`\\sid="${hash}"`).test(target), `${page}: ${path}#${hash}`);
      }
    }
  }
});

test("aucune ressource externe au chargement (hors liens sortants)", () => {
  for (const page of pages) {
    const html = readFileSync(new URL(page, root), "utf8");
    assert.ok(!/(src|href)="https?:\/\/(?!$)/.test(html), `${page} charge une ressource externe`);
  }
});

test("chaque image a un texte alternatif", () => {
  for (const page of pages) {
    const html = readFileSync(new URL(page, root), "utf8");
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) assert.match(tag, /\balt="[^"]+"/, `${page}: ${tag.slice(0, 80)}`);
  }
});
