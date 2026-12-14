import { $, esc, loadJSON, showError } from "./lib.js";

// Tableau des seize étapes ; la fiche complète est affichée dans la page.
const root = $("#steps-root");
if (root) try {
  const [steps, pieces] = await Promise.all([loadJSON("assemblage"), loadJSON("pieces")]);
  const name = Object.fromEntries(pieces.map((p) => [p.id, p.ref]));
  root.innerHTML = `
    <details class="steps-details"><summary>Détail des 16 étapes (pièces ajoutées, cumul)</summary>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Détail des étapes, défilement horizontal possible">
        <table>
          <caption>Pièces ajoutées à chaque étape de la fiche de montage 2025.</caption>
          <thead><tr><th class="num" scope="col">Étape</th><th scope="col">Pièces ajoutées</th><th class="num" scope="col">Cumul</th><th scope="col">Remarque</th></tr></thead>
          <tbody>${steps.map((s) => {
            const items = Object.entries(s.pieces);
            return `<tr><th class="num" scope="row">${s.step}</th>
              <td>${items.length ? `<ul>${items.map(([id, q]) => `<li>${q} × ${esc(name[id] ?? id)}</li>`).join("")}</ul>` : "Aucune pièce de la liste"}</td>
              <td class="num">${s.cumul}</td><td>${s.note ? esc(s.note) : ""}</td></tr>`;
          }).join("")}</tbody>
        </table>
      </div>
    </details>`;
} catch (error) { showError(root, error); }
