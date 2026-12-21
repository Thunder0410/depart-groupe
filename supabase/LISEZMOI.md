# Mode « premier test » : vrais comptes et vraies données

Le site garde le même code. Tant que la constante `LIVE` de `sports/build.py` est vide, c'est la démo avec données fictives. Dès qu'elle contient l'adresse et la clé publique du projet Supabase, le site passe en mode test : inscriptions réelles, sorties, messages, listes, dispos et avis enregistrés dans la base, et plus aucune personne fictive.

## Ce qui est réel en mode test

- Inscription (e-mail + mot de passe, confirmation par e-mail), connexion, mot de passe oublié, changement d'e-mail et de mot de passe, déconnexion.
- Profil : prénom, nom (seule l'initiale est visible), sports, niveaux, région, langue, références de niveau (privées), photo de profil (stockage privé, visibilité choisie).
- Sorties : publier (avec point de rendez-vous précis), trouver (algorithme de regroupement de la démo sur les vraies sorties), rejoindre, quitter, annuler (chef de file), messages du groupe (rafraîchis toutes les 30 s).
- Réponses « je participe / peut-être / je ne viens plus » : le « peut-être » ne prend pas de place et le chef de file voit le compte. Sorties « Tout public » ou « Sur invitation » : une sortie sur invitation n'est visible que du chef de file, des invités et des inscrits (la base refuse les autres), et le chef de file voit la réponse de chaque invité. Lieu de départ choisi dans les suggestions, enregistré avec ses coordonnées.
- RDV habituels : réponses pour la prochaine date (participe, peut-être, ne vient pas), vraie jauge et vrais groupes A/B.
- Ma semaine : dispos enregistrées, nombre réel de membres dispos à moins de 30 km par créneau, groupe formé dès 3.
- Favoris et évités (privés). Une sortie où quelqu'un t'évite ne t'est plus proposée, sans dire qui.
- Avis anonymes après une sortie terminée (14 jours max, seulement entre membres de la sortie) et note de confiance calculée par la base (règles de la fiche, version de test).
- Défis (rassembleurs du mois, coupe des communes), parrainage (lien personnel `?ref=`), RDV habituels proposés puis validés par l'admin, signalement de profil.
- Espace admin : vrais chiffres, file « À modérer » (signalements regroupés par membre, contestations), fiche de modération (effacer un contenu, avertir, bloquer un champ, suspendre, lever), mots interdits (liste appliquée par la base : la liste de départ est un fichier privé de l'exploitant, à coller dans « Importer une liste » ; elle n'est pas dans ce dépôt public), RDV et clubs à valider. La projection financière reste.
- Plus : offert à tous pendant la phase de test (GitHub Pages n'autorise pas la vente).
- Téléchargement de ses données et suppression du compte (tout est effacé).
- Notifications sur le téléphone et l'ordinateur, une fois la mise en route ci-dessous faite (section « Notifications sur le téléphone »).

Pas encore réel : connexion Strava (boutons masqués), alertes par e-mail, alerte « préviens-moi quand un groupe se forme », défis privés.

## Mise en route (une fois)

1. Créer un compte gratuit sur supabase.com, puis un projet : nom `sportsgroup`, une région de l'Union européenne (par exemple **West EU (Ireland)**, celle choisie, ou **Central EU (Frankfurt)**), plan **Free**. Garder le mot de passe de la base dans un gestionnaire de mots de passe.
2. Dans le projet, d'abord **Database → Extensions** : activer **pg_cron** (effacement automatique, chaque nuit, des données selon les durées annoncées dans la politique de confidentialité). Puis **SQL Editor → New query**, coller tout le contenu de `supabase/schema.sql`, puis **Run**. Le script peut être relancé sans perte. Ensuite, chaque mise à jour de `schema.sql` est appliquée automatiquement à la fusion (section « Mise à jour automatique » en bas de cette page).
3. **Authentication → URL Configuration** : Site URL `https://sportsgroup.be` ; dans Redirect URLs, ajouter `https://sportsgroup.be/**` et `https://www.sportsgroup.be/**`.
4. E-mails : le service d'e-mail intégré de Supabase n'envoie qu'aux membres de l'équipe du projet. Pour de vrais testeurs, brancher un SMTP dans **Authentication → Emails → SMTP Settings**. Choix retenu : la boîte OVH `admin@sportsgroup.be` (hôte `ssl0.ovh.net`, port `465`, identifiant = l'adresse complète, mot de passe de la boîte, expéditeur `admin@sportsgroup.be`, nom « SportsGroup »). Ce mot de passe reste dans Supabase, jamais dans le code. Les boîtes OVH limitent le nombre d'envois par heure : suffisant pour la phase de test ; au-delà, un service d'envoi (Brevo, gratuit jusqu'à 300 e-mails par jour) prend le relais avec les mêmes réglages. Dans OVH (zone DNS du domaine), vérifier que l'enregistrement SPF contient `include:mx.ovh.com` pour que les e-mails n'arrivent pas en spam. Sans SMTP, on peut désactiver « Confirm email » (Authentication → Sign In / Providers → Email), mais « mot de passe oublié » ne marchera pas.
5. Copier dans `LIVE` de `sports/build.py` l'adresse du projet (**Project Settings → Data API**, `https://xxxx.supabase.co`) et la clé **publishable** (ou « anon ») de **Project Settings → API Keys**. **Jamais** la clé secret / service_role. Relancer `python3 sports/build.py` et publier.
6. S'inscrire sur le site, puis relancer dans le SQL Editor la dernière ligne de `schema.sql` (avec son adresse) pour devenir admin.
   **Double authentification obligatoire pour l'équipe (depuis le 09/12/2026)** : les droits d'admin ne s'ouvrent que dans une session ouverte avec le code à 6 chiffres. Sans 2FA, l'Espace admin affiche « Active la double authentification » avec un bouton (ou : Mon profil → Sécurité). Téléphone perdu : dans Supabase, **Authentication → Users →** ton compte **→ MFA factors**, supprimer le facteur, puis en ajouter un nouveau depuis le site.
7. Une fois par mois, dans le SQL Editor (connecté en admin depuis le site, ou en tant que propriétaire) : `select * from sg_orphan_files();` liste les photos restées dans le stockage alors que le compte ou la photo du défi a été effacé. Les supprimer dans **Storage** (cases à cocher puis Delete) : le stockage ne s'efface pas en SQL.

Si l'envoi des e-mails passe un jour par Brevo ou un autre service, mettre à jour `SG_ORG.EMAIL_PRESTATAIRE` dans `sports/legal.js` et `docs/conformite/registre-des-traitements.md` (c'est un nouveau sous-traitant).

## E-mails de sécurité en français, néerlandais, anglais et allemand

Par défaut, Supabase envoie les e-mails de confirmation, de mot de passe oublié et de changement d'adresse en anglais.
Les modèles de `supabase/emails/` n'affichent que la langue du membre : celle qu'il a choisie sur le site
(le site l'enregistre dans son compte à l'inscription, à chaque connexion et quand il change de langue).
Si la langue est inconnue (compte créé par invitation), l'e-mail montre les quatre langues l'une sous l'autre.

À faire une fois (5 minutes), dans **Authentication → Emails → Templates** :

1. Ouvrir l'onglet **Confirm signup**.
2. Dans **Subject**, tout effacer et coller la ligne qui suit « Confirm signup » dans `supabase/emails/sujets.txt`.
3. Dans **Message body** (vue « Source »), tout effacer et coller tout le contenu de `supabase/emails/1-confirmer-inscription.html`. Cliquer **Save changes**.
4. Recommencer pour les autres onglets :

| Onglet Supabase | Fichier à coller |
|---|---|
| Confirm signup | `1-confirmer-inscription.html` |
| Invite user | `2-inviter.html` |
| Magic Link | `3-lien-de-connexion.html` |
| Change Email Address | `4-changer-adresse.html` |
| Reset Password | `5-mot-de-passe-oublie.html` |
| Reauthentication | `6-code-de-confirmation.html` |

5. Vérifier : site en néerlandais, « Mot de passe oublié » avec ton adresse ; l'e-mail arrive en néerlandais seulement.
   Ton compte prend la langue du site à la connexion : si tu n'étais pas connecté depuis, connecte-toi une fois en néerlandais avant.

**Liens sur sportsgroup.be (21/12/2026).** Le bouton des e-mails mène à `https://sportsgroup.be/…#sg_th=…&sg_tt=…`
et non plus à `https://pakolkhmykjyonmcgweg.supabase.co/auth/v1/verify…` : Hotmail/Outlook classait en indésirables
(ou ne livrait pas) des e-mails dont les liens partent vers un autre domaine que l'expéditeur, et ses robots qui ouvrent
les liens à l'avance consommaient le lien à usage unique. C'est le site (`sports/live.js`) qui vérifie le jeton en
JavaScript ; le lien marche donc aussi sur un autre appareil que celui de l'inscription. Le jeton est placé après « # » :
il n'est jamais envoyé à GitHub Pages et quitte la barre d'adresse dès l'ouverture. **Ordre** : publier d'abord le site
(fusion), puis recoller les 5 modèles à lien (le 6e, le code, ne change pas). Test : `outils/test-mode-test/e2e-lien-email.js`.

**Délivrabilité (à faire une fois chez OVH)** : SPF `v=spf1 include:mx.ovh.com -all` et DKIM (sélecteurs `ovhmo-selector-1/2`)
sont en place (vérifié le 21/12/2026). Ajouter un enregistrement DMARC dans la zone DNS : sous-domaine `_dmarc`, type TXT,
valeur `v=DMARC1; p=none; adkim=r; aspf=r`. Dans l'espace client OVH, page MX Plan → Vue d'ensemble : la pastille DKIM doit être verte.

Limite : « mot de passe oublié » se fait sans être connecté ; l'e-mail part dans la dernière langue utilisée par le membre
une fois connecté (pas forcément celle de la page à ce moment-là). Pour modifier un texte, changer `supabase/emails/fabriquer.py`,
lancer `python3 supabase/emails/fabriquer.py`, puis recoller le fichier. Les modèles n'insèrent jamais le prénom
(quelqu'un pourrait s'inscrire avec l'adresse d'une autre personne et un « prénom » piégé) et ne chargent aucune image.

## Connexion avec Google (facultatif)

Le bouton « Continuer avec Google » apparaît sur l'inscription et la connexion. Il ne marche qu'une fois ces réglages faits :

1. Sur console.cloud.google.com, créer un projet `SportsGroup`.
2. **Google Auth Platform → Branding** (écran de consentement) : nom de l'application `SportsGroup`, e-mail d'assistance, domaines autorisés `sportsgroup.be` et `pakolkhmykjyonmcgweg.supabase.co`. Liens à donner sur cet écran : règles de confidentialité `https://sportsgroup.be/#legal-privacy`, conditions d'utilisation `https://sportsgroup.be/#legal-terms`. **Audience** : Externe, puis **Publier l'application** (sinon seuls les testeurs ajoutés à la main peuvent se connecter). Les autorisations de base (e-mail, profil) ne demandent pas de validation par Google.
3. **Clients → Créer un client** : type « Application Web ». Origines JavaScript autorisées : `https://sportsgroup.be`. URI de redirection autorisés : `https://pakolkhmykjyonmcgweg.supabase.co/auth/v1/callback`. Copier l'ID client et le code secret.
4. Dans Supabase : **Authentication → Sign In / Providers → Google**, activer, coller l'ID client et le code secret, enregistrer. Ce code secret reste dans Supabase : ne l'envoie à personne, ne le mets pas dans le code.

À l'inscription par Google, les cases « 18 ans et plus » et « conditions » restent obligatoires (avant de partir chez Google, ou sur l'écran « Dernière étape » au retour). Le site ne garde de Google que l'adresse e-mail, le prénom et le nom (la photo Google n'est pas utilisée). Un parrainage (`?ref=`) est aussi relié pour une inscription par Google.

## Coûts

Plan Free : 0 €. Limites utiles : 500 Mo de base, 1 Go de photos, 50 000 utilisateurs actifs par mois. Un projet Free sans aucune visite pendant 7 jours est mis en pause (un clic pour le relancer). Plan Pro à 25 $ par mois quand le site sera lancé publiquement.

## Tester en local

`outils/test-mode-test/` contient un faux serveur Supabase (sur un Postgres local, avec les vraies règles de sécurité de `schema.sql`) et un scénario de bout en bout (Playwright ; socle Postgres local : `bootstrap.sql`, puis `e2e.js`, `e2e-v23.js` et `e2e-legal-securite.js` pour les pages légales, l'inscription et l'injection de code) : visiteur, deux inscriptions, publier, rejoindre, messages, favori, dispo, avis, admin, photo, suppression de compte.

## Bonus chef de file, maillot, stories et défi photo (décembre 2026)

Après la mise à jour du site, recolle **tout** `schema.sql` dans le SQL Editor (il peut être relancé sans risque). Il ajoute :

- `app_settings` : les seuils du bonus chef de file, réglables dans l'espace Admin (rapport mini 8, « rejoindre » sous 4, 3 participants dont 1 hors favoris, 1 par semaine, 12 par an, 30 km, ±3 d'allure).
- `rides.supply_ratio` : le rapport personnes dispo sans groupe ÷ groupes ouverts, figé à la publication.
- `plus_credits` : les semaines de Plus gagnées (chef de file, défi photo). Elles s'accumulent pendant la phase de test, où Plus est offert à tous.
- Une tâche de nuit `sg-award-leaders` (pg_cron, 4 h 41) qui accorde les semaines pour les sorties terminées depuis 2 à 10 jours.
- `profiles.jersey` (maillot) et `profiles.story_ok` (apparaître sur les stories des autres, non par défaut).
- `photo_contest`, `photo_votes` et le stockage privé `contest` : le défi photo du mois. Chaque photo est vérifiée dans l'espace Admin avant d'être visible.

Quand Plus deviendra payant, il faudra passer `PLUS_FOR_ALL` à `false` dans `sports/live.js`. Les maillots repasseront alors en gris et le carnet sera flouté pour les non-abonnés.

## Parcours, accompagnement et Grand Départ (décembre 2026)

Recolle encore tout `schema.sql` après la fusion. Il ajoute :

- `rides.route` : le parcours facultatif. Il contient un lien Strava, Komoot ou RideWithGPS (aucun autre site n'est accepté), et/ou un tracé simplifié tiré du .gpx (300 points au plus), avec la distance, le dénivelé, la difficulté et le raccourci. Le fichier .gpx lui-même n'est jamais envoyé : le site en garde seulement le tracé simplifié.
- `rides.support` : « Accompagné de » (voiture balai, ravitaillement, mécano).
- `events` et `rides.event_id` : le Grand Départ mensuel. Tu le crées dans Admin, avec une sortie par vague (49 places au plus, art. 43 bis du code de la route). Tu es chef de file de chaque vague au départ, puis tu nommes un membre inscrit pour chaque vague (`sg_wave_leader`).

Rappel juridique : pour le Grand Départ, SportsGroup est l'organisateur. Avant le premier, vérifie l'assurance responsabilité civile d'organisateur et demande à la commune s'il faut la prévenir.

## Padel : classement officiel (décembre 2026, revu le 08/12)

`profiles.padel` contient la série (MD, WD ou MX, facultative), les points officiels (Elo), le niveau officiel (100, 150, 200, 300, 400, 500 ou 700, ou « pas encore classé »), le lien **facultatif** vers la fiche officielle (AFPadel, Padel Wallonie-Bruxelles, Tennis en Padel Vlaanderen : la base refuse tout autre site) et le niveau réellement joué, qui sert à la recherche. Le site ne lit rien sur ces sites. En recollant `schema.sql`, les anciennes valeurs P50 à P1000 sont converties toutes seules (P50 et P100 → 100, P1000 → 700).

## Padel : créneaux, clubs et amis déjà partants (08/12/2026)

**Recolle tout `schema.sql` AVANT de fusionner la PR** (sinon la création d'une partie avec plusieurs créneaux ou des amis échoue ; le reste du site fonctionne). Il ajoute :

- `rides.creneaux` : les autres créneaux encore possibles d'une partie (seulement au padel, seulement 08:30, 10:30, 12:00, 13:30, 15:00, 16:30, 18:00, 19:30, 21:00).
- `ride_members.added_by` : l'ami qui t'a inscrit à sa partie. Posé seulement par la base ; effacé 30 jours après la partie.
- `sg_padel_add_friends` : le chef de file ajoute jusqu'à 2 amis (favoris réciproques), jamais une personne qui l'évite ou un compte en pause, et laisse toujours au moins une place à trouver.
- `sg_padel_fix_slot` : le chef de file fixe l'heure parmi les créneaux annoncés ; les joueurs voient « modifié : heure ».

La liste des clubs est dans `sports/padel-clubs.js` (Hainaut et Bruxelles pour l'instant). Pour ajouter un club, son adresse ou son site de réservation : une ligne dans ce fichier.

## Double authentification facultative (décembre 2026)

- Rien à payer : la 2FA par application (TOTP) est gratuite et activée par défaut dans Supabase. Vérifier dans
  **Authentication → Multi-Factor** (le nom exact du menu peut varier) que « TOTP (App Authenticator) » est activé.
- Après avoir recollé `schema.sql` : une règle « sg 2fa » s'ajoute à chaque table. Un membre qui a activé la 2FA et ne s'est
  connecté qu'avec son mot de passe ne voit ni ne modifie rien tant qu'il n'a pas tapé son code (droits d'admin compris).
- Membre qui a perdu son téléphone : après avoir vérifié que c'est bien lui (réponse depuis l'adresse e-mail du compte),
  **Authentication → Users → le membre → Multi-Factor Authentication → supprimer le facteur**. Il pourra la réactiver ensuite.
- Conseil : active-la sur ton propre compte administrateur.
- « Mot de passe oublié » avec la 2FA active : Supabase refuse de changer le mot de passe tant que le code à 6 chiffres
  n'est pas donné. Le panneau « Choisis un nouveau mot de passe » demande donc aussi le code (correctif du 02/12/2026 ;
  avant, il affichait seulement « Une erreur est survenue »). Rien à régler dans Supabase pour cela.
- Le lien « mot de passe oublié » revient sur `…?reset=1` : il reste couvert par l'URL de redirection `https://sportsgroup.be/**`
  (rien à changer). Il ne marche que dans le navigateur où il a été demandé (sécurité PKCE) ; sinon le site le dit et propose d'en redemander un.
- Toute erreur de connexion que le site ne reconnaît pas affiche maintenant le message exact de Supabase entre parenthèses,
  pour comprendre tout de suite ce qui bloque.

## Agenda des disponibilités et amis (décembre 2026)

- Pas d'agenda public. « Mon agenda est visible par » : « Mes amis » (favoris réciproques) ou « Personne », **« Personne » par défaut**.
- Les disponibilités sont comptées sans nom par créneau ; un membre ne voit un nombre qu'à partir de 3 personnes.
- Admin → « Disponibilités des 7 prochains jours » : par jour, créneau, sport et commune, le nombre de dispos, combien n'ont pas
  encore de groupe et combien de groupes on pourrait créer (sans groupe ÷ « participants minimum » du bonus chef de file).
- Correction : enregistrer son profil n'efface plus la preuve d'acceptation des conditions (la base la protège désormais).


## Compte admin et membres fictifs de démonstration (décembre 2026)

- **Devenir admin** (ton propre compte, aucun mot de passe à partager) : Supabase > SQL Editor, puis
  `update public.profiles set is_admin = true where id = (select id from auth.users where email = 'TON-ADRESSE');`
  Recharge le site : le menu « Admin » apparaît. Si la double authentification est active, le code est demandé avant les droits d'admin.
- **Membres fictifs** : coller `demo-fictifs.sql` (après `schema.sql` et après être devenu admin). 20 comptes inventés
  (amis, favoris, évité, signalé, nouveau…), des groupes dans toutes les situations (retard, chef de file parti, groupe modifié,
  invitation, complet, autres sports), des avis, un signalement, des RDV habituels et des disponibilités.
  Ils ne sont **visibles que des admins** (table `demo_users`, règles « sg démo ») : un vrai membre ne les voit nulle part et ils ne
  comptent dans aucun chiffre public. Ils ne peuvent pas se connecter. Le script peut être relancé (il repart de zéro).
- **Tout retirer** : coller `demo-fictifs-supprimer.sql`.

## Protection contre les faux profils et les robots (décembre 2026)

Recolle `schema.sql` (relançable, rien n'est effacé). Puis, dans Supabase :

1. **Authentication → Sign In / Providers → Email : « Confirm email » doit rester activé.** C'est la première barrière :
   sans confirmation, Supabase marque toute adresse comme confirmée et un robot peut créer des comptes avec de fausses adresses.
   La base refuse en plus toute publication, inscription à un groupe, message ou dispo d'un compte non confirmé.
2. **Authentication → Rate Limits** : garder les limites par adresse IP (inscriptions et connexions) ; 30 par 5 minutes suffit
   largement pour des humains. Les baisser si une vague arrive.
3. Rien d'autre à régler : les réglages sont dans **Admin → Membres inscrits** (ouvrir le volet).

Ce que fait la base (`sg_guard`, table `account_holds`, réglages `app_settings.anti_bot`) :

- **Compte neuf** (aucune sortie faite avec d'autres) : 2 groupes publiés à venir et 4 groupes rejoints à venir au plus.
  Ensuite : 8 et 12, et 4 publications par 24 h. Les nombres se changent dans `app_settings` (clé `anti_bot`).
- **Pause** : le compte consulte le site mais ne publie, ne rejoint, n'écrit rien ; il voit la raison sur son accueil avec l'adresse
  `contact@` pour contester (obligation DSA). Raisons : plus de 20 inscriptions en une heure (vague), « valider moi-même chaque
  nouveau compte » coché (pratique pendant le test entre amis), noté absent par les autres participants sur 2 sorties en 90 jours,
  ou ta décision (« Suspendre… », avec un message et, au choix, ses groupes à venir retirés).
- **Toi** : la colonne « Compte » de la liste des membres montre l'e-mail confirmé ou non et la pause ; « Valider le compte » ou
  « Lever la pause » en un clic. Une pause automatique doit toujours être revue par toi : c'est ce qui la rend conforme (une
  personne décide, pas la machine seule). Sans décision, elle s'efface d'elle-même après 12 mois.
- **Inscription** : un champ piège invisible ; un robot qui le remplit voit l'écran « vérifie ta boîte » mais aucun compte n'est créé.
- **Pas de captcha** : Cloudflare Turnstile ou hCaptcha chargent un script d'un autre site (transfert d'adresse IP, règle 3 du
  projet). À garder en réserve si une vraie vague passe malgré tout ; il faudrait alors mettre à jour la politique de confidentialité,
  `tiers-autorises.json` et activer « CAPTCHA protection » dans Authentication → Attack Protection.

## Notifications sur le téléphone et l'ordinateur (09/12/2026)

Ce que reçoit un membre qui les active (« Mon profil » ou la carte de l'accueil) : un rappel de ses sorties la veille vers 19 h
(ou 2 h avant s'il s'inscrit le jour même), les messages de ses groupes (au plus un toutes les 20 minutes par groupe), les invitations,
les sorties lancées par ses favoris, et une relance amicale le jeudi entre 18 h et 20 h s'il n'a aucun rendez-vous de la semaine
(chaque semaine par défaut, toutes les deux semaines ou jamais, au choix ; bouton « Plus de relances » sur la notification).
Rien n'est envoyé entre 22 h et 7 h 30. Tout est dans la langue du membre.

Où ça marche : Android (Chrome, Edge, Firefox, Samsung Internet), ordinateur (Chrome, Edge, Firefox, Safari sur Mac) même sans
installer l'appli, tant que le navigateur tourne. **iPhone et iPad** : seulement si SportsGroup est installé sur l'écran d'accueil
(Partager, puis « Sur l'écran d'accueil ») et ouvert depuis son icône, iOS 16.4 ou plus récent. Le site l'explique au membre.

Mise en route (une fois, environ 15 minutes) :

1. **Clés d'envoi** : sur le site, Espace admin → section « Notifications sur téléphone » → **Créer les clés d'envoi**.
   La clé publique est enregistrée pour le site. La clé privée s'affiche une seule fois : la copier tout de suite (étape 3).
2. **Mot de passe partagé** : inventer une longue chaîne aléatoire (au moins 32 caractères, par exemple depuis un gestionnaire
   de mots de passe). Elle sert seulement entre la base et la fonction d'envoi.
3. **Fonction d'envoi** : dans Supabase, **Edge Functions → Deploy a new function → Via Editor**, nom `push-send`.
   Créer deux fichiers avec le contenu de `supabase/functions/push-send/index.ts` et `supabase/functions/push-send/webpush.js`,
   puis **Deploy**. Dans les réglages de la fonction, **désactiver « Verify JWT »** (la fonction vérifie elle-même le mot de passe
   partagé). Avec l'outil en ligne de commande, c'est `supabase functions deploy push-send --no-verify-jwt`.
   Puis **Edge Functions → Secrets** : ajouter
   - `VAPID_PUBLIC` = la clé publique de l'étape 1,
   - `VAPID_PRIVATE` = la clé privée de l'étape 1,
   - `VAPID_SUBJECT` = `mailto:admin@sportsgroup.be`,
   - `PUSH_CRON_SECRET` = le mot de passe partagé de l'étape 2.
4. **Envoi toutes les 5 minutes** : **Database → Extensions**, activer **pg_net** (pg_cron l'est déjà). Puis dans le **SQL Editor**,
   lancer une seule fois (en remplaçant le mot de passe) :
   ```sql
   select vault.create_secret('https://pakolkhmykjyonmcgweg.supabase.co/functions/v1/push-send', 'sg_push_url');
   select vault.create_secret('LE-MOT-DE-PASSE-DE-L-ETAPE-2', 'sg_push_cron');
   ```
   puis **recoller tout `schema.sql`** : il crée la tâche « sg-push » seulement quand ces deux secrets existent.
   Vérifier : `select jobname, schedule from cron.job;` doit montrer `sg-push` (`*/5 * * * *`).
5. **Essai** : sur ton téléphone, Mon profil → « Activer sur cet appareil », puis « M'envoyer un essai ». La notification
   « ✅ Notifications activées » arrive dans les 5 minutes. Sinon : **Edge Functions → push-send → Logs** (un 403 = mot de passe
   partagé différent entre le Vault et le secret `PUSH_CRON_SECRET` ; « secrets manquants » = une clé VAPID absente).

Changer les clés plus tard (Espace admin → « Recréer les clés ») : remplacer aussi `VAPID_PUBLIC` et `VAPID_PRIVATE` dans les
secrets ; les appareils déjà activés se réabonnent seuls à la prochaine visite du membre.

Coût : gratuit dans les limites du plan Free (500 000 appels de fonction par mois ; l'envoi toutes les 5 minutes en utilise environ 9 000).
Vie privée : le contenu est chiffré pour l'appareil (le service d'envoi de Google, Apple, Mozilla ou Microsoft ne peut pas le lire) ;
un appareil est oublié dès que le membre coupe, se déconnecte ou supprime son compte, et au plus tard 6 mois après sa dernière visite.


## Inviter des amis et relance par e-mail des comptes endormis (16/12/2026)

**Inviter des amis** : rien à régler. Sur l'accueil et dans « Mes amis », le bouton « Inviter des amis » ouvre le menu de partage
du téléphone (WhatsApp, SMS, e-mail…) avec un message et le lien personnel `?ref=` du membre ; sur ordinateur, le lien est copié.
Le site ne lit jamais les contacts. L'ami qui s'inscrit par ce lien est noté comme filleul (sans récompense pendant le test).

**Inviter quelqu'un dans un groupe précis** : rien à régler (recoller `schema.sql` suffit). Dans la page d'un groupe, le bouton
« Invite quelqu'un dans ce groupe » partage un lien `?groupe=…`. La personne qui l'ouvre voit qui l'invite, la sortie (sport, jour, heure,
commune, places) et ce qu'est SportsGroup, sans les prénoms des participants ni le lieu exact. Après connexion ou inscription, elle est
ajoutée au groupe et voit un récapitulatif (type, groupe, heure, rendez-vous, participants) avec « Sortez-moi du groupe ».
Refusé sans dire pourquoi si quelqu'un du groupe l'évite (ou l'inverse). Liens effacés 30 jours après la sortie.

**Relance par e-mail** : un membre qui ne passe plus reçoit au plus deux e-mails, dans sa langue : après 3 semaines sans visite,
puis après 2 mois (si le premier est parti), entre 9 h et 19 h, jamais le dimanche. Ensuite plus rien tant qu'il ne revient pas.
Seulement s'il a laissé cochée la case « M'écrire si je ne passe plus » (cochée par défaut à l'inscription, décochable dans
Mon profil), s'il n'a pas choisi « Jamais » pour les relances du jeudi, si son e-mail est confirmé, si son compte n'est pas en
pause et s'il n'a aucune sortie prévue. Les membres inscrits avant cette case n'en reçoivent pas tant qu'ils ne l'ont pas cochée.
Chaque e-mail a un lien « Ne plus recevoir ces e-mails » qui marche sans se connecter, et le bouton « Se désabonner » de Gmail.

Mise en route (une fois, environ 10 minutes) :

1. **Mot de passe partagé** : inventer une autre longue chaîne aléatoire (au moins 32 caractères), différente de celle des notifications.
2. **Fonction d'envoi** : **Edge Functions → Deploy a new function → Via Editor**, nom `mail-nudge`, deux fichiers avec le contenu
   de `supabase/functions/mail-nudge/index.ts` et `supabase/functions/mail-nudge/textes.js`, puis **Deploy** et **désactiver
   « Verify JWT »** (en ligne de commande : `supabase functions deploy mail-nudge --no-verify-jwt`). **Edge Functions → Secrets** :
   - `MAIL_CRON_SECRET` = le mot de passe partagé de l'étape 1,
   - `SMTP_HOST` = `ssl0.ovh.net`, `SMTP_PORT` = `465`,
   - `SMTP_USER` = `admin@sportsgroup.be`, `SMTP_PASS` = le mot de passe de cette boîte (le même que dans Authentication → SMTP),
   - `SMTP_FROM` = `SportsGroup <admin@sportsgroup.be>`, `SITE_URL` = `https://sportsgroup.be`.
   (Supabase bloque les ports 25 et 587 depuis les fonctions : garder 465.)
3. **Envoi toutes les heures** : dans le **SQL Editor**, une seule fois (pg_net est déjà activé pour les notifications) :
   ```sql
   select vault.create_secret('https://pakolkhmykjyonmcgweg.supabase.co/functions/v1/mail-nudge', 'sg_mail_url');
   select vault.create_secret('LE-MOT-DE-PASSE-DE-L-ETAPE-1', 'sg_mail_cron');
   ```
   puis **recoller tout `schema.sql`** (il crée aussi la table des visites). Vérifier : `select jobname, schedule from cron.job;`
   doit montrer `sg-mail-nudge` (`7 * * * *`).
4. **Contrôle** : **Edge Functions → mail-nudge → Logs** montre `{"envoyes":…, "echecs":…}` chaque heure (403 = mot de passe
   partagé différent ; « secrets SMTP manquants » = un secret oublié). Aucune adresse n'apparaît dans les journaux.
   Les premières relances partiront au plus tôt 3 semaines après la mise en ligne (il faut d'abord des visites notées).

## Mise à jour automatique de la base et des fonctions (17/12/2026)

Plus besoin de recoller `schema.sql` ni de redéployer les fonctions à la main. À chaque fusion sur `main` qui touche
`supabase/schema.sql` ou `supabase/functions/`, l'action GitHub **« Supabase (base et fonctions) »**
(`.github/workflows/supabase.yml`) :

1. rejoue tout `schema.sql` sur la base, en une seule transaction : s'il y a la moindre erreur, rien n'est changé et l'action
   passe au rouge (tu reçois un e-mail de GitHub) ;
2. déploie `push-send` et `mail-nudge` avec « Verify JWT » désactivé.

En plus, l'action **« Tests »** (`.github/workflows/tests.yml`) vérifie chaque PR : construction, garde de conformité, fichiers
générés à jour, `schema.sql` chargé deux fois (il doit rester relançable) et les attaques rejouées de `test-securite-rls.sql`.

### À faire une seule fois (environ 10 minutes)

**Étape 1 : le jeton d'accès Supabase** (pour déployer les fonctions)
1. Ouvre https://supabase.com/dashboard/account/tokens (connecté à ton compte Supabase).
2. **Generate new token**, nom `GitHub SportsGroup`, puis **Generate token**.
3. Copie le jeton (il commence par `sbp_`) : il ne s'affiche qu'une fois. Garde l'onglet ouvert pour l'étape 4.

**Étape 2 : le mot de passe de la base**
- Si tu l'as dans ton gestionnaire de mots de passe (étape 1 de la mise en route), garde-le.
- Sinon : dans le projet, **Project Settings → Database → Reset database password**, clique **Generate a password**,
  copie-le, puis **Reset password**. Sans risque pour le site : le site n'utilise pas ce mot de passe.

**Étape 3 : l'adresse de connexion à la base**
1. Dans le projet Supabase, bouton **Connect** en haut de la page.
2. Onglet **Connection String**, type **URI**, méthode **Session pooler** (pas « Direct connection » : GitHub ne peut pas
   la joindre).
3. Copie l'adresse telle quelle. Elle ressemble à
   `postgresql://postgres.pakolkhmykjyonmcgweg:[YOUR-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:5432/postgres`.
   Laisse `[YOUR-PASSWORD]` dedans : l'action le remplace elle-même par le mot de passe de l'étape 2.
   Si l'action échoue sur « password authentication failed », ouvre son journal : la ligne « Connexion : utilisateur=… hôte=… port=… »
   (sans aucun secret) dit ce qui ne va pas. Attendu : `utilisateur=postgres.pakolkhmykjyonmcgweg`, `port=5432`,
   « mot de passe dans l'adresse : non ». Depuis le 20/12/2026, l'action passe au rouge si un secret manque.

**Étape 4 : les trois secrets dans GitHub**
1. Ouvre https://github.com/thunder0410/depart-groupe/settings/secrets/actions
   (dépôt → **Settings → Secrets and variables → Actions**).
2. **New repository secret**, trois fois :

| Name | Secret |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | le jeton `sbp_…` de l'étape 1 |
| `SUPABASE_DB_PASSWORD` | le mot de passe de l'étape 2 |
| `SUPABASE_DB_URL` | l'adresse de l'étape 3 |

GitHub chiffre ces secrets : personne ne peut les relire, pas même toi (on peut seulement les remplacer).

**Étape 5 : premier lancement**
1. Ouvre https://github.com/thunder0410/depart-groupe/actions/workflows/supabase.yml
2. **Run workflow** (à droite), branche `main`, puis **Run workflow**.
3. Après une ou deux minutes, la ligne passe au vert ✓. Ce premier lancement remplace le collage de `schema.sql` et le
   déploiement de `mail-nudge` encore en attente.
   Rouge ✗ : clique dessus pour lire l'erreur (« password authentication failed » = mot de passe de l'étape 2 ;
   « Unauthorized » = jeton de l'étape 1).

### Ce qui reste à la main

- Les **secrets des fonctions** (`VAPID_*`, `PUSH_CRON_SECRET`, `MAIL_CRON_SECRET`, `SMTP_*`, `SITE_URL`) et les deux
  **secrets Vault** (`sg_push_url`/`sg_push_cron`, `sg_mail_url`/`sg_mail_cron`) : une fois, comme décrit plus haut.
  L'action ne les touche pas et n'en a pas besoin.
- Les **modèles d'e-mails** de Supabase (`supabase/emails/`) et les réglages de l'onglet Authentication.
- `demo-fictifs.sql` et `demo-fictifs-supprimer.sql` ne sont jamais lancés automatiquement.

Si le jeton ou le mot de passe change, remplace seulement le secret correspondant dans GitHub (**Update**).
