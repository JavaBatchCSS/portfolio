# Refonte du portfolio — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Cases `- [ ]` pour le suivi.

**Goal:** Site portfolio multi-pages (5) centré sur l'étude de cas « Tente 8 places D ».
**Architecture:** HTML sémantique statique ; `assets/js/*.js` (modules ES) rendent matrice, pièces, étapes depuis `data/*.json` ; viewer x3dom chargé à la demande.
**Tech Stack:** HTML5, CSS3, JS ES2022, Node 22 `node --test` (validation des données), Pillow + ImageMagick (images).
**Spec:** `docs/superpowers/specs/2026-12-14-portfolio-refonte-design.md`

## Global Constraints
- Total pièces = 39 ; longueur totale = 81,4 m ; étapes = 16 ; compétences = C1..C4 ; situations = BE, BM, OPI.
- Aucun visage non flouté ; aucune adresse e-mail réelle dans le dépôt ; aucune requête réseau externe au chargement.

## Review Focus
- Preuve citant une compétence inconnue → test échoue.
- Lien/image/document manquant → test échoue.
- JS désactivé : la page reste lisible (`<noscript>`).
- Mobile 360 px : la matrice défile sans casser la mise en page.
- Impression : navigation masquée, tableaux lisibles.

### Task 1: Images floutées et optimisées
**Files:** Create `tools/prepare_images.py`, `assets/img/*.webp`.
- [ ] Script : pixellise les ellipses de visages listées (photos 1 et 5), exporte WebP 1600 px et 800 px, lit les sources via argument.
- [ ] Vérifier visuellement chaque sortie. Commit.

### Task 2: Documents et modèle 3D
**Files:** Create `assets/docs/*`, `assets/3d/tente.x3d`, `assets/vendor/x3dom/*`, `assets/img/etapes/01..16.webp`.
- [ ] Extraire `<X3D>` en `.x3d`, auto-héberger x3dom, découper les 16 étapes de la fiche, copier PDF/XLSX/SVG. Commit.

### Task 3: Données et tests
**Files:** Create `data/{site,competences,preuves,pieces,assemblage}.json`, `tests/data.test.mjs`.
- [ ] Tests (`node --test`) : totaux 39 / 81,4 ; 16 étapes ; références croisées compétences/fichiers. Les voir échouer, puis écrire les JSON. Commit.

### Task 4: Socle HTML/CSS/JS et pages
**Files:** Create les 5 pages, `assets/css/{main,print}.css`, `assets/js/{site,matrix,parts,steps,viewer}.js`.
- [ ] Rendu et filtres de la matrice, tableau des pièces, stepper, viewer 3D. Test de liens (`tests/links.test.mjs`). Commit.

### Task 5: Vérification
- [ ] `node --test`, captures Playwright desktop/mobile, README et suppression de l'ancien `app.js`/`data.js`/`style.css`. Commit et push.
