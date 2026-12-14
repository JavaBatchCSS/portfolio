import { $$, fmt, loadJSON } from "./lib.js";

try {
  const [pieces, steps] = await Promise.all([loadJSON("pieces"), loadJSON("assemblage")]);
  const values = {
    refs: String(pieces.length),
    pieces: String(pieces.reduce((s, p) => s + p.qty, 0)),
    length: fmt(pieces.reduce((s, p) => s + p.qty * p.length, 0)),
    steps: String(steps.length),
  };
  $$("[data-fig]").forEach((el) => { el.textContent = values[el.dataset.fig]; });
} catch (error) { console.error(error); }
