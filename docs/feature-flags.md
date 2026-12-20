# Réglage des fonctions (drapeaux)

Un seul mécanisme pour tout le site : [`sports/flags.js`](../sports/flags.js). Il sert au test entre amis
(voir [`strategie-test.md`](strategie-test.md)) : on garde tout le code, on éteint ce qui ne sert pas le cœur,
puis on rallume fonction par fonction en regardant la réaction des testeurs.

## Comment ça marche

1. **Mode du site** : `MODE` dans `sports/build.py` (variable `SG_MODE`, `test` par défaut).
   - `test` : chaque drapeau prend sa valeur « test » (tableau ci-dessous).
   - `complet` : tout est allumé (`SG_MODE=complet python3 sports/build.py`).
2. **Réglage de l'admin** : dans l'espace Admin, section « Fonctions du test », une case par fonction.
   Le choix est enregistré pour tous les membres dans la table `app_settings` (clé `features`) avec la date
   d'allumage, sans remettre le site en ligne. Une clé absente reprend la valeur du mode.
   Format : `{"plus": {"on": true, "since": "2026-12-15"}}`.
3. **Dans le code** : `SG_ON("plus")` est la seule question à poser. `SG_FLAG_SINCE("plus")` donne la date d'allumage
   (utile pour l'avis des testeurs une semaine après).

## Ce que fait une fonction éteinte

- Sa page (route) renvoie à l'accueil.
- Ses liens, boutons, cartes et entrées de menu sont retirés de la page, même quand une autre couche les ajoute
  plus tard (le menu, une fenêtre) : `sel` dans `SG_FLAG_DEFS`.
- Les champs de formulaire que le code relit sont seulement cachés (`css`), pour ne pas casser l'enregistrement.
- Les appels à la base qui ne servent qu'à elle sont sautés (`sports/live.js` : défis, courbe des allures,
  parrainage, crédits Plus, invitations).
- Une phrase peut l'annoncer dans la section « Bientôt sur SportsGroup » de l'accueil (`soon`), sans bouton.

Le serveur ne bloque pas une fonction éteinte : c'est un réglage d'affichage, pas une règle de sécurité.
Les règles de sécurité restent dans `supabase/schema.sql`.

## Les drapeaux

| Clé | Fonction | Mode test | Annoncée dans « Bientôt » |
|---|---|---|---|
| `confiance` | Confiance détaillée : page Confiance, niveau à côté des prénoms, score à l'inscription à une sortie, tri par sensibilités et profil de roulage. Restent : avis « Rien à signaler / Signaler » après la sortie et retards annoncés | éteinte | oui |
| `competition` | Défis, classements, Maillot de la commune (éteinte : sa place dans la barre du bas devient « Amis ») | éteinte | oui |
| `plus` | Page Plus, maillot, carnet « Mon peloton », bonus chef de file (et son réglage admin) | éteinte | oui |
| `stories` | Stories de sortie et choix « apparaître sur les stories » | éteinte | oui |
| `defiphoto` | Défi photo du mois | éteinte | oui |
| `invitations` | Sorties sur invitation (« Qui peut rejoindre ? », volet « Inviter des amis ») | éteinte | oui |
| `virtuel` | Sorties virtuelles (choix « En virtuel », section de l'accueil, résultats de recherche) | éteinte | non |
| `allures` | Courbe des allures (la vitesse cible reste réglable) | éteinte | non |
| `refs` | FTP, W/kg et autres références de niveau (champs et repères dans les groupes) | éteinte | non |
| `parrainage` | Parrainage récompensé (page et carte) | éteinte | oui |
| `granddepart` | Grand Départ mensuel | éteinte | non |
| `strava` | Bouton Strava (déjà inactif en mode réel) | éteinte | non |
| `profil` | Fiche des membres (page `#membre-…`, prénoms cliquables partout, recherche d'amis dans « Mes amis »). Allumée en mode test depuis le 8 décembre 2026 (décision de Martin) : chaque membre connecté peut ouvrir la fiche des autres. Éteinte : « Mon profil » ouvre directement les réglages, « Signaler » est sur chaque membre du groupe, et seul l'admin garde l'accès (modération) | **allumée** | non |
| `avis` | Fenêtre « Qu'en penses-tu ? » de l'avis des testeurs (voir plus bas). Mise en pause le 20 décembre 2026 (décision de Martin) : plus aucune fenêtre ; les avis déjà donnés restent lisibles dans l'espace Admin. Se rallume depuis l'admin | éteinte | non |
| `sports` | Course à pied, randonnée, natation, muscu : absents des menus et de l'inscription, leur page montre « bientôt » (non indexée, retirée du sitemap) | éteinte | oui |

La réservation de terrain de padel n'existe pas dans le code : aucun drapeau n'est nécessaire.

## Avis des testeurs

**En pause depuis le 20 décembre 2026** (drapeau `avis` éteint) : la carte n'apparaît plus tant que l'admin ne rallume pas « Demande d'avis des testeurs ».
Une fois rallumée, en mode `test`, une carte discrète (jamais bloquante, une seule par visite) demande une note de 1 à 5 et un mot facultatif :

- **à la découverte** : la première fois qu'un testeur rencontre un concept du cœur (accueil « Quand veux-tu rouler ? » après sa
  première demande, Ma semaine, RDV habituels, son groupe) ou une fonction rallumée par l'admin (sa page ou ses éléments visibles) ;
- **7 jours après** : pour une fonction rallumée, 7 jours après sa date d'allumage (`SG_FLAG_SINCE`) ; pour un concept du cœur,
  7 jours après la première réponse. Question : « … qu'en penses-tu après utilisation ? ».

« Plus tard » redemande à la prochaine visite, « Non merci » ne redemande plus (réponse sans note). Rien sur la page Admin.
Les réponses vont dans `feature_ratings` (6 mois) ; l'espace Admin montre, par cercle, la moyenne à la découverte et après 7 jours,
le nombre de réponses et les mots, sans nom (`sg_admin_ratings`).

## Ajouter un drapeau

1. Une ligne dans `SG_FLAG_DEFS` (`sports/flags.js`) : clé, valeur en mode test, routes, sélecteurs, nom et phrase dans les 4 langues.
2. Dans le code de la fonction, `if (!SG_ON("cle")) …` seulement là où un sélecteur ne suffit pas.
3. Une ligne dans ce tableau, et un contrôle dans `outils/test-mode-test/e2e-mode-test.js`.

## Tests

- `outils/test-mode-test/e2e-mode-test.js` : site construit en mode `test` ; aucune trace des fonctions éteintes,
  routes renvoyées vers l'accueil, menu vélo + padel, section « Bientôt », page d'un sport gelé, l'admin rallume Plus pour tous.
- Les autres scénarios Playwright testent les fonctions elles-mêmes : construire le site avec `SG_MODE=complet`.
- `test-securite-rls.sql`, contrôle 10 : un membre ne peut pas changer le réglage, tout le monde peut le lire.

## Leviers d'équilibre groupes / cyclos dispos (02/12/2026)

Ce ne sont pas des drapeaux d'affichage mais deux réglages de la base (`app_settings`, clé `matching`), **éteints par défaut**,
que l'équipe allume dans l'espace Admin (section « Équilibre groupes / cyclos dispos ») quand le tableau des dispos montre
beaucoup de cyclos sans groupe (colonne « Sans groupe ÷ groupes »). L'accueil et la mise en page ne changent pas pendant le test.

| Clé | Effet | Seuils |
|---|---|---|
| `auto_groups` | Vélo, Ma semaine : « Je roule avec eux » forme un groupe sans chef de file (`sg_form_open`) avec les cyclos dispos compatibles ; ils sont prévenus par une notification ; « Je veux être chef de file et proposer le parcours » sur la fiche et l'étiquette « chef de file recherché » tant que personne n'a pris le rôle | `min_riders` (≥ 3), `radius_km`, `pace_tol` |
| `leader_calls` | Les membres qui ont déjà mené un groupe voient « N cyclos dispos sans groupe près de chez toi » (`sg_lead_calls`) dans Ma semaine et les notifications, avec « Lancer le groupe » et « Ne plus me proposer » (réglage `leadCall`, remettable dans Mon profil) | `ratio_call` (aucun groupe, ou sans groupe ÷ groupes ≥ seuil), `min_led` |
