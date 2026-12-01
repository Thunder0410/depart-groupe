# Registre des traitements (art. 30 RGPD)

Copie durable du registre tenu dans le dossier Claude (https://claude.ai/artifact/146dYx3S5xhMJ5ys7Vd5h6).
Mise à jour : 01/12/2026. Responsable du traitement : l'exploitant de SportsGroup (voir `SG_ORG`).
Toute nouvelle donnée ou nouveau prestataire s'ajoute ici **et** dans `sports/legal/confidentialite.html`.

| N° | Traitement | Finalité | Base légale | Données | Destinataires | Durée | Sécurité |
|---|---|---|---|---|---|---|---|
| 1 | Comptes | Créer et gérer le compte | Contrat | E-mail, mot de passe chiffré, prénom, nom, initiale, langue, région, sports, niveaux, allures, preuve d'acceptation | Supabase | Durée du compte ; 3 ans sans connexion | RLS, nom et e-mail séparés du profil public |
| 2 | Références de niveau | Estimer le niveau | Consentement ; poids : consentement explicite (art. 9) | FTP, poids, temps, charges, classement | Supabase | Jusqu'à effacement | Lisible par le seul membre |
| 3 | Photo de profil | Être reconnu au départ | Consentement | Image 320 px sans métadonnées, réglage de visibilité | Supabase (stockage privé) | Jusqu'à suppression + 30 j | Espace privé, liens temporaires d'une heure |
| 4 | Sorties et participation | Faire fonctionner les groupes | Contrat | Sorties, inscriptions, peut-être, invitations, réponses aux RDV, lieux | Supabase ; membres concernés | Point de RDV effacé 30 j après ; historique : durée du compte | RLS, sorties privées visibles des seuls invités |
| 5 | Messages de groupe | Organisation entre participants | Contrat | Texte, auteur, date | Participants | 30 j après la sortie | RLS (membres de la sortie) |
| 6 | Disponibilités | Former des groupes | Contrat | Jour, créneau, commune, allure | Aucun (nombres seulement) | Effacées le lendemain | RLS, agrégats sans noms |
| 7 | Favoris et évités | Préférences et sécurité | Contrat ; intérêt légitime pour la personne listée | Paire de membres, type | Aucun | Jusqu'au retrait | Lisible par le seul propriétaire |
| 8 | Avis et note de confiance (profilage) | Sécurité de la communauté | Intérêt légitime | Motifs signalés, auteur, cible, sortie | Aucun (niveau seul visible) | Avis : 90 j | Avis anonymes, seuil de 2 personnes, réexamen humain |
| 9 | Signalements et modération | Traiter contenus et comportements illicites | Obligation légale (DSA) ; intérêt légitime | Auteur, cible, motif, décision | Équipe ; autorités si danger | Jusqu'au traitement + 12 mois | Lisible par l'équipe et l'auteur |
| 10 | Parrainage | Attribuer les avantages | Contrat | Lien parrain-filleul, sorties du filleul, code gardé 30 jours dans le navigateur | Le parrain (prénom et nombre de sorties) ; prénom et initiale du parrain visibles par qui ouvre le lien | Durée des comptes | Code aléatoire |
| 11 | E-mails de service et alertes | Informer, sécuriser | Contrat ; alertes : consentement | E-mail, langue | OVHcloud (OVH SAS, France), boîte admin@sportsgroup.be | Le temps de l'envoi | Liens signés à usage unique |
| 12 | Abonnement Plus (après le test) | Vente et comptabilité | Contrat ; obligation légale | Formule, dates, factures, statut de paiement | Prestataire de paiement, comptable | Pièces comptables : 7 ans | Aucune donnée de carte chez nous |
| 13 | Support | Répondre aux demandes | Intérêt légitime | E-mail, échanges | Boîte e-mail | 12 mois après clôture | Accès limité |
| 14 | Journaux techniques | Sécurité, diagnostic | Intérêt légitime | Adresse IP, navigateur, requêtes | GitHub, Supabase | Quelques jours (selon le prestataire) | Chez les hébergeurs |
| 15 | Météo | Afficher la météo d'une sortie | Intérêt légitime | IP du visiteur, coordonnées du lieu (pas de donnée de compte) | Open-Meteo (appel direct du navigateur) | Selon Open-Meteo | Aucune donnée de compte transmise |
| 16 | Connexion avec Google (facultative) | Se connecter sans mot de passe | Contrat (choix du membre) | E-mail, prénom, nom reçus de Google (pas la photo) | Google Ireland Ltd (responsable distinct), Supabase | Comme le compte (n° 1) | Cases 18 ans et conditions obligatoires au retour, rien n'est envoyé à Google |
| 17 | Parcours et accompagnement d'une sortie | Montrer la difficulté, permettre de prendre en route | Contrat | Lien Strava/Komoot/RideWithGPS ou tracé simplifié (300 points), distance, dénivelé ; voiture balai, ravito, mécano | Personnes qui voient la sortie | Effacé avec le lieu précis, 30 j après la sortie | Fichier .gpx lu sur l'appareil, jamais envoyé ; 500 m retirés au début et à la fin ; liens limités à 3 sites |
| 18 | Maillot et stories | Personnaliser le profil ; figurer sur l'image souvenir d'une sortie | Maillot : contrat ; stories : consentement (désactivé par défaut) | Couleurs et motif du maillot ; accord story_ok | Membres ; personnes à qui le participant partage l'image | Jusqu'au retrait | Image créée sur l'appareil, photo jamais envoyée ; sans accord : silhouette sans nom ; retrait en un clic |
| 19 | Défi photo du mois | Organiser le défi, récompenser la gagnante | Contrat (participation volontaire) ; accord des personnes reconnaissables recueilli par l'auteur | Photo, légende, sport, mois, votes | Membres (après validation) | 3 mois après la fin du mois ; gagnante 12 mois | Stockage privé, validation par l'équipe, votes anonymes, purge automatique |
| 20 | Grand Départ (événement mensuel) | Organiser l'événement, répartir en vagues de moins de 50 | Contrat ; intérêt légitime (sécurité) | Inscription, vague, chef de file de vague | Équipe, chefs de vague ; autorités locales si nécessaire (sans liste nominative sauf obligation) | Comme les sorties | RLS ; événements créés par l'équipe seulement |
| 21 | Semaines de Plus gagnées (bonus chef de file, défi) | Attribuer les avantages des CGV | Contrat | Semaines, motif, date ; indice offre/demande par sortie (nombres, sans nom) | Aucun | Durée du compte | Calculé côté serveur (tâche de nuit), non modifiable par le membre |
| 22 | Classement padel | Mise en relation par niveau | Contrat (donnée facultative saisie par le membre) | Catégorie officielle ou NC, points, lien vers la fiche fédérale, catégorie jouée | Membres connectés | Jusqu'à modification ou suppression du compte | Lien sortant seulement, aucune donnée envoyée à la fédération |
| 23 | Double authentification (facultative) | Protéger le compte (code à 6 chiffres en plus du mot de passe) | Contrat (à la demande du membre, désactivée par défaut) | Clé secrète TOTP, statut et date du facteur, niveau de connexion (aal) dans le jeton | Supabase Auth (aucun autre tiers : l'application d'authentification calcule le code sur le téléphone, hors ligne) | Jusqu'à désactivation ou suppression du compte ; activation non confirmée effacée après 1 jour (`sg_purge`) | Clé jamais renvoyée après l'activation ; sans le code, la base ne montre rien (règle restrictive « sg 2fa » sur chaque table, droits d'équipe et suppression du compte compris) |

## Sous-traitants et tiers

| Prestataire | Rôle | Lieu des données | Contrat (DPA) | À faire |
|---|---|---|---|---|
| Supabase, Inc. | Base de données, comptes, photos | Irlande (AWS eu-west-1) | DPA Supabase, avec clauses contractuelles types | Martin : demander et signer le DPA (tableau de bord Supabase, rubrique légale), garder le PDF |
| GitHub, Inc. | Hébergement des pages | États-Unis (cadre UE–États-Unis) | Conditions GitHub + DPA Microsoft/GitHub | Rien pour le test ; changer d'hébergeur avant la vente |
| OVHcloud (OVH SAS) | E-mails de service (SMTP ssl0.ovh.net, boîte admin@sportsgroup.be) | France | DPA OVHcloud intégré aux conditions | Fait : SG_ORG.EMAIL_PRESTATAIRE rempli (01/12) ; vérifier l'acceptation du DPA dans l'espace client |
| Open-Meteo | Météo (appel du navigateur, sans donnée de compte) | UE | Pas de DPA nécessaire (pas de donnée de compte), licence CC BY 4.0 | Abonnement API avant la vente de Plus |
| OVHcloud | Nom de domaine | France | Conditions OVH | Rien |
| Strava, Komoot, RideWithGPS | Simples liens de parcours ouverts par la personne | — | Aucun (aucune donnée transmise) | Rien |
| Prestataire de paiement (Mollie ou Stripe) | Paiement de Plus | UE | Conditions du prestataire (responsable distinct) | À choisir avant la vente ; indiquer dans SG_ORG.PAIEMENT |
| Strava | Import des activités (plus tard) | États-Unis | Accord API Strava | Avant le branchement : relire l'accord API et ajouter Strava à la politique de confidentialité |
| Google Ireland Limited | Connexion facultative « Continuer avec Google » | Irlande / États-Unis | Pas de DPA : Google agit comme responsable distinct (conditions Google Cloud et API) | Martin : sur l'écran de consentement Google, donner les liens sportsgroup.be/#legal-privacy et #legal-terms |
