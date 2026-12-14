import { $, $$, loadJSON, esc } from "./lib.js";

const page = location.pathname.split("/").pop() || "index.html";
$$(".site-nav a").forEach((a) => { if (a.getAttribute("href") === page) a.setAttribute("aria-current", "page"); });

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
  $$("[data-site-list]").forEach((el) => {
    const items = site[el.dataset.siteList];
    if (Array.isArray(items)) el.innerHTML = items.map((t) => `<p>${/^À compléter/.test(t) ? `<span class="todo">${esc(t)}</span>` : esc(t)}</p>`).join("");
  });
  $$("[data-site-email]").forEach((el) => {
    if (site.email) { el.href = `mailto:${site.email}`; el.textContent = site.email; }
  });
  const initial = site.name !== "Prénom Nom" ? ` — ${site.name}` : "";
  if (initial && !document.title.includes(site.name)) document.title += initial;
} catch (error) { console.error(error); }
