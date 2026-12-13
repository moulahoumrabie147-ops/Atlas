# Atlas Tunisie

Atlas interactif des 24 gouvernorats de Tunisie, en français (avec les noms en arabe).

- **Carte** cliquable : survol pour identifier un gouvernorat, clic pour ouvrir sa fiche (chef-lieu, population, superficie, densité, rangs, sites à découvrir). Coloration par région, population, densité ou superficie. Recherche par nom, ville ou site (sans tenir compte des accents). Lien direct vers une fiche avec l'ancre, par exemple `#TN-51` pour Sousse.
- **Tableau** triable de tous les gouvernorats, avec les totaux nationaux.
- **Quiz** : dix gouvernorats à retrouver sur la carte.

Site statique sans dépendance ni étape de construction : ouvrez `index.html` dans un navigateur, ou publiez le dossier tel quel (GitHub Pages, Netlify, Vercel…).

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page et mise en page des trois vues |
| `style.css` | Styles (responsive) |
| `app.js` | Projection et dessin de la carte en SVG, fiches, recherche, tableau, quiz |
| `data/gouvernorats.js` | Données des 24 gouvernorats (à compléter ou corriger ici) |
| `data/tunisie-geo.js` | Limites des gouvernorats (GeoJSON simplifié) |

## Sources

- Population : recensement général de la population et de l'habitat 2014, Institut national de la statistique (INS).
- Limites administratives : [geoBoundaries](https://www.geoboundaries.org), jeu gbOpen TUN ADM1, licence CC BY 4.0.
