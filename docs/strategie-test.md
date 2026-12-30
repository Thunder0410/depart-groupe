# SportsGroup : revue de la stratégie avant le test

1er décembre 2026 · Martin

> Document de référence pour le test entre amis. Toute modification du site pendant la préparation du test doit respecter les décisions de ce fichier.

## Verdict en bref

L'âme du service est encore là, mais elle est noyée. En trois jours, le projet est passé d'une idée simple (« dis-nous quand tu veux rouler, on te trouve un groupe ») à une plateforme complète. Il y a maintenant six sports, une trentaine de fonctions, un abonnement, une compétition, du parrainage récompensé, des stories et un événement mensuel organisé par SportsGroup.

Aucune de ces fonctions n'est mauvaise en soi. Mais le service n'a pas encore prouvé la seule chose qui compte : qu'une personne qui veut rouler samedi trouve un groupe et part. Le plus grand risque n'est pas une fonction manquante. C'est d'arriver sur un site vide, ou trop riche pour comprendre en dix secondes quoi faire.

**Recommandation :** faire le test entre amis avec un périmètre réduit. Le vélo et le padel, chacun dans son propre cercle, une région, et cinq ou six fonctions. Tout le reste est masqué par un réglage, pas supprimé, et revient fonction par fonction quand le cœur marche.

## L'âme du service : ce qui doit rester vrai

Le service tient en quatre promesses. Chaque fonction est jugée sur une seule question : **aide-t-elle quelqu'un à partir en groupe cette semaine ?**

1. **Je dis quand et d'où je veux rouler, le site me trouve un groupe.** En moins d'une minute, sans chercher dans des annonces.
2. **On cherche une sortie, jamais une personne.** Pas de profils à parcourir, rien qui ressemble à un site de rencontre.
3. **Je roule avec des gens fiables, en sécurité.** Ponctualité, comportement en peloton, possibilité d'éviter quelqu'un sans conflit.
4. **C'est local et gratuit pour l'essentiel.** Ça marche là où on habite, mieux que les groupes Facebook trop petits.

## Inventaire : chaque fonction jugée sur ce critère

Sur environ 25 grandes fonctions, 9 servent directement le cœur. Les autres sont utiles plus tard, quand il y aura du monde, ou s'éloignent de l'âme.

| Fonction | Aide à partir en groupe ? | Ce qu'elle coûte | Pour le test |
| --- | --- | --- | --- |
| Publier une intention + regroupement automatique | oui, c'est le cœur | — | garder |
| Ma semaine (dispos par créneau) | oui, remplit les groupes | moyen | garder |
| RDV habituels + jauge | oui, le site n'est jamais vide | faible | garder |
| Favoris et évités | oui, différence forte avec Facebook | faible | garder |
| Lancer mon groupe (chef de file) | oui quand il y a peu de monde | moyen | garder, sans le bonus Plus |
| Participation à 3 choix | oui | faible | garder |
| Ambiance du peloton | oui, clarifie les attentes | faible | garder |
| Allure et vitesse du jour | oui | faible | garder l'allure seule |
| Météo du lieu et de l'heure | oui | faible | garder |
| Clubs et événements | oui plus tard (apporte du monde) | modération | 1 ou 2 clubs saisis à la main |
| Confiance (7 critères, profil de roulage, tri, rachat) | utile, mais lourd | élevé | simplifier fortement |
| Profil public avec photo, FTP, W/kg | non, va vers le profil à consulter | moyen + RGPD | réduire |
| Sorties sur invitation | peu : WhatsApp le fait déjà | faible | masquer |
| Courbe des allures, références de niveau | peu | moyen | masquer |
| Sorties virtuelles | non : ni route ni RDV | faible | masquer |
| Compétition (points, Maillot de la commune) | motive, mais exige du monde | moyen | repousser |
| Plus, maillot payant, carnet flouté, bonus chef de file | non, c'est le modèle économique | élevé | désactiver pendant le test |
| Parrainage récompensé, stories, défi photo | croissance, pas usage | moyen | repousser, garder un simple lien d'invitation |
| Grand Départ mensuel | oui, très motivant | élevé : SportsGroup devient organisateur | repousser |
| Strava (stats perso) | non | contraintes API | repousser |
| Cinq autres sports, réservation padel | non pour le vélo | très élevé | geler (sauf padel testé dans son cercle) |
| 4 langues, conformité RGPD, 2FA | nécessaire | déjà fait | garder (test en français) |

## Les tensions et risques constatés

**1. Le chemin principal s'est éparpillé.** Au départ, une seule porte : « je veux rouler ». Aujourd'hui, huit : Trouver mon groupe, Lancer mon groupe, Ma semaine, RDV habituels, sorties de club, événements, Grand Départ, virtuel. Proposition : une seule question sur l'accueil, « Quand veux-tu rouler ? ». Le site répond avec une liste unique qui mélange groupes, RDV et sorties de club, du plus adapté au moins adapté. Lancer son groupe arrive seulement quand rien ne convient.

**2. On glisse du regroupement vers les annonces.** Le chef de file avec bonus et les sorties sur invitation poussent vers « je crée, vous venez ». C'est ce que font déjà Facebook et WhatsApp. Ce qui distingue SportsGroup, c'est que le site forme le groupe. Ça doit rester le chemin par défaut.

**3. La confiance est devenue un système de notation complet.** Sept critères, un profil de roulage, un tri par signalements, un rachat, un bonus de parrainage, et le détail visible par les abonnés. Pour des amateurs, le risque est de se sentir jugé. Payer pour voir les défauts des autres va contre l'âme. Entre amis et à 20 personnes, l'anonymat ne tient pas.

**4. Le profil public rapproche du site de rencontre.** Photo, page cliquable, FTP, W/kg, ambiance préférée : on finit par consulter des personnes. Pour rouler, il suffit d'un prénom, d'une allure, des sorties faites ensemble, et d'une photo pour se reconnaître au rendez-vous.

**5. La sécurité et la compétition se contredisent par endroits.** Le niveau « C'est la guerre » cohabitait avec la règle « jamais la vitesse » et les conseils de prudence. Si SportsGroup organise lui-même le Grand Départ, il devient responsable : assurance, commune, police, capitaines de route.

**6. La dispersion et la charge de travail.** Six sports avant le premier groupe réel, chacun devant atteindre sa propre masse critique. Plus de 20 PR en trois jours, la modération, les clubs, les signalements, le juridique et quatre langues reposent sur une seule personne bénévole.

**Ce qui est solide et doit rester :** les RDV habituels, Ma semaine, les évités, l'appui sur les clubs, et une conformité RGPD prise au sérieux dès le début.

## Décisions prises (1er décembre 2026)

1. **Le cœur = le site forme le groupe (modèle B), pas un tableau d'annonces.** L'accueil est refait autour de la seule question « Quand veux-tu rouler ? ». RDV habituels et sorties de club restent dans la même liste de propositions, en complément, pour que le site ne soit jamais vide.
2. **Confiance détaillée, compétition, Plus et ses attraits : masqués pendant le test, mais annoncés.** Une courte section « Bientôt sur SportsGroup » présente chaque fonction à venir en une phrase, sans bouton actif, pour donner envie aux testeurs.
3. **Deux cercles de test séparés : vélo et padel.** Chacun avec ses propres testeurs (au moins 10). Padel sans réservation de terrain : le site forme des groupes de 4 de niveau proche. Les autres sports restent gelés et s'ouvrent un par un quand un cercle tourne seul.
4. **Photo encouragée, visible seulement dans le groupe de la sortie.** Pas de profil public à parcourir ; FTP et W/kg restent privés. Sans photo, un champ « Comment me reconnaître » (tenue, vélo) s'affiche dans le groupe. Photo non obligatoire (minimisation RGPD, à vérifier).
5. **Échelle d'ambiance arrêtée à « Nerveux ».** « C'est la guerre » est retiré.
6. **Grand Départ : pas maintenant.** Gardé pour de l'événementiel quand la trésorerie tournera ; organisateur ou club partenaire à décider à ce moment-là.

**Ajout du 2 décembre 2026 (Martin)** : dès qu'un membre s'est engagé (groupe rejoint ou lancé, RDV habituel avec « Je participe » ou « Peut-être »), l'accueil commence par ses sorties prévues en cartes ; la question « Quand veux-tu rouler ? » reste juste en dessous, sous « Ajouter une sortie ». Une réponse à un RDV habituel vaut pour une seule date, écrite en toutes lettres. Sans engagement, l'accueil ne change pas.

**Ajout du 8 décembre 2026 (Martin)** :
- **Fiche membre ouverte à tous les membres connectés** (plus seulement l'admin), avec une **recherche par prénom** dans « Mes amis » pour ajouter quelqu'un en favori ★ (deux favoris réciproques = amis). Cela remplace le point 4 « pas de profil public à parcourir » : la fiche reste sobre (prénom, initiale, région, sports, allure, ancienneté, trois chiffres sûrs, groupes à venir visibles) ; la photo garde son réglage (membres d'une même sortie ou personne) ; FTP, W/kg, poids, listes et avis restent privés ; un membre peut refuser d'apparaître dans la recherche.
- **Chiffres sûrs seulement** : plus de kilomètres, d'heures ni de vitesse estimés (vitesse théorique × durée prévue). On compte les groupes rejoints, les groupes créés et les partenaires différents, sur les sorties terminées avec au moins un autre membre.
- **Accueil d'un membre engagé** : ses sorties prévues, puis le **calendrier de ses favoris sur deux semaines** (ses sorties, les groupes où vont ses favoris, les dispos que ses amis partagent). « Ajouter une sortie » et son formulaire sont retirés : le bouton « + » suffit. Sans engagement, la question « Quand veux-tu rouler ? » reste en tête, le calendrier juste après. Les liens Ma semaine, RDV habituels et Mode d'emploi restent.
- **Padel simplifié (idées de Piet, feu vert de Martin)** : créneaux fixes de 1 h 30 à choix multiple (09h00, 10h30, 12h00, 13h30, 15h00, 16h30, 18h00, 19h30, 21h00) au lieu de l'horloge ; « Club souhaité » : un ou plusieurs clubs belges dans un menu, les derniers clubs en tête, l'adresse reprise du club (plus de point de RDV précis) ; plus de durée (toujours 1 h 30), de taille (toujours 4, 2 si le club a un terrain simple) ni de type de partie ; niveaux wallons 100 à 1000 (série MD, WD ou MX au profil, jamais un filtre) au lieu de P50 à P1000 ; créer sa partie directement depuis l'accueil, avec jusqu'à 2 amis déjà partants (favoris réciproques) ; lien facultatif vers la fiche AFPadel saisi par le membre. Toujours pas de réservation ni de paiement : lien vers le site du club.

**Ajout du 28 décembre 2026 (demande de Martin, à valider avant fusion)** :
- **Ouverture au monde entier** : villes et adresses de tous les pays, recherche par rayon (5, 10, 25 ou 50 km), heure de chacun, kilomètres ou miles, français, néerlandais, anglais et allemand.
- **Cela élargit ce que le site permet, pas le test.** Le test reste autour de Tournai et Taintignies : un groupe se forme quand assez de personnes sont au même endroit, et des membres éparpillés dans plusieurs pays n'y trouveraient personne. Ouvrir une autre région se décide une par une, avec au moins 10 personnes sur place.
- **Connexion plus simple** : plus de case avant « Continuer avec Google » ; « 18 ans ou plus » est demandé une seule fois, juste avant de créer le profil.
- **Créer une sortie en 5 champs** : jour, heure, lieu de départ, niveau, nombre de places. Le reste est sous « Plus d'options ».

## Périmètre du test

Un test de 3 semaines autour de Tournai et Taintignies, dans deux cercles séparés : le vélo (avec si possible un club) et le padel. Le site garde tout son code. Un réglage masque le reste pendant le test, et on le rallume fonction par fonction.

| Garder (le cœur) | Simplifier | Masquer pendant le test | Geler |
| --- | --- | --- | --- |
| Accueil avec une seule question « Quand veux-tu rouler ? » | Confiance : ponctualité automatique + « rien à signaler / signaler un problème », sans niveau affiché | Plus, maillot, carnet, bonus chef de file, stories, défi photo | Course, rando, natation, muscu ; réservation padel |
| Regroupement automatique + liste unique de propositions | Profil : prénom + initiale, allure, chiffres sûrs, fiche ouverte aux membres (08/12), photo visible dans le groupe de la sortie | Compétition et classements | Grand Départ |
| Ma semaine | Publier : 4 champs (déjà fait) + « Refaire ma dernière sortie » | Sorties sur invitation, virtuelles | Strava |
| RDV habituels + jauge, participation à 3 choix | | Courbe des allures, FTP, W/kg | |
| Favoris et évités, Lancer mon groupe, ambiance (jusqu'à « Nerveux »), météo | | Parrainage récompensé (garder le lien d'invitation) | |

## Avant de lancer le test

Le test démarre quand tout est coché.

**Dans le site**

- [x] Accueil : une seule question « Quand veux-tu rouler / jouer ? », puis une liste unique (groupes en formation, RDV habituels, sorties de club), « Lancer mon groupe » en dernier recours
- [x] Réglage qui masque : confiance détaillée, compétition, Plus et ses attraits, invitations, virtuel, courbe des allures, FTP et W/kg, parrainage récompensé, sports autres que vélo et padel
- [x] Section « Bientôt sur SportsGroup » : une phrase par fonction masquée, sans bouton actif
- [x] Photo visible seulement dans le groupe d'une sortie + champ « Comment me reconnaître »
- [x] Échelle d'ambiance arrêtée à « Nerveux »
- [x] Padel : regroupement par 4, niveau proche, sans réservation
- [x] Espace admin : les cinq indicateurs ci-dessous lisibles par cercle
- [x] Parcours complet vérifié sur téléphone, en français

**Préparation des cercles**

- [ ] Au moins 10 testeurs confirmés en vélo, au moins 10 en padel
- [ ] Un club vélo contacté (1 ou 2 sorties saisies à la main)
- [ ] 2 ou 3 RDV habituels réels créés par cercle avant l'ouverture
- [ ] Message d'invitation court : le but du test, la durée, ce qu'on attend des testeurs
- [ ] Dates de début et de fin fixées, un point chaque semaine
- [ ] 5 testeurs repérés pour la séance d'observation chronométrée

## Ce que le test doit mesurer

Une question : est-ce qu'on part plus souvent en groupe grâce au site ?

| Indicateur | Cible proposée | Comment le mesurer |
| --- | --- | --- |
| Part des sorties voulues qui trouvent un groupe en moins de 48 h | plus de 50 % | espace admin |
| Groupes réellement partis par semaine | 3 ou plus | présence confirmée |
| Présence au départ des inscrits | plus de 80 % | ponctualité automatique |
| Testeurs qui republient la semaine suivante | plus de 60 % | espace admin |
| Temps pour publier une sortie | moins de 60 secondes | chronométré avec 5 testeurs |

En plus des chiffres : regarder 5 testeurs utiliser le site sans les aider, et leur demander ce qui les a perdus et ce qu'ils n'ont jamais touché.
