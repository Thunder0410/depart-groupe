# Dossier de conformité de SportsGroup

Ce dossier garde la trace de l'audit juridique et de sécurité du site, et des tests qui le prouvent.
Il est tenu à jour à chaque évolution : toute PR qui ajoute une donnée, un prestataire, une clé de
stockage ou une fonction touchant aux membres doit mettre à jour les fichiers concernés
(voir [`checklist.md`](checklist.md) et le [`CLAUDE.md`](../../CLAUDE.md) à la racine).

> Ce travail a été réalisé avec soin, mais il ne remplace pas l'avis d'un avocat. Avant l'ouverture au
> public, une relecture des textes par un avocat belge (droit des technologies, droit de la consommation)
> est recommandée.

## Contenu

| Fichier | Rôle |
|---|---|
| [`audit-securite.md`](audit-securite.md) | Méthode, failles trouvées, preuves avant/après, corrections, risques restants |
| [`audit-juridique.md`](audit-juridique.md) | Statut par domaine du droit (RGPD, ePrivacy, CDE, DSA, consommateurs, accessibilité, responsabilité…) |
| [`registre-des-traitements.md`](registre-des-traitements.md) | Registre RGPD (art. 30) et liste des sous-traitants |
| [`tests.md`](tests.md) | Comment lancer chaque test, ce qu'il vérifie, derniers résultats |
| [`checklist.md`](checklist.md) | Check-list à suivre pour toute nouvelle fonction |
| [`references-legales.md`](references-legales.md) | Textes de loi et sources utilisés |
| [`tiers-autorises.json`](tiers-autorises.json) | Domaines externes autorisés dans le code (lu par le test de garde) |

## Où sont les textes publiés

Les textes juridiques affichés sur le site sont dans `sports/legal/*.html` (français, version de
référence) ; les données d'identité de l'exploitant sont dans `SG_ORG` (`sports/legal.js`). Un champ
vide s'affiche « [à compléter : …] » sur le site. Version des conditions : `SG_TERMS_VERSION`.

## Historique

| Date | Évolution | PR |
|---|---|---|
| 30/11/2026 | Audit initial : textes juridiques complets, 18 ans et plus, polices hébergées sur le site, failles corrigées, purge nocturne | #18, #20 |
| 01/12/2026 | Dossier de conformité, test de garde, `CLAUDE.md` ; textes mis à jour pour OVH (e-mails), parcours, maillot, stories, défi photo, Grand Départ, bonus chef de file ; purge des photos du défi | cette PR |

## Ce qui reste à faire par l'exploitant (Martin)

1. Remplir `SG_ORG` dans `sports/legal.js` : nom, forme (personne physique ou société), adresse, numéro BCE, TVA, responsable de la publication.
2. Créer les adresses `contact@`, `privacy@` et `signalement@sportsgroup.be`.
3. Dans Supabase : activer l'extension `pg_cron`, puis recoller `supabase/schema.sql`.
4. Accepter l'accord de traitement des données (DPA) de Supabase et vérifier ceux d'OVHcloud et de GitHub.
5. Avant le premier Grand Départ : assurance RC organisateur, information de la commune et de la police locale.
6. Avant que Plus devienne payant : choisir le prestataire de paiement (`SG_ORG.PAIEMENT`), s'inscrire à la TVA si nécessaire.
7. Faire relire les textes par un avocat, puis les faire traduire (NL, EN, DE).
