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

## Licence

Tous droits réservés © 2026 SportsGroup. Aucune réutilisation sans autorisation écrite : voir [LICENSE](LICENSE).
