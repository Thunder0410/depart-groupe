# Check-list de conformité pour toute nouvelle fonction

À parcourir avant d'ouvrir une PR. Chaque « oui » demande l'action indiquée **dans la même PR**.

## 1. Données personnelles

- [ ] La fonction enregistre-t-elle une **nouvelle donnée** sur un membre (colonne, table, fichier) ?
  → ligne dans le tableau de `sports/legal/confidentialite.html` (donnée, finalité, base légale, durée),
  ligne dans `docs/conformite/registre-des-traitements.md` et dans le dossier Claude.
- [ ] Est-elle **visible par d'autres** (membres, visiteurs sans compte) ? → le dire dans la section « Qui voit quoi » de la politique.
- [ ] A-t-elle une **durée de conservation** ? → l'écrire dans la politique **et** l'appliquer dans `sg_purge()`.
- [ ] Est-elle **sensible** (santé, poids, localisation précise, photo d'une personne, mineur) ? → consentement explicite, désactivé par défaut, retirable en un clic ; sinon ne pas la collecter.
- [ ] L'**export** (« Télécharger mes données », `exportData` dans `sports/live.js`) la contient-il ? La suppression du compte l'efface-t-elle (cascade) ?
- [ ] Ne collecter que le nécessaire ; jamais d'adresse de domicile ; lieux de rendez-vous publics seulement.

## 2. Sécurité de la base (Supabase)

- [ ] Nouvelle table → `alter table … enable row level security` + politiques minimales (lecture, ajout, modification, suppression).
- [ ] Une colonne que le membre ne doit pas changer (statut, ratio, admin, compteur) → droits par colonne ou déclencheur.
- [ ] Nouvelle fonction `security definer` → `set search_path`, vérification de `auth.uid()` ou `is_admin()`, `revoke … from anon` si elle n'est pas publique.
- [ ] Nouveau bucket de stockage → privé, taille et type limités, dossier = id du membre, fichiers orphelins couverts par `sg_orphan_files()`.
- [ ] Rejouer l'attaque évidente (un autre membre, un visiteur anonyme) dans `outils/test-mode-test/test-securite-rls.sql`.

## 3. Navigateur

- [ ] Nouvelle clé `localStorage` / `sessionStorage` / cache → ligne dans `sports/legal/cookies.html`. Elle doit être **strictement nécessaire** ; sinon il faut un bandeau de consentement (à éviter).
- [ ] Aucun cookie, aucun outil de mesure d'audience, aucun pixel publicitaire, aucune police ou script chargé depuis un autre site.
- [ ] Nouveau domaine externe → `docs/conformite/tiers-autorises.json` ; s'il est contacté automatiquement, le nommer dans la politique de confidentialité et le registre.
- [ ] Tout texte saisi par un membre est affiché comme du texte (échappement), jamais injecté en HTML.

## 4. Textes et mots

- [ ] Pas de promesse de sécurité ou de vérification (« vérifié », « sécurisé », « encadré », « assuré ») : voir `audit-juridique.md`, « Mots à éviter ».
- [ ] Rien qui fasse de SportsGroup l'organisateur d'une sortie entre membres (il l'est seulement pour le Grand Départ).
- [ ] Pas de classement, de chrono ni de « course » pour une sortie sur la voie publique.
- [ ] Les quatre langues (FR, NL, EN, DE) sont mises à jour ensemble.
- [ ] Contenu publié par des membres (photo, texte) → bouton « Signaler », modération possible (DSA).
- [ ] Une photo de personnes → accord des personnes reconnaissables.

## 5. Contrats

- [ ] La fonction change-t-elle ce que le membre peut faire ou ce qu'il reçoit (avantage, prix, règle) ? → CGU ou CGV.
- [ ] Un changement important des CGU, CGV ou de la politique → nouvelle date `SG_TERMS_VERSION` et `SG_ORG.DATE`, information des membres.
- [ ] Un nouvel avantage gratuit (semaines de Plus, cadeau) → règles et plafond dans les CGV.
- [ ] Un événement organisé par SportsGroup → CGU art. 5 bis, assurance, autorités locales.

## 6. Tests à passer

- [ ] `python3 sports/build.py` puis `python3 outils/test-conformite.py` → aucun écart.
- [ ] `psql -f outils/test-mode-test/test-securite-rls.sql` → que des « OK ».
- [ ] Les scénarios Playwright concernés (`outils/test-mode-test/LISEZMOI.md`), dont `e2e-legal-securite.js`.
- [ ] Mettre à jour `docs/conformite/` (historique du README, audit, tests) avec les résultats.
