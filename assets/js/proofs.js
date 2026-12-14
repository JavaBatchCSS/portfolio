import { $, esc, loadJSON, picture, showError, text } from "./lib.js";

const root = $("#proofs-root");
try {
  const [{ competences, situations }, preuves] = await Promise.all([loadJSON("competences"), loadJSON("preuves")]);
  const cName = Object.fromEntries(competences.map((c) => [c.id, c.name]));
  const sName = Object.fromEntries(situations.map((s) => [s.id, s.name]));
  root.innerHTML = [...preuves].sort((a, b) => b.year - a.year).map((p) => `
    <article class="proof" id="${p.id}">
      <header>
        <span class="tag">${esc(p.period)} · ${esc(p.ue)}</span>
        <h2>${esc(p.title)}</h2>
        <div class="chips">${p.competencies.map((c) => `<span class="chip" title="${esc(cName[c])}">${c} ${esc(cName[c])}</span>`).join("")}${p.situations.map((s) => `<span class="chip situation" title="${esc(sName[s])}">${s}</span>`).join("")}</div>
      </header>
      ${(p.images || []).length ? `<div class="gallery">${p.images.map((i) => `<figure>${picture(i, p.alt[i], "(min-width: 900px) 33vw, 100vw")}</figure>`).join("")}</div>` : ""}
      <dl>
        <dt>Contexte</dt><dd>${esc(p.context)}</dd>
        <dt>Résultat</dt><dd>${esc(p.summary)}</dd>
        <dt>Mon rôle</dt><dd>${text(p.role)}</dd>
        <dt>Retour</dt><dd>${text(p.reflection)}</dd>
        ${(p.docs || []).length || p.link ? `<dt>Voir aussi</dt><dd>${[p.link ? `<a href="${esc(p.link)}">Étude de cas</a>` : "", ...(p.docs || []).map((d) => `<a href="${esc(d.href)}">${esc(d.label)}</a>`)].filter(Boolean).join(" · ")}</dd>` : ""}
      </dl>
    </article>`).join("");
} catch (error) { showError(root, error); }
