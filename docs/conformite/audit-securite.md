# Audit de sécurité

Premier audit : 30/11/2026. Mise à jour : 01/12/2026 (relecture des PR 21 et 22).

## Méthode

1. **Lecture des règles d'accès** de `supabase/schema.sql` : pour chaque table, qui peut lire, ajouter,
   modifier, supprimer (politiques RLS, droits par colonne), et pour chaque fonction `security definer`,
   qui peut l'appeler et ce qu'elle révèle.
2. **Rejeu des attaques** sur une copie locale : un vrai Postgres 16 avec le schéma et ses règles,
   derrière un faux Supabase (`outils/test-mode-test/server.js`). Chaque faille supposée est
   rejouée en se faisant passer pour un visiteur anonyme, un membre ou un invité.
3. **Lecture du code du navigateur** (`sports/*.js`, `src/demo.html`) : affichage de textes saisis par
   les membres (injection de code), données envoyées à des tiers, stockage local.
4. **Correction, puis rejeu** : chaque attaque est gardée dans `outils/test-mode-test/test-securite-rls.sql`
   ou `e2e-legal-securite.js`, qui doivent échouer sur l'ancien schéma et réussir sur le nouveau.

## Failles prouvées et corrigées

### 1. Détournement d'une invitation vers une sortie privée (gravité : élevée)

- **Avant** : un invité pouvait modifier toute sa ligne d'invitation, y compris la sortie concernée.
  En remplaçant `ride_id` par celui d'une autre sortie « sur invitation », il devenait invité à une
  sortie qu'on ne lui avait jamais proposée, et en voyait le lieu précis et les participants.
- **Preuve avant** (schéma du 29/11, commit `53ae787`) :
  `update ride_invites set ride_id = '<autre sortie privée>'` en tant qu'invité → accepté.
  Le script de test s'arrête sur `FAILLE 1 : un invité a déplacé son invitation vers une autre sortie privée`.
- **Correction** : l'invité ne peut modifier que la colonne `declined` (droit par colonne) ; un
  déclencheur `sg_check_invite` refuse aussi d'inviter quelqu'un qui a bloqué le chef de file, et plus
  de 50 invitations par sortie.
- **Preuve après** : `OK 1 : seule la réponse (declined) est modifiable`, `OK 1c : l'invité peut toujours décliner`.

### 2. Graphe social révélé par `sg_met` (gravité : moyenne, donnée personnelle)

- **Avant** : la fonction `sg_met(a, b)` (« ces deux personnes ont-elles déjà roulé ensemble ? ») était
  appelable par n'importe qui, même sans compte, pour n'importe quelle paire. En l'appelant en boucle,
  on reconstituait qui sort avec qui.
- **Preuve avant** : `set role anon; select sg_met('<A>','<B>')` → réponse obtenue.
- **Correction** : réponse seulement si la personne connectée est A ou B (ou l'équipe) ; droit retiré aux visiteurs anonymes.
- **Preuve après** : `OK 2 : sg_met refusé aux visiteurs anonymes`, `OK 2b : un membre ne peut interroger que ses propres rencontres`.

## Durcissements (pas de faille prouvée, risque réduit)

| Sujet | Avant | Après |
|---|---|---|
| Signalements | statut choisi par l'auteur, nombre illimité, auto-signalement possible | statut `open` imposé, 10 par jour au plus, pas de signalement de soi-même (`OK 3`) |
| Compteurs de sorties | `sg_ride_counts` comptait aussi les sorties privées | seulement les sorties visibles par la personne |
| Dates des sorties | une sortie passée pouvait être déplacée | fenêtre de dates contrôlée à la modification |
| Conservation | aucune suppression automatique | `sg_purge()` chaque nuit à 3 h 17 (voir tableau ci-dessous) (`OK 5`) |
| Fichiers orphelins | photos restant dans le stockage après suppression | `sg_orphan_files()` (équipe seulement) liste les fichiers à effacer par l'API Storage (`OK 5c`, `OK 5d`) |
| Transfert d'adresse IP à Google | polices chargées depuis Google Fonts | polices hébergées sur le site (`sports/fonts.py`) ; vérifié par `e2e-legal-securite.js` et le test de garde |
| Injection de code | — | textes piégés (`<img onerror>`, `<script>`) affichés comme du texte, aucun code exécuté (`e2e-legal-securite.js`) |

Toutes les tables publiques ont la RLS active (`OK 4`, et vérifié statiquement par `outils/test-conformite.py`).

## Durées de conservation appliquées par `sg_purge()`

| Donnée | Effacée | Politique de confidentialité |
|---|---|---|
| Messages de groupe | 30 jours après la fin de la sortie | § 3 |
| Lieu précis, adresse, coordonnées, tracé GPX | 30 jours après la sortie (la commune reste) | § 3 |
| Invitations, « peut-être » | 30 jours après la sortie | § 3 |
| Disponibilités, réponses aux RDV habituels | dès le lendemain / après 7 jours | § 3 |
| Avis | 90 jours | § 3 |
| Signalements traités | 12 mois | § 3 |
| Photos du défi | 3 mois après la fin du mois ; gagnante 12 mois | § 3 |
| Comptes sans connexion | 3 ans (sauf équipe) | § 3 |
| Pauses anti-robots non levées | 12 mois | § 3 |
| Décisions de modération, contestations, journal, copies des textes retirés | 12 mois | § 3 |
| Champs bloqués, suspensions datées | à l'échéance | § 3 |

## Relecture des PR 21 et 22 (01/12/2026)

- **Défi photo** : bucket `contest` privé, photo visible seulement après validation par l'équipe,
  votes revérifiés par déclencheur (pas pour sa propre photo, une voix par mois), droits par colonne
  sur `photo_contest`. Ajouté : purge et liste des fichiers orphelins.
- **Bonus chef de file** (`plus_credits`, `rides.supply_ratio`) : remis par une tâche programmée côté
  serveur ; un membre ne peut pas modifier son ratio ni s'attribuer des semaines.
- **Parcours** (`rides.route`) : liens limités à Strava, Komoot et RideWithGPS ; fichier .gpx lu sur
  l'appareil, simplifié, 500 m retirés au début et à la fin, jamais envoyé tel quel.
- **Stories** : image créée sur l'appareil ; photo jamais envoyée ; membres sans accord en silhouette sans nom.
- **Parrainage** : `sg_ref_name` montre prénom et initiale du parrain aux visiteurs anonymes (documenté dans la politique).

Aucune nouvelle faille trouvée.

## Faux profils et robots (02/12/2026)

Menace : une vague de faux comptes publie des sorties fictives ou remplit des groupes sans venir, ce qui ruine la confiance
dans le service. Mesures, toutes côté base (un robot qui appelle l'API directement les subit aussi) :

| Mesure | Où | Preuve |
|---|---|---|
| E-mail confirmé exigé pour publier, rejoindre, écrire, donner ses dispos, proposer un RDV | `sg_guard()` appelée par les déclencheurs | `OK 18` à `18c` |
| Compte neuf : 2 groupes publiés et 4 rejoints à venir au plus ; ensuite 8 et 12, 4 publications par 24 h | `sg_guard()`, `app_settings.anti_bot` | `OK 18e`, `18f` |
| Pause : vague d'inscriptions (plus de 20 en 1 h), validation de chaque compte par l'équipe, absences répétées (2 sorties en 90 j), décision de l'équipe | `account_holds` (écriture par la base seule, lecture soi + équipe) | `OK 18d`, `18g` à `18j`, `18m` |
| Équipe : voir, lever, suspendre (message au membre, groupes à venir retirés) | `sg_admin_hold()`, `sg_admin_members()` | `OK 18k-l`, `e2e-anti-robots.js` |
| Champ piège à l'inscription (aucun compte créé, rien enregistré) | `sports/live.js` | `e2e-anti-robots.js` |

Limites connues : le champ piège n'arrête que les robots simples ; la vraie barrière reste « Confirm email » activé dans
Supabase et ses limites par adresse IP (voir `supabase/LISEZMOI.md`). Pas de captcha (script tiers, transfert d'IP) : en réserve.

## Modération depuis l'Espace admin (08/12/2026)

Demande de l'exploitant : traiter un signalement directement sur la fiche du membre (cas réel : un texte obscène dans
« Comment me reconnaître », signalé mais impossible à corriger depuis le site).

| Mesure | Où | Preuve |
|---|---|---|
| Signalement précis : élément visé et motif dans une liste ; statut, date de décision et accusé de lecture fixés par la base | `reports` (`item`, `motif`, `ref`), `sg_check_report()`, droits par colonne | `OK 21a` |
| Tables de modération sans aucun accès direct (ni lecture ni écriture) : tout passe par des fonctions | `moderation_decisions`, `moderation_log`, `field_locks` (RLS, `revoke all`) | `OK 21b` |
| **2FA obligatoire pour les admins** : `is_admin()` exige une session `aal2` ; un mot de passe volé ne donne aucun droit | `is_admin()` (réglage `sg.admin_2fa`, à `off` seulement dans la base de test locale ; aucune API ne peut le changer) | `OK 21c`, `e2e-moderation.js` (avec `SG_ADMIN_2FA=1`) |
| Fiche de modération : contenus publiés, signalements, historique ; messages des seuls groupes cités dans un signalement | `sg_mod_member()` | `OK 21d`, `e2e-moderation.js` |
| Une seule fonction pour décider, motif obligatoire, raison écrite pour avertir ou suspendre, jamais sur son propre compte | `sg_mod_act()` | `OK 21d` |
| Verrous appliqués par la base (« Comment me reconnaître », nom et prénom, photo, messages, publier) | `sg_lock_*()` déclencheurs | `OK 21f` |
| Décision montrée au membre sans la copie du texte retiré ni l'auteur du signalement ; une contestation par décision, 6 mois | `sg_mod_inbox()`, `sg_mod_contest()` | `OK 21f`, `21g` |
| Réponse motivée à la contestation ; annulation qui rétablit le texte quand c'est possible | `sg_mod_appeal()` | `OK 21h`, `21i` |
| Journal en ajout seul : ni modification ni effacement avant 12 mois, même depuis l'éditeur SQL ; un compte supprimé laisse la ligne sans lien | déclencheur `sg_log_frozen()` | `OK 21e`, `21k` |
| L'équipe voit et efface une photo de profil pour la modérer | politiques `sg avatars lire` / `supprimer` (`is_admin()`) | `e2e-moderation.js` |
| Textes des membres affichés comme du texte dans la fiche et les encarts | `esc()` partout | `e2e-moderation.js` (texte piégé `<img onerror>`) |

| Liste noire de mots appliquée par la base sur prénom, nom, « Comment me reconnaître », groupes, messages, RDV habituels, légendes ; mot jamais cité au membre ; inscription jamais bloquée (signalement automatique) | `banned_words`, `sg_words_guard()` (avant : bloquer ; après : surveiller), `sg_norm()` | `OK 23b` à `23d`, `e2e-mots-interdits.js` |
| Liste illisible et non modifiable par un membre, ni testable mot par mot ; signalement automatique invisible du membre visé | `sg_words*()` réservées à l'équipe, politique « signalements : équipe » (`reporter <> target`) | `OK 23a`, `23c` |
| Changements de la liste inscrits au journal | `moderation_log` (action `words`) | `OK 23f` |

Liste noire : elle n'arrête pas une personne décidée (périphrases, fautes volontaires, autre langue) ; elle réduit le gros du bruit, les signalements restent le vrai filet. Faux positifs limités par les mots entiers, le niveau « surveiller » pour les mots à double sens (bite, dick, kanker, bâtard…) et le bouton « Tester une phrase ». La liste de départ n'est pas dans le dépôt (public) : fichier privé de l'exploitant, importé dans l'Espace admin. La recherche dans l'existant ne lit pas les messages.

Limites connues : une seule personne modère pendant le test et répond aussi aux contestations de ses propres décisions
(admis pour une petite structure, DSA art. 19 ; un deuxième admin est recommandé avant le lancement public). La fiche
montre les messages signalés, pas la messagerie entière. Aucune image n'est analysée automatiquement (décision du 30/11).

## Risques restants et suivi

- Supabase gère l'authentification, les mots de passe et les sauvegardes : pas d'audit possible de leur côté, contrat (DPA) à accepter.
- La clé publique (`sb_publishable_…`) est visible dans le code : c'est normal, la sécurité repose sur la RLS.
- Pas d'en-têtes de sécurité HTTP personnalisés possibles sur GitHub Pages (CSP) : compensé par l'absence de scripts tiers et l'échappement systématique des textes.
- Refaire cet audit à chaque nouvelle table, fonction `security definer` ou bucket (voir `checklist.md`).
