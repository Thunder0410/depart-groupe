# Règles du projet SportsGroup

SportsGroup (sportsgroup.be) : site statique sur GitHub Pages + Supabase (région Irlande, UE).
L'exploitant est une personne majeure résidant en Belgique. **Tout ce qui est produit doit respecter
le droit belge et européen qui s'applique à lui** (RGPD, ePrivacy, Code de droit économique, DSA,
droit de la consommation, accessibilité, Code de la route). Le détail et les preuves sont dans
[`docs/conformite/`](docs/conformite/README.md).

## Référence produit (test entre amis)

- Référence produit : [`docs/strategie-test.md`](docs/strategie-test.md). Toute modification doit respecter ses décisions.
- Le cœur : le site forme le groupe (pas un tableau d'annonces). Critère pour toute fonction : aide-t-elle quelqu'un à partir en groupe cette semaine ?

## Construire

- `python3 sports/build.py` génère `index.html`, `course/`, `rando/`, `natation/`, `muscu/`, `padel/`, `dist/`.
  **Ne jamais modifier ces fichiers générés à la main** : modifier `sports/*.js`, `sports/*.css`, `src/demo.html`, `sports/legal/*.html`.
- Ne jamais committer une construction de test (`SG_LIVE_URL=…`).
- `supabase/schema.sql` est rejoué automatiquement sur la base réelle à chaque fusion sur `main` (`.github/workflows/supabase.yml`,
  une seule transaction) : il doit rester relançable sans perte de données. Les fonctions de `supabase/functions/` sont déployées en même temps.
- Licence : « Tous droits réservés » (fichier `LICENSE`), jamais MIT pour le code du projet.

## Règles de conformité obligatoires

1. **Âge** : 18 ans et plus, partout (textes, cases, quatre langues). Jamais « 16 ans ».
2. **Données personnelles** : toute nouvelle donnée, tout nouveau prestataire ou tout nouveau tiers contacté
   s'ajoute dans la même PR à `sports/legal/confidentialite.html` (finalité, base légale, durée, qui la voit),
   à `docs/conformite/registre-des-traitements.md`, et sa durée de conservation est appliquée dans `sg_purge()`.
   Collecter le minimum. Jamais d'adresse de domicile. Données sensibles ou image d'une personne : consentement
   explicite, désactivé par défaut, retirable en un clic.
3. **Stockage du navigateur** : seulement ce qui est strictement nécessaire (pas de bandeau cookies).
   Toute clé `localStorage`, `sessionStorage` ou cache figure dans le tableau de `sports/legal/cookies.html`.
   Aucun cookie, aucune mesure d'audience, aucun pixel, aucun script, police ou image chargé depuis un autre site,
   sauf la météo (Open-Meteo), la recherche de villes et d'adresses tapées par la personne (Open-Meteo et Photon, `sports/monde.js`) et le fond de carte OpenStreetMap du formulaire de RDV, chargé seulement après un clic (`sports/carte-rdv.js`).
4. **Tiers** : tout domaine externe cité dans le code est listé dans `docs/conformite/tiers-autorises.json`.
5. **Base de données** : RLS sur chaque table ; droits par colonne pour ce que le membre ne doit pas changer ;
   chaque fonction `security definer` a `set search_path` et vérifie `auth.uid()` / `is_admin()` ;
   buckets privés. Rejouer l'attaque évidente dans `outils/test-mode-test/test-securite-rls.sql`.
6. **Contenus des membres** : affichés comme du texte (échappement), bouton « Signaler », modération (DSA).
7. **Responsabilité** : SportsGroup met des membres en relation ; il n'organise pas les sorties entre membres
   (sauf le Grand Départ mensuel, CGU art. 5 bis). Pas de course, de classement ni de chrono sur la voie publique.
8. **Mots** : jamais « club vérifié » (→ « club identifié »), « j'accepte la politique de confidentialité »
   (→ « j'ai lu »), « encadré », « 100 % sécurisé », « sans risque », « assuré par SportsGroup ».
9. **Contrats** : un changement de règle, de prix ou d'avantage met à jour les CGU ou les CGV ; un changement
   important change `SG_TERMS_VERSION` et `SG_ORG.DATE` (`sports/legal.js`).
10. **Langues** : FR, NL, EN, DE mis à jour ensemble.

La check-list complète est [`docs/conformite/checklist.md`](docs/conformite/checklist.md).

## Tests à passer avant chaque PR

```bash
python3 sports/build.py && python3 outils/test-conformite.py   # garde de conformité (quelques secondes)
psql -h /tmp/pgsg -p 5499 -U postgres -v ON_ERROR_STOP=1 -f outils/test-mode-test/test-securite-rls.sql
```

puis les scénarios Playwright concernés (voir `outils/test-mode-test/LISEZMOI.md`), dont `e2e-legal-securite.js`.
Noter les résultats dans `docs/conformite/tests.md`.

## Rappel

Ces règles ne remplacent pas l'avis d'un avocat : le signaler à l'exploitant pour toute question juridique nouvelle
(nouvel événement, paiement, partenariat, données de santé).
