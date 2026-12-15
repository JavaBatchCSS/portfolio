# Portfolio BUT GMP

Site statique (HTML, CSS, JavaScript natif) sans outil de compilation, publié par GitHub Pages depuis la racine de `main`.

## Pages
| Page | Rôle |
|---|---|
| `index.html` | Accueil : positionnement, chiffres clés, lien froissartage → GMP |
| `projet-tente.html` | Étude de cas : modèle 3D, liste des pièces, 16 étapes, réalisation |
| `competences.html` | Matrice C1–C4 × BE/BM/OPI avec filtres |
| `realisations.html` | Fiches de preuves détaillées |
| `profil.html` | Profil et contact |

## Modifier le contenu (sans toucher au code)
Tout le contenu est dans `data/` ; les textes « À compléter » s'affichent sur fond hachuré tant qu'ils ne sont pas remplacés.
- `site.json` : nom, établissement, e-mail, texte d'accroche, « à propos ».
- `preuves.json` : une entrée par réalisation (compétences, situations, images, documents, rôle, retour).
- `pieces.json`, `assemblage.json` : liste des pièces et gamme de montage.
- `competences.json` : référentiel (à ne modifier que si le référentiel change).

## Travailler en local
```bash
npm run serve   # http://localhost:8080 (nécessaire : les données sont chargées par fetch)
npm test        # valide les données (totaux, références croisées, liens, images)
```

## Images et vie privée
Les originaux ne sont **pas** dans le dépôt. `tools/prepare_images.py <sources> assets/img` pixellise les visages listés dans le script puis exporte des WebP (800 et 1600 px). Pour ajouter une photo avec des personnes : déclarer les zones de visage dans `IMAGES`, relancer, **vérifier visuellement**.

## Déploiement
GitHub Pages sert la branche `main` ; `CNAME` conserve le domaine personnalisé.

## Sous-pages et outils (mise à jour)

- Pages courtes : `projet-tente.html` (vue d'ensemble) puis `tente-2023.html`, `tente-2024.html`, `tente-2025.html`, `tente-2026.html`.
- Une page par preuve du BUT / projets personnels : `but-*.html`, générées depuis `data/preuves.json` par `python3 tools/build_proof_pages.py`.
- Domaines : scoutisme (dont froissartage), informatique, BUT GMP, projets personnels (`?d=perso`).
- Ne jamais publier : noms de tiers, lien Apps Script, PDF non nettoyés (`tools/strip_pdf_metadata.py`).

- `boutique-gdb.html` : présentation détaillée de la boutique en ligne (page d'entrée : `service-informatique.html`).
