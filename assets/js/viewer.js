import { $, $$ } from "./lib.js";

// Points de vue repris des exports FreeCAD (unités : mm). Un modèle = un fichier X3D + son centre + ses vues.
const MODELS = {
  "taille-tenon": {
    label: "Taille-tenon n°3", file: "assets/3d/taille-tenon.x3d", center: "0.749985 -10.4314 -82.5104",
    views: {
      iso: { label: "Isométrique", position: "600.709 -610.39 517.448", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "0.749985 -1049.59 -82.5104", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "1039.91 -10.4314 -82.5104", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "0.749985 -10.4314 956.649", orientation: "0 0 1 0" },
    },
  },
  "ecole-chapelle-1": {
    label: "Chapelle, version 1", file: "assets/3d/ecole-chapelle-1.x3d", center: "0 -1312.5 2125",
    views: {
      iso: { label: "Isométrique", position: "7013.26 -8325.76 9138.26", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "0 -13459.8 2125", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "12147.3 -1312.5 2125", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "0 -1312.5 14272.3", orientation: "0 0 1 0" },
    },
  },
  "ecole-chapelle-2": {
    label: "Chapelle, version 2", file: "assets/3d/ecole-chapelle-2.x3d", center: "0 -1173.71 2394.33",
    views: {
      iso: { label: "Isométrique", position: "7521.56 -8695.27 9915.89", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "0 -14201.4 2394.33", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "13027.7 -1173.71 2394.33", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "0 -1173.71 15422.1", orientation: "0 0 1 0" },
    },
  },
  "ecole-chapelle-3": {
    label: "Chapelle, version 3", file: "assets/3d/ecole-chapelle-3.x3d", center: "0 -1198.71 2957.72",
    views: {
      iso: { label: "Isométrique", position: "7921.24 -9119.96 10879", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "0 -14918.7 2957.72", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "13720 -1198.71 2957.72", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "0 -1198.71 16677.7", orientation: "0 0 1 0" },
    },
  },
  "ecole-atelier-1": {
    label: "Atelier, version 1", file: "assets/3d/ecole-atelier-1.x3d", center: "-11600 5200 2996.06",
    views: {
      iso: { label: "Isométrique", position: "7357.49 -13757.5 21953.5", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "-11600 -27635.3 2996.06", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "21235.3 5200 2996.06", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "-11600 5200 35831.4", orientation: "0 0 1 0" },
    },
  },
  "ecole-atelier-2": {
    label: "Atelier, version 2", file: "assets/3d/ecole-atelier-2.x3d", center: "-11600 5200 3252.5",
    views: {
      iso: { label: "Isométrique", position: "7269.48 -13669.5 22122", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "-11600 -27482.9 3252.5", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "21082.9 5200 3252.5", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "-11600 5200 35935.4", orientation: "0 0 1 0" },
    },
  },
  "ecole-atelier-3": {
    label: "Atelier, version 3", file: "assets/3d/ecole-atelier-3.x3d", center: "-5050 5000 3005.17",
    views: {
      iso: { label: "Isométrique", position: "11597.5 -11647.5 19652.7", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "-5050 -23834.3 3005.17", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "23784.3 5000 3005.17", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "-5050 5000 31839.5", orientation: "0 0 1 0" },
    },
  },
  "ecole-atelier-4": {
    label: "Atelier, version 4", file: "assets/3d/ecole-atelier-4.x3d", center: "-11000 5000 1785.19",
    views: {
      iso: { label: "Isométrique", position: "14852.1 -20852.1 27637.3", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face", position: "-11000 -39777.2 1785.19", orientation: "1 0 0 1.5708" },
      right: { label: "Droite", position: "33777.2 5000 1785.19", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top: { label: "Dessus", position: "-11000 5000 46562.4", orientation: "0 0 1 0" },
    },
  },
  "2021": {
    label: "Plateforme de 7 lits (2021)", file: "assets/3d/tente-2021.x3d", center: "-4035 1188.5 -711.328",
    views: {
      iso:   { label: "Isométrique", position: "2036.8 -4883.3 5360.47", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-4035 -9328.17 -711.328", orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "6481.67 1188.5 -711.328", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-4035 1188.5 9805.34", orientation: "0 0 1 0" },
    },
  },
  "2022": {
    label: "Tente en U (2022)", file: "assets/3d/tente-2022.x3d", center: "-1405 2250 537.245",
    views: {
      iso:   { label: "Isométrique", position: "2712.47 -1867.47 4654.71", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-1405 -4881.67 537.245", orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "5726.67 2250 537.245", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-1405 2250 7668.91", orientation: "0 0 1 0" },
    },
  },
  "2024-c": {
    label: "Tente de 7 places, version C (2024)", file: "assets/3d/tente-2024-c.x3d", center: "2800 1500 800.818",
    views: {
      iso:   { label: "Isométrique", position: "7521.62 -3221.62 5522.44", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "2800 -6678.09 800.818",   orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "10978.1 1500 800.818",    orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "2800 1500 8978.91",       orientation: "0 0 1 0" },
    },
  },
  "2024-d": {
    label: "Tente de 7 places, version D (2024)", file: "assets/3d/tente-2024-d.x3d", center: "1950 -1950 755",
    views: {
      iso:   { label: "Isométrique", position: "6006.41 -6006.41 4811.41", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "1950 -8975.91 755",       orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "8975.91 -1950 755",       orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "1950 -1950 7780.91",      orientation: "0 0 1 0" },
    },
  },
  "2023": {
    label: "Tente en arc du Cerf (2023)", file: "assets/3d/tente-2023.x3d", center: "-1577.5 -2079 1000",
    views: {
      iso:   { label: "Isométrique", position: "3220.24 -6876.74 5797.74", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-1577.5 -10388.9 1000",   orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "6732.44 -2079 1000",      orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-1577.5 -2079 9309.94",   orientation: "0 0 1 0" },
    },
  },
  "2025": {
    label: "Version D (2025)", file: "assets/3d/tente-2025.x3d", center: "-2405 1700 1779.89",
    views: {
      iso:   { label: "Isométrique", position: "6260.55 -6965.55 10445.4", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-2405 -13309.2 1779.89",  orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "12604.2 1700 1779.89",    orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-2405 1700 16789.1",      orientation: "0 0 1 0" },
    },
  },
  "2026-ouverte": {
    label: "V2.0 ouverte (2026)", file: "assets/3d/tente-2026-ouverte.x3d", center: "-350 -553.167 1509.93",
    views: {
      iso:   { label: "Isométrique", position: "4618.2 -5521.36 6478.12", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-350 -9158.34 1509.93",   orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "8255.17 -553.167 1509.93", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-350 -553.167 10115.1",   orientation: "0 0 1 0" },
    },
  },
  "2026-fermee": {
    label: "V2.0 fermée (2026)", file: "assets/3d/tente-2026-fermee.x3d", center: "-350 -1828.35 1509.93",
    views: {
      iso:   { label: "Isométrique", position: "5679.68 -7858.03 7539.6", orientation: "0.742906 0.307722 0.594473 1.21712" },
      front: { label: "Face",        position: "-350 -12272.1 1509.93",   orientation: "1 0 0 1.5708" },
      right: { label: "Droite",      position: "10093.7 -1828.35 1509.93", orientation: "0.57735 0.57735 0.57735 2.0944" },
      top:   { label: "Dessus",      position: "-350 -1828.35 11953.6",   orientation: "0 0 1 0" },
    },
  },
};
const ZOOM = 0.62; // rapproche la caméra du centre pour que la tente remplisse la fenêtre
const closer = (position, center) => {
  const c = center.split(" ").map(Number);
  return position.split(" ").map(Number).map((v, i) => (c[i] + (v - c[i]) * ZOOM).toFixed(1)).join(" ");
};

const box = $("#viewer-box");
const button = $("#load-3d");
const bar = $("#viewer-bar");
const select = $("#model-select");
let scriptLoaded = false;

const loadScript = (src) => new Promise((resolve, reject) => {
  const s = document.createElement("script");
  s.src = src; s.onload = resolve; s.onerror = reject; document.head.append(s);
});

const sceneFor = (key) => {
  const m = MODELS[key];
  return `<x3d id="x3d" aria-label="Modèle 3D interactif, ${m.label}"><scene>
    <navigationinfo type='"examine" "any"'></navigationinfo>
    <background skycolor="0.93 0.95 0.96"></background>
    ${Object.entries(m.views).map(([id, v]) => `<viewpoint id="vp-${id}" centerofrotation="${m.center}" position="${closer(v.position, m.center)}" orientation="${v.orientation}" fieldofview="0.9" description="${v.label}"></viewpoint>`).join("")}
    <inline url="${m.file}" namespacename="tente"></inline></scene></x3d>`;
};

const show = async (key) => {
  box.innerHTML = sceneFor(key);
  if (!scriptLoaded) { await loadScript("assets/vendor/x3dom/x3dom.js"); scriptLoaded = true; }
  window.x3dom?.reload?.();
};

button?.addEventListener("click", async () => {
  button.disabled = true; button.textContent = "Chargement du modèle…";
  try {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "assets/vendor/x3dom/x3dom.css"; document.head.append(css);
    await show(select?.value ?? "2025");
    bar.hidden = false;
  } catch (error) {
    console.error(error);
    box.innerHTML = '<div class="placeholder"><p>Le modèle 3D n\'a pas pu être chargé (WebGL requis).</p></div>';
  }
});

select?.addEventListener("change", () => { if (!bar.hidden) show(select.value).catch(console.error); });

// Onglets collés à la fenêtre 3D : ils pilotent le sélecteur (gardé caché, il sert d'état)
if (select && select.options.length > 1 && !document.querySelector(".viewer-tabs")) {
  const tabs = document.createElement("div");
  tabs.className = "viewer-tabs"; tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Modèle affiché");
  const buttons = [...select.options].map((o) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = o.dataset.tab || o.textContent;
    b.setAttribute("aria-selected", String(o.selected));
    b.addEventListener("click", () => {
      select.value = o.value;
      buttons.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      select.dispatchEvent(new Event("change"));
    });
    tabs.append(b);
    return b;
  });
  box.before(tabs);
  tabs.addEventListener("keydown", (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const n = buttons[(i + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length];
    n.focus(); n.click();
  });
  select.closest(".viewer-select")?.setAttribute("hidden", "");
}

$$("[data-view]", bar).forEach((b) => b.addEventListener("click", () => {
  document.getElementById(`vp-${b.dataset.view}`)?.setAttribute("set_bind", "true");
}));
