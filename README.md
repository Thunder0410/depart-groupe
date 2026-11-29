# SportsGroup (ex-Départ groupé) — démo

Démo cliquable (données fictives) d'un service qui regroupe les sportifs aux intentions de sortie proches pour partir en groupe. Pas un site de rencontre. Langues : FR, NL, EN, DE.

Un site jumeau par sport, chacun avec ses couleurs, son logo et sa photo :

| Site | Adresse |
|---|---|
| Vélo (SportsGroup Bike) | https://thunder0410.github.io/depart-groupe/ |
| Course à pied (SportsGroup Run) | https://thunder0410.github.io/depart-groupe/course/ |
| Randonnée (SportsGroup Hike) | https://thunder0410.github.io/depart-groupe/rando/ |
| Natation (SportsGroup Swim) | https://thunder0410.github.io/depart-groupe/natation/ |
| Muscu (SportsGroup Gym) | https://thunder0410.github.io/depart-groupe/muscu/ |

## Mettre à jour

La démo de référence est la version vélo, `src/demo.html` (copie de la démo travaillée dans le projet). Ne modifie pas `index.html` ni les dossiers des sports à la main : ils sont générés.

```
cp /mnt/project-files/demo/index.html src/demo.html
python3 sports/build.py
```

Le script ajoute à la démo le logo, les couleurs, la photo d'accueil, le sélecteur de sport et la couche qui adapte textes, données et allures (min/km pour la course, km/h pour la rando, min/100 m pour la natation, niveaux 1 à 5 pour la muscu). Il signale toute ancre disparue si la démo a beaucoup changé.

- Nom de marque : constante `BRAND` dans `sports/build.py`.
- Couleurs : `sports/layer.css`. Textes, lexique et données par sport : `sports/layer.js`.
- Logos : `sports/brand/`. Illustrations provisoires : `sports/art/`. Photos : `assets/` (voir `sports/PROMPTS-COMFYUI.md`).
- Ajouter un sport : liste `SPORTS` dans `sports/build.py`, puis un bloc dans `sports/layer.js` (textes, lexique, données), ses couleurs dans `sports/layer.css`, un logo dans `sports/brand/` et une illustration dans `sports/art/`.
- `dist/sportsgroup-multisports.html` : fichier autonome avec tous les sports, pour une démo hors ligne.

## Pages légales et appli installable

- Le pied de page de chaque site ouvre : Qui sommes-nous, Mentions légales, Conditions d'utilisation, Confidentialité, Cookies, Contact, en FR/NL/EN/DE (`sports/legal.js`). Les zones surlignées `[…]` (forme juridique, adresse, numéro BCE, responsable de publication, e-mails, prix, tribunal) restent à compléter avant le lancement public, et les textes sont à faire relire par un juriste.
- Chaque site est une appli installable (PWA) : `manifest.webmanifest` et `sw.js` dans chaque dossier, icônes dans `assets/icons/`. Sur ordinateur (Chrome, Edge) l'appli s'ouvre dans sa propre fenêtre, barre de titre à la couleur du sport ; sur Android et iPhone elle s'ajoute à l'écran d'accueil avec le logo du sport.
- Si un pictogramme change dans `sports/brand/`, relancer `node sports/make_icons.js` puis `python3 sports/build.py`.

## Licence

Tous droits réservés © 2026 SportsGroup. Aucune réutilisation sans autorisation écrite : voir [LICENSE](LICENSE).
