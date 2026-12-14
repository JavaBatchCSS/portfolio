import { $, $$ } from "./lib.js";

// Points de vue repris de l'export FreeCAD (unités : mm)
const VIEWS = {
  iso:   { label: "Isométrique", position: "6260.55 -6965.55 10445.4", orientation: "0.742906 0.307722 0.594473 1.21712" },
  front: { label: "Face",        position: "-2405 -13309.2 1779.89",  orientation: "1 0 0 1.5708" },
  right: { label: "Droite",      position: "12604.2 1700 1779.89",    orientation: "0.57735 0.57735 0.57735 2.0944" },
  top:   { label: "Dessus",      position: "-2405 1700 16789.1",      orientation: "0 0 1 0" },
};
const CENTER = "-2405 1700 1779.89";
const ZOOM = 0.62; // rapproche la caméra du centre pour que la tente remplisse la fenêtre
const closer = (position) => {
  const c = CENTER.split(" ").map(Number);
  return position.split(" ").map(Number).map((v, i) => (c[i] + (v - c[i]) * ZOOM).toFixed(1)).join(" ");
};

const box = $("#viewer-box");
const button = $("#load-3d");
const bar = $("#viewer-bar");

const loadScript = (src) => new Promise((resolve, reject) => {
  const s = document.createElement("script");
  s.src = src; s.onload = resolve; s.onerror = reject; document.head.append(s);
});

button?.addEventListener("click", async () => {
  button.disabled = true; button.textContent = "Chargement du modèle…";
  try {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "assets/vendor/x3dom/x3dom.css"; document.head.append(css);
    box.innerHTML = `<x3d id="x3d" aria-label="Modèle 3D interactif de la tente 8 places"><scene>
      <navigationinfo type='"examine" "any"'></navigationinfo>
      <background skycolor="0.93 0.95 0.96"></background>
      ${Object.entries(VIEWS).map(([id, v]) => `<viewpoint id="vp-${id}" centerofrotation="${CENTER}" position="${closer(v.position)}" orientation="${v.orientation}" fieldofview="0.9" description="${v.label}"></viewpoint>`).join("")}
      <inline url="assets/3d/tente.x3d" namespacename="tente"></inline></scene></x3d>`;
    await loadScript("assets/vendor/x3dom/x3dom.js");
    window.x3dom?.reload?.();
    bar.hidden = false;
  } catch (error) {
    console.error(error);
    box.innerHTML = '<div class="placeholder"><p>Le modèle 3D n\'a pas pu être chargé (WebGL requis).</p></div>';
  }
});

$$("[data-view]", bar).forEach((b) => b.addEventListener("click", () => {
  const vp = document.getElementById(`vp-${b.dataset.view}`);
  vp?.setAttribute("set_bind", "true");
}));
