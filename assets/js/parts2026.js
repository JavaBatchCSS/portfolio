import { $, esc, fmt, loadJSON, showError } from "./lib.js";

const root = $("#parts2026-root");
if (root) try {
  const pieces = await loadJSON("pieces2026");
  const counted = pieces.filter((p) => p.qty);
  const qty = counted.reduce((s, p) => s + p.qty, 0);
  const length = counted.reduce((s, p) => s + p.qty * p.length, 0);
  root.innerHTML = `
    <div class="table-scroll" tabindex="0" role="region" aria-label="Liste de débit 2026, défilement horizontal possible">
      <table>
        <caption>Source : liste de débit 2026. Section en cm. Les références marquées d'une étoile (*) sont celles du document source ; « Coupe » = quantité × longueur.</caption>
        <thead><tr><th scope="col">Désignation</th><th class="num" scope="col">Qté</th><th class="num" scope="col">Long. (m)</th><th scope="col">Section (cm)</th><th scope="col">Remarque</th><th class="num" scope="col">Coupe (m)</th></tr></thead>
        <tbody>${pieces.map((p) => `<tr>
          <th scope="row">${esc(p.ref)}</th><td class="num">${p.qty ?? "—"}</td><td class="num">${p.length != null ? fmt(p.length) : "—"}</td>
          <td>${esc(p.section)}</td><td>${p.note ? esc(p.note) : ""}</td><td class="num">${p.cut != null ? fmt(p.cut) : "—"}</td></tr>`).join("")}</tbody>
        <tfoot><tr><td>Total (hors faîtières)</td><td class="num">${qty}</td><td></td><td></td><td></td><td class="num">${fmt(length)}</td></tr></tfoot>
      </table>
    </div>`;
} catch (error) { showError(root, error); }
