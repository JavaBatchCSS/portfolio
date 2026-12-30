#!/usr/bin/env python3
"""Régénère les sous-pages des preuves BUT / projets perso et la liste de la page BUT GMP.

Source : data/preuves.json. Gabarit (en-tête, pied) : projet-tente.html.
Usage : python3 tools/build_proof_pages.py
"""
import json, re

rd = lambda f: open(f, encoding="utf8").read()
def wr(f, s): open(f, "w", encoding="utf8").write(s)

P = json.load(open("data/preuves.json", encoding="utf8"))
src = rd("projet-tente.html")
HEAD = src[:src.index("  <main")]
TAIL = re.sub(r'\s*<script type="module" src="assets/js/(?!site)[a-z0-9-]+\.js"></script>', "", src[src.index("</main>"):])

def page(title, desc, body, nav=None):
    h = re.sub(r"<title>.*?</title>", f"<title>{title} — Portfolio BUT GMP</title>", HEAD)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', h)
    h = re.sub(r"<body[^>]*>", f'<body data-nav="{nav}">' if nav else "<body>", h)
    return h + '  <main id="contenu">\n' + body + "\n  " + TAIL

def crumbs(items):
    li = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in items[:-1]) + f'<li aria-current="page">{items[-1][1]}</li>'
    return f'<nav class="breadcrumb" aria-label="Fil d\'Ariane"><div class="wrap"><ol>{li}</ol></div></nav>'

def title(kicker, h1, p, fig=""):
    if fig:
        return f'<div class="wrap page-title title-split"><div>\n      <span class="kicker">{kicker}</span>\n      <h1>{h1}</h1>\n      <p>{p}</p>\n    </div>{fig}</div>'
    return f'<div class="wrap page-title">\n      <span class="kicker">{kicker}</span>\n      <h1>{h1}</h1>\n      <p>{p}</p>\n    </div>'

def cart(domain, cs, links, ss=()):
    chips = " ".join(f'<a class="chip" href="competences.html?c={c}#matrice">{c}</a>' for c in cs)
    chips += " " + " ".join(f'<a class="chip situation" href="competences.html?s={s}#matrice">{s}</a>' for s in ss)
    li = "".join(f"<li>{l}</li>" for l in links)
    return f'''<div class="wrap"><aside class="cartouche" aria-label="Repères de la page">
      <div class="cell"><span class="cell-label">Domaine</span><span class="cell-value">{domain}</span></div>
      <div class="cell"><span class="cell-label">Compétences travaillées</span><span class="cell-value">{chips}</span></div>
      <div class="cell wide"><span class="cell-label">Liens</span><ul class="cell-links">{li}</ul></div>
    </aside></div>'''

def pager(prev, nxt):
    a = f'<a class="prev" href="{prev[0]}">← {prev[1]}</a>' if prev else "<span></span>"
    b = f'<a class="next" href="{nxt[0]}">{nxt[1]} →</a>' if nxt else "<span></span>"
    return f'<nav class="pager wrap" aria-label="Pages voisines">{a}{b}</nav>'

short = lambda t: t.split(" : ")[0]
# Pages de preuve : BUT et perso, plus les preuves marquées "page" (ex. taille-tenons).
# "hub" regroupe des fiches sous une page parente (lycee.html, scoutisme.html).
HUBS = {
    "lycee": (("lycee.html", "Au lycée"), '<span class="dom">Projet pour le lycée</span>', "lycee.html"),
    "info": (("service-informatique.html", "Informatique"), '<span class="dom d-info">Informatique</span>', "service-informatique.html"),
    "scout": (("scoutisme.html", "Scoutisme"), '<span class="dom d-scout">Froissartage</span>', "scoutisme.html"),
}
keyof = lambda x: x.get("hub") or x["domain"]
groups = {}
for x in P:
    if x["domain"] in ("but", "perso") or x.get("page"):
        groups.setdefault(keyof(x), []).append(x)
groups.setdefault("but", [])
for dom, items in groups.items():
    for i, x in enumerate(items):
        figs = "".join(f'<figure><a href="assets/img/{im}-1600.webp"><img src="assets/img/{im}-800.webp" alt="{x["alt"][im]}" loading="lazy"></a><figcaption>{x["alt"][im]}</figcaption></figure>' for im in x["images"])
        notes = "".join(f"<p>{t}</p>" if not t.startswith("À compléter") else f'<p><span class="todo">{t}</span></p>' for t in ((x["summary_long"] if isinstance(x.get("summary_long"),list) else [x["summary_long"]]) if x.get("summary_long") else []) + [x["role"], x["reflection"]])
        if dom in HUBS:
            parent, dd, navp = HUBS[dom]
        else:
            parent = ("but-gmp.html", "BUT GMP") if dom == "but" else ("profil.html", "Profil")
            dd = '<span class="dom d-but">BUT GMP</span>' if dom == "but" else '<span class="dom">Projet personnel</span>'
            navp = "but-gmp.html" if dom == "but" else "profil.html"
        links = [f'<a href="{parent[0]}">{parent[1]}</a>', f'<a href="competences.html#row-{x["id"]}">Dans la matrice</a>', f'<a href="realisations.html#{x["id"]}">Dans les réalisations</a>']
        main = f'    <section><div class="wrap">\n        <div class="gallery photos{" gallery-grid" if len(x["images"]) >= 3 else ""}">{figs}</div>\n        <div class="proof-notes">{notes}{x.get("extra_html","")}</div>\n      </div></section>'
        if x.get("parties"):
            fig = lambda im: f'<figure><a href="assets/img/{im}-1600.webp"><img src="assets/img/{im}-800.webp" alt="{x["alt"][im]}" loading="lazy"></a><figcaption>{x["alt"][im]}</figcaption></figure>'
            main = ""
            bilan = [{"titre": "Mon rôle", "texte": [x["role"]], "images": []}, {"titre": "Ce que j'en retiens", "texte": [x["reflection"]], "images": []}]
            corps = [q for q in x["parties"] if not q.get("html")]
            fin = [q for q in x["parties"] if q.get("html")]
            for q in corps + bilan + fin:
                pt = "".join(f'<p><span class="todo">{t}</span></p>' if t.startswith("À compléter") else f"<p>{t}</p>" for t in q["texte"])
                if q.get("titre"):
                    pt = f'<h2>{q["titre"]}</h2>' + pt
                pf = f'<div class="partie-photos">{"".join(fig(im) for im in q["images"])}</div>' if q["images"] else ""
                main += f'\n    <section class="partie{" bloc-prive" if q.get("prive") else ""}"><div class="wrap{" partie-grid" if pf else ""}"><div>{pt}{q.get("html", "")}</div>{pf}</div></section>'
        prev = (items[i - 1]["id"] + ".html", short(items[i - 1]["title"])) if i else None
        nxt = (items[i + 1]["id"] + ".html", short(items[i + 1]["title"])) if i < len(items) - 1 else None
        body = "\n    ".join([crumbs([("index.html", "Accueil"), parent, (x["id"] + ".html", short(x["title"]))]), title(x["context"], x["title"], x["summary"]), cart(dd, x["competencies"], links, x["situations"])])
        wr(x["id"] + ".html", page(x["title"], x["summary"], body + "\n" + main + "\n    " + pager(prev, nxt), x.get("nav", navp)))

def first_sentence(t, limit=170):
    if len(t) <= limit: return t
    m = re.match(r"(.{40,}?[.!?])(\s|$)", t)
    return m.group(1) if m else t

def card(x):
    return f'''
          <article class="card"><a href="{x["id"]}.html" class="thumb-link"><img src="assets/img/{x["images"][0]}-800.webp" alt="{x["alt"][x["images"][0]]}" loading="lazy"></a><h3><a href="{x["id"]}.html">{x["title"]}</a></h3><p>{first_sentence(x["summary"])}</p>
            <p class="links"><span>{" ".join(f'<a class="chip" href="competences.html?c={c}#matrice">{c}</a>' for c in x["competencies"])} {" ".join(f'<a class="chip situation" href="competences.html?s={s}#matrice">{s}</a>' for s in x["situations"])}</span></p><a class="card-link" href="{x["id"]}.html">Lire la fiche</a></article>'''

BUT_GROUPS = [
    ("fabriquer", "Fabriquer", "Découper, plier, usiner, couler : des pièces réelles.", ["but-avion-tole", "but-cadran-solaire", "but-fonderie"]),
    ("concevoir", "Concevoir", "Imaginer une solution, la dessiner, la mettre en plan.", ["but-sae-1-2", "but-dessin-ensemble"]),
    ("analyser", "Analyser et mesurer", "Comprendre un système existant, le mesurer, le tester.", ["but-moteur-demontage", "but-sae-1-1", "but-aile-bois", "but-mesures"]),
]
byid = {x["id"]: x for x in groups["but"]}
placed = {i for *_, ids in BUT_GROUPS for i in ids}
rest = [x for x in groups["but"] if x["id"] not in placed]
cards = ""
for gid, gt, gd, ids in BUT_GROUPS:
    items_ = [byid[i] for i in ids if i in byid]
    if items_:
        cards += f'''
    <section class="group" id="{gid}"><div class="wrap"><div class="group-head"><h2>{gt}</h2><p>{gd}</p></div><div class="cards cards-photo">{"".join(card(x) for x in items_)}
        </div></div></section>'''
if rest:
    cards += f'''
    <section class="group" id="autres"><div class="wrap"><div class="group-head"><h2>Autres travaux</h2></div><div class="cards cards-photo">{"".join(card(x) for x in rest)}</div></div></section>'''
body = "\n    ".join([crumbs([("index.html", "Accueil"), ("but-gmp.html", "BUT GMP")]), title("BUT 1 · Génie mécanique et productique", "Travaux de formation", "Les travaux de première année à l'IUT de Toulouse, à la Maison de la Formation Jacqueline Auriol. Chaque travail a sa page, reliée aux compétences du BUT GMP.", '<figure class="title-fig"><img src="assets/img/but-gmp-en-tete-1600.webp" srcset="assets/img/but-gmp-en-tete-800.webp 800w, assets/img/but-gmp-en-tete-1600.webp 1428w" sizes="(min-width: 900px) 24rem, 100vw" width="1428" height="681" alt="La Maison de la Formation Jacqueline Auriol, vue depuis l\'extérieur." loading="eager"></figure>'),
    cart('<span class="dom d-but">BUT GMP</span>', ["C1", "C2", "C3", "C4"], ['<a href="projet-tente.html">Froissartage</a> (construire avec du bois coupé sur place)', '<a href="service-informatique.html">Informatique</a> (outils numériques)', '<a href="competences.html?d=but#matrice">Matrice filtrée</a>'])])
body += f'''{cards}
    <section><div class="wrap">
        <p class="links">Hors formation : <a href="but-electronique-embarquee.html">projet personnel d'électronique embarquée</a> · <a href="realisations.html?d=but">toutes les preuves BUT</a></p>
    </div></section>'''
wr("but-gmp.html", page("BUT GMP : travaux de formation", "Travaux de première année du BUT GMP : SAÉ profil d'aile, tôlerie, usinage CNC, fonderie, analyse de systèmes, mesures.", body, "but-gmp.html"))

# Frise chronologique : une colonne par partie du site, une ligne par année.
COLS = [("scout", "Scoutisme", "scoutisme.html"), ("info", "Informatique", "service-informatique.html"),
        ("but", "BUT GMP", "but-gmp.html"), ("lycee", "Au lycée", "lycee.html"), ("perso", "Projets perso", "profil.html")]
PX = {x["id"]: x for x in P}
def img(i):
    v = PX.get(i, {}).get("images") or []
    return v[0] if v else ""
# (année, colonne, titre court, lien, image)
E = []
def ev(an, col, t, lien, im=""): E.append((an, col, t, lien, im))
def fiche(i, an, col, t, im=None): ev(an, col, t, PX[i]["link"], img(i) if im is None else im)
fiche("trottinette-modifiee", 2017, "perso", "Trottinette modifiée")
fiche("lave-vaisselle-2018", 2018, "perso", "Réparer un lave-vaisselle")
fiche("tente-2021", 2021, "scout", "Tente de 2021")
fiche("tente-2022", 2022, "scout", "Tente de 2022")
fiche("stage-fldi", 2022, "perso", "Stage chez FLDI")
ev(2023, "scout", "Tente de 2023", "tente-2023.html", "tente-2023-01")
fiche("taille-tenons", 2023, "scout", "Taille-tenons")
ev(2024, "scout", "Tente en escalier", "tente-2024.html", "tente-2024-camp")
ev(2025, "scout", "Tente 8 places", "tente-2025.html", "tente-baches")
fiche("mobilier-camp", 2025, "scout", "Mobilier de camp")
fiche("entretien-materiel", 2025, "scout", "Matériel de camp")
fiche("ecole-chapelle-3d", 2025, "lycee", "Chapelle Saint-Michel")
fiche("ecole-atelier-3d", 2025, "lycee", "Atelier en 3D")
fiche("ecole-wc-plan", 2025, "lycee", "Plan des WC")
fiche("ecole-soudure-tabourets", 2025, "lycee", "297 tabourets soudés")
ev(2026, "scout", "Tente en deux moitiés", "tente-2026.html", "evolution-02")
fiche("monnaie-grand-jeu", 2026, "scout", "Monnaie du grand jeu")
ev(2026, "info", "Boutique en ligne", "boutique-gdb.html", "tool-boutique")
fiche("igr-scoutmap", 2026, "info", "IGR ScoutMap")
fiche("soleadworks", 2026, "info", "SoLeadWorks")
fiche("portfolio-site", 2026, "info", "Ce portfolio")
for i, t in [("but-avion-tole", "Avion en tôle"), ("but-cadran-solaire", "Cadran solaire"), ("but-fonderie", "Fonderie"),
             ("but-moteur-demontage", "Démontage moteur"), ("but-mesures", "Mesures"), ("but-aile-bois", "Profil d'aile"),
             ("but-sae-1-1", "SAÉ 1.1 : laser"), ("but-sae-1-2", "SAÉ 1.2 : lève-sac"), ("but-dessin-ensemble", "Dessin d'ensemble")]:
    fiche(i, 2026, "but", t)
for i, t in [("volet-roulant-esp32", "Volet roulant"), ("camera-esp32-s3", "Caméra ESP32"),
             ("but-electronique-embarquee", "Électronique 433 MHz"), ("but-centrale-vapeur", "Centrale vapeur")]:
    fiche(i, 2026, "perso", t)

def vignette(col, nom, t, lien, im):
    alt = next((x["alt"][im] for x in P if im in x.get("alt", {})), t)
    pic = f'<img src="assets/img/{im}-800.webp" alt="{alt}" loading="lazy">' if im else ""
    return f'<a class="jalon" href="{lien}">{pic}<span>{t}<small>{nom}</small></span></a>'
rows = ""
for an in sorted({e[0] for e in E}, reverse=True):
    cells = "".join(f'<div class="f-{c}">' + "".join(vignette(c, nom, t, l, im) for a, k, t, l, im in E if a == an and k == c) + "</div>" for c, nom, _ in COLS)
    rows += f'\n        <section class="frise-an"><h2>{an}</h2>{cells}</section>'
tetes = "".join(f'<a class="f-{c}" href="{l}">{nom}</a>' for c, nom, l in COLS)
bloc = f'''    <section id="frise"><div class="wrap frise"><h2>Mes réalisations</h2><p>Chaque vignette ouvre sa page. Pour les classer par compétence : <a href="competences.html">la matrice</a>.</p><div class="frise-tetes"><span></span>{tetes}</div>{rows}
    </div></section>'''
src = rd("index.html")
i, j = src.index("<!-- frise -->"), src.index("<!-- /frise -->")
wr("index.html", src[:i] + "<!-- frise -->\n" + bloc + "\n" + src[j:])
