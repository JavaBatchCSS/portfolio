import { $, esc, loadJSON } from "./lib.js";

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

async function buildIndex() {
  const [pages, proofs] = await Promise.all([loadJSON("pages"), loadJSON("preuves")]);
  const items = pages.map((p) => ({ kind: "Page", url: p.url, title: p.title, text: p.text, body: "" }));
  for (const p of proofs) {
    const url = ["but", "perso", "lycee", "stage"].includes(p.domain) ? `${p.id}.html` : `realisations.html#${p.id}`;
    items.push({ kind: "Réalisation", url, title: p.title, text: p.summary, body: [p.context, p.role, p.reflection, ...(p.parties || []).filter((q) => !q.prive).flatMap((q) => [q.titre, ...q.texte]), (p.competencies || []).join(" "), (p.situations || []).join(" ")].join(" ") });
  }
  return items;
}

export function search(items, query) {
  const words = norm(query).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  return items.map((item) => {
    const t = norm(item.title), x = norm(item.text), b = norm(item.body);
    let score = 0;
    for (const w of words) {
      const s = (t.includes(w) ? 5 : 0) + (x.includes(w) ? 2 : 0) + (b.includes(w) ? 1 : 0);
      if (!s) return { item, score: 0 };
      score += s;
    }
    return { item, score };
  }).filter((r) => r.score).sort((a, b) => b.score - a.score).map((r) => r.item);
}

export async function initSearchPage() {
  const root = $("#search-results");
  if (!root) return;
  const input = $("#search-page-input");
  const items = await buildIndex();
  const render = () => {
    const q = input.value.trim();
    const found = search(items, q);
    $("#search-count").textContent = !q ? "" : found.length ? `${found.length} résultat${found.length > 1 ? "s" : ""}` : "Aucun résultat. Essayer un mot plus court : tente, CNC, SAÉ, boutique.";
    root.innerHTML = found.map((i) => `<li><a href="${esc(i.url)}">${esc(i.title)}</a><span class="res-kind">${i.kind}</span><p>${esc(i.text)}</p></li>`).join("");
  };
  input.addEventListener("input", () => { history.replaceState(null, "", input.value.trim() ? `?q=${encodeURIComponent(input.value.trim())}` : location.pathname); render(); });
  input.value = new URLSearchParams(location.search).get("q") || "";
  render();
  input.focus();
}
