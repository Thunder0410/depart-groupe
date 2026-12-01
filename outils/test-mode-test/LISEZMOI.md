# Test local du mode « premier test »

Faux Supabase (auth, API REST, stockage des photos) branché sur un vrai Postgres local où `supabase/schema.sql` est chargé avec ses règles de sécurité (RLS), puis scénario Playwright.

1. Postgres 16 local sur le socket `/tmp/pgsg`, port 5499, avec les rôles `anon` et `authenticated`, un schéma `auth` (table `users`, fonction `auth.uid()` lisant `request.jwt.claim.sub`) et un schéma `storage` minimal ; puis `psql -f supabase/schema.sql` (le socle minimal est dans `bootstrap.sql`, à charger avant).
2. Copie du site générée avec `SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py`.
3. `npm i pg` puis `node server.js <dossier du site> 8787` et `node e2e.js` (base de données vide), puis, base remise à zéro, `node e2e-v23.js` (peut-être, invitations, lieu précis, réponses aux RDV habituels), `node e2e-google.js` (inscription avec Google, simulée par le faux serveur) , `node e2e-parrainage.js` (lien de parrainage), `node e2e-chef-de-file.js` (bonus chef de file et robinet offre/demande) , `node e2e-plus.js` (maillot, carnet « Mon peloton », story, défi photo) , `node e2e-padel.js` (classement padel), `node e2e-mobile.js` (menu, photo dans le bandeau, bouton Installer), `node e2e-options.js` (options du formulaire par sport, covoiturage), `node e2e-vitrine.js` (« Mon profil » ouvre d'abord la vitrine publique), `node e2e-amis.js` (agenda partagé avec les amis, comptage anonyme, tableau des dispos de l'équipe), `node e2e-2fa.js` (double authentification : le faux serveur calcule de vrais codes TOTP, donnés au test par `/__totp`) et `node e2e-grand-depart.js` (parcours GPX, accompagnement, formulaire simplifié, « Refaire ma dernière sortie », Grand Départ). `test-bonus-chef-de-file.sql` vérifie la remise des semaines de Plus (psql -f, tout est annulé à la fin). Remettre la base à zéro entre deux scénarios.

## Sécurité et conformité

- `psql -v ON_ERROR_STOP=1 -f test-securite-rls.sql` rejoue les attaques de l'audit (invitation détournée, `sg_met` anonyme, signalements, RLS, purge, fichiers orphelins). Chaque contrôle affiche « OK … » ; une attaque qui réussit arrête le script sur « FAILLE … ». Tout est annulé à la fin.
- `node e2e-legal-securite.js` : pages juridiques dans les 4 langues, aucune requête vers Google, cases 18 ans et conditions, preuve d'acceptation, textes piégés affichés comme du texte.
- Hors base de données : `python3 outils/test-conformite.py` (depuis la racine du dépôt). Détails et résultats : `docs/conformite/tests.md`.
