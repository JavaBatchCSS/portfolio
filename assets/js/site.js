import { $, $$, loadJSON, esc } from "./lib.js";

const page = location.pathname.split("/").pop() || "index.html";
// Les pages d'un domaine (tente, service informatique) activent l'entrée « Scoutisme » du menu.
const section = document.body.dataset.nav || page;
$$(".site-nav a").forEach((a) => { if (a.getAttribute("href") === section) a.setAttribute("aria-current", section === page ? "page" : "true"); });

const toggle = $(".menu-toggle");
const nav = $("#navigation");
toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
nav?.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); toggle?.setAttribute("aria-expanded", "false"); } });

$("#print-button")?.addEventListener("click", () => window.print());

try {
  const site = await loadJSON("site");
  $$("[data-site]").forEach((el) => {
    const value = site[el.dataset.site];
    if (typeof value === "string" && value) el.textContent = value;
  });
  const MARK = '<a class="fldi-mark" href="https://www.groupe-fldi.com/" title="Site officiel de FLDI"><img src="assets/img/logo-fldi.webp" width="254" height="90" alt="FLDI"></a>';
  $$("[data-site-list]").forEach((el) => {
    const items = site[el.dataset.siteList];
    if (Array.isArray(items)) el.innerHTML = items.map((t) => `<p>${/^À compléter/.test(t) ? `<span class="todo">${esc(t)}</span>` : esc(t).replace("{FLDI}", MARK)}</p>`).join("");
  });
  $$("[data-site-email]").forEach((el) => {
    if (site.email) { el.href = `mailto:${site.email}`; el.textContent = site.email; }
  });
  const initial = site.name !== "Prénom Nom" ? ` — ${site.name}` : "";
  if (initial && !document.title.includes(site.name)) document.title += initial;
} catch (error) { console.error(error); }

// Sommaire de page : pour les pages à plusieurs sections, un bandeau d'ancres sous le titre
(() => {
  const secs = $$("main section[id]").filter((s) => s.querySelector("h2"));
  if (secs.length < 3) return;
  const bar = document.createElement("nav");
  bar.className = "page-index";
  bar.setAttribute("aria-label", "Sur cette page");
  bar.innerHTML = '<div class="wrap"><span>Sur cette page</span>' + secs.map((s) =>
    `<a href="#${s.id}">${s.querySelector("h2").textContent.trim()}</a>`).join("") + "</div>";
  const head = document.querySelector(".site-header");
  const place = () => document.documentElement.style.setProperty("--header-h", (head ? head.offsetHeight : 0) + "px");
  place(); addEventListener("resize", place);
  const title = document.querySelector("main .page-title, main .hero");
  (title || document.querySelector("main")).after(bar);
  const links = [...bar.querySelectorAll("a")];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  secs.forEach((s) => io.observe(s));
})();

// Contact : GitHub et CV (bouton inactif tant que le PDF n'existe pas)
(async () => {
  try {
    const site = await loadJSON("site");
    $$("[data-site-github]").forEach((el) => { if (site.github) { el.href = site.github; el.rel = "me"; } });
    $$("[data-site-whatsapp]").forEach((el) => {
      let digits = String(site.whatsapp || "").replace(/\D/g, "");
      if (!digits) return;
      if (digits.startsWith("0")) digits = "33" + digits.slice(1);
      const label = el.querySelector(".gh-text") || el;
      el.href = `https://wa.me/${digits}`; el.rel = "noopener"; label.textContent = site.whatsapp; el.hidden = false;
      el.closest("[data-whatsapp-row]")?.removeAttribute("hidden");
    });
    $$("[data-site-cv]").forEach((el) => {
      if (site.cv) el.innerHTML = `<a class="btn" href="${esc(site.cv)}" download>Télécharger mon CV (PDF)</a>`;
      else el.innerHTML = '<span class="btn btn-off" aria-disabled="true">CV en PDF : bientôt disponible</span>';
    });
  } catch (error) { console.error(error); }
})();

// Galeries : agrandissement des photos au clic, avec flèches et Échap (galeries ajoutées après coup comprises)
(() => {
  let dlg = null, img, cap, links = [], i = 0;
  const build = () => {
    dlg = document.createElement("dialog");
    dlg.className = "lightbox"; dlg.setAttribute("aria-label", "Photo agrandie");
    dlg.innerHTML = '<figure><img alt=""><figcaption></figcaption><div class="lb-bar"><button type="button" data-lb="prev">Précédente</button><button type="button" data-lb="next">Suivante</button><button type="button" data-lb="close">Fermer</button></div></figure>';
    document.body.append(dlg);
    img = dlg.querySelector("img"); cap = dlg.querySelector("figcaption");
    dlg.addEventListener("click", (e) => {
      const k = e.target.dataset?.lb;
      if (k === "prev") show(i - 1); else if (k === "next") show(i + 1); else if (k === "close" || e.target === dlg) dlg.close();
    });
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  };
  const show = (n) => {
    i = (n + links.length) % links.length;
    const a = links[i], im = a.querySelector("img");
    img.src = a.getAttribute("href"); img.alt = im?.alt || "";
    cap.textContent = a.parentElement.querySelector("figcaption")?.textContent || "";
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.(".gallery-grid figure a");
    if (!a) return;
    e.preventDefault();
    if (!dlg) build();
    links = [...a.closest(".gallery-grid").querySelectorAll("figure a")];
    show(links.indexOf(a)); dlg.showModal();
  });
})();

// Version privée : ajouter ?prive à l'adresse affiche les blocs .bloc-prive.
// Ce n'est pas une protection (le site et son dépôt sont publics), seulement un allègement.
if (new URLSearchParams(location.search).has("prive")) {
  document.documentElement.classList.add("mode-prive");
  // Les liens internes gardent le paramètre d'une page à l'autre.
  const garder = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.getAttribute("href").startsWith("#")) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/(\/|\.html)$/.test(u.pathname) || u.searchParams.has("prive")) return;
    u.searchParams.set("prive", "");
    a.href = u.href;
  };
  ["pointerdown", "click"].forEach((t) => document.addEventListener(t, garder, true));
  const badge = document.createElement("p");
  badge.className = "badge-prive";
  badge.textContent = "Version privée";
  document.body.append(badge);
}
