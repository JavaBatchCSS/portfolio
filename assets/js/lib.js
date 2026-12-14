export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Texte échappé ; les textes « À compléter » reçoivent un repère visuel. */
export const text = (value) => (/^À compléter/.test(value) ? `<span class="todo">${esc(value)}</span>` : esc(value));

export const loadJSON = async (name) => {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`data/${name}.json : ${response.status}`);
  return response.json();
};

export const fmt = (n, digits = 1) => n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const picture = (name, alt, sizes = "(min-width: 820px) 50vw, 100vw", eager = false) =>
  `<img src="assets/img/${name}-800.webp" srcset="assets/img/${name}-800.webp 800w, assets/img/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}" ${eager ? "" : 'loading="lazy"'} decoding="async">`;

export const showError = (root, error) => {
  console.error(error);
  root.innerHTML = '<p class="todo">Impossible de charger les données. Ouvrir le site via un serveur (npm run serve), pas en file://.</p>';
};
