# Refonte du portfolio BUT GMP — conception

## Intention
Portfolio évalué par l'IUT (BUT Génie mécanique et productique). Il doit montrer des **preuves** rattachées aux compétences C1–C4 et aux situations BE / BM / OPI. Le fil rouge est le projet scout « Tente 8 places, version D » (froissartage) : une vraie démarche d'ingénierie (besoin → CAO → gamme de coupe/usinage → gamme d'assemblage → réalisation → retour).

## Objectifs
- Mettre le projet Tente en étude de cas, avec modèle 3D interactif, plan de coupe, 16 étapes d'assemblage, photos.
- Matrice C1–C4 × BE/BM/OPI où chaque ligne renvoie à une preuve ; acquis scouts marqués « avant BUT ».
- Site statique codé à la main (HTML/CSS/JS sans dépendance de build), déployable tel quel sur GitHub Pages.
- Contenu éditable dans `data/*.json`, sans toucher au code.

## Non-objectifs / anti-objectifs
- Pas de builder no-code, pas de framework, pas de CDN tiers au chargement.
- Ne rien inventer : tout texte personnel absent reste « À compléter ».
- Aucun visage reconnaissable publié, aucune adresse e-mail dans le dépôt sans accord.

## Contraintes
- Français ; responsive ; clavier/lecteur d'écran (WCAG AA) ; impression PDF propre.
- Images : originaux hors dépôt, visages floutés (pixellisation irréversible) avant export WebP.
- x3dom auto-hébergé (l'export FreeCAD pointait en `http://`, bloqué sur Pages en HTTPS).

## Approches considérées
1. **Une page unique** (l'existant) : simple, mais noie le projet phare. Écarté.
2. **Multi-pages statiques + données JSON + rendu JS léger** (retenue, validée) : étude de cas dédiée, matrice séparée, aucune compilation.
3. Générateur statique (Eleventy/Astro) : plus propre à grande échelle, mais ajoute une chaîne d'outils inutile ici. Écarté.

## Structure
`index.html` accueil · `projet-tente.html` étude de cas · `competences.html` matrice · `realisations.html` autres travaux · `profil.html` profil/contact.

## Données (source de vérité)
- Pièces : le **PDF « version D »** prime sur l'Excel (faîtière 2,6 m, total 81,4 m ; l'Excel donne 3 m / 81,8 m et d'autres diamètres). À confirmer par l'auteur.
- 39 pièces, 14 références, 16 étapes d'assemblage (classeur Excel).

## Laissé au constructeur
Palette, typographie, détails d'animation (sobre).
