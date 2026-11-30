# Textes juridiques de SportsGroup

Ces fichiers sont la **source unique** des pages légales du site (pied de page de chaque site).
`sports/build.py` les lit et les injecte dans les pages ; `sports/legal.js` les affiche.

| Fichier | Page |
|---|---|
| `mentions.html` | Mentions légales |
| `cgu.html` | Conditions générales d'utilisation (et charte de la communauté) |
| `cgv.html` | Conditions générales de vente de l'abonnement Plus |
| `confidentialite.html` | Politique de confidentialité |
| `cookies.html` | Cookies et stockage local |
| `accessibilite.html` | Déclaration d'accessibilité |
| `contact.html` | Contact, signalements et points de contact (DSA) |

- Les `{{CLÉS}}` sont remplacées par les valeurs de `SG_ORG` en haut de `sports/legal.js` (identité de l'exploitant, adresses e-mail, prix…). Une valeur vide s'affiche surlignée `[à compléter]`.
- Version et date : `SG_TERMS_VERSION` et `SG_TERMS_DATE` dans `sports/legal.js`. À changer à chaque modification de fond (la version acceptée est enregistrée à l'inscription).
- Les textes sont rédigés en français, langue de référence. Les traductions NL/EN/DE seront faites une fois la version française validée par un avocat.
- Toute nouvelle donnée, nouveau prestataire ou nouvelle clé de stockage dans le navigateur doit être ajoutée à `confidentialite.html` ou `cookies.html`, et au registre des traitements.
