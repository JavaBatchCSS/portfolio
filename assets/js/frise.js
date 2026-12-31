// Frise de l'accueil : les principales restent, trois autres sont tirées au sort à chaque chargement.
const cartes = [...document.querySelectorAll(".frise-temps li")];
const tirer = (an, n) => cartes.filter((c) => "autre" in c.dataset && c.dataset.an === an)
  .map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const choisies = new Set([...tirer("2025", 1), ...tirer("2026", 2)]);
const visibles = cartes.filter((c) => !("autre" in c.dataset) || choisies.has(c));

// Alternance au-dessus / au-dessous, puis écart minimal entre deux cartes du même côté (en % de la largeur).
const largeur = () => 5.15; // en % de la piste, qui fait deux écrans
const ecart = (a, b) => (largeur(a.c) + largeur(b.c)) / 2 + 0.15;
const bord = (p) => (Number(p.c.dataset.an) < 2025 ? 49.85 : 99.85) - largeur(p.c) / 2;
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
  cote.forEach((p) => { if (Number(p.c.dataset.an) >= 2025) p.x = Math.max(p.x, 50.15 + largeur(p.c) / 2); });
  cote.forEach((p, i) => { if (i) p.x = Math.max(p.x, cote[i - 1].x + ecart(cote[i - 1], p)); });
  for (let i = cote.length - 1; i >= 0; i--) cote[i].x = Math.min(cote[i].x, i === cote.length - 1 ? bord(cote[i]) : cote[i + 1].x - ecart(cote[i], cote[i + 1]));
  cote.forEach((p) => p.c.style.setProperty("--x", `${p.x.toFixed(1)}%`));
});

// Défilement : on s'ouvre sur 2025-2026, les flèches remontent le temps.
const section = document.querySelector("#frise");
const piste = section.querySelector(".frise-scroll");
const fleches = [...section.querySelectorAll(".frise-fleche")];
const etat = () => fleches.forEach((b) => {
  b.disabled = b.dataset.sens === "-1" ? piste.scrollLeft < 2 : piste.scrollLeft > piste.scrollWidth - piste.clientWidth - 2;
});
fleches.forEach((b) => {
  b.hidden = false;
  b.addEventListener("click", () => piste.scrollBy({ left: Number(b.dataset.sens) * piste.clientWidth / 2,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
});
piste.scrollLeft = piste.scrollWidth;
piste.addEventListener("scroll", etat, { passive: true });
etat();
// Sur téléphone (frise verticale), les années précédentes s'ouvrent avec un bouton.
const anciennes = section.querySelector(".frise-anciennes");
section.classList.add("repliee");
anciennes.hidden = false;
anciennes.addEventListener("click", () => {
  const ouvert = !section.classList.toggle("repliee");
  anciennes.setAttribute("aria-expanded", String(ouvert));
  anciennes.textContent = ouvert ? "Masquer les années précédentes" : "Voir les années précédentes";
});
