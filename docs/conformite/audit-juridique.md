# Audit juridique : statut par domaine

État au 01/12/2026. Exploitant : personne majeure résidant en Belgique (identité à compléter dans `SG_ORG`).
Légende : ✅ fait · 🟡 fait, à compléter par l'exploitant · ⏳ à faire avant une étape précise.

| Domaine | Exigence | Où c'est fait | Statut |
|---|---|---|---|
| **Identification** (CDE art. XII.6, VI.45) | Nom, adresse, BCE, TVA, contact | `mentions.html` + `SG_ORG` | 🟡 identité à remplir |
| **RGPD – information** (art. 13) | Responsable, finalités, bases légales, durées, destinataires, transferts, droits, APD | `confidentialite.html` | ✅ |
| **RGPD – registre** (art. 30) | Registre des traitements | `registre-des-traitements.md` + dossier Claude | ✅ |
| **RGPD – minimisation et durées** (art. 5) | Durées tenues automatiquement | `sg_purge()` | ✅ (pg_cron à activer 🟡) |
| **RGPD – sécurité** (art. 32) | RLS, droits par colonne, tests | `audit-securite.md` | ✅ |
| **RGPD – sous-traitants** (art. 28) | DPA signés | Supabase, OVHcloud, GitHub | 🟡 DPA Supabase à accepter |
| **RGPD – transferts** (chap. V) | Clauses types / Data Privacy Framework | `confidentialite.html` § 6 | ✅ |
| **RGPD – droits** (art. 15-22) | Accès, export, effacement, opposition | Profil : export JSON, suppression du compte | ✅ |
| **RGPD – consentement** (art. 7) | Stories, défi photo : opt-in, retirable | `profiles.story_ok`, case d'accord du défi | ✅ |
| **RGPD – mineurs** (art. 8) | Choix : réservé aux 18 ans et plus | CGU art. 2, case « 18 ans ou plus » | ✅ |
| **RGPD – AIPD** (art. 35) | Analyse d'impact (localisation, réseau social) | Dossier Claude, section « Analyse d'impact » | ✅ |
| **ePrivacy** (loi télécom art. 129) | Pas de stockage non nécessaire sans accord | Uniquement stockage strictement nécessaire → pas de bandeau ; tableau complet dans `cookies.html` ; test de garde | ✅ |
| **Droit à l'image** (loi droit d'auteur, art. XI.174 CDE) | Accord des personnes reconnaissables | Défi photo : case obligatoire + validation ; stories : silhouette sans accord | ✅ |
| **CDE livre VI – contrats à distance** | Information précontractuelle, droit de rétractation 14 jours, formulaire type | `cgv.html` | ✅ |
| **CDE – renouvellement** | Information avant reconduction, résiliation facile | `cgv.html` art. renouvellement | ✅ |
| **Clauses abusives** (CDE art. VI.82-84) | Pas d'exonération totale, pas de modification unilatérale libre | CGU art. 12, art. modifications | ✅ (à relire par un avocat) |
| **Médiation** | Service de médiation pour le consommateur | `cgv.html` | ✅ |
| **DSA** (règlement 2022/2065) | Point de contact, signalement précis (art. 16), motivation de chaque décision (art. 17), recours interne (art. 20, appliqué bien que facultatif pour une micro-entreprise, art. 19), sanctions graduées (art. 23), alerte des autorités (art. 18) | CGU art. 7 et 11, `signalement@`, bouton « Signaler » (élément + motif), fiche de modération, encart « Décision de l'équipe » avec « Contester », journal 12 mois (08/12/2026) | ✅ (adresse à créer 🟡) |
| **Accessibilité** (loi du 2/4/2024, directive 2019/882) | Déclaration, contact | `accessibilite.html` | ✅ (micro-entreprise : obligation allégée) |
| **Responsabilité des sorties** | Pas d'organisateur pour les sorties entre membres ; avertissements | CGU art. 5-6, 12 | ✅ |
| **Grand Départ** (Code de la route art. 43bis, arrêtés communaux) | SportsGroup organisateur : RC, information de la commune et de la police, vagues < 50 | CGU art. 5 bis | ⏳ assurance et démarches avant le premier événement |
| **Concours / défi photo** (CDE, loi jeux de hasard) | Pas de mise, gagnant choisi par vote (pas de hasard) | CGU 8.5, CGV 10.3 | ✅ |
| **Parrainage** | Avantage plafonné, règles claires | CGV art. 10 | ✅ |
| **Propriété intellectuelle** | Licence « Tous droits réservés » ; licences des polices et dépendances | `LICENSE`, `assets/fonts/LICENCES.txt` | ✅ |
| **Paiement** | Prestataire, TVA | `SG_ORG.PAIEMENT` | ⏳ avant que Plus devienne payant |
| **Langues** | Textes en FR ; NL/EN/DE affichent une note et le texte FR | `SG_TR_NOTE` | ⏳ traduction après relecture |

## Mots à éviter (vérifiés automatiquement)

| À éviter | Pourquoi | À la place |
|---|---|---|
| « Club vérifié » | On ne vérifie ni l'organisation ni la sécurité | « Club identifié » |
| « J'accepte la politique de confidentialité » | La politique informe, on ne la signe pas (le consentement n'est pas la base légale) | « J'ai lu la politique de confidentialité » |
| « Sorties encadrées », « encadrement » | SportsGroup n'encadre rien (sauf Grand Départ, organisateur sans encadrement sportif) | « sortie entre membres » |
| « 100 % sécurisé », « sans risque » | Promesse impossible, publicité trompeuse | décrire les mesures prises |
| « Assuré par SportsGroup » | Les membres ne sont pas assurés par SportsGroup | « vérifie ta propre assurance » |
| « 16 ans », « dès 16 ans » | L'âge minimum est 18 ans | « 18 ans et plus » |
| « Course », « compétition », « chrono » pour une sortie | Une course sur la voie publique exige une autorisation | « sortie », « allure » (« course » reste le nom du sport) |

Le test `outils/test-conformite.py` refuse les six premières formulations dans le code et les textes.
