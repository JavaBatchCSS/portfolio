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
    if x["domain"] in ("but", "perso", "lycee", "stage") or x.get("page"):
        groups.setdefault(keyof(x), []).append(x)
groups.setdefault("but", [])
for dom, items in groups.items():
    for i, x in enumerate(items):
        figs = "".join(f'<figure><a href="assets/img/{im}-1600.webp"><img src="assets/img/{im}-800.webp" alt="{x["alt"][im]}" loading="lazy"></a><figcaption>{x["alt"][im]}</figcaption></figure>' for im in x["images"])
        notes = "".join(f"<p>{t}</p>" if not t.startswith("À compléter") else f'<p><span class="todo">{t}</span></p>' for t in ((x["summary_long"] if isinstance(x.get("summary_long"),list) else [x["summary_long"]]) if x.get("summary_long") else []) + [x["role"], x["reflection"]])
        if dom in HUBS:
            parent, dd, navp = HUBS[dom]
        else:
            autre = ("profil.html", "Profil") if x["id"] == "stage-fldi" else ("perso.html", "Projets perso")
            parent = ("but-gmp.html", "BUT GMP") if dom == "but" else autre
            dd = '<span class="dom d-but">BUT GMP</span>' if dom == "but" else f'<span class="dom">{"Stage" if x["id"] == "stage-fldi" else "Projet personnel"}</span>'
            navp = "but-gmp.html" if dom == "but" else parent[0]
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
    img = x["images"][0] if x["images"] else None  # certaines fiches n'ont pas encore de photo
    photo = f'<a href="{x["id"]}.html" class="thumb-link"><img src="assets/img/{img}-800.webp" alt="{x["alt"][img]}" loading="lazy"></a>' if img else ""
    return f'''
          <article class="card">{photo}<h3><a href="{x["id"]}.html">{x["title"]}</a></h3><p>{first_sentence(x["summary"])}</p>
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

# Rubrique « Projets perso » : certains éléments figurent aussi dans une autre rubrique.
PERSO_GROUPS = [
    ("fabriquer", "Fabriquer", "Des objets conçus et réalisés de mes mains, dont certains servent aussi au scoutisme.", ["monnaie-grand-jeu", "taille-tenons", "trottinette-modifiee"]),
    ("reparer", "Réparer", "Comprendre une panne et remettre un appareil en service.", ["volet-roulant-esp32", "but-centrale-vapeur", "lave-vaisselle-2018"]),
    ("electronique", "Électronique programmée", "Des montages autour de cartes ESP32, également présentés dans la rubrique Informatique.", ["camera-esp32-s3", "but-electronique-embarquee"]),
]
touts = {x["id"]: x for x in P}
cartes_perso = "".join(f'''
    <section class="group" id="{gid}"><div class="wrap"><div class="group-head"><h2>{gt}</h2><p>{gd}</p></div><div class="cards cards-photo">{"".join(card(touts[i]) for i in ids)}
        </div></div></section>''' for gid, gt, gd, ids in PERSO_GROUPS)
body = "\n    ".join([crumbs([("index.html", "Accueil"), ("perso.html", "Projets perso")]),
    title("Hors formation", "Projets personnels", "Ce que je répare, fabrique et programme à titre personnel. Certaines réalisations rejoignent le scoutisme ou l'informatique : on les retrouve dans les deux rubriques."),
    cart('<span class="dom">Projets personnels</span>', ["C1", "C2", "C3", "C4"], ['<a href="scoutisme.html">Scoutisme</a>', '<a href="service-informatique.html">Informatique</a>', '<a href="competences.html?d=perso#matrice">Matrice filtrée</a>'])])
wr("perso.html", page("Projets personnels", "Projets personnels : fabrications, réparations et électronique programmée.", body + cartes_perso, "perso.html"))

# Une page par année : tout ce qui s'y rattache, classé par thème.
MANUELLES = {  # pages écrites à la main : (année, thème, titre, image, résumé)
    "tente-2023": (2023, "scout", "Tente 2023", "tente-2023-01", "Tente en arc de la patrouille du Cerf, mes premiers plans 3D."),
    "tente-2024": (2024, "scout", "Tente en escalier et installations", "tente-2024-camp", "Tente surélevée, table et coin cuisine du camp."),
    "tente-2025": (2025, "scout", "Tente 2025", "tente-baches", "Tente de 8 places : 39 pièces, 81,4 m de bois."),
    "tente-2026": (2026, "scout", "Tente 2026", "evolution-02", "Une tente conçue en modules : plans et liste de débit."),
    "boutique-gdb": (2026, "info", "Boutique en ligne de la fédération", "tool-boutique", "Application de commande, de vente et d'administration."),
}
REPORTS = {2019: ["trottinette-modifiee"], 2024: ["taille-tenons", "ecole-chapelle-3d", "ecole-atelier-3d", "ecole-wc-plan"]}  # réalisations à cheval sur deux années
REPERES = {2020: "J'entre à la troupe Saint-Elme, à Carcassonne.", 2023: "Je commence à dessiner les installations de camp en 3D."}
THEMES = [("scout", "Scoutisme"), ("info", "Informatique"), ("but", "BUT GMP"), ("lycee", "Au lycée"), ("perso", "Projets perso"), ("stage", "Stage")]
def theme(x):
    return {"froissartage": "scout", "informatique": "info"}.get(x["domain"], x["domain"])
def carte_main(i):
    _, _, t, im, resume = MANUELLES[i]
    return f'''
          <article class="card"><a href="{i}.html" class="thumb-link"><img src="assets/img/{im}-800.webp" alt="{t}" loading="lazy"></a><h3><a href="{i}.html">{t}</a></h3><p>{resume}</p><a class="card-link" href="{i}.html">Lire la fiche</a></article>'''
fiches = [x for x in P if x["domain"] in ("but", "perso", "lycee", "stage") or x.get("page")]
ans = list(range(2017, 2027))
for n, an in enumerate(ans):
    blocs = ""
    for th, nom in THEMES:
        c = [carte_main(i) for i, m in MANUELLES.items() if m[0] == an and m[1] == th]
        c += [card(x) for x in fiches if theme(x) == th and (x["year"] == an or x["id"] in REPORTS.get(an, []))]
        if c:
            blocs += f'''
    <section class="group" id="{th}"><div class="wrap"><div class="group-head"><h2>{nom}</h2></div><div class="cards cards-photo">{"".join(c)}
        </div></div></section>'''
    choix = " ".join('<a href="annee-' + str(a) + '.html"' + (' aria-current="page"' if a == an else '') + '>' + str(a) + '</a>' for a in ans)
    body = "\n    ".join([crumbs([("index.html", "Accueil"), (f"annee-{an}.html", str(an))]),
        title("Par année", str(an), REPERES.get(an, f"Ce qui se rattache à l'année {an}.")),
        f'<nav class="wrap annees" aria-label="Choisir une année">{choix}</nav>'])
    wr(f"annee-{an}.html", page(f"Année {an}", f"Réalisations de l'année {an}.", body + blocs + "\n    " + pager((f"annee-{an-1}.html", str(an - 1)) if n else None, (f"annee-{an+1}.html", str(an + 1)) if n < len(ans) - 1 else None)))

# Frise horizontale de l'accueil : les réalisations principales, de la plus ancienne à la plus récente.
PARTIES = {"scout": ("Scoutisme", "scoutisme.html"), "info": ("Informatique", "service-informatique.html"),
           "but": ("BUT GMP", "but-gmp.html"), "lycee": ("Au lycée", "lycee.html"), "perso": ("Projets perso", "perso.html")}
# Échelle : les années anciennes tiennent en quelques millimètres, 2025 et 2026 portent les cartes.
# La piste fait deux largeurs d'écran : à gauche 2017-2024, à droite 2025-2026 (affiché à l'ouverture).
ANNEES = [(an, 6.25) for an in range(2017, 2025)] + [(2025, 21.5), (2026, 28.5)]
SOUS = {
    "ecole-chapelle-3d.html": "Trois versions", "ecole-atelier-3d.html": "Quatre versions",
    "ecole-soudure-tabourets.html": "Soudure MIG-MAG", "tente-2025.html": "Et installations",
    "tente-2026.html": "Et installations", "volet-roulant-esp32.html": "Carte ESP32",
    "boutique-gdb.html": "La fédération", "igr-scoutmap.html": "Itinéraires",
    "but-aile-bois.html": "SAÉ 1.3", "ecole-wc-plan.html": "Plan coté",
    "mobilier-camp.html": "Table et lits", "but-fonderie.html": "Moulage au sable",
    "but-avion-tole.html": "Découpe, pliage", "but-moteur-demontage.html": "Analyse",
    "but-cadran-solaire.html": "Usinage CNC", "but-centrale-vapeur.html": "Réparation",
    "camera-esp32-s3.html": "Motorisée", "soleadworks.html": "Mobilier de camp",
    "monnaie-grand-jeu.html": "Métal coulé",
    "trottinette-modifiee.html": "Modifiée", "lave-vaisselle-2018.html": "Dépannage",
    "tente-2021.html": "Sept lits", "tente-2022.html": "En U", "tente-2023.html": "En arc",
    "tente-2024.html": "En escalier", "taille-tenons.html": "Machine",
}
# (année, moment dans l'année de 0 à 1, partie, titre, lien, image, texte alternatif), dans l'ordre du temps ;
# les cartes alternent au-dessus et au-dessous de l'axe.
FRISE = [
    (2025, .10, "lycee", "Chapelle en 3D", "ecole-chapelle-3d.html", "ecole-chapelle-1", "Modèle 3D de la chapelle"),
    (2025, .35, "lycee", "Atelier en 3D", "ecole-atelier-3d.html", "ecole-atelier-1", "Modèle 3D de l'atelier"),
    (2025, .55, "lycee", "297 tabourets", "ecole-soudure-tabourets.html", "tabourets-serie", "Tabourets soudés"),
    (2025, .62, "scout", "Tente 2025", "tente-2025.html", "tente-baches", "Tente 2025 terminée"),
    (2026, .38, "perso", "Volet roulant", "volet-roulant-esp32.html", "volet-caisson", "Volet roulant dans son caisson"),
    (2026, .50, "info", "Boutique en ligne", "boutique-gdb.html", "tool-boutique", "Accueil de la boutique en ligne"),
    (2026, .65, "info", "IGR ScoutMap", "igr-scoutmap.html", "tool-scoutmap", "Carte de l'outil IGR ScoutMap"),
    (2026, .58, "scout", "Tente 2026", "tente-2026.html", "evolution-02", "Modèle 3D de la tente 2026"),
    (2026, .80, "but", "Profil d'aile", "but-aile-bois.html", "but-aile-1", "Profil d'aile en balsa"),
]
# Les autres : assets/js/frise.js en tire une de 2025 et deux de 2026 à chaque chargement.
AUTRES = [
    (2025, .65, "lycee", "Plan des WC", "ecole-wc-plan.html", "ecole-wc-plan", "Plan des WC en 3D"),
    (2025, .70, "scout", "Mobilier de camp", "mobilier-camp.html", "chantier-table", "Construction de la table de camp"),
    (2026, .12, "but", "Fonderie", "but-fonderie.html", "but-fonderie-moule", "Moule de fonderie"),
    (2026, .20, "but", "Avion en tôle", "but-avion-tole.html", "but-avion-1", "Avion en tôle"),
    (2026, .25, "but", "Démontage moteur", "but-moteur-demontage.html", "but-moteur-demontage", "Moteur démonté"),
    (2026, .30, "but", "Cadran solaire", "but-cadran-solaire.html", "but-cadran-documents", "Documents du cadran solaire"),
    (2026, .45, "perso", "Centrale vapeur", "but-centrale-vapeur.html", "but-vapeur-evier", "Centrale vapeur ouverte"),
    (2026, .58, "perso", "Caméra ESP32", "camera-esp32-s3.html", "camera-interieur", "Intérieur de la caméra"),
    (2026, .72, "info", "SoLeadWorks", "soleadworks.html", "tool-soleadworks", "Accueil de SoLeadWorks"),
    (2026, .95, "scout", "Monnaie du jeu", "monnaie-grand-jeu.html", "monnaie-grappe", "Grappe de pièces imprimée en 3D"),
]
# Petites vignettes des années précédentes. Sans photo (None), la vignette affiche l'année.
ANCIENNES = [
    (2017, .50, "perso", "Trottinette", "trottinette-modifiee.html", None, ""),
    (2018, .50, "perso", "Lave-vaisselle", "lave-vaisselle-2018.html", None, ""),
    (2021, .50, "scout", "Tente 2021", "tente-2021.html", "tente-2021-3d", "Modèle 3D de la tente 2021"),
    (2022, .50, "scout", "Tente 2022", "tente-2022.html", "tente-2022-3d", "Modèle 3D de la tente 2022"),
    (2023, .25, "scout", "Tente 2023", "tente-2023.html", "tente-2023-01", "Modèle 3D de la tente 2023"),
    (2023, .75, "perso", "Taille-tenons", "taille-tenons.html", "taille-tenon-3d", "Modèle 3D du taille-tenons"),
    (2024, .50, "scout", "Tente 2024", "tente-2024.html", "tente-2024-camp", "Tente 2024 au camp"),
]
CARTES = sorted([(f, False) for f in ANCIENNES] + [(f, False) for f in FRISE] + [(f, True) for f in AUTRES], key=lambda c: c[0][:2])
debut, x = {}, 0
for an, w in ANNEES:
    debut[an] = (x, w)
    x += w
axe = "".join(f'<a class="an{" court" if w < 10 else ""}" href="annee-{an}.html" style="left:{g0}%;width:{w}%" aria-label="Voir l\'année {an}"><span>{an}</span></a>' for an, (g0, w) in debut.items())
items = ""
rang, annee = 0, None
for (an, m, c, t, l, im, alt), autre in CARTES:
    classe, masque = f"f-{c}", " hidden"
    if not autre:  # sans JavaScript, seules les principales s'affichent
        classe += (" haut" if rang % 2 == 0 else " bas") + (" debut-an" if an != annee else "")
        masque, rang, annee = "", rang + 1, an
    x_ = min(97, debut[an][0] + m * debut[an][1])
    if t.startswith("Tente 20"):  # la tente est l'élément principal du camp
        classe += " phare"
    vig = f'<img src="assets/img/{im}-800.webp" alt="{alt}" loading="lazy">' if im else f'<span class="sans-photo" aria-hidden="true">{an}</span>'
    items += f'''
        <li class="{classe}" data-an="{an}" data-x="{x_:.1f}"{" data-autre" if autre else ""} style="--x:{x_:.1f}%"{masque}><a href="{l}">{vig}<span class="leg"><b>{t}</b><small>{SOUS[l]}</small></span></a></li>'''
legende = "".join(f'<li class="f-{c}"><a href="{l}">{nom}</a></li>' for c, (nom, l) in PARTIES.items())
bloc = f'''    <section id="frise"><div class="wrap frise"><h2>Mes principales réalisations</h2><p class="frise-aide">Les flèches remontent jusqu'en 2017. Une carte ouvre la fiche, une année montre tout ce qui s'y rattache.</p>
      <button type="button" class="frise-anciennes" aria-expanded="false" hidden>Voir les années précédentes</button>
      <div class="frise-boite"><button type="button" class="frise-fleche" data-sens="-1" aria-label="Années précédentes" hidden>‹</button>
      <div class="frise-scroll" tabindex="0" role="region" aria-label="Frise des réalisations principales"><div class="frise-temps"><nav class="frise-axe" aria-label="Voir par année">{axe}</nav>
      <ol>{items}
      </ol></div></div>
      <button type="button" class="frise-fleche" data-sens="1" aria-label="Années suivantes" hidden>›</button></div>
      <div class="frise-pied"><ul>{legende}</ul><a href="realisations.html">Tout voir</a></div>
    </div></section>'''
src = rd("index.html")
i, j = src.index("<!-- frise -->"), src.index("<!-- /frise -->")
wr("index.html", src[:i] + "<!-- frise -->\n" + bloc + "\n" + src[j:])
