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

# Frise horizontale de l'accueil : les réalisations principales, de la plus ancienne à la plus récente.
PARTIES = {"scout": ("Scoutisme", "scoutisme.html"), "info": ("Informatique", "service-informatique.html"),
           "but": ("BUT GMP", "but-gmp.html"), "lycee": ("Au lycée", "lycee.html"), "perso": ("Projets perso", "profil.html")}
# Échelle : chaque année reçoit une largeur (en %) selon son activité ; les graduations marquent les trimestres.
ANNEES = [(2023, 16), (2024, 16), (2025, 26), (2026, 42)]
# (année, moment dans l'année de 0 à 1, partie, titre, lien, image, texte alternatif), dans l'ordre du temps ;
# les cartes alternent au-dessus et au-dessous de l'axe.
FRISE = [
    (2023, .60, "scout", "Taille-tenons", "taille-tenons.html", "taille-tenon-3d", "Modèle 3D du taille-tenons"),
    (2024, .55, "scout", "Tente en escalier", "tente-2024.html", "tente-2024-camp", "Tente en escalier au camp"),
    (2025, .15, "lycee", "Chapelle en 3D", "ecole-chapelle-3d.html", "ecole-chapelle-1", "Modèle 3D de la chapelle"),
    (2025, .40, "lycee", "297 tabourets", "ecole-soudure-tabourets.html", "tabourets-serie", "Tabourets soudés"),
    (2025, .75, "scout", "Tente 8 places", "tente-2025.html", "tente-baches", "Tente 2025 terminée"),
    (2026, .15, "but", "Fonderie", "but-fonderie.html", "but-fonderie-moule", "Moule de fonderie"),
    (2026, .38, "perso", "Volet roulant", "volet-roulant-esp32.html", "volet-caisson", "Volet roulant dans son caisson"),
    (2026, .50, "info", "Boutique en ligne", "boutique-gdb.html", "tool-boutique", "Accueil de la boutique en ligne"),
    (2026, .72, "but", "Profil d'aile", "but-aile-bois.html", "but-aile-1", "Profil d'aile en balsa"),
    (2026, .93, "scout", "Monnaie du jeu", "monnaie-grand-jeu.html", "monnaie-grappe", "Grappe de pièces imprimée en 3D"),
]
debut, x = {}, 0
for an, w in ANNEES:
    debut[an] = (x, w)
    x += w
axe = "".join(f'<span class="an" style="left:{g0}%;width:{w}%">{an}<i></i><i></i><i></i></span>' for an, (g0, w) in debut.items())
items = "".join(f'''
        <li class="f-{c} {"haut" if i % 2 == 0 else "bas"}" style="--x:{min(94.5, debut[an][0] + m * debut[an][1]):.1f}%"><a href="{l}"><img src="assets/img/{im}-800.webp" alt="{alt}" loading="lazy"><b>{t}</b></a></li>''' for i, (an, m, c, t, l, im, alt) in enumerate(FRISE))
legende = "".join(f'<li class="f-{c}"><a href="{l}">{nom}</a></li>' for c, (nom, l) in PARTIES.items())
bloc = f'''    <section id="frise"><div class="wrap frise"><h2>Mes réalisations</h2>
      <div class="frise-scroll" tabindex="0" role="region" aria-label="Frise des réalisations principales"><div class="frise-temps"><div class="frise-axe" aria-hidden="true">{axe}</div>
      <ol>{items}
      </ol></div></div>
      <div class="frise-pied"><ul>{legende}</ul><a href="realisations.html">Tout voir</a></div>
    </div></section>'''
src = rd("index.html")
i, j = src.index("<!-- frise -->"), src.index("<!-- /frise -->")
wr("index.html", src[:i] + "<!-- frise -->\n" + bloc + "\n" + src[j:])
