import { $, $$, esc, loadJSON, showError } from "./lib.js";

const root = $("#stepper-root");
try {
  const [steps, pieces] = await Promise.all([loadJSON("assemblage"), loadJSON("pieces")]);
  const name = Object.fromEntries(pieces.map((p) => [p.id, p.ref]));
  let current = 0;

  root.innerHTML = `
    <div class="stepper">
      <figure class="step-view"><img id="step-img" alt=""><figcaption id="step-cap"></figcaption></figure>
      <div class="step-info" aria-live="polite">
        <h3 id="step-title"></h3><ul id="step-pieces"></ul><p class="step-note" id="step-note" hidden></p>
        <div class="step-nav"><button type="button" id="prev">← Précédente</button><button type="button" id="next">Suivante →</button></div>
        <ol class="step-list">${steps.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="Étape ${s.step}">${s.step}</button></li>`).join("")}</ol>
      </div>
    </div>`;

  const show = (i) => {
    current = Math.min(Math.max(i, 0), steps.length - 1);
    const s = steps[current], n = String(s.step).padStart(2, "0");
    const img = $("#step-img", root);
    img.src = `assets/img/etapes/${n}.webp`;
    img.alt = `Étape ${s.step} : ${s.cumul} pièces assemblées`;
    $("#step-cap", root).textContent = `Étape ${s.step} sur ${steps.length}`;
    $("#step-title", root).textContent = `Étape ${s.step} — ${s.cumul} pièces cumulées`;
    const items = Object.entries(s.pieces);
    $("#step-pieces", root).innerHTML = items.length
      ? items.map(([id, q]) => `<li>${q} × ${esc(name[id] ?? id)}</li>`).join("")
      : "<li>Aucune pièce de la liste ajoutée</li>";
    const note = $("#step-note", root);
    note.hidden = !s.note; note.textContent = s.note ?? "";
    $("#prev", root).disabled = current === 0;
    $("#next", root).disabled = current === steps.length - 1;
    $$(".step-list button", root).forEach((b, k) => (k === current ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "prev") show(current - 1);
    else if (b.id === "next") show(current + 1);
    else if (b.dataset.i) show(Number(b.dataset.i));
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });
  show(0);
} catch (error) { showError(root, error); }
