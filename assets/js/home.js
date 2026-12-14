import { $$, loadJSON } from "./lib.js";

try {
  const preuves = await loadJSON("preuves");
  const values = { proofs: String(preuves.length) };
  $$("[data-fig]").forEach((el) => { el.textContent = values[el.dataset.fig] ?? el.textContent; });
} catch (error) { console.error(error); }
