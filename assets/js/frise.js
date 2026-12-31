// Frise de l'accueil : les principales restent, trois autres sont tirées au sort à chaque chargement.
const cartes = [...document.querySelectorAll(".frise-temps li")];
const tirer = (an, n) => cartes.filter((c) => "autre" in c.dataset && c.dataset.an === an)
  .map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const choisies = new Set([...tirer("2025", 1), ...tirer("2026", 2)]);
const visibles = cartes.filter((c) => !("autre" in c.dataset) || choisies.has(c));

// Alternance au-dessus / au-dessous, puis écart minimal entre deux cartes du même côté (en % de la largeur).
// Les cartes « phare » (les tentes) sont plus larges que les autres.
const largeur = (c) => (c.classList.contains("phare") ? 14.5 : 10.5);
const ecart = (a, b) => (largeur(a.c) + largeur(b.c)) / 2 + 0.3;
const bord = (p) => 99.7 - largeur(p.c) / 2;
const cotes = [[], []];
let annee = null;
visibles.forEach((c, i) => {
  c.hidden = false;
  c.classList.toggle("haut", i % 2 === 0);
  c.classList.toggle("bas", i % 2 === 1);
  c.classList.toggle("debut-an", c.dataset.an !== annee);
  annee = c.dataset.an;
  cotes[i % 2].push({ c, x: Number(c.dataset.x) });
});
cotes.forEach((cote) => {
  cote.forEach((p, i) => { if (i) p.x = Math.max(p.x, cote[i - 1].x + ecart(cote[i - 1], p)); });
  for (let i = cote.length - 1; i >= 0; i--) cote[i].x = Math.min(cote[i].x, i === cote.length - 1 ? bord(cote[i]) : cote[i + 1].x - ecart(cote[i], cote[i + 1]));
  cote.forEach((p) => p.c.style.setProperty("--x", `${p.x.toFixed(1)}%`));
});
