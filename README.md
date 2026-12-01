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

- Le pied de page de chaque site ouvre : Qui sommes-nous, Mentions légales, Conditions d'utilisation, Conditions de vente Plus, Confidentialité, Cookies, Accessibilité, Contact. Les textes juridiques sont dans `sports/legal/*.html` (source unique, en français, voir `sports/legal/LISEZMOI.md`) ; l'identité de l'exploitant, les e-mails et les prix se remplissent une seule fois dans l'objet `SG_ORG` en haut de `sports/legal.js`. Les zones surlignées `[à compléter]` restent à remplir, et les textes sont à faire relire par un avocat avant l'ouverture au public. Dossier complet (conformité, sécurité, registre des traitements) : https://claude.ai/artifact/146dYx3S5xhMJ5ys7Vd5h6
- Conformité dans le dépôt : `docs/conformite/` (audit de sécurité avec preuves, audit juridique par domaine, registre des traitements, tests, check-list). Règles à respecter pour tout nouveau développement : `CLAUDE.md`. Test de garde à lancer avant chaque PR : `python3 outils/test-conformite.py`.
- Polices : servies depuis `assets/fonts/` (aucune requête vers Google). Pour changer de police : `python3 sports/fonts.py` puis `python3 sports/build.py`.
- Chaque site est une appli installable (PWA) : `manifest.webmanifest` et `sw.js` dans chaque dossier, icônes dans `assets/icons/`. Sur ordinateur (Chrome, Edge) l'appli s'ouvre dans sa propre fenêtre, barre de titre à la couleur du sport ; sur Android et iPhone elle s'ajoute à l'écran d'accueil avec le logo du sport.
- Si un pictogramme change dans `sports/brand/`, relancer `node sports/make_icons.js` puis `python3 sports/build.py`.

## Catégories, padel et comptes

- Sélecteur : Vélo, Course à pied, Natation (les sports du triathlon), puis « Autres sports » qui ouvre une seconde ligne Rando, Muscu, Padel. Groupes définis par `SPORT_GROUPS` dans `sports/layer.js`.
- Padel (`sports/padel.js`, site `padel/`) : on publie une partie à 4 et le site affiche « Cherche 1, 2 ou 3 joueurs », avec le niveau de 1 à 5.
- Avis après une sortie, critères de confiance, conseils de sécurité, ambiance et modalités propres à chaque sport : `sports/vocab.js`.
- Sorties virtuelles (venues de la démo) : vélo sur MyWhoosh, Zwift, Rouvy, Wahoo RGT ; course sur tapis connecté (Zwift, Kinomap, iFit) ; masquées pour les autres sports.
- Compte (`sports/account.js`) : inscription en 3 étapes (compte, sports et région, niveau par sport), connexion, « Continuer avec Strava », profil modifiable (identité, sports et niveaux, visibilité de l'agenda, notifications, Strava, mot de passe, téléchargement des données, suppression du compte). En démo tout reste dans le navigateur et aucun mot de passe n'est enregistré : la vraie version demandera un serveur.

## Références de niveau

`sports/refs.js` : dans le profil (et en option à l'inscription), chaque sport a sa référence. Vélo : FTP et poids (W/kg, le poids n'est jamais montré). Course : 5 km, 10 km, 20 km ou semi. Natation : 100 m et 1 km. Rando : dénivelé et distance sur une journée. Muscu : développé couché, squat, soulevé de terre. Padel : classement (P25 à P1000) et points. Bouton « Importer depuis Strava » pour ce que Strava fournit (FTP, poids, meilleurs temps en course). Sur la fiche d'un groupe, chaque membre affiche une valeur arrondie et le groupe sa fourchette, comparée à la tienne.

## Identités visuelles (phase de test)

Trois directions artistiques, chacune avec sa propre mise en page, sur le même contenu : **Deep Teal** (tableau de bord premium, pétrole et menthe, Space Grotesk + Manrope), **Electric Indigo** (éditorial numérique, indigo et cyan, Sora + IBM Plex), **Mineral Performance** (marque éditoriale, vert minéral, ivoire et vert lumineux, Archivo étroit + DM Sans), plus **Actuelle** pour comparer. Le bouton rond (en bas à gauche sur mobile, en bas à droite sur ordinateur) ouvre le sélecteur d'identité et de thème (Auto / Clair / Sombre). Le choix est gardé pour tous les sports. Lien direct : ajouter `?da=teal`, `?da=indigo`, `?da=mineral` ou `?da=orig` à l'adresse.

- Mise en page (barre latérale sur ordinateur, accueil en tableau de bord avec panneau « Ta saison », rangée des disciplines, en-têtes photo des pages) : `sports/design.js`. Styles : `sports/identities.css` (raccourcis `@X`, `@TL`, `@IN`, `@MN` développés par `build.py`). Sélecteur : `sports/identities.js`.
- Photos : déposer dans `assets/` `hero-<sport>.jpg` (sportif en action) et, si possible, `groupe-<sport>.jpg` (groupe de pratiquants), en paysage 16:9, environ 1600 px, moins de 400 Ko. Sport = velo, course, natation, rando, muscu, padel. En attendant, `sports/make_visuals.py` produit des visuels d'ambiance (paysages, bassin, salle, court) sous ces noms.
- Notifications : bouton cloche (personnes suivies qui bloquent un créneau ou cochent leurs dispos, places qui se remplissent, RDV, avis à donner). États : nouvelles (pastille), ouvert, lues, en pause. Code dans `sports/design.js`.
- Version officielle : dans `sports/build.py`, mettre `DA_SWITCH = False` et `DA_DEFAULT` sur l'identité retenue, puis relancer le script. On peut ensuite supprimer les blocs des identités non retenues.
- Sauvegarde de l'état d'avant les identités : commit `2f808df`.

## Profil public et photo de profil

- Partout où un membre apparaît (fiche d'un groupe, Mes cyclos, compagnons de route, suggestions, avis, défis, messages du groupe), sa photo et son nom ouvrent son profil public (`#membre-<prénom-initiale>`, `#membre-moi` pour soi) : sports, allure cible, référence de niveau arrondie, départs habituels, ambiance préférée, ancienneté, niveau de confiance (jamais le score ; détail par critère avec Plus), vos sorties en commun, ses prochaines sorties, boutons favoris (liste blanche) et évités (liste noire), lien « Signaler ce profil ». Code : `sports/profile.js`, styles `sports/profile.css`.
- Jamais montré : poids, score exact, avis un par un, les listes de l'autre. Personne n'est prévenu quand on l'ajoute ou le retire d'une liste.
- Photo de profil (`sports/photo.js`) : ajouter, changer, supprimer depuis « Mon profil » ou son profil public. JPEG, PNG ou WebP (type et signature du fichier vérifiés), 8 Mo max, 200 px min ; recadrage en cercle puis réenregistrement en JPEG 320 × 320 px, ce qui supprime les métadonnées (lieu GPS, appareil, date). Consentement à chaque photo et visibilité au choix (tous, membres déjà croisés, personne). En démo la photo reste dans le navigateur.
- Vraie version : stockage d'images (bucket type S3 / R2 ou stockage Supabase), contrôle côté serveur (taille, type, réencodage), modération automatique avant publication (détection de nudité/violence), effacement sous 30 jours après suppression. Coût estimé : quelques euros par mois jusqu'à environ 10 000 membres (≈ 30 Ko par photo).

## Licence

Tous droits réservés © 2026 SportsGroup. Aucune réutilisation sans autorisation écrite : voir [LICENSE](LICENSE).

## Référencement (Google, Bing, aperçus de partage)

- `sports/seo.py` : titres et descriptions par sport dans les 4 langues, adresse canonique, liens de langue (hreflang), aperçus de partage (Open Graph), données structurées (schema.org), texte sans JavaScript. `build.py` l'appelle et écrit aussi `sitemap.xml` et `robots.txt` à la racine.
- Les pages sont en français par défaut ; `?lang=nl`, `?lang=en`, `?lang=de` ouvrent la même page dans la langue voulue (c'est l'adresse que Google indexe pour chaque langue).
- Images d'aperçu : `assets/og/<sport>.jpg` (1200 x 630), générées par `node sports/make_og.js` à partir des photos d'accueil. À relancer si une photo ou un logo change.
- Domaine : constante `SITE` dans `sports/seo.py` (doit correspondre au fichier `CNAME`).

## Mode « premier test » (vrais comptes)

`sports/live.js` branche le site sur une base Supabase (Europe) : inscriptions réelles, sorties, messages, listes, dispos, avis, photos, admin, et plus aucune donnée fictive. Il s'active quand la constante `LIVE` de `sports/build.py` contient l'adresse et la clé publique du projet ; vide, le site reste la démo. Base et règles de sécurité : `supabase/schema.sql`. Mise en route pas à pas : `supabase/LISEZMOI.md`. Bibliothèque : `assets/vendor/supabase-2.119.0.js` (licence MIT, `assets/vendor/supabase-LICENSE.txt`).
