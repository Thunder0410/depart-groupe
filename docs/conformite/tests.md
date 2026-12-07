# Tests de conformité et de sécurité

## 1. Test de garde (à chaque PR, quelques secondes)

```bash
python3 sports/build.py && python3 outils/test-conformite.py
```

| Contrôle | Pourquoi |
|---|---|
| Chaque clé `localStorage` / `sessionStorage` / cache du code est dans `sports/legal/cookies.html` | ePrivacy : tout stockage doit être déclaré (et strictement nécessaire) |
| Aucun `document.cookie` | Pas de cookie sans mise à jour de la politique |
| Chaque domaine externe du code est dans `tiers-autorises.json` ; ceux contactés automatiquement sont nommés dans la politique | RGPD art. 13 et 28 : destinataires et sous-traitants connus |
| Pages générées sans Google Fonts, Google Analytics, Tag Manager, pixel Facebook, Hotjar, Clarity… | Pas de transfert d'IP ni de traceur non déclaré |
| Pages générées contiennent les textes juridiques et ne sont pas une construction de test | Textes toujours accessibles |
| Chaque table `public.*` active la RLS ; chaque fonction `security definer` fixe `search_path` | Sécurité (RGPD art. 32) |
| `sg_purge()` existe, est programmée et purge messages, avis, signalements, photos du défi, comptes | Durées annoncées réellement appliquées |
| Mots interdits (« club vérifié », « 16 ans », « j'accepte la politique… », « encadré », « 100 % sécurisé », « assuré par SportsGroup ») | Pratiques commerciales trompeuses, âge minimum |
| Les 7 documents juridiques existent et sont reliés ; `SG_TERMS_VERSION` présent | Preuve de la version acceptée |

**Contre-épreuve** (01/12/2026) : en ajoutant au code `localStorage.setItem("sg-espion")` et
`fetch("https://tracker.example.com")`, le test échoue avec deux écarts précis, puis repasse au vert une fois l'ajout retiré.

## 2. Attaques rejouées sur la base (à chaque changement de `schema.sql`)

```bash
psql -h /tmp/pgsg -p 5499 -U postgres -v ON_ERROR_STOP=1 -f outils/test-mode-test/test-securite-rls.sql
```

Base de test : `bootstrap.sql` puis `supabase/schema.sql` (voir `outils/test-mode-test/LISEZMOI.md`).

| Contrôle | Schéma du 29/11 (avant) | Schéma actuel |
|---|---|---|
| 1. Invité qui déplace son invitation vers une autre sortie privée | **FAILLE** (accepté) | OK, refusé ; décliner reste possible |
| 2. `sg_met` appelé sans compte / pour deux autres membres | **FAILLE** (réponse donnée) | OK, refusé |
| 3. Auto-signalement, statut imposé par l'auteur | accepté | OK, refusé |
| 4. Toutes les tables publiques sous RLS | — | OK |
| 5. Purge : photo du défi de 5 mois effacée, photo du mois gardée, compte inactif 4 ans effacé | pas de purge | OK |
| 5c-5d. Fichiers orphelins listés pour l'équipe, refusés aux membres | — | OK |
| 6. Compte avec 2FA ouvert avec le seul mot de passe (aal1) : lecture, modification, droits d'équipe, suppression du compte, note de confiance ; avec le code (aal2) ; membre sans 2FA ; purge des 2FA non confirmées | — | OK (rien sans le code, tout avec ; sans 2FA inchangé ; essai de 2 jours effacé) |
| 7. Disponibilités : créneau à 2 personnes caché (comptage et chef de file), agenda refusé sans amitié réciproque, « Personne » coupe le partage, tableau de l'équipe réservé et juste, preuve d'acceptation non effaçable | — | OK |
| 10. Réglage des fonctions (`app_settings.features`) : un membre tente de rallumer une fonction pour tout le site ; lecture sans compte | — | OK (refusé ; lisible par tous) |
| 18. Faux profils (02/12/2026) : compte à l'e-mail non confirmé qui publie, rejoint, donne ses dispos ; membre qui écrit sa propre pause ou la lève ; compte neuf qui publie un 3e groupe ou rejoint un 5e ; membre qui lit la pause d'un autre | accepté | OK, refusé ; absent 2 fois → pause ; vague et « valider chaque compte » → en attente |

## 3. Scénarios dans un vrai navigateur (Playwright)

`outils/test-mode-test/` : faux Supabase (`server.js`) branché sur le Postgres de test, site construit
avec `SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py`. Base remise à zéro entre deux scénarios.

| Scénario | Ce qu'il couvre côté conformité |
|---|---|
| `e2e-legal-securite.js` | 7 pages × 4 langues complètes, liens internes, 8 liens de pied de page, « Club identifié », aucune requête vers Google, polices locales, cases 18 ans et conditions obligatoires (e-mail et Strava), preuve d'acceptation enregistrée, données piégées (`<img onerror>`) affichées comme du texte |
| `e2e-google.js` | Inscription Google : cases obligatoires, preuve `via: "google"`, photo Google jamais importée |
| `e2e.js`, `e2e-v23.js` | Parcours complet, sorties sur invitation, lieu précis réservé aux inscrits |
| `e2e-demo-invitations.js` | Volet « Inviter des amis » (amis réciproques, favoris, déjà croisés, jamais les évités) ; 20 membres fictifs (`supabase/demo-fictifs.sql`) visibles du seul admin, invisibles d'un vrai membre, puis supprimés |
| `e2e-groupe-modif.js` | Modifier un groupe (libre tant que personne n'a rejoint, puis jusqu'à 24 h avant, verrouillé ensuite), chef de file qui se retire (pas d'annulation d'un groupe rejoint), reprise en un clic, « je maintiens », groupe proche proposé, retard annoncé, malus de confiance (CGU 5.2 bis et 9.2) |
| `e2e-options.js` | « En virtuel » masqué hors vélo/course, options par sport, covoiturage au départ de la commune avec rappel « sans bénéfice, lieu public » (CGU 5.6 bis) |
| `e2e-vitrine.js` | « Mon profil » montre d'abord ce que voient les autres (prénom et initiale seulement, jamais nom complet ni e-mail) et les réglages de visibilité |
| `e2e-amis.js` | Agenda sur « Personne » par défaut, partage avec les seuls favoris réciproques, rien sous 3 personnes, tableau de l'équipe sans nom, preuve d'acceptation conservée à l'enregistrement du profil |
| `e2e-2fa.js` | Double authentification facultative : annoncée à l'inscription, proposée sans insister (« Plus tard » 30 jours), activation par QR code local, base muette sans le code, désactivation en un clic |
| `e2e-parrainage.js`, `e2e-chef-de-file.js`, `e2e-plus.js`, `e2e-grand-depart.js` | Parrainage, semaines de Plus, maillot, stories, défi photo, parcours GPX, Grand Départ |
| `e2e-parcours-mobile.js` | Parcours complet d'un nouveau venu sur téléphone (iPhone 13, français), vélo puis padel, en mode test : captures de chaque écran, pas de défilement horizontal, pas d'erreur JS, pas de mot anglais, boutons trop petits relevés |
| `e2e-padel-groupes.js` | Padel en mode test : « Ma semaine » explique la partie de 4 sans réservation, la base ouvre une partie quand 3 joueurs de niveau proche sont dispos, le demandeur seul y est inscrit, un niveau proche la rejoint, un niveau trop éloigné non |
| `e2e-revue.js` | Revue de stabilité en mode test : plusieurs membres en même temps (groupe lancé, rejoint, discussion, retrait, Ma semaine, favori, padel à 4), puis un robot appuie sur chaque bouton de chaque écran dans les 4 langues ; relève erreurs JavaScript, requêtes refusées par la base et textes non traduits |
| `e2e-mode-test.js` | Mode « test » (site construit avec `SG_MODE=test`) : aucune trace des fonctions éteintes (liens, menus, routes, sports gelés non indexés), section « Bientôt » sans bouton, l'admin seul rallume une fonction pour tous ; accueil à une seule question et « Lance ton groupe » en dernier recours ; « Comment me reconnaître » visible une fois inscrit au même groupe. Les autres scénarios se lancent sur une construction `SG_MODE=complet` |
| `e2e-propositions.js` | Propositions de l'accueil (démo autonome `dist/`, sans base) : toujours au moins une proposition, élargissement dit quand rien ne colle, chaque écart avec le filtre affiché, autre type de vélo en rouge avec « Ça te va ? » et « Non, merci », dix propositions au plus quand cinq ou plus collent (tolérance ±2 km/h), RDV habituel proche de l'heure toujours ajouté, textes en 4 langues |
| `e2e-rdv-filtre.js` | RDV habituels classés selon la recherche (démo autonome `dist/`, sans base), sur mobile et ordinateur : filtre prérempli avec la recherche de l'accueil, aucun RDV masqué, tri du plus adapté au moins adapté, écarts sur chaque carte (autre jour, heure, distance, allure, hors saison), « Tous les jours », boutons de réponse intacts, ordre de `RDVS` rendu, nom piégé affiché comme du texte, pas de défilement horizontal, textes en 4 langues |
| `e2e-choix.js` | Bouton « + » (démo autonome `dist/`, sans base), mobile et ordinateur : fenêtre à deux choix (rejoindre / créer ; « partie » au padel), Échap et × ferment ; RDV habituel à plus de 30 : « Je participe » reste possible derrière un grand avertissement (sécurité sur route ouverte, groupes séparés, Code de la route, SportsGroup n'organise pas le RDV), rien d'enregistré avant confirmation, textes en FR, NL, EN, DE |

## Derniers résultats

| Date | Test | Résultat |
|---|---|---|
| 07/12/2026 | Bouton « + » à deux choix et avertissement « Je participe » au-delà de 30 sur un RDV habituel : `test-conformite.py` ✓ (aucune nouvelle donnée, aucune clé de stockage, aucun tiers), `test-securite-rls.sql` 84 OK (inchangé, aucune table touchée), `e2e-choix` 36/36 (nouveau), `e2e-rdv-filtre` 33/33, `e2e-mode-test` 35/35 ; en mode test, réponse en base seulement après « Je participe quand même » (contrôle ponctuel) ; sur une construction `SG_MODE=complet` : `e2e-legal-securite` 24/24, `e2e-v23` 21/21 | ✓ |
| 02/12/2026 | Sorties prévues en tête de l'accueil, « 📌 Prévu » dans Ma semaine, réponse aux RDV habituels datée (« Tu participes dimanche 6 décembre à 08:30 ») : `test-conformite.py` ✓, `test-securite-rls.sql` 84 OK (aucune table touchée), `e2e-sorties-prevues` 12/12 (nouveau, démo autonome), `e2e-propositions` 9/9, `e2e-mode-test` 35/35, `e2e-regroupement` sans échec, `e2e-revue` sans erreur JS (même remarque padel que sur main) ; sur une construction `SG_MODE=complet` : `e2e-v23` 21/21 (réponse au RDV pour la date 2026-12-06) et `e2e-legal-securite` 24/24. Aucune nouvelle donnée (la réponse au RDV était déjà enregistrée par date), aucun stockage navigateur, aucun tiers | ✓ |
| 02/12/2026 | E-mails de sécurité en FR/NL/EN/DE (une seule langue, celle du membre) : `test-conformite.py` ✓ (aucune nouvelle donnée : la langue du compte était déjà enregistrée et listée ; aucun stockage navigateur, aucun tiers ; modèles sans image ni prénom), `test-securite-rls.sql` 84 OK (schéma inchangé), modèles rendus avec les moteurs Go `text/template` et `html/template` (4 langues, langue absente, métadonnées vides ou nulles : 0 erreur, une seule langue sinon les quatre), `e2e-langue-emails` 5/5 (nouveau), mode test : `e2e-mode-test` et `e2e-mdp-oublie` sans échec ; mode complet : `e2e` 40/40, `e2e-2fa` 15/15, `e2e-legal-securite` 24/24, aucune erreur JS | ✓ |
| 02/12/2026 | Regrouper sans chef de file et appel aux chefs de file (leviers éteints par défaut), après fusion de l'anti-robots (PR 33 ; comptes en pause exclus des comptages, groupe formé soumis à `sg_guard`) : `test-conformite.py` ✓, `test-securite-rls.sql` 84 OK (19 à 19l : leviers éteints et réservés à l'admin, créneau coché obligatoire, `open_start`/`orphan_since` tenus par le serveur, évités jamais regroupés, reprise du rôle une seule fois, appel réservé à qui a déjà mené une sortie, « Ne plus me proposer » respecté, rien sans compte), `e2e-regroupement` 16/16 (nouveau), `e2e-mode-test` 35/35, `e2e-amis` 14/14, `e2e-groupe-modif` 18/18 et `e2e-legal-securite` 24/24 (construction `SG_MODE=complet`), `e2e-anti-robots` sans échec, aucune erreur JS. Aucune nouvelle donnée hormis le réglage `leadCall` (confidentialité et registre mis à jour) ; CGU art. 5.2 ter | ✓ |
| 02/12/2026 | Favoris plus visibles, « Club, ville ou village », case « Proposer d'abord à mes favoris » masquée quand il y a peu de choix : `test-conformite.py` ✓, `test-securite-rls.sql` 60 OK (aucune table touchée), `e2e-legal-securite` 24/24 (construction `SG_MODE=complet`), `e2e-mode-test` 35/35, contrôle sur la démo autonome (étoile sur la page d'avis, légende dans le groupe, case absente sous 20 sorties ou sans favori, présente au-delà). Aucune nouvelle donnée, aucun stockage navigateur, aucun tiers | ✓ |
| 02/12/2026 | Propositions permissives (toujours au moins une, écarts avec le filtre, vélo différent en rouge, RDV habituels proches de l'heure) : `test-conformite.py` ✓, `test-securite-rls.sql` 60 OK (inchangé, aucune table touchée), `e2e-propositions` 9/9 (nouveau), `e2e-mode-test` 35/35 ; sur une construction `SG_MODE=complet` : `e2e-legal-securite` 24/24 | ✓ |
| 02/12/2026 | RDV habituels classés selon la recherche (filtre de l'accueil repris, écarts par RDV) : `test-conformite.py` ✓, `test-securite-rls.sql` 84 OK (inchangé, aucune table touchée), `e2e-rdv-filtre` 33/33 (nouveau), `e2e-propositions` 9/9 ; sur une construction `SG_MODE=complet` : `e2e-v23` 21/21 (réponses aux RDV en base), `e2e-legal-securite` 24/24 | ✓ |
| 02/12/2026 | CGU art. 3 et confidentialité : vérification des inscriptions pendant les phases de test : `test-conformite.py` ✓, `test-securite-rls.sql` 60 OK, `e2e-legal-securite` 24/24 | ✓ |
| 02/12/2026 | Revue de stabilité et mode d'emploi : `test-conformite.py` ✓ (aucune nouvelle donnée, aucune clé de stockage, aucun tiers), `test-securite-rls.sql` OK (schéma inchangé), en mode test `e2e-revue` 26/26 (nouveau : 3 cyclistes et 4 joueurs de padel en même temps, 127 boutons essayés, 0 erreur JS, 0 requête refusée ; initiale correcte, pas de météo inventée, mode d'emploi), `e2e-mode-test` 35/35, `e2e-padel-groupes` 6/6, `e2e-parcours-mobile` 14/14, puis en `SG_MODE=complet` : `e2e-legal-securite` 24/24, `e2e` 40/40, `e2e-v23` 21/21, `e2e-mobile` 10/10, `e2e-groupe-modif` 18/18, `e2e-2fa` 15/15, `e2e-amis` 14/14, `e2e-padel` 12/12, `e2e-plus` 27/27 | ✓ |
| 02/12/2026 | Protection contre les faux profils et les robots : `test-conformite.py` ✓ (purge des pauses vérifiée), `test-securite-rls.sql` 72 OK (nouveaux 18 à 18m : e-mail non confirmé refusé pour publier, rejoindre, dispos ; pauses non modifiables par un membre ; compte neuf limité à 2 groupes publiés et 4 rejoints ; absent 2 fois → pause, privée ; seule l'équipe lève ; suspension avec retrait des groupes à venir ; vague d'inscriptions et « valider chaque compte »), `e2e-anti-robots` 17/17 (nouveau, en mode test et complet), mode test : `e2e-mode-test` 35/35, `e2e-padel-groupes` 6/6, `e2e-mdp-oublie` 19/19, `e2e-amis` 14/14, `e2e-parcours-mobile` 14/14 ; mode complet : `e2e` 40/40, `e2e-v23` 21/21, `e2e-groupe-modif` 18/18, `e2e-legal-securite` 24/24, `e2e-2fa` 15/15, `e2e-chef-de-file` 10/10, `e2e-grand-depart` 26/26, `e2e-options` 11/11, `e2e-admin-membres` 11/11, `e2e-google` 16/16, `e2e-parrainage` 10/10, `e2e-vitrine` 6/6, `e2e-demo-invitations` 13/13. Sur une construction en mode test, `e2e-legal-securite` n° 20 et `e2e-2fa` n° 2 échouent déjà avant ce changement (accueil « Quand veux-tu rouler ? ») : ces deux scénarios se lancent en mode complet | ✓ |
| 02/12/2026 | Liste des membres pour l'équipe (nom, e-mail, historique) : `test-conformite.py` ✓, `test-securite-rls.sql` 60 OK (17 à 17d : refusée à un membre et sans compte, nom complet des autres toujours privé, l'équipe voit nom, e-mail et historique), `e2e-admin-membres` 11/11 (nouveau : volet fermé = rien chargé, nom piégé affiché comme du texte, historique, recherche, liste oubliée à la fermeture et jamais gardée dans le navigateur), `e2e-mode-test` 35/35 ; sur une construction `SG_MODE=complet` : `e2e-legal-securite` 24/24, `e2e-amis` 14/14 | ✓ |
| 02/12/2026 | Connexion, mot de passe oublié et 2FA de bout en bout (PR 27, 2e passage) : `test-conformite.py` ✓, `test-securite-rls.sql` OK, `e2e-mdp-oublie` 19/19 (ajouts : vrai lien de l'e-mail via le faux serveur, consignes après « Mot de passe oublié », « Mot de passe accepté ✓ » avant le code, panneau du mot de passe qui revient après le code, lien ouvert dans un autre navigateur) ; sur `SG_MODE=complet` : `e2e-2fa` 15/15, `e2e` 40/40, `e2e-legal-securite` 24/24 | ✓ |
| 02/12/2026 | Mot de passe oublié avec 2FA (incident du 02/12) : `test-conformite.py` ✓, `test-securite-rls.sql` OK (inchangé, aucune table touchée), `e2e-mdp-oublie` 12/12 (nouveau : le faux serveur refuse comme Supabase un changement de mot de passe sans code, le panneau demande le code, le message réel de Supabase s'affiche pour une erreur inconnue) ; sur une construction `SG_MODE=complet` : `e2e-2fa` 15/15, `e2e-legal-securite` 24/24, `e2e` 40/40 | ✓ |
| 02/12/2026 | Parcours mobile et non-régression (point 8) : `e2e-parcours-mobile` 14/14 (nouveau ; remarques : boutons « Retour », créneaux de Ma semaine et « Revoir l'intro » sous 40 px de haut, existants), `e2e-mode-test` 35/35, `e2e-padel-groupes` 6/6 ; sur une construction `SG_MODE=complet` : `e2e` 40/40, `e2e-v23` 21/21, `e2e-legal-securite` 24/24, `e2e-google` 16/16, `e2e-parrainage` 10/10, `e2e-chef-de-file` 10/10, `e2e-plus` 27/27, `e2e-padel` 12/12, `e2e-mobile` 10/10, `e2e-options` 11/11, `e2e-vitrine` 6/6, `e2e-amis` 14/14, `e2e-groupe-modif` 18/18, `e2e-2fa` 15/15, `e2e-grand-depart` 26/26 | ✓ |
| 01/12/2026 | Padel : parties de 4 (point 7) : `test-conformite.py` ✓, `test-securite-rls.sql` 56 OK (16 à 16g : attente sans révéler de nombre, partie ouverte à 3 joueurs compatibles avec le seul demandeur inscrit, niveau ± 1, évités jamais ensemble, disponibilité et compte exigés), `e2e-padel-groupes` 6/6 (nouveau) | ✓ |
| 01/12/2026 | Avis des testeurs (point 6) : `test-conformite.py` ✓ (25 tables), `test-securite-rls.sql` 48 OK (15 à 15d : avis au nom de qui l'écrit, invisible des autres membres, note de 1 à 5, moyennes réservées à l'équipe et justes), `e2e-mode-test` 35/35 (carte à la découverte de l'accueil, note et mot enregistrés, tableau de l'équipe sans nom) | ✓ |
| 01/12/2026 | Indicateurs du test par cercle (point 5) : `test-conformite.py` ✓ (24 tables), `test-securite-rls.sql` 45 OK (14 à 14e : sorties voulues et présences écrites par soi-même seulement, présence réservée aux membres d'une sortie terminée, indicateurs réservés à l'équipe et justes), `e2e-mode-test` 32/32 (demande enregistrée, « Était là » coché par défaut, tableau vélo / padel) | ✓ |
| 01/12/2026 | Test vélo + padel (points 1 à 4 de `docs/strategie-test.md`) : `test-conformite.py` ✓, `test-securite-rls.sql` 40 OK (10, 10b : réglage des fonctions ; 11 : ambiance limitée à « Nerveux » ; 12 à 12d : « Comment me reconnaître » limité à 80 caractères, visible des seuls membres de la sortie ; 13, 13b : photo invisible hors des sorties communes, même avec l'ancien réglage « tous »), `e2e-mode-test` 26/26 (nouveau : fonctions éteintes, accueil à une question, rappel photo, « Comment me reconnaître »), puis sur une construction `SG_MODE=complet` : `e2e` 40/40, `e2e-v23` 21/21, `e2e-legal-securite` 24/24, `e2e-google` 16/16, `e2e-parrainage` 10/10, `e2e-chef-de-file` 10/10, `e2e-plus` 27/27, `e2e-padel` 12/12, `e2e-mobile` 10/10, `e2e-options` 11/11, `e2e-vitrine` 6/6, `e2e-amis` 14/14, `e2e-demo-invitations` 13/13, `e2e-groupe-modif` 18/18, `e2e-2fa` 15/15, `e2e-grand-depart` 26/26 | ✓ |
| 01/12/2026 | Volet « Inviter des amis » et membres fictifs : `test-conformite.py` ✓, `test-securite-rls.sql` 31 OK (9 à 9e : fictifs invisibles pour un membre et sans compte, exclus des comptages, liste illisible, visibles de l'admin), `e2e-demo-invitations` 13/13 (nouveau), `e2e-groupe-modif` 18/18, `e2e` 40/40, `e2e-v23` 21/21, `e2e-legal-securite` 24/24, `e2e-amis` 14/14, `e2e-chef-de-file` 10/10, `e2e-grand-depart` 26/26, `e2e-plus` 27/27, `e2e-options` 11/11, `e2e-mobile` 10/10, `e2e-padel` 12/12, `e2e-2fa` 15/15, `e2e-vitrine` 6/6, `e2e-google` 16/16 | ✓ |
| 01/12/2026 | Modifier un groupe, retrait du chef de file, retards : `test-conformite.py` ✓ (21 tables), `test-securite-rls.sql` 28 OK (8 à 8l ajoutés : colonnes tenues par le serveur, pas de prise de rôle sans retrait, verrou des 24 h, pas d'annulation ni de suppression d'un groupe rejoint, retrait, reprise par un membre seulement, vote et retard réservés aux membres, retard ni effacé ni modifié, malus), `e2e-groupe-modif` 18/18 (nouveau), `e2e` 40/40, `e2e-v23` 21/21, `e2e-legal-securite` 24/24, `e2e-chef-de-file` 10/10, `e2e-grand-depart` 26/26, `e2e-plus` 27/27, `e2e-options` 11/11, `e2e-mobile` 10/10, `e2e-padel` 12/12, `e2e-amis` 14/14, `e2e-2fa` 15/15, `e2e-vitrine` 6/6, `e2e-google` 16/16 | ✓ |
| 01/12/2026 | Options par sport et covoiturage : `test-conformite.py` ✓, `test-securite-rls.sql` 19 OK, `e2e-options` 11/11, `e2e-grand-depart` 26/26, `e2e` 40/40, `e2e-v23` 21/21, `e2e-legal-securite` 24/24, `e2e-padel` 12/12, `e2e-chef-de-file` 10/10, `e2e-plus` 27/27 | ✓ |
| 01/12/2026 | Vitrine du profil : `e2e-vitrine` 6/6, `e2e-mobile` 10/10, `e2e-amis` 14/14, `e2e-legal-securite` 24/24, `e2e` 40/40, `e2e-v23` 21/21, `e2e-plus` 27/27, `e2e-padel` 12/12, `e2e-2fa` 15/15, `e2e-google` 16/16 | ✓ |
| 01/12/2026 | Agenda partagé : `test-securite-rls.sql` | ✓ 19 contrôles OK (7 à 7i ajoutés) |
| 01/12/2026 | Agenda partagé : `e2e-amis` 14/14, `e2e-2fa` 15/15, `e2e-legal-securite` 24/24, `e2e` 40/40, `e2e-v23` 21/21, `e2e-google` 16/16, `e2e-chef-de-file` 10/10, `e2e-mobile` 9/9, `e2e-plus` 27/27 | ✓ |
| 01/12/2026 | `test-conformite.py` (2FA) | ✓ aucun écart (16 clés de stockage dont `sg-2fa`, 18 tables, 6 pages) |
| 01/12/2026 | `test-securite-rls.sql` (2FA) | ✓ 13 contrôles OK (6 à 6h ajoutés) |
| 01/12/2026 | `e2e-2fa.js` | 15/15 |
| 01/12/2026 | `e2e-legal-securite.js`, `e2e.js`, `e2e-v23.js` (après 2FA : connexion modifiée) | 24/24, aucun échec, aucun échec |
| 01/12/2026 | `test-conformite.py` | ✓ aucun écart (15 clés de stockage, 18 tables, 6 pages) |
| 01/12/2026 | `test-securite-rls.sql` | ✓ 9 contrôles OK ; sur le schéma du 29/11, arrêt sur « FAILLE 1 » et `sg_met` répond à un anonyme |
| 01/12/2026 | `e2e.js` | 40/40 |
| 01/12/2026 | `e2e-v23.js` | 21/21 |
| 01/12/2026 | `e2e-legal-securite.js` | 24/24 |
| 01/12/2026 | `e2e-google.js` | 16/16 |
| 01/12/2026 | `e2e-parrainage.js` | 10/10 |
| 01/12/2026 | `e2e-chef-de-file.js` | 10/10 |
| 01/12/2026 | `e2e-grand-depart.js` | 21/21 |
| 01/12/2026 | `e2e-plus.js` | 4/7 au premier passage : vrai bug trouvé (une sortie terminée le jour même n'entrait dans l'historique que le lendemain, donc pas de story le jour même) ; corrigé sur la branche de la PR #22, puis 27/27 |
| 30/11/2026 | `e2e.js` / `e2e-v23.js` / `e2e-legal-securite.js` / `e2e-google.js` | 37/37, 21/21, 24/24, 14/14 |
