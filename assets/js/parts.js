import { $, esc, fmt, loadJSON, showError } from "./lib.js";

const root = $("#parts-root");
try {
  const pieces = await loadJSON("pieces");
  const qty = pieces.reduce((s, p) => s + p.qty, 0);
  const length = pieces.reduce((s, p) => s + p.qty * p.length, 0);
  root.innerHTML = `
    <div class="table-scroll" tabindex="0" role="region" aria-label="Liste des pièces, défilement horizontal possible">
      <table>
        <thead><tr><th class="num" scope="col">N°</th><th scope="col">Désignation</th><th class="num" scope="col">Qté</th><th class="num" scope="col">Long. (m)</th><th scope="col">Diamètre</th><th scope="col">Précision</th><th scope="col">Usinage</th><th class="num" scope="col">Coupe (m)</th></tr></thead>
        <tbody>${pieces.map((p) => `<tr>
          <td class="num">${p.n}</td><th scope="row">${esc(p.ref)}</th><td class="num">${p.qty}</td><td class="num">${fmt(p.length)}</td>
          <td>${p.diameter ? esc(p.diameter) : "—"}</td><td>${esc(p.precision)}</td>
          <td><ul>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></td><td class="num">${fmt(p.cut)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><td></td><td>Total</td><td class="num">${qty}</td><td></td><td></td><td></td><td></td><td class="num">${fmt(length)}</td></tr></tfoot>
        <caption>Source : liste des pièces détachées, version D (PDF). « Coupe » = quantité × longueur. mi-bois : assemblage par entaille à mi-épaisseur.</caption>
      </table>
    </div>`;
} catch (error) { showError(root, error); }
