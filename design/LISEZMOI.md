# Refonte graphique : trois identités (décembre 2026)

Demande de Martin du 17/12/2026 (brief préparé avec un autre assistant). **Ne pas fusionner avant que Martin ait testé** :
une fusion sur `main` publie le site.

## Essayer

- Sans rien installer : ouvrir `dist/sportsgroup-multisports.html` dans un navigateur (démo, données fictives, photos intégrées).
- Site complet en local : `python3 -m http.server 8000` à la racine du dépôt, puis http://localhost:8000/.
- Changer d'univers : bouton **Apparence** en bas de la barre latérale (ordinateur) ou dans le menu ☰ (téléphone).
  Lien direct : `?da=teal`, `?da=neon`, `?da=nature`, `?da=orig` (identité d'avant, pour comparer).
  Le mode Auto / Clair / Sombre est dans le même panneau.

## Ce qui a été fait

| Univers | Clé | Composition | Typographie |
|---|---|---|---|
| Deep Teal | `teal` (par défaut) | barre latérale pétrole, grande photo avec panneau sombre en biais et trait menthe, panneau « Prochaine sortie » sur la photo, rangée de sports en tuiles | Space Grotesk (titres en italique) + Manrope |
| Neon Pulse | `neon` | photo de nuit coupée en diagonale, traits lumineux cyan/magenta, cartes à coin coupé bordées de la couleur du sport, sports en parallélogrammes, boutons biseautés | Barlow Condensed italique + Sora, chiffres en Space Grotesk |
| Natural Harmony | `nature` | fond ivoire grainé, photo dans un cadre organique, feuillage dessiné en vecteur (hors des zones utiles), galets ronds, vague douce au pied de page | Fraunces + DM Sans |

- **Une seule logique** : les trois univers ne sont que du CSS (`sports/identities.css`, section 9) et une couche de présentation
  (`sports/design.js`). Aucune fonction, donnée, route, règle, requête ou table n'a changé. Les six couleurs des sports sont gardées
  (`--c-velo` bleu, `--c-course` rouge, `--c-natation` turquoise, `--c-rando` vert, `--c-muscu` violet, `--c-padel` framboise)
  et chaque univers les utilise pour le sport actif, les repères des cartes et les pictogrammes : 3 × 6 combinaisons.
- **Panneau « Prochaine sortie »** sur la photo d'accueil : reprend la première des sorties prévues déjà listées dessous ;
  un clic fait le même clic que la carte d'origine. Aucun chiffre inventé (il n'apparaît pas sans sortie prévue).
- **Mode clair et sombre** : chaque univers a les deux.
- **Apparence** (`sports/identities.js`) : miniatures des quatre choix, clés `sg-da` et `sg-theme` déjà déclarées dans la page Cookies.
  Les anciennes valeurs `indigo` et `mineral` sont lues `neon` et `nature` sans être réécrites.
  Avant, le sélecteur n'était visible que de l'admin ; il est maintenant visible de tous (c'est une préférence d'affichage).
- **Pages par rôle** (2e PR, 17/12) : les pages communautaires (Groupes, fiche d'un groupe, RDV habituels, Cyclos, Parrainer, Plus)
  gardent la photo du sport en tête, voilée aux couleurs de l'univers ; les pages de données (Mes sorties, Défis, Confiance) ont un
  en-tête dessiné à la place (Deep Teal : courbes de niveau et barres ; Neon Pulse : grille et courbe lumineuse ; Natural Harmony :
  vagues et brin). Tuiles de chiffres, classements (ma ligne en évidence), affiche du prix Plus, champs de formulaire au focus et
  admin sobre sont repris dans chaque univers. Sur téléphone, la barre « Je participe » a un fond pour rester lisible.

## Logo (validé par Martin le 17/12/2026)

`sports/make_logo.py` calcule le symbole à partir de `brand/logo-reference.png` : chevron vert à gauche, grande montagne dont le versant
gauche passe du vert au blanc, socle et crochet intérieur en « G ». Même géométrie partout, seules les couleurs changent.

- `brand/sportsgroup-symbole.svg` (fond sombre), `-symbole-clair.svg` (fond clair), `-monochrome.svg`, `-favicon.svg`
- `brand/sportsgroup-horizontal.svg`, `-compact.svg`, `brand/identites/<univers>-horizontal.svg`
- Dans le site : `sports/brand/symbole.svg` (couleurs par variables CSS). Le nom reste « SportsGroup » en italique.
- Les icônes de l'appli installée et l'onglet du navigateur gardent pour l'instant l'emblème de chaque sport : à remplacer par le
  favicon après validation du symbole.

## Ressources

- `references/` : planches de Martin (jamais affichées dans le site). `photography/<univers>/hero-cycling.png` : originaux conservés.
- `assets/identites/<univers>/hero-velo.webp` (1600 px) et `hero-velo-900.webp` (téléphone) : versions web (35 à 85 Ko).
- **Photo manquante** : `sports/build.py` cherche `assets/identites/<univers>/hero-<sport>.webp` ; si elle n'existe pas, la photo du sport
  (`assets/hero-<sport>.jpg`) puis l'illustration provisoire prennent le relais. Pour ajouter une photo : la déposer dans
  `photography/<univers>/`, la convertir en WebP (1600 px et 900 px de large) sous ce nom, relancer `python3 sports/build.py`.
- **Encore nécessaires** : photos par univers pour la course, la rando, la natation, la muscu et le padel (le padel montre
  l'illustration actuelle), et des photos de groupes pour les vignettes.
- Polices : Fraunces ajoutée à `sports/fonts.py` (servie depuis le site, licence SIL OFL).

## Photos par sport (2e pack)

- Originaux 4K gardés dans `design/photography/<identité>/hero-<discipline>.webp` (noms anglais : strength = muscu, hiking = rando,
  running = course, swimming = natation). `python3 sports/make_photos.py` en tire `assets/identites/<identité>/hero-<sport>.webp`
  (1600 px) et `-900.webp` (téléphone et tablette).
- Cadrage : 9 photos sont retournées horizontalement (liste `MIROIR` de `sports/make_photos.py`) pour que le sportif soit à droite,
  hors du titre ; le panneau « Ta saison » de l'accueil complet est descendu en bas à droite pour dégager les visages ; réglage fin
  par photo dans `PH_FRAME` (`sports/build.py`).
- Chargement : une seule photo par page (celle du sport et de l'univers affichés), sans la photo commune en dessous.
- Captures : `refonte-3-identites/planche-photos-<univers>.jpg` et les 36 captures de `refonte-3-identites/photos-18/`.

## Tests

Voir `docs/conformite/tests.md` (17/12/2026) : conformité, RLS, légal/sécurité, revue robot (176 boutons, aucune erreur), et six
scénarios Playwright rejoués avec chacun des quatre univers par défaut. Captures : dossier `refonte-3-identites/` des fichiers du projet
(1920, 1440, 768, 390 px, clair et sombre).

Accessibilité (2e PR) : contraste du texte ≥ 4,5:1 sur 5 écrans × 3 univers × clair/sombre (Natural Harmony corrigé),
contour de focus visible sur les 58 premiers arrêts au clavier de chaque univers, animations coupées si « mouvement réduit ».

Non testé : un vrai iPhone/Android (seulement l'émulation 390 px), Safari, les lecteurs d'écran.

## Limites connues

- Les formulaires et l'admin gardent volontairement leur disposition (clarté, contenu inchangé) ; seule l'apparence suit l'univers.
- Logo validé par Martin le 17/12 : favicon (`assets/icons/sportsgroup.svg`) et icônes d'appli des 6 sports refaits (`node sports/make_icons.js`) : même symbole, bande de la couleur du sport en bas.
- Photos (2e pack, 17/12) : 14 des 18 combinaisons ont leur propre photo. Il en manque 4, qui gardent la photo commune du sport
  (`assets/hero-<sport>.jpg`) : Deep Teal course et natation, Neon Pulse course, Natural Harmony rando.
- Le dossier `design/` est publié avec le site par GitHub Pages (adresse `/design/…`).

## Revenir en arrière

- La première PR (55) a été fusionnée par Martin le 17/12 à 11 h 44 ; la suite est dans une 2e PR : la fermer suffit pour l'écarter.
- Après fusion : `git revert <commit de fusion>`, ou `?da=orig` / Apparence → « Avant » pour retrouver l'ancien affichage.
- Sauvegarde complète d'avant : `sauvegardes/sportsgroup-2026-12-17-avant-refonte-3-identites.zip` (fichiers du projet),
  et le commit `1dfce16` de `main`.
