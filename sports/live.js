/* ---------- Mode « premier test » : vrais comptes et vraies données (sports/live.js, injecté par build.py) ----------
   Actif seulement si build.py a reçu l'adresse et la clé publique du projet Supabase (constante LIVE dans build.py)
   et que la bibliothèque assets/vendor/supabase-*.js est chargée. Sinon la démo reste telle quelle.

   Principe : la démo garde son affichage et ses gestes ; cette couche
   1) vide toutes les données fictives (aucune personne inventée n'apparaît en mode test) ;
   2) charge les vraies sorties, membres, messages, listes et dispos depuis la base (supabase/schema.sql) ;
   3) après chaque geste (rejoindre, publier, favori, dispo, message, avis…), compare l'état avant/après
      et envoie la différence à la base. La base revérifie tout (droits, groupe complet, avis entre membres).
   La clé publique (« anon » / « publishable ») peut être publiée : ce sont les règles RLS de la base qui protègent les données. */
var SG_LIVE_ON = false;
var SG_LV = {slots:{}};
/* Point de rendez-vous d'une sortie : celui saisi par le chef de file, sinon celui de la ville */
/* Un visiteur sans compte ne reçoit pas le point de rendez-vous (RIDE_COLS_ANON) : on lui dit la commune, jamais le lieu par
   défaut de la ville, qui passerait pour le vrai départ (31/12/2026). */
var SG_LIEU_ANON = {fr:"Lieu exact visible une fois inscrit.", nl:"De exacte plaats zie je zodra je ingeschreven bent.",
  en:"Exact place visible once you've signed up.", de:"Der genaue Ort ist nach der Anmeldung sichtbar."};
function SG_LIEU(g){
  var L = LIEUX[g.lieu] || LIEUX[Object.keys(LIEUX)[0]];
  if (SG_LV.anon && SG_LV.anon()) return {nom:L.nom, rdv:L.nom[LANG] || L.nom.fr, adr:SG_LIEU_ANON[LANG] || SG_LIEU_ANON.fr, lat:L.lat, lng:L.lng};
  if (!g.rdv && !g.adr && g.lat == null) return L;
  return {nom:L.nom, rdv:g.rdv || L.rdv, adr:g.adr || (g.rdv ? L.nom[LANG] || L.nom.fr : L.adr), lat:g.lat != null ? g.lat : L.lat, lng:g.lng != null ? g.lng : L.lng};
}
/* Ma semaine : nombre réel de membres dispos sur un créneau (null = valeur de la démo) */
function SG_SLOTS(k, i){ return SG_LIVE_ON ? (SG_LV.slots[k + "|" + i] || 0) : null; }
/* Groupes : nombre de « peut-être » et statut des invités (valeurs de la démo hors mode test) */
function SG_MAYBE(g){ return SG_LIVE_ON ? (g.nMaybe || 0) : (g.membres.length > 4 ? 2 : 0); }
function SG_INVST(g, i){ return g.invSt ? g.invSt[i] : Math.min(i, 3); }
var SG_INVCANDS = null;

(function(){
  var CFG = typeof SG_SUPABASE !== "undefined" ? SG_SUPABASE : null;
  if (!CFG || !CFG.url || !CFG.key || SPORT_BUILD.mode !== "pages" || !window.supabase || !window.supabase.createClient) return;
  SG_LIVE_ON = true;
  document.documentElement.classList.add("sg-live");

  /* ---------- Textes propres au mode test ---------- */
  var LVT = {
  fr:{noRank:"Pas encore de classement : il se remplit avec les sorties terminées.", paceFew:"Il faut encore quelques membres pour dessiner la courbe des allures.", banner:"Phase de test · comptes réels", note:"Phase de test : ton compte est réel et tes données sont hébergées en Europe (Supabase, Irlande). Tu peux les télécharger ou tout supprimer depuis ton profil.",
    mailStopOk:"C'est noté : tu ne recevras plus d'e-mail de relance. Tu peux les remettre dans Mon profil.", mailStopBad:"Ce lien de désinscription n'est pas valable. Décoche « M'écrire si je ne passe plus » dans Mon profil.", refBy:function(n){ return n + " t'invite à rejoindre " + SPORT_BUILD.brand + ". Inscris-toi pour rouler ensemble."; }, mailErr:"Le compte n'a pas pu être créé : l'e-mail de confirmation n'est pas parti. Ce n'est pas de ta faute, réessaie dans quelques minutes (tes réponses sont gardées).", badEmail:"Cette adresse e-mail n'est pas acceptée. Vérifie-la.", closed:"Les inscriptions sont fermées pour le moment.", linkBad:"Ce lien n'est plus valable. Demande-en un nouveau.", npMfa:"Ton compte est protégé par la double authentification : tape aussi le code à 6 chiffres de ton application pour changer le mot de passe.", resetHow:"Ouvre le lien de l'e-mail sur cet appareil et dans ce navigateur-ci (il ne marche pas ailleurs). Il est valable 1 heure. Pas d'e-mail ? Regarde dans les indésirables.", resetOther:"Ce lien a été ouvert dans un autre navigateur que celui où tu l'as demandé. Redemande un lien ici même avec « Mot de passe oublié », puis ouvre l'e-mail sur cet appareil.", samePwd:"Choisis un mot de passe différent de l'ancien.", authErr:"Une erreur est survenue. Réessaie dans un instant.", google:"Continuer avec Google", gTitle:"Dernière étape", gIntro:"Bienvenue ! Vérifie ton prénom et ton nom : seuls ton prénom et l'initiale de ton nom seront visibles. Tes autres informations Google ne sont pas utilisées.", gCancel:"Inscription annulée : rien n'a été gardé à part ton adresse e-mail de connexion. Tu peux supprimer le compte depuis ton profil.", gErr:"La connexion avec Google n'a pas abouti. Réessaie ou utilise ton e-mail.", needAcc:"Crée ton compte (gratuit) ou connecte-toi pour faire ça.", checkMail:function(e){ return "Presque fini : on vient d'envoyer un lien à " + e + ". Clique dessus pour activer ton compte, puis connecte-toi."; },
    confirmed:"Adresse confirmée. Tu peux te connecter.", confirmedIn:"Adresse confirmée : tu es connecté·e.", emailChanged:"Adresse e-mail mise à jour.", errLogin:"E-mail ou mot de passe incorrect.", notConfirmed:"Ton adresse n'est pas encore confirmée : clique sur le lien reçu par e-mail.",
    taken:"Un compte existe déjà avec cette adresse. Connecte-toi.", weak:"Mot de passe trop faible : mélange lettres, chiffres et au moins 8 caractères.", rate:"Trop d'essais. Réessaie dans quelques minutes.",
    netErr:"Connexion au serveur impossible. Réessaie dans un instant.", saveErr:"Pas enregistré : ", full:"Ce groupe est complet.", gone:"Cette sortie n'est plus disponible.",
    leave:"Quitter cette sortie", left:"Tu as quitté la sortie.", cancelRide:"Annuler la sortie", cancelAsk:"Annuler la sortie pour tout le groupe ?", cancelled:"Sortie annulée. Les inscrits la voient disparaître.", yes:"Oui", no:"Non",
    rdvLab:"Point de rendez-vous précis", rdvPh:"ex. parking de l'église", adrLab:"Adresse (facultatif)", adrPh:"rue, numéro, commune", rdvNeed:"Choisis le lieu de départ.",
    lbT:"Bonus chef de file", lbBonus:function(a,g,r,f){ return "Ici, il manque des groupes : " + a + " personne" + (a > 1 ? "s" : "") + " dispo pour " + g + " groupe" + (g > 1 ? "s" : "") + ". Si ta sortie part avec au moins " + r + " participants (dont " + f + " hors de tes favoris) et sans signalement, tu gagnes 1 semaine de Plus."; }, lbNo:function(a,g){ return "Ce créneau a déjà assez de groupes (" + a + " dispo pour " + g + ") : pas de bonus ici, mais ta sortie est la bienvenue."; }, lbJoin:function(a,g){ return "Peu de monde dispo sur ce créneau (" + a + " pour " + g + " groupes). Rejoindre un groupe existant donnera des sorties plus fournies."; }, lbSee:"Voir les sorties", lbWon:function(n){ return n + " semaine" + (n > 1 ? "s" : "") + " de Plus gagnée" + (n > 1 ? "s" : "") + " comme chef de file. Elles seront ajoutées quand Plus deviendra payant (pour l'instant, Plus est offert)."; },
    plusFree:"Offert à tous les membres pendant la phase de test. Aucun paiement.", emailChange:"Un lien de confirmation a été envoyé à ta nouvelle adresse.",
    pwdOk:"Mot de passe modifié.", newPwdT:"Choisis un nouveau mot de passe", resetSent:"Si un compte existe pour cette adresse, un lien vient d'être envoyé.", needEmail:"Indique d'abord ton e-mail.",
    pdOpened:"Partie ouverte : les joueurs de ton niveau dispos sur ce créneau la voient en premier. Le terrain se réserve au club.", pdJoined:"Tu rejoins une partie de ton niveau sur ce créneau.", pdWait:"Pas encore assez de joueurs de ton niveau sur ce créneau. On garde ta dispo : la partie se formera dès qu'ils seront 4.", pdHow:"Le site forme des parties de 4 de niveau proche (± 1), même créneau, à 15 km, sans les joueurs que tu évites. Matin = parties de 09h00 et 10h30, midi = 12h00, après-midi = 13h30 à 16h30, soir = 18h00 à 21h00. Pas de réservation ici : le terrain se réserve auprès du club.",
    presHere:"Était là", presHint:"Décoche qui n'est pas venu. Seule l'équipe voit ces réponses, en nombres, pour mesurer le test ; elles ne comptent pas dans la confiance.",
    reportBtn:"Signaler", reportAsk:"Qu'est-ce qui pose problème ? (facultatif, l'équipe seule le lit)", reported:"Merci. L'équipe vérifie, la personne n'est pas prévenue.",
    welcome:"Bienvenue", noRides:"Pas encore de sortie de prévue par ici. Lance la première !", deleted:"Compte et données supprimés.", strava:"La connexion Strava arrivera après la phase de test.",
    critSoon:"Le détail par critère des autres membres arrivera quand il y aura assez d'avis.", photoErr:"La photo n'a pas pu être envoyée.", loginFirst:"Les prénoms des participants, le point de rendez-vous exact et les messages du groupe sont visibles une fois inscrit.", qIntro:"Bienvenue ! Dernière étape : ton prénom, tes sports et ta commune. Les autres membres ne voient que ton prénom et l'initiale de ton nom.", qLater:"Pas de souci : on te redemandera ton prénom à ta prochaine visite. D'ici là, il ne s'affiche pas aux autres membres.",
    adm:{lb:"Bonus chef de file (robinet offre/demande)", lbHint:"1 semaine de Plus par sortie réussie, seulement là où il manque des groupes. Rapport = personnes dispo sans groupe ÷ groupes ouverts (même jour, créneau, zone, allure).", lbSave:"Enregistrer", lbSaved:"Réglages enregistrés.", lbGiven:function(n, m){ return n + " semaine(s) accordée(s) au total, dont " + m + " ces 30 derniers jours."; }, lbF:{ratio_bonus:"Rapport mini pour le bonus", ratio_join:"Sous ce rapport : proposer de rejoindre un groupe", min_riders:"Participants mini (hors chef de file)", min_nonfav:"Dont hors favoris, mini", cap_week:"Plafond par semaine", cap_year:"Plafond par an", radius_km:"Rayon de la zone (km)", pace_tol:"Écart d'allure toléré"},
      t:"Tableau de bord", sub:"Chiffres réels de la phase de test.", k:["Membres","Actifs 30 j","Sorties","À venir"], k2:["Inscriptions aux sorties","Messages","Avis donnés","Avis avec signalement"],
      reports:"Profils signalés", flags:"Membres signalés après une sortie (90 j)", rdv:"RDV habituels à valider", clubs:"Clubs à vérifier", none:"Rien à traiter.", done:"Traité", dismiss:"Classer", publish:"Publier", refuse:"Refuser", verify:"Vérifier",
      signups:"Inscriptions par semaine", wd:"Sorties par jour", places:"Lieux les plus actifs", sports:"Sorties par sport", by:"signalé par", times:function(n){ return n + " personne" + (n > 1 ? "s" : ""); }}},
  nl:{noRank:"Nog geen klassement: het vult zich met de afgelopen ritten.", paceFew:"Nog een paar leden nodig om de tempocurve te tekenen.", banner:"Testfase · echte accounts", note:"Testfase: je account is echt en je gegevens worden in Europa bewaard (Supabase, Ierland). Je kunt ze downloaden of alles wissen via je profiel.",
    mailStopOk:"Genoteerd: je krijgt geen aanmoedigingsmails meer. Je kunt ze weer aanzetten in Mijn profiel.", mailStopBad:"Deze uitschrijflink is niet geldig. Vink « Mij mailen als ik niet meer langskom » uit in Mijn profiel.", refBy:function(n){ return n + " nodigt je uit op " + SPORT_BUILD.brand + ". Schrijf je in om samen te rijden."; }, mailErr:"Het account kon niet worden aangemaakt: de bevestigingsmail is niet vertrokken. Het ligt niet aan jou, probeer het over enkele minuten opnieuw (je antwoorden zijn bewaard).", badEmail:"Dit e-mailadres wordt niet aanvaard. Controleer het.", closed:"Inschrijven is momenteel niet mogelijk.", linkBad:"Deze link is niet meer geldig. Vraag een nieuwe aan.", npMfa:"Je account is beschermd met tweestapsverificatie: typ ook de code van 6 cijfers uit je app om je wachtwoord te wijzigen.", resetHow:"Open de link uit de e-mail op dit toestel en in deze browser (elders werkt hij niet). Hij is 1 uur geldig. Geen e-mail? Kijk bij ongewenste berichten.", resetOther:"Deze link is geopend in een andere browser dan waar je hem aanvroeg. Vraag hier opnieuw een link aan met « Wachtwoord vergeten » en open de e-mail op dit toestel.", samePwd:"Kies een ander wachtwoord dan het vorige.", authErr:"Er ging iets mis. Probeer het zo meteen opnieuw.", google:"Doorgaan met Google", gTitle:"Laatste stap", gIntro:"Welkom! Controleer je voornaam en naam: alleen je voornaam en de initiaal van je naam zijn zichtbaar. Je andere Google-gegevens worden niet gebruikt.", gCancel:"Inschrijving geannuleerd.", gErr:"Inloggen met Google is niet gelukt. Probeer opnieuw of gebruik je e-mail.", needAcc:"Maak een (gratis) account aan of log in om dit te doen.", checkMail:function(e){ return "Bijna klaar: we stuurden een link naar " + e + ". Klik erop om je account te activeren en log dan in."; },
    confirmed:"Adres bevestigd. Je kunt inloggen.", confirmedIn:"Adres bevestigd: je bent ingelogd.", emailChanged:"E-mailadres bijgewerkt.", errLogin:"Verkeerd e-mailadres of wachtwoord.", notConfirmed:"Je adres is nog niet bevestigd: klik op de link in je e-mail.",
    taken:"Er bestaat al een account met dit adres. Log in.", weak:"Wachtwoord te zwak: minstens 8 tekens met letters en cijfers.", rate:"Te veel pogingen. Probeer het over enkele minuten opnieuw.",
    netErr:"Geen verbinding met de server. Probeer het zo meteen opnieuw.", saveErr:"Niet opgeslagen: ", full:"Deze groep is volzet.", gone:"Deze rit is niet meer beschikbaar.",
    leave:"Deze rit verlaten", left:"Je hebt de rit verlaten.", cancelRide:"Rit annuleren", cancelAsk:"De rit voor de hele groep annuleren?", cancelled:"Rit geannuleerd.", yes:"Ja", no:"Nee",
    rdvLab:"Precieze afspraakplaats", rdvPh:"bv. parking aan de kerk", adrLab:"Adres (optioneel)", adrPh:"straat, nummer, gemeente", rdvNeed:"Kies de vertrekplaats.",
    lbT:"Bonus voor de kopman", lbBonus:function(a,g,r,f){ return "Hier zijn groepen nodig: " + a + " beschikbaar voor " + g + " groep(en). Vertrekt je rit met minstens " + r + " deelnemers (waarvan " + f + " buiten je favorieten) en zonder melding, dan krijg je 1 week Plus."; }, lbNo:function(a,g){ return "Dit tijdslot heeft al genoeg groepen (" + a + " beschikbaar voor " + g + "): geen bonus hier, maar je rit is welkom."; }, lbJoin:function(a,g){ return "Weinig mensen beschikbaar in dit tijdslot (" + a + " voor " + g + " groepen). Sluit je liever aan bij een bestaande groep."; }, lbSee:"Ritten bekijken", lbWon:function(n){ return n + " week/weken Plus verdiend als kopman. Ze worden toegevoegd zodra Plus betalend wordt (nu is Plus gratis)."; },
    plusFree:"Gratis voor alle leden tijdens de testfase. Geen betaling.", emailChange:"Er is een bevestigingslink naar je nieuwe adres gestuurd.",
    pwdOk:"Wachtwoord gewijzigd.", newPwdT:"Kies een nieuw wachtwoord", resetSent:"Als er een account bestaat voor dit adres, is er een link gestuurd.", needEmail:"Vul eerst je e-mailadres in.",
    pdOpened:"Match geopend: spelers van jouw niveau die beschikbaar zijn op dit tijdslot zien hem eerst. Het terrein reserveer je bij de club.", pdJoined:"Je sluit aan bij een match van jouw niveau op dit tijdslot.", pdWait:"Nog niet genoeg spelers van jouw niveau op dit tijdslot. We houden je beschikbaarheid bij: de match vormt zich zodra jullie met 4 zijn.", pdHow:"De site vormt matchen van 4 met een vergelijkbaar niveau (± 1), zelfde tijdslot, binnen 15 km, zonder spelers die je vermijdt. Ochtend = matchen van 09.00 en 10.30, middag = 12.00, namiddag = 13.30 tot 16.30, avond = 18.00 tot 21.00. Geen reservering hier: het terrein reserveer je bij de club.",
    presHere:"Was er", presHint:"Vink uit wie niet kwam. Enkel het team ziet deze antwoorden, als aantallen, om de test te meten; ze tellen niet mee voor het vertrouwen.",
    reportBtn:"Melden", reportAsk:"Wat is het probleem? (optioneel, enkel het team leest dit)", reported:"Bedankt. Het team kijkt het na, de persoon krijgt geen melding.",
    welcome:"Welkom", noRides:"Hier is nog geen rit gepland. Start de eerste!", deleted:"Account en gegevens gewist.", strava:"De koppeling met Strava komt na de testfase.",
    critSoon:"Details per criterium van andere leden volgen zodra er genoeg beoordelingen zijn.", photoErr:"De foto kon niet verstuurd worden.", loginFirst:"De voornamen van de deelnemers, het exacte verzamelpunt en de berichten van de groep zie je zodra je ingeschreven bent.", qIntro:"Welkom! Laatste stap: je voornaam, je sporten en je gemeente. Andere leden zien enkel je voornaam en de initiaal van je naam.", qLater:"Geen probleem: we vragen je voornaam bij je volgende bezoek opnieuw. Tot dan zien andere leden hem niet.",
    adm:null},
  en:{noRank:"No ranking yet: it fills up as rides are completed.", paceFew:"A few more members are needed to draw the pace curve.", banner:"Test phase · real accounts", note:"Test phase: your account is real and your data is stored in Europe (Supabase, Ireland). You can download it or delete everything from your profile.",
    mailStopOk:"Done: you won't get any more nudge emails. You can turn them back on in My profile.", mailStopBad:"This unsubscribe link isn't valid. Untick \"Email me if I stop coming\" in My profile.", refBy:function(n){ return n + " invites you to join " + SPORT_BUILD.brand + ". Sign up to ride together."; }, mailErr:"Your account could not be created: the confirmation email was not sent. It's not your fault, try again in a few minutes (your answers are kept).", badEmail:"This email address is not accepted. Please check it.", closed:"Sign-ups are closed for now.", linkBad:"This link is no longer valid. Ask for a new one.", npMfa:"Your account is protected by two-factor authentication: also type the 6-digit code from your app to change your password.", resetHow:"Open the link from the email on this device and in this browser (it will not work elsewhere). It is valid for 1 hour. No email? Check your spam folder.", resetOther:"This link was opened in a different browser from the one where you asked for it. Ask for a new link right here with « Forgot password », then open the email on this device.", samePwd:"Choose a password different from the old one.", authErr:"Something went wrong. Try again in a moment.", google:"Continue with Google", gTitle:"Last step", gIntro:"Welcome! Check your first and last name: only your first name and the initial of your last name will be visible. Your other Google information is not used.", gCancel:"Sign-up cancelled.", gErr:"Signing in with Google failed. Try again or use your email.", needAcc:"Create a (free) account or log in to do this.", checkMail:function(e){ return "Almost done: we've sent a link to " + e + ". Click it to activate your account, then log in."; },
    confirmed:"Email confirmed. You can log in.", confirmedIn:"Email confirmed: you're logged in.", emailChanged:"Email address updated.", errLogin:"Wrong email or password.", notConfirmed:"Your email isn't confirmed yet: click the link we sent you.",
    taken:"An account already exists with this email. Log in.", weak:"Password too weak: at least 8 characters with letters and numbers.", rate:"Too many attempts. Try again in a few minutes.",
    netErr:"Can't reach the server. Try again in a moment.", saveErr:"Not saved: ", full:"This group is full.", gone:"This ride is no longer available.",
    leave:"Leave this ride", left:"You left the ride.", cancelRide:"Cancel the ride", cancelAsk:"Cancel the ride for the whole group?", cancelled:"Ride cancelled.", yes:"Yes", no:"No",
    rdvLab:"Exact meeting point", rdvPh:"e.g. church car park", adrLab:"Address (optional)", adrPh:"street, number, town", rdvNeed:"Choose the starting point.",
    lbT:"Ride leader bonus", lbBonus:function(a,g,r,f){ return "Groups are needed here: " + a + " available for " + g + " group(s). If your ride leaves with at least " + r + " riders (" + f + " outside your favourites) and no report, you earn 1 week of Plus."; }, lbNo:function(a,g){ return "This slot already has enough groups (" + a + " available for " + g + "): no bonus here, but your ride is welcome."; }, lbJoin:function(a,g){ return "Few people available in this slot (" + a + " for " + g + " groups). Joining an existing group will make fuller rides."; }, lbSee:"See rides", lbWon:function(n){ return n + " week(s) of Plus earned as ride leader. They will be added when Plus becomes paid (Plus is free for now)."; },
    plusFree:"Free for all members during the test phase. No payment.", emailChange:"A confirmation link has been sent to your new email.",
    pwdOk:"Password changed.", newPwdT:"Choose a new password", resetSent:"If an account exists for this email, a link has just been sent.", needEmail:"Enter your email first.",
    pdOpened:"Match opened: players at your level available in this slot see it first. Book the court with the club.", pdJoined:"You're joining a match at your level in this slot.", pdWait:"Not enough players at your level in this slot yet. We keep your availability: the match forms as soon as there are 4.", pdHow:"The site forms matches of 4 at a similar level (± 1), same slot, within 15 km, without players you avoid. Morning = matches at 09:00 and 10:30, midday = 12:00, afternoon = 13:30 to 16:30, evening = 18:00 to 21:00. No booking here: book the court with the club.",
    presHere:"Was there", presHint:"Untick anyone who didn't come. Only the team sees these answers, as numbers, to measure the test; they don't count towards trust.",
    reportBtn:"Report", reportAsk:"What's the problem? (optional, only the team reads it)", reported:"Thanks. The team will check; the person isn't notified.",
    welcome:"Welcome", noRides:"No rides planned around here yet. Start the first one!", deleted:"Account and data deleted.", strava:"Strava linking will come after the test phase.",
    critSoon:"Other members' per-criterion details will come once there are enough reviews.", photoErr:"The photo couldn't be uploaded.", loginFirst:"Participants' first names, the exact meeting point and the group's messages are visible once you've signed up.", qIntro:"Welcome! Last step: your first name, your sports and your town. Other members only see your first name and the initial of your last name.", qLater:"No problem: we'll ask for your first name again on your next visit. Until then, other members won't see it.",
    adm:null},
  de:{noRank:"Noch keine Wertung: Sie füllt sich mit den beendeten Ausfahrten.", paceFew:"Es braucht noch ein paar Mitglieder, um die Tempokurve zu zeichnen.", banner:"Testphase · echte Konten", note:"Testphase: Dein Konto ist echt und deine Daten liegen in Europa (Supabase, Irland). Du kannst sie in deinem Profil herunterladen oder alles löschen.",
    mailStopOk:"Erledigt: Du bekommst keine Erinnerungs-E-Mails mehr. Du kannst sie in Mein Profil wieder einschalten.", mailStopBad:"Dieser Abmeldelink ist nicht gültig. Entferne das Häkchen bei „Mir schreiben, wenn ich nicht mehr vorbeikomme“ in Mein Profil.", refBy:function(n){ return n + " lädt dich zu " + SPORT_BUILD.brand + " ein. Melde dich an, um gemeinsam zu fahren."; }, mailErr:"Das Konto konnte nicht erstellt werden: Die Bestätigungs-E-Mail wurde nicht verschickt. Es liegt nicht an dir, versuche es in ein paar Minuten erneut (deine Angaben bleiben erhalten).", badEmail:"Diese E-Mail-Adresse wird nicht akzeptiert. Bitte prüfe sie.", closed:"Anmeldungen sind derzeit geschlossen.", linkBad:"Dieser Link ist nicht mehr gültig. Fordere einen neuen an.", npMfa:"Dein Konto ist mit Zwei-Faktor-Authentifizierung geschützt: Gib auch den 6-stelligen Code aus deiner App ein, um das Passwort zu ändern.", resetHow:"Öffne den Link aus der E-Mail auf diesem Gerät und in diesem Browser (anderswo funktioniert er nicht). Er ist 1 Stunde gültig. Keine E-Mail? Sieh im Spam-Ordner nach.", resetOther:"Dieser Link wurde in einem anderen Browser geöffnet als dem, in dem du ihn angefordert hast. Fordere hier mit « Passwort vergessen » einen neuen Link an und öffne die E-Mail auf diesem Gerät.", samePwd:"Wähle ein anderes Passwort als das alte.", authErr:"Etwas ist schiefgelaufen. Versuche es gleich noch einmal.", google:"Weiter mit Google", gTitle:"Letzter Schritt", gIntro:"Willkommen! Prüfe Vor- und Nachnamen: Sichtbar sind nur dein Vorname und der Anfangsbuchstabe deines Nachnamens. Deine anderen Google-Daten werden nicht verwendet.", gCancel:"Anmeldung abgebrochen.", gErr:"Die Anmeldung mit Google hat nicht geklappt. Versuche es erneut oder nutze deine E-Mail.", needAcc:"Erstelle ein (kostenloses) Konto oder melde dich an, um das zu tun.", checkMail:function(e){ return "Fast fertig: Wir haben einen Link an " + e + " geschickt. Klicke darauf, um dein Konto zu aktivieren, und melde dich dann an."; },
    confirmed:"Adresse bestätigt. Du kannst dich anmelden.", confirmedIn:"Adresse bestätigt: Du bist angemeldet.", emailChanged:"E-Mail-Adresse aktualisiert.", errLogin:"Falsche E-Mail oder falsches Passwort.", notConfirmed:"Deine Adresse ist noch nicht bestätigt: Klicke auf den Link in der E-Mail.",
    taken:"Mit dieser Adresse gibt es schon ein Konto. Melde dich an.", weak:"Passwort zu schwach: mindestens 8 Zeichen mit Buchstaben und Ziffern.", rate:"Zu viele Versuche. Versuche es in ein paar Minuten erneut.",
    netErr:"Keine Verbindung zum Server. Versuche es gleich noch einmal.", saveErr:"Nicht gespeichert: ", full:"Diese Gruppe ist voll.", gone:"Diese Ausfahrt ist nicht mehr verfügbar.",
    leave:"Ausfahrt verlassen", left:"Du hast die Ausfahrt verlassen.", cancelRide:"Ausfahrt absagen", cancelAsk:"Die Ausfahrt für die ganze Gruppe absagen?", cancelled:"Ausfahrt abgesagt.", yes:"Ja", no:"Nein",
    rdvLab:"Genauer Treffpunkt", rdvPh:"z. B. Parkplatz an der Kirche", adrLab:"Adresse (optional)", adrPh:"Straße, Nummer, Ort", rdvNeed:"Wähle den Startort.",
    lbT:"Bonus für Gruppenleiter", lbBonus:function(a,g,r,f){ return "Hier fehlen Gruppen: " + a + " verfügbar für " + g + " Gruppe(n). Startet deine Ausfahrt mit mindestens " + r + " Teilnehmenden (davon " + f + " außerhalb deiner Favoriten) und ohne Meldung, bekommst du 1 Woche Plus."; }, lbNo:function(a,g){ return "Dieses Zeitfenster hat schon genug Gruppen (" + a + " verfügbar für " + g + "): hier kein Bonus, aber deine Ausfahrt ist willkommen."; }, lbJoin:function(a,g){ return "Wenig Leute in diesem Zeitfenster verfügbar (" + a + " für " + g + " Gruppen). Schließ dich lieber einer bestehenden Gruppe an."; }, lbSee:"Ausfahrten ansehen", lbWon:function(n){ return n + " Woche(n) Plus als Gruppenleiter verdient. Sie werden gutgeschrieben, sobald Plus kostenpflichtig wird (derzeit ist Plus gratis)."; },
    plusFree:"Während der Testphase für alle Mitglieder kostenlos. Keine Zahlung.", emailChange:"Ein Bestätigungslink wurde an deine neue Adresse geschickt.",
    pwdOk:"Passwort geändert.", newPwdT:"Wähle ein neues Passwort", resetSent:"Falls ein Konto mit dieser Adresse existiert, wurde gerade ein Link geschickt.", needEmail:"Gib zuerst deine E-Mail ein.",
    pdOpened:"Spiel eröffnet: Spieler deines Niveaus, die in diesem Zeitfenster frei sind, sehen es zuerst. Den Platz buchst du beim Club.", pdJoined:"Du trittst einem Spiel deines Niveaus in diesem Zeitfenster bei.", pdWait:"Noch nicht genug Spieler deines Niveaus in diesem Zeitfenster. Wir behalten deine Verfügbarkeit: Das Spiel entsteht, sobald ihr zu viert seid.", pdHow:"Die Seite bildet Spiele zu viert mit ähnlichem Niveau (± 1), gleiches Zeitfenster, im Umkreis von 15 km, ohne Spieler, die du meidest. Morgen = Spiele um 09:00 und 10:30, Mittag = 12:00, Nachmittag = 13:30 bis 16:30, Abend = 18:00 bis 21:00. Keine Buchung hier: Den Platz buchst du beim Club.",
    presHere:"War da", presHint:"Entferne den Haken bei allen, die nicht kamen. Nur das Team sieht diese Antworten, als Zahlen, um den Test zu messen; sie zählen nicht für das Vertrauen.",
    reportBtn:"Melden", reportAsk:"Was ist das Problem? (optional, nur das Team liest es)", reported:"Danke. Das Team prüft es, die Person wird nicht benachrichtigt.",
    welcome:"Willkommen", noRides:"Hier ist noch keine Ausfahrt geplant. Starte die erste!", deleted:"Konto und Daten gelöscht.", strava:"Die Strava-Verknüpfung kommt nach der Testphase.",
    critSoon:"Details pro Kriterium anderer Mitglieder folgen, sobald es genug Bewertungen gibt.", photoErr:"Das Foto konnte nicht hochgeladen werden.", loginFirst:"Die Vornamen der Teilnehmer, der genaue Treffpunkt und die Nachrichten der Gruppe sind nach der Anmeldung sichtbar.", qIntro:"Willkommen! Letzter Schritt: dein Vorname, deine Sportarten und deine Gemeinde. Andere Mitglieder sehen nur deinen Vornamen und den Anfangsbuchstaben deines Nachnamens.", qLater:"Kein Problem: Wir fragen beim nächsten Besuch noch einmal nach deinem Vornamen. Bis dahin sehen andere Mitglieder ihn nicht.",
    adm:null}
  };
  function LV(k){ var t = LVT[LANG] || LVT.fr; return t[k] != null ? t[k] : LVT.fr[k]; }

  Object.keys(I18N).forEach(function(l){
    var t = LVT[l] || LVT.fr, h = I18N[l].hello;
    I18N[l].demo = t.banner;
    if (typeof h === "function") I18N[l].hello = function(n){ return n ? h(n) : t.welcome; };
  });
  var LGT = {fr:"Phase de test : les comptes, groupes et messages sont réels. Les fonctions évoluent encore.", nl:"Testfase: accounts, groepen en berichten zijn echt. De functies evolueren nog.",
    en:"Test phase: accounts, groups and messages are real. Features are still evolving.", de:"Testphase: Konten, Gruppen und Nachrichten sind echt. Die Funktionen entwickeln sich noch."};
  Object.keys(LEGAL).forEach(function(l){ var t = LGT[l] || LGT.fr, L = LEGAL[l]; if (L.foot) L.foot.demo = t;
    Object.keys(L).forEach(function(k){ if (Array.isArray(L[k])) L[k] = L[k].map(function(x){ return typeof x === "string" ? x.replace(/(<h3>[^<]*<\/h3>)<p>[^<]*(fictifs|fictief|fictitious|fictional|fiktiv)[^<]*<\/p>/, "$1<p>" + t + "</p>") : x; }); }); });
  Object.keys(ACC).forEach(function(l){ var t = LVT[l] || LVT.fr; ACC[l].demo = t.note; ACC[l].errLogin = t.errLogin; ACC[l].forgotOk = t.resetSent; });

  /* ---------- Villes de départ : celles de la démo + d'autres villes belges (coordonnées approchées) ---------- */
  [["mons","Mons","Bergen","Mons","Mons",50.4542,3.9523],["charleroi","Charleroi","Charleroi","Charleroi","Charleroi",50.4108,4.4446],["laLouviere","La Louvière","La Louvière","La Louvière","La Louvière",50.4797,4.1867],
   ["mouscron","Mouscron","Moeskroen","Mouscron","Mouscron",50.7446,3.2063],["ath","Ath","Aat","Ath","Ath",50.6292,3.7778],["leuze","Leuze-en-Hainaut","Leuze-en-Hainaut","Leuze-en-Hainaut","Leuze-en-Hainaut",50.6000,3.6170],
   ["peruwelz","Péruwelz","Péruwelz","Péruwelz","Péruwelz",50.5090,3.5930],["soignies","Soignies","Zinnik","Soignies","Soignies",50.5794,4.0710],["binche","Binche","Binche","Binche","Binche",50.4110,4.1650],
   ["nivelles","Nivelles","Nijvel","Nivelles","Nivelles",50.5981,4.3285],["waterloo","Waterloo","Waterloo","Waterloo","Waterloo",50.7146,4.3995],["gembloux","Gembloux","Gembloers","Gembloux","Gembloux",50.5610,4.6990],
   ["huy","Huy","Hoei","Huy","Huy",50.5193,5.2394],["andenne","Andenne","Andenne","Andenne","Andenne",50.4880,5.0960],["dinant","Dinant","Dinant","Dinant","Dinant",50.2606,4.9122],["ciney","Ciney","Ciney","Ciney","Ciney",50.2945,5.1000],
   ["marche","Marche-en-Famenne","Marche-en-Famenne","Marche-en-Famenne","Marche-en-Famenne",50.2271,5.3444],["durbuy","Durbuy","Durbuy","Durbuy","Durbuy",50.3530,5.4560],["verviers","Verviers","Verviers","Verviers","Verviers",50.5891,5.8626],
   ["eupen","Eupen","Eupen","Eupen","Eupen",50.6280,6.0360],["malmedy","Malmedy","Malmedy","Malmedy","Malmedy",50.4260,6.0280],["bastogne","Bastogne","Bastenaken","Bastogne","Bastogne",50.0003,5.7158],
   ["libramont","Libramont","Libramont","Libramont","Libramont",49.9200,5.3790],["arlon","Arlon","Aarlen","Arlon","Arlon",49.6833,5.8167],["chimay","Chimay","Chimay","Chimay","Chimay",50.0480,4.3170],
   ["halle","Hal","Halle","Halle","Halle",50.7340,4.2340],["leuven","Louvain","Leuven","Leuven","Löwen",50.8798,4.7005],["mechelen","Malines","Mechelen","Mechelen","Mecheln",51.0259,4.4776],
   ["antwerpen","Anvers","Antwerpen","Antwerp","Antwerpen",51.2194,4.4025],["brugge","Bruges","Brugge","Bruges","Brügge",51.2093,3.2247],["oostende","Ostende","Oostende","Ostend","Ostende",51.2300,2.9200],
   ["kortrijk","Courtrai","Kortrijk","Kortrijk","Kortrijk",50.8280,3.2650],["ieper","Ypres","Ieper","Ypres","Ypern",50.8510,2.8850],["roeselare","Roulers","Roeselare","Roeselare","Roeselare",50.9440,3.1240],
   ["ronse","Renaix","Ronse","Ronse","Ronse",50.7460,3.6000],["geraardsbergen","Grammont","Geraardsbergen","Geraardsbergen","Geraardsbergen",50.7730,3.8820],["aalst","Alost","Aalst","Aalst","Aalst",50.9380,4.0400],
   ["sintniklaas","Saint-Nicolas","Sint-Niklaas","Sint-Niklaas","Sint-Niklaas",51.1650,4.1430],["turnhout","Turnhout","Turnhout","Turnhout","Turnhout",51.3220,4.9440],["hasselt","Hasselt","Hasselt","Hasselt","Hasselt",50.9300,5.3378],
   ["genk","Genk","Genk","Genk","Genk",50.9650,5.5000],["tongeren","Tongres","Tongeren","Tongeren","Tongern",50.7800,5.4640]
  ].forEach(function(c){ if (!LIEUX[c[0]]) LIEUX[c[0]] = {nom:{fr:c[1], nl:c[2], en:c[3], de:c[4]}, rdv:c[1], adr:c[1], lat:c[5], lng:c[6], extra:true}; });
  /* Les villes ajoutées sont aussi proposées pendant la frappe du lieu de départ */
  Object.keys(LIEUX).forEach(function(k){ if (!PBK[k]) { var p = {k:k, lieu:k}; PLACES.push(p); PBK[k] = p; } });

  /* ---------- Dates : la semaine qui commence aujourd'hui, à l'heure de l'appareil du visiteur (sports/monde.js) ---------- */
  function isoToday(){ return SG_TODAY(); }
  function addIso(iso, d){ var x = new Date(iso + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); }
  /* Prochaine date d'un RDV habituel (wd : 0 = dimanche), au jour et à l'heure de son lieu ; le jour même jusqu'à l'heure du départ */
  function rdvNext(r){ var tz = r.tz || "Europe/Brussels", t = SG_WALL(new Date(), tz).jour, d = new Date(t + "T12:00:00Z").getUTCDay(), add = (r.wd - d + 7) % 7;
    if (add === 0 && SG_INST(t, r.h, tz) < new Date()) add = 7; return addIso(t, add); }
  function atMine(iso, hm){ return SG_INST(iso, hm, SG_MYTZ); }   /* jour et heure affichés → instant */
  function rowAt(r){ return SG_INST(r.jour, r.heure, r.tz || SG_TZ(r.lieu)); }   /* ligne de la base (jour et heure du lieu de départ) → instant */
  function rowDay(r){ return SG_WALL(rowAt(r), SG_MYTZ).jour; }
  function endOf(g){ return new Date(atMine(g.jour, g.heure).getTime() + g.duree * 3600e3); }
  var TODAY = isoToday();
  Object.keys(JOURS).forEach(function(k){ delete JOURS[k]; });
  WEEK.length = 0;
  for (var di = 0; di < 7; di++) { var dd = addIso(TODAY, di); JOURS[dd] = dd; WEEK.push(dd); }
  var firstWeekend = WEEK.filter(function(k){ var w = new Date(k + "T12:00:00Z").getUTCDay(); return w === 6 || w === 0; })[0] || WEEK[0];

  /* ---------- Plus de données fictives ---------- */
  GROUPES.length = 0; joined.clear(); favs.clear(); blocked.clear(); dispos.clear(); dispoMeteo.clear();
  Object.keys(formed).forEach(function(k){ delete formed[k]; }); POOL.length = 0; Object.keys(myChat).forEach(function(k){ delete myChat[k]; });
  Object.keys(SENS).forEach(function(k){ delete SENS[k]; }); Object.keys(TRUST_OVR).forEach(function(k){ delete TRUST_OVR[k]; });
  PROFILE.n = 0; PROFILE.rythme = 0; PROFILE.style = 0;
  Object.assign(TRUST, {score:70, crit:[100,100,100,100,100,100,100], lowCrit:-1, lowRide:"", reportDate:TODAY, guide:false, cleanRides:0, excl:-1});
  Object.assign(PAST, {id:"", nom:"", jour:TODAY, membres:[]});
  rated = true;
  function emptySeason(){ var m = [], d = new Date(TODAY + "T12:00:00Z"); d.setUTCDate(1);
    for (var i = 8; i >= 0; i--) { var x = new Date(d); x.setUTCMonth(d.getUTCMonth() - i); m.push([x.toISOString().slice(0, 7), 0, 0]); }
    return {sorties:0, rejoints:0, crees:0, km:0, deniv:0, heures:0, allure:0, croises:0, mois:m, podium:[], records:[{n:0},{n:0},{n:0},{streak:0}], departs:[], velos:[], presence:[0,0]}; }
  Object.assign(SAISON, emptySeason());
  RDVS.length = 0; rdvMine.length = 0;
  GUARDS.length = 0; RALLY.length = 0; CUP.length = 0; MYTOWN[0] = ""; MYTOWN[1] = "–"; MYTOWN[2] = 0;
  SUGG.length = 0; FILLEULS.length = 0;
  strava.state = "off";
  PACE.N = 0;
  ME.prenom = ""; ME.init = ""; plus = false; role = "free";
  demande.jour = firstWeekend;
  try { localStorage.setItem("dg-intro", localStorage.getItem("dg-intro") || ""); } catch(e) {}

  /* ---------- Connexion à la base ---------- */
  var sb = window.supabase.createClient(CFG.url, CFG.key, {auth:{flowType:"pkce", persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
  SG_LV.sb = sb;
  var S = {uid:null, user:null, prof:null, priv:null, acc:null, accJson:"", people:new Map(), byKey:new Map(), past:[], ready:false, snap:null, busy:0, photoUrl:{}, photoPath:{}, admin:null, adminRdv:[], adminClubs:[], form:{rdv:"", adr:""}, seen:{}, mfa:null, friends:new Set()};
  SG_LV.S = S;
  /* Invitations : tes favoris et les membres déjà croisés en sortie (jamais les évités) */
  SG_INVCANDS = function(){ var out = Array.from(favs.keys());
    S.past.concat(GROUPES.filter(function(g){ return joined.has(g.id); })).forEach(function(g){ g.membres.forEach(function(m){ var k = m[0] + " " + m[1]; if (out.indexOf(k) < 0) out.push(k); }); });
    return out.filter(function(k){ return !blocked.has(k) && idOfKey(k) && idOfKey(k) !== S.uid; }); };
  try { S.seen = JSON.parse(localStorage.getItem("sg-live-seen") || "{}"); } catch(e) {}
  /* Parrainage : le code ?ref= est gardé 30 jours sur l'appareil (même si la personne visite d'abord le site ou revient plus tard),
     l'adresse est nettoyée, et l'inscription s'ouvre directement avec « X t'invite… ». */
  function refGet(){ try { var o = JSON.parse(localStorage.getItem("sg-ref") || "null"); if (o && o.c && Date.now() - o.t < 30 * 864e5) return o.c; } catch(e) {} return ""; }
  function refClear(){ try { localStorage.removeItem("sg-ref"); sessionStorage.removeItem("sg-ref"); } catch(e) {} }
  S.refOpen = false;
  (function(){ try { var u = new URL(location.href), r = u.searchParams.get("ref");
    if (r && /^[a-z0-9]{6,12}$/i.test(r)) { localStorage.setItem("sg-ref", JSON.stringify({c:r, t:Date.now()})); S.refOpen = true;
      localStorage.setItem("dg-intro", "1"); /* l'intro viendra juste après l'inscription */
      u.searchParams.delete("ref"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  } catch(e) {} })();
  /* « Ne plus recevoir ces e-mails » (lien des relances par e-mail) : le jeton suffit, sans se connecter ; l'adresse est nettoyée */
  (function(){ try { var u = new URL(location.href), t = u.searchParams.get("stop");
    if (t === null) return;
    u.searchParams.delete("stop"); history.replaceState(null, "", u.pathname + u.search + u.hash);
    var say = function(ok){ setTimeout(function(){ toast(LV(ok ? "mailStopOk" : "mailStopBad")); }, 600); };
    if (!/^[0-9a-f]{64}$/.test(t)) { say(false); return; }
    sb.rpc("sg_mail_stop", {p_token:t}).then(function(res){ say(!!(res && !res.error && res.data));
      if (res && res.data && S.priv && S.priv.settings) { S.priv.settings.mailBack = false; if (S.acc) S.acc.mailBack = false; } }, function(){ say(false); });
  } catch(e) {} })();
  S.refName = "";
  if (refGet()) sb.rpc("sg_ref_name", {p_code:refGet()}).then(function(res){ S.refName = (res && res.data) || ""; var el = document.getElementById("sglegal"); if (el && !el.hidden) refBanner(el); });
  function refBanner(el){
    if (!S.refName || S.uid || !el || !el.querySelector("#a-email") || el.querySelector(".sg-refby")) return;
    var p = document.createElement("p"); p.className = "sga-ok sg-refby"; p.textContent = LV("refBy")(S.refName);
    var st = el.querySelector(".sga-step, .sgq-ctx, .sga-f"); if (st) st.parentNode.insertBefore(p, st); }
  SG_LV.refBanner = refBanner;

  /* Action réservée aux membres : inscription courte (sports/visiteur.js), le choix déjà fait (ride) est gardé */
  function askAccount(ride){ if (typeof SG_QUICK === "function") SG_QUICK(ride ? {ride:ride} : null); else { toast(LV("needAcc")); SG_SIGNUP(1); } }
  SG_LV.askAccount = askAccount;
  function isUuid(x){ return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x)); }
  function chk(res){ if (res && res.error) throw res.error; return res ? res.data : null; }
  function errText(e){ var m = (e && (e.message || e.error_description)) || ""; if (/fetch|network|Failed/i.test(m)) return LV("netErr");
    if (/complet/i.test(m)) return LV("full"); if (/indisponible|partie|hors de la p/i.test(m)) return LV("gone"); return LV("saveErr") + m; }
  function fail(e){ console.warn("SportsGroup", e); toast(errText(e)); S.sig = null; reload(); }
  /* Actualisation automatique : on ne redessine la page que si les données ont changé (évite les sautillements) */
  function same(o){ var sig = JSON.stringify(o, function(k, v){ return v instanceof Set ? Array.from(v) : v; }) + "|" + S.uid + "|" + LANG;
    if (S.ready && sig === S.sig && !S.busy) return true; S.sig = sig; return false; }
  function typing(){ var a = document.activeElement; return a && a.matches && a.matches("input, textarea, select") && a.closest("#main, #sglegal"); }
  function soft(){ if (typing()) { S.dirty = true; return; } rerender(); }
  document.addEventListener("focusout", function(){ if (S.dirty) setTimeout(function(){ if (S.dirty && !typing()) { S.dirty = false; rerender(); } }, 50); });

  /* ---------- Personnes ---------- */
  function cibleOf(p, sport){ var c = p && p.cibles ? +p.cibles[sport || SPORT_KEY] : NaN; return isFinite(c) && c > 0 ? c : (demande.allure || 25); }
  function addPeople(rows){
    rows.slice().sort(function(a, b){ return a.created_at < b.created_at ? -1 : 1; }).forEach(function(p){
      var old = S.people.get(p.id); if (old) { Object.assign(old, p); return; }
      var init = p.initiale || "", k = p.prenom + " " + init, n = 2;
      while (S.byKey.has(k) && S.byKey.get(k) !== p.id) { k = p.prenom + " " + init + n; n++; }
      p.key = k; p.init = k.slice(p.prenom.length + 1); p.n = 0; p.lvl = 0;
      S.people.set(p.id, p); S.byKey.set(k, p.id);
    });
  }
  function personArr(id, sport){ var p = S.people.get(id); return p ? [p.prenom, p.init, cibleOf(p, sport), p.n || 0, id] : null; }
  function keyOf(id){ var p = S.people.get(id); return p ? p.key : null; }
  function idOfKey(k){ return S.byKey.get(k) || null; }

  /* ---------- Sorties : ligne de la base → objet de la démo ---------- */
  var RIDE_COLS = "id,sport,leader,vis,nom,lieu,rdv,adr,lat,lng,jour,heure,duree,allure,max,velo,nerv,deniv,meteo,virtuel,org,mods,fav_first,slot,cancelled,created_at,route,support,event_id,orphan_since,edited_at,edit_fields,open_start,tag_path,prev_ride,tz,pays,ville";
  /* Visiteur sans compte (19/12/2026) : la base ne lui donne que ces colonnes (droits par colonne, supabase/schema.sql).
     Ni chef de file, ni point de rendez-vous exact, ni adresse, ni coordonnées, ni parcours : seulement la commune. */
  var RIDE_COLS_ANON = "id,sport,vis,nom,lieu,jour,heure,duree,allure,max,velo,nerv,deniv,meteo,virtuel,org,mods,fav_first,slot,cancelled,created_at,support,event_id,orphan_since,edited_at,edit_fields,open_start,tz,pays,ville";
  function rideCols(){ return S.uid ? RIDE_COLS : RIDE_COLS_ANON; }
  /* Le site peut être en ligne quelques minutes avant la mise à jour de la base : sans les nouvelles colonnes, on lit comme avant */
  function noTz(e){ return !S.oldDb && e && /starts_at|\btz\b|\bpays\b|\bville\b/.test(String(e.message || "")); }
  function oldDb(){ S.oldDb = true; RIDE_COLS = RIDE_COLS.replace(",tz,pays,ville", ""); RIDE_COLS_ANON = RIDE_COLS_ANON.replace(",tz,pays,ville", ""); }
  function toG(r, members){
    var leader = S.people.get(r.leader), me = S.uid;
    var others = members.filter(function(id){ return id !== me; });
    others.sort(function(a, b){ return a === r.leader ? -1 : b === r.leader ? 1 : 0; });
    var at = rowAt(r), w = SG_WALL(at, SG_MYTZ);   /* jour, heure : chez le visiteur ; jourL, heureL : au lieu de départ */
    var g = {id:r.id, lieu:LIEUX[r.lieu] ? r.lieu : Object.keys(LIEUX)[0], at:at.getTime(), jour:w.jour, heure:w.heure, jourL:r.jour, heureL:String(r.heure).slice(0, 5), tz:r.tz || SG_TZ(r.lieu), duree:+r.duree, allure:+r.allure, max:r.max,
      velo:r.velo, deniv:r.deniv || 0, temp:"", nerv:r.nerv, meteo:!!r.meteo, virtuel:r.virtuel || null, org:r.org || null, favFirst:r.fav_first,
      leaderMe:!!me && r.leader === me, leader:r.leader, slot:r.slot, rdv:r.rdv || "", adr:r.adr || "", lat:r.lat, lng:r.lng,
      membres:others.map(function(id){ return personArr(id, r.sport); }).filter(Boolean), msgs:[], live:true, route:r.route || null, support:r.support || [], event_id:r.event_id || null, tagPath:r.tag_path || null, prevRide:r.prev_ride || null};
    if (r.slot == null) g.mods = (r.mods || []).slice();
    g.vis = r.vis || 0;
    /* Chef de file parti (personne n'a encore repris) ; dernière correction après qu'un membre a rejoint */
    g.openStart = !!r.open_start; g.orphan = !!r.orphan_since; g.oldLeader = g.orphan ? r.leader : null; if (g.orphan) g.leaderMe = false;
    g.editedAt = r.edited_at || null; g.editFields = r.edit_fields || []; g.keep = []; g.late = [];
    var lp = leader ? leader.prenom : "";
    g.nom = r.nom ? r.nom : r.slot != null ? function(){ return T("formedName")(jour(g.jour), T("slots")[g.slot].toLowerCase()); } : function(){ return lp ? T("newGroupName")(lp, lieu(g.lieu)) : lieu(g.lieu); };
    return g;
  }

  /* ---------- Chargement ---------- */
  var loading = null;
  SG_LV.reload = function(){ return reload(); };
  function reload(){ S.faces = {}; if (loading) { loading.again = true; return loading; } loading = load().catch(function(e){ if (noTz(e)) { oldDb(); return load(); } throw e; }).catch(function(e){ console.warn("SportsGroup", e); toast(LV("netErr")); })
    .then(function(){ var a = loading && loading.again; loading = null; if (a) return reload(); }); return loading; }

  async function load(){
    TODAY = isoToday();
    /* Réglage des fonctions (sports/flags.js) : état choisi par l'admin, lisible par tous */
    sb.from("app_settings").select("value").eq("key", "features").maybeSingle().then(function(fz){
      if (fz && !fz.error && SG_FLAGS_APPLY(fz.data ? fz.data.value : {})) rerender(); });
    loadEvents();
    var end = addIso(TODAY, 6), sport = SPORT_KEY;
    var ridesQ = sb.from("rides").select(rideCols()).eq("sport", sport).eq("cancelled", false);
    /* La semaine du visiteur, d'après l'instant du départ (UTC) */
    ridesQ = S.oldDb ? ridesQ.gte("jour", TODAY).lte("jour", end).order("jour").order("heure")
      : ridesQ.gte("starts_at", atMine(TODAY, "00:00").toISOString()).lt("starts_at", atMine(addIso(end, 1), "00:00").toISOString()).order("starts_at");
    var rdvQ = sb.from("rdv_spots").select("*").eq("sport", sport).order("created_at");
    var out = {};
    if (!S.uid) {
      var res = await Promise.all([ridesQ, rdvQ, sb.rpc("sg_rdv_counts", {p_sport:sport})]);
      var rides = chk(res[0]) || [], rdv = chk(res[1]) || [];
      var cnt = rides.length ? chk(await sb.rpc("sg_ride_counts", {p_ids:rides.map(function(r){ return r.id; })})) || [] : [];
      var cm = {}; cnt.forEach(function(c){ cm[c.ride_id] = c.n; });
      var ao = {rides:rides, past:[], members:{}, rdv:rdv, anonCounts:cm, rcounts:chk(res[2]) || []};
      if (!same(ao)) apply(ao);
      if (S.refOpen) { S.refOpen = false; setTimeout(function(){ var it = document.getElementById("intro"); if (it) it.hidden = true; if (!S.uid) askAccount(); }, 300); }
      return;
    }
    var uid = S.uid;
    /* Visite du jour (relance par e-mail des comptes endormis, 16/12/2026) : une écriture par jour au plus */
    if (S.seenDay !== TODAY) { S.seenDay = TODAY; sb.rpc("sg_seen").then(function(){}, function(){}); }
    var first = await Promise.all([
      ridesQ, rdvQ,
      sb.from("ride_members").select("ride_id").eq("user_id", uid),
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("private_profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("lists").select("target,kind,alert").eq("owner", uid),
      sb.from("dispos").select("jour,slot,meteo").eq("user_id", uid).eq("sport", sport).gte("jour", TODAY),
      sb.from("reviews").select("ride_id").eq("author", uid),
      sb.rpc("sg_my_trust"), SG_ON("allures") ? sb.rpc("sg_pace_hist", {p_sport:sport}) : {data:[]}, SG_ON("competition") ? sb.rpc("sg_challenges", {p_sport:sport}) : {data:{}}, SG_ON("parrainage") ? sb.rpc("sg_my_referrals") : {data:[]},
      sb.from("rdv_responses").select("rdv_id,jour,resp,split").eq("user_id", uid).gte("jour", addIso(TODAY, -1)), sb.rpc("sg_rdv_counts", {p_sport:sport}),
      SG_ON("plus") ? sb.from("plus_credits").select("weeks,reason,created_at").eq("user_id", uid) : {data:[]}, SG_ON("plus") ? sb.from("app_settings").select("value").eq("key", "leader_bonus").maybeSingle() : {data:null},
      SG_ON("invitations") ? sb.from("ride_invites").select("ride_id,declined").eq("user_id", uid) : {data:[]}, sb.rpc("sg_my_friends")
    ]);
    out.myInv = first[16] && !first[16].error ? first[16].data || [] : [];
    out.friends = (first[17] && !first[17].error ? first[17].data || [] : []).map(function(x){ return x && typeof x === "object" ? x.id : x; }).filter(Boolean);
    var rides = chk(first[0]) || [], rdv = chk(first[1]) || [], mineIds = (chk(first[2]) || []).map(function(x){ return x.ride_id; });
    out.prof = chk(first[3]); out.priv = chk(first[4]); out.lists = chk(first[5]) || []; out.dispos = chk(first[6]) || [];
    out.reviewed = new Set((chk(first[7]) || []).map(function(x){ return x.ride_id; }));
    out.trust = chk(first[8]); out.pace = chk(first[9]) || []; out.chal = chk(first[10]) || {}; out.refs = chk(first[11]) || [];
    out.rresp = chk(first[12]) || []; out.rcounts = chk(first[13]) || [];
    out.credits = first[14] && !first[14].error ? first[14].data || [] : []; S.lb = first[15] && first[15].data ? first[15].data.value : S.lb; S.credits = out.credits;
    if (!out.prof) { /* compte sans profil (profil effacé) : on repart de zéro */ await sb.auth.signOut(); return; }
    var upIds = rides.map(function(r){ return r.id; });
    var since = addIso(TODAY, -365);
    var pastIds = mineIds.filter(function(id){ return upIds.indexOf(id) < 0; });
    var past = pastIds.length ? chk(await sb.from("rides").select(RIDE_COLS).in("id", pastIds).gte("jour", since).lte("jour", end).eq("cancelled", false).order("jour", {ascending:false})) || [] : [];
    past = past.filter(function(r){ return rowDay(r) <= TODAY; });
    /* Sorties d'aujourd'hui déjà terminées : elles comptent aussi (story 1 h après, carnet, avis), même si elles viennent de la liste « à venir » */
    rides.forEach(function(r){ if (rowDay(r) <= TODAY && mineIds.indexOf(r.id) >= 0 && rowAt(r).getTime() + r.duree * 3600e3 < Date.now()
      && !past.some(function(x){ return x.id === r.id; })) past.unshift(r); });
    var allIds = upIds.concat(past.map(function(r){ return r.id; }));
    var leadIds = rides.filter(function(r){ return r.leader === uid && !r.orphan_since; }).map(function(r){ return r.id; });
    var mineUp = rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0; }).map(function(r){ return r.id; });
    var second = await Promise.all([
      allIds.length ? sb.from("ride_members").select("ride_id,user_id,created_at").in("ride_id", allIds) : {data:[]},
      upIds.length ? sb.rpc("sg_hidden_rides", {p_ids:upIds}) : {data:[]},
      rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0; }).length ? sb.from("messages").select("id,ride_id,user_id,body,created_at").in("ride_id", rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0; }).map(function(r){ return r.id; })).order("created_at") : {data:[]},
      upIds.length ? sb.from("ride_maybe").select("ride_id,user_id").in("ride_id", upIds) : {data:[]},
      leadIds.length && SG_ON("invitations") ? sb.from("ride_invites").select("ride_id,user_id,declined").in("ride_id", leadIds) : {data:[]},
      mineUp.length ? sb.from("ride_keep").select("ride_id,user_id").in("ride_id", mineUp) : {data:[]},
      mineUp.length ? sb.from("ride_late").select("ride_id,user_id,minutes,created_at").in("ride_id", mineUp) : {data:[]}
    ]);
    out.keep = (second[5] && !second[5].error && second[5].data) || []; out.late = (second[6] && !second[6].error && second[6].data) || [];
    var mem = chk(second[0]) || [], hidden = new Set(chk(second[1]) || []), msgs = chk(second[2]) || [];
    out.maybe = chk(second[3]) || []; out.invites = chk(second[4]) || [];
    var members = {}; mem.forEach(function(m){ (members[m.ride_id] = members[m.ride_id] || []).push(m); });
    var pids = new Set([uid]); mem.forEach(function(m){ pids.add(m.user_id); }); out.lists.forEach(function(l){ pids.add(l.target); }); msgs.forEach(function(m){ pids.add(m.user_id); });
    out.invites.forEach(function(i){ pids.add(i.user_id); });
    rides.forEach(function(r){ pids.add(r.leader); });
    var ids = Array.from(pids);
    var third = await Promise.all([
      sb.from("profiles").select("id,prenom,initiale,sports,cibles,region,photo_path,photo_vis,jersey,story_ok,padel,created_at").in("id", ids),
      sb.rpc("sg_member_stats", {p_ids:ids})
    ]);
    addPeople(chk(third[0]) || []);
    (chk(third[1]) || []).forEach(function(s){ var p = S.people.get(s.id); if (p) { p.n = s.n_rides; p.lvl = s.lvl; } });
    S.adm2fa = false;
    if (out.prof.is_admin) try {
      var adm = await Promise.all([sb.rpc("sg_admin_stats"), sb.from("rdv_spots").select("*").eq("approved", false).order("created_at"),
        sb.from("rides").select(RIDE_COLS).not("org", "is", null).gte("jour", TODAY).eq("cancelled", false)]);
      var lbc = SG_ON("plus") ? await sb.from("plus_credits").select("weeks,created_at") : null; S.adminCredits = (lbc && lbc.data) || [];
      S.admin = chk(adm[0]); S.adminRdv = chk(adm[1]) || []; S.adminClubs = (chk(adm[2]) || []).filter(function(r){ return r.org && !r.org.verified; });
    } catch (e) {
      /* Double authentification obligatoire pour l'équipe (08/12/2026) : sans le code, la base refuse les droits d'admin */
      if (!/insufficient_privilege|42501|Réservé/i.test(((e && e.code) || "") + " " + ((e && e.message) || ""))) throw e;
      S.admin = null; S.adm2fa = true;
    }
    out.rides = rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0 || (!hidden.has(r.id) && rowAt(r) > new Date()); });
    out.past = past; out.members = members; out.msgs = msgs; out.rdv = rdv; out.mine = new Set(mineIds);
    S.prof = out.prof; S.priv = out.priv;
    if (same([out, S.lb, S.adminCredits, S.admin, S.adminRdv, S.adminClubs, Array.from(S.people.values()).map(function(p){ return [p.id, p.n, p.lvl, p.photo_path, p.prenom, p.jersey, p.story_ok, p.padel]; })])) { loadPhotos(); return; }
    apply(out);
    loadPhotos();
    if (S.prof.is_admin) loadAdminExtra();
    if (needsOnboard()) setTimeout(onboardPanel, 300);
    else introOnce();
  }
  /* Nouveau membre : la présentation du site s'enchaîne juste après l'inscription (une fois par compte et par appareil) */
  function introOnce(){
    if (!S.prof || Date.now() - new Date(S.prof.created_at) > 3 * 864e5) return;
    var key = "sg-intro-" + S.uid; try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch(e) { return; }
    setTimeout(function(){ var lg = document.getElementById("sglegal"), it = document.getElementById("intro");
      if (it && it.hidden && (!lg || lg.hidden) && typeof showIntro === "function") showIntro(0); }, 900);
  }

  function slotRefresh(){
    if (!S.uid) return Promise.resolve();
    var L = LIEUX[demande.lieu] || LIEUX[Object.keys(LIEUX)[0]];
    return sb.rpc("sg_slot_counts", {p_sport:SPORT_KEY, p_lat:L.lat, p_lng:L.lng, p_from:WEEK[0], p_to:WEEK[WEEK.length - 1]}).then(function(res){
      var rows = chk(res) || [], m = {}; rows.forEach(function(r){ m[r.jour + "|" + r.slot] = r.n; });
      var ch = JSON.stringify(m) !== JSON.stringify(SG_LV.slots); SG_LV.slots = m; if (ch) soft();
    }).catch(function(e){ console.warn(e); });
  }

  function apply(o){
    var uid = S.uid;
    // Moi
    if (uid && S.prof) {
      ME.prenom = S.prof.prenom; ME.init = S.prof.initiale || ""; ME.cible = cibleOf(S.prof);
      plus = true; role = S.prof.is_admin ? "admin" : "plus";
      S.acc = toAcc(); SG_MI = S.acc.units === "mi"; S.accJson = JSON.stringify(S.acc);
      if (S.prof.region && LIEUX[S.prof.region] && !S.lieuSet) { demande.lieu = S.prof.region; S.lieuSet = true; }
      demande.allure = demande.allure || ME.cible;
    } else { ME.prenom = ""; ME.init = ""; plus = false; role = "free"; SG_MI = false; S.acc = null; S.accJson = ""; }
    // Sorties de la semaine
    GROUPES.length = 0; joined.clear();
    (o.rides || []).forEach(function(r){
      var ms = (o.members[r.id] || []).map(function(m){ return m.user_id; });
      var g = toG(r, ms);
      if (!uid) g.nAnon = (o.anonCounts || {})[r.id] || 0;
      if (uid && ms.indexOf(uid) >= 0) joined.add(r.id);
      GROUPES.push(g);
    });
    // Peut-être (les autres ; le mien est dans gMaybe) et invités (vus seulement par le chef de file)
    gMaybe.clear();
    (o.maybe || []).forEach(function(m){ var g = GROUPES.find(function(x){ return x.id === m.ride_id; }); if (!g) return;
      if (m.user_id === uid) gMaybe.add(g.id); else g.nMaybe = (g.nMaybe || 0) + 1; });
    GROUPES.forEach(function(g){
      if (!g.leaderMe || g.vis !== 1) return;
      var inv = (o.invites || []).filter(function(i){ return i.ride_id === g.id && keyOf(i.user_id); });
      var mem = (o.members[g.id] || []).map(function(m){ return m.user_id; }), mb = (o.maybe || []).filter(function(m){ return m.ride_id === g.id; }).map(function(m){ return m.user_id; });
      var st = function(i){ return mem.indexOf(i.user_id) >= 0 ? 0 : mb.indexOf(i.user_id) >= 0 ? 1 : i.declined ? 2 : 3; };
      inv.sort(function(a, b){ return st(a) - st(b); });
      g.invite = inv.map(function(i){ return keyOf(i.user_id); }); g.invSt = inv.map(st);
    });
    // Invitations : celles que j'ai envoyées (toutes mes sorties), celles que j'ai reçues ; mes amis (favoris réciproques)
    GROUPES.forEach(function(g){ g.invIds = (o.invites || []).filter(function(i){ return i.ride_id === g.id; }).map(function(i){ return i.user_id; });
      g.invitedMe = (o.myInv || []).some(function(i){ return i.ride_id === g.id && !i.declined; }); });
    S.friends = new Set(o.friends || []);
    // Messages
    (o.msgs || []).forEach(function(m){ var g = GROUPES.find(function(x){ return x.id === m.ride_id; }); if (!g) return;
      g.msgs.push([m.user_id === uid ? ME.prenom : msgName(m.user_id), m.body, m.created_at, m.user_id]); });
    // « Je maintiens » et retards annoncés (groupes dont je fais partie)
    (o.keep || []).forEach(function(k){ var g = GROUPES.find(function(x){ return x.id === k.ride_id; }); if (g) g.keep.push(k.user_id); });
    (o.late || []).forEach(function(k){ var g = GROUPES.find(function(x){ return x.id === k.ride_id; }); if (g) g.late.push(k); });
    // Sorties passées (stats, avis)
    S.past = (o.past || []).map(function(r){ var g = toG(r, (o.members[r.id] || []).map(function(m){ return m.user_id; })); g.reviewed = o.reviewed && o.reviewed.has(r.id); return g; })
      .filter(function(g){ return endOf(g) < new Date(); });
    season();
    // À évaluer : la dernière sortie terminée (14 jours max) avec d'autres membres et pas encore évaluée
    var toRate = S.past.filter(function(g){ return !g.reviewed && g.membres.length && endOf(g) > new Date(Date.now() - 14 * 864e5); })[0];
    if (toRate) { Object.assign(PAST, {id:toRate.id, nom:gname(toRate), jour:toRate.jour, membres:toRate.membres.slice()}); rated = false; }
    else { Object.assign(PAST, {id:"", nom:"", jour:TODAY, membres:[]}); rated = true; }
    Object.keys(rateState).forEach(function(k){ delete rateState[k]; });
    Object.keys(myChat).forEach(function(k){ delete myChat[k]; });
    // Listes
    favs.clear(); blocked.clear();
    (o.lists || []).forEach(function(l){ var k = keyOf(l.target); if (!k) return; if (l.kind === "fav") favs.set(k, !!l.alert); else blocked.add(k); });
    // Dispos
    dispos.clear(); dispoMeteo.clear();
    (o.dispos || []).forEach(function(d){ if (WEEK.indexOf(d.jour) < 0) return; dispos.add(d.jour + "|" + d.slot); if (d.meteo) dispoMeteo.add(d.jour); });
    Object.keys(formed).forEach(function(k){ delete formed[k]; });
    GROUPES.forEach(function(g){ if (g.slot != null && joined.has(g.id)) formed[g.jour + "|" + g.slot] = g.id; });
    // Confiance
    if (o.trust) { Object.assign(TRUST, {score:o.trust.score, crit:o.trust.crit || TRUST.crit, lowCrit:o.trust.lowCrit, lowRide:o.trust.lowRide || "", reportDate:o.trust.reportDate || TODAY, guide:!!o.trust.guide, cleanRides:o.trust.cleanRides, lateLeave:o.trust.lateLeave || 0, lateArr:o.trust.lateArr || 0}); TRUST.n = o.trust.n; }
    else Object.assign(TRUST, {score:70, crit:[100,100,100,100,100,100,100], lowCrit:-1, guide:false, cleanRides:0});
    Object.keys(TRUST_OVR).forEach(function(k){ delete TRUST_OVR[k]; });
    S.people.forEach(function(p){ TRUST_OVR[p.key] = p.lvl || 0; });
    // Allures des membres (courbe)
    PACE.hist = (o.pace || []).map(function(x){ return [x.v, x.n]; });
    PACE.N = PACE.hist.reduce(function(a, b){ return a + b[1]; }, 0);
    // Défis
    RALLY.length = 0; ((o.chal && o.chal.rally) || []).forEach(function(x){ RALLY.push([x.k, x.pts]); });
    var cup = ((o.chal && o.chal.cup) || []).filter(function(x){ return LIEUX[x.l]; });
    CUP.length = 0; cup.slice(0, 5).forEach(function(x){ CUP.push([x.l, x.km]); });
    var reg = S.prof && S.prof.region, ri = cup.map(function(x){ return x.l; }).indexOf(reg);
    MYTOWN[0] = reg && LIEUX[reg] ? lieu(reg) : ""; MYTOWN[1] = ri >= 0 ? ri + 1 : "–"; MYTOWN[2] = ri >= 0 ? cup[ri].km : 0;
    // Parrainage
    FILLEULS.length = 0; (o.refs || []).forEach(function(f){ FILLEULS.push([f.prenom, f.initiale || "", f.n]); });
    if (S.prof) REFLINK = location.host + location.pathname.replace(/index\.html$/, "") + "?ref=" + S.prof.ref_code;
    // RDV habituels
    RDVS.length = 0; rdvMine.length = 0;
    (o.rdv || []).forEach(function(r){
      var x = {id:r.id, ville:r.ville, spot:r.spot, wd:r.wd, h:String(r.h).slice(0, 5), saison:r.saison, allure:r.allure ? +r.allure : 0, rep:1,
        last:Math.max(1, Math.round((Date.now() - new Date(r.created_at)) / 864e5)), going:0, lat:r.lat, lng:r.lng, tz:r.tz || "Europe/Brussels", pending:!r.approved};
      if (r.approved) RDVS.push(x); else if (r.author === uid) rdvMine.push(x);
    });
    // Réponses aux RDV pour leur prochaine date : les miennes (rdvResp, rdvSplit) et celles des autres (jauge)
    rdvResp.clear(); rdvSplit.clear();
    RDVS.forEach(function(x){
      var j = rdvNext(x), c = (o.rcounts || []).filter(function(k){ return k.rdv_id === x.id && k.jour === j; })[0];
      x.jour = j; x.going = c ? c.yes : 0; x.maybe = c ? c.maybe : 0; x.splitN = c ? [c.a, c.b] : [0, 0];
      var mine = (o.rresp || []).filter(function(k){ return k.rdv_id === x.id && k.jour === j; })[0];
      if (mine) { rdvResp.set(x.id, mine.resp); if (mine.split != null) rdvSplit.set(x.id, mine.split); }
    });
    // Suggestions : membres croisés le plus souvent, pas encore dans tes listes
    SUGG.length = 0;
    var cnt = {}; S.past.forEach(function(g){ g.membres.forEach(function(m){ var k = m[0] + " " + m[1]; cnt[k] = (cnt[k] || 0) + 1; }); });
    Object.keys(cnt).filter(function(k){ return !favs.has(k) && !blocked.has(k); }).sort(function(a, b){ return cnt[b] - cnt[a]; }).slice(0, 3).forEach(function(k){
      var id = idOfKey(k), arr = personArr(id); if (arr) SUGG.push([arr, (function(n){ return function(){ return T("common")(n); }; })(cnt[k])]); });
    S.ready = true; S.snap = snap();
    slotRefresh();
    soft();
  }
  function msgName(id){ var p = S.people.get(id); if (!p) return "?"; return p.prenom === ME.prenom ? p.key : p.prenom; }

  /* Stats de la saison à partir de tes vraies sorties. Seulement des chiffres sûrs (Martin, 08/12/2026) : plus de km,
     d'heures ni de vitesse estimés (vitesse théorique × durée prévue). Une sortie compte si au moins un autre membre y était,
     comme dans la base (sg_member_counts) : groupes rejoints, groupes créés (tu étais chef de file), partenaires différents. */
  function season(){
    var S0 = emptySeason(), P = (S.past || []).filter(function(g){ return g.membres.length; });
    if (!P.length) { Object.assign(SAISON, S0); return; }
    var mates = {}, dep = {}, vel = {}, wk = {};
    S0.sorties = P.length;
    P.forEach(function(g){
      if (g.leader === S.uid) S0.crees++; else S0.rejoints++;
      var m = S0.mois.find(function(x){ return x[0] === g.jour.slice(0, 7); }); if (m) m[2] += 1;
      g.membres.forEach(function(x){ var k = x[0] + " " + x[1]; mates[k] = (mates[k] || 0) + 1; });
      if (!isVirt(g)) dep[g.lieu] = (dep[g.lieu] || 0) + 1; vel[g.velo] = (vel[g.velo] || 0) + 1;
      var d = new Date(g.jour + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); var w = d.toISOString().slice(0, 10); wk[w] = (wk[w] || 0) + 1;
    });
    S0.croises = Object.keys(mates).length;
    S0.podium = Object.keys(mates).sort(function(a, b){ return mates[b] - mates[a]; }).slice(0, 8).map(function(k){ return [k, mates[k]]; });
    S0.departs = Object.keys(dep).sort(function(a, b){ return dep[b] - dep[a]; }).slice(0, 3).map(function(k){ return [k, dep[k]]; });
    S0.velos = Object.keys(vel).filter(function(k){ return T("bikes")[k]; }).sort(function(a, b){ return vel[b] - vel[a]; }).map(function(k){ return [k, vel[k]]; });
    var big = P.slice().sort(function(a, b){ return b.membres.length - a.membres.length; })[0];
    var bm = S0.mois.slice().sort(function(a, b){ return b[2] - a[2]; })[0];
    var bw = Object.keys(wk).sort(function(a, b){ return wk[b] - wk[a] || (a < b ? 1 : -1); })[0];
    var streak = 0, cur = new Date(TODAY + "T12:00:00Z"); cur.setUTCDate(cur.getUTCDate() - (cur.getUTCDay() + 6) % 7);
    if (!wk[cur.toISOString().slice(0, 10)]) cur.setUTCDate(cur.getUTCDate() - 7);
    while (wk[cur.toISOString().slice(0, 10)]) { streak++; cur.setUTCDate(cur.getUTCDate() - 7); }
    S0.records = [{n:big.membres.length + 1, g:gname(big), d:big.jour}, {n:bm[2], m:bm[0]}, {n:wk[bw], w:bw}, {streak:streak}];
    S0.presence = [P.length, P.length];
    Object.assign(SAISON, S0);
  }

  /* Courbe des allures : vraies allures cibles des membres (lissées) au lieu de la loi normale de la démo */
  var _paceDist = paceDist;
  paceDist = function(f){
    var H = PACE.hist || [], n = PACE.N || 0;
    if (!n) { var D0 = _paceDist(f); D0.n = 0; D0.cdf = function(){ return 0; }; D0.bins = D0.bins.map(function(b){ return [b[0], 0]; }); return D0; }
    var m = H.reduce(function(a, b){ return a + b[0] * b[1]; }, 0) / n, sd = Math.max(1.5, Math.sqrt(H.reduce(function(a, b){ return a + b[1] * Math.pow(b[0] - m, 2); }, 0) / n));
    var bins = []; for (var v = 12; v <= SG_PACE_HI; v++) { var c = H.filter(function(b){ return b[0] === v; })[0]; bins.push([v, c ? c[1] : 0]); }
    var cdf = function(x){ return H.filter(function(b){ return b[0] <= x; }).reduce(function(a, b){ return a + b[1]; }, 0) / n; };
    return {m:m, sd:sd, n:n, cdf:cdf, bins:bins};
  };

  /* ---------- Compte : le format de la démo, rempli depuis la base ---------- */
  function toAcc(){
    var p = S.prof, v = S.priv || {}, st = v.settings || {};
    var a = {prenom:p.prenom, nom:v.nom || "", email:(S.user && S.user.email) || "", news:!!st.news, strava:false, sports:(p.sports || []).filter(function(k){ return SPORTS[k]; }),
      levels:p.levels || {}, region:p.region, lang:p.lang, units:st.units === "mi" ? "mi" : "km", refs:st.refs || {}, refVis:st.refVis || 0, agenda:st.agendaFriends === true ? 0 : 1, suggest:st.suggest !== false,
      notifMail:!!st.notifMail, mailBack:st.mailBack === true, notifPush:st.notifPush !== false, notifFav:st.notifFav !== false, notifMsg:st.notifMsg !== false, notifRemind:st.notifRemind !== false, notifMatch:st.notifMatch !== false, notifLead:st.notifLead !== false, notifNudge:[0,1,2].indexOf(+st.notifNudge) >= 0 && st.notifNudge != null ? +st.notifNudge : 1, leadCall:st.leadCall !== false, findable:st.findable !== false, look:typeof st.look === "string" ? st.look : "", created:String(p.created_at).slice(0, 10)};
    if (!a.sports.length) a.sports = [SPORT_KEY];
    if (p.photo_path) a.photo = {src:S.photoUrl[S.uid] || "", vis:p.photo_vis, consent:true, path:p.photo_path};
    return a;
  }
  SG_LOAD = function(){ return S.acc ? JSON.parse(JSON.stringify(S.acc)) : null; };
  SG_LOGGED = function(){ return !!S.uid && !!S.acc; };
  SG_SET_SESSION = function(){};
  SG_APPLY_ME = function(){ SG_MI = !!S.acc && S.acc.units === "mi"; if (S.acc) { ME.prenom = S.acc.prenom; ME.init = S.prof ? S.prof.initiale || "" : ""; } else { ME.prenom = ""; ME.init = ""; } };
  SG_STORE = function(a){
    if (!a || !S.uid) return;
    var before = JSON.parse(S.accJson || "{}");
    S.acc = JSON.parse(JSON.stringify(a)); SG_MI = a.units === "mi"; S.accJson = JSON.stringify(S.acc);
    ME.prenom = a.prenom;
    var jobs = [];
    var prof = {prenom:a.prenom, sports:a.sports, levels:a.levels, region:a.region, lang:a.lang};
    if (JSON.stringify(prof) !== JSON.stringify({prenom:before.prenom, sports:before.sports, levels:before.levels, region:before.region, lang:before.lang}))
      jobs.push(sb.from("profiles").update(prof).eq("id", S.uid).then(chk));
    /* On garde les autres réglages (preuve d'acceptation, intro…) ; « Mon agenda » : 0 = mes amis (favoris réciproques), 1 = personne */
    var st = Object.assign({}, (S.priv && S.priv.settings) || {}, {units:a.units === "mi" ? "mi" : "km", refs:a.refs || {}, refVis:a.refVis || 0, agenda:+a.agenda === 0 ? 0 : 1, agendaFriends:+a.agenda === 0, suggest:a.suggest !== false, notifMail:!!a.notifMail, notifPush:!!a.notifPush, notifFav:!!a.notifFav, notifMsg:a.notifMsg !== false, notifRemind:a.notifRemind !== false, notifMatch:a.notifMatch !== false, notifLead:a.notifLead !== false, notifNudge:[0,1,2].indexOf(+a.notifNudge) >= 0 ? +a.notifNudge : 1, leadCall:a.leadCall !== false, findable:a.findable !== false, news:!!a.news, mailBack:a.mailBack === true});
    if (a.look) st.look = String(a.look).slice(0, 80); else delete st.look;
    if (a.nom !== before.nom || JSON.stringify(st) !== JSON.stringify((S.priv && S.priv.settings) || {}))
      jobs.push(sb.from("private_profiles").update({nom:a.nom || "", settings:st}).eq("id", S.uid).then(chk).then(function(){ if (S.priv) { S.priv.nom = a.nom; S.priv.settings = st; } }));
    if (a.email && S.user && a.email.toLowerCase() !== String(S.user.email).toLowerCase())
      jobs.push(sb.auth.updateUser({email:a.email, data:{lang:/^(fr|nl|en|de)$/.test(a.lang) ? a.lang : LANG}}, {emailRedirectTo:siteUrl()}).then(chk).then(function(){ toast(LV("emailChange")); }));
    var ph = a.photo, bp = before.photo;
    if (ph && ph.src && ph.src.indexOf("data:") === 0) jobs.push(uploadPhoto(ph));
    else if (ph && bp && +ph.vis !== +bp.vis) jobs.push(sb.from("profiles").update({photo_vis:+ph.vis}).eq("id", S.uid).then(chk));
    else if (!ph && bp && S.prof && S.prof.photo_path) jobs.push(sb.storage.from("avatars").remove([S.prof.photo_path]).then(function(){ return sb.from("profiles").update({photo_path:null}).eq("id", S.uid).then(chk); })
      .then(function(){ S.prof.photo_path = null; delete S.photoUrl[S.uid]; delete S.photoPath[S.uid]; S.sig = null; }));
    if (!(a.email && S.user && a.email.toLowerCase() !== String(S.user.email).toLowerCase())) setTimeout(mailLang, 0);   /* langue du profil → langue des e-mails */
    if (jobs.length) Promise.all(jobs).then(function(){ return reload(); }, fail);
  };
  function uploadPhoto(ph){
    var bin = atob(ph.src.split(",")[1]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    /* Nom de fichier nouveau à chaque photo : les autres membres voient tout de suite la nouvelle (pas d'ancienne en cache) */
    var path = S.uid + "/avatar-" + Date.now().toString(36) + ".jpg", old = S.prof && S.prof.photo_path;
    return sb.storage.from("avatars").upload(path, new Blob([u], {type:"image/jpeg"}), {upsert:true, contentType:"image/jpeg", cacheControl:"3600"}).then(chk)
      .then(function(){ return sb.from("profiles").update({photo_path:path, photo_vis:Math.max(1, +ph.vis || 1)}).eq("id", S.uid).then(chk); })
      .then(function(){ if (S.prof) S.prof.photo_path = path; S.photoUrl[S.uid] = ph.src; S.photoPath[S.uid] = path; S.sig = null;
        if (old && old !== path) sb.storage.from("avatars").remove([old]).catch(function(){}); soft(); })
      .catch(function(e){ toast(LV("photoErr")); throw e; });
  }
  function loadPhotos(){
    var paths = [], who = [];
    /* Les adresses signées valent 1 h : on les renouvelle après 50 min */
    if (S.photoAt && Date.now() - S.photoAt > 50 * 60e3) { Object.keys(S.photoUrl).forEach(function(k){ if (String(S.photoUrl[k]).indexOf("data:") !== 0) delete S.photoUrl[k]; }); S.photoAt = 0; }
    S.people.forEach(function(p){
      if (!p.photo_path) { delete S.photoUrl[p.id]; delete S.photoPath[p.id]; return; }
      if (!S.photoUrl[p.id] || S.photoPath[p.id] !== p.photo_path) { paths.push(p.photo_path); who.push(p.id); } });
    if (!paths.length) return;
    sb.storage.from("avatars").createSignedUrls(paths, 3600).then(function(res){
      S.photoAt = S.photoAt || Date.now();
      (res.data || []).forEach(function(x, i){ if (x && x.signedUrl && !x.error) { S.photoUrl[who[i]] = x.signedUrl; S.photoPath[who[i]] = paths[i]; } });
      if (S.acc && S.photoUrl[S.uid] && S.acc.photo) { S.acc.photo.src = S.photoUrl[S.uid]; S.accJson = JSON.stringify(S.acc); }
      soft();
    }).catch(function(){});
  }
  function siteUrl(){ return location.origin + location.pathname; }

  /* ---------- Différences avant/après chaque geste → base ---------- */
  function snap(){ return {favs:new Map(favs), blocked:new Set(blocked), dispos:new Set(dispos), meteo:new Set(dispoMeteo), joined:new Set(joined), cible:ME.cible, guide:TRUST.guide,
    chat:JSON.stringify(myChat), rated:rated, rdvN:rdvMine.length, gids:new Set(GROUPES.map(function(g){ return g.id; })),
    maybe:new Set(gMaybe), rresp:JSON.stringify(Array.from(rdvResp)), rsplit:JSON.stringify(Array.from(rdvSplit))}; }
  function restore(s){ favs.clear(); s.favs.forEach(function(v, k){ favs.set(k, v); }); blocked.clear(); s.blocked.forEach(function(k){ blocked.add(k); });
    dispos.clear(); s.dispos.forEach(function(k){ dispos.add(k); }); dispoMeteo.clear(); s.meteo.forEach(function(k){ dispoMeteo.add(k); });
    joined.clear(); s.joined.forEach(function(k){ joined.add(k); }); ME.cible = s.cible; TRUST.guide = s.guide;
    Object.keys(myChat).forEach(function(k){ delete myChat[k]; }); rated = s.rated; rdvMine.length = Math.min(rdvMine.length, s.rdvN);
    for (var i = GROUPES.length - 1; i >= 0; i--) if (!s.gids.has(GROUPES[i].id)) GROUPES.splice(i, 1);
    gMaybe.clear(); s.maybe.forEach(function(k){ gMaybe.add(k); });
    rdvResp.clear(); JSON.parse(s.rresp).forEach(function(e){ rdvResp.set(e[0], e[1]); });
    rdvSplit.clear(); JSON.parse(s.rsplit).forEach(function(e){ rdvSplit.set(e[0], e[1]); }); }
  function listRows(f, b){ var out = {}; f.forEach(function(al, k){ var id = idOfKey(k); if (id) out[id] = {target:id, kind:"fav", alert:!!al}; });
    b.forEach(function(k){ var id = idOfKey(k); if (id) out[id] = {target:id, kind:"block", alert:false}; }); return out; }
  function sync(){
    if (!S.ready || !S.snap) return;
    var o = S.snap, n = snap(), jobs = [], after = [];
    var changed = JSON.stringify([Array.from(o.favs), Array.from(o.blocked), Array.from(o.dispos), Array.from(o.meteo), Array.from(o.joined), o.cible, o.guide, o.chat, o.rated, o.rdvN, Array.from(o.gids), Array.from(o.maybe), o.rresp, o.rsplit])
               !== JSON.stringify([Array.from(n.favs), Array.from(n.blocked), Array.from(n.dispos), Array.from(n.meteo), Array.from(n.joined), n.cible, n.guide, n.chat, n.rated, n.rdvN, Array.from(n.gids), Array.from(n.maybe), n.rresp, n.rsplit]);
    if (!changed) return;
    if (!S.uid) { var want = Array.from(n.joined).filter(function(id){ return !o.joined.has(id) && isUuid(id); })[0]; restore(o); setTimeout(function(){ askAccount(want); }, 0); return; }
    S.snap = n;
    // Nouvelles sorties (publier, ou groupe formé depuis « Ma semaine »)
    GROUPES.filter(function(g){ return !o.gids.has(g.id) && !isUuid(g.id); }).forEach(function(g){
      if (!g.live) { var rowP = {sport:SPORT_KEY, leader:S.uid, nom:typeof g.nom === "string" ? g.nom.slice(0, 80) : "", lieu:g.lieu, rdv:(S.form.rdv || "").slice(0, 120), adr:(S.form.adr || "").slice(0, 160),
        jour:g.jour, heure:g.heure, duree:g.duree, allure:g.allure, max:Math.max(2, Math.min(50, g.max)), velo:g.velo || "route", nerv:g.nerv == null ? 2 : Math.min(3, g.nerv), deniv:g.deniv || 0, meteo:!!g.meteo,
        virtuel:g.virtuel || null, org:g.org || null, mods:g.mods || [], fav_first:g.favFirst !== false, slot:g.slot == null ? null : g.slot, vis:g.invite && g.invite.length ? 1 : 0, tag_path:g.slot == null && g.tagPath || null, prev_ride:g.slot == null && g.prevRide || null,
          route:g.slot == null && S.form.route && (S.form.route.pts || S.form.route.url || S.form.route.km) ? S.form.route : null, support:g.slot == null ? supOk(S.form.support) : []};
        if (rowP.route && rowP.route.dplus) rowP.deniv = Math.min(10000, rowP.route.dplus);
        /* Sortie virtuelle : l'heure tapée est celle de l'appareil, la base garde celle de la ville de référence */
        if (isVirt(g)) { var wv = SG_WALL(atMine(g.jour, g.heure), SG_TZ(g.lieu)); rowP.jour = wv.jour; rowP.heure = wv.heure; }
        // Lieu précis choisi dans les suggestions : ses coordonnées (carte, itinéraire) et son nom si l'adresse est vide
        var pl = g.slot == null && demande.place ? geo(demande.place) : null;
        if (pl && pl.lat != null) { rowP.lat = pl.lat; rowP.lng = pl.lng; if (!rowP.adr) rowP.adr = pname(demande.place).slice(0, 160); }
        // Point exact posé sur la carte (sports/carte-rdv.js) : il prime sur les coordonnées de la commune
        var pin = g.slot == null && typeof SG_PINS !== "undefined" ? SG_PINS.ride : null;
        if (pin) { rowP.lat = pin.lat; rowP.lng = pin.lng; }
        var invIds = (g.invite || []).map(idOfKey).filter(Boolean);
        if (isVirt(g)) { rowP.rdv = ""; rowP.adr = ""; rowP.lat = null; rowP.lng = null; }
        jobs.push(sb.from("rides").insert(rowP).select("id").single().then(chk).then(function(r){
          var old = g.id; g.id = r.id; g.live = true; joined.delete(old); joined.add(r.id);
          Object.keys(formed).forEach(function(k){ if (formed[k] === old) formed[k] = r.id; });
          if (location.hash === "#groupe-" + old) history.replaceState(null, "", "#groupe-" + r.id);
          S.form.rdv = ""; S.form.adr = ""; S.form.route = null; S.form.support = null; S.form.prefilled = false; S.form.lieu = null; SG_GEO.lead = null; demande.place = null; if (typeof SG_PINS !== "undefined") SG_PINS.ride = null;
          /* Padel (sports/padel-parties.js) : créneaux encore possibles et amis déjà partants, enregistrés une fois la partie créée */
          if (typeof SG_AFTER_RIDE === "function") { try { SG_AFTER_RIDE(g, r.id); } catch(e) { console.warn("SportsGroup", e); } }
          if (invIds.length) return sb.from("ride_invites").insert(invIds.map(function(u){ return {ride_id:r.id, user_id:u}; })).then(chk);
        })); }
    });
    // Rejoindre / quitter
    n.joined.forEach(function(id){ if (!o.joined.has(id) && isUuid(id)) jobs.push(sb.from("ride_members").insert({ride_id:id, user_id:S.uid}).then(chk)); });
    o.joined.forEach(function(id){ if (!n.joined.has(id) && isUuid(id)) jobs.push(sb.from("ride_members").delete().eq("ride_id", id).eq("user_id", S.uid).then(chk)); });
    // Peut-être
    n.maybe.forEach(function(id){ if (!o.maybe.has(id) && !n.joined.has(id) && isUuid(id)) jobs.push(sb.from("ride_maybe").insert({ride_id:id, user_id:S.uid}).then(chk)); });
    o.maybe.forEach(function(id){ if (!n.maybe.has(id) && !(n.joined.has(id) && !o.joined.has(id)) && isUuid(id)) jobs.push(sb.from("ride_maybe").delete().eq("ride_id", id).eq("user_id", S.uid).then(chk)); });
    // Réponses aux RDV habituels (pour leur prochaine date)
    if (n.rresp !== o.rresp || n.rsplit !== o.rsplit) RDVS.forEach(function(x){
      var a = rdvResp.get(x.id), b = JSON.parse(o.rresp).filter(function(e){ return e[0] === x.id; })[0], sp = rdvSplit.has(x.id) ? rdvSplit.get(x.id) : null,
          spo = JSON.parse(o.rsplit).filter(function(e){ return e[0] === x.id; })[0];
      if (a === (b && b[1]) && sp === (spo ? spo[1] : null)) return;
      if (!a) jobs.push(sb.from("rdv_responses").delete().eq("user_id", S.uid).eq("rdv_id", x.id).eq("jour", x.jour).then(chk));
      else jobs.push(sb.from("rdv_responses").upsert({rdv_id:x.id, user_id:S.uid, jour:x.jour, resp:a, split:a === "yes" ? sp : null}, {onConflict:"rdv_id,user_id,jour"}).then(chk));
    });
    // Favoris et évités
    var lo = listRows(o.favs, o.blocked), ln = listRows(n.favs, n.blocked), up = [], del = [];
    Object.keys(ln).forEach(function(id){ if (JSON.stringify(ln[id]) !== JSON.stringify(lo[id])) up.push(Object.assign({owner:S.uid}, ln[id])); });
    Object.keys(lo).forEach(function(id){ if (!ln[id]) del.push(id); });
    if (up.length) jobs.push(sb.from("lists").upsert(up, {onConflict:"owner,target"}).then(chk));
    if (del.length) jobs.push(sb.from("lists").delete().eq("owner", S.uid).in("target", del).then(chk));
    // Ma semaine
    var L = LIEUX[demande.lieu] || LIEUX[Object.keys(LIEUX)[0]], dUp = [], dDel = [];
    n.dispos.forEach(function(k){ var p = k.split("|"); if (!o.dispos.has(k) || o.meteo.has(p[0]) !== n.meteo.has(p[0]))
      dUp.push({user_id:S.uid, sport:SPORT_KEY, jour:p[0], slot:+p[1], lieu:demande.lieu, lat:L.lat, lng:L.lng, allure:ME.cible, meteo:n.meteo.has(p[0])}); });
    o.dispos.forEach(function(k){ if (!n.dispos.has(k)) dDel.push(k.split("|")); });
    if (dUp.length) jobs.push(sb.from("dispos").upsert(dUp, {onConflict:"user_id,sport,jour,slot"}).then(chk));
    dDel.forEach(function(p){ jobs.push(sb.from("dispos").delete().eq("user_id", S.uid).eq("sport", SPORT_KEY).eq("jour", p[0]).eq("slot", +p[1]).then(chk)); });
    if (dUp.length || dDel.length) after.push(slotRefresh);
    // Affichage immédiat du compte de dispos (la base confirme ensuite)
    n.dispos.forEach(function(k){ if (!o.dispos.has(k)) SG_LV.slots[k] = (SG_LV.slots[k] || 0) + 1; });
    o.dispos.forEach(function(k){ if (!n.dispos.has(k)) SG_LV.slots[k] = Math.max(0, (SG_LV.slots[k] || 0) - 1); });
    // Allure cible et guide du peloton
    if (n.cible !== o.cible && S.prof) { var c = Object.assign({}, S.prof.cibles || {}); c[SPORT_KEY] = n.cible; S.prof.cibles = c; jobs.push(sb.from("profiles").update({cibles:c}).eq("id", S.uid).then(chk)); }
    if (n.guide && !o.guide) jobs.push(sb.from("profiles").update({guide_done:true}).eq("id", S.uid).then(chk));
    // Messages
    if (n.chat !== o.chat) Object.keys(myChat).forEach(function(id){
      var list = myChat[id] || [], prev = (JSON.parse(o.chat)[id] || []).length;
      list.slice(prev).forEach(function(m){ if (isUuid(id)) jobs.push(sb.from("messages").insert({ride_id:id, user_id:S.uid, body:String(m.t).slice(0, 1000)}).then(chk)); });
    });
    // Avis après la sortie
    if (n.rated && !o.rated && PAST.id) {
      var rows = PAST.membres.map(function(m){ var k = m[0] + " " + m[1], st = rateState[k] || {rep:false, c:[]}; return {ride_id:PAST.id, author:S.uid, target:m[4], crits:st.rep ? st.c : []}; }).filter(function(r){ return r.target; });
      if (rows.length) jobs.push(sb.from("reviews").insert(rows).then(chk));
      var pr = presRows(); if (pr.length) jobs.push(sb.from("ride_presence").insert(pr).then(chk));
    }
    // RDV habituel proposé
    if (n.rdvN > o.rdvN) rdvMine.slice(o.rdvN).forEach(function(r){
      jobs.push(sb.from("rdv_spots").insert({sport:SPORT_KEY, ville:String(r.ville).slice(0, 60), spot:String(r.spot).slice(0, 120), wd:r.wd, h:r.h, saison:r.saison, allure:r.allure || null,
        lat:r.lat != null ? r.lat : null, lng:r.lng != null ? r.lng : null, tz:r.tz || "Europe/Brussels"}).then(chk)); });
    if (!jobs.length) return;
    S.busy++;
    Promise.all(jobs).then(function(){ S.busy--; after.forEach(function(f){ f(); }); return reload(); }, function(e){ S.busy--; fail(e); });
  }

  /* ---------- Rendu : synchro avant, finitions après ---------- */
  var _render = render;
  render = function(){
    try { sync(); } catch(e) { console.warn("SportsGroup sync", e); }
    _render.apply(this, arguments);
    try { finish(); } catch(e) { console.warn("SportsGroup finish", e); }
  };
  rerender = function(){ keepScroll = true; render(); };

  function strip(html, marker, tag){
    tag = tag || "section";
    var i = html.indexOf(marker); if (i < 0) return html;
    var s = html.lastIndexOf("<" + tag, i); if (s < 0) return html;
    var depth = 0, re = new RegExp("<(/?)" + tag + "\\b", "g"); re.lastIndex = s; var m;
    while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (!depth) { var e = html.indexOf(">", m.index) + 1; return html.slice(0, s) + html.slice(e); } }
    return html;
  }

  var _vMes = vMes;
  vMes = function(){
    var real = SAISON.podium.slice();
    while (SAISON.podium.length < 3) SAISON.podium.push(["–", 0]);
    var h = _vMes.apply(this, arguments);
    SAISON.podium = real;
    h = strip(h, "<h3>Strava</h3>");
    h = h.replace(/<p style="font-size:14px"><span class="plusb">Plus<\/span> <b>[^<]*<\/b><\/p>/, "");
    if ((PACE.N || 0) < 5) {
      h = h.replace(/<svg viewBox="0 0 360 170"[\s\S]*?<\/svg>/, '<p class="muted">' + LV("paceFew") + "</p>").replace(/<p class="chart-read muted" id="pace-hover"[\s\S]*?<\/p>/, "");
      var pr = '<p style="font-size:14.5px">' + T("paceRead")(ME.cible, fmtN(PACE.hist ? PACE.hist.filter(function(b){ return Math.abs(b[0] - ME.cible) <= 1; }).reduce(function(a, b){ return a + b[1]; }, 0) : 0), (PACE.N ? Math.round(PACE.hist.filter(function(x){ return x[0] <= ME.cible; }).reduce(function(a, x){ return a + x[1]; }, 0) / PACE.N * 100) : 0)) + "</p>";
      h = h.replace(pr, "");
    }
    h = h.replace(/<label class="switch" for="st-optin">[\s\S]*?<\/label>/, "");
    if (real.length < 3) h = strip(h, "<h2>" + T("podiumTitle") + "</h2>");
    if (!SUGG.length) h = strip(h, "<h2>" + T("sugTitle") + "</h2>");
    if (!S.past.length) { h = strip(h, "<h2>" + T("recordsTitle") + "</h2>"); h = strip(h, "<h3>" + T("startsTitle") + "</h3>", "div"); }
    return h;
  };
  var _vConf = vConfiance;
  vConfiance = function(){
    var h = _vConf.apply(this, arguments);
    if (TRUST.lowCrit == null || TRUST.lowCrit < 0) h = strip(h, "<h2>" + T("lowerTitle") + "</h2>");
    if (!PROFILE.n) h = strip(h, 'class="card stack prof"');
    return h;
  };
  var _vDefis = vDefis;
  vDefis = function(){
    var h = _vDefis.apply(this, arguments);
    if (!GUARDS.length) h = strip(h, "<h2>" + T("guardTitle") + "</h2>");
    h = strip(h, 'class="card stack priv"');
    h = h.replace(/<div class="lb"><\/div>/g, '<p class="muted">' + LV("noRank") + "</p>");
    if (!MYTOWN[0] || MYTOWN[1] === "–") { h = h.replace(/<div class="lb-gap">···<\/div><div class="lb-row me">[\s\S]*?<\/div>/, ""); h = strip(h, '<p class="muted" style="font-size:13.5px">' + T("yourTown")(MYTOWN[0], MYTOWN[1]), "p"); }
    return h;
  };
  function lbWonHtml(){
    var n = (S.credits || []).reduce(function(t, c){ return t + (+c.weeks || 0); }, 0);
    return n ? '<p class="hint lb-won">⭐ ' + esc(LV("lbWon")(n)) + "</p>" : "";
  }
  var _vPlus = vPlus;
  vPlus = function(){
    return _vPlus.apply(this, arguments).replace(/<button class="btn btn-(?:ghost|main)" id="plus-(?:off|on)">[\s\S]*?<\/button>/, '<p class="hint">' + LV("plusFree") + "</p>" + lbWonHtml());
  };
  var _vGroupe = vGroupe;
  vGroupe = function(id){
    var h = _vGroupe.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g) return h;
    if (g.rdv && !isVirt(g) && !(typeof SG_PIN_EXACT === "function" && SG_PIN_EXACT(g))) h = h.replace(/query=[-\d.]+,[-\d.]+/, "query=" + encodeURIComponent(g.rdv + ", " + (g.adr || lieu(g.lieu))));
    if (SG_LV.anon()) h = h.replace(/<a [^>]*href="https:\/\/www\.google\.com\/maps\/search[^>]*>[\s\S]*?<\/a>/, "");   /* pas d'itinéraire vers un lieu qu'on ne connaît pas */
    if (!S.uid) h = h.replace('<div class="members">', '<p class="hint">' + LV("loginFirst") + '</p><div class="members">');
    if (joined.has(id) && isUuid(id) && (g.leaderMe || h.indexOf('id="leave"') < 0)) {
      var btn = g.leaderMe ? '<button type="button" class="btn btn-ghost sgl-act" data-lv-cancel>' + (g.membres.length ? GE("leave") : LV("cancelRide")) + "</button>" : '<button type="button" class="btn btn-ghost sgl-act" data-lv-leave>' + LV("leave") + "</button>";
      var at = h.indexOf('<section class="card stack">'); if (at >= 0) h = h.slice(0, at) + '<div class="lv-acts">' + btn + "</div>" + h.slice(at);
    }
    return h;
  };
  var _vAccueil = vAccueil;
  vAccueil = function(){
    var h = _vAccueil.apply(this, arguments);
    if (S.ready && !GROUPES.length) h = h.replace("<h2>" + T("soon") + "</h2>", "<h2>" + T("soon") + '</h2></div><p class="muted">' + LV("noRides") + '</p><div style="display:none">');
    if (!RDVS.length) h = strip(h, "<h2>" + T("rdvTitle") + "</h2>");
    return h;
  };
  SG_REF_MEMBER = function(m){ return m && m[4] === S.uid ? (function(){ var r = REF_ME(); var s = r ? REF_SHORT(SPORT_KEY, r) : ""; return s ? ' <span class="refchip">' + REF_T().ref + " " + s + "</span>" : ""; })() : ""; };
  SG_REF_GROUP = function(){ return ""; };

  /* ---------- Profil public : vraies données ---------- */
  MP_FIND = function(slug){
    if (slug === "moi") return S.uid ? MP_ME() : null;
    var hit = null;
    S.people.forEach(function(p){ if (!hit && p.id !== S.uid && MP_SLUG(p.key) === slug) hit = p; });
    if (!hit) { mpFetch(slug); return null; }
    return {k:hit.key, m:personArr(hit.id), groups:GROUPES.filter(function(g){ return g.leader === hit.id || g.membres.some(function(m){ return m[4] === hit.id; }); }), id:hit.id};
  };
  var _mpMe = MP_ME;
  MP_ME = function(){ var e = _mpMe.apply(this, arguments); e.m[3] = S.past.length; e.id = S.uid; return e; };
  MP_SPORTS = function(e){
    if (e.me) { var a = SG_LOAD(); return a && a.sports && a.sports.length ? a.sports.filter(function(k){ return SPORTS[k]; }) : [SPORT_KEY]; }
    var p = S.people.get(e.id || idOfKey(e.k)); var s = p && p.sports && p.sports.length ? p.sports.filter(function(k){ return SPORTS[k]; }) : [];
    return s.length ? s : [SPORT_KEY];
  };
  MP_COMMON = function(e){
    var id = e.id || idOfKey(e.k), both = S.past.filter(function(g){ return g.membres.some(function(m){ return m[4] === id; }); });
    var last = both[0] ? {nom:gname(both[0]), d:new Date(both[0].jour + "T12:00:00")} : null;
    return {n:both.length, last:last,
      next:e.groups.filter(function(g){ return joined.has(g.id); }).sort(MP_SORT)[0] || null};
  };
  MP_SINCE = function(e){
    var p = e.me ? S.prof : S.people.get(e.id || idOfKey(e.k));
    return MP_DATE(p && p.created_at ? new Date(p.created_at) : new Date(), {month:"long", year:"numeric"});
  };
  /* ---------- Fiche ouverte à tous les membres et recherche d'amis (Martin, 08/12/2026) ----------
     Pourquoi certaines fiches ne s'ouvraient pas : (1) le profil public était éteint pendant le test, sauf pour l'admin ;
     (2) un prénom ne devenait un lien que s'il avait la forme « Prénom I. » (un membre sans initiale, un prénom en minuscules
     ou composé avec une espace restait du texte) ; (3) la fiche ne connaissait que les membres déjà chargés (tes groupes de la
     semaine, tes listes, tes messages) : pour les autres, « Ce profil n'est plus disponible ». Corrigé ici : tous les prénoms connus
     sont des liens, et une fiche inconnue est cherchée dans la base (sg_find_members) avant de répondre. */
  MP_KEYOF = function(txt){ return S.byKey.has(txt) ? txt : S.byKey.has(txt + " ") ? txt + " " : null; };
  S.mpTried = {}; S.counts = {}; S.countsAt = {};
  function mpFetch(slug){
    if (!S.uid || S.mpTried[slug]) return; S.mpTried[slug] = "wait";
    var q = slug.split("-")[0];
    findMembers(q.length >= 2 ? q : slug).then(function(){ S.mpTried[slug] = "done"; if (location.hash === "#membre-" + slug) soft(); }, function(){ S.mpTried[slug] = "done"; });
  }
  MP_PENDING = function(slug){ return S.mpTried[slug] === "wait"; };
  /* Membres trouvés : ajoutés aux personnes connues (prénom, initiale, sports, région : déjà lisibles par les membres) */
  function findMembers(q){
    q = String(q || "").trim().slice(0, 40);
    if (!S.uid || q.length < 2) return Promise.resolve([]);
    return sb.rpc("sg_find_members", {p_q:q}).then(chk).then(function(rows){
      var ids = (rows || []).map(function(r){ return r && typeof r === "object" ? r.id : r; }).filter(Boolean);
      if (!ids.length) return [];
      return Promise.all([sb.from("profiles").select("id,prenom,initiale,sports,cibles,region,photo_path,photo_vis,jersey,story_ok,padel,created_at").in("id", ids), sb.rpc("sg_member_stats", {p_ids:ids})]).then(function(r2){
        addPeople(chk(r2[0]) || []);
        (chk(r2[1]) || []).forEach(function(x){ var p = S.people.get(x.id); if (p) { p.n = x.n_rides; p.lvl = x.lvl; } });
        loadPhotos();
        return ids.map(function(id){ var p = S.people.get(id); return p ? {k:p.key, id:id, region:p.region, sports:p.sports || [], prenom:p.prenom, init:p.init} : null; }).filter(Boolean);
      });
    });
  }
  SG_LV.findMembers = findMembers;
  MP_COUNTS = function(e){
    var id = e.me ? S.uid : (e.id || idOfKey(e.k)); if (!id) return null;
    if (!S.countsAt[id] || Date.now() - S.countsAt[id] > 120000) {
      S.countsAt[id] = Date.now();
      sb.rpc("sg_member_counts", {p_id:id}).then(chk).then(function(rows){
        var r = rows && rows[0], v = r ? {joined:r.joined || 0, led:r.led || 0, partners:r.partners || 0} : {joined:0, led:0, partners:0};
        var ch = JSON.stringify(v) !== JSON.stringify(S.counts[id]); S.counts[id] = v; if (ch && /^#membre-/.test(location.hash)) soft();
      }, function(e2){ console.warn(e2); });
    }
    return S.counts[id] || null;
  };
  var _mpRef = MP_REF;
  MP_REF = function(e){ return e.me ? _mpRef.apply(this, arguments) : ""; };
  var _mpView = SG_MEMBER_VIEW;
  SG_MEMBER_VIEW = function(slug){
    var h = _mpView.apply(this, arguments);
    return h.replace(/<ul class="mp-crit">[\s\S]*?<\/ul>/, '<p class="hint">' + LV("critSoon") + "</p>");
  };

  /* ---------- Notifications : seulement des événements réels ---------- */
  SG_NITEMS = function(){
    var L = SG_NTXT[LANG] || SG_NTXT.fr, out = [];
    if (!S.uid) return out;
    var ago = function(ts){ var m = Math.round((Date.now() - new Date(ts)) / 60000); return new Intl.RelativeTimeFormat(LANGS[LANG], {numeric:"auto"}).format(m < 60 ? -m : m < 1440 ? -Math.round(m / 60) : -Math.round(m / 1440), m < 60 ? "minute" : m < 1440 ? "hour" : "day"); };
    GROUPES.filter(function(g){ return !joined.has(g.id) && !hasBlocked(g); }).forEach(function(g){ favsIn(g).forEach(function(k){ if (favs.get(k)) out.push({id:"s-" + g.id + "-" + k, ic:"slot", html:L.slot(esc(k), esc(gname(g)), jour(g.jour) + " " + g.heure), go:"groupe-" + g.id, ago:""}); }); });
    GROUPES.filter(function(g){ return joined.has(g.id); }).forEach(function(g){
      var last = S.seen[g.id] || 0, news = g.msgs.filter(function(m){ return m[3] !== S.uid && new Date(m[2]).getTime() > last; });
      if (news.length && SG_NMSG_ON()) { var m = news[news.length - 1]; out.push({id:"m-" + g.id + "-" + news.length + "-" + m[2], ic:"msg", html:L.msg(esc(m[0]), esc(gname(g)), esc(String(m[1]).slice(0, 80))), go:"groupe-" + g.id, ago:ago(m[2])}); }
    });
    var tight = GROUPES.filter(function(g){ var r = g.max - nbMembres(g); return !joined.has(g.id) && r > 0 && r <= 2; })[0];
    if (tight) out.push({id:"f-" + tight.id + "-" + nbMembres(tight), ic:"full", html:L.full(esc(gname(tight)), tight.max - nbMembres(tight)), go:"groupe-" + tight.id, ago:""});
    if (!rated && PAST.id) out.push({id:"a-" + PAST.id, ic:"rate", html:L.rate(esc(PAST.nom)), go:"avis", ago:""});
    return out;
  };

  /* ---------- Admin : réglage des fonctions (sports/flags.js) enregistré pour tous ---------- */
  SG_FLAGS_PERSIST = function(v){
    return sb.from("app_settings").update({value:v, updated_at:new Date().toISOString()}).eq("key", "features").then(function(r){ if (r.error) { fail(r.error); return false; } return true; });
  };

  /* ---------- Admin : vrais chiffres ---------- */
  var ADM = LVT.fr.adm;
  vAdmin = function(){
    if (role !== "admin" || !S.admin) return vAccueil();
    var A = S.admin, b = function(attr, lab, main){ return '<button class="btn ' + (main ? "btn-main" : "btn-ghost") + '" ' + attr + ">" + lab + "</button>"; };
    var tiles = function(v, labs){ return '<div class="kpis num">' + v.map(function(x, i){ return '<div class="tile"><b>' + fmtN(x) + "</b><small>" + labs[i] + "</small></div>"; }).join("") + "</div>"; };
    return '<div class="stack" style="gap:4px"><span class="eyebrow">Admin</span><h1>' + ADM.t + '</h1><p class="muted">' + ADM.sub + "</p></div>" +
      '<section class="stack">' + tiles([A.members, A.active30, A.rides, A.upcoming], ADM.k) + "</section>" +
      '<section class="stack">' + tiles([A.joins, A.messages, A.reviews, A.flagged], ADM.k2) + "</section>" +
      '<section class="card stack mod-reports"><h2>' + ADM.reports + "</h2><div>" + ((A.reports || []).map(function(r){ return '<div class="q-row"><div><b>' + esc(r.who) + "</b><br><small class=\"muted\">" + esc(r.reason || "—") + " · " + ADM.by + " " + esc(r.by || "?") + " · " + fmtDate(String(r.created_at).slice(0, 10), {day:"numeric", month:"short"}) + '</small></div></div>'; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack"><h2>' + ADM.flags + "</h2><div>" + ((A.flags || []).map(function(f){ return '<div class="q-row"><div><b>' + esc(f.who) + "</b><br><small class=\"muted\">" + ADM.times(f.n) + " · " + esc(f.g) + "</small></div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack adm-side"><h2>' + ADM.rdv + "</h2><div>" + (S.adminRdv.map(function(r){ return '<div class="q-row"><div><b>' + esc(r.ville) + "</b> · " + wdName(r.wd) + " " + String(r.h).slice(0, 5) + '<br><small class="muted">' + esc(r.spot) + '</small></div><div class="row">' + b('data-lv-rdv="' + r.id + '|ok"', ADM.publish, true) + b('data-lv-rdv="' + r.id + '|no"', ADM.refuse) + "</div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack adm-side"><h2>' + ADM.clubs + "</h2><div>" + (S.adminClubs.map(function(r){ return '<div class="q-row"><div><b>' + esc(r.org.name || "?") + "</b><br><small class=\"muted\">" + esc(r.nom || "") + " · " + fmtDate(r.jour, {day:"numeric", month:"short"}) + '</small></div><div class="row">' + b('data-lv-club="' + r.id + '"', ADM.verify, true) + "</div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      SG_FLAGS_ADMIN_HTML() + (SG_ON("plus") ? admLeaderBonus() : "") + admCharts();
  };
  function admLeaderBonus(){
    var v = S.lb || {}, keys = ["ratio_bonus","ratio_join","min_riders","min_nonfav","cap_week","cap_year","radius_km","pace_tol"];
    var cr = S.adminCredits || [], m30 = cr.filter(function(c){ return Date.now() - new Date(c.created_at) < 30 * 864e5; });
    var sum = function(a){ return a.reduce(function(t, c){ return t + (+c.weeks || 0); }, 0); };
    return '<section class="card stack lb-adm"><h2>' + ADM.lb + '</h2><p class="hint">' + ADM.lbHint + '</p><div class="lb-grid">' +
      keys.map(function(k){ return '<label>' + ADM.lbF[k] + '<input type="number" min="0" max="100" step="' + (/ratio/.test(k) ? "0.5" : "1") + '" data-lb="' + k + '" value="' + esc(v[k] != null ? v[k] : "") + '"></label>'; }).join("") +
      '</div><div class="row"><button class="btn btn-main" data-lb-save>' + ADM.lbSave + '</button></div><p class="muted">' + ADM.lbGiven(sum(cr), sum(m30)) + "</p></section>";
  }
  _admChartsFin = function(){
    var A = S.admin; if (!A) return "";
    var wk = (A.signups || []).map(function(_, i, a){ return i % 2 ? "" : "S-" + (a.length - 1 - i); });
    var wd = [1,2,3,4,5,6,0], wdl = wd.map(function(d){ return new Intl.DateTimeFormat(LANGS[LANG], {weekday:"short"}).format(new Date(2026, 10, 29 + d)).replace(".", ""); });
    var safeBar = function(data, labs, aria){ return data.some(function(x){ return x > 0; }) ? barSvg(data, labs, [data.length - 1], aria) : '<p class="muted">—</p>'; };
    var hb = function(rows){ return rows.length ? hbars(rows) : '<p class="muted">—</p>'; };
    return '<div class="split adm-charts"><section class="card stack"><h3>' + ADM.signups + "</h3>" + safeBar(A.signups || [], wk, ADM.signups) + "</section>" +
      '<section class="card stack"><h3>' + ADM.wd + "</h3>" + safeBar(wd.map(function(d){ return (A.weekdays || [])[d] || 0; }), wdl, ADM.wd) + "</section></div>" +
      '<div class="split adm-charts"><section class="card stack"><h3>' + ADM.places + "</h3>" + hb((A.places || []).filter(function(x){ return LIEUX[x.l]; }).map(function(x){ return [lieu(x.l), x.n]; })) + "</section>" +
      '<section class="card stack"><h3>' + ADM.sports + "</h3>" + hb((A.sports || []).map(function(x){ return [SPORTS[x.s] ? SPORTS[x.s].name[LANG] : x.s, x.n]; })) + "</section></div>";
  };
  function loadAdminExtra(){}

  /* ---------- Gestes à brancher sur la vraie base ---------- */
  function rebind(el, fn){ if (!el) return null; var c = el.cloneNode(true); el.parentNode.replaceChild(c, el); c.addEventListener("click", fn); return c; }
  var _bind = bind;
  bind = function(h){
    _bind.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    /* « Me prévenir » (16/12/2026) : le créneau est aussi coché dans Ma semaine, pour que la base prévienne quand un groupe compatible
       se forme (sg_push_due, n° 10), pas seulement quand un favori en lance un */
    if (h === "groupes") rebind(q("#wait-on"), function(){ waitAlert = {jour:demande.jour, a:addMin(demande.heure, -60), b:addMin(demande.heure, 60)};
      if (S.uid && WEEK.indexOf(demande.jour) >= 0) dispos.add(demande.jour + "|" + slotOf(demande.heure)); rerender(); });
    if (h === "semaine") document.querySelectorAll("#main [data-form]").forEach(function(b0){ rebind(b0, function(){
      if (!S.uid) { askAccount(); return; }
      var sk = b0.dataset.form, k = sk.split("|")[0], i = +sk.split("|")[1];
      /* Padel : la base forme la partie de 4 (niveau proche, même créneau, 15 km, sans évités) — sg_padel_match */
      if (SPORT_KEY === "padel") { b0.disabled = true;
        sb.rpc("sg_padel_match", {p_jour:k, p_slot:i}).then(function(res){ b0.disabled = false; var v = chk(res) || {};
          if (v.ride) { formed[sk] = v.ride; toast(LV(v.status === "ouverte" ? "pdOpened" : "pdJoined")); reload().then(function(){ location.hash = "groupe-" + v.ride; }); }
          else toast(LV("pdWait")); }, function(e){ b0.disabled = false; fail(e); });
        return; }
      /* Vélo, levier « regrouper sans chef de file » allumé par l'équipe : la base forme le groupe (sg_form_open) */
      if (S.mt && S.mt.auto_groups) { b0.disabled = true;
        sb.rpc("sg_form_open", {p_sport:SPORT_KEY, p_jour:k, p_slot:i}).then(function(res){ b0.disabled = false; var v = chk(res) || {};
          if (v.ride) { formed[sk] = v.ride; toast(RG(v.status === "opened" ? "opened" : "joined")); reload().then(function(){ location.hash = "groupe-" + v.ride; }); }
          else if (v.status === "wait") toast(RG("wait"));
          else { S.mt.auto_groups = false; toast(RG("off")); } }, function(e){ b0.disabled = false; fail(e); });
        return; }
      var g = GROUPES.find(function(x){ return x.slot === i && x.jour === k && !isVirt(x) && distKm(x.lieu, demande.lieu) <= SG_RADIUS(); });
      if (g) { joined.add(g.id); formed[sk] = g.id; toast(T("tJoined")); rerender(); return; }
      var id = "g" + Date.now();
      GROUPES.push({id:id, nom:"", lieu:demande.lieu, jour:k, heure:SLOTH[i], duree:2.5, allure:ME.cible, max:Math.max(8, slotCount(k, i) + 2), velo:demande.velo || "route", deniv:0, temp:"",
        membres:[], msgs:[], meteo:dispoMeteo.has(k), nerv:demande.nerv == null ? 2 : demande.nerv, slot:i, leaderMe:true});
      formed[sk] = id; joined.add(id); toast(T("tJoined")); rerender(); }); });
    if (h === "publier") {
      var lb = q("#lieu-box");
      if (lb && !q("#lv-rdv")) {
        var box = document.createElement("div"); box.className = "stack lv-rdv"; box.style.gap = "10px";
        box.innerHTML = '<label for="lv-rdv">' + LV("rdvLab") + '<input id="lv-rdv" maxlength="120" placeholder="' + esc(LV("rdvPh")) + '" value="' + esc(S.form.rdv) + '"></label>' +
          '<label for="lv-adr">' + LV("adrLab") + '<input id="lv-adr" maxlength="160" placeholder="' + esc(LV("adrPh")) + '" value="' + esc(S.form.adr) + '"></label>';
        lb.after(box);
        var sync_ = function(){ S.form.rdv = q("#lv-rdv").value.trim(); S.form.adr = q("#lv-adr").value.trim(); S.form.lieu = q("#lieu").value; box.hidden = lb.hidden; };
        box.addEventListener("input", sync_); q("#f").addEventListener("input", sync_); sync_();
      }
      leaderOutlook(q);
    }
    if (h.indexOf("groupe-") === 0) {
      var id = h.slice(7);
      if (joined.has(id)) { S.seen[id] = Date.now(); try { localStorage.setItem("sg-live-seen", JSON.stringify(S.seen)); } catch(e) {} }
      var lv = q("[data-lv-leave]"); if (lv) lv.addEventListener("click", function(){ joined.delete(id); toast(LV("left")); rerender(); });
      var cc = q("[data-lv-cancel]"); if (cc) cc.addEventListener("click", function(){
        var g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return;
        var late = atMine(g.jour, g.heure) - Date.now() < 24 * 3600e3;
        if (!confirm(g.membres.length ? GE(late ? "leaveAskLate" : "leaveAsk") : LV("cancelAsk"))) return;
        sb.rpc("sg_leader_leave", {p_ride:id}).then(chk).then(function(r){ toast(r === "cancelled" ? LV("cancelled") : GE("left")); history.replaceState(null, "", "#mes-sorties"); return reload(); }, fail); });
    }
    if (h === "admin") {
      rebind(q("[data-lb-save]"), function(){
        var v = Object.assign({}, S.lb || {}), bad = false;
        document.querySelectorAll("#main [data-lb]").forEach(function(i){ var x = parseFloat(i.value); if (!isFinite(x) || x < 0 || x > 100) bad = true; else v[i.dataset.lb] = x; });
        if (bad || v.ratio_join > v.ratio_bonus) { toast("Valeurs invalides (0 à 100, et le seuil « rejoindre » doit rester sous celui du bonus)."); return; }
        sb.from("app_settings").update({value:v, updated_at:new Date().toISOString()}).eq("key", "leader_bonus").then(chk).then(function(){ S.lb = v; toast(ADM.lbSaved); }, fail);
      });
      /* (09/12/2026) Plus de bouton « Traité » : un signalement se ferme seulement par une décision (sg_mod_act), voir « À modérer ». */
      document.querySelectorAll("#main [data-lv-rdv]").forEach(function(b0){ b0.addEventListener("click", function(){ var p = b0.dataset.lvRdv.split("|");
        (p[1] === "ok" ? sb.from("rdv_spots").update({approved:true}).eq("id", p[0]) : sb.from("rdv_spots").delete().eq("id", p[0])).then(chk).then(reload, fail); }); });
      document.querySelectorAll("#main [data-lv-club]").forEach(function(b0){ b0.addEventListener("click", function(){ var r = S.adminClubs.find(function(x){ return x.id === b0.dataset.lvClub; });
        if (r) sb.from("rides").update({org:Object.assign({}, r.org, {verified:true})}).eq("id", r.id).then(chk).then(reload, fail); }); });
    }
    var rp = document.querySelector("#main [data-mp-report]");
    if (rp && /^#membre-/.test(location.hash)) rebind(rp, function(){
      if (!S.uid) { askAccount(); return; }
      var e = MP_FIND(location.hash.slice(8)); if (!e) return;
      modReport(e.id, "", function(){ rp = document.querySelector("#main [data-mp-report]"); if (rp) rp.disabled = true; });
    });
    /* Profil public éteint (sports/flags.js) : « Signaler » directement sur chaque membre du groupe (DSA) */
    if (!SG_ON("profil") && /^#groupe-/.test(location.hash)) {
      var gg = GROUPES.find(function(x){ return x.id === location.hash.slice(8); });
      if (gg) document.querySelectorAll("#main .member").forEach(function(row){
        var who = row.querySelector(".who > b"), act = row.querySelector(".mact"); if (!who || !act || act.querySelector("[data-sg-rep]")) return;
        var m = gg.membres.find(function(x){ return key(x) === who.textContent.trim(); }); if (!m || !m[4] || m[4] === S.uid) return;
        var bt = document.createElement("button"); bt.type = "button"; bt.className = "ib"; bt.dataset.sgRep = m[4]; bt.textContent = "⚑";
        bt.title = LV("reportBtn"); bt.setAttribute("aria-label", LV("reportBtn") + " " + key(m)); act.appendChild(bt);
        bt.addEventListener("click", function(){
          if (!S.uid) { askAccount(); return; }
          modReport(m[4], isUuid(gg.id) ? gg.id : "", function(){ bt.disabled = true; });
        });
      });
    }
  };

  /* « Comment me reconnaître » : seulement pour les membres de la sortie (le serveur vérifie, sg_ride_faces) */
  S.faces = {};
  function decorateFaces(){
    if (!S.uid || !/^#groupe-/.test(location.hash)) return;
    var gid = location.hash.slice(8), g = GROUPES.find(function(x){ return x.id === gid; });
    var adm = role === "admin" && !!S.admin;   /* l'équipe voit aussi ces textes (sg_ride_faces) pour modérer sur place */
    if (!g || (!joined.has(g.id) && !adm) || !/^[0-9a-f-]{36}$/.test(g.id)) return;
    var put = function(map){
      document.querySelectorAll("#main .member").forEach(function(row){
        var who = row.querySelector(".who"), b = who && who.querySelector("b"); if (!b || who.querySelector(".sg-look, .sg-modbar")) return;
        var id = row.querySelector(".av.me") ? S.uid : null;
        if (!id) { var m = g.membres.find(function(x){ return key(x) === b.textContent.trim(); }); id = m && m[4]; }
        var t = id && map[id];
        if (t) { var sm = document.createElement("small"); sm.className = "sg-look"; sm.textContent = "👀 " + t; who.appendChild(document.createElement("br")); who.appendChild(sm); }
        /* Équipe : effacer sur place ce texte, ou ouvrir la fiche du membre (09/12/2026) */
        if (adm && id && id !== S.uid && isUuid(id)) {
          var bar = document.createElement("span"); bar.className = "sg-modbar row";
          if (t) { var e1 = document.createElement("button"); e1.type = "button"; e1.className = "btn btn-ghost btn-sm"; e1.dataset.mqQuick = id + "|" + g.id; e1.dataset.mqName = b.textContent.trim(); e1.textContent = "🛡 Effacer ce texte"; bar.appendChild(e1); }
          var e2 = document.createElement("button"); e2.type = "button"; e2.className = "btn btn-ghost btn-sm"; e2.dataset.modOpen = id; e2.textContent = "🛡 Fiche"; bar.appendChild(e2);
          who.appendChild(document.createElement("br")); who.appendChild(bar);
        }
      });
    };
    if (S.faces[gid]) { put(S.faces[gid]); return; }
    S.faces[gid] = {};
    sb.rpc("sg_ride_faces", {p_ride:gid}).then(function(r){
      var map = {}; (r.data || []).forEach(function(x){ if (x.look) map[x.id] = x.look; }); S.faces[gid] = map; put(map);
    });
  }
  var _renderFaces = render;
  render = function(){ _renderFaces.apply(this, arguments); try { decorateFaces(); } catch(e) {} };

  /* Bonus chef de file : on montre avant de publier si le créneau manque de groupes (offre / demande) */
  var lbTimer = 0, lbSeq = 0;
  function leaderOutlook(q){
    var f = q("#f"); if (!S.uid || !f || f.dataset.mode !== "lead") return;
    var box = q("#lv-lb");
    if (!box) { box = document.createElement("div"); box.id = "lv-lb"; box.className = "lv-lb"; box.hidden = true; box.setAttribute("aria-live", "polite");
      var anchor = q("#lieu-box"); if (!anchor) return; anchor.after(box);
      f.addEventListener("input", function(){ clearTimeout(lbTimer); lbTimer = setTimeout(function(){ leaderOutlook(q); }, 500); });
      f.addEventListener("change", function(){ clearTimeout(lbTimer); lbTimer = setTimeout(function(){ leaderOutlook(q); }, 200); }); }
    var virt = (f.querySelector("input[name=where]:checked") || {}).value === "1";
    var jo = f.querySelector("#jour"), he = f.querySelector("#heure"), li = f.querySelector("#lieu"), al = f.querySelector("#allure");
    if (virt || !jo || !he || !li || !al || !he.value) { box.hidden = true; return; }
    var L = LIEUX[li.value] || {}, seq = ++lbSeq;
    sb.rpc("sg_leader_outlook", {p_sport:SPORT_KEY, p_jour:jo.value, p_heure:he.value, p_lat:L.lat == null ? null : L.lat, p_lng:L.lng == null ? null : L.lng, p_lieu:li.value, p_allure:+al.value}).then(function(res){
      if (seq !== lbSeq) return;
      var o = res && res.data; if (!o || res.error) { box.hidden = true; return; }
      var v = S.lb || {}, a = +o.avail, g = +o.groups, r = +o.ratio, kind = r >= +o.ratio_bonus ? "ok" : r < +o.ratio_join && g > 1 ? "join" : "no";
      var txt = kind === "ok" ? LV("lbBonus")(a, g, v.min_riders != null ? v.min_riders : 3, v.min_nonfav != null ? v.min_nonfav : 1) : LV(kind === "no" ? "lbNo" : "lbJoin")(a, g);
      box.className = "lv-lb lv-lb-" + kind;
      box.innerHTML = "<b>" + esc(LV("lbT")) + "</b><span>" + esc(txt) + "</span>" + (kind === "join" ? ' <a href="#groupes">' + esc(LV("lbSee")) + "</a>" : "");
      box.hidden = false;
    }, function(){ box.hidden = true; });
  }

  /* Photos des autres membres sur leur avatar (selon la visibilité qu'ils ont choisie) */
  function finish(){
    document.querySelectorAll("#main a.mlink[data-member]").forEach(function(a){
      var k = MP_SEEN[a.dataset.member] || null, id = k ? idOfKey(k) : null, url = id && S.photoUrl[id]; if (!url) return;
      var row = a.closest(".member, .rate-row, .pod, li"), av = row && row.querySelector(".av"); if (!av || av.classList.contains("me")) return;
      av.style.backgroundImage = 'url("' + url + '")'; av.classList.add("ph-on");
    });
    var mh = document.querySelector("#main .mp-av");
    if (mh && /^#membre-/.test(location.hash)) { var e = MP_FIND(location.hash.slice(8)), u = e && S.photoUrl[e.id]; if (u) { mh.style.backgroundImage = 'url("' + u + '")'; mh.classList.add("ph-on"); } }
  }

  /* ---------- Inscription, connexion, profil : vrais comptes ---------- */
  function authErr(e){ var m = (e && e.message) || "";
    if (/invalid login|invalid credentials/i.test(m)) return LV("errLogin");
    if (/not confirmed/i.test(m)) return LV("notConfirmed");
    if (/already registered|already exists/i.test(m)) return LV("taken");
    if (/weak|password should/i.test(m)) return LV("weak");
    if (/rate limit|too many|security purposes/i.test(m)) return LV("rate");
    if (/sending .*e-?mail|smtp|mail.*(fail|error)/i.test(m)) return LV("mailErr");
    if (/invalid.*e-?mail|e-?mail.*invalid|validate e-?mail|email_address_invalid/i.test(m)) return LV("badEmail");
    if (/signups? not allowed|signup.*disabled/i.test(m)) return LV("closed");
    if (/should be different|same_password/i.test(m)) return LV("samePwd");
    if (/expired|invalid.*(token|link|code|flow)|otp/i.test(m)) return LV("linkBad");
    if (/fetch|network/i.test(m)) return LV("netErr");
    if (/session.*missing|session_not_found|refresh_token_not_found/i.test(m + " " + ((e && e.code) || ""))) return LV("linkBad");
    console.warn("SportsGroup auth", e);
    /* Erreur inconnue : on montre le message réel de Supabase (sans donnée personnelle) pour pouvoir la diagnostiquer */
    var det = ((e && e.code) ? e.code + " : " : "") + m;
    return LV("authErr") + (det ? " (" + det.slice(0, 160) + ")" : ""); }
  function aalErr(e){ return !!e && /insufficient_aal|aal2/i.test(((e.code) || "") + " " + (e.message || "")); }
  function panelFix(el){
    if (!el) return;
    var lk = el.querySelector(".sga-sec [data-strava]"); if (lk) lk.closest(".sga-sec").remove();
    var st = el.querySelector("[data-strava]");
    if (st && S.google && el.querySelector("#a-first, #l-email, .sgq-form")) {
      var gb = document.createElement("button"); gb.type = "button"; gb.className = "sga-google"; gb.setAttribute("data-google", "");
      gb.innerHTML = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg><span>' + esc(LV("google")) + "</span>";
      var gx = document.createElement("div"); gx.className = "sga-gbox"; st.replaceWith(gx); gx.innerHTML = SG_AGREE(); gx.insertBefore(gb, gx.firstChild); SG_LEGAL_LINKS(gx);
      gb.addEventListener("click", function(){ google(el); });
    }
    el.querySelectorAll("[data-strava]").forEach(function(x){ x.remove(); });
    if (!el.querySelector("[data-google]")) el.querySelectorAll(".sga-or").forEach(function(x){ x.remove(); });
  }
  /* ---------- Connexion avec Google (Supabase OAuth) ----------
     Le bouton part tout de suite chez Google, sans case à cocher (Martin, 28/12/2026) : la phrase sous le bouton suffit pour les conditions.
     Au premier retour seulement, un dernier écran demande prénom, ville, sports et la case « 18 ans ou plus », au-dessus du bouton final. */
  function google(el){
    sb.auth.signInWithOAuth({provider:"google", options:{redirectTo:siteUrl()}}).then(function(res){ if (res.error) SG_ERR(el, LV("gErr")); });
  }
  /* Dernière étape après une inscription Google ou une inscription courte (e-mail + mot de passe, sports/visiteur.js) */
  function needsOnboard(){
    var u = S.user, st = (S.priv && S.priv.settings) || {};
    return !!(u && S.prof && !st.onboarded && (st.quick || (u.app_metadata && u.app_metadata.provider && u.app_metadata.provider !== "email")));
  }
  SG_LV.needsOnboard = needsOnboard;
  function onboardPanel(){
    if (S.onb || !needsOnboard()) return;
    var quick = !!(((S.priv && S.priv.settings) || {}).quick);
    if (quick && S.onbLater === S.uid) return;   /* fermé une fois : redemandé à la prochaine visite */
    S.onb = true;
    var A = SG_A(), md = (S.user && S.user.user_metadata) || {}, full = String(md.full_name || md.name || "").trim().split(/\s+/);
    var pre = S.prof.prenom && S.prof.prenom !== "Membre" ? S.prof.prenom : (md.given_name || full[0] || ""), nom = (S.priv && S.priv.nom) || md.family_name || (full.length > 1 ? full.slice(1).join(" ") : "");
    var st1 = (S.priv && S.priv.settings) || {}, proof = quick && st1.accept;   /* inscription courte : la case et la date sont déjà enregistrées */
    var region = S.prof.region && LIEUX[S.prof.region] ? S.prof.region : demande.lieu, sports = (S.prof.sports && S.prof.sports.length) ? S.prof.sports : [SPORT_KEY];
    var el = SG_PANEL(LV("gTitle"), '<p class="muted" style="font-size:14px">' + esc(LV(quick ? "qIntro" : "gIntro")) + "</p>" +
      '<div class="sga-row">' + SG_FIELD("g-first", A.first, "text", pre.slice(0, 40), "", 'autocomplete="given-name" required') + SG_FIELD("g-last", A.last, "text", nom.slice(0, 60), A.lastHint, 'autocomplete="family-name"') + "</div>" +
      '<fieldset class="sga-sports"><legend>' + A.sportsLab + "</legend>" + SG_SPORT_ORDER().map(function(k){ return '<label><input type="checkbox" name="g-sport" value="' + k + '"' + (sports.indexOf(k) >= 0 ? " checked" : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></label>"; }).join("") + "</fieldset>" +
      SG_REGION("g-region", region) +
      SG_OPTINS(st1.news, st1.mailBack) + (proof ? "" : SG_GATE(false)) +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-g-done>' + A.finish + "</button></div>");
    SG_WIRE(el);
    var done = false;
    var mo = new MutationObserver(function(){ if (el.hidden && !done) { mo.disconnect(); S.onb = false;
      if (quick) { S.onbLater = S.uid; toast(LV("qLater")); return; }   /* compte déjà créé et conditions acceptées : on redemandera */
      sb.auth.signOut().then(function(){ toast(LV("gCancel")); }); } });
    mo.observe(el, {attributes:true, attributeFilter:["hidden"]});
    el.querySelector("[data-g-done]").addEventListener("click", function(){
      var b = this, p = el.querySelector("#g-first").value.trim(), n = el.querySelector("#g-last").value.trim();
      var sp = [].slice.call(el.querySelectorAll('input[name="g-sport"]:checked')).map(function(i){ return i.value; });
      var st0 = (S.priv && S.priv.settings) || {}, box = function(id, dflt){ var x = el.querySelector(id); return x ? x.checked : dflt; };
      var news = box("#a-news", false);
      if (!SG_ERR(el, !p ? A.errFirst : !sp.length ? A.errSports : "")) return;
      if (!SG_GATE_OK(el)) return;
      var ini = /^\p{Lu}$/u.test(n.charAt(0).toUpperCase()) ? n.charAt(0).toUpperCase() + "." : "";
      var st = Object.assign({refVis:1, agenda:1, agendaFriends:false, suggest:true, notifPush:true, notifFav:true}, (S.priv && S.priv.settings) || {},
        {onboarded:true, news:news, notifMail:news, mailBack:box("#a-mailback", false)});
      delete st.quick;
      /* Preuve d'acceptation (version, date, majorité déclarée) : même format que l'inscription par e-mail */
      var tv = typeof SG_TERMS_VERSION !== "undefined" ? SG_TERMS_VERSION : "";
      if (!(quick && st0.accept)) st.accept = {terms:tv, privacy:tv, adult:true, at:new Date().toISOString(), via:quick ? "quick" : "google"};
      delete st.consent;
      b.disabled = true;
      Promise.all([
        sb.from("profiles").update({prenom:p.slice(0, 40), initiale:ini, sports:sp, region:el.querySelector("#g-region").value || region, lang:LANG}).eq("id", S.uid).then(chk),
        sb.from("private_profiles").update({nom:n.slice(0, 60), settings:st}).eq("id", S.uid).then(chk)
      ]).then(function(){
        done = true; mo.disconnect(); S.onb = false; S.lieuSet = false;
        if (refGet()) sb.rpc("sg_set_referrer", {p_code:refGet()}).then(refClear, function(){});
        el.hidden = true; toast(A.welcome(p)); S.people.clear(); S.byKey.clear(); reload();
      }, function(e){ b.disabled = false; SG_ERR(el, errText(e)); });
    });
  }
  SG_LV.onboard = onboardPanel;
  /* Pour l'inscription courte (sports/visiteur.js) */
  SG_LV.msgName = function(id){ return id === S.uid ? ME.prenom : msgName(id); };
  SG_LV.auth = {siteUrl:siteUrl, refGet:refGet, refClear:refClear, err:authErr, panelFix:panelFix, LV:LV, isUuid:isUuid};
  /* Le bouton Google n'apparaît que si le fournisseur Google est activé dans Supabase */
  S.google = false;
  fetch(CFG.url.replace(/\/$/, "") + "/auth/v1/settings", {headers:{apikey:CFG.key}}).then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){ S.google = !!(j && j.external && j.external.google); }).catch(function(){});
  var PWD = "";
  var _signup = SG_SIGNUP;
  SG_SIGNUP = function(){ _signup.apply(this, arguments); var el = document.getElementById("sglegal"); panelFix(el); refBanner(el); };
  document.addEventListener("click", function(ev){
    var nx = ev.target && ev.target.closest && ev.target.closest("#sglegal [data-next]"); if (!nx) return;
    var el = document.getElementById("sglegal");
    if (SG_STEP === 1) { var p = el.querySelector("#a-pwd"); PWD = p ? p.value : ""; return; }
    if (SG_STEP !== 3) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    if (!SG_GATE_OK(el)) return;
    var D = SG_DRAFT, A = SG_A();
    D.news = el.querySelector("#a-news").checked; D.mailBack = el.querySelector("#a-mailback").checked;
    D.sports.forEach(function(k){ var r = el.querySelector('input[name="lv-' + k + '"]:checked'); D.levels[k] = r ? +r.value : 2; });
    D.refs = {}; D.sports.forEach(function(k){ if (REF_FIELDS[k]) { var rr = SG_REF_READ(el, k, "su"); if (rr) D.refs[k] = rr; } });
    var lk = LOOK_READ(el, "a-look"); if (lk) D.look = lk;
    if (!PWD || PWD.length < 8) { SG_SIGNUP(1, D); return; }
    var ref = refGet();
    nx.disabled = true;
    sb.auth.signUp({email:D.email.trim(), password:PWD, options:{emailRedirectTo:siteUrl(), data:{prenom:D.prenom, nom:D.nom || "", sports:D.sports, levels:D.levels, region:D.region, lang:D.lang, ref:ref,
      settings:{refs:D.refs, refVis:1, agenda:1, agendaFriends:false, suggest:true, notifMail:!!D.news, notifPush:true, notifFav:true, news:!!D.news, mailBack:D.mailBack === true,
      look:D.look || undefined,
      /* preuve de l'acceptation (version des conditions, date, majorité déclarée) */
      accept:{terms:SG_TERMS_VERSION, privacy:SG_TERMS_VERSION, adult:true, at:new Date().toISOString()}}}}}).then(function(res){
      nx.disabled = false;
      if (res.error) { SG_ERR(el, authErr(res.error)); return; }
      PWD = ""; refClear();
      if (D.lang && D.lang !== LANG) { LANG = D.lang; try { localStorage.setItem("dg-lang", LANG); } catch(e) {} }
      var email = D.email; SG_DRAFT = {};
      if (res.data && res.data.session) { el.hidden = true; toast(A.welcome(D.prenom)); }
      else if (res.data && res.data.user && res.data.user.identities && !res.data.user.identities.length) SG_PANEL(A.signup, '<p class="sga-ok">' + esc(LV("taken")) + "</p>");
      else SG_PANEL(A.signup, '<p class="sga-ok">' + esc(LV("checkMail")(email)) + "</p>");
    }, function(e){ nx.disabled = false; SG_ERR(el, authErr(e)); });
  }, true);
  /* Publier : point de rendez-vous obligatoire, compte nécessaire (capture : passe avant l'envoi de la démo) */
  document.addEventListener("submit", function(e){
    var f = e.target; if (!f || f.id !== "f" || f.dataset.mode !== "lead") return;
    var virt = (f.querySelector("input[name=where]:checked") || {}).value === "1";
    if (!S.uid) { e.preventDefault(); e.stopImmediatePropagation(); askAccount(); return; }
    if (!virt && !S.form.rdv) { e.preventDefault(); e.stopImmediatePropagation(); toast(LV("rdvNeed")); var i = f.querySelector("#lieu-q"); if (i) i.focus(); }
  }, true);
  var _login = SG_LOGIN;
  SG_LOGIN = function(){
    _login.apply(this, arguments);
    var el = document.getElementById("sglegal"); panelFix(el);
    rebind(el.querySelector("[data-forgot]"), function(){
      var em = el.querySelector("#l-email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { SG_ERR(el, LV("needEmail")); return; }
      sb.auth.resetPasswordForEmail(em, {redirectTo:siteUrl() + "?reset=1"}).then(function(res){ if (res.error && !/rate/i.test(res.error.message)) SG_ERR(el, authErr(res.error)); else SG_PANEL(LV("newPwdT"), '<p class="sga-ok">' + esc(LV("resetSent")) + '</p><p class="sga-hint">' + esc(LV("resetHow")) + "</p>"); });
    });
    var go_ = rebind(el.querySelector("[data-go-login]"), function(){
      var em = el.querySelector("#l-email").value.trim().toLowerCase(), pw = el.querySelector("#l-pwd").value, A = SG_A();
      if (!SG_ERR(el, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? A.errEmail : !pw ? A.errPwd : "")) return;
      go_.disabled = true;
      sb.auth.signInWithPassword({email:em, password:pw}).then(function(res){
        go_.disabled = false;
        if (res.error) { SG_ERR(el, authErr(res.error)); return; }
        el.hidden = true;
      }, function(e){ go_.disabled = false; SG_ERR(el, authErr(e)); });
    });
    el.querySelector("#l-pwd").addEventListener("keydown", function(e){ if (e.key === "Enter") go_.click(); });
  };
  var _profile = SG_PROFILE;
  SG_PROFILE = function(){
    if (!S.uid) return SG_LOGIN();
    _profile.apply(this, arguments);
    var el = document.getElementById("sglegal"); panelFix(el);
    var A = SG_A(), close = function(){ el.hidden = true; };
    rebind(el.querySelector("[data-pwd]"), function(){
      var v = el.querySelector("#p-pwd").value; if (!SG_ERR(el, v.length < 8 ? A.errPwd : "")) return;
      sb.auth.updateUser({password:v}).then(function(res){ if (res.error) { SG_ERR(el, authErr(res.error)); return; } el.querySelector("#p-pwd").value = ""; toast(LV("pwdOk")); });
    });
    rebind(el.querySelector("[data-logout]"), function(){ close(); sb.auth.signOut().then(function(){ toast(A.bye); }); });
    rebind(el.querySelector("[data-export]"), function(){ exportData(); });
    rebind(el.querySelector("[data-del-yes]"), function(){
      var b0 = el.querySelector("[data-del-yes]"); b0.disabled = true;
      (S.prof && S.prof.photo_path ? sb.storage.from("avatars").remove([S.prof.photo_path]) : Promise.resolve()).then(function(){ return delTags(); }).then(function(){ return sb.rpc("sg_delete_me"); }).then(chk)
        .then(function(){ return sb.auth.signOut({scope:"local"}); }).then(function(){ close(); toast(LV("deleted")); }, function(e){ b0.disabled = false; SG_ERR(el, errText(e)); });
    });
  };
  /* Suppression du compte : photos d'étiquette de mes groupes (le reste apparaît dans sg_orphan_files pour l'équipe) */
  function delTags(){
    var ps = {}; (S.past || []).concat(GROUPES).forEach(function(g){ if (g.tagPath && String(g.tagPath).indexOf(S.uid + "/") === 0) ps[g.tagPath] = 1; });
    var l = Object.keys(ps); return l.length ? sb.storage.from("tags").remove(l).then(function(){}, function(){}) : Promise.resolve();
  }
  async function exportData(){
    try {
      var u = S.uid, all = await Promise.all([
        sb.from("profiles").select("*").eq("id", u), sb.from("private_profiles").select("*").eq("id", u),
        sb.from("rides").select("*").eq("leader", u), sb.from("ride_members").select("*").eq("user_id", u),
        sb.from("messages").select("*").eq("user_id", u), sb.from("dispos").select("*").eq("user_id", u),
        sb.from("lists").select("*").eq("owner", u), sb.from("reviews").select("*").eq("author", u),
        sb.from("reports").select("*").eq("reporter", u), sb.from("rdv_spots").select("*").eq("author", u),
        sb.from("rdv_responses").select("*").eq("user_id", u), sb.from("ride_maybe").select("*").eq("user_id", u),
        sb.from("ride_invites").select("*").eq("user_id", u), sb.rpc("sg_my_trust"), sb.from("account_holds").select("reason,note,created_at").eq("user_id", u)]);
      var names = ["profil", "donnees_privees", "sorties_lancees", "inscriptions", "messages", "disponibilites", "listes", "avis_donnes", "signalements", "rdv_proposes",
        "reponses_rdv", "peut_etre", "invitations_recues", "note_de_confiance", "pause_du_compte"], data = {};
      all.forEach(function(r, i){ data[names[i]] = chk(r); });
      var blob = new Blob([JSON.stringify(Object.assign({exported:new Date().toISOString(), service:SPORT_BUILD.brand, email:S.user && S.user.email}, data), null, 2)], {type:"application/json"});
      var url = URL.createObjectURL(blob), x = document.createElement("a"); x.href = url; x.download = "sportsgroup-mes-donnees.json"; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    } catch(e) { toast(errText(e)); }
  }
  /* Lien « mot de passe oublié » : si la double authentification est active, Supabase exige le code (session AAL2)
     avant d'accepter le nouveau mot de passe. On le demande dans le même panneau. */
  function newPasswordPanel(){
    var A = SG_A();
    var el = SG_PANEL(LV("newPwdT"), SG_FIELD("np-pwd", A.newPwd, "password", "", A.pwdHint) +
      '<div class="np-mfa" hidden><p class="sga-hint">' + LV("npMfa") + "</p>" + mfaCodeField("np-code") + "</div>" +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-np>' + A.save + '</button></div><p class="sga-hint np-lost" hidden>' + MFT("lost") + "</p>");
    el.classList.remove("mf-ask"); el.classList.add("np-panel");
    SG_WIRE(el);
    var box = el.querySelector(".np-mfa"), btn = el.querySelector("[data-np]");
    var askCode = function(){ box.hidden = false; el.querySelector(".np-lost").hidden = false; };
    mfaNeeded().then(function(n){ if (n) askCode(); });
    btn.addEventListener("click", function(){
      var v = el.querySelector("#np-pwd").value; if (!SG_ERR(el, v.length < 8 ? A.errPwd : "")) return;
      var code = box.hidden ? "" : mfaCodeOf(el, "np-code"); if (!box.hidden && !SG_ERR(el, code.length !== 6 ? MFT("bad") : "")) return;
      var stage = "mfa"; btn.disabled = true;
      (box.hidden ? Promise.resolve() : sb.auth.mfa.listFactors().then(function(r){ var f = r && r.data && r.data.totp && r.data.totp[0]; if (!f) throw new Error("no factor"); return mfaVerify(f.id, code); }))
        .then(function(){ stage = "pwd"; return sb.auth.updateUser({password:v}); })
        .then(function(res){ if (res && res.error) throw res.error; S.recovery = false; btn.disabled = false; el.hidden = true; el.classList.remove("np-panel"); toast(LV("pwdOk")); })
        .catch(function(e){ btn.disabled = false;
          if (stage === "mfa") { var ci = el.querySelector("#np-code"); ci.value = ""; ci.focus(); SG_ERR(el, mfaErr(e)); return; }
          if (aalErr(e)) { askCode(); el.querySelector("#np-code").focus(); SG_ERR(el, LV("npMfa")); return; }
          SG_ERR(el, authErr(e)); });
    });
  }

  /* ---------- Plus : maillot et carnet « Mon peloton » ; pour tous : story de sortie et défi photo du mois ---------- */
  /* Phase de test : Plus est offert à tous. Quand Plus deviendra payant, passer PLUS_FOR_ALL à false :
     sans abonnement, les maillots redeviennent gris uni et le carnet est gardé mais flouté. */
  var PLUS_FOR_ALL = true;
  function plusOn(){ return PLUS_FOR_ALL; }
  var PF = {
    fr:{jT:"Mon maillot", jSub:"Tes couleurs, à côté de ton prénom sur les groupes, ton profil et les stories.", jA:"Couleur principale", jB:"Deuxième couleur", jM:"Motif",
      motifs:{uni:"Uni", bande:"Bande", rayures:"Rayures", chevron:"Chevron", pois:"Pois", damier:"Damier"}, jSave:"Enregistrer mon maillot", jSaved:"Maillot enregistré.", jGrey:"Sans Plus, le maillot reste gris uni.",
      pT:"Mon peloton", pSub:"Calculé uniquement avec tes sorties SportsGroup.", pMates:"Équipiers fréquents", pTogether:function(n, km){ return n + " sortie" + (n > 1 ? "s" : "") + (km ? " · " + km + " km ensemble" : ""); },
      pDuo:"Binôme du mois", pDuoTxt:function(who, n){ return who + " · " + n + " sortie" + (n > 1 ? "s" : "") + " ensemble ce mois-ci"; }, pTowns:"Communes de départ", pSeason:"Bilan de saison",
      pSeasonTxt:function(n, km, h, p){ return n + " sortie" + (n > 1 ? "s" : "") + " en groupe, " + p + " équipier" + (p > 1 ? "s" : "") + " différent" + (p > 1 ? "s" : "") + "."; },
      pEmpty:"Ton carnet se remplira après tes premières sorties.", pLocked:"Carnet réservé à Plus : il est gardé et réapparaît dès que tu reprends Plus.",
      sT:"Ta story est prête", sSub:function(n){ return "Partage ta sortie « " + n + " » en story (Instagram, Facebook, WhatsApp…)."; }, sMake:"Créer ma story", sPhoto:"Ajouter ma photo (facultatif)",
      sPhotoHint:"La photo reste sur ton appareil, rien n'est envoyé. N'utilise une photo où d'autres personnes sont reconnaissables qu'avec leur accord.", sShare:"Partager", sSave:"Enregistrer l'image",
      sNext:"Prochaine sortie", sJoin:"Rejoins-nous :", sText:"Sortie du jour avec SportsGroup. Rejoins-nous :", sOk:"Apparaître sur les stories des autres membres",
      sOkHint:"Ton prénom, l'initiale de ton nom et ton maillot. Désactivé par défaut.", sHidden:"Les membres qui n'ont pas choisi d'apparaître sont montrés sans prénom.",
      cT:"Défi photo du mois", cSub:"La plus belle photo de peloton du mois gagne 1 mois de Plus. Les membres votent ; l'équipe vérifie chaque photo avant qu'elle soit visible.", cSend:"Proposer ma photo",
      cCaption:"Légende (facultatif)", cConsent:"Toutes les personnes reconnaissables sur la photo sont d'accord pour qu'elle soit publiée ici.", cNeedConsent:"Coche la case : il faut l'accord des personnes photographiées.",
      cSent:"Photo envoyée : elle sera visible après vérification.", cMine:"Ta photo attend la vérification de l'équipe.", cVote:"Voter", cVoted:"Ton vote", cVotes:function(n){ return n + " vote" + (n > 1 ? "s" : ""); },
      cWinner:"Gagnante", cNone:"Pas encore de photo ce mois-ci. Lance-toi !", cRemove:"Retirer ma photo", cOne:"Une photo par mois et par membre.",
      admT:"Défi photo : photos du mois", admOk:"Valider", admNo:"Refuser", admWin:"Gagnante (+1 mois de Plus)", admWon:"Photo gagnante enregistrée : 4 semaines de Plus pour son auteur."},
    nl:{jT:"Mijn trui", jSub:"Jouw kleuren, naast je voornaam bij groepen, op je profiel en in stories.", jA:"Hoofdkleur", jB:"Tweede kleur", jM:"Motief",
      motifs:{uni:"Effen", bande:"Band", rayures:"Strepen", chevron:"Chevron", pois:"Bollen", damier:"Dambord"}, jSave:"Trui bewaren", jSaved:"Trui bewaard.", jGrey:"Zonder Plus blijft de trui effen grijs.",
      pT:"Mijn peloton", pSub:"Alleen berekend met je SportsGroup-ritten.", pMates:"Vaste ploegmaats", pTogether:function(n, km){ return n + " rit(ten)" + (km ? " · " + km + " km samen" : ""); },
      pDuo:"Duo van de maand", pDuoTxt:function(who, n){ return who + " · " + n + " rit(ten) samen deze maand"; }, pTowns:"Vertrekgemeenten", pSeason:"Seizoensbalans",
      pSeasonTxt:function(n, km, h, p){ return n + " groepsrit(ten), " + p + " verschillende ploegmaats."; },
      pEmpty:"Je boekje vult zich na je eerste ritten.", pLocked:"Boekje voor Plus: het blijft bewaard en verschijnt opnieuw zodra je Plus neemt.",
      sT:"Je story is klaar", sSub:function(n){ return "Deel je rit « " + n + " » als story (Instagram, Facebook, WhatsApp…)."; }, sMake:"Mijn story maken", sPhoto:"Mijn foto toevoegen (optioneel)",
      sPhotoHint:"De foto blijft op je toestel, er wordt niets verstuurd. Gebruik een foto met herkenbare personen alleen met hun toestemming.", sShare:"Delen", sSave:"Afbeelding bewaren",
      sNext:"Volgende rit", sJoin:"Doe mee:", sText:"Rit van vandaag met SportsGroup. Doe mee:", sOk:"Verschijnen in stories van andere leden",
      sOkHint:"Je voornaam, de initiaal van je naam en je trui. Standaard uit.", sHidden:"Leden die niet kozen om te verschijnen, staan er zonder voornaam.",
      cT:"Fotowedstrijd van de maand", cSub:"De mooiste pelotonfoto van de maand wint 1 maand Plus. Leden stemmen; het team controleert elke foto voor ze zichtbaar is.", cSend:"Mijn foto insturen",
      cCaption:"Bijschrift (optioneel)", cConsent:"Alle herkenbare personen op de foto gaan akkoord met publicatie hier.", cNeedConsent:"Vink het vakje aan: de gefotografeerde personen moeten akkoord gaan.",
      cSent:"Foto verstuurd: zichtbaar na controle.", cMine:"Je foto wacht op controle door het team.", cVote:"Stemmen", cVoted:"Jouw stem", cVotes:function(n){ return n + " stem(men)"; },
      cWinner:"Winnaar", cNone:"Nog geen foto deze maand. Waag je kans!", cRemove:"Mijn foto verwijderen", cOne:"Eén foto per maand per lid."},
    en:{jT:"My jersey", jSub:"Your colours, next to your first name on groups, your profile and stories.", jA:"Main colour", jB:"Second colour", jM:"Pattern",
      motifs:{uni:"Plain", bande:"Band", rayures:"Stripes", chevron:"Chevron", pois:"Dots", damier:"Checks"}, jSave:"Save my jersey", jSaved:"Jersey saved.", jGrey:"Without Plus, the jersey stays plain grey.",
      pT:"My peloton", pSub:"Computed only from your SportsGroup rides.", pMates:"Frequent teammates", pTogether:function(n, km){ return n + " ride(s)" + (km ? " · " + km + " km together" : ""); },
      pDuo:"Duo of the month", pDuoTxt:function(who, n){ return who + " · " + n + " ride(s) together this month"; }, pTowns:"Start towns", pSeason:"Season summary",
      pSeasonTxt:function(n, km, h, p){ return n + " group ride(s), " + p + " different teammate(s)."; },
      pEmpty:"Your log fills up after your first rides.", pLocked:"Plus-only log: it is kept and comes back as soon as you take Plus again.",
      sT:"Your story is ready", sSub:function(n){ return "Share your ride “" + n + "” as a story (Instagram, Facebook, WhatsApp…)."; }, sMake:"Create my story", sPhoto:"Add my photo (optional)",
      sPhotoHint:"The photo stays on your device, nothing is uploaded. Only use a photo showing recognisable people with their consent.", sShare:"Share", sSave:"Save image",
      sNext:"Next ride", sJoin:"Join us:", sText:"Today's ride with SportsGroup. Join us:", sOk:"Appear on other members' stories",
      sOkHint:"Your first name, last-name initial and jersey. Off by default.", sHidden:"Members who did not opt in are shown without a name.",
      cT:"Photo of the month", cSub:"The best group photo of the month wins 1 month of Plus. Members vote; the team checks each photo before it is shown.", cSend:"Submit my photo",
      cCaption:"Caption (optional)", cConsent:"Everyone recognisable in the photo agrees to it being published here.", cNeedConsent:"Tick the box: the people in the photo must agree.",
      cSent:"Photo sent: it will be visible once checked.", cMine:"Your photo is waiting for the team's check.", cVote:"Vote", cVoted:"Your vote", cVotes:function(n){ return n + " vote(s)"; },
      cWinner:"Winner", cNone:"No photo yet this month. Go for it!", cRemove:"Remove my photo", cOne:"One photo per member per month."},
    de:{jT:"Mein Trikot", jSub:"Deine Farben, neben deinem Vornamen in Gruppen, im Profil und in Stories.", jA:"Hauptfarbe", jB:"Zweite Farbe", jM:"Muster",
      motifs:{uni:"Uni", bande:"Band", rayures:"Streifen", chevron:"Chevron", pois:"Punkte", damier:"Karo"}, jSave:"Trikot speichern", jSaved:"Trikot gespeichert.", jGrey:"Ohne Plus bleibt das Trikot einfarbig grau.",
      pT:"Mein Peloton", pSub:"Nur aus deinen SportsGroup-Ausfahrten berechnet.", pMates:"Häufige Mitfahrende", pTogether:function(n, km){ return n + " Ausfahrt(en)" + (km ? " · " + km + " km zusammen" : ""); },
      pDuo:"Duo des Monats", pDuoTxt:function(who, n){ return who + " · " + n + " Ausfahrt(en) zusammen in diesem Monat"; }, pTowns:"Startorte", pSeason:"Saisonbilanz",
      pSeasonTxt:function(n, km, h, p){ return n + " Gruppenausfahrt(en), " + p + " verschiedene Mitfahrende."; },
      pEmpty:"Dein Heft füllt sich nach deinen ersten Ausfahrten.", pLocked:"Heft nur mit Plus: Es bleibt gespeichert und erscheint wieder, sobald du Plus nimmst.",
      sT:"Deine Story ist fertig", sSub:function(n){ return "Teile deine Ausfahrt „" + n + "“ als Story (Instagram, Facebook, WhatsApp…)."; }, sMake:"Meine Story erstellen", sPhoto:"Mein Foto hinzufügen (optional)",
      sPhotoHint:"Das Foto bleibt auf deinem Gerät, nichts wird hochgeladen. Nutze ein Foto mit erkennbaren Personen nur mit ihrer Zustimmung.", sShare:"Teilen", sSave:"Bild speichern",
      sNext:"Nächste Ausfahrt", sJoin:"Mach mit:", sText:"Heutige Ausfahrt mit SportsGroup. Mach mit:", sOk:"In Stories anderer Mitglieder erscheinen",
      sOkHint:"Dein Vorname, der Anfangsbuchstabe deines Nachnamens und dein Trikot. Standardmäßig aus.", sHidden:"Mitglieder, die nicht zugestimmt haben, erscheinen ohne Namen.",
      cT:"Foto des Monats", cSub:"Das schönste Gruppenfoto des Monats gewinnt 1 Monat Plus. Mitglieder stimmen ab; das Team prüft jedes Foto, bevor es sichtbar ist.", cSend:"Mein Foto einreichen",
      cCaption:"Bildunterschrift (optional)", cConsent:"Alle erkennbaren Personen auf dem Foto sind mit der Veröffentlichung hier einverstanden.", cNeedConsent:"Kreuze das Kästchen an: Die fotografierten Personen müssen zustimmen.",
      cSent:"Foto gesendet: sichtbar nach Prüfung.", cMine:"Dein Foto wartet auf die Prüfung durch das Team.", cVote:"Abstimmen", cVoted:"Deine Stimme", cVotes:function(n){ return n + " Stimme(n)"; },
      cWinner:"Gewinner", cNone:"Noch kein Foto in diesem Monat. Trau dich!", cRemove:"Mein Foto entfernen", cOne:"Ein Foto pro Mitglied und Monat."}
  };
  function PT(k){ var t = PF[LANG] || PF.fr; return t[k] != null ? t[k] : PF.fr[k]; }

  /* Maillot : SVG à deux couleurs et un motif */
  var JGREY = {a:"#b9bdc3", b:"#b9bdc3", m:"uni"}, JMOTIFS = ["uni","bande","rayures","chevron","pois","damier"], jSeq = 0;
  function jerseyOf(id){ var p = id === S.uid ? S.prof : S.people.get(id); return plusOn() && p && p.jersey && p.jersey.a ? p.jersey : JGREY; }
  function jerseySvg(j, size, title){
    j = j || JGREY; var id = "sgj" + (++jSeq), a = j.a, b = j.b, m = j.m, pat = "";
    if (m === "bande") pat = '<rect x="0" y="17" width="40" height="7" fill="' + b + '"/>';
    else if (m === "rayures") pat = [9, 16, 23, 30].map(function(x){ return '<rect x="' + x + '" y="0" width="3.5" height="40" fill="' + b + '"/>'; }).join("");
    else if (m === "chevron") pat = '<path d="M0 12 L20 25 L40 12 L40 19 L20 32 L0 19Z" fill="' + b + '"/>';
    else if (m === "pois") for (var y = 10; y < 40; y += 7) for (var x = (y % 14 ? 6 : 9.5); x < 40; x += 7) pat += '<circle cx="' + x + '" cy="' + y + '" r="1.9" fill="' + b + '"/>';
    else if (m === "damier") for (var yy = 0; yy < 40; yy += 6) for (var xx = ((yy / 6) % 2) * 6; xx < 40; xx += 12) pat += '<rect x="' + xx + '" y="' + yy + '" width="6" height="6" fill="' + b + '"/>';
    var shirt = "M13 4 L7 6.5 L1.5 13.5 L7 18.5 L10 15.5 L10 37 L30 37 L30 15.5 L33 18.5 L38.5 13.5 L33 6.5 L27 4 Q20 9.5 13 4Z";
    return '<svg class="sg-jsvg" width="' + size + '" height="' + size + '" viewBox="0 0 40 40" role="img" aria-label="' + esc(title || PT("jT")) + '"><defs><clipPath id="' + id + '"><path d="' + shirt + '"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect width="40" height="40" fill="' + a + '"/>' + pat + '</g><path d="' + shirt + '" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M15 5 Q20 9 25 5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/></svg>';
  }
  SG_LV.jerseySvg = jerseySvg;
  function jerseyEditor(){
    var j = (S.prof && S.prof.jersey) || {a:"#1f6feb", b:"#ffffff", m:"bande"};
    return '<section class="card stack sg-jer-ed"><div class="row" style="gap:14px;align-items:center"><span class="sg-jer-prev">' + jerseySvg(plusOn() ? j : JGREY, 72) + '</span><div><h2>' + PT("jT") + '</h2><p class="muted" style="font-size:14px">' + PT("jSub") + "</p></div></div>" +
      '<div class="lb-grid"><label>' + PT("jA") + '<input type="color" data-jer="a" value="' + esc(j.a) + '"></label><label>' + PT("jB") + '<input type="color" data-jer="b" value="' + esc(j.b) + '"></label></div>' +
      '<div class="sg-jer-motifs" role="radiogroup" aria-label="' + esc(PT("jM")) + '">' + JMOTIFS.map(function(m){ return '<button type="button" role="radio" aria-checked="' + (m === j.m) + '" data-jer-m="' + m + '">' + jerseySvg({a:j.a, b:j.b, m:m}, 34, PT("motifs")[m]) + "<small>" + PT("motifs")[m] + "</small></button>"; }).join("") + "</div>" +
      '<button class="btn btn-main" data-jer-save>' + PT("jSave") + '</button><p class="hint">' + PT("jGrey") + "</p></section>";
  }

  /* Carnet « Mon peloton » : uniquement à partir des sorties SportsGroup passées */
  /* Plus de kilomètres estimés (vitesse théorique × durée prévue, trop approximatif : Martin, 08/12/2026) */
  function kmOfG(){ return 0; }
  function pelotonHtml(){
    var P = S.past || [], mates = {}, towns = {}, month = TODAY.slice(0, 7), duo = {};
    P.forEach(function(g){ var km = kmOfG(g);
      if (!isVirt(g)) towns[g.lieu] = (towns[g.lieu] || 0) + 1;
      g.membres.forEach(function(m){ var id = m[4]; if (!id) return; var x = mates[id] = mates[id] || {n:0, km:0}; x.n++; x.km += km; if (g.jour.slice(0, 7) === month) duo[id] = (duo[id] || 0) + 1; }); });
    var ids = Object.keys(mates).sort(function(a, b){ return mates[b].n - mates[a].n || mates[b].km - mates[a].km; });
    var name = function(id){ var p = S.people.get(id); return p ? esc(p.prenom + " " + (p.init || "")) : "?"; };
    var body;
    if (!P.length) body = '<p class="muted">' + PT("pEmpty") + "</p>";
    else {
      var d = Object.keys(duo).sort(function(a, b){ return duo[b] - duo[a]; })[0], km = Math.round(P.reduce(function(t, g){ return t + kmOfG(g); }, 0)), h = Math.round(P.reduce(function(t, g){ return t + g.duree; }, 0));
      body = (d ? '<div class="pl-duo"><span class="pl-k">' + PT("pDuo") + "</span><b>" + jerseySvg(jerseyOf(d), 26) + " " + PT("pDuoTxt")(name(d), duo[d]) + "</b></div>" : "") +
        (ids.length ? '<div><span class="pl-k">' + PT("pMates") + '</span><ul class="pl-mates">' + ids.slice(0, 6).map(function(id){ return "<li>" + jerseySvg(jerseyOf(id), 24) + "<b>" + name(id) + "</b><small>" + PT("pTogether")(mates[id].n, Math.round(mates[id].km)) + "</small></li>"; }).join("") + "</ul></div>" : "") +
        (Object.keys(towns).length ? '<div><span class="pl-k">' + PT("pTowns") + '</span><p class="pl-towns">' + Object.keys(towns).sort(function(a, b){ return towns[b] - towns[a]; }).slice(0, 10).map(function(t){ return "<span>" + esc(lieu(t)) + " · " + towns[t] + "</span>"; }).join("") + "</p></div>" : "") +
        '<div><span class="pl-k">' + PT("pSeason") + "</span><p>" + PT("pSeasonTxt")(P.length, km, h, ids.length) + "</p></div>";
    }
    var locked = !plusOn() && P.length;
    return '<section class="card stack sg-peloton"><div><span class="plusb">Plus</span><h2>' + PT("pT") + '</h2><p class="muted" style="font-size:14px">' + PT("pSub") + "</p></div>" +
      '<div class="pl-body' + (locked ? ' pl-locked" aria-hidden="true' : "") + '">' + body + "</div>" + (locked ? '<p class="hint"><a href="#plus">' + PT("pLocked") + "</a></p>" : "") + "</section>";
  }

  /* Story de sortie : proposée 1 h après la fin, pendant 7 jours, à chaque participant */
  function storyRide(){
    var now = Date.now();
    return (S.past || []).filter(function(g){ var e = endOf(g).getTime(); return now - e >= 3600e3 && now - e < 7 * 864e5; })
      .sort(function(a, b){ return endOf(b) - endOf(a); })[0] || null;
  }
  function storyCard(){
    var g = storyRide(); if (!g) return "";
    return '<section class="card stack sg-story-card"><div><h2>📸 ' + PT("sT") + '</h2><p class="muted" style="font-size:14px">' + esc(PT("sSub")(gname(g))) + '</p></div><button class="btn btn-main" data-story="' + esc(g.id) + '">' + PT("sMake") + "</button></section>";
  }
  function loadImg(src){ return new Promise(function(ok, ko){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = ko; i.src = src; }); }
  function svgImg(svg){ return loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))); }
  function wrapText(c, txt, maxW){ var words = String(txt).split(/\s+/), lines = [], cur = "";
    words.forEach(function(w){ var t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines.slice(0, 3); }
  async function drawStory(g, photo){
    var W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H; var c = cv.getContext("2d");
    var cs = getComputedStyle(document.documentElement), acc = (cs.getPropertyValue("--accent") || cs.getPropertyValue("--brand") || "").trim() || "#e4572e";
    var font = (cs.getPropertyValue("--font") || "").trim() || "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
    if (photo) { var r = Math.max(W / photo.width, H / photo.height), pw = photo.width * r, ph = photo.height * r; c.drawImage(photo, (W - pw) / 2, (H - ph) / 2, pw, ph); }
    else { var gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, acc); gr.addColorStop(1, "#14181f"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(255,255,255,.10)"; c.lineWidth = 3; for (var k = 0; k < 9; k++) { c.beginPath(); c.arc(W * 0.85, H * 0.18, 140 + k * 70, 0, Math.PI * 2); c.stroke(); } }
    var sh = c.createLinearGradient(0, H * 0.35, 0, H); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(0.45, "rgba(0,0,0,.55)"); sh.addColorStop(1, "rgba(0,0,0,.85)"); c.fillStyle = sh; c.fillRect(0, 0, W, H);
    var tg = c.createLinearGradient(0, 0, 0, 260); tg.addColorStop(0, "rgba(0,0,0,.45)"); tg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = tg; c.fillRect(0, 0, W, 260);
    c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = "800 54px " + font; c.fillText(SPORT_BUILD.brand || "SportsGroup", 72, 130);
    var y = 980;
    c.font = "600 40px " + font; c.fillStyle = "rgba(255,255,255,.85)"; c.fillText(fmtDate(g.jour, {weekday:"long", day:"numeric", month:"long"}) + " · " + g.heure.replace(":", " h "), 72, y); y += 96;
    c.font = "800 82px " + font; c.fillStyle = "#fff"; wrapText(c, gname(g), W - 144).forEach(function(l){ c.fillText(l, 72, y); y += 92; });
    if (!isVirt(g)) { c.font = "600 44px " + font; c.fillStyle = "rgba(255,255,255,.9)"; c.fillText("📍 " + lieu(g.lieu), 72, y + 6); y += 70; }
    var km = Math.round(kmOfG(g)), stats = [];
    if (km) stats.push([km, "km"]); stats.push([g.membres.length + 1, "👥"]); if (g.deniv) stats.push([fmtN(g.deniv), "m D+"]); if (g.temp) stats.push([String(g.temp), ""]);
    y += 40; var x = 72;
    stats.forEach(function(s){ c.font = "800 76px " + font; c.fillStyle = "#fff"; c.fillText(String(s[0]), x, y + 70); var w = c.measureText(String(s[0])).width;
      c.font = "600 36px " + font; c.fillStyle = "rgba(255,255,255,.8)"; c.fillText(s[1], x + w + 10, y + 70); x += w + c.measureText(s[1]).width + 70; });
    y += 150;
    /* Rangée des maillots : prénom seulement pour qui a accepté d'apparaître (toi, tu partages) */
    var ppl = [{id:S.uid, me:true}].concat(g.membres.map(function(m){ return {id:m[4]}; })).filter(function(p){ return p.id; }).slice(0, 8), sz = 112, gap = 18;
    for (var i = 0; i < ppl.length; i++) {
      var p = ppl[i], pr = p.me ? S.prof : S.people.get(p.id), show = p.me || (pr && pr.story_ok);
      var img = await svgImg(jerseySvg(show ? jerseyOf(p.id) : JGREY, sz)); var px = 72 + i * (sz + gap);
      c.drawImage(img, px, y, sz, sz);
      if (show && pr) { c.font = "700 30px " + font; c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText((pr.prenom + " " + (pr.initiale || pr.init || "")).trim().slice(0, 12), px + sz / 2, y + sz + 34); c.textAlign = "left"; }
    }
    if (g.membres.length + 1 > ppl.length) { c.font = "700 40px " + font; c.fillStyle = "#fff"; c.fillText("+" + (g.membres.length + 1 - ppl.length), 72 + ppl.length * (sz + gap), y + 70); }
    y += sz + 100;
    var nx = GROUPES.filter(function(x){ return x.id !== g.id && x.leader && x.leader === g.leader && atMine(x.jour, x.heure) > new Date(); }).sort(function(a, b){ return a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.heure < b.heure ? -1 : 1; })[0];
    if (nx) { c.fillStyle = "rgba(255,255,255,.14)"; roundRect(c, 72, y, W - 144, 120, 28); c.fill();
      c.font = "600 30px " + font; c.fillStyle = "rgba(255,255,255,.8)"; c.fillText(PT("sNext"), 108, y + 48);
      c.font = "700 38px " + font; c.fillStyle = "#fff"; c.fillText((fmtDate(nx.jour, {weekday:"short", day:"numeric", month:"short"}) + " · " + nx.heure + (isVirt(nx) ? "" : " · " + lieu(nx.lieu))).slice(0, 44), 108, y + 96); }
    c.font = "600 34px " + font; c.fillStyle = "rgba(255,255,255,.9)"; c.fillText(PT("sJoin"), 72, H - 150);
    c.font = "800 44px " + font; c.fillStyle = "#fff"; c.fillText(String(typeof REFLINK === "string" && REFLINK ? REFLINK : location.host).slice(0, 40), 72, H - 92);
    return cv;
  }
  function roundRect(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function storyPanel(id){
    var g = (S.past || []).find(function(x){ return x.id === id; }); if (!g) return;
    var el = SG_PANEL(PT("sT"), '<div class="sg-story"><canvas class="sg-story-prev" width="270" height="480" aria-label="' + esc(PT("sT")) + '"></canvas>' +
      '<label class="btn btn-ghost sg-story-ph">' + PT("sPhoto") + '<input type="file" accept="image/*" hidden data-story-photo></label><p class="hint">' + PT("sPhotoHint") + "</p>" +
      '<label class="chk"><input type="checkbox" data-story-ok' + (S.prof && S.prof.story_ok ? " checked" : "") + "> <span>" + PT("sOk") + "<br><small class=\"muted\">" + PT("sOkHint") + "</small></span></label>" +
      '<p class="hint">' + PT("sHidden") + '</p><div class="row"><button class="btn btn-main" data-story-share>' + PT("sShare") + '</button><button class="btn btn-ghost" data-story-save>' + PT("sSave") + "</button></div></div>");
    var photo = null, cv = null, prev = el.querySelector(".sg-story-prev");
    var redraw = function(){ return drawStory(g, photo).then(function(c){ cv = c; prev.getContext("2d").drawImage(c, 0, 0, 270, 480); }); };
    redraw();
    el.querySelector("[data-story-photo]").addEventListener("change", function(e){ var f = e.target.files && e.target.files[0]; if (!f) return;
      var u = URL.createObjectURL(f); loadImg(u).then(function(i){ photo = i; return redraw(); }).finally(function(){ setTimeout(function(){ URL.revokeObjectURL(u); }, 2000); }); });
    el.querySelector("[data-story-ok]").addEventListener("change", function(e){ var v = e.target.checked;
      sb.from("profiles").update({story_ok:v}).eq("id", S.uid).then(chk).then(function(){ if (S.prof) S.prof.story_ok = v; }, fail); });
    var blob = function(){ return new Promise(function(ok){ cv.toBlob(ok, "image/jpeg", 0.9); }); };
    var save = function(b){ var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "story-sportsgroup.jpg"; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
    el.querySelector("[data-story-save]").addEventListener("click", function(){ if (cv) blob().then(save); });
    el.querySelector("[data-story-share]").addEventListener("click", function(){ if (!cv) return;
      blob().then(function(b){ var file = new File([b], "story-sportsgroup.jpg", {type:"image/jpeg"}), url = typeof REFLINK === "string" && REFLINK ? "https://" + REFLINK : siteUrl();
        if (navigator.canShare && navigator.canShare({files:[file]})) navigator.share({files:[file], text:PT("sText") + " " + url}).catch(function(){});
        else save(b); }); });
  }

  /* Défi photo du mois (Défis) */
  S.contest = null;
  function monthNow(){ return new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Brussels", year:"numeric", month:"2-digit"}).format(new Date()).slice(0, 7); }
  function loadContest(){
    if (!S.uid || S.contestBusy) return; S.contestBusy = true; var m = monthNow();
    Promise.all([sb.from("photo_contest").select("id,user_id,sport,path,caption,approved,winner,created_at").eq("month", m).eq("sport", SPORT_KEY).order("created_at"),
      sb.rpc("sg_contest_votes", {p_month:m}), sb.from("photo_votes").select("entry_id").eq("user_id", S.uid).eq("month", m)]).then(function(r){
      var en = (r[0].data || []), votes = {}; (r[1].data || []).forEach(function(v){ votes[v.entry_id] = v.n; });
      var paths = en.map(function(e){ return e.path; });
      return (paths.length ? sb.storage.from("contest").createSignedUrls(paths, 3600) : Promise.resolve({data:[]})).then(function(u){
        var urls = {}; (u.data || []).forEach(function(x, i){ if (x && x.signedUrl) urls[paths[i]] = x.signedUrl; });
        var mine = (r[2].data || [])[0] ? r[2].data[0].entry_id : null, sig = JSON.stringify([en, votes, mine]), same_ = S.contest && S.contest.sig === sig;
        S.contest = {m:m, entries:en, votes:votes, mine:mine, urls:same_ ? S.contest.urls : urls, at:Date.now(), sig:sig};
        if (!same_) soft();
      });
    }).catch(function(e){ console.warn("SportsGroup contest", e); }).finally(function(){ S.contestBusy = false; });
  }
  function contestHtml(){
    if (!S.uid) return "";
    var C = S.contest; if (!C || Date.now() - C.at > 5e3 || C.m !== monthNow()) setTimeout(loadContest, 0);
    if (!C) return '<section class="card stack sg-contest"><h2>' + PT("cT") + '</h2><p class="muted">' + PT("cSub") + "</p></section>";
    var mineE = C.entries.find(function(e){ return e.user_id === S.uid; }), shown = C.entries.filter(function(e){ return e.approved; });
    var name = function(id){ var p = id === S.uid ? S.prof : S.people.get(id); return p ? esc(p.prenom + " " + (p.initiale || p.init || "")) : ""; };
    var grid = shown.length ? '<div class="sg-ct-grid">' + shown.map(function(e){ var mine = e.user_id === S.uid, voted = C.mine === e.id;
      return '<figure class="sg-ct' + (e.winner ? " win" : "") + '">' + (C.urls[e.path] ? '<img src="' + esc(C.urls[e.path]) + '" alt="' + esc(e.caption || PT("cT")) + '" loading="lazy">' : "") +
        "<figcaption>" + (e.winner ? '<b class="tb l1">🏆 ' + PT("cWinner") + "</b> " : "") + (e.caption ? esc(e.caption) + "<br>" : "") + '<small class="muted">' + name(e.user_id) + " · " + PT("cVotes")(C.votes[e.id] || 0) + "</small>" +
        (mine ? "" : '<button class="btn ' + (voted ? "btn-main" : "btn-ghost") + ' sg-ct-vote" data-ct-vote="' + e.id + '"' + (voted ? ' aria-pressed="true"' : "") + ">" + (voted ? "✓ " + PT("cVoted") : PT("cVote")) + "</button>") + "</figcaption></figure>"; }).join("") + "</div>"
      : '<p class="muted">' + PT("cNone") + "</p>";
    var form = mineE ? '<p class="hint">' + (mineE.approved ? "" : PT("cMine") + " ") + '<button class="linkbtn" data-ct-del="' + mineE.id + '">' + PT("cRemove") + "</button></p>"
      : '<details class="sg-ct-form"><summary class="btn btn-ghost">' + PT("cSend") + '</summary><div class="stack" style="gap:10px;margin-top:10px"><input type="file" accept="image/*" data-ct-file>' +
        '<label>' + PT("cCaption") + '<input maxlength="140" data-ct-cap></label><label class="chk"><input type="checkbox" data-ct-consent> <span>' + PT("cConsent") + "</span></label>" +
        '<button class="btn btn-main" data-ct-send>' + PT("cSend") + '</button><p class="hint">' + PT("cOne") + "</p></div></details>";
    return '<section class="card stack sg-contest"><div><h2>📷 ' + PT("cT") + '</h2><p class="muted" style="font-size:14px">' + PT("cSub") + "</p></div>" + grid + form + "</section>";
  }
  /* Recadrage et réenregistrement en JPEG : retire le GPS et les infos de l'appareil */
  function toJpeg(file, max){ return new Promise(function(ok, ko){ var u = URL.createObjectURL(file);
    loadImg(u).then(function(i){ var r = Math.min(1, max / Math.max(i.width, i.height)), cv = document.createElement("canvas"); cv.width = Math.round(i.width * r); cv.height = Math.round(i.height * r);
      cv.getContext("2d").drawImage(i, 0, 0, cv.width, cv.height); cv.toBlob(function(b){ URL.revokeObjectURL(u); b ? ok(b) : ko(new Error("image")); }, "image/jpeg", 0.85); }, function(e){ URL.revokeObjectURL(u); ko(e); }); }); }
  function contestAdminHtml(){
    var C = S.contestAdm; if (!C) return "";
    return '<section class="card stack adm-side"><h2>' + PF.fr.admT + "</h2><div>" + (C.entries.map(function(e){
      return '<div class="q-row"><div class="row" style="gap:10px">' + (C.urls[e.path] ? '<img src="' + esc(C.urls[e.path]) + '" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:10px">' : "") +
        "<div><b>" + esc(e.sport) + "</b> · " + esc(e.caption || "—") + '<br><small class="muted">' + (e.winner ? "🏆 " : e.approved ? "✓ " : "") + (C.votes[e.id] || 0) + " vote(s)</small></div></div>" +
        '<div class="row">' + (e.approved ? (e.winner ? "" : '<button class="btn btn-ghost" data-ct-win="' + e.id + '">' + PF.fr.admWin + "</button>") : '<button class="btn btn-main" data-ct-ok="' + e.id + '">' + PF.fr.admOk + "</button>") +
        '<button class="btn btn-ghost" data-ct-no="' + e.id + '">' + PF.fr.admNo + "</button></div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>";
  }
  function loadContestAdmin(){
    var m = monthNow();
    return Promise.all([sb.from("photo_contest").select("*").eq("month", m).order("created_at"), sb.rpc("sg_contest_votes", {p_month:m})]).then(function(r){
      var en = r[0].data || [], votes = {}; (r[1].data || []).forEach(function(v){ votes[v.entry_id] = v.n; }); var paths = en.map(function(e){ return e.path; });
      return (paths.length ? sb.storage.from("contest").createSignedUrls(paths, 3600) : Promise.resolve({data:[]})).then(function(u){
        var urls = {}; (u.data || []).forEach(function(x, i){ if (x && x.signedUrl) urls[paths[i]] = x.signedUrl; });
        var sig = JSON.stringify([en, votes]); if (S.contestAdm && S.contestAdm.sig === sig) return;
        S.contestAdm = {entries:en, votes:votes, urls:urls, sig:sig}; soft(); });
    }).catch(function(){});
  }

  /* Branchements dans les pages */
  var _vPlus2 = vPlus;
  vPlus = function(){ var h = _vPlus2.apply(this, arguments); return S.uid ? h + jerseyEditor() + pelotonHtml() : h; };
  var _vMes2 = vMes;
  vMes = function(){ var h = _vMes2.apply(this, arguments); if (!S.uid) return h; var sc = storyCard(), at = h.indexOf("<section");
    if (sc) h = at >= 0 ? h.slice(0, at) + sc + h.slice(at) : h + sc; return h + pelotonHtml(); };
  var _vDefis2 = vDefis;
  vDefis = function(){ return _vDefis2.apply(this, arguments) + contestHtml(); };
  var _vAdmin2 = vAdmin;
  vAdmin = function(){ var h = _vAdmin2.apply(this, arguments); if (role === "admin" && S.admin) { if (!S.contestAdm || Date.now() - (S.contestAdmAt || 0) > 5e3) { S.contestAdmAt = Date.now(); setTimeout(loadContestAdmin, 0); } h += contestAdminHtml(); } return h; };
  var _finish2 = finish;
  finish = function(){
    _finish2();
    /* Maillot à côté du prénom (membres des groupes, avis, podiums) et sur le profil */
    document.querySelectorAll("#main a.mlink[data-member]").forEach(function(a){
      if (a.nextElementSibling && a.nextElementSibling.classList.contains("sg-jer")) return;
      var k = MP_SEEN[a.dataset.member] || null, id = k ? idOfKey(k) : null; if (!id) return;
      var s = document.createElement("span"); s.className = "sg-jer"; s.innerHTML = jerseySvg(jerseyOf(id), 18); a.after(s); });
    if (/^#membre-/.test(location.hash)) { var e = MP_FIND(location.hash.slice(8)), h1 = document.querySelector("#main h1");
      if (e && h1 && !h1.querySelector(".sg-jer")) { var s2 = document.createElement("span"); s2.className = "sg-jer"; s2.innerHTML = jerseySvg(jerseyOf(e.id), 30); h1.appendChild(s2); } }
  };
  /* Consentement « apparaître sur les stories » : se retire aussi simplement qu'il se donne, depuis le profil */
  var _profile2 = SG_PROFILE;
  SG_PROFILE = function(){
    _profile2.apply(this, arguments);
    var el = document.getElementById("sglegal"), body = el && el.querySelector(".sgl-body"); if (!S.uid || !body || body.querySelector("[data-prof-story]")) return;
    var box = document.createElement("label"); box.className = "chk sg-prof-story";
    box.innerHTML = '<input type="checkbox" data-prof-story' + (S.prof && S.prof.story_ok ? " checked" : "") + "> <span>" + PT("sOk") + '<br><small class="muted">' + PT("sOkHint") + "</small></span>";
    body.appendChild(box);
    box.querySelector("input").addEventListener("change", function(e){ var v = e.target.checked;
      sb.from("profiles").update({story_ok:v}).eq("id", S.uid).then(chk).then(function(){ if (S.prof) S.prof.story_ok = v; }, fail); });
  };
  var _bind2 = bind;
  bind = function(h){
    _bind2.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    if (h === "plus" && q(".sg-jer-ed")) {
      var ed = q(".sg-jer-ed"), cur = Object.assign({a:"#1f6feb", b:"#ffffff", m:"bande"}, (S.prof && S.prof.jersey) || {});
      var paint = function(){ ed.querySelector(".sg-jer-prev").innerHTML = jerseySvg(plusOn() ? cur : JGREY, 72);
        ed.querySelectorAll("[data-jer-m]").forEach(function(b){ b.setAttribute("aria-checked", b.dataset.jerM === cur.m); b.innerHTML = jerseySvg({a:cur.a, b:cur.b, m:b.dataset.jerM}, 34, PT("motifs")[b.dataset.jerM]) + "<small>" + PT("motifs")[b.dataset.jerM] + "</small>"; }); };
      ed.querySelectorAll("[data-jer]").forEach(function(i){ i.addEventListener("input", function(){ cur[i.dataset.jer] = i.value; paint(); }); });
      ed.querySelectorAll("[data-jer-m]").forEach(function(b){ b.addEventListener("click", function(){ cur.m = b.dataset.jerM; paint(); }); });
      rebind(ed.querySelector("[data-jer-save]"), function(){ var v = {a:cur.a, b:cur.b, m:cur.m};
        sb.from("profiles").update({jersey:v}).eq("id", S.uid).then(chk).then(function(){ if (S.prof) S.prof.jersey = v; var me = S.people.get(S.uid); if (me) me.jersey = v; toast(PT("jSaved")); }, fail); });
    }
    if (h === "mes-sorties") { var st = q("[data-story]"); if (st) rebind(st, function(){ storyPanel(st.dataset.story); }); }
    if (h === "defis" && q(".sg-contest")) {
      document.querySelectorAll("#main [data-ct-vote]").forEach(function(b){ b.addEventListener("click", function(){
        var id = +b.dataset.ctVote, C = S.contest, was = C.mine;
        (was ? sb.from("photo_votes").delete().eq("user_id", S.uid).eq("month", C.m) : Promise.resolve({})).then(chk).then(function(){
          return was === id ? null : sb.from("photo_votes").insert({entry_id:id, user_id:S.uid, month:C.m}).then(chk); })
          .then(function(){ S.contest.at = 0; loadContest(); }, fail); }); });
      var del = q("[data-ct-del]"); if (del) rebind(del, function(){ var e = S.contest.entries.find(function(x){ return x.id === +del.dataset.ctDel; }); if (!e) return;
        sb.from("photo_contest").delete().eq("id", e.id).then(chk).then(function(){ return sb.storage.from("contest").remove([e.path]); }).then(function(){ S.contest.at = 0; loadContest(); }, fail); });
      var send = q("[data-ct-send]"); if (send) rebind(send, function(){
        var f = q("[data-ct-file]").files[0]; if (!f) { q("[data-ct-file]").focus(); return; }
        if (!q("[data-ct-consent]").checked) { toast(PT("cNeedConsent")); return; }
        var cap = q("[data-ct-cap]").value.trim().slice(0, 140), path = S.uid + "/contest-" + Date.now().toString(36) + ".jpg"; send.disabled = true;
        toJpeg(f, 1600).then(function(b){ return sb.storage.from("contest").upload(path, b, {contentType:"image/jpeg", upsert:false}).then(chk); })
          .then(function(){ return sb.from("photo_contest").insert({user_id:S.uid, month:monthNow(), sport:SPORT_KEY, path:path, caption:cap, consent:true}).then(chk); })
          .then(function(){ toast(PT("cSent")); S.contest.at = 0; loadContest(); }, function(e){ send.disabled = false; sb.storage.from("contest").remove([path]).catch(function(){}); fail(e); }); });
    }
    if (h === "admin") {
      var act = function(sel, fn){ document.querySelectorAll("#main " + sel).forEach(function(b){ b.addEventListener("click", function(){ fn(+b.getAttribute(sel.slice(1, -1)), b); }); }); };
      var again = function(){ S.contestAdm = null; S.contestAdmAt = Date.now(); return loadContestAdmin(); };
      act("[data-ct-ok]", function(id){ sb.from("photo_contest").update({approved:true}).eq("id", id).then(chk).then(again, fail); });
      act("[data-ct-no]", function(id){ var e = S.contestAdm.entries.find(function(x){ return x.id === id; }); if (!e || !confirm("Refuser et supprimer cette photo ?")) return;
        sb.from("photo_contest").delete().eq("id", id).then(chk).then(function(){ return sb.storage.from("contest").remove([e.path]); }).then(again, fail); });
      act("[data-ct-win]", function(id){ if (!confirm(PF.fr.admWin + " ?")) return; sb.rpc("sg_contest_win", {p_entry:id}).then(chk).then(function(ok){ toast(ok ? PF.fr.admWon : "Déjà une gagnante ce mois-ci."); return again(); }, fail); });
    }
  };

  /* ---------- Parcours (GPX ou lien), accompagnement, publication simplifiée, Grand Départ mensuel ---------- */
  var RT = {
    fr:{mapL:function(k, l){ return "Tracé du parcours, " + k + " km" + (l ? ", en boucle" : "") + ". Départ en vert."; }, profL:function(a, b){ return "Profil d'altitude, de " + a + " à " + b + " m"; }, dist:"distance", dplusS:"dénivelé +", top:"point culminant",
      est:function(v){ return "estimé à " + v + " km/h"; }, climb:function(k, p, g, at){ return "Plus longue montée : " + k + " km à " + p + " % de moyenne (+" + g + " m), à partir du km " + at + "."; },
      estHint:"Estimation selon l'allure du groupe et le dénivelé (5 min de plus par 100 m de montée au-delà du plat).", ask:"Ajoute un fichier .gpx ou un lien : chacun verra le tracé, la distance, le dénivelé, le profil et l'heure d'arrivée estimée avant de rejoindre.", askBtn:"Ajouter un parcours", 
      priv:"Ton parcours sera visible par toutes les personnes qui voient la sortie. Fais-le partir du point de rendez-vous, jamais de chez toi. Pour un .gpx, les 500 premiers et derniers mètres sont retirés automatiquement, sauf près du point de rendez-vous.", route:"Parcours (facultatif)", none:"Pas de parcours", reuse:"Reprendre un parcours", link:"Lien Strava, Komoot ou RideWithGPS", linkPh:"https://www.komoot.com/tour/…", gpx:"ou déposer un fichier .gpx",
      km:"Distance (km)", dplus:"Dénivelé (m)", badLink:"Lien non reconnu : colle un lien Strava, Komoot ou RideWithGPS.", badGpx:"Ce fichier .gpx n'a pas pu être lu.", cutHint:"Touche le tracé pour marquer un raccourci (où on peut couper).",
      cut:function(k){ return "Raccourci possible au km " + k; }, cutClear:"Retirer le raccourci", diff:"Difficulté", diffL:["Facile","Accessible","Moyen","Exigeant","Très exigeant"], see:"Voir le parcours",
      dl:"Télécharger le .gpx", pass:"Passages estimés", start:"Départ", finish:"Arrivée", atCut:"Raccourci", sup:"Accompagné de", supL:{balai:"Voiture balai", ravito:"Ravitaillement", meca:"Mécano", covoit:"Covoiturage"}, opts:"Options", covFrom:function(l){ return "Covoiturage au départ de " + l; }, covHint:"Covoiturage entre membres : organisez-vous dans le chat du groupe, rendez-vous dans un lieu public, jamais au domicile. Pas de bénéfice : au plus un partage des frais réels (carburant, péage).",
      more:"Plus d'options", moreHint:"Durée, nom, photo, ambiance, parcours, accompagnement, visibilité…", moreHintNo:"Durée, nom, photo, ambiance, visibilité…", redo:"Refaire ma dernière sortie", redoAsk:function(d, h, l){ return "Publier la même sortie " + d + " à " + h + " (" + l + ") ?"; },
      redoNone:"Pas encore de sortie à refaire.", gd:"Grand Départ SportsGroup", gdSub:"Un parcours pour tous, plusieurs vagues d'allure. Les plus lents partent en premier : tout le monde se retrouve à l'arrivée.",
      wave:function(a){ return "Vague " + a + " km/h"; }, waveJoin:"Rejoindre cette vague", waveIn:"Tu es inscrit·e", waveFull:"Complet", waveN:function(n, m){ return n + " / " + m + " inscrits"; }, waveLeader:"Chef de file",
      waves:"Les vagues", otherWaves:"Les autres vagues du Grand Départ", joined:"Inscription enregistrée. À bientôt au départ !", gdSafety:"Moins de 50 par vague, comme le veut le code de la route."},
    nl:{mapL:function(k, l){ return "Parcours, " + k + " km" + (l ? ", lus" : "") + ". Vertrek in het groen."; }, profL:function(a, b){ return "Hoogteprofiel, van " + a + " tot " + b + " m"; }, dist:"afstand", dplusS:"hoogtemeters", top:"hoogste punt",
      est:function(v){ return "geschat aan " + v + " km/u"; }, climb:function(k, p, g, at){ return "Langste klim: " + k + " km aan gemiddeld " + p + " % (+" + g + " m), vanaf km " + at + "."; },
      estHint:"Schatting volgens het tempo van de groep en de hoogtemeters (5 min extra per 100 m klimmen boven vlak terrein).", ask:"Voeg een .gpx-bestand of een link toe: iedereen ziet dan het parcours, de afstand, de hoogtemeters, het profiel en het geschatte aankomstuur voor hij meedoet.", askBtn:"Een parcours toevoegen", 
      priv:"Je parcours is zichtbaar voor iedereen die de rit ziet. Laat het vertrekken aan het verzamelpunt, nooit bij jou thuis. Bij een .gpx worden de eerste en laatste 500 meter automatisch verwijderd, behalve vlak bij het verzamelpunt.", route:"Parcours (optioneel)", none:"Geen parcours", reuse:"Een parcours hergebruiken", link:"Link van Strava, Komoot of RideWithGPS", linkPh:"https://www.komoot.com/tour/…", gpx:"of een .gpx-bestand toevoegen",
      km:"Afstand (km)", dplus:"Hoogtemeters", badLink:"Link niet herkend: plak een link van Strava, Komoot of RideWithGPS.", badGpx:"Dit .gpx-bestand kon niet gelezen worden.", cutHint:"Tik op het parcours om een afsnijpunt te markeren.",
      cut:function(k){ return "Afsnijden mogelijk bij km " + k; }, cutClear:"Afsnijpunt wissen", diff:"Moeilijkheid", diffL:["Makkelijk","Toegankelijk","Gemiddeld","Zwaar","Zeer zwaar"], see:"Parcours bekijken",
      dl:".gpx downloaden", pass:"Geschatte doorkomst", start:"Vertrek", finish:"Aankomst", atCut:"Afsnijpunt", sup:"Begeleid door", supL:{balai:"Bezemwagen", ravito:"Bevoorrading", meca:"Mecanicien", covoit:"Carpoolen"}, opts:"Opties", covFrom:function(l){ return "Carpoolen vanuit " + l; }, covHint:"Carpoolen tussen leden: spreek af in de groepschat, op een openbare plaats, nooit aan iemands huis. Geen winst: hoogstens een verdeling van de echte kosten (brandstof, tol).",
      more:"Meer opties", moreHint:"Duur, naam, foto, sfeer, parcours, begeleiding, zichtbaarheid…", moreHintNo:"Duur, naam, foto, sfeer, zichtbaarheid…", redo:"Mijn laatste rit opnieuw", redoAsk:function(d, h, l){ return "Dezelfde rit publiceren op " + d + " om " + h + " (" + l + ")?"; },
      redoNone:"Nog geen rit om te herhalen.", gd:"SportsGroup Grand Départ", gdSub:"Eén parcours voor iedereen, meerdere snelheidsgroepen. De traagsten vertrekken eerst: iedereen komt samen aan.",
      wave:function(a){ return "Groep " + a + " km/u"; }, waveJoin:"Bij deze groep", waveIn:"Je bent ingeschreven", waveFull:"Volzet", waveN:function(n, m){ return n + " / " + m + " ingeschreven"; }, waveLeader:"Kopman",
      waves:"De groepen", otherWaves:"De andere groepen van de Grand Départ", joined:"Inschrijving bewaard. Tot aan de start!", gdSafety:"Minder dan 50 per groep, zoals de wegcode het wil."},
    en:{mapL:function(k, l){ return "Route map, " + k + " km" + (l ? ", loop" : "") + ". Start in green."; }, profL:function(a, b){ return "Elevation profile, from " + a + " to " + b + " m"; }, dist:"distance", dplusS:"elevation gain", top:"highest point",
      est:function(v){ return "estimated at " + v + " km/h"; }, climb:function(k, p, g, at){ return "Longest climb: " + k + " km at " + p + " % average (+" + g + " m), from km " + at + "."; },
      estHint:"Estimate based on the group's pace and the climbing (5 extra minutes per 100 m of climbing above flat terrain).", ask:"Add a .gpx file or a link: everyone will see the route, distance, climbing, profile and estimated finish time before joining.", askBtn:"Add a route", 
      priv:"Your route will be visible to everyone who can see the ride. Start it at the meeting point, never at your home. For a .gpx, the first and last 500 metres are removed automatically, except near the meeting point.", route:"Route (optional)", none:"No route", reuse:"Reuse a route", link:"Strava, Komoot or RideWithGPS link", linkPh:"https://www.komoot.com/tour/…", gpx:"or drop a .gpx file",
      km:"Distance (km)", dplus:"Elevation (m)", badLink:"Link not recognised: paste a Strava, Komoot or RideWithGPS link.", badGpx:"This .gpx file could not be read.", cutHint:"Tap the route to mark a shortcut (where you can cut).",
      cut:function(k){ return "Shortcut possible at km " + k; }, cutClear:"Remove shortcut", diff:"Difficulty", diffL:["Easy","Accessible","Moderate","Hard","Very hard"], see:"See the route",
      dl:"Download .gpx", pass:"Estimated times", start:"Start", finish:"Finish", atCut:"Shortcut", sup:"Accompanied by", supL:{balai:"Sag wagon", ravito:"Feed station", meca:"Mechanic", covoit:"Car-sharing"}, opts:"Options", covFrom:function(l){ return "Car-sharing from " + l; }, covHint:"Car-sharing between members: arrange it in the group chat, meet in a public place, never at someone's home. No profit: at most a split of real costs (fuel, tolls).",
      more:"More options", moreHint:"Duration, name, photo, mood, route, support, visibility…", moreHintNo:"Duration, name, photo, mood, visibility…", redo:"Repeat my last ride", redoAsk:function(d, h, l){ return "Publish the same ride on " + d + " at " + h + " (" + l + ")?"; },
      redoNone:"No ride to repeat yet.", gd:"SportsGroup Grand Départ", gdSub:"One route for everyone, several pace waves. The slowest start first so everyone meets at the finish.",
      wave:function(a){ return "Wave " + a + " km/h"; }, waveJoin:"Join this wave", waveIn:"You're in", waveFull:"Full", waveN:function(n, m){ return n + " / " + m + " registered"; }, waveLeader:"Ride leader",
      waves:"The waves", otherWaves:"The other Grand Départ waves", joined:"You're registered. See you at the start!", gdSafety:"Under 50 per wave, as the highway code requires."},
    de:{mapL:function(k, l){ return "Streckenverlauf, " + k + " km" + (l ? ", Rundkurs" : "") + ". Start in Grün."; }, profL:function(a, b){ return "Höhenprofil, von " + a + " bis " + b + " m"; }, dist:"Distanz", dplusS:"Höhenmeter", top:"höchster Punkt",
      est:function(v){ return "geschätzt bei " + v + " km/h"; }, climb:function(k, p, g, at){ return "Längster Anstieg: " + k + " km mit durchschnittlich " + p + " % (+" + g + " m), ab km " + at + "."; },
      estHint:"Schätzung nach dem Tempo der Gruppe und den Höhenmetern (5 Min. mehr pro 100 m Anstieg über flachem Gelände).", ask:"Füge eine .gpx-Datei oder einen Link hinzu: Alle sehen dann Strecke, Distanz, Höhenmeter, Profil und geschätzte Ankunftszeit, bevor sie mitfahren.", askBtn:"Strecke hinzufügen", 
      priv:"Deine Strecke ist für alle sichtbar, die die Ausfahrt sehen. Lass sie am Treffpunkt beginnen, nie bei dir zu Hause. Bei einer .gpx werden die ersten und letzten 500 Meter automatisch entfernt, außer in der Nähe des Treffpunkts.", route:"Strecke (optional)", none:"Keine Strecke", reuse:"Strecke wiederverwenden", link:"Link von Strava, Komoot oder RideWithGPS", linkPh:"https://www.komoot.com/tour/…", gpx:"oder eine .gpx-Datei ablegen",
      km:"Distanz (km)", dplus:"Höhenmeter", badLink:"Link nicht erkannt: Füge einen Link von Strava, Komoot oder RideWithGPS ein.", badGpx:"Diese .gpx-Datei konnte nicht gelesen werden.", cutHint:"Tippe auf die Strecke, um eine Abkürzung zu markieren.",
      cut:function(k){ return "Abkürzung möglich bei km " + k; }, cutClear:"Abkürzung entfernen", diff:"Schwierigkeit", diffL:["Leicht","Zugänglich","Mittel","Anspruchsvoll","Sehr anspruchsvoll"], see:"Strecke ansehen",
      dl:".gpx herunterladen", pass:"Geschätzte Zeiten", start:"Start", finish:"Ziel", atCut:"Abkürzung", sup:"Begleitet von", supL:{balai:"Besenwagen", ravito:"Verpflegung", meca:"Mechaniker", covoit:"Fahrgemeinschaft"}, opts:"Optionen", covFrom:function(l){ return "Fahrgemeinschaft ab " + l; }, covHint:"Fahrgemeinschaft unter Mitgliedern: Absprache im Gruppenchat, Treffpunkt an einem öffentlichen Ort, nie an der Haustür. Kein Gewinn: höchstens eine Teilung der echten Kosten (Sprit, Maut).",
      more:"Mehr Optionen", moreHint:"Dauer, Name, Foto, Stimmung, Strecke, Begleitung, Sichtbarkeit…", moreHintNo:"Dauer, Name, Foto, Stimmung, Sichtbarkeit…", redo:"Meine letzte Ausfahrt wiederholen", redoAsk:function(d, h, l){ return "Dieselbe Ausfahrt am " + d + " um " + h + " (" + l + ") veröffentlichen?"; },
      redoNone:"Noch keine Ausfahrt zum Wiederholen.", gd:"SportsGroup Grand Départ", gdSub:"Eine Strecke für alle, mehrere Tempogruppen. Die Langsamsten starten zuerst, alle treffen sich im Ziel.",
      wave:function(a){ return "Gruppe " + a + " km/h"; }, waveJoin:"Dieser Gruppe beitreten", waveIn:"Du bist dabei", waveFull:"Voll", waveN:function(n, m){ return n + " / " + m + " angemeldet"; }, waveLeader:"Gruppenleiter",
      waves:"Die Gruppen", otherWaves:"Die anderen Gruppen des Grand Départ", joined:"Anmeldung gespeichert. Bis zum Start!", gdSafety:"Unter 50 pro Gruppe, wie es die Straßenverkehrsordnung verlangt."}
  };
  function RTT(k){ var t = RT[LANG] || RT.fr; return t[k] != null ? t[k] : RT.fr[k]; }
  var SUP_IC = {balai:"🚐", ravito:"🥤", meca:"🔧", covoit:"🚗"};
  /* Options proposées selon le sport : balai, ravito et mécano surtout pour le vélo ; covoiturage pour tous */
  var SUP_BY_SPORT = {velo:["balai","ravito","meca","covoit"], course:["ravito","covoit"], rando:["covoit"], natation:["covoit"], muscu:["covoit"], padel:["covoit"]};
  function supAllowed(){ return SUP_BY_SPORT[SPORT_KEY] || ["covoit"]; }
  function supOk(list){ var a = supAllowed(); return (list || []).filter(function(k){ return a.indexOf(k) >= 0; }); }
  function lieuName(l){ return LIEUX[l] && LIEUX[l].nom ? LIEUX[l].nom[LANG] || LIEUX[l].nom.fr : (l || ""); }
  function supLabel(k, lieu){ return k === "covoit" && lieu ? RTT("covFrom")(lieuName(lieu)) : RTT("supL")[k]; }

  /* GPX → tracé simplifié, distance, dénivelé, difficulté */
  function hav(a, b){ var R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function routeDiff(km, dp){ var s = km / 25 + dp / 400; return s < 2 ? 1 : s < 3.5 ? 2 : s < 5 ? 3 : s < 7 ? 4 : 5; }
  /* Zone de confidentialité (comme Strava) : on retire les 500 premiers et derniers mètres, sauf s'ils sont à moins de 200 m du point de rendez-vous */
  function privacyTrim(pts, rdv){
    if (pts.length < 3) return pts;
    var c = [0]; for (var i = 1; i < pts.length; i++) c.push(c[i - 1] + hav(pts[i - 1], pts[i]));
    var tot = c[c.length - 1]; if (tot < 1.5) return pts;
    var near = function(p){ return rdv && rdv[0] != null && hav(p, rdv) < 0.2; };
    var a = 0, b = pts.length - 1;
    if (!near(pts[0])) while (a < b && c[a] < 0.5) a++;
    if (!near(pts[pts.length - 1])) while (b > a && tot - c[b] < 0.5) b--;
    return pts.slice(a, b + 1);
  }
  function parseGpx(text, rdv){
    var x = new DOMParser().parseFromString(text, "application/xml"); if (x.getElementsByTagName("parsererror").length) return null;
    var nodes = Array.from(x.getElementsByTagName("trkpt")); if (!nodes.length) nodes = Array.from(x.getElementsByTagName("rtept"));
    var pts = nodes.map(function(n){ var e = n.getElementsByTagName("ele")[0]; return [+n.getAttribute("lat"), +n.getAttribute("lon"), e ? +e.textContent : null]; })
      .filter(function(p){ return isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180; });
    if (pts.length < 2) return null;
    pts = privacyTrim(pts, rdv); if (pts.length < 2) return null;
    var km = 0, dp = 0, anchor = pts[0][2];
    for (var i = 1; i < pts.length; i++) { km += hav(pts[i - 1], pts[i]); var e = pts[i][2];
      if (e != null && anchor != null) { if (e - anchor > 4) { dp += e - anchor; anchor = e; } else if (anchor - e > 4) anchor = e; } else if (e != null) anchor = e; }
    var step = Math.max(1, Math.ceil(pts.length / 280)), out = [];
    for (var j = 0; j < pts.length; j += step) out.push(pts[j]); if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
    out = out.map(function(p){ return [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5, p[2] == null ? null : Math.round(p[2])]; });
    var nm = x.getElementsByTagName("name")[0];
    km = Math.round(km * 10) / 10; dp = Math.round(dp);
    return {src:"gpx", name:nm ? nm.textContent.trim().slice(0, 80) : "", km:km, dplus:dp, diff:routeDiff(km, dp), pts:out};
  }
  function linkOk(u){ return /^https:\/\/([a-z0-9-]+\.)*(strava\.com|komoot\.com|komoot\.de|ridewithgps\.com)\/[^\s<>"']{1,300}$/i.test(u); }
  function cumKm(pts){ var c = [0]; for (var i = 1; i < pts.length; i++) c.push(c[i - 1] + hav(pts[i - 1], pts[i])); return c; }
  /* Dessin : tracé vu du dessus et profil d'altitude, sans fond de carte (aucun service extérieur, rien n'est chargé d'un autre site).
     Repères : départ, arrivée (ou boucle), sens du parcours, bornes kilométriques, raccourci, échelle et nord. */
  function rtStep(tot){ return tot <= 25 ? 5 : tot <= 70 ? 10 : tot <= 160 ? 20 : 50; }
  function rtXY(P){ var la = P.map(function(p){ return p[0]; }), lo = P.map(function(p){ return p[1]; });
    var mla = Math.min.apply(null, la), Mla = Math.max.apply(null, la), mlo = Math.min.apply(null, lo), Mlo = Math.max.apply(null, lo), k = Math.cos((mla + Mla) / 2 * Math.PI / 180);
    var w = (Mlo - mlo) * k || 1e-4, h = (Mla - mla) || 1e-4, s = Math.min(284 / w, 164 / h), ox = (320 - w * s) / 2, oy = (200 - h * s) / 2;
    return {s:s, xy:P.map(function(p){ return [ox + (p[1] - mlo) * k * s, oy + (Mla - p[0]) * s]; })}; }
  /* Montées : gain cumulé avec une tolérance de 10 m ; on garde la plus forte (au moins 30 m) */
  function rtClimb(P, c){ var best = null, lo = -1, hi = -1;
    var rec = function(){ if (lo < 0) return; var g = P[hi][2] - P[lo][2], len = c[hi] - c[lo];
      if (g >= 30 && len > 0.2 && (!best || g > best.g)) best = {g:Math.round(g), km:len, at:c[lo], pct:g / (len * 10)}; };
    for (var i = 0; i < P.length; i++) { var e = P[i][2]; if (e == null) continue;
      if (lo < 0) { lo = hi = i; continue; }
      if (e <= P[lo][2] || (hi === lo && e < P[hi][2])) { if (hi !== lo) rec(); lo = hi = i; }
      else if (e > P[hi][2]) hi = i;
      else if (P[hi][2] - e > 10) { rec(); lo = hi = i; } }
    rec(); return best; }
  function routeSvg(r, clickable){
    if (!r || !r.pts || r.pts.length < 2) return "";
    var P = r.pts, X = rtXY(P), xy = X.xy, c = cumKm(P), tot = c[c.length - 1] || 0.001, f = function(v){ return v.toFixed(1); };
    var d = xy.map(function(q, i){ return (i ? "L" : "M") + f(q[0]) + " " + f(q[1]); }).join("");
    var loop = hav(P[0], P[P.length - 1]) < 1.5, marks = "", arrows = "", step = rtStep(tot), j = 1;
    /* bornes kilométriques */
    for (var km = step; km < tot - step * 0.4; km += step) { while (j < c.length - 1 && c[j] < km) j++;
      marks += '<g class="rt-km"><circle cx="' + f(xy[j][0]) + '" cy="' + f(xy[j][1]) + '" r="8.5" fill="var(--surface,#fff)" stroke="var(--brand,#1f8a70)" stroke-width="1.5"/><text x="' + f(xy[j][0]) + '" y="' + f(xy[j][1] + 3) + '" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor">' + km + "</text></g>"; }
    /* sens du parcours : chevrons au quart, à la moitié et aux trois quarts */
    [0.25, 0.5, 0.75].forEach(function(fr){ var t = fr * tot, i = 1; while (i < c.length - 1 && c[i] < t) i++;
      var a = xy[Math.max(0, i - 1)], b = xy[Math.min(xy.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) > 0.5) arrows += '<path d="M-4 -4.5L3 0L-4 4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + f(xy[i][0]) + " " + f(xy[i][1]) + ") rotate(" + ang.toFixed(0) + ')"/>'; });
    var cut = r.cut != null && xy[r.cut] ? '<g class="rt-cutm"><circle cx="' + f(xy[r.cut][0]) + '" cy="' + f(xy[r.cut][1]) + '" r="8" fill="#d08a1a" stroke="#fff" stroke-width="2"/><text x="' + f(xy[r.cut][0]) + '" y="' + f(xy[r.cut][1] + 3.5) + '" text-anchor="middle" font-size="9" fill="#fff">✂</text></g>' : "";
    var e0 = xy[xy.length - 1], fin = loop ? "" : '<g class="rt-end"><circle cx="' + f(e0[0]) + '" cy="' + f(e0[1]) + '" r="7" fill="#c0392b" stroke="#fff" stroke-width="2"/><rect x="' + f(e0[0] - 2.5) + '" y="' + f(e0[1] - 2.5) + '" width="5" height="5" fill="#fff"/></g>';
    var st = '<g class="rt-start"><circle cx="' + f(xy[0][0]) + '" cy="' + f(xy[0][1]) + '" r="8" fill="#2e9d5b" stroke="#fff" stroke-width="2"/><path d="M' + f(xy[0][0] - 2.5) + " " + f(xy[0][1] - 3.5) + "l6 3.5l-6 3.5z" + '" fill="#fff"/></g>';
    /* échelle : 1, 2, 5, 10 ou 20 km, autour de 60 px */
    var sk = [1, 2, 5, 10, 20].filter(function(v){ return v * X.s / 111.2 <= 90; }).pop() || 1, sw = sk * X.s / 111.2;
    var scale = '<g class="rt-scale" font-size="8" fill="currentColor" fill-opacity=".7"><path d="M10 190h' + f(sw) + '" stroke="currentColor" stroke-opacity=".55" stroke-width="2"/><path d="M10 186v8M' + f(10 + sw) + ' 186v8" stroke="currentColor" stroke-opacity=".55" stroke-width="1.2"/><text x="' + f(14 + sw) + '" y="193">' + sk + " km</text></g>";
    var north = '<g class="rt-north" fill="currentColor" fill-opacity=".6"><path d="M306 8l4 10h-8z"/><text x="306" y="28" text-anchor="middle" font-size="8" font-weight="700">N</text></g>';
    var map = '<svg class="rt-map' + (clickable ? " rt-click" : "") + '" viewBox="0 0 320 200" role="img" aria-label="' + esc(RTT("mapL")(fmtN(tot, 0), loop)) + '" data-rt-xy=\'' + JSON.stringify(xy.map(function(q){ return [Math.round(q[0]), Math.round(q[1])]; })) + '\'>' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="var(--brand,#1f8a70)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      arrows + marks + fin + st + cut + scale + north + '<circle class="rt-hl" r="6" cx="-20" cy="-20" fill="#fff" stroke="#111" stroke-width="2.5"/></svg>';
    var el = P.map(function(p){ return p[2]; }).filter(function(e){ return e != null; }), prof = "";
    if (el.length > 5) { var me = Math.min.apply(null, el), Me = Math.max.apply(null, el), lo0 = Math.floor(me / 10) * 10, rg = Math.max(40, Math.ceil((Me - lo0) / 10) * 10 + 10);
      var L = 30, W = 284, T0 = 6, H = 54, px = function(i){ return L + c[i] / tot * W; }, py = function(e){ return T0 + H - (e - lo0) / rg * H; };
      var pd = P.map(function(p, i){ return (i ? "L" : "M") + f(px(i)) + " " + f(py(p[2] == null ? me : p[2])); }).join("");
      var ticks = "", ks = rtStep(tot);
      for (var t = 0; t <= tot + 0.01; t += ks) ticks += '<text x="' + f(L + t / tot * W) + '" y="74" text-anchor="middle">' + t + "</text>";
      var cl = r.cut != null && P[r.cut] ? '<path d="M' + f(px(r.cut)) + " " + T0 + "V" + (T0 + H) + '" stroke="#d08a1a" stroke-width="1.5" stroke-dasharray="3 3"/>' : "";
      prof = '<svg class="rt-prof" viewBox="0 0 320 80" role="img" aria-label="' + esc(RTT("profL")(Math.round(me), Math.round(Me))) + '">' +
        '<g font-size="8" fill="currentColor" fill-opacity=".65"><text x="' + (L - 4) + '" y="' + (T0 + 4) + '" text-anchor="end">' + (lo0 + rg) + '</text><text x="' + (L - 4) + '" y="' + (T0 + H) + '" text-anchor="end">' + lo0 + "</text>" + ticks + '<text x="' + (L + W) + '" y="74" text-anchor="end" dx="6">km</text></g>' +
        '<path d="M' + L + " " + T0 + "H" + (L + W) + "M" + L + " " + (T0 + H / 2) + "H" + (L + W) + '" stroke="currentColor" stroke-opacity=".08"/>' +
        '<path d="' + pd + "L" + (L + W) + " " + (T0 + H) + "L" + L + " " + (T0 + H) + 'Z" fill="var(--brand,#1f8a70)" fill-opacity=".2"/><path d="' + pd + '" fill="none" stroke="var(--brand,#1f8a70)" stroke-width="1.6" stroke-linejoin="round"/>' + cl +
        '<path class="rt-vl" d="M-10 ' + T0 + "V" + (T0 + H) + '" stroke="currentColor" stroke-width="1"/></svg>';
    }
    return '<div class="rt-viz" data-rt-c=\'' + JSON.stringify(c.map(function(v){ return Math.round(v * 10) / 10; })) + "' data-rt-e='" + JSON.stringify(P.map(function(p){ return p[2]; })) + "' data-rt-x='" + JSON.stringify(xy.map(function(q){ return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; })) + "'>" + map + prof + '<p class="rt-tip num" aria-live="polite"></p></div>';
  }
  /* Survol ou toucher : le point suit le doigt sur la carte et sur le profil, avec le km et l'altitude */
  function bindRouteViz(root){
    (root || document).querySelectorAll(".rt-viz").forEach(function(v){ if (v.dataset.rtb) return; v.dataset.rtb = 1;
      var C = JSON.parse(v.dataset.rtC), E = JSON.parse(v.dataset.rtE), XY = JSON.parse(v.dataset.rtX), tot = C[C.length - 1] || 1;
      var hl = v.querySelector(".rt-hl"), vl = v.querySelector(".rt-vl"), tip = v.querySelector(".rt-tip"), map = v.querySelector(".rt-map"), prof = v.querySelector(".rt-prof");
      var show = function(i){ if (i == null) { hl.setAttribute("cx", -20); if (vl) vl.setAttribute("d", "M-10 6V60"); tip.textContent = ""; return; }
        hl.setAttribute("cx", XY[i][0]); hl.setAttribute("cy", XY[i][1]);
        if (vl) { var x = (30 + C[i] / tot * 284).toFixed(1); vl.setAttribute("d", "M" + x + " 6V60"); }
        tip.textContent = "km " + fmtN(C[i], 1) + (E[i] != null ? " · " + fmtN(E[i]) + " m" : ""); };
      var onMap = function(e){ if (map.classList.contains("rt-click")) return; var rc = map.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 320, y = (e.clientY - rc.top) / rc.height * 200, b = 0, bd = 1e9;
        XY.forEach(function(q, i){ var dd = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); if (dd < bd) { bd = dd; b = i; } }); show(bd < 900 ? b : null); };
      var onProf = function(e){ var rc = prof.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 320, k = Math.max(0, Math.min(1, (x - 30) / 284)) * tot, b = 0;
        while (b < C.length - 1 && C[b] < k) b++; show(b); };
      map.addEventListener("pointermove", onMap); map.addEventListener("pointerdown", onMap); map.addEventListener("pointerleave", function(){ show(null); });
      if (prof) { prof.addEventListener("pointermove", onProf); prof.addEventListener("pointerdown", onProf); prof.addEventListener("pointerleave", function(){ show(null); }); } });
  }
  /* Durée estimée : distance à l'allure du groupe, plus 5 min par 100 m de dénivelé au-delà de 5 m/km (terrain plat belge) */
  function rtHours(km, dplus, kmh){ if (!km || !kmh) return 0; return km / kmh + Math.max(0, (dplus || 0) - 5 * km) / 100 * 5 / 60; }
  function rtDur(h){ var m = Math.round(h * 12) * 5; return fmtDuree(Math.floor(m / 60) + (m % 60) / 60); }
  /* Résumé du tracé : distance, D+, point culminant, plus longue montée */
  function rtFacts(r){ var o = {km:r.km || 0, dplus:r.dplus || 0, top:null, climb:null};
    if (r.pts && r.pts.length > 5) { var el = r.pts.map(function(p){ return p[2]; }).filter(function(e){ return e != null; });
      if (el.length > 5) { o.top = Math.round(Math.max.apply(null, el)); o.climb = rtClimb(r.pts, cumKm(r.pts)); } }
    return o; }
  /* Petit tracé pour les cartes de sorties des listes */
  function rtMini(r){ if (!r || !r.pts || r.pts.length < 2) return "";
    var xy = rtXY(r.pts).xy, d = xy.map(function(q, i){ return (i ? "L" : "M") + Math.round(q[0]) + " " + Math.round(q[1]); }).join("");
    return '<svg class="rt-mini" viewBox="0 0 320 200" aria-hidden="true"><path d="' + d + '" fill="none" stroke="var(--brand,#1f8a70)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + Math.round(xy[0][0]) + '" cy="' + Math.round(xy[0][1]) + '" r="20" fill="#2e9d5b"/></svg>'; }
  function cutKm(r){ if (!r || r.cut == null || !r.pts) return null; var c = cumKm(r.pts); return Math.round(c[Math.min(r.cut, c.length - 1)]); }
  function diffDots(n){ var s = ""; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? "on" : "") + '"></i>'; return '<span class="rt-diff" aria-label="' + esc(RTT("diffL")[n - 1] || "") + '">' + s + "</span>"; }
  function gpxOut(r){ return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="SportsGroup" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>' + esc(r.name || "SportsGroup") + "</name><trkseg>" +
    r.pts.map(function(p){ return '<trkpt lat="' + p[0] + '" lon="' + p[1] + '">' + (p[2] != null ? "<ele>" + p[2] + "</ele>" : "") + "</trkpt>"; }).join("") + "</trkseg></trk></gpx>"; }
  function supChips(sup, lieu){ return (sup || []).map(function(k){ return SUP_IC[k] ? '<span class="chip sup" title="' + esc(supLabel(k, lieu)) + '">' + SUP_IC[k] + " " + esc(supLabel(k, lieu)) + "</span>" : ""; }).join(""); }

  /* Fiche parcours sur la page d'un groupe : tracé, profil, distance, D+, point culminant, durée estimée, passages */
  function rtKmh(w){ return typeof SPORT_KMH === "function" ? SPORT_KMH(+w.allure) : +w.allure; }
  function routeStats(r, g){ var F = rtFacts(r), sp = g ? rtKmh(g) : 0, hrs = rtHours(F.km, F.dplus, sp);
    return '<div class="rt-stats num">' + (F.km ? '<span class="rt-st"><span><b>' + fmtN(F.km, F.km < 20 ? 1 : 0) + "</b> km</span><small>" + RTT("dist") + "</small></span>" : "") +
      (F.dplus ? '<span class="rt-st"><span><b>' + fmtN(F.dplus) + "</b> m</span><small>" + RTT("dplusS") + "</small></span>" : "") +
      (F.top != null ? '<span class="rt-st"><span><b>' + fmtN(F.top) + "</b> m</span><small>" + RTT("top") + "</small></span>" : "") +
      (hrs ? '<span class="rt-st"><b>' + rtDur(hrs) + "</b><small>" + esc(RTT("est")(fmtN(sp, sp % 1 ? 1 : 0))) + "</small></span>" : "") +
      (r.diff ? '<span class="rt-st">' + diffDots(r.diff) + "<small>" + esc(RTT("diffL")[r.diff - 1]) + "</small></span>" : "") + "</div>" +
      (F.climb ? '<p class="hint rt-climb">⛰ ' + esc(RTT("climb")(fmtN(F.climb.km, 1), fmtN(F.climb.pct, 1), F.climb.g, fmtN(F.climb.at, 0))) + "</p>" : ""); }
  function routeCard(g){
    var r = g.route; if (!r) return "";
    var km = r.km || 0, ck = cutKm(r), times = "";
    var waves = g.event_id ? (S.evRides || []).filter(function(x){ return x.event_id === g.event_id; }).sort(function(a, b){ return a.heure < b.heure ? -1 : 1; }) : [g];
    if (km) { var col = function(w){ var T = rtHours(km, r.dplus, rtKmh(w)) * 60, h0 = String(w.heure).slice(0, 5);
        return "<tr><td>" + (g.event_id ? esc(RTT("wave")(+w.allure)) : "") + '</td><td class="num">' + h0 + "</td>" + (ck != null ? '<td class="num">' + addMin(h0, Math.round(T * ck / km)) + "</td>" : "") + '<td class="num">' + addMin(h0, Math.round(T)) + "</td></tr>"; };
      times = '<table class="rt-times"><thead><tr><th></th><th>' + RTT("start") + "</th>" + (ck != null ? "<th>" + RTT("atCut") + " (km " + ck + ")</th>" : "") + "<th>" + RTT("finish") + "</th></tr></thead><tbody>" + waves.map(col).join("") + "</tbody></table>"; }
    return '<section class="card stack rt-card"><h2>🗺 ' + RTT("route") .replace(/\s*\(.*\)/, "") + (r.name ? " · " + esc(r.name) : "") + "</h2>" + routeSvg(r, false) + routeStats(r, g) +
      (ck != null ? '<p class="hint">✂ ' + esc(RTT("cut")(ck)) + "</p>" : "") + (times ? "<div><b>" + RTT("pass") + "</b>" + times + '<p class="hint">' + RTT("estHint") + "</p></div>" : "") +
      '<div class="row">' + (r.url ? '<a class="btn btn-ghost" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + RTT("see") + " ↗</a>" : "") + (r.pts && r.pts.length > 1 ? '<button type="button" class="btn btn-ghost" data-rt-dl>' + RTT("dl") + "</button>" : "") + "</div></section>";
  }
  /* Chef de file sans parcours : l'inviter à en ajouter un (les autres ne voient rien) */
  function routeAsk(g){ return '<section class="card stack rt-ask"><h2>🗺 ' + RTT("route").replace(/\s*\(.*\)/, "") + "</h2><p>" + RTT("ask") + '</p><button type="button" class="btn btn-ghost" data-rt-ask>' + RTT("askBtn") + "</button></section>"; }
  function rtSportHasRoute(){ return !/^(padel|muscu|natation)$/.test(typeof SPORT_KEY === "string" ? SPORT_KEY : ""); }

  /* Formulaire « Publier » : 4 choses visibles, le reste replié */
  function knownRoutes(){ var seen = {}, out = [];
    (S.past || []).concat(GROUPES.filter(function(g){ return g.leaderMe; })).concat(S.evRides || []).forEach(function(g){ var r = g.route; if (!r || (!r.pts && !r.url)) return;
      var k = (r.name || "") + "|" + (r.km || 0) + "|" + (r.url || ""); if (seen[k]) return; seen[k] = 1; out.push(r); }); return out.slice(0, 12); }
  function routeBoxHtml(st){ st = st || S.form;
    var r = st.route, kr = knownRoutes();
    return '<div class="stack rt-box" style="gap:8px"><b>' + RTT("route") + "</b>" +
      (kr.length ? '<label>' + RTT("reuse") + '<select data-rt-reuse><option value="">—</option>' + kr.map(function(x, i){ return '<option value="' + i + '">' + esc((x.name || "?") + (x.km ? " · " + x.km + " km" : "")) + "</option>"; }).join("") + "</select></label>" : "") +
      '<label>' + RTT("link") + '<input type="url" inputmode="url" data-rt-link placeholder="' + RTT("linkPh") + '" value="' + esc(r && r.url || "") + '"></label>' +
      '<p class="hint rt-priv">🔒 ' + RTT("priv") + "</p>" + '<label class="rt-file">' + RTT("gpx") + '<input type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" data-rt-gpx></label>' +
      '<div class="two"><label>' + RTT("km") + '<input type="number" min="0" max="400" step="any" data-rt-km value="' + esc(r && r.km || "") + '"></label><label>' + RTT("dplus") + '<input type="number" min="0" max="10000" step="any" data-rt-dp value="' + esc(r && r.dplus || "") + '"></label></div>' +
      '<div class="rt-prev">' + (r && r.pts ? routeSvg(r, true) + '<p class="hint">' + (r.cut != null ? "✂ " + esc(RTT("cut")(cutKm(r))) + ' · <button type="button" class="linkbtn" data-rt-cutx>' + RTT("cutClear") + "</button>" : RTT("cutHint")) + "</p>" : "") + "</div>" +
      (r ? '<button type="button" class="linkbtn" data-rt-none>' + RTT("none") + "</button>" : "") + "</div>";
  }
  function supBoxHtml(lieu){ var s = S.form.support || [], a = supAllowed();
    if (lieu == null) { var li = document.querySelector("#f #lieu"); lieu = li ? li.value : ""; }
    return '<fieldset class="sup-box"><legend>' + RTT(a.length > 1 ? "sup" : "opts") + '</legend><div class="sup-row">' + a.map(function(k){
      return '<label class="sup-opt"><input type="checkbox" data-sup="' + k + '"' + (s.indexOf(k) >= 0 ? " checked" : "") + '><span><b aria-hidden="true">' + SUP_IC[k] + '</b><i class="sup-l" data-sup-l="' + k + '">' + esc(supLabel(k, lieu)) + "</i></span></label>"; }).join("") + "</div>" +
      '<p class="sga-hint sup-cov" ' + (s.indexOf("covoit") >= 0 ? "" : "hidden") + ">🚗 " + esc(RTT("covHint")) + "</p></fieldset>"; }
  function lastLed(){ return (S.past || []).concat(GROUPES.filter(function(g){ return g.leaderMe && isUuid(g.id); })).filter(function(g){ return !g.event_id && (g.leader === S.uid || g.leaderMe); })
    .sort(function(a, b){ return (b.jour + b.heure) > (a.jour + a.heure) ? 1 : -1; })[0] || null; }
  /* ---------- Créer une sortie en 5 champs (Martin, 28/12/2026) : jour et heure, lieu de départ, niveau, places. Le reste est replié. ----------
     Valeurs proposées : prochaine heure ronde (ou ce qu'on vient de chercher), dernier lieu utilisé, niveau du profil. */
  function leadNext(){
    var tz = SG_TZ(demande.lieu), w = SG_WALL(new Date(Date.now() + 3600e3), tz), m = Math.ceil(mins(w.heure) / 30) * 30, d = w.jour;
    if (m > 20 * 60) { d = addIso(d, 1); m = 9 * 60; } else if (m < 7 * 60) m = 9 * 60;
    var h = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    if (SPORT_KEY === "padel" && typeof PP_SLOTS !== "undefined") { var sl = PP_SLOTS.filter(function(x){ return mins(x) >= m; })[0]; if (!sl) { d = addIso(d, 1); sl = PP_SLOTS[0]; } h = sl; demande.slots = [sl]; }
    demande.jour = JOURS[d] ? d : Object.keys(JOURS)[0]; demande.heure = h;
  }
  function leadDefaults(){
    if (!S.uid || !S.ready) return;
    if (S.form.prefilled) { if (S.form.lieu && S.form.lieu !== demande.lieu) { S.form.rdv = S.form.adr = ""; S.form.lieu = demande.lieu; SG_PINS.ride = null; SG_GEO.lead = null; } return; }
    S.form.prefilled = true; SG_PINS.ride = null; SG_GEO.lead = null; demande.virt = false;
    var L0 = lastLed(), asked = typeof SG_HQ !== "undefined" && SG_HQ.asked;
    if (L0 && S.form.support == null) S.form.support = supOk(L0.support);
    if (L0 && !isVirt(L0) && L0.rdv && (!asked || L0.lieu === demande.lieu)) { demande.lieu = L0.lieu; S.form.rdv = L0.rdv; S.form.adr = L0.adr || "";
      if (SG_PIN_EXACT(L0)) SG_GEO.lead = SG_PINS.ride = {lat:+L0.lat, lng:+L0.lng}; }
    S.form.lieu = demande.lieu;
    if (!asked) { leadNext(); if (ME.cible) demande.allure = ME.cible; }
  }
  var _vPublierLead = vPublier;
  vPublier = function(mode){ if (mode === "lead") leadDefaults(); return _vPublierLead.apply(this, arguments); };
  /* Lieu choisi dans la recherche : nom et adresse du rendez-vous remplis ; point exact placé d'office pour une adresse ou un endroit précis */
  window.SG_LEAD_PICK = function(k, p){
    var r = document.querySelector("#main #lv-rdv"), a = document.querySelector("#main #lv-adr"), pb = document.querySelector('#main [data-pin-box="ride"]'); if (!r) return;
    r.value = String(p.name || lieu(k)).slice(0, 120); a.value = String(p.adr || "").slice(0, 160);
    SG_GEO.lead = p.lat != null ? {lat:+p.lat, lng:+p.lng} : null; SG_PINS.ride = p.exact ? {lat:+(+p.lat).toFixed(6), lng:+(+p.lng).toFixed(6)} : null;
    r.dispatchEvent(new Event("input", {bubbles:true})); if (pb && pb.sgSync) pb.sgSync();
  };
  function formEnhance(q){
    var f = q("#f"); if (!f || f.dataset.mode !== "lead" || f.querySelector(".lv-more")) return;
    var det = document.createElement("details"); det.className = "lv-more"; if (S.form.moreOpen) det.open = true;
    det.innerHTML = "<summary><b>" + RTT("more") + '</b><small class="muted">' + RTT(rtSportHasRoute() ? "moreHint" : "moreHintNo") + '</small></summary><div class="stack lv-more-in" style="gap:14px"></div>';
    var inner = det.querySelector(".lv-more-in"), sub = f.querySelector("button[type=submit]");
    var move = function(el){ if (el && el.parentNode === f) inner.appendChild(el); };
    var whereF = f.querySelector("input[name=where]"); move(whereF && whereF.closest("fieldset")); move(f.querySelector("#virt-box"));
    move(f.querySelector("label[for=duree]"));
    var dayF = f.querySelector(".dayform"), dayH = dayF && dayF.nextElementSibling; move(dayF); if (dayH && dayH.matches("p.hint")) move(dayH);
    move(f.querySelector(".lv-rdv"));
    move(f.querySelector("label[for=ride-name]"));
    move(f.querySelector(".sg-tag-box"));   /* photo d'étiquette, à côté du nom (sports/etiquette.js) */
    var nerv = f.querySelector("input[name=nerv]"); move(nerv && nerv.closest("fieldset"));
    var velo = f.querySelector("input[name=velo]"); move(velo && velo.closest("fieldset"));
    /* pas de parcours (.gpx, distance, dénivelé) pour la natation, la muscu et le padel (audit des textes, 17/12/2026) */
    if (rtSportHasRoute()) { var rb = document.createElement("div"); rb.innerHTML = routeBoxHtml(); inner.appendChild(rb.firstChild); }
    var sbx = document.createElement("div"); sbx.innerHTML = supBoxHtml(); inner.appendChild(sbx.firstChild);
    Array.from(f.children).filter(function(el){ return el !== sub && el !== det && (el.querySelector("[data-mod], #fav-first, input[name=vis], #meteo-opt, input[name=org]") || el.matches("label.check")); }).forEach(move);
    f.insertBefore(det, sub);
    det.addEventListener("toggle", function(){ S.form.moreOpen = det.open; });
    var redo = document.createElement("button"); redo.type = "button"; redo.className = "btn btn-ghost lv-redo"; redo.textContent = "↻ " + RTT("redo"); f.insertBefore(redo, f.firstChild);
    redo.addEventListener("click", function(){ redoLast(f); });
    bindRouteBox(det);
  }
  /* Accompagnement et covoiturage : à part du parcours, car le padel, la natation et la muscu n'ont pas d'encart parcours */
  function bindSupBox(root){ if (root.dataset.supw) return; root.dataset.supw = "1";
    root.querySelectorAll("[data-sup]").forEach(function(c){ c.addEventListener("change", function(){
      S.form.support = Array.from(root.querySelectorAll("[data-sup]:checked")).map(function(x){ return x.dataset.sup; });
      var hc = c.closest(".sup-box") && c.closest(".sup-box").querySelector(".sup-cov"); if (hc) hc.hidden = S.form.support.indexOf("covoit") < 0; }); });
    /* « Covoiturage au départ de … » suit la commune choisie */
    /* (#lieu est un champ caché rempli par la recherche de lieu : on relit sa valeur après chaque saisie ou choix) */
    var fm = root.closest ? root.closest("#f") : null; if (fm && !fm.dataset.supb) { fm.dataset.supb = 1; var upd = function(){ setTimeout(function(){ var lv = fm.querySelector("#lieu"); if (!lv) return;
      fm.querySelectorAll('[data-sup-l="covoit"]').forEach(function(x){ var t = supLabel("covoit", lv.value); if (x.textContent !== t) x.textContent = t; }); }, 0); };
      ["click", "change", "input", "keydown"].forEach(function(ev){ fm.addEventListener(ev, upd); }); }
  }
  function bindRouteBox(root, st, rdvPt0){ st = st || S.form; if (st === S.form) bindSupBox(root);
    var box = root.querySelector(".rt-box"); if (!box) return; bindRouteViz(box);
    var redraw = function(){ var n = document.createElement("div"); n.innerHTML = routeBoxHtml(st); box.replaceWith(n.firstChild); bindRouteBox(root, st, rdvPt0); };
    var r = function(){ return st.route || (st.route = {src:"link"}); };
    var sel = box.querySelector("[data-rt-reuse]"); if (sel) sel.addEventListener("change", function(){ var x = knownRoutes()[+sel.value]; if (!x) return; st.route = JSON.parse(JSON.stringify(x)); st.route.src = "same"; redraw(); });
    box.querySelector("[data-rt-link]").addEventListener("change", function(e){ var v = e.target.value.trim();
      if (!v) { if (st.route) { delete st.route.url; if (!st.route.pts && !st.route.km) st.route = null; } return; }
      if (!linkOk(v)) { toast(RTT("badLink")); e.target.value = ""; return; } r().url = v; if (!st.route.pts) st.route.src = "link"; });
    box.querySelector("[data-rt-gpx]").addEventListener("change", function(e){ var file = e.target.files && e.target.files[0]; if (!file) return;
      if (file.size > 15e6) { toast(RTT("badGpx")); return; }
      var pl = !rdvPt0 && demande.place && typeof geo === "function" ? geo(demande.place) : null, rdvPt = rdvPt0 || (pl && pl.lat != null ? [pl.lat, pl.lng] : null);
      file.text().then(function(t){ var p = parseGpx(t, rdvPt); if (!p) { toast(RTT("badGpx")); return; } var url = st.route && st.route.url; st.route = p; if (url) p.url = url; redraw(); }, function(){ toast(RTT("badGpx")); }); });
    var num = function(sel_, key, max){ box.querySelector(sel_).addEventListener("change", function(e){ var v = Math.max(0, Math.min(max, Math.round(+e.target.value || 0)));
      if (!v && !st.route) return; r()[key] = v || undefined; var R = st.route; R.diff = routeDiff(R.km || 0, R.dplus || 0); }); };
    num("[data-rt-km]", "km", 400); num("[data-rt-dp]", "dplus", 10000);
    var none = box.querySelector("[data-rt-none]"); if (none) none.addEventListener("click", function(){ st.route = null; redraw(); });
    var cx = box.querySelector("[data-rt-cutx]"); if (cx) cx.addEventListener("click", function(){ delete st.route.cut; redraw(); });
    var svg = box.querySelector(".rt-click"); if (svg) svg.addEventListener("click", function(e){
      var xy = JSON.parse(svg.dataset.rtXy), rc = svg.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 320, y = (e.clientY - rc.top) / rc.height * 200, best = 0, bd = 1e9;
      xy.forEach(function(q, i){ var d = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); if (d < bd) { bd = d; best = i; } });
      if (best > 0 && best < xy.length - 1) { st.route.cut = best; redraw(); } });
  }
  function redoLast(f){
    var L = lastLed(); if (!L) { toast(RTT("redoNone")); return; }
    var hL = L.heureL || L.heure, zL = isVirt(L) ? SG_MYTZ : SG_TZ(L.lieu); if (isVirt(L)) hL = L.heure;
    var wd = new Date(((isVirt(L) ? L.jour : L.jourL) || L.jour) + "T12:00:00Z").getUTCDay(), days = Object.keys(JOURS).sort(), d = null;
    for (var i = 0; i < days.length; i++) { var dd = days[i]; if (new Date(dd + "T12:00:00Z").getUTCDay() === wd && SG_INST(dd, hL, zL) > new Date()) { d = dd; break; } }
    if (!d) d = days.filter(function(x){ return SG_INST(x, hL, zL) > new Date(); })[0] || days[days.length - 1];
    if (!confirm(RTT("redoAsk")(jour(d), hL, isVirt(L) ? "🖥" : lieu(L.lieu)))) return;
    demande.jour = d; demande.heure = hL; demande.duree = L.duree; demande.allure = L.allure; demande.lieu = L.lieu; demande.velo = L.velo || demande.velo; demande.nerv = L.nerv == null ? demande.nerv : Math.min(3, L.nerv);
    demande.max = L.max; demande.virt = isVirt(L) ? 1 : 0; demande.place = null;
    leadForm.nom = typeof L.nom === "string" ? L.nom : ""; leadForm.mods = (L.mods || []).slice(); leadForm.favFirst = L.favFirst !== false; leadForm.vis = 0; leadForm.inv = []; leadForm.meteo = !!L.meteo;
    leadForm.tag = null; leadForm.tagPath = L.tagPath || null;   /* photo d'étiquette : la même (groupe habituel, sports/etiquette.js) */
    leadForm.prev = isUuid(L.id) ? L.id : null;   /* la discussion de la sortie refaite continue (sports/discussion-reprise.js) */
    if (typeof SG_PINS !== "undefined") SG_GEO.lead = SG_PINS.ride = SG_PIN_EXACT(L) ? {lat:+L.lat, lng:+L.lng} : null;
    S.form.lieu = L.lieu; S.form.rdv = L.rdv || ""; S.form.adr = L.adr || ""; S.form.route = L.route ? JSON.parse(JSON.stringify(L.route)) : null; if (S.form.route) S.form.route.src = "same"; S.form.support = supOk(L.support);
    rerender();
    setTimeout(function(){ var f2 = document.querySelector("#main #f"); if (f2) { var b = f2.querySelector("button[type=submit]"); if (f2.requestSubmit) f2.requestSubmit(b); else b.click(); } }, 150);
  }

  /* Grand Départ : chargement, carte sur l'accueil, page de vague, création dans Admin */
  S.events = []; S.evRides = []; S.evCounts = {};
  function loadEvents(){
    return sb.from("events").select("*").eq("sport", SPORT_KEY).gte("jour", TODAY).eq("cancelled", false).order("jour").then(function(res){
      var ev = res.data || []; if (!ev.length) { var ch0 = S.events.length; S.events = []; S.evRides = []; if (ch0) soft(); return; }
      return sb.from("rides").select(rideCols()).in("event_id", ev.map(function(e){ return e.id; })).eq("cancelled", false).order("heure").then(function(r2){
        var rides = r2.data || [];
        return (rides.length ? sb.rpc("sg_ride_counts", {p_ids:rides.map(function(r){ return r.id; })}) : Promise.resolve({data:[]})).then(function(c){
          var cm = {}; (c.data || []).forEach(function(x){ cm[x.ride_id] = x.n; });
          var mine = S.uid ? sb.from("ride_members").select("ride_id").eq("user_id", S.uid).in("ride_id", rides.map(function(r){ return r.id; })) : Promise.resolve({data:[]});
          return mine.then(function(m){
            var sig = JSON.stringify([ev, rides, cm, m.data]); if (sig === S.evSig) return; S.evSig = sig;
            S.events = ev; S.evRides = rides.map(function(r){ var lp = S.people.get(r.leader); return Object.assign({}, r, {heure:String(r.heure).slice(0, 5), allure:+r.allure, leaderName:lp ? lp.prenom + " " + (lp.init || "") : ""}); });
            S.evCounts = cm; S.evMine = new Set((m.data || []).map(function(x){ return x.ride_id; })); soft(); }); }); }); }).catch(function(e){ console.warn("SportsGroup events", e); });
  }
  function eventCard(e){
    var w = S.evRides.filter(function(r){ return r.event_id === e.id; });
    return '<section class="card stack gd-card"><div><span class="eyebrow">🏁 ' + RTT("gd") + "</span><h2>" + esc(e.nom) + '</h2><p class="muted" style="font-size:14px">' + jour(e.jour) + " · " + esc(lieu(e.lieu)) + (e.rdv ? " · " + esc(e.rdv) : "") + "</p></div>" +
      '<p style="font-size:14px">' + RTT("gdSub") + "</p>" + (e.note ? '<p class="muted" style="font-size:14px">' + esc(e.note) + "</p>" : "") +
      (w[0] && w[0].route ? '<div class="gd-route">' + routeSvg(w[0].route, false) + routeStats(w[0].route, w[0]) + "</div>" : "") +
      '<div class="gd-waves">' + w.map(function(r){ var n = S.evCounts[r.id] || 0, inn = S.evMine && S.evMine.has(r.id), full = n >= r.max;
        return '<div class="gd-wave"><div><b>' + esc(RTT("wave")(r.allure)) + '</b><small class="muted num">' + r.heure + " · " + RTT("waveN")(n, r.max) + (r.leaderName ? " · " + RTT("waveLeader") + " : " + esc(r.leaderName) : "") + "</small>" +
          (r.support && r.support.length ? '<span class="gd-sup">' + r.support.map(function(k){ return SUP_IC[k] || ""; }).join(" ") + "</span>" : "") + "</div>" +
          (inn ? '<a class="btn btn-ghost" href="#groupe-' + r.id + '">✓ ' + RTT("waveIn") + "</a>" : full ? '<span class="tb">' + RTT("waveFull") + "</span>" : '<button class="btn btn-main" data-gd-join="' + r.id + '">' + RTT("waveJoin") + "</button>") + "</div>"; }).join("") + "</div>" +
      '<p class="hint">' + RTT("gdSafety") + "</p></section>";
  }
  function gdAdminHtml(){
    var days = []; for (var i = 1; i <= 30; i++) days.push(addIso(TODAY, i));
    return '<section class="card stack gd-adm"><h2>🏁 Grand Départ du mois</h2><p class="hint">Un parcours commun, une sortie par vague (49 places max chacune), départs décalés de 10 min, les plus lents d\'abord. Tu es chef de file de chaque vague au départ : nomme ensuite un membre inscrit par vague.</p>' +
      '<label>Nom<input data-gd="nom" maxlength="80" value="Grand Départ de ' + esc(new Intl.DateTimeFormat("fr-BE", {month:"long"}).format(new Date(addIso(TODAY, 7) + "T12:00:00Z"))) + '"></label>' +
      '<div class="two"><label>Date<select data-gd="jour">' + days.map(function(d){ return '<option value="' + d + '">' + esc(fmtDate(d, {weekday:"short", day:"numeric", month:"short"})) + "</option>"; }).join("") + '</select></label>' +
      '<div class="sg-place-f"><label for="gd-lieu-q">Lieu</label>' + SG_PLACE_FIELD("gd-lieu", demande.lieu, "town") + "</div></div>" +
      '<label>Point de rendez-vous<input data-gd="rdv" maxlength="120" placeholder="Parking de la gare, côté cafétéria"></label>' +
      '<label>Mot d\'accueil (facultatif)<textarea data-gd="note" maxlength="500" rows="2"></textarea></label>' +
      '<div class="two"><label>Allures (km/h, séparées par des virgules)<input data-gd="allures" value="25, 28, 31"></label><label>Premier départ<input type="time" data-gd="heure" value="09:00" step="300"></label></div>' +
      '<label>Durée (h)<input type="number" data-gd="duree" min="1" max="8" step="0.5" value="3"></label>' +
      '<div class="gd-adm-route">' + routeBoxHtml() + supBoxHtml() + "</div>" +
      '<button class="btn btn-main" data-gd-create>Créer le Grand Départ</button>' + gdLeadersHtml() + "</section>";
  }
  function gdLeadersHtml(){
    var w = S.evRides.filter(function(r){ return r.leader === S.uid; }); if (!w.length) return "";
    return '<div class="stack" style="gap:8px"><b>Nommer les chefs de file</b>' + w.map(function(r){ var mem = (S.gdMembers || {})[r.id] || [];
      return '<div class="q-row"><div><b>' + esc(RTT("wave")(r.allure)) + '</b><br><small class="muted">' + fmtDate(r.jour, {day:"numeric", month:"short"}) + " · " + r.heure + "</small></div>" +
        '<div class="row"><select data-gd-lead-sel="' + r.id + '"><option value="">—</option>' + mem.filter(function(m){ return m.id !== S.uid; }).map(function(m){ return '<option value="' + m.id + '">' + esc(m.name) + "</option>"; }).join("") + "</select>" +
        '<button class="btn btn-ghost" data-gd-lead="' + r.id + '">Nommer</button></div></div>'; }).join("") + "</div>";
  }
  function loadGdMembers(){
    var w = S.evRides.filter(function(r){ return r.leader === S.uid; }); if (!w.length) return;
    sb.from("ride_members").select("ride_id,user_id").in("ride_id", w.map(function(r){ return r.id; })).then(function(res){
      var rows = res.data || [], ids = Array.from(new Set(rows.map(function(x){ return x.user_id; })));
      return (ids.length ? sb.from("profiles").select("id,prenom,initiale").in("id", ids) : Promise.resolve({data:[]})).then(function(p){
        var nm = {}; (p.data || []).forEach(function(x){ nm[x.id] = x.prenom + " " + (x.initiale || ""); });
        var out = {}; rows.forEach(function(x){ (out[x.ride_id] = out[x.ride_id] || []).push({id:x.user_id, name:nm[x.user_id] || "?"}); });
        var sig = JSON.stringify(out); if (sig === S.gdMemSig) return; S.gdMemSig = sig; S.gdMembers = out; soft(); }); }).catch(function(){});
  }

  /* Branchements */
  var _rideTile = rideTile;
  rideTile = function(g){
    var h = _rideTile.apply(this, arguments), add = "";
    if (g.route && (g.route.km || g.route.pts)) add += '<span class="chip num">🗺 ' + (g.route.km ? g.route.km + " km" : "") + (g.route.dplus ? " · " + fmtN(g.route.dplus) + " m D+" : "") + "</span>";
    (g.support || []).forEach(function(k){ if (SUP_IC[k]) add += '<span class="chip sup" title="' + esc(supLabel(k, g.lieu)) + '">' + SUP_IC[k] + "</span>"; });
    if (g.event_id) h = h.replace("<h3>", '<span class="gd-badge">🏁 ' + RTT("gd") + "</span><h3>");
    if (g.route && (g.route.km || g.route.pts)) { var R = g.route, chip = '<span class="chip num rt-chip">' + rtMini(R) + (R.km ? fmtN(R.km, 0) + " km" : "") + (R.dplus ? " · " + fmtN(R.dplus) + " m D+" : "") + "</span>";
      var z = h.search(/<span class="chip num">~\d+ km<\/span>/); if (z >= 0) h = h.slice(0, z) + chip + h.slice(h.indexOf("</span>", z) + 7); else add = chip + add; }
    if (add) { var at = h.indexOf('<div class="chips">'); if (at >= 0) { var end = h.indexOf("</div>", at); h = h.slice(0, end) + add + h.slice(end); } }
    return h;
  };
  var _vGroupe3 = vGroupe;
  vGroupe = function(id){
    var h = _vGroupe3.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return h;
    if (g.support && g.support.length) { var at = h.indexOf('<div class="chips">'); if (at >= 0) { var end = h.indexOf("</div>", at);
      h = h.slice(0, end) + supChips(g.support, g.lieu) + "</div>" + (g.support.indexOf("covoit") >= 0 ? '<p class="sga-hint sup-cov">🚗 ' + esc(RTT("covHint")) + "</p>" : "") + h.slice(end + 6); } }
    if (g.event_id) { var e = S.events.find(function(x){ return x.id === g.event_id; }); if (e) h = h.replace("<h1>", '<span class="gd-badge">🏁 ' + RTT("gd") + " · " + esc(e.nom) + "</span><h1>"); }
    var rc = routeCard(g) || (g.leaderMe && geRouteOk(g) && !g.event_id && atMine(g.jour, g.heure) > new Date() ? routeAsk(g) : ""); if (rc) { var m = h.indexOf('<section class="map">'); if (m < 0) m = h.indexOf('<section class="card stack virtcard">'); if (m >= 0) h = h.slice(0, m) + rc + h.slice(m); else h += rc; }
    if (g.event_id) { var others = S.evRides.filter(function(r){ return r.event_id === g.event_id && r.id !== g.id; });
      if (others.length) h += '<section class="card stack"><h2>' + RTT("otherWaves") + "</h2>" + others.map(function(r){ return '<a class="kv frow" href="#groupe-' + r.id + '"><span><b>' + esc(RTT("wave")(r.allure)) + '</b></span><span class="num">' + r.heure + " · " + RTT("waveN")(S.evCounts[r.id] || 0, r.max) + "</span></a>"; }).join("") + "</section>"; }
    return h;
  };
  var _vAccueil3 = vAccueil;
  vAccueil = function(){ var h = _vAccueil3.apply(this, arguments); if (!S.events.length) return h;
    var cards = S.events.slice(0, 2).map(eventCard).join(""), at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + cards + h.slice(at) : h + cards; };
  var _vAdmin3 = vAdmin;
  vAdmin = function(){ var h = _vAdmin3.apply(this, arguments); if (role !== "admin" || !S.admin) return h; setTimeout(loadGdMembers, 0);
    var at = h.indexOf('<section class="card stack lb-adm">'); return at >= 0 ? h.slice(0, at) + gdAdminHtml() + h.slice(at) : h + gdAdminHtml(); };
  var _bind3 = bind;
  bind = function(h){
    _bind3.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    if (h === "publier") formEnhance(q);
    bindRouteViz(document.querySelector("#main"));
    rebind(q("[data-rt-ask]"), function(){ var bx = q("[data-ge-box]"); if (!bx) return; bx.open = true; var rb = bx.querySelector(".rt-box") || bx; rb.scrollIntoView({behavior:"smooth", block:"center"}); });
    if (h.indexOf("groupe-") === 0) { var dl = q("[data-rt-dl]"); if (dl) rebind(dl, function(){ var g = GROUPES.find(function(x){ return x.id === h.slice(7); }); if (!g || !g.route) return;
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([gpxOut(g.route)], {type:"application/gpx+xml"})); a.download = (g.route.name || "parcours-sportsgroup").replace(/[^\w\- ]+/g, "").slice(0, 40) + ".gpx";
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000); }); }
    document.querySelectorAll("#main [data-gd-join]").forEach(function(b){ rebind(b, function(){
      if (!S.uid) { askAccount(); return; } b.disabled = true;
      sb.from("ride_members").insert({ride_id:b.dataset.gdJoin, user_id:S.uid}).then(chk).then(function(){ toast(RTT("joined")); S.evSig = null; loadEvents(); reload(); }, function(e){ b.disabled = false; fail(e); }); }); });
    if (h === "admin" && q(".gd-adm")) {
      var adm = q(".gd-adm"); bindRouteBox(adm); SG_PLACE_WIRE(adm); { var gl = adm.querySelector("#gd-lieu"); if (gl) gl.dataset.gd = "lieu"; }
      rebind(adm.querySelector("[data-gd-create]"), function(){
        var v = function(k){ return adm.querySelector('[data-gd="' + k + '"]').value.trim(); };
        var paces = v("allures").split(/[,; ]+/).map(Number).filter(function(a){ return a >= 5 && a <= 60; }).sort(function(a, b){ return a - b; }).slice(0, 6);
        if (!v("nom") || !paces.length || !v("heure")) { toast("Il faut un nom, une heure et au moins une allure."); return; }
        var route = S.form.route, sup = supOk(S.form.support), btn = adm.querySelector("[data-gd-create]"); btn.disabled = true;
        sb.from("events").insert({sport:SPORT_KEY, nom:v("nom").slice(0, 80), jour:v("jour"), lieu:v("lieu"), rdv:v("rdv").slice(0, 120), note:v("note").slice(0, 500), created_by:S.uid}).select("id").single().then(chk).then(function(ev){
          var L = LIEUX[v("lieu")] || {};
          var rows = paces.map(function(a, i){ return {sport:SPORT_KEY, leader:S.uid, event_id:ev.id, nom:(v("nom") + " · " + a + " km/h").slice(0, 80), lieu:v("lieu"), rdv:v("rdv").slice(0, 120) || (L.rdv || v("lieu")), adr:L.adr || "",
            lat:L.lat == null ? null : L.lat, lng:L.lng == null ? null : L.lng, jour:v("jour"), heure:addMin(v("heure"), i * 10), duree:Math.max(1, Math.min(8, +v("duree") || 3)), allure:a, max:49, velo:"route", nerv:1,
            deniv:route && route.dplus || 0, route:route || null, support:sup, fav_first:false, mods:[]}; });
          return sb.from("rides").insert(rows).then(chk);
        }).then(function(){ toast("Grand Départ créé : " + paces.length + " vague(s)."); S.form.route = null; S.form.support = []; S.evSig = null; loadEvents(); reload(); }, function(e){ btn.disabled = false; fail(e); });
      });
      document.querySelectorAll("#main [data-gd-lead]").forEach(function(b){ rebind(b, function(){ var sel = q('[data-gd-lead-sel="' + b.dataset.gdLead + '"]'); if (!sel || !sel.value) return;
        sb.rpc("sg_wave_leader", {p_ride:b.dataset.gdLead, p_user:sel.value}).then(chk).then(function(ok){ toast(ok ? "Chef de file nommé." : "Ce membre n'est pas inscrit dans cette vague."); S.evSig = null; S.gdMemSig = null; loadEvents(); }, fail); }); });
    }
  };

  /* ---------- Bandeau du haut : ma photo (ouvre mon profil) ; bouton « Installer l'appli » bien visible ---------- */
  var INS = {fr:{t:"Installe l'appli", s:"Un appui depuis ton écran d'accueil, comme une vraie appli. Gratuit, sans store.", b:"Installer", later:"Plus tard", me:"Mon profil"},
    nl:{t:"Installeer de app", s:"Eén tik vanaf je startscherm, zoals een echte app. Gratis, zonder store.", b:"Installeren", later:"Later", me:"Mijn profiel"},
    en:{t:"Install the app", s:"One tap from your home screen, like a real app. Free, no store.", b:"Install", later:"Later", me:"My profile"},
    de:{t:"App installieren", s:"Ein Tippen vom Startbildschirm, wie eine echte App. Kostenlos, ohne Store.", b:"Installieren", later:"Später", me:"Mein Profil"}};
  function IT(k){ var t = INS[LANG] || INS.fr; return t[k]; }
  function insState(){ try { return JSON.parse(localStorage.getItem("sg-install") || "{}") || {}; } catch(e) { return {}; } }
  function insSave(o){ try { localStorage.setItem("sg-install", JSON.stringify(o)); } catch(e) {} }
  function installed(){ return (typeof SG_STANDALONE === "function" && SG_STANDALONE()) || !!insState().done; }
  window.addEventListener("appinstalled", function(){ insSave({done:true}); document.querySelectorAll(".sg-ins-card, .sgm-ins, .sgf-install").forEach(function(x){ x.remove(); }); });
  if (typeof SG_STANDALONE === "function" && SG_STANDALONE() && !insState().done) insSave({done:true});
  function topBar(){
    var top = document.querySelector(".top"); if (!top) return;
    /* Ma photo dans le bandeau (téléphone et ordinateur) */
    var me = document.getElementById("sg-me-top"), url = S.uid && S.photoUrl[S.uid], ini = S.prof ? (S.prof.prenom || "?").charAt(0).toUpperCase() : "";
    if (!S.uid) { if (me) me.remove(); }
    else {
      if (!me) { me = document.createElement("button"); me.type = "button"; me.id = "sg-me-top"; me.className = "sg-me-top"; me.setAttribute("data-nofix", "");
        me.addEventListener("click", function(){ SG_MY_PAGE(); }); var bell = top.querySelector(".sgn"); top.insertBefore(me, bell ? bell.nextSibling : null); }
      me.setAttribute("aria-label", IT("me")); me.title = IT("me");
      var key = (url || "") + "|" + ini; if (me.dataset.k !== key) { me.dataset.k = key; me.style.backgroundImage = url ? 'url("' + url + '")' : ""; me.textContent = url ? "" : ini; me.classList.toggle("ph-on", !!url); }
    }
    document.querySelectorAll(".sga-av").forEach(function(av){ if (!url || av.classList.contains("ph-on")) return; av.style.backgroundImage = 'url("' + url + '")'; av.textContent = ""; av.classList.add("ph-on"); });
    if (installed()) document.querySelectorAll(".sgf-install").forEach(function(x){ x.remove(); });
    /* Installer : dans le menu, en haut de la liste */
    var sheet = document.querySelector("#sgm-sheet .sgm-card");
    if (sheet && SPORT_BUILD.mode === "pages") { var mi = sheet.querySelector(".sgm-ins");
      if (installed()) { if (mi) mi.remove(); }
      else if (!mi) { mi = document.createElement("button"); mi.type = "button"; mi.className = "btn btn-main sgm-ins"; mi.setAttribute("data-install", ""); mi.textContent = "⤓ " + IT("t");
        mi.addEventListener("click", function(){ SG_INSTALL(); }); var h = sheet.querySelector(".sgm-h"); h.parentNode.insertBefore(mi, h.nextSibling); }
      else mi.textContent = "⤓ " + IT("t"); }
  }
  function installCard(){
    if (SPORT_BUILD.mode !== "pages" || installed()) return "";
    var st = insState(); if (st.later && Date.now() - st.later < 14 * 864e5) return "";
    return '<section class="card sg-ins-card"><span class="emb" aria-hidden="true">' + (SPORT_EMBLEM[SPORT_KEY] || "") + '</span><div><b>' + IT("t") + '</b><p class="muted">' + IT("s") + '</p><div class="row"><button class="btn btn-main" data-install-card>⤓ ' + IT("b") + '</button><button class="btn btn-ghost" data-install-later>' + IT("later") + "</button></div></div></section>";
  }
  var _vAccueil4 = vAccueil;
  vAccueil = function(){ var h = _vAccueil4.apply(this, arguments), c = installCard(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };
  var _finish3 = finish;
  finish = function(){ _finish3(); topBar();
    var ic = document.querySelector("#main [data-install-card]"); if (ic && !ic.dataset.b) { ic.dataset.b = 1; ic.addEventListener("click", function(){ SG_INSTALL(); }); }
    var il = document.querySelector("#main [data-install-later]"); if (il && !il.dataset.b) { il.dataset.b = 1; il.addEventListener("click", function(){ insSave({later:Date.now()}); var c = il.closest(".sg-ins-card"); if (c) c.remove(); }); } };

  /* ---------- Padel : série (MD, WD, MX), niveau officiel, points, fiche officielle facultative et niveau réellement joué ----------
     Niveaux wallons 100 à 1000 (Piet, 08/12/2026). Le lien vers la fiche officielle (AFPadel, Padel Wallonie-Bruxelles,
     Tennis en Padel Vlaanderen) est facultatif et saisi par le membre lui-même : le site ne lit rien sur ces sites. */
  var PD = {
    fr:{t:"Mon classement padel", sub:"Les points officiels sous-estiment souvent le niveau : indique aussi le niveau auquel tu joues vraiment. C'est lui qui sert à trouver tes partenaires.",
      serie:"Ma série", serieNone:"—", series:{MD:"MD (messieurs)", WD:"WD (dames)", MX:"MX (mixte)"},
      pts:"Mes points officiels (Elo)", cat:"Mon niveau officiel", nc:"Pas encore classé·e", url:"Lien vers ma fiche officielle (facultatif)", urlPh:"https://…afpadel.be/…",
      urlHint:"Ta fiche AFPadel, Padel Wallonie-Bruxelles ou Tennis en Padel Vlaanderen. Facultatif : les joueurs de tes parties pourront l'ouvrir. SportsGroup ne lit rien sur ces sites.", play:"Je joue vraiment en", save:"Enregistrer", saved:"Classement enregistré.",
      badUrl:"Ce lien n'est pas une fiche officielle (AFPadel, Padel Wallonie-Bruxelles ou Tennis en Padel Vlaanderen).",
      needPlay:"Choisis le niveau auquel tu joues vraiment.", sheet:"Fiche officielle", official:"officiel", playsIn:"joue en", ask:"Indique ton niveau padel pour qu'on te propose des parties à ton niveau.", askBtn:"Indiquer mon niveau"},
    nl:{t:"Mijn padelklassement", sub:"Officiële punten onderschatten vaak het niveau: geef ook aan op welk niveau je echt speelt. Daarmee zoeken we je partners.",
      serie:"Mijn reeks", serieNone:"—", series:{MD:"MD (heren)", WD:"WD (dames)", MX:"MX (gemengd)"},
      pts:"Mijn officiële punten (Elo)", cat:"Mijn officiële niveau", nc:"Nog niet geklasseerd", url:"Link naar mijn officiële fiche (optioneel)", urlPh:"https://…",
      urlHint:"Je fiche bij Tennis en Padel Vlaanderen, Padel Wallonie-Bruxelles of AFPadel. Optioneel: de spelers van je matchen kunnen ze openen. SportsGroup leest niets op die sites.", play:"Ik speel echt op", save:"Bewaren", saved:"Klassement bewaard.",
      badUrl:"Deze link is geen officiële fiche (Tennis en Padel Vlaanderen, Padel Wallonie-Bruxelles of AFPadel).",
      needPlay:"Kies het niveau waarop je echt speelt.", sheet:"Officiële fiche", official:"officieel", playsIn:"speelt op", ask:"Geef je padelniveau op, dan stellen we matchen op jouw niveau voor.", askBtn:"Mijn niveau opgeven"},
    en:{t:"My padel ranking", sub:"Official points often underestimate the level: also say the level you really play at. That's what we use to find your partners.",
      serie:"My series", serieNone:"—", series:{MD:"MD (men)", WD:"WD (women)", MX:"MX (mixed)"},
      pts:"My official points (Elo)", cat:"My official level", nc:"Not ranked yet", url:"Link to my official profile (optional)", urlPh:"https://…",
      urlHint:"Your AFPadel, Padel Wallonie-Bruxelles or Tennis en Padel Vlaanderen profile. Optional: the players in your matches can open it. SportsGroup reads nothing on those sites.", play:"I really play at", save:"Save", saved:"Ranking saved.",
      badUrl:"This link is not an official profile (AFPadel, Padel Wallonie-Bruxelles or Tennis en Padel Vlaanderen).",
      needPlay:"Choose the level you really play at.", sheet:"Official profile", official:"official", playsIn:"plays at", ask:"Add your padel level so we can suggest matches at your level.", askBtn:"Add my level"},
    de:{t:"Meine Padel-Rangliste", sub:"Offizielle Punkte unterschätzen oft das Niveau: Gib auch an, auf welcher Stufe du wirklich spielst. Damit suchen wir deine Partner.",
      serie:"Meine Serie", serieNone:"—", series:{MD:"MD (Herren)", WD:"WD (Damen)", MX:"MX (Mixed)"},
      pts:"Meine offiziellen Punkte (Elo)", cat:"Meine offizielle Stufe", nc:"Noch nicht eingestuft", url:"Link zu meinem offiziellen Profil (freiwillig)", urlPh:"https://…",
      urlHint:"Dein Profil bei AFPadel, Padel Wallonie-Bruxelles oder Tennis en Padel Vlaanderen. Freiwillig: Die Spieler deiner Spiele können es öffnen. SportsGroup liest nichts auf diesen Seiten.", play:"Ich spiele wirklich auf", save:"Speichern", saved:"Rangliste gespeichert.",
      badUrl:"Dieser Link ist kein offizielles Profil (AFPadel, Padel Wallonie-Bruxelles oder Tennis en Padel Vlaanderen).",
      needPlay:"Wähle die Stufe, auf der du wirklich spielst.", sheet:"Offizielles Profil", official:"offiziell", playsIn:"spielt auf", ask:"Gib deine Padel-Stufe an, damit wir dir Spiele auf deinem Niveau vorschlagen.", askBtn:"Stufe angeben"}
  };
  function PDT(k){ var t = PD[LANG] || PD.fr; return t[k] != null ? t[k] : PD.fr[k]; }
  var PADEL_URL_RX = /^https:\/\/([a-z0-9-]+\.)*(tppwb\.be|tennispadelwalloniebruxelles\.be|afpadel\.be|aftnet\.be|tennisenpadelvlaanderen\.be|tennisvlaanderen\.be)\/[^\s<>"']+$/i;
  function isPadel(){ return SPORT_KEY === "padel" && typeof PADEL_CATS !== "undefined"; }
  function padelLine(pd, link){
    if (!pd || !pd.play) return "";
    var ser = pd.serie && PADEL_SERIES.indexOf(pd.serie) >= 0 ? pd.serie + " " : "", cat = PADEL_NORM(pd.cat);
    var off = cat && cat !== "NC" ? esc(ser + cat) + " " + PDT("official") + (pd.pts ? " · " + esc(String(pd.pts)) + " pts" : "") : PDT("nc");
    return '<span class="pd-line"><b class="pd-play">' + PDT("playsIn") + " " + esc(PADEL_SHOW(pd.play)) + "</b> · " + off + (link && pd.url && PADEL_URL_RX.test(pd.url) ? ' · <a href="' + esc(pd.url) + '" target="_blank" rel="noopener noreferrer">' + PDT("sheet") + " ↗</a>" : "") + "</span>";
  }
  function padelForm(){
    var pd = (S.prof && S.prof.padel) || {}, cats = PADEL_CATS.map(function(c){ return c[0]; }), cat0 = PADEL_NORM(pd.cat || "NC") || "NC", play0 = PADEL_NORM(pd.play || "");
    var opt = function(sel, withNc){ return (withNc ? '<option value="NC"' + (sel === "NC" || !sel ? " selected" : "") + ">" + PDT("nc") + "</option>" : '<option value="">—</option>') +
      cats.map(function(c){ return '<option value="' + c + '"' + (c === sel ? " selected" : "") + ">" + (withNc || PADEL_BE() ? c : PADEL_SHOW(c)) + "</option>"; }).join(""); };
    var sers = PDT("series");
    var world = !PADEL_BE() && cat0 === "NC" && !pd.url;   /* hors de Belgique : pas de classement belge à remplir, seulement le niveau joué */
    return '<div class="pd-form stack' + (world ? " pd-world" : "") + '" style="gap:10px"><h3>🎾 ' + PDT("t") + '</h3><p class="hint">' + (world ? PADEL_WORLD[LANG] || PADEL_WORLD.fr : PDT("sub")) + "</p>" +
      '<div class="two"><label>' + PDT("serie") + '<select data-pd="serie"><option value="">' + PDT("serieNone") + "</option>" + PADEL_SERIES.map(function(x){ return '<option value="' + x + '"' + (pd.serie === x ? " selected" : "") + ">" + esc(sers[x]) + "</option>"; }).join("") + "</select></label>" +
      '<label>' + PDT("cat") + '<select data-pd="cat">' + opt(cat0, true) + "</select></label></div>" +
      '<label class="pd-pts">' + PDT("pts") + '<input type="number" inputmode="numeric" min="0" max="9999" step="1" data-pd="pts" value="' + esc(pd.pts != null ? pd.pts : "") + '"></label>' +
      '<label class="pd-url">' + PDT("url") + '<input type="url" inputmode="url" data-pd="url" placeholder="' + PDT("urlPh") + '" value="' + esc(pd.url || "") + '"><small class="hint">' + PDT("urlHint") + "</small></label>" +
      '<label>' + PDT("play") + '<select data-pd="play">' + opt(play0, false) + "</select></label>" +
      '<p class="sga-err pd-err" hidden></p><button type="button" class="btn btn-main" data-pd-save>' + PDT("save") + "</button></div>";
  }
  function bindPadelForm(root){
    var f = root.querySelector(".pd-form"); if (!f) return;
    var g = function(k){ return f.querySelector('[data-pd="' + k + '"]'); }, err = f.querySelector(".pd-err");
    var sync = function(){ var nc = g("cat").value === "NC"; f.querySelector(".pd-pts").hidden = nc; g("pts").disabled = nc;
      if (!g("play").value && !nc) g("play").value = g("cat").value; };
    g("cat").addEventListener("change", sync); sync();
    f.querySelector("[data-pd-save]").addEventListener("click", function(){
      var cat = g("cat").value, url = g("url").value.trim(), play = g("play").value, serie = g("serie").value, pts = g("pts").value === "" ? null : Math.max(0, Math.min(9999, Math.round(+g("pts").value)));
      var e = !play ? PDT("needPlay") : url && (url.length > 200 || !PADEL_URL_RX.test(url)) ? PDT("badUrl") : "";
      err.textContent = e; err.hidden = !e; if (e) return;
      var v = {cat:cat, play:play}; if (serie) v.serie = serie; if (url) v.url = url; if (cat !== "NC" && pts != null) v.pts = String(pts);
      var c = Object.assign({}, (S.prof && S.prof.cibles) || {}); c.padel = PADEL_VAL(play);
      sb.from("profiles").update({padel:v, cibles:c}).eq("id", S.uid).then(chk).then(function(){
        S.prof.padel = v; S.prof.cibles = c; ME.cible = c.padel; demande.allure = c.padel; var me = S.people.get(S.uid); if (me) { me.padel = v; me.cibles = c; }
        S.sig = null; toast(PDT("saved")); var p = document.getElementById("sglegal"); if (p && p.contains(f) && root.id === "sglegal") p.hidden = true; reload(); }, fail);
    });
  }
  var _profile3 = SG_PROFILE;
  SG_PROFILE = function(){
    _profile3.apply(this, arguments);
    if (!isPadel() || !S.uid) return;
    var el = document.getElementById("sglegal"), body = el && el.querySelector(".sgl-body"); if (!body || body.querySelector(".pd-form")) return;
    var d = document.createElement("div"); d.innerHTML = padelForm(); body.insertBefore(d.firstChild, body.firstChild); bindPadelForm(el);
  };
  function padelAskCard(){ if (!isPadel() || !S.uid || !S.prof || (S.prof.padel && S.prof.padel.play)) return "";
    return '<section class="card stack pd-ask"><p>🎾 ' + PDT("ask") + '</p><button class="btn btn-main" data-pd-open>' + PDT("askBtn") + "</button></section>"; }
  SG_LV.padelAsk = padelAskCard;   /* aussi montrée par l'accueil à une question (sports/padel-parties.js) */
  var _vAccueil5 = vAccueil;
  vAccueil = function(){ var h = _vAccueil5.apply(this, arguments), c = padelAskCard(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };
  var _finish4 = finish;
  finish = function(){ _finish4();
    if (!isPadel()) return;
    var po = document.querySelector("#main [data-pd-open]"); if (po && !po.dataset.b) { po.dataset.b = 1; po.addEventListener("click", function(){ SG_PROFILE(); }); }
    /* Catégorie jouée à côté du prénom, et la ligne complète (avec la fiche officielle) sur le profil d'un membre */
    /* Sans profil public (sports/flags.js), le prénom n'est pas un lien : on retrouve le membre dans le groupe affiché */
    var gq = /^#groupe-/.test(location.hash) ? GROUPES.find(function(x){ return x.id === location.hash.slice(8); }) : null;
    document.querySelectorAll("#main a.mlink[data-member], #main .member .who > b:first-child").forEach(function(a){
      var row = a.parentNode; if (row.querySelector(".pd-tag")) return;
      var k = a.dataset.member ? MP_SEEN[a.dataset.member] || null : null, id = k ? idOfKey(k) : null;
      if (!a.dataset.member) { var mm = gq && gq.membres.find(function(x){ return key(x) === a.textContent.trim(); }); id = mm ? mm[4] : (a.closest(".member") && a.closest(".member").querySelector(".av.me") ? S.uid : null); }
      var p = id && (id === S.uid ? S.prof : S.people.get(id)); if (!p || !p.padel || !p.padel.play) return;
      var t = document.createElement("span"); t.className = "pd-tag"; t.textContent = (p.padel.serie ? p.padel.serie + " " : "") + PADEL_SHOW(p.padel.play); t.title = PDT("playsIn") + " " + PADEL_SHOW(p.padel.play); (a.nextElementSibling && a.nextElementSibling.classList.contains("sg-jer") ? a.nextElementSibling : a).after(t);
      /* Fiche officielle donnée par le joueur lui-même : celui qui rejoint voit avec qui il va jouer */
      if (p.padel.url && PADEL_URL_RX.test(p.padel.url)) { var lk = document.createElement("a"); lk.className = "pd-sheet"; lk.href = p.padel.url; lk.target = "_blank"; lk.rel = "noopener noreferrer"; lk.textContent = PDT("sheet") + " ↗"; t.after(lk); } });
    if (/^#membre-/.test(location.hash)) { var e = MP_FIND(location.hash.slice(8)), h1 = document.querySelector("#main h1"), p = e && (e.id === S.uid ? S.prof : S.people.get(e.id));
      if (h1 && p && p.padel && p.padel.play && !document.querySelector("#main .pd-member")) { var d = document.createElement("p"); d.className = "pd-member"; d.innerHTML = padelLine(p.padel, true); h1.after(d); } }
  };

  /* ---------- Double authentification (2FA, facultative) : code à 6 chiffres d'une application d'authentification ---------- */
  var MF = {
    fr:{t:"Double authentification", nudge:"Protège ton compte : un code à 6 chiffres en plus du mot de passe.", nudgeBtn:"Activer (2 min)", later:"Plus tard",
      off:"Facultative. À chaque connexion, en plus du mot de passe, un code à 6 chiffres donné par une application sur ton téléphone. Même si quelqu'un trouve ton mot de passe, il ne peut pas entrer.",
      on:"Active : un code t'est demandé à chaque connexion.", enable:"Activer la double authentification", disable:"Désactiver",
      s1:"Installe une application d'authentification sur ton téléphone (par exemple Google Authenticator, Microsoft Authenticator, Aegis ou 2FAS).",
      s2:"Dans l'application, ajoute un compte et scanne ce code :", manual:"Pas de scan possible ? Tape cette clé :",
      s3:"Tape le code à 6 chiffres affiché par l'application :", code:"Code à 6 chiffres", confirm:"Confirmer", cancel:"Annuler",
      done:"Double authentification activée.", offDone:"Double authentification désactivée.", bad:"Code incorrect ou expiré. Tape le code affiché maintenant.",
      lost:"Téléphone perdu ? Écris-nous depuis la page Contact : après vérification de ton identité, nous retirons la double authentification.",
      askT:"Code de connexion", ask:"Mot de passe accepté ✓. Dernière étape : ton compte est protégé par la double authentification. Ouvre ton application d'authentification (Google Authenticator, Aegis…) et tape le code à 6 chiffres affiché pour SportsGroup.", logout:"Se déconnecter",
      hint:"Après l'inscription, tu pourras ajouter la double authentification (facultative) en un clic.", err:"Impossible pour le moment, réessaie dans un instant."},
    nl:{t:"Tweestapsverificatie", nudge:"Bescherm je account: een code van 6 cijfers naast je wachtwoord.", nudgeBtn:"Inschakelen (2 min)", later:"Later",
      off:"Optioneel. Bij elke aanmelding vraagt de site, naast je wachtwoord, een code van 6 cijfers uit een app op je telefoon. Ook wie je wachtwoord vindt, komt er niet in.",
      on:"Actief: bij elke aanmelding wordt een code gevraagd.", enable:"Tweestapsverificatie inschakelen", disable:"Uitschakelen",
      s1:"Installeer een authenticator-app op je telefoon (bijvoorbeeld Google Authenticator, Microsoft Authenticator, Aegis of 2FAS).",
      s2:"Voeg in de app een account toe en scan deze code:", manual:"Scannen lukt niet? Typ deze sleutel:",
      s3:"Typ de code van 6 cijfers die de app toont:", code:"Code van 6 cijfers", confirm:"Bevestigen", cancel:"Annuleren",
      done:"Tweestapsverificatie ingeschakeld.", offDone:"Tweestapsverificatie uitgeschakeld.", bad:"Code onjuist of verlopen. Typ de code die nu wordt getoond.",
      lost:"Telefoon kwijt? Schrijf ons via de pagina Contact: na controle van je identiteit schakelen we de tweestapsverificatie uit.",
      askT:"Aanmeldcode", ask:"Wachtwoord aanvaard ✓. Laatste stap: je account is beschermd met tweestapsverificatie. Open je authenticator-app (Google Authenticator, Aegis…) en typ de code van 6 cijfers voor SportsGroup.", logout:"Afmelden",
      hint:"Na je inschrijving kun je met één klik tweestapsverificatie toevoegen (optioneel).", err:"Nu niet mogelijk, probeer het zo opnieuw."},
    en:{t:"Two-factor authentication", nudge:"Protect your account: a 6-digit code on top of your password.", nudgeBtn:"Turn on (2 min)", later:"Later",
      off:"Optional. Each time you sign in, on top of your password, you type a 6-digit code from an app on your phone. Even someone who finds your password cannot get in.",
      on:"On: a code is asked each time you sign in.", enable:"Turn on two-factor authentication", disable:"Turn off",
      s1:"Install an authenticator app on your phone (for example Google Authenticator, Microsoft Authenticator, Aegis or 2FAS).",
      s2:"In the app, add an account and scan this code:", manual:"Can't scan? Type this key:",
      s3:"Type the 6-digit code shown by the app:", code:"6-digit code", confirm:"Confirm", cancel:"Cancel",
      done:"Two-factor authentication is on.", offDone:"Two-factor authentication is off.", bad:"Wrong or expired code. Type the code shown now.",
      lost:"Lost your phone? Write to us from the Contact page: once we have checked it is you, we remove two-factor authentication.",
      askT:"Sign-in code", ask:"Password accepted ✓. Last step: your account is protected by two-factor authentication. Open your authenticator app (Google Authenticator, Aegis…) and type the 6-digit code shown for SportsGroup.", logout:"Sign out",
      hint:"After signing up, you can add two-factor authentication (optional) in one click.", err:"Not possible right now, try again in a moment."},
    de:{t:"Zwei-Faktor-Authentifizierung", nudge:"Schütze dein Konto: ein 6-stelliger Code zusätzlich zum Passwort.", nudgeBtn:"Aktivieren (2 Min.)", later:"Später",
      off:"Freiwillig. Bei jeder Anmeldung gibst du zusätzlich zum Passwort einen 6-stelligen Code aus einer App auf deinem Handy ein. Selbst wer dein Passwort findet, kommt nicht hinein.",
      on:"Aktiv: Bei jeder Anmeldung wird ein Code abgefragt.", enable:"Zwei-Faktor-Authentifizierung aktivieren", disable:"Deaktivieren",
      s1:"Installiere eine Authenticator-App auf deinem Handy (zum Beispiel Google Authenticator, Microsoft Authenticator, Aegis oder 2FAS).",
      s2:"Füge in der App ein Konto hinzu und scanne diesen Code:", manual:"Scannen geht nicht? Gib diesen Schlüssel ein:",
      s3:"Gib den 6-stelligen Code aus der App ein:", code:"6-stelliger Code", confirm:"Bestätigen", cancel:"Abbrechen",
      done:"Zwei-Faktor-Authentifizierung aktiviert.", offDone:"Zwei-Faktor-Authentifizierung deaktiviert.", bad:"Code falsch oder abgelaufen. Gib den aktuell angezeigten Code ein.",
      lost:"Handy verloren? Schreib uns über die Seite Kontakt: Nach Prüfung deiner Identität entfernen wir die Zwei-Faktor-Authentifizierung.",
      askT:"Anmeldecode", ask:"Passwort akzeptiert ✓. Letzter Schritt: Dein Konto ist mit Zwei-Faktor-Authentifizierung geschützt. Öffne deine Authenticator-App (Google Authenticator, Aegis…) und gib den 6-stelligen Code für SportsGroup ein.", logout:"Abmelden",
      hint:"Nach der Registrierung kannst du mit einem Klick die Zwei-Faktor-Authentifizierung hinzufügen (freiwillig).", err:"Gerade nicht möglich, versuch es gleich noch einmal."}};
  function MFT(k){ var t = MF[LANG] || MF.fr; return t[k] != null ? t[k] : MF.fr[k]; }
  function mfaLater(){ try { var o = JSON.parse(localStorage.getItem("sg-2fa") || "{}") || {}; return o.later && Date.now() - o.later < 30 * 864e5; } catch(e) { return false; } }
  function mfaCodeField(id){ return SG_FIELD(id, MFT("code"), "text", "", "", 'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" class="mf-code"'); }
  function mfaCodeOf(el, id){ return (el.querySelector("#" + id).value || "").replace(/\D/g, ""); }
  /* S.mfa : null = pas encore su, false = sans 2FA, {id} = 2FA active */
  function mfaRefresh(){
    if (!S.uid || !sb.auth.mfa) { S.mfa = null; return Promise.resolve(null); }
    return sb.auth.mfa.listFactors().then(function(r){
      var f = r && r.data && r.data.totp && r.data.totp[0], v = f ? {id:f.id} : false, ch = JSON.stringify(v) !== JSON.stringify(S.mfa);
      S.mfa = v; if (ch) { mfaSecFill(); soft(); } return v; }, function(){ return null; });
  }
  function mfaNeeded(){
    if (!sb.auth.mfa) return Promise.resolve(false);
    return sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function(r){ var d = r && r.data; return !!(d && d.currentLevel === "aal1" && d.nextLevel === "aal2"); }, function(){ return false; });
  }
  function mfaVerify(fid, code){
    return sb.auth.mfa.challenge({factorId:fid}).then(function(r){ if (r.error) throw r.error; return sb.auth.mfa.verify({factorId:fid, challengeId:r.data.id, code:code}); })
      .then(function(r){ if (r.error) throw r.error; return r.data; });
  }
  function mfaErr(e){ return e && /mfa_verification|invalid totp|challenge/i.test((e.code || "") + " " + (e.message || "")) ? MFT("bad") : MFT("err"); }
  /* À la connexion : le mot de passe ne suffit plus, on demande le code */
  function mfaAskPanel(){
    var el = SG_PANEL(MFT("askT"), "<p>" + MFT("ask") + "</p>" + mfaCodeField("mf-login") + '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-ghost" data-mf-out>' + MFT("logout") + '</button><button type="button" class="btn btn-main" data-mf-go>' + MFT("confirm") + '</button></div><p class="sga-hint">' + MFT("lost") + "</p>");
    el.classList.add("mf-ask");
    var inp = el.querySelector("#mf-login"), go = el.querySelector("[data-mf-go]"); setTimeout(function(){ inp.focus(); }, 50);
    var send = function(){
      var code = mfaCodeOf(el, "mf-login"); if (!SG_ERR(el, code.length !== 6 ? MFT("bad") : "")) return;
      go.disabled = true;
      sb.auth.mfa.listFactors().then(function(r){ var f = r && r.data && r.data.totp && r.data.totp[0]; if (!f) throw new Error("no factor"); return mfaVerify(f.id, code); })
        .then(function(){ go.disabled = false; el.hidden = true; el.classList.remove("mf-ask"); if (S.recovery) setTimeout(newPasswordPanel, 0); }, function(e){ go.disabled = false; inp.value = ""; inp.focus(); SG_ERR(el, mfaErr(e)); });
    };
    go.addEventListener("click", send);
    inp.addEventListener("keydown", function(e){ if (e.key === "Enter") send(); });
    inp.addEventListener("input", function(){ if (mfaCodeOf(el, "mf-login").length === 6) send(); });
    el.querySelector("[data-mf-out]").addEventListener("click", function(){ el.hidden = true; el.classList.remove("mf-ask"); sb.auth.signOut(); });
  }
  /* Activer : QR code + clé, puis le premier code pour confirmer */
  function mfaEnroll(){
    if (!S.uid) return SG_LOGIN();
    sb.auth.mfa.listFactors().then(function(r){
      var old = ((r.data && r.data.all) || []).filter(function(f){ return f.status !== "verified"; });
      return Promise.all(old.map(function(f){ return sb.auth.mfa.unenroll({factorId:f.id}); }));
    }).then(function(){ return sb.auth.mfa.enroll({factorType:"totp", issuer:SPORT_BUILD.brand || "SportsGroup", friendlyName:"SportsGroup"}); }).then(function(r){
      if (r.error) throw r.error;
      var d = r.data, fid = d.id, qr = String(d.totp.qr_code || ""), m = qr.match(/^data:image\/svg\+xml;utf-8,([\s\S]*)$/);
      if (m) qr = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(m[1]);
      if (!/^data:image\//.test(qr)) qr = "";
      var key = String(d.totp.secret || "").replace(/(.{4})/g, "$1 ").trim(), done = false;
      var el = SG_PANEL("🔐 " + MFT("t"), '<ol class="mf-steps"><li>' + MFT("s1") + "</li><li>" + MFT("s2") + (qr ? '<div class="mf-qr"><img alt="QR code" width="180" height="180"></div>' : "") +
        '<p class="sga-hint">' + MFT("manual") + ' <code class="mf-key">' + esc(key) + "</code></p></li><li>" + MFT("s3") + mfaCodeField("mf-new") + "</li></ol>" +
        '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-ghost" data-mf-cancel>' + MFT("cancel") + '</button><button type="button" class="btn btn-main" data-mf-ok>' + MFT("confirm") + "</button></div>");
      if (qr) el.querySelector(".mf-qr img").src = qr;
      var ok = el.querySelector("[data-mf-ok]"), inp = el.querySelector("#mf-new");
      var drop = function(){ if (!done) { done = true; sb.auth.mfa.unenroll({factorId:fid}).catch(function(){}); } };
      var send = function(){
        var code = mfaCodeOf(el, "mf-new"); if (!SG_ERR(el, code.length !== 6 ? MFT("bad") : "")) return;
        ok.disabled = true;
        mfaVerify(fid, code).then(function(){ done = true; ok.disabled = false; S.mfa = {id:fid}; el.hidden = true; toast("🔐 " + MFT("done")); soft(); if (S.prof && S.prof.is_admin) { S.sig = null; reload(); } },
          function(e){ ok.disabled = false; inp.value = ""; inp.focus(); SG_ERR(el, mfaErr(e)); });
      };
      ok.addEventListener("click", send);
      inp.addEventListener("keydown", function(e){ if (e.key === "Enter") send(); });
      el.querySelector("[data-mf-cancel]").addEventListener("click", function(){ drop(); el.hidden = true; });
      el.querySelector(".sgl-x").addEventListener("click", drop);
    }).catch(function(e){ console.warn(e); toast(MFT("err")); });
  }
  function mfaDisable(btn){
    if (!S.mfa || !S.mfa.id) return; btn.disabled = true;
    sb.auth.mfa.unenroll({factorId:S.mfa.id}).then(function(r){ if (r && r.error) throw r.error; return sb.auth.refreshSession(); })
      .then(function(){ S.mfa = false; mfaSecFill(); toast(MFT("offDone")); soft(); }, function(e){ btn.disabled = false; console.warn(e); toast(MFT("err")); });
  }
  /* Profil : une section « Double authentification » sous le mot de passe */
  function mfaSecHtml(){
    if (S.mfa === null) return '<p class="sga-hint">…</p>';
    return S.mfa ? '<p class="mf-on">✓ ' + MFT("on") + '</p><button type="button" class="btn btn-ghost" data-mf-off>' + MFT("disable") + '</button><p class="sga-hint">' + MFT("lost") + "</p>"
      : '<p class="sga-hint">' + MFT("off") + '</p><button type="button" class="btn btn-ghost" data-mf-on>🔐 ' + MFT("enable") + "</button>";
  }
  function mfaSecFill(){
    var box = document.querySelector("#sglegal .mf-sec .mf-body"); if (!box) return;
    box.innerHTML = mfaSecHtml();
    var on = box.querySelector("[data-mf-on]"), off = box.querySelector("[data-mf-off]");
    if (on) on.addEventListener("click", mfaEnroll);
    if (off) off.addEventListener("click", function(){ mfaDisable(off); });
  }
  var _profile4 = SG_PROFILE;
  SG_PROFILE = function(){
    _profile4.apply(this, arguments);
    if (!S.uid || !sb.auth.mfa) return;
    var el = document.getElementById("sglegal"), pw = el && el.querySelector("[data-pwd]"), sec = pw && pw.closest(".sga-sec"); if (!sec || el.querySelector(".mf-sec")) return;
    var d = document.createElement("section"); d.className = "sga-sec mf-sec"; d.innerHTML = "<h3>🔐 " + MFT("t") + '</h3><div class="mf-body"></div>'; sec.after(d);
    mfaSecFill(); if (S.mfa === null) mfaRefresh();
  };
  /* Inscription : une ligne discrète sous le mot de passe pour l'annoncer */
  var _signup2 = SG_SIGNUP;
  SG_SIGNUP = function(step){
    var r = _signup2.apply(this, arguments);
    var el = document.getElementById("sglegal"), pw = step === 1 && el && el.querySelector("#a-pwd"), f = pw && pw.closest(".sga-f");
    if (f && !el.querySelector(".mf-hint")) { var p = document.createElement("p"); p.className = "sga-hint mf-hint"; p.textContent = "🔐 " + MFT("hint"); f.after(p); }
    return r;
  };
  /* Accueil : une ligne discrète tant que la 2FA n'est pas active (« Plus tard » la cache 30 jours) */
  function mfaNudge(){
    if (!S.uid || S.mfa !== false || mfaLater() || (typeof needsOnboard === "function" && needsOnboard())) return "";
    return '<p class="mf-nudge"><span>🔐 ' + MFT("nudge") + '</span> <button type="button" class="lnk" data-mf-on>' + MFT("nudgeBtn") + '</button> <button type="button" class="lnk mf-later" data-mf-later>' + MFT("later") + "</button></p>";
  }
  var _vAccueil6 = vAccueil;
  vAccueil = function(){ var h = _vAccueil6.apply(this, arguments), c = mfaNudge(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };
  var _finish5 = finish;
  finish = function(){ _finish5();
    var on = document.querySelector("#main .mf-nudge [data-mf-on]"); if (on && !on.dataset.b) { on.dataset.b = 1; on.addEventListener("click", mfaEnroll); }
    var lt = document.querySelector("#main [data-mf-later]"); if (lt && !lt.dataset.b) { lt.dataset.b = 1; lt.addEventListener("click", function(){
      try { localStorage.setItem("sg-2fa", JSON.stringify({later:Date.now()})); } catch(e) {} var n = lt.closest(".mf-nudge"); if (n) n.remove(); }); }
  };

  /* ---------- Mes amis : agenda partagé avec les favoris réciproques, amis dispos, accès facile ---------- */
  var AF = {
    fr:{t:"Mon agenda partagé", sub:"Tes amis, ce sont les personnes que tu as mises en favori ★ et qui t'ont aussi mis en favori. Si tu le veux, ils voient tes disponibilités (jour, créneau, commune), rien d'autre.",
      who:"Mes disponibilités sont visibles par", friends:"Mes amis", nobody:"Personne", saved:"C'est noté.",
      dispT:"Mes amis dispos (14 prochains jours)", none:"Aucun ami ne partage de disponibilité pour l'instant. Ajoute des favoris ★ depuis tes sorties ou la liste « Croisés récemment ».",
      anon:"Dans tous les cas, tes disponibilités servent aussi, sans ton nom, à compter combien de personnes sont dispos par créneau (jamais affiché sous 3 personnes).", menu:"Mes amis", week:"Ma semaine"},
    nl:{t:"Mijn gedeelde agenda", sub:"Je vrienden zijn mensen die jij als favoriet ★ hebt en die jou ook als favoriet hebben. Als je wilt, zien ze je beschikbaarheden (dag, tijdslot, gemeente), niets meer.",
      who:"Mijn beschikbaarheden zijn zichtbaar voor", friends:"Mijn vrienden", nobody:"Niemand", saved:"Genoteerd.",
      dispT:"Vrienden die vrij zijn (komende 14 dagen)", none:"Nog geen enkele vriend deelt zijn beschikbaarheden. Voeg favorieten ★ toe vanuit je ritten of de lijst « Onlangs ontmoet ».",
      anon:"Hoe dan ook tellen je beschikbaarheden ook mee, zonder je naam, om te weten hoeveel mensen per tijdslot vrij zijn (nooit getoond onder 3 personen).", menu:"Mijn vrienden", week:"Mijn week"},
    en:{t:"My shared schedule", sub:"Your friends are people you have added as a favourite ★ who have also added you. If you wish, they see your availability (day, time slot, town), nothing else.",
      who:"My availability is visible to", friends:"My friends", nobody:"Nobody", saved:"Saved.",
      dispT:"Friends who are free (next 14 days)", none:"No friend is sharing their availability yet. Add favourites ★ from your outings or the « Met recently » list.",
      anon:"In any case, your availability is also used, without your name, to count how many people are free per time slot (never shown below 3 people).", menu:"My friends", week:"My week"},
    de:{t:"Mein geteilter Kalender", sub:"Deine Freunde sind Personen, die du als Favorit ★ markiert hast und die dich auch markiert haben. Wenn du willst, sehen sie deine Verfügbarkeit (Tag, Zeitfenster, Gemeinde), sonst nichts.",
      who:"Meine Verfügbarkeit sehen", friends:"Meine Freunde", nobody:"Niemand", saved:"Gespeichert.",
      dispT:"Freunde, die Zeit haben (nächste 14 Tage)", none:"Noch teilt kein Freund seine Verfügbarkeit. Füge Favoriten ★ aus deinen Aktivitäten oder der Liste « Kürzlich getroffen » hinzu.",
      anon:"In jedem Fall wird deine Verfügbarkeit auch ohne deinen Namen gezählt, um zu wissen, wie viele Personen pro Zeitfenster frei sind (nie unter 3 Personen angezeigt).", menu:"Meine Freunde", week:"Meine Woche"}};
  function AFT(k){ var t = AF[LANG] || AF.fr; return t[k] != null ? t[k] : AF.fr[k]; }
  /* « Ma semaine » : sous 3 personnes, on ne donne plus le nombre exact */
  ["fr", "nl", "en", "de"].forEach(function(l){ var w = {fr:"Pas encore assez de monde sur ce créneau (il faut 3 personnes). On te prévient dès que le groupe se forme.",
    nl:"Nog niet genoeg mensen in dit tijdslot (er zijn er 3 nodig). We verwittigen je zodra de groep er is.",
    en:"Not enough people in this slot yet (3 needed). We'll let you know as soon as the group forms.",
    de:"Noch nicht genug Leute in diesem Zeitfenster (3 nötig). Wir melden uns, sobald die Gruppe steht."}[l];
    if (I18N[l]) I18N[l].waitingSlot = function(){ return w; }; });
  S.friendDispos = null; S.friendAt = 0;
  function loadFriendDispos(force){
    /* Une fois par minute au plus sur une même page ; en changeant de page (accueil → Mes amis), on relit tout de suite */
    if (!S.uid || (!force && Date.now() - S.friendAt < 60000 && S.friendHash === location.hash)) return;
    S.friendAt = Date.now(); S.friendHash = location.hash;
    var to = new Date(TODAY + "T12:00:00"); to.setDate(to.getDate() + 14);
    sb.rpc("sg_friend_dispos", {p_sport:null, p_from:TODAY, p_to:to.toISOString().slice(0, 10)}).then(function(res){
      var rows = chk(res) || [], ch = JSON.stringify(rows) !== JSON.stringify(S.friendDispos); S.friendDispos = rows; if (ch && (location.hash === "#cyclos" || !location.hash || location.hash === "#accueil")) soft();
    }).catch(function(e){ console.warn(e); });
  }
  /* Calendrier des favoris de l'accueil (sports/membres.js) : disponibilités que mes amis partagent avec moi, 14 jours */
  SG_LV.friendDispos = function(){ loadFriendDispos(); return S.friendDispos; };
  function afDay(d){ try { return new Date(d + "T12:00:00").toLocaleDateString(LANG + "-BE", {weekday:"short", day:"numeric", month:"short"}); } catch(e) { return d; } }
  function afCard(){
    if (!S.uid || !S.acc) return "";
    var shared = +S.acc.agenda === 0, rows = S.friendDispos, sl = (I18N[LANG] || I18N.fr).slots || [];
    var list = rows === null ? '<p class="muted">…</p>' : rows.length ? '<ul class="af-list">' + rows.map(function(r){
        return "<li><b>" + esc(r.prenom) + " " + esc(r.initiale || "") + "</b><span>" + (SPORT_EMBLEM[r.sport] ? '<i class="af-sp" aria-hidden="true">' + SPORT_EMBLEM[r.sport] + "</i>" : "") + esc(afDay(r.jour)) + " · " + esc(sl[r.slot] || "") + " · " + esc(LIEUX[r.lieu] ? LIEUX[r.lieu].nom[LANG] : r.lieu) + "</span></li>"; }).join("") + "</ul>"
      : '<p class="muted">' + AFT("none") + "</p>";
    return '<section class="card stack af-card"><div><h2>📅 ' + AFT("t") + '</h2><p class="muted" style="font-size:13.5px">' + AFT("sub") + "</p></div>" +
      '<fieldset class="af-seg"><legend>' + AFT("who") + "</legend>" +
      '<label><input type="radio" name="af-vis" value="0"' + (shared ? " checked" : "") + "><span>★ " + AFT("friends") + "</span></label>" +
      '<label><input type="radio" name="af-vis" value="1"' + (shared ? "" : " checked") + "><span>🔒 " + AFT("nobody") + "</span></label></fieldset>" +
      "<h3>" + AFT("dispT") + "</h3>" + list + '<p class="sga-hint">' + AFT("anon") + ' <a href="#semaine">' + AFT("week") + " →</a></p></section>";
  }
  if (typeof vCyclos === "function") {
    var _vCyclos = vCyclos;
    vCyclos = function(){ var h = _vCyclos.apply(this, arguments), c = afCard(); loadFriendDispos(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };
  }
  var _finish6 = finish;
  finish = function(){ _finish6();
    document.querySelectorAll('#main input[name="af-vis"]').forEach(function(r){ if (r.dataset.b) return; r.dataset.b = 1;
      r.addEventListener("change", function(){ var a = SG_LOAD(); if (!a) return; a.agenda = +r.value; SG_STORE(a); toast(AFT("saved")); }); });
    /* « Mes amis » à côté de mon profil (dans le menu sur téléphone) */
    var me = document.querySelector(".demorow [data-acc='profile']"), lk = document.querySelector(".demorow .sgm-friends");
    if (!S.uid) { if (lk) lk.remove(); }
    else if (me && !lk) { lk = document.createElement("a"); lk.href = "#cyclos"; lk.className = "sgm-friends"; me.after(lk); }
    if (lk) lk.textContent = "★ " + AFT("menu");
  };
  /* Équipe : disponibilités par créneau (des nombres, jamais de noms) pour piloter le service */
  S.admDispos = null; S.admDisposAt = 0;
  function loadAdmDispos(){
    if (Date.now() - S.admDisposAt < 30000) return; S.admDisposAt = Date.now();
    sb.rpc("sg_admin_dispos", {p_days:7}).then(function(res){ var rows = chk(res) || [], ch = JSON.stringify(rows) !== JSON.stringify(S.admDispos); S.admDispos = rows; if (ch && location.hash === "#admin") soft(); })
      .catch(function(e){ console.warn(e); });
  }
  function admDisposHtml(){
    var rows = S.admDispos, sl = (I18N.fr && I18N.fr.slots) || [];
    var tot = function(k){ return (rows || []).reduce(function(t, r){ return t + (+r[k] || 0); }, 0); };
    var body = rows === null ? '<p class="muted">…</p>' : !rows.length ? '<p class="muted">Aucune disponibilité encodée pour les 7 prochains jours.</p>' :
      '<div class="adm-dispo-wrap"><table class="adm-dispo"><thead><tr><th>Jour</th><th>Créneau</th><th>Sport</th><th>Commune</th><th>Dispos</th><th>Sans groupe</th><th>Groupes</th><th>Créables</th><th>Sans groupe ÷ groupes</th></tr></thead><tbody>' +
      rows.map(function(r){ return "<tr><td>" + esc(afDay(r.jour)) + "</td><td>" + esc(sl[r.slot] || r.slot) + "</td><td>" + (SPORT_EMBLEM[r.sport] ? '<i class="af-sp" aria-hidden="true">' + SPORT_EMBLEM[r.sport] + "</i>" : "") + esc(SPORTS[r.sport] ? SPORTS[r.sport].name.fr : r.sport) +
        "</td><td>" + esc(LIEUX[r.lieu] ? LIEUX[r.lieu].nom.fr : r.lieu) + '</td><td class="num">' + r.dispos + '</td><td class="num">' + r.libres + '</td><td class="num">' + r.groupes + '</td><td class="num"><b>' + r.creables + '</b></td><td class="num">' + (r.groupes ? fmtN(Math.round(r.libres / r.groupes * 10) / 10) : r.libres ? "∞" : "—") + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return '<section class="card stack adm-dispos"><h2>📊 Disponibilités des 7 prochains jours</h2><p class="hint">Nombres seulement, jamais de noms. « Créables » = personnes sans groupe ÷ taille minimale d\'un groupe (réglage « participants minimum » du bonus chef de file). Total : ' +
      tot("dispos") + " dispos, " + tot("libres") + " sans groupe, " + tot("groupes") + " groupe(s) ouvert(s), " + tot("creables") + " groupe(s) créable(s). Rapport global sans groupe ÷ groupes : " + (tot("groupes") ? fmtN(Math.round(tot("libres") / tot("groupes") * 10) / 10) : "—") + " (au-dessus du seuil ci-dessus, il manque des groupes : allumer un levier peut aider).</p>" + body + "</section>";
  }
  var _vAdmin4 = vAdmin;
  vAdmin = function(){ var h = _vAdmin4.apply(this, arguments); if (role !== "admin" || !S.admin) return h; setTimeout(loadAdmDispos, 0);
    var at = h.indexOf('<section class="card stack lb-adm">'); return at >= 0 ? h.slice(0, at) + admDisposHtml() + h.slice(at) : h + admDisposHtml(); };

  /* ---------- Test entre amis : indicateurs par cercle (docs/strategie-test.md) ----------
     Sorties voulues (accueil à une question) et présences au départ (écran d'avis) : l'équipe seule les lit, en nombres. */
  SG_HQ_ONASK = function(q){
    if (!S.uid || !/^\d{4}-\d\d-\d\d$/.test(q.jour)) return;
    sb.from("ride_wishes").insert({sport:SPORT_KEY, jour:q.jour, heure:q.heure || "09:00", lieu:String(q.lieu || "").slice(0, 40), allure:+q.allure || null}).then(function(){}, function(){});
  };
  var SG_PRES = {};
  var _renderPres = render;
  render = function(){
    _renderPres.apply(this, arguments);
    if (location.hash !== "#avis" || !PAST.id) return;
    document.querySelectorAll("#main .rate-row").forEach(function(row){
      var top = row.querySelector(".rate-top"), b = row.querySelector(".who b"); if (!top || !b || row.querySelector("[data-pres]")) return;
      var k = b.textContent.trim(); if (SG_PRES[k] === undefined) SG_PRES[k] = true;
      var lab = document.createElement("label"); lab.className = "sg-pres";
      lab.innerHTML = '<input type="checkbox" data-pres' + (SG_PRES[k] ? " checked" : "") + "> " + LV("presHere");
      lab.querySelector("input").addEventListener("change", function(e){ SG_PRES[k] = e.target.checked; });
      top.after(lab);
    });
    var hint = document.querySelector("#main .sg-pres-hint"), card = document.querySelector("#main .rate-row");
    if (!hint && card) { hint = document.createElement("p"); hint.className = "hint sg-pres-hint"; hint.textContent = LV("presHint"); card.parentNode.before(hint); }
  };
  function presRows(){
    return PAST.membres.filter(function(m){ return m[4] && m[4] !== S.uid; }).map(function(m){ var k = m[0] + " " + m[1]; return {ride_id:PAST.id, target:m[4], present:SG_PRES[k] !== false}; });
  }
  S.kpi = {}; S.kpiAt = {}; S.kpiSport = "velo";
  function loadKpis(sp){
    if (Date.now() - (S.kpiAt[sp] || 0) < 5000) return; S.kpiAt[sp] = Date.now();
    sb.rpc("sg_admin_kpis", {p_sport:sp, p_weeks:4}).then(function(res){ var v = chk(res); var ch = JSON.stringify(v) !== JSON.stringify(S.kpi[sp]); S.kpi[sp] = v; if (ch && location.hash === "#admin") soft(); })
      .catch(function(e){ console.warn(e); });
  }
  var KPI_TARGETS = {match:50, dep:3, pres:80, back:60};
  function pct(a, b){ return b ? Math.round(100 * a / b) : null; }
  function kpiHtml(){
    var sp = S.kpiSport, v = S.kpi[sp], cells = function(x, ok){ return x == null ? '<td class="num muted">—</td>' : '<td class="num' + (ok ? " kpi-ok" : " kpi-ko") + '">' + x + "</td>"; };
    var tabs = '<div class="seg kpi-tabs" role="tablist">' + ["velo", "padel"].map(function(k){ return '<button type="button" role="tab" data-kpi="' + k + '" aria-selected="' + (k === sp) + '">' + SPORT_EMBLEM[k] + " " + esc(SPORTS[k].name.fr) + "</button>"; }).join("") + "</div>";
    var body = !v ? '<p class="muted">…</p>' : '<div class="adm-dispo-wrap"><table class="adm-dispo kpi"><thead><tr><th>Semaine du</th><th>Groupe trouvé en 48 h<br><small>cible &gt; 50 %</small></th><th>Groupes partis<br><small>cible ≥ 3</small></th><th>Présence au départ<br><small>cible &gt; 80 %</small></th><th>Reviennent la semaine suivante<br><small>cible &gt; 60 %</small></th></tr></thead><tbody>' +
      v.weeks.map(function(w){
        var m = pct(w.matched48, w.wishes), p = pct(w.present, w.members), b = w.back == null ? null : pct(w.back, w.active);
        return "<tr><td>" + esc(afDay(w.week)) + "</td>" +
          (m == null ? '<td class="num muted">—</td>' : '<td class="num ' + (m > KPI_TARGETS.match ? "kpi-ok" : "kpi-ko") + '">' + m + " % <small>(" + w.matched48 + "/" + w.wishes + ")</small></td>") +
          cells(w.departed, w.departed >= KPI_TARGETS.dep) +
          (p == null ? '<td class="num muted">—</td>' : '<td class="num ' + (p > KPI_TARGETS.pres ? "kpi-ok" : "kpi-ko") + '">' + p + " % <small>(" + w.present + "/" + w.members + ")</small></td>") +
          (b == null ? '<td class="num muted">—</td>' : '<td class="num ' + (b > KPI_TARGETS.back ? "kpi-ok" : "kpi-ko") + '">' + b + " % <small>(" + w.back + "/" + w.active + ")</small></td>") + "</tr>";
      }).join("") + "</tbody></table></div>";
    return '<section class="card stack adm-kpi"><h2>🎯 Le test : part-on plus souvent en groupe ?</h2>' + tabs +
      '<p class="hint">Nombres seulement, jamais de noms (fictifs exclus). « Groupe trouvé » : la personne a rejoint un groupe du cercle dans les 48 h après sa demande sur l\'accueil. « Partis » : au moins 2 présents confirmés sur l\'écran d\'avis. « Reviennent » : actifs une semaine (demande ou groupe rejoint) et encore la suivante. Le temps pour publier (cible &lt; 60 s) se chronomètre avec 5 testeurs.</p>' + body + "</section>";
  }
  var _vAdmin5 = vAdmin;
  vAdmin = function(){ var h = _vAdmin5.apply(this, arguments); if (role !== "admin" || !S.admin) return h; var sp = S.kpiSport; setTimeout(function(){ loadKpis(sp); }, 0);
    var at = h.indexOf('<section class="card stack adm-dispos">'); return at >= 0 ? h.slice(0, at) + kpiHtml() + h.slice(at) : h + kpiHtml(); };
  document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#main [data-kpi]"); if (!b) return; S.kpiSport = b.dataset.kpi; loadKpis(S.kpiSport); soft(); });

  /* ---------- Avis des testeurs (docs/feature-flags.md) : à la découverte, puis 7 jours après ----------
     Une carte discrète, jamais bloquante, une seule par visite. « Plus tard » : on redemandera à la prochaine visite ;
     « Non merci » : plus jamais pour cette fonction et cette étape. */
  var FR_T = {
    fr:{first:function(n){ return "Première fois sur « " + n + " » : qu'en penses-tu ?"; }, after:function(n){ return "« " + n + " » est là depuis une semaine : qu'en penses-tu après utilisation ?"; },
        lo:"pas utile", hi:"très utile", ph:"Un mot ? (facultatif)", send:"Envoyer", later:"Plus tard", no:"Non merci", thanks:"Merci, ça nous aide pour la suite du test.", pick:"Choisis une note de 1 à 5.",
        priv:"Seule l'équipe lit ta réponse, sans ton nom."},
    nl:{first:function(n){ return "Eerste keer op « " + n + " »: wat vind je ervan?"; }, after:function(n){ return "« " + n + " » is er al een week: wat vind je ervan na gebruik?"; },
        lo:"niet nuttig", hi:"heel nuttig", ph:"Een woordje? (optioneel)", send:"Versturen", later:"Later", no:"Nee, bedankt", thanks:"Bedankt, dit helpt ons voor de rest van de test.", pick:"Kies een score van 1 tot 5.",
        priv:"Enkel het team leest je antwoord, zonder je naam."},
    en:{first:function(n){ return "First time on \"" + n + "\": what do you think?"; }, after:function(n){ return "\"" + n + "\" has been here a week: what do you think now you've used it?"; },
        lo:"not useful", hi:"very useful", ph:"A word? (optional)", send:"Send", later:"Later", no:"No thanks", thanks:"Thanks, this helps us with the rest of the test.", pick:"Pick a score from 1 to 5.",
        priv:"Only the team reads your answer, without your name."},
    de:{first:function(n){ return "Zum ersten Mal bei „" + n + "“: Was hältst du davon?"; }, after:function(n){ return "„" + n + "“ gibt es seit einer Woche: Was hältst du nach der Nutzung davon?"; },
        lo:"nicht nützlich", hi:"sehr nützlich", ph:"Ein Wort? (freiwillig)", send:"Senden", later:"Später", no:"Nein danke", thanks:"Danke, das hilft uns für den Rest des Tests.", pick:"Wähle eine Note von 1 bis 5.",
        priv:"Nur das Team liest deine Antwort, ohne deinen Namen."}};
  function FRT(k){ var t = FR_T[LANG] || FR_T.fr; return t[k]; }
  /* Concepts du cœur (toujours là pendant le test) : quand les rencontre-t-on ? */
  var FR_CORE = [
    {k:"accueil", on:function(){ return SG_HQ.asked && !!document.querySelector("#sg-hq-res"); },
     name:{fr:"Quand veux-tu rouler ?", nl:"Wanneer wil je fietsen?", en:"When do you want to ride?", de:"Wann willst du fahren?"},
     nameP:{fr:"Quand veux-tu jouer ?", nl:"Wanneer wil je spelen?", en:"When do you want to play?", de:"Wann willst du spielen?"}},
    {k:"semaine", on:function(){ return location.hash === "#semaine"; }, name:{fr:"Ma semaine", nl:"Mijn week", en:"My week", de:"Meine Woche"}},
    {k:"rdv", on:function(){ return location.hash === "#rdv"; }, name:{fr:"RDV habituels", nl:"Vaste afspraken", en:"Regular meet-ups", de:"Feste Treffs"}},
    {k:"groupe", on:function(){ return /^#groupe-/.test(location.hash) && joined.has(location.hash.slice(8)); }, name:{fr:"Mon groupe", nl:"Mijn groep", en:"My group", de:"Meine Gruppe"}}
  ];
  S.fr = null; S.frUid = null; S.frShown = false; S.frTimer = 0; S.frLater = {};
  function frLoad(){
    if (S.frUid === S.uid) return; S.frUid = S.uid; S.fr = null;
    sb.from("feature_ratings").select("feature,stage,created_at").eq("user_id", S.uid).eq("cercle", SPORT_KEY).then(function(r){ S.fr = r.error ? null : r.data || []; });
  }
  function frHas(k, st){ return (S.fr || []).some(function(x){ return x.feature === k && x.stage === st; }); }
  function frDate(k, st){ var x = (S.fr || []).find(function(x){ return x.feature === k && x.stage === st; }); return x ? String(x.created_at).slice(0, 10) : ""; }
  function frSeen(d){
    if (d.routes && d.routes.some(function(r){ return location.hash === "#" + r; })) return true;
    if (!d.sel) return false;
    try { return [].some.call(document.querySelectorAll("#main " + d.sel.split(",").join(", #main ")), function(e){ return e.checkVisibility(); }); } catch(e) { return false; }
  }
  /* La prochaine question due sur cette page, ou rien */
  function frNext(){
    var today = TODAY, plus7 = function(d){ return d && addIso(d, 7) <= today; };
    for (var i = 0; i < FR_CORE.length; i++) { var c = FR_CORE[i];
      if (!frHas(c.k, "decouverte") && c.on()) return {k:c.k, st:"decouverte", name:(SPORT_KEY === "padel" && c.nameP ? c.nameP : c.name)};
      if (frHas(c.k, "decouverte") && !frHas(c.k, "j7") && plus7(frDate(c.k, "decouverte")) && c.on()) return {k:c.k, st:"j7", name:(SPORT_KEY === "padel" && c.nameP ? c.nameP : c.name)}; }
    for (var j = 0; j < SG_FLAG_DEFS.length; j++) { var d = SG_FLAG_DEFS[j], since = SG_FLAG_SINCE(d.k);
      if (d.test !== false || d.k === "accueil" || d.k === "avis" || !SG_ON(d.k) || !since) continue;   /* seulement les fonctions rallumées pendant le test */
      if (!frHas(d.k, "decouverte") && frSeen(d)) return {k:d.k, st:"decouverte", name:d.name};
      if (!frHas(d.k, "j7") && plus7(since)) return {k:d.k, st:"j7", name:d.name}; }
    return null;
  }
  function frSend(q, score, comment, card){
    var row = {cercle:SPORT_KEY, feature:q.k, stage:q.st, score:score, comment:score ? String(comment || "").slice(0, 300) : ""};
    (S.fr = S.fr || []).push({feature:q.k, stage:q.st, created_at:new Date().toISOString()});
    card.remove();
    sb.from("feature_ratings").insert(row).then(function(r){ if (r.error) console.warn(r.error); else if (score) toast(FRT("thanks")); });
  }
  function frShow(q){
    if (document.getElementById("sg-fr")) return;
    var n = q.name[LANG] || q.name.fr, c = document.createElement("aside"), score = 0;
    c.id = "sg-fr"; c.className = "sg-fr card"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", q.st === "j7" ? FRT("after")(n) : FRT("first")(n));
    c.innerHTML = "<p><b>" + esc(q.st === "j7" ? FRT("after")(n) : FRT("first")(n)) + '</b></p><div class="sg-fr-sc" role="radiogroup">' +
      [1, 2, 3, 4, 5].map(function(i){ return '<button type="button" role="radio" aria-checked="false" data-fr-s="' + i + '">' + i + "</button>"; }).join("") +
      '</div><div class="sg-fr-ends"><small>1 = ' + esc(FRT("lo")) + "</small><small>5 = " + esc(FRT("hi")) + '</small></div><div class="sg-fr-more" hidden><textarea maxlength="300" rows="2" placeholder="' + esc(FRT("ph")) + '" aria-label="' + esc(FRT("ph")) + '"></textarea>' +
      '<small class="muted">' + esc(FRT("priv")) + '</small></div><div class="sg-fr-act"><button type="button" class="sg-fr-link" data-fr-no>' + esc(FRT("no")) + '</button><button type="button" class="sg-fr-link" data-fr-later>' + esc(FRT("later")) +
      '</button><button type="button" class="btn btn-main sg-fr-send" data-fr-send hidden>' + esc(FRT("send")) + "</button></div>";
    document.body.appendChild(c);
    c.querySelectorAll("[data-fr-s]").forEach(function(b){ b.addEventListener("click", function(){ score = +b.dataset.frS;
      c.querySelectorAll("[data-fr-s]").forEach(function(x){ x.setAttribute("aria-checked", String(+x.dataset.frS === score)); });
      c.querySelector(".sg-fr-more").hidden = false; c.querySelector("[data-fr-send]").hidden = false; }); });
    c.querySelector("[data-fr-send]").addEventListener("click", function(){ if (!score) { toast(FRT("pick")); return; } frSend(q, score, c.querySelector("textarea").value.trim(), c); });
    c.querySelector("[data-fr-no]").addEventListener("click", function(){ frSend(q, null, "", c); });
    c.querySelector("[data-fr-later]").addEventListener("click", function(){ S.frLater[q.k + q.st] = 1; c.remove(); });
  }
  var SG_FR_DELAY = 8000;   /* on laisse le temps de voir la fonction avant de demander */
  var _renderFr = render;
  render = function(){
    _renderFr.apply(this, arguments);
    if (SG_MODE !== "test" || !SG_ON("avis") || !S.uid || S.frShown || location.hash === "#admin") return;   /* drapeau « avis » : en pause depuis le 20/12/2026 */
    frLoad(); if (S.frTimer) return;
    S.frTimer = setTimeout(function(){ S.frTimer = 0;
      if (!S.fr || !SG_ON("avis") || S.frShown || location.hash === "#admin" || document.getElementById("sg-fr")) return;
      var pn = document.getElementById("sglegal"); if (pn && !pn.hidden && pn.checkVisibility && pn.checkVisibility()) { S.frShown = false; return; }
      var q = frNext(); if (!q || S.frLater[q.k + q.st]) return;
      S.frShown = true; frShow(q);
    }, SG_FR_DELAY);
  };
  /* Équipe : les avis par cercle (moyennes et mots, sans nom) */
  S.frAdm = {}; S.frAdmAt = {};
  function loadFrAdm(sp){
    if (Date.now() - (S.frAdmAt[sp] || 0) < 5000) return; S.frAdmAt[sp] = Date.now();
    sb.rpc("sg_admin_ratings", {p_sport:sp}).then(function(res){ var v = chk(res) || []; var ch = JSON.stringify(v) !== JSON.stringify(S.frAdm[sp]); S.frAdm[sp] = v; if (ch && location.hash === "#admin") soft(); })
      .catch(function(e){ console.warn(e); });
  }
  function frName(k){ var c = FR_CORE.find(function(x){ return x.k === k; }), d = SG_FLAG_DEFS.find(function(x){ return x.k === k; }); return c ? c.name.fr : d ? d.name.fr : k; }
  function frAdmHtml(){
    var sp = S.kpiSport, v = S.frAdm[sp], by = {};
    (v || []).forEach(function(r){ (by[r.feature] = by[r.feature] || {})[r.stage] = r; });
    var cell = function(r){ return !r ? '<td class="num muted">—</td>' : '<td class="num">' + (r.average == null ? "—" : String(r.average).replace(".", ",") + " / 5") + " <small>(" + r.answers + (r.declined ? ", " + r.declined + " non merci" : "") + ")</small></td>"; };
    var body = !v ? '<p class="muted">…</p>' : !v.length ? '<p class="muted">Pas encore d\'avis dans ce cercle.</p>' :
      '<div class="adm-dispo-wrap"><table class="adm-dispo kpi"><thead><tr><th>Fonction</th><th>À la découverte</th><th>Après 7 jours</th></tr></thead><tbody>' +
      Object.keys(by).map(function(k){ var x = by[k], cm = [].concat((x.decouverte || {}).comments || [], (x.j7 || {}).comments || []);
        return "<tr><td>" + esc(frName(k)) + (cm.length ? '<details><summary>' + cm.length + " mot(s)</summary><ul>" + cm.map(function(t){ return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>" : "") + "</td>" + cell(x.decouverte) + cell(x.j7) + "</tr>"; }).join("") +
      "</tbody></table></div>";
    return '<section class="card stack adm-fr"><h2>💬 Avis des testeurs (' + esc(SPORTS[sp] ? SPORTS[sp].name.fr : sp) + ')</h2><p class="hint">Note de 1 à 5 à la première rencontre d\'une fonction, puis 7 jours après qu\'elle a été rallumée. Sans nom ; les mots sont écrits par les testeurs (contenu à lire comme du texte).</p>' + body + "</section>";
  }
  var _vAdmin6 = vAdmin;
  vAdmin = function(){ var h = _vAdmin6.apply(this, arguments); if (role !== "admin" || !S.admin) return h; var sp = S.kpiSport; setTimeout(function(){ loadFrAdm(sp); }, 0);
    var at = h.indexOf('<section class="card stack adm-dispos">'); return at >= 0 ? h.slice(0, at) + frAdmHtml() + h.slice(at) : h + frAdmHtml(); };
  document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#main [data-kpi]"); if (b) loadFrAdm(b.dataset.kpi); });

  /* Padel : « Ma semaine » explique comment la partie se forme */
  var _renderPd = render;
  render = function(){ _renderPd.apply(this, arguments);
    if (SPORT_KEY !== "padel" || location.hash !== "#semaine" || document.querySelector("#main .sg-pd-how")) return;
    var h1 = document.querySelector("#main h1"); if (!h1) return;
    var p0 = document.createElement("p"); p0.className = "hint sg-pd-how"; p0.textContent = LV("pdHow"); (h1.parentNode.classList.contains("stack") ? h1.parentNode : h1).after(p0); };
  /* Profil : le lien « Gérer mes amis » ferme le panneau */
  document.addEventListener("click", function(e){ var a = e.target.closest && e.target.closest("#sglegal [data-close-panel]"); if (a) document.getElementById("sglegal").hidden = true; });

  /* ---------- Équipe : membres inscrits (nom complet, e-mail, historique) ----------
     Pour vérifier que les inscrits font partie du test, répondre au support et attribuer les avantages.
     Chargé seulement quand l'admin ouvre le volet (minimisation), jamais gardé dans le navigateur, tout est échappé. */
  S.admMem = null; S.admMemOpen = false; S.admMemAt = 0; S.admMemQ = "";
  function loadAdmMembers(force){
    if (!force && Date.now() - S.admMemAt < 30000) return; S.admMemAt = Date.now();
    sb.rpc("sg_admin_members").then(function(res){ var v = chk(res) || []; var ch = JSON.stringify(v) !== JSON.stringify(S.admMem); S.admMem = v; if (ch && location.hash === "#admin") soft(); })
      .catch(function(e){ console.warn(e); });
  }
  var ADM_MOTIF = {leader:"chef de file", referral:"parrainage", admin:"équipe", contest:"défi photo"};
  function admD(t){ return t ? fmtDate(String(t).slice(0, 10), {day:"numeric", month:"short", year:"numeric"}) : "—"; }
  function admSp(s){ return SPORTS[s] ? SPORTS[s].name.fr : s; }
  function admLieu(l){ return LIEUX[l] ? LIEUX[l].nom.fr : l; }
  function admMembersHtml(){
    var rows = S.admMem, body;
    if (!S.admMemOpen) body = "";
    else if (rows === null) body = '<p class="muted">…</p>';
    else if (!rows.length) body = '<p class="muted">Aucun membre.</p>';
    else body = '<label class="adm-mem-q">Chercher <input type="search" data-adm-mem-q value="' + esc(S.admMemQ) + '" placeholder="prénom, nom ou e-mail" autocomplete="off"></label>' +
      '<div class="adm-dispo-wrap"><table class="adm-dispo adm-mem"><thead><tr><th>Membre</th><th>E-mail</th><th>Inscrit le</th><th>Dernière connexion</th><th>Sports</th><th>Parrain</th><th>Sorties<br><small>dont menées</small></th><th>Dernière sortie</th><th>Semaines Plus</th><th>Compte</th></tr></thead><tbody>' +
      rows.map(function(r){
        var hi = r.historique || {}, so = hi.sorties || [], pl = hi.plus || [];
        var hist = (so.length ? "<b>10 dernières sorties</b><ul>" + so.map(function(x){ return "<li>" + esc(admD(x.jour)) + " · " + esc(admSp(x.sport)) + " · " + esc(admLieu(x.lieu)) + (x.chef ? " · chef de file" : "") + "</li>"; }).join("") + "</ul>" : "<p>Pas encore de sortie terminée.</p>") +
          (pl.length ? "<b>Semaines de Plus gagnées</b><ul>" + pl.map(function(x){ return "<li>" + esc(admD(x.le)) + " · " + (+x.semaines || 0) + " sem. · " + esc(ADM_MOTIF[x.motif] || x.motif) + "</li>"; }).join("") + "</ul>" : "");
        var key = (r.prenom + " " + r.nom + " " + (r.email || "")).toLowerCase();
        return '<tr data-adm-mem="' + esc(key) + '"><td><details><summary><b>' + esc(r.prenom) + " " + esc(r.nom) + "</b>" + (r.fictif ? ' <small class="muted">(fictif)</small>' : "") + "</summary>" + hist + "</details></td>" +
          "<td>" + esc(r.email || "—") + (r.via === "google" ? ' <small class="muted">(Google)</small>' : "") + "</td><td>" + esc(admD(r.inscrit)) + "</td><td>" + esc(admD(r.derniere_connexion)) + "</td>" +
          "<td>" + esc((r.sports || []).map(admSp).join(", ")) + "</td><td>" + esc(r.parrain || "—") + (r.filleuls ? " <small>(" + r.filleuls + " filleul" + (r.filleuls > 1 ? "s" : "") + ")</small>" : "") + "</td>" +
          '<td class="num">' + (+r.sorties || 0) + " <small>(" + (+r.menees || 0) + ")</small></td><td>" + esc(admD(r.derniere_sortie)) + '</td><td class="num">' + (+r.semaines_plus || 0) + "</td><td>" + abAccountCell(r) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    return '<section class="card stack adm-mem-card"><details data-adm-mem-open' + (S.admMemOpen ? " open" : "") + '><summary><h2>👥 Membres inscrits' + (rows ? " (" + rows.length + ")" : "") + "</h2></summary>" +
      '<p class="hint">Réservé à l\'équipe : nom complet et e-mail pour vérifier que les inscrits font partie du test, répondre au support et attribuer les avantages (parrainage, semaines de Plus, fidélité). Ne jamais copier ces données ailleurs ni les montrer à un membre. Cliquer sur un nom pour son historique.</p>' + (S.admMemOpen ? abSettingsHtml() : "") + body + "</details></section>";
  }
  function admMemFilter(){
    var v = S.admMemQ.trim().toLowerCase();
    document.querySelectorAll("#main [data-adm-mem]").forEach(function(tr){ tr.hidden = !!v && tr.dataset.admMem.indexOf(v) < 0; });
  }
  var _vAdmin7 = vAdmin;
  vAdmin = function(){ var h = _vAdmin7.apply(this, arguments); if (role !== "admin" || !S.admin) return h; if (S.admMemOpen) setTimeout(function(){ loadAdmMembers(); admMemFilter(); }, 0);
    var at = h.indexOf('<section class="card stack adm-kpi">'); return at >= 0 ? h.slice(0, at) + admMembersHtml() + h.slice(at) : h + admMembersHtml(); };
  document.addEventListener("toggle", function(e){ var d = e.target; if (!d.matches || !d.matches("#main [data-adm-mem-open]")) return;
    if (d.open === S.admMemOpen) return;  /* un nouveau rendu d'un volet déjà ouvert déclenche aussi « toggle » */
    S.admMemOpen = d.open; if (d.open) { S.admMemAt = 0; loadAdmMembers(true); abLoadSettings(); } else S.admMem = null; soft(); }, true);
  document.addEventListener("input", function(e){ if (!e.target.matches || !e.target.matches("#main [data-adm-mem-q]")) return; S.admMemQ = e.target.value; admMemFilter(); });


  /* ---------- Anti-robots et faux profils (02/12/2026) ----------
     La base refuse (sg_guard dans supabase/schema.sql) : e-mail non confirmé, compte en pause, plafonds d'un compte neuf.
     Ici : les messages clairs pour ces refus, l'encart « compte en pause » (avec la raison, DSA art. 17),
     un champ piège à l'inscription (rien n'est gardé), et les outils de l'équipe. */
  var ABT = {
    fr:{mail:"Confirme d'abord ton adresse e-mail : clique sur le lien reçu à l'inscription.", hold:"Ton compte est en pause : tu ne peux ni publier ni rejoindre de groupe pour le moment.",
      newL:"Nouveau compte : le nombre de groupes que tu publies est limité jusqu'à ta première sortie avec d'autres. Ça protège le site contre les faux profils.",
      lead:"Tu as déjà beaucoup de groupes à venir. Attends qu'une de tes sorties soit passée pour en publier un autre.", day:"Tu as publié beaucoup de groupes en 24 h. Réessaie demain.",
      newJ:"Nouveau compte : le nombre de groupes que tu rejoins est limité jusqu'à ta première sortie avec d'autres. Ça protège le site contre les faux profils.",
      join:"Tu as déjà rejoint beaucoup de groupes à venir. Quitte-en un pour en rejoindre un autre.", holdT:"Ton compte est en pause",
      why:{wave:"Beaucoup de comptes ont été créés en peu de temps : l'équipe vérifie chaque nouveau compte avant de l'ouvrir.", review:"Pendant le test, l'équipe vérifie chaque nouveau compte avant de l'ouvrir.",
        ghost:"Des membres t'ont noté absent au départ de deux sorties, sans prévenir. Une personne de l'équipe va regarder ce qui s'est passé.", admin:"L'équipe a mis ton compte en pause."},
      note:"Message de l'équipe : ", how:function(m){ return "Tu peux toujours consulter le site. Pendant la pause, tu ne peux ni publier ni rejoindre de groupe. Une erreur ? Écris à " + m + " : une personne de l'équipe te répond."; }},
    nl:{mail:"Bevestig eerst je e-mailadres: klik op de link die je bij de inschrijving kreeg.", hold:"Je account is gepauzeerd: je kunt voorlopig geen groep publiceren of er een vervoegen.",
      newL:"Nieuw account: het aantal groepen dat je publiceert is beperkt tot je eerste rit met anderen. Zo beschermen we de site tegen nepprofielen.",
      lead:"Je hebt al veel komende groepen. Wacht tot een van je ritten voorbij is om een nieuwe te publiceren.", day:"Je hebt in 24 uur veel groepen gepubliceerd. Probeer het morgen opnieuw.",
      newJ:"Nieuw account: het aantal groepen dat je vervoegt is beperkt tot je eerste rit met anderen. Zo beschermen we de site tegen nepprofielen.",
      join:"Je hebt al veel komende groepen vervoegd. Verlaat er een om een andere te vervoegen.", holdT:"Je account is gepauzeerd",
      why:{wave:"Er zijn in korte tijd veel accounts aangemaakt: het team controleert elk nieuw account voor het wordt geopend.", review:"Tijdens de test controleert het team elk nieuw account voor het wordt geopend.",
        ghost:"Leden hebben je bij twee ritten als afwezig aan de start gemeld, zonder verwittiging. Iemand van het team bekijkt wat er gebeurd is.", admin:"Het team heeft je account gepauzeerd."},
      note:"Bericht van het team: ", how:function(m){ return "Je kunt de site nog steeds bekijken. Tijdens de pauze kun je geen groep publiceren of vervoegen. Een vergissing? Schrijf naar " + m + ": iemand van het team antwoordt je."; }},
    en:{mail:"Please confirm your email address first: click the link you received when signing up.", hold:"Your account is paused: you can't publish or join a group for now.",
      newL:"New account: the number of groups you can publish is limited until your first ride with others. This protects the site against fake profiles.",
      lead:"You already have many upcoming groups. Wait until one of your rides is over to publish another.", day:"You've published many groups in 24 hours. Try again tomorrow.",
      newJ:"New account: the number of groups you can join is limited until your first ride with others. This protects the site against fake profiles.",
      join:"You've already joined many upcoming groups. Leave one to join another.", holdT:"Your account is paused",
      why:{wave:"Many accounts were created in a short time: the team checks each new account before opening it.", review:"During the test, the team checks each new account before opening it.",
        ghost:"Members marked you absent at the start of two rides, without notice. Someone from the team will look at what happened.", admin:"The team has paused your account."},
      note:"Message from the team: ", how:function(m){ return "You can still browse the site. While paused, you can't publish or join a group. A mistake? Write to " + m + ": a person from the team will reply."; }},
    de:{mail:"Bestätige zuerst deine E-Mail-Adresse: Klicke auf den Link, den du bei der Anmeldung erhalten hast.", hold:"Dein Konto ist pausiert: Du kannst vorerst keine Gruppe veröffentlichen oder ihr beitreten.",
      newL:"Neues Konto: Die Zahl der Gruppen, die du veröffentlichst, ist bis zu deiner ersten Ausfahrt mit anderen begrenzt. Das schützt die Seite vor Fake-Profilen.",
      lead:"Du hast schon viele kommende Gruppen. Warte, bis eine deiner Ausfahrten vorbei ist, bevor du eine neue veröffentlichst.", day:"Du hast in 24 Stunden viele Gruppen veröffentlicht. Versuche es morgen wieder.",
      newJ:"Neues Konto: Die Zahl der Gruppen, denen du beitrittst, ist bis zu deiner ersten Ausfahrt mit anderen begrenzt. Das schützt die Seite vor Fake-Profilen.",
      join:"Du bist schon vielen kommenden Gruppen beigetreten. Verlasse eine, um einer anderen beizutreten.", holdT:"Dein Konto ist pausiert",
      why:{wave:"In kurzer Zeit wurden viele Konten erstellt: Das Team prüft jedes neue Konto, bevor es freigeschaltet wird.", review:"Während des Tests prüft das Team jedes neue Konto, bevor es freigeschaltet wird.",
        ghost:"Mitglieder haben dich bei zwei Ausfahrten am Start als abwesend gemeldet, ohne Absage. Jemand aus dem Team schaut sich an, was passiert ist.", admin:"Das Team hat dein Konto pausiert."},
      note:"Nachricht des Teams: ", how:function(m){ return "Du kannst die Seite weiterhin ansehen. Während der Pause kannst du keine Gruppe veröffentlichen oder ihr beitreten. Ein Irrtum? Schreib an " + m + ": Eine Person aus dem Team antwortet dir."; }}
  };
  function ABX(k){ var t = ABT[LANG] || ABT.fr; return t[k] != null ? t[k] : ABT.fr[k]; }
  var AB_CODES = {SG_MAIL:"mail", SG_HOLD:"hold", SG_LIMIT_NEW:"newL", SG_LIMIT_LEAD:"lead", SG_LIMIT_DAY:"day", SG_LIMIT_NEWJ:"newJ", SG_LIMIT_JOIN:"join"};
  function abErr(e){ var m = String((e && (e.message || e.error_description)) || ""), c = m.match(/SG_(MAIL|HOLD|LIMIT_[A-Z]+)/); return c && AB_CODES[c[0]] ? ABX(AB_CODES[c[0]]) : ""; }
  var _errTextAb = errText;
  SG_LV.errText = function(e){ return errText(e); };   /* pour les scénarios de test (e2e-anti-robots.js) */
  errText = function(e){ var t = abErr(e); if (t) { if (/SG_HOLD/.test(String(e && e.message))) { S.abAt = 0; abLoad(); } return t; } return _errTextAb(e); };

  /* Mon compte en pause ? (ligne lisible par moi seul, rechargée au plus toutes les 60 s) */
  S.abHold = null; S.abAt = 0; S.abUid = null;
  function abLoad(){
    if (!S.uid) { S.abHold = null; return; }
    if (S.abUid === S.uid && Date.now() - S.abAt < 60000) return; S.abAt = Date.now(); S.abUid = S.uid;
    sb.from("account_holds").select("reason,note,created_at").eq("user_id", S.uid).maybeSingle().then(function(res){
      var v = res && !res.error ? res.data : null, ch = JSON.stringify(v) !== JSON.stringify(S.abHold); S.abHold = v; if (ch) soft(); }, function(){});
  }
  function abHoldCard(){
    if (!S.uid) return ""; setTimeout(abLoad, 0); var h = S.abHold; if (!h || S.abUid !== S.uid) return "";
    var why = ABX("why")[h.reason] || ABX("why").admin, mail = (typeof SG_ORG !== "undefined" && SG_ORG.EMAIL) || "contact@sportsgroup.be";
    return '<section class="card stack sg-hold" role="status"><h2>⏸ ' + esc(ABX("holdT")) + "</h2><p>" + esc(why) + "</p>" + (h.note ? "<p><b>" + esc(ABX("note")) + "</b>" + esc(h.note) + "</p>" : "") +
      '<p class="hint">' + esc(ABX("how")(mail)) + "</p></section>";
  }
  window.SG_HQ_TOP = abHoldCard;   /* accueil « Quand veux-tu rouler ? » (sports/accueil.js) */
  var _vAccueilAb = vAccueil;
  vAccueil = function(){ var h = _vAccueilAb.apply(this, arguments), c = abHoldCard(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };

  /* Inscription : champ piège (invisible, jamais rempli par une personne). Un robot qui remplit le piège reçoit le même écran « vérifie ta boîte » sans qu'aucun compte soit créé. Rien n'est enregistré. */
  var AB_TRAP = false, _signupAb = SG_SIGNUP;
  SG_SIGNUP = function(step){
    _signupAb.apply(this, arguments);
    var el = document.getElementById("sglegal"); if (!el) return;
    if ((step || 1) === 1) {
      var em = el.querySelector("#a-email");
      if (em && !el.querySelector("#a-site")) {
        var w = document.createElement("div"); w.className = "sg-trap"; w.setAttribute("aria-hidden", "true");
        w.innerHTML = '<label for="a-site">Ne pas remplir</label><input id="a-site" name="a-site" type="text" tabindex="-1" autocomplete="off">';
        (em.closest(".sga-f") || em).after(w);
      }
    }
  };
  /* sur window (phase de capture) : passe avant l'envoi de l'inscription, branché plus haut sur document */
  window.addEventListener("click", function(ev){
    var nx = ev.target && ev.target.closest && ev.target.closest("#sglegal [data-next]"); if (!nx) return;
    var el = document.getElementById("sglegal"), trap = el && el.querySelector("#a-site");
    if (SG_STEP === 1 && trap && trap.value) AB_TRAP = true;
    if (SG_STEP !== 3) return;
    if (AB_TRAP) { ev.stopImmediatePropagation(); ev.preventDefault(); var em0 = (SG_DRAFT && SG_DRAFT.email) || ""; SG_DRAFT = {}; SG_PANEL(SG_A().signup, '<p class="sga-ok">' + esc(LV("checkMail")(em0)) + "</p>"); return; }
  }, true);

  /* Équipe : état du compte dans la liste des membres, pause / levée, réglages anti-robots */
  var AB_WHY_ADM = {wave:"vague d'inscriptions", review:"à valider", ghost:"absences répétées", admin:"suspendu par l'équipe"};
  function abAccountCell(r){
    var mail = r.email_ok === false ? '<span class="ab-bad">✉ non confirmé</span>' : '<span class="muted">✉ confirmé</span>';
    if (r.pause) return mail + '<br><b class="ab-bad">⏸ ' + esc(AB_WHY_ADM[r.pause] || r.pause) + "</b>" + (r.pause_note ? "<br><small>" + esc(r.pause_note) + "</small>" : "") +
      '<br><button type="button" class="btn btn-ghost btn-sm" data-ab-free="' + esc(r.id) + '">' + (r.pause === "review" || r.pause === "wave" ? "Valider le compte" : "Lever la pause") + "</button>" + admDelBtn(r);
    if (r.id === S.uid) return mail;
    return mail + '<br><button type="button" class="btn btn-ghost btn-sm" data-ab-hold="' + esc(r.id) + '">Suspendre…</button>' + admDelBtn(r);
  }
  /* Équipe : supprimer totalement un compte (20/12/2026), par ex. une inscription dont l'e-mail de confirmation n'est
     jamais arrivé : la personne peut ensuite se réinscrire avec la même adresse. La base (sg_admin_delete) exige le
     code 2FA, refuse son propre compte et ceux de l'équipe, et veut l'e-mail retapé en entier. */
  function admDelBtn(r){
    if (r.id === S.uid || !r.email) return "";
    return '<br><button type="button" class="btn btn-ghost btn-sm adm-del" data-adm-del="' + esc(r.id) + '" data-adm-del-mail="' + esc(r.email) + '" data-adm-del-who="' + esc((r.prenom + " " + r.nom).trim()) + '">🗑 Supprimer…</button>';
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-adm-del]"); if (!b) return;
    var id = b.dataset.admDel, mail = b.dataset.admDelMail || "", who = b.dataset.admDelWho || mail;
    var typed = prompt("Supprimer définitivement le compte de " + who + " et toutes ses données (profil, sorties, messages, photo). Impossible à annuler.\n\n" +
      "À utiliser pour une inscription restée sans suite (e-mail de confirmation jamais reçu : la personne pourra se réinscrire avec la même adresse), un faux compte ou à la demande du membre. Pour sanctionner un comportement, utiliser plutôt « Suspendre… » (motif montré au membre).\n\n" +
      "Pour confirmer, retape son adresse e-mail :", "");
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== mail.toLowerCase()) { toast("L'adresse retapée ne correspond pas : rien n'a été supprimé."); return; }
    b.disabled = true;
    sb.rpc("sg_admin_delete", {p_user:id, p_email:typed.trim()}).then(chk).then(function(photo){
      return (photo ? sb.storage.from("avatars").remove([photo]).then(function(){}, function(){}) : Promise.resolve()).then(function(){
        toast("Compte de " + who + " supprimé."); S.admMemAt = 0; loadAdmMembers(true); });
    }, function(err){ b.disabled = false; fail(err); });
  });
  S.abSet = null;
  function abLoadSettings(){ sb.from("app_settings").select("value").eq("key", "anti_bot").maybeSingle().then(function(res){ var v = res && !res.error && res.data ? res.data.value : null; var ch = JSON.stringify(v) !== JSON.stringify(S.abSet); S.abSet = v; if (ch) soft(); }, function(){}); }
  function abSettingsHtml(){
    var v = S.abSet; if (!v) { setTimeout(abLoadSettings, 0); return ""; }
    return '<div class="ab-set"><label><input type="checkbox" data-ab-review' + (v.review_all ? " checked" : "") + "> Valider moi-même chaque nouveau compte (il ne publie et ne rejoint rien avant)</label>" +
      '<label>Au-delà de <input type="number" min="3" max="500" value="' + (+v.hour_max || 20) + '" data-ab-hour style="width:5em"> inscriptions en une heure, les suivantes attendent ma validation</label>' +
      '<p class="hint">Compte neuf (aucune sortie faite avec d\'autres) : ' + (+v.new_led || 2) + " groupes publiés à venir et " + (+v.new_joined || 4) + " rejoints au plus. Ensuite : " + (+v.open_led || 8) + " et " + (+v.open_joined || 12) + ", et " + (+v.day_led || 4) +
      " publications par 24 h. Pause automatique si un membre est noté absent par les autres sur " + (+v.ghost_rides || 2) + " sorties en 90 jours. Chaque pause est revue ici, par toi.</p></div>";
  }
  function abSaveSettings(patch){
    var v = Object.assign({}, S.abSet || {}, patch);
    sb.from("app_settings").update({value:v, updated_at:new Date().toISOString()}).eq("key", "anti_bot").then(chk).then(function(){ S.abSet = v; toast("Réglage enregistré."); soft(); }, fail);
  }
  document.addEventListener("change", function(e){
    var t = e.target; if (!t.matches) return;
    if (t.matches("#main [data-ab-review]")) abSaveSettings({review_all:t.checked});
    else if (t.matches("#main [data-ab-hour]")) { var n = Math.round(+t.value); if (n >= 3 && n <= 500) abSaveSettings({hour_max:n}); }
  });
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-ab-free], #main [data-ab-hold]"); if (!b) return;
    var id = b.dataset.abFree || b.dataset.abHold, hold = !!b.dataset.abHold, note = "", cancel = false;
    if (hold) {
      note = prompt("Suspendre ce compte. Message montré au membre (la raison, obligatoire) :", "Compte suspendu : faux profil ou sorties publiées sans venir."); if (note === null || !note.trim()) return;
      cancel = confirm("Annuler aussi ses groupes à venir et le retirer des groupes qu'il a rejoints ?");
    }
    b.disabled = true;
    sb.rpc("sg_admin_hold", {p_user:id, p_hold:hold, p_note:note.trim().slice(0, 300), p_cancel:cancel}).then(chk).then(function(n){
      toast(hold ? "Compte suspendu" + (cancel ? " · " + (+n || 0) + " groupe(s) annulé(s)" : "") + "." : "Compte ouvert."); S.admMemAt = 0; loadAdmMembers(true); }, function(err){ b.disabled = false; fail(err); });
  });

  /* ---------- Modération (08/12/2026) ----------
     Signalement précis (élément + motif), file « À modérer » et fiche de modération de l'équipe, décisions motivées
     montrées au membre avec « Contester » (DSA art. 16, 17, 20, 23 ; CGU art. 7 et 11). Tout passe par les fonctions
     sg_mod_* de la base (supabase/schema.sql) : le site ne lit ni n'écrit directement les tables de modération.
     Aucune donnée ni clé de stockage du navigateur en plus. L'écran de l'équipe est en français, comme le reste de l'Espace admin. */
  var MOD = {
    fr:{rT:"Signaler", rLead:"Qu'est-ce qui pose problème ? Seule l'équipe lit ton signalement ; la personne n'est pas prévenue de qui l'a fait.", rWhat:"Quel élément ?", rWhy:"Pourquoi ?",
      rTxt:"Précisions (facultatif)", rSend:"Envoyer le signalement", rCancel:"Annuler", rNeed:"Choisis l'élément et le motif.",
      rItems:{profil:"Le profil en général", photo:"La photo", prenom:"Le prénom ou le nom", look:"« Comment me reconnaître »", message:"Un message dans ce groupe", groupe:"Le titre ou le point de rendez-vous de ce groupe", autre:"Autre chose"},
      motifs:{obscene:"Propos ou contenu obscène", haine:"Insulte, haine ou discrimination", harcelement:"Harcèlement ou menace", image:"Photo inappropriée ou d'une autre personne", faux:"Faux profil ou usurpation", pub:"Publicité ou spam", danger:"Mise en danger ou contenu illégal", autre:"Autre"},
      dT:"Décision de l'équipe", dWhat:{erase:"L'équipe a retiré {x}.", lock:"Tu ne peux plus modifier {x} jusqu'au {d}.", warn:"L'équipe t'adresse un avertissement.", suspend:"Ton compte est suspendu jusqu'au {d}.", suspendNo:"Ton compte est suspendu, sans date de fin pour l'instant.", lift:"Ta suspension et tes restrictions sont levées."},
      dItems:{look:"ton texte « Comment me reconnaître »", prenom:"ton prénom (remplacé par « Membre » : tu peux en choisir un autre)", nom:"ton nom", photo:"ta photo de profil", message:"un de tes messages", groupe:"le titre et le point de rendez-vous d'un de tes groupes", etiquette:"la photo d'étiquette d'un de tes groupes", rdv:"un RDV habituel que tu avais proposé", legende:"la légende d'une de tes photos", messages:"écrire des messages", publier:"publier des groupes et des RDV", compte:"ton compte"},
      dLocks:{look:"ton texte « Comment me reconnaître »", prenom:"ton prénom et ton nom", photo:"ta photo", messages:"écrire des messages", publier:"publier des groupes et des RDV"},
      dMotif:"Motif : ", dNote:"Message de l'équipe : ", dRule:"Règle concernée : conditions d'utilisation, articles 7 (charte de la communauté) et 11 (modération).",
      dHuman:"Décision prise par une personne de l'équipe, pas par un automate.", dOk:"J'ai compris", dContest:"Contester",
      dPending:function(d){ return "Contestation envoyée le " + d + ". Une personne de l'équipe te répond."; }, dUpheld:"Ta contestation a été examinée : la décision est maintenue.", dReverted:"Ta contestation a été acceptée : la décision est annulée.", dReply:"Réponse de l'équipe : ",
      dCourt:"Tu peux aussi t'adresser à un organisme de règlement extrajudiciaire agréé ou à la justice.",
      cT:"Contester la décision", cLead:"Explique pourquoi la décision te semble injuste ou erronée. Une personne de l'équipe relit la décision et te répond ici.", cLab:"Ton explication (5 à 500 caractères)", cSend:"Envoyer", cSent:"Contestation envoyée. L'équipe te répond ici.",
      sT:"Ton signalement", sDone:function(d){ return "Ton signalement du " + d + " a été examiné : l'équipe a pris une mesure. Merci."; }, sDismiss:function(d){ return "Ton signalement du " + d + " a été examiné : l'équipe n'a pas trouvé de règle enfreinte et l'a classé."; }, sGone:function(d){ return "Ton signalement du " + d + " a été examiné : le contenu signalé n'est plus en ligne. Merci."; }, sSeen:function(d){ return "Ton signalement du " + d + " a été examiné. Merci."; },
      lock:function(d){ return "L'équipe a bloqué cette modification jusqu'au " + d + ". La raison est sur ton accueil, où tu peux la contester."; }, short:"Explique en quelques mots (5 caractères au moins).", done:"Cette décision ne peut plus être contestée.",
      word:function(m){ return "Ce texte contient un mot qui n'est pas accepté sur SportsGroup. Reformule-le. C'est une erreur ? Écris à " + m + "."; },
      a2fT:"Active la double authentification", a2f:"Les droits d'administration ne s'ouvrent que dans une session protégée par un code à 6 chiffres (application d'authentification). Un mot de passe volé ne suffit donc jamais à modérer le site.", a2fBtn:"Activer maintenant", a2fAsk:"Tu as déjà la double authentification : reconnecte-toi en donnant ton code."},
    nl:{rT:"Melden", rLead:"Wat is het probleem? Alleen het team leest je melding; de persoon hoort niet wie ze deed.", rWhat:"Welk onderdeel?", rWhy:"Waarom?",
      rTxt:"Toelichting (optioneel)", rSend:"Melding versturen", rCancel:"Annuleren", rNeed:"Kies het onderdeel en de reden.",
      rItems:{profil:"Het profiel in het algemeen", photo:"De foto", prenom:"De voornaam of naam", look:"« Hoe herken je me »", message:"Een bericht in deze groep", groupe:"De titel of afspraakplaats van deze groep", autre:"Iets anders"},
      motifs:{obscene:"Obscene taal of inhoud", haine:"Belediging, haat of discriminatie", harcelement:"Pesterij of bedreiging", image:"Ongepaste foto of foto van iemand anders", faux:"Nepprofiel of identiteitsfraude", pub:"Reclame of spam", danger:"Gevaar of illegale inhoud", autre:"Andere"},
      dT:"Beslissing van het team", dWhat:{erase:"Het team heeft {x} verwijderd.", lock:"Je kunt {x} niet meer wijzigen tot {d}.", warn:"Het team geeft je een waarschuwing.", suspend:"Je account is geschorst tot {d}.", suspendNo:"Je account is geschorst, voorlopig zonder einddatum.", lift:"Je schorsing en beperkingen zijn opgeheven."},
      dItems:{look:"je tekst « Hoe herken je me »", prenom:"je voornaam (vervangen door « Lid »: je kunt een andere kiezen)", nom:"je naam", photo:"je profielfoto", message:"een van je berichten", groupe:"de titel en afspraakplaats van een van je groepen", etiquette:"de groepsfoto van een van je groepen", rdv:"een vaste afspraak die je voorstelde", legende:"het bijschrift van een van je foto's", messages:"berichten schrijven", publier:"groepen en afspraken publiceren", compte:"je account"},
      dLocks:{look:"je tekst « Hoe herken je me »", prenom:"je voornaam en naam", photo:"je foto", messages:"berichten schrijven", publier:"groepen en afspraken publiceren"},
      dMotif:"Reden: ", dNote:"Bericht van het team: ", dRule:"Betrokken regel: gebruiksvoorwaarden, artikelen 7 (gemeenschapscharter) en 11 (moderatie).",
      dHuman:"Beslissing genomen door een persoon van het team, niet door een automaat.", dOk:"Begrepen", dContest:"Betwisten",
      dPending:function(d){ return "Bezwaar verstuurd op " + d + ". Iemand van het team antwoordt je."; }, dUpheld:"Je bezwaar is bekeken: de beslissing blijft behouden.", dReverted:"Je bezwaar is aanvaard: de beslissing is geschrapt.", dReply:"Antwoord van het team: ",
      dCourt:"Je kunt je ook wenden tot een erkend orgaan voor buitengerechtelijke geschillenbeslechting of tot de rechter.",
      cT:"De beslissing betwisten", cLead:"Leg uit waarom de beslissing je onterecht of fout lijkt. Iemand van het team herbekijkt ze en antwoordt je hier.", cLab:"Je uitleg (5 tot 500 tekens)", cSend:"Versturen", cSent:"Bezwaar verstuurd. Het team antwoordt je hier.",
      sT:"Je melding", sDone:function(d){ return "Je melding van " + d + " is bekeken: het team heeft maatregelen genomen. Bedankt."; }, sDismiss:function(d){ return "Je melding van " + d + " is bekeken: het team vond geen overtreden regel en heeft ze afgesloten."; }, sGone:function(d){ return "Je melding van " + d + " is bekeken: de gemelde inhoud staat niet meer online. Bedankt."; }, sSeen:function(d){ return "Je melding van " + d + " is bekeken. Bedankt."; },
      word:function(m){ return "Deze tekst bevat een woord dat niet aanvaard wordt op SportsGroup. Formuleer het anders. Een vergissing? Schrijf naar " + m + "."; }, lock:function(d){ return "Het team heeft deze wijziging geblokkeerd tot " + d + ". De reden staat op je startpagina, waar je ze kunt betwisten."; }, short:"Leg het in een paar woorden uit (minstens 5 tekens).", done:"Deze beslissing kan niet meer betwist worden."},
    en:{rT:"Report", rLead:"What's the problem? Only the team reads your report; the person isn't told who made it.", rWhat:"Which part?", rWhy:"Why?",
      rTxt:"Details (optional)", rSend:"Send report", rCancel:"Cancel", rNeed:"Choose the part and the reason.",
      rItems:{profil:"The profile in general", photo:"The photo", prenom:"The first name or name", look:"« How to recognise me »", message:"A message in this group", groupe:"This group's title or meeting point", autre:"Something else"},
      motifs:{obscene:"Obscene words or content", haine:"Insult, hate or discrimination", harcelement:"Harassment or threat", image:"Inappropriate photo or photo of someone else", faux:"Fake profile or impersonation", pub:"Advertising or spam", danger:"Endangering others or illegal content", autre:"Other"},
      dT:"Team decision", dWhat:{erase:"The team removed {x}.", lock:"You can't change {x} until {d}.", warn:"The team is giving you a warning.", suspend:"Your account is suspended until {d}.", suspendNo:"Your account is suspended, with no end date for now.", lift:"Your suspension and restrictions have been lifted."},
      dItems:{look:"your « How to recognise me » text", prenom:"your first name (replaced by « Member »: you can choose another)", nom:"your name", photo:"your profile photo", message:"one of your messages", groupe:"the title and meeting point of one of your groups", etiquette:"the label photo of one of your groups", rdv:"a regular meet-up you had proposed", legende:"the caption of one of your photos", messages:"writing messages", publier:"publishing groups and meet-ups", compte:"your account"},
      dLocks:{look:"your « How to recognise me » text", prenom:"your first name and name", photo:"your photo", messages:"writing messages", publier:"publishing groups and meet-ups"},
      dMotif:"Reason: ", dNote:"Message from the team: ", dRule:"Rule concerned: terms of use, articles 7 (community charter) and 11 (moderation).",
      dHuman:"Decision taken by a person from the team, not by an automated system.", dOk:"Got it", dContest:"Appeal",
      dPending:function(d){ return "Appeal sent on " + d + ". A person from the team will reply."; }, dUpheld:"Your appeal was reviewed: the decision stands.", dReverted:"Your appeal was accepted: the decision is cancelled.", dReply:"Team's reply: ",
      dCourt:"You may also turn to a certified out-of-court dispute settlement body or to the courts.",
      cT:"Appeal the decision", cLead:"Explain why the decision seems unfair or wrong to you. A person from the team reviews it and replies here.", cLab:"Your explanation (5 to 500 characters)", cSend:"Send", cSent:"Appeal sent. The team will reply here.",
      sT:"Your report", sDone:function(d){ return "Your report of " + d + " was reviewed: the team took action. Thank you."; }, sDismiss:function(d){ return "Your report of " + d + " was reviewed: the team found no rule broken and closed it."; }, sGone:function(d){ return "Your report of " + d + " was reviewed: the reported content is no longer online. Thank you."; }, sSeen:function(d){ return "Your report of " + d + " was reviewed. Thank you."; },
      word:function(m){ return "This text contains a word that isn't accepted on SportsGroup. Please rephrase it. A mistake? Write to " + m + "."; }, lock:function(d){ return "The team has blocked this change until " + d + ". The reason is on your home page, where you can appeal."; }, short:"Explain in a few words (at least 5 characters).", done:"This decision can no longer be appealed."},
    de:{rT:"Melden", rLead:"Was ist das Problem? Nur das Team liest deine Meldung; die Person erfährt nicht, wer sie gemacht hat.", rWhat:"Welcher Teil?", rWhy:"Warum?",
      rTxt:"Details (optional)", rSend:"Meldung senden", rCancel:"Abbrechen", rNeed:"Wähle den Teil und den Grund.",
      rItems:{profil:"Das Profil allgemein", photo:"Das Foto", prenom:"Der Vor- oder Nachname", look:"« Woran man mich erkennt »", message:"Eine Nachricht in dieser Gruppe", groupe:"Titel oder Treffpunkt dieser Gruppe", autre:"Etwas anderes"},
      motifs:{obscene:"Obszöne Worte oder Inhalte", haine:"Beleidigung, Hass oder Diskriminierung", harcelement:"Belästigung oder Drohung", image:"Unangemessenes Foto oder Foto einer anderen Person", faux:"Fake-Profil oder Identitätsmissbrauch", pub:"Werbung oder Spam", danger:"Gefährdung oder illegale Inhalte", autre:"Sonstiges"},
      dT:"Entscheidung des Teams", dWhat:{erase:"Das Team hat {x} entfernt.", lock:"Du kannst {x} bis zum {d} nicht ändern.", warn:"Das Team erteilt dir eine Verwarnung.", suspend:"Dein Konto ist bis zum {d} gesperrt.", suspendNo:"Dein Konto ist gesperrt, vorerst ohne Enddatum.", lift:"Deine Sperre und Einschränkungen sind aufgehoben."},
      dItems:{look:"deinen Text « Woran man mich erkennt »", prenom:"deinen Vornamen (ersetzt durch « Mitglied »: du kannst einen anderen wählen)", nom:"deinen Nachnamen", photo:"dein Profilfoto", message:"eine deiner Nachrichten", groupe:"Titel und Treffpunkt einer deiner Gruppen", etiquette:"das Gruppenfoto einer deiner Gruppen", rdv:"einen regelmäßigen Treffpunkt, den du vorgeschlagen hattest", legende:"die Bildunterschrift eines deiner Fotos", messages:"Nachrichten schreiben", publier:"Gruppen und Treffpunkte veröffentlichen", compte:"dein Konto"},
      dLocks:{look:"deinen Text « Woran man mich erkennt »", prenom:"deinen Vor- und Nachnamen", photo:"dein Foto", messages:"Nachrichten schreiben", publier:"Gruppen und Treffpunkte veröffentlichen"},
      dMotif:"Grund: ", dNote:"Nachricht des Teams: ", dRule:"Betroffene Regel: Nutzungsbedingungen, Artikel 7 (Gemeinschaftscharta) und 11 (Moderation).",
      dHuman:"Entscheidung einer Person aus dem Team, nicht eines Automaten.", dOk:"Verstanden", dContest:"Widersprechen",
      dPending:function(d){ return "Widerspruch gesendet am " + d + ". Eine Person aus dem Team antwortet dir."; }, dUpheld:"Dein Widerspruch wurde geprüft: Die Entscheidung bleibt bestehen.", dReverted:"Dein Widerspruch wurde angenommen: Die Entscheidung ist aufgehoben.", dReply:"Antwort des Teams: ",
      dCourt:"Du kannst dich auch an eine zugelassene außergerichtliche Streitbeilegungsstelle oder an ein Gericht wenden.",
      cT:"Der Entscheidung widersprechen", cLead:"Erkläre, warum dir die Entscheidung ungerecht oder falsch erscheint. Eine Person aus dem Team prüft sie und antwortet dir hier.", cLab:"Deine Erklärung (5 bis 500 Zeichen)", cSend:"Senden", cSent:"Widerspruch gesendet. Das Team antwortet dir hier.",
      sT:"Deine Meldung", sDone:function(d){ return "Deine Meldung vom " + d + " wurde geprüft: Das Team hat Maßnahmen ergriffen. Danke."; }, sDismiss:function(d){ return "Deine Meldung vom " + d + " wurde geprüft: Das Team hat keinen Regelverstoß gefunden und sie abgeschlossen."; }, sGone:function(d){ return "Deine Meldung vom " + d + " wurde geprüft: Der gemeldete Inhalt ist nicht mehr online. Danke."; }, sSeen:function(d){ return "Deine Meldung vom " + d + " wurde geprüft. Danke."; },
      word:function(m){ return "Dieser Text enthält ein Wort, das auf SportsGroup nicht akzeptiert wird. Formuliere ihn bitte um. Ein Irrtum? Schreib an " + m + "."; }, lock:function(d){ return "Das Team hat diese Änderung bis zum " + d + " gesperrt. Der Grund steht auf deiner Startseite, wo du widersprechen kannst."; }, short:"Erkläre es in ein paar Worten (mindestens 5 Zeichen).", done:"Dieser Entscheidung kann nicht mehr widersprochen werden."}
  };
  function MD(k){ var t = MOD[LANG] || MOD.fr; return t[k] != null ? t[k] : MOD.fr[k]; }
  function modDay(t){ return t ? fmtDate(String(t).slice(0, 10), {day:"numeric", month:"long", year:"numeric"}) : ""; }
  function modOpts(map, keys, sel){ return keys.map(function(k){ return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(map[k]) + "</option>"; }).join(""); }
  var MOD_MOTIFS = ["obscene","haine","harcelement","image","faux","pub","danger","autre"];

  /* Messages clairs pour les refus de la base (champ verrouillé, contestation) */
  var _errTextMod = errText;
  errText = function(e){ var m = String((e && (e.message || e.error_description)) || ""), l = m.match(/SG_LOCK_[A-Z]+.*?(\d{4}-\d{2}-\d{2})/);
    if (l) return MD("lock")(modDay(l[1]));
    if (/SG_WORD/.test(m)) return MD("word")((typeof SG_ORG !== "undefined" && SG_ORG.EMAIL) || "contact@sportsgroup.be");
    if (/SG_APPEAL_SHORT/.test(m)) return MD("short");
    if (/SG_APPEAL_DONE/.test(m)) return MD("done");
    return _errTextMod(e); };

  /* Signaler : l'élément et le motif (DSA art. 16), au lieu d'une simple phrase */
  function modReport(target, ride, done){
    /* Sans compte : le point de contact des signalements est ouvert à tous (DSA art. 16, page Contact) */
    if (!S.uid) { if (typeof SG_LEGAL === "function") SG_LEGAL("contact"); else askAccount(); return; }
    var items = ["profil","photo","prenom","look"].concat(ride ? ["message","groupe"] : []).concat(["autre"]), I = MD("rItems");
    var el = SG_PANEL("⚑ " + esc(MD("rT")), '<p class="sga-hint">' + esc(MD("rLead")) + '</p><fieldset class="mod-items"><legend>' + esc(MD("rWhat")) + "</legend>" +
      items.map(function(k){ return '<label class="mod-radio"><input type="radio" name="mod-item" value="' + k + '"> ' + esc(I[k]) + "</label>"; }).join("") + "</fieldset>" +
      '<label for="mod-motif">' + esc(MD("rWhy")) + '<select id="mod-motif"><option value=""></option>' + modOpts(MD("motifs"), MOD_MOTIFS) + "</select></label>" +
      '<label for="mod-txt">' + esc(MD("rTxt")) + '<textarea id="mod-txt" maxlength="500" rows="3"></textarea></label>' +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-ghost" data-mod-x>' + esc(MD("rCancel")) + '</button><button type="button" class="btn btn-main" data-mod-send>' + esc(MD("rSend")) + "</button></div>");
    el.querySelector("[data-mod-x]").addEventListener("click", function(){ el.hidden = true; });
    var go = el.querySelector("[data-mod-send]");
    go.addEventListener("click", function(){
      var it = el.querySelector('input[name="mod-item"]:checked'), mo = el.querySelector("#mod-motif").value;
      if (!SG_ERR(el, !it || !mo ? MD("rNeed") : "")) return;
      go.disabled = true;
      sb.from("reports").insert({reporter:S.uid, target:target, item:it.value, motif:mo, reason:el.querySelector("#mod-txt").value.trim().slice(0, 500), ref:ride || ""}).then(chk)
        .then(function(){ el.hidden = true; toast(LV("reported")); if (done) done(); }, function(e){ go.disabled = false; SG_ERR(el, errText(e)); });
    });
  }

  /* Accueil : décisions de l'équipe (non lues ou contestation en cours) et suite de mes signalements */
  S.modIn = null; S.modAt = 0; S.modUid = null;
  function modLoad(force){
    if (!S.uid) { S.modIn = null; return; }
    if (!force && S.modUid === S.uid && Date.now() - S.modAt < 60000) return; S.modAt = Date.now(); S.modUid = S.uid;
    sb.rpc("sg_mod_inbox").then(function(res){ var v = res && !res.error ? res.data : null, ch = JSON.stringify(v) !== JSON.stringify(S.modIn); S.modIn = v; if (ch) soft(); }, function(){});
  }
  function modDecisionHtml(d){
    var W = MD("dWhat"), x = d.action === "lock" ? MD("dLocks")[d.item] || d.item : MD("dItems")[d.item] || d.item;
    var what = d.action === "suspend" && !d.until ? W.suspendNo : String(W[d.action] || "").replace("{x}", x).replace("{d}", modDay(d.until));
    var st = d.appeal_status, foot;
    if (st === "pending") foot = '<p class="hint">' + esc(MD("dPending")(modDay(d.appeal_at))) + "</p>";
    else {
      foot = (st === "upheld" || st === "reverted" ? "<p><b>" + esc(MD(st === "upheld" ? "dUpheld" : "dReverted")) + "</b>" + (d.appeal_reply ? "<br>" + esc(MD("dReply")) + esc(d.appeal_reply) : "") + "</p>" : "") +
        '<div class="row"><button type="button" class="btn btn-main btn-sm" data-mod-seen="decision|' + d.id + '">' + esc(MD("dOk")) + "</button>" +
        (d.can_appeal ? '<button type="button" class="btn btn-ghost btn-sm" data-mod-contest="' + d.id + '">' + esc(MD("dContest")) + "</button>" : "") + "</div>";
    }
    return '<section class="card stack sg-hold mod-dec" role="status"><h2>🛡 ' + esc(MD("dT")) + " · " + esc(modDay(d.created_at)) + "</h2><p><b>" + esc(what) + "</b></p>" +
      (d.action !== "lift" ? "<p>" + esc(MD("dMotif")) + esc(MD("motifs")[d.motif] || d.motif) + "</p>" : "") + (d.note ? "<p>" + esc(MD("dNote")) + esc(d.note) + "</p>" : "") +
      (d.action !== "lift" ? '<p class="hint">' + esc(MD("dRule")) + " " + esc(MD("dHuman")) + (d.can_appeal || st !== "none" ? " " + esc(MD("dCourt")) : "") + "</p>" : "") + foot + "</section>";
  }
  function modInboxHtml(){
    if (!S.uid) return ""; setTimeout(modLoad, 0); var v = S.modIn; if (!v || S.modUid !== S.uid) return "";
    return (v.decisions || []).map(modDecisionHtml).join("") + (v.reports || []).map(function(r){
      return '<section class="card stack mod-rep" role="status"><p>' + esc(MD(r.outcome === "action" ? "sDone" : r.outcome === "gone" ? "sGone" : r.outcome === "none" || (!r.outcome && r.status === "dismissed") ? "sDismiss" : "sSeen")(modDay(r.created_at))) +
        '</p><div class="row"><button type="button" class="btn btn-ghost btn-sm" data-mod-seen="report|' + r.id + '">' + esc(MD("dOk")) + "</button></div></section>"; }).join("");
  }
  var _hqTopMod = window.SG_HQ_TOP;
  window.SG_HQ_TOP = function(){ return modInboxHtml() + (_hqTopMod ? _hqTopMod() : ""); };
  var _vAccueilMod = vAccueil;
  vAccueil = function(){ var h = _vAccueilMod.apply(this, arguments), c = modInboxHtml(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };
  function modContest(id){
    var el = SG_PANEL("🛡 " + esc(MD("cT")), '<p class="sga-hint">' + esc(MD("cLead")) + '</p><label for="mod-app">' + esc(MD("cLab")) + '<textarea id="mod-app" maxlength="500" rows="4"></textarea></label>' +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-ghost" data-mod-x>' + esc(MD("rCancel")) + '</button><button type="button" class="btn btn-main" data-mod-send>' + esc(MD("cSend")) + "</button></div>");
    el.querySelector("[data-mod-x]").addEventListener("click", function(){ el.hidden = true; });
    var go = el.querySelector("[data-mod-send]");
    go.addEventListener("click", function(){
      var t = el.querySelector("#mod-app").value.trim(); if (!SG_ERR(el, t.length < 5 ? MD("short") : "")) return;
      go.disabled = true;
      sb.rpc("sg_mod_contest", {p_decision:+id, p_text:t.slice(0, 500)}).then(chk).then(function(){ el.hidden = true; toast(MD("cSent")); modLoad(true); }, function(e){ go.disabled = false; SG_ERR(el, errText(e)); });
    });
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-mod-seen], #main [data-mod-contest]"); if (!b) return;
    if (b.dataset.modContest) { modContest(b.dataset.modContest); return; }
    var p = b.dataset.modSeen.split("|"); b.disabled = true;
    sb.rpc("sg_mod_seen", {p_kind:p[0], p_id:+p[1]}).then(chk).then(function(){ modLoad(true); }, fail);
  });

  /* ---------- Équipe : file « À modérer » et fiche de modération ---------- */
  var MOD_ADM = {
    items:{profil:"profil", photo:"photo", prenom:"prénom ou nom", look:"« Comment me reconnaître »", message:"message", groupe:"titre ou RDV d'un groupe", etiquette:"photo d'étiquette d'un groupe", autre:"autre", nom:"nom", rdv:"RDV habituel", legende:"légende", messages:"écrire des messages", publier:"publier", compte:"compte"},
    actions:{erase:"Effacé", lock:"Verrou", warn:"Avertissement", suspend:"Suspension", lift:"Levée"},
    appeal:{none:"", pending:"contestée, en attente", upheld:"contestée, maintenue", reverted:"contestée, annulée"}
  };
  function admMotif(m){ return MOD.fr.motifs[m] || m; }
  S.modQ = null; S.modQAt = 0; S.modQErr = ""; S.modG = []; S.modHist = null; S.modHistOpen = false;
  /* File « À modérer » (09/12/2026) : chaque signalement ouvert avec le contenu en cause tel qu'il est maintenant
     (sg_mod_reports), regroupé quand plusieurs membres signalent la même chose ; les contestations viennent de sg_mod_queue. */
  function modLoadQueue(force){
    if (!force && Date.now() - S.modQAt < 30000) return; S.modQAt = Date.now();
    Promise.all([sb.rpc("sg_mod_queue"), sb.rpc("sg_mod_reports", {p_scope:"open"})]).then(function(res){
      var q = chk(res[0]) || {}, open = chk(res[1]) || []; q.open = open; S.modQErr = "";
      var ch = JSON.stringify(q) !== JSON.stringify(S.modQ); S.modQ = q; if (ch && location.hash === "#admin") soft();
    }).catch(function(e){ console.warn(e);
      var m = String((e && (e.message || e.code)) || ""), old = /sg_mod_reports|PGRST202|function .* does not exist|Could not find/i.test(m);
      S.modQErr = old ? "La base n'est pas à jour : recolle supabase/schema.sql dans l'éditeur SQL de Supabase (session avec double authentification), puis recharge la page." : "Lecture impossible : " + m;
      if (location.hash === "#admin") soft(); });
  }
  var MOD_OUT = {action:"mesure prise", none:"classé sans suite", gone:"contenu déjà retiré", legacy:"clos sans décision (ancien bouton « Traité »)"};
  function modGroups(list){
    var by = {}, out = [];
    (list || []).forEach(function(r){ var k = r.target + "|" + r.item + "|" + (r.ref || ""); if (!by[k]) { by[k] = {k:k, target:r.target, who:r.who, item:r.item, ref:r.ref || "", ride:r.ride, now:r.now || {}, messages:r.messages || [], self:r.self, reps:[]}; out.push(by[k]); } by[k].reps.push(r); });
    return out;
  }
  /* Ce que l'équipe peut effacer pour un signalement : l'élément visé, ou tout le profil visible si l'élément est vague */
  function modContents(g){
    var n = g.now || {}, R = g.ride, rows = [], add = function(lab, txt, item, ref, img){ rows.push({lab:lab, txt:txt || "", item:item, ref:ref || "", img:!!img, tag:typeof img === "string" ? img : ""}); };
    var look = function(){ add("« Comment me reconnaître »" + (R ? " (affiché dans « Le groupe » de la sortie)" : ""), n.look, "look"); };
    if (g.item === "look") look();
    else if (g.item === "prenom") { add("Prénom", n.prenom === "Membre" ? "" : n.prenom, "prenom"); if (n.nom) add("Nom (privé)", n.nom, "nom"); }
    else if (g.item === "photo") add("Photo", n.photo_path ? "photo" : "", "photo", "", true);
    else if (g.item === "message") { (g.messages || []).forEach(function(m){ add("Message du " + admD(m.created_at), m.body, "message", m.id); }); if (!(g.messages || []).length) add("Messages dans ce groupe", "", "message"); }
    else if (g.item === "groupe") { add("Titre, point et adresse du RDV", R && R.leader ? [R.nom, R.rdv, R.adr].filter(Boolean).join(" · ") : "", "groupe", R && R.id);
      if (R && R.leader && R.tag) add("Photo d'étiquette du groupe", "photo", "etiquette", R.id, R.tag); }
    else { look(); add("Prénom", n.prenom === "Membre" ? "" : n.prenom, "prenom"); add("Photo", n.photo_path ? "photo" : "", "photo", "", true);
      if (R && R.leader) add("Titre, point et adresse du RDV", [R.nom, R.rdv, R.adr].filter(Boolean).join(" · "), "groupe", R.id);
      if (R && R.leader && R.tag) add("Photo d'étiquette du groupe", "photo", "etiquette", R.id, R.tag); }
    return rows;
  }
  function modCardHtml(g, i){
    var mot = {}, reps = g.reps; reps.forEach(function(r){ mot[r.motif] = (mot[r.motif] || 0) + 1; });
    var guess = Object.keys(mot).sort(function(a, b){ return mot[b] - mot[a]; })[0] || "autre";
    var rows = modContents(g), live = rows.filter(function(c){ return c.txt; }), R = g.ride;
    var who = reps.map(function(r){ return (r.auto ? "automatique (mot à surveiller)" : esc(r.by || "?")) + " le " + esc(admD(r.created_at)) + (r.reason ? " : « " + esc(r.reason) + " »" : ""); }).join("<br>");
    var btn = function(c, lock){ return '<button type="button" class="btn ' + (lock ? "btn-main" : "btn-ghost") + ' btn-sm" data-mq-do="' + i + "|erase|" + c.item + "|" + esc(c.ref) + "|" + (lock ? 30 : 0) + '">' + (lock ? "Effacer + bloquer 30 j" : "Effacer") + "</button>"; };
    var cont = rows.map(function(c){
      return '<div class="q-row mq-c"><div><small class="muted">' + esc(c.lab) + "</small><br>" +
        (!c.txt ? '<span class="muted">Déjà retiré ou modifié par le membre.</span>' : c.tag ? '<img alt="Photo d\'étiquette signalée" width="96" height="96" data-mq-tag="' + esc(c.tag) + '">' : c.img ? '<img alt="Photo signalée" width="96" height="96" data-mq-photo="' + esc(g.now.photo_path) + '">' : "<b>« " + esc(c.txt) + " »</b>") + "</div>" +
        (c.txt && !g.self ? '<div class="row">' + (/^(look|prenom|photo)$/.test(c.item) ? btn(c, true) : "") + btn(c, false) + "</div>" : "") + "</div>"; }).join("");
    return '<div class="card stack mq-card" data-mq="' + i + '"><p><b>' + esc(g.who) + "</b> · " + esc(MOD_ADM.items[g.item] || g.item) + " · " + esc(Object.keys(mot).map(admMotif).join(", ")) +
      (reps.length > 1 ? " · <b>" + reps.length + " signalements</b>" : "") + "</p>" +
      (R ? '<p class="hint">Vu dans la sortie « ' + esc(R.title || "") + " » du " + esc(admD(R.jour)) + " (" + esc(admSp(R.sport)) + ') · <a href="#groupe-' + esc(R.id) + '">Voir la sortie</a></p>' : "") +
      '<p class="hint">Signalé par ' + who + "</p>" + cont +
      (g.self ? '<p class="sga-err">Signalement sur ton propre compte : une autre personne de l\'équipe doit décider.</p>' :
      '<div class="mod-form row"><label>Motif montré au membre <select data-mq-m>' + modOpts(MOD.fr.motifs, MOD_MOTIFS, guess) + "</select></label>" +
      '<label>Message au membre <small class="muted">(facultatif)</small><input type="text" maxlength="500" data-mq-n></label></div>' +
      '<div class="row">' + (live.length ? "" : '<button type="button" class="btn btn-main btn-sm" data-mq-do="' + i + '|gone">Clore : contenu déjà retiré</button>') +
      '<button type="button" class="btn btn-ghost btn-sm" data-mq-do="' + i + '|dismiss">Aucune action (classer sans suite)…</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-mod-open="' + esc(g.target) + '">Fiche complète (avertir, suspendre…)</button></div>') +
      '<p class="sga-err" role="alert" hidden></p></div>';
  }
  function modHistHtml(){
    if (!S.modHistOpen) return '<div class="row"><button type="button" class="btn btn-ghost btn-sm" data-mq-hist>📜 Historique des signalements (12 mois)</button></div>';
    var h = S.modHist;
    var rows = !h ? '<p class="muted">…</p>' : !h.length ? '<p class="muted">Aucun signalement en 12 mois.</p>' : h.map(function(r){
      var d = r.decision, rm = (d && d.removed) || {}, txt = rm.look || rm.prenom || rm.nom || rm.message || rm.legende || rm.rdv || [rm.nom, rm.rdv, rm.adr].filter(Boolean).join(" · ");
      var st = r.status === "open" ? "<b>ouvert</b>" : esc(MOD_OUT[r.outcome] || r.status) + (d ? " : " + esc(MOD_ADM.actions[d.action] || d.action) + " (" + esc(MOD_ADM.items[d.item] || d.item) + ")" + (txt ? " « " + esc(txt) + " »" : "") : "") +
        (r.decided_by ? " par " + esc(r.decided_by) : "") + (r.decided_at ? " le " + esc(admD(r.decided_at)) : "");
      return '<div class="q-row"><div><b>' + esc(r.who) + "</b> · " + esc(MOD_ADM.items[r.item] || r.item) + " · " + esc(admMotif(r.motif)) + (r.ride ? " · sortie « " + esc(r.ride.title || "") + " »" : "") +
        '<br><small class="muted">' + esc(admD(r.created_at)) + " · par " + (r.auto ? "automatique" : esc(r.by || "?")) + (r.reason ? " · « " + esc(r.reason) + " »" : "") + "</small><br><small>" + st + "</small></div>" +
        '<div class="row">' + (r.status !== "open" && !r.self ? '<button type="button" class="btn btn-ghost btn-sm" data-mq-reopen="' + r.id + '">Rouvrir</button>' : "") +
        '<button type="button" class="btn btn-ghost btn-sm" data-mod-open="' + esc(r.target) + '">Fiche</button></div></div>'; }).join("");
    return '<div class="stack mq-hist"><div class="row"><h3 style="margin:0">📜 Historique des signalements (12 mois)</h3><button type="button" class="btn btn-ghost btn-sm" data-mq-hist>Masquer</button></div>' +
      '<p class="hint">Chaque signalement avec la suite donnée et qui l\'a décidée. Un signalement clos par erreur (par exemple avec l\'ancien bouton « Traité ») peut être rouvert : il revient dans la file.</p>' + rows + "</div>";
  }
  function modQueueHtml(){
    var q = S.modQ; setTimeout(function(){ modLoadQueue(); }, 0);
    if (!q) return '<section class="card stack mod-q"><h2>🛡 À modérer</h2>' + (S.modQErr ? '<p class="sga-err">' + esc(S.modQErr) + "</p>" : '<p class="muted">…</p>') + "</section>";
    S.modG = modGroups(q.open);
    var rep = S.modG.map(modCardHtml).join("");
    var app = (q.appeals || []).map(function(a){ return '<div class="q-row"><div><b>' + esc(a.who) + "</b> conteste : " + esc(MOD_ADM.actions[a.action] || a.action) + " (" + esc(MOD_ADM.items[a.item] || a.item) + ", " + esc(admMotif(a.motif)) + ") du " + esc(admD(a.created_at)) +
        '<br><small class="muted">Ta raison : ' + esc(a.note || "—") + "</small><br>« " + esc(a.appeal) + " » <small class=\"muted\">(" + esc(admD(a.appeal_at)) + ")</small></div>" +
        '<div class="row"><button class="btn btn-ghost" data-mod-appeal="' + a.id + '|0">Maintenir…</button><button class="btn btn-ghost" data-mod-appeal="' + a.id + '|1">Annuler la décision…</button><button class="btn btn-ghost" data-mod-open="' + esc(a.user_id) + '">Fiche</button></div></div>'; }).join("");
    return '<section class="card stack mod-q"><h2>🛡 À modérer' + (S.modG.length ? " (" + S.modG.length + ")" : "") + '</h2><p class="hint">Chaque signalement montre le contenu en cause tel qu\'il est maintenant, et où il apparaît. Efface-le d\'un geste : la décision est motivée, montrée au membre (qui peut la contester), inscrite au journal, et le membre qui a signalé est informé. Un signalement ne se ferme que par une décision, « aucune action » ou « contenu déjà retiré ».</p>' +
      (S.modQErr ? '<p class="sga-err">' + esc(S.modQErr) + "</p>" : "") +
      "<div class=\"stack\">" + (rep || '<p class="muted">Aucun signalement ouvert.</p>') + "</div>" + (app ? "<h3>Contestations</h3><div>" + app + "</div>" : "") + modHistHtml() + "</section>";
  }
  function modHistLoad(){ sb.rpc("sg_mod_reports", {p_scope:"all"}).then(function(res){ S.modHist = chk(res) || []; soft(); }).catch(function(e){ S.modHist = []; fail(e); }); }
  function modAfter(r, msg){
    if (r && r.path) sb.storage.from("avatars").remove([r.path]).catch(function(){});
    if (r && r.tag) sb.storage.from("tags").remove([r.tag]).catch(function(){});
    toast(msg); S.modQAt = 0; modLoadQueue(true); if (S.modHistOpen) modHistLoad(); S.faces = {}; S.admMemAt = 0; S.sig = null; reload();
  }
  var MQ_ASK = {erase:"Effacer ce contenu maintenant ? Le membre verra la décision et pourra la contester. Une copie du texte reste au journal (12 mois).",
    dismiss:"Classer sans suite ? Le membre qui a signalé apprendra que l'équipe n'a trouvé aucune règle enfreinte. Le contenu reste en ligne.",
    gone:"Clore ce signalement ? Le membre qui a signalé apprendra que le contenu n'est plus en ligne."};
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-mq-do], #main [data-mq-reopen], #main [data-mq-hist]"); if (!b) return;
    if (b.hasAttribute("data-mq-hist")) { S.modHistOpen = !S.modHistOpen; if (S.modHistOpen) { S.modHist = null; modHistLoad(); } soft(); return; }
    if (b.dataset.mqReopen) {
      if (!confirm("Rouvrir ce signalement ? Il revient dans « À modérer » pour une vraie décision.")) return;
      b.disabled = true;
      sb.rpc("sg_mod_reopen", {p_report:+b.dataset.mqReopen}).then(chk).then(function(){ modAfter(null, "Signalement rouvert : il est dans « À modérer »."); }, function(err){ b.disabled = false; fail(err); });
      return;
    }
    var p = b.dataset.mqDo.split("|"), g = S.modG[+p[0]], card = b.closest(".mq-card"); if (!g || !card) return;
    var act = p[1], motif = card.querySelector("[data-mq-m]").value, note = card.querySelector("[data-mq-n]").value.trim();
    if (!confirm(MQ_ASK[act])) return;
    card.querySelectorAll("button").forEach(function(x){ x.disabled = true; });
    sb.rpc("sg_mod_act", {p_user:g.target, p_action:act, p_item:act === "erase" ? p[2] : act === "gone" ? g.item : "compte", p_motif:motif || "autre", p_note:note, p_ref:p[3] || "",
        p_days:0, p_cancel:false, p_reports:g.reps.map(function(r){ return r.id; }), p_lock_days:+(p[4] || 0)}).then(chk).then(function(r){
      modAfter(r, act === "erase" ? "Effacé" + (+p[4] ? " et bloqué 30 jours" : "") + " · " + ((r && r.reports) || 0) + " signalement(s) clos." : act === "gone" ? "Signalement clos : contenu déjà retiré." : "Classé sans suite.");
    }, function(err){ card.querySelectorAll("button").forEach(function(x){ x.disabled = false; }); SG_ERR(card, errText(err)); });
  });
  /* Équipe, sur la page d'une sortie : effacer le « Comment me reconnaître » d'un membre en un geste.
     Les signalements ouverts qui le visent (cet élément ou son profil en général) sont clos avec la décision. */
  function modQuick(uid, gid, name){
    var t = (S.faces[gid] || {})[uid] || ""; if (!t) return;
    var el = SG_PANEL("🛡 Effacer ce texte", '<p class="muted">…</p>');
    sb.rpc("sg_mod_reports", {p_scope:"open"}).then(chk).then(function(open){
      var reps = (open || []).filter(function(r){ return r.target === uid && /^(look|profil|autre)$/.test(r.item); });
      var mot = reps.length ? reps[0].motif : "obscene";
      el.querySelector(".sgl-body").innerHTML = '<p>« Comment me reconnaître » de <b>' + esc(reps.length ? reps[0].who : name || "ce membre") + "</b> :</p><p><b>« " + esc(t) + " »</b></p>" +
        (reps.length ? '<p class="hint">' + reps.length + " signalement(s) ouvert(s) sur ce texte ou ce profil : ils seront clos avec ta décision, et les membres qui ont signalé en seront informés.</p>" : "") +
        '<label for="mq-qm">Motif montré au membre<select id="mq-qm">' + modOpts(MOD.fr.motifs, MOD_MOTIFS, mot) + "</select></label>" +
        '<label for="mq-qn">Message au membre <small class="muted">(facultatif)</small><input id="mq-qn" type="text" maxlength="500"></label>' +
        '<label class="mod-radio" style="display:flex;gap:8px;align-items:flex-start;text-align:left"><input type="checkbox" id="mq-ql" checked style="width:auto;margin-top:3px"> Bloquer aussi ce champ 30 jours (il ne peut pas le réécrire tout de suite)</label>' +
        '<p class="hint">Le membre voit la décision sur son accueil et peut la contester. Une copie du texte reste au journal de modération (12 mois).</p>' +
        '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-ghost" data-mq-x>Annuler</button><button type="button" class="btn btn-main" data-mq-go>Effacer maintenant</button></div>';
      el.querySelector("[data-mq-x]").addEventListener("click", function(){ el.hidden = true; });
      var go = el.querySelector("[data-mq-go]");
      go.addEventListener("click", function(){
        go.disabled = true; var lock = el.querySelector("#mq-ql").checked;
        sb.rpc("sg_mod_act", {p_user:uid, p_action:"erase", p_item:"look", p_motif:el.querySelector("#mq-qm").value || "autre", p_note:el.querySelector("#mq-qn").value.trim(), p_ref:"",
            p_days:0, p_cancel:false, p_reports:reps.map(function(r){ return r.id; }), p_lock_days:lock ? 30 : 0}).then(chk).then(function(r){
          el.hidden = true; modAfter(r, "Texte effacé" + (lock ? " et bloqué 30 jours" : "") + (r && r.reports ? " · " + r.reports + " signalement(s) clos" : "") + ".");
        }, function(err){ go.disabled = false; SG_ERR(el, errText(err)); });
      });
    }, function(e){ el.querySelector(".sgl-body").innerHTML = '<p class="sga-err">' + esc(errText(e)) + "</p>"; });
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-mq-quick]"); if (!b) return;
    var p = b.dataset.mqQuick.split("|"); modQuick(p[0], p[1], b.dataset.mqName);
  });
  /* Photos signalées : lien signé de 10 minutes (bucket privé) */
  var _bindMq = bind;
  bind = function(h){
    _bindMq.apply(this, arguments);
    document.querySelectorAll("#main img[data-mq-photo]").forEach(function(im){ if (im.src) return;
      sb.storage.from("avatars").createSignedUrl(im.dataset.mqPhoto, 600).then(function(r){ if (r && r.data && r.data.signedUrl) im.src = r.data.signedUrl; }).catch(function(){}); });
    document.querySelectorAll("#main img[data-mq-tag], #sglegal img[data-mq-tag]").forEach(function(im){ if (im.src) return;
      sb.storage.from("tags").createSignedUrl(im.dataset.mqTag, 600).then(function(r){ if (r && r.data && r.data.signedUrl) im.src = r.data.signedUrl; }).catch(function(){}); });
  };
  /* 2FA obligatoire pour l'équipe : sans session protégée par le code, la base refuse les droits d'admin */
  function admNeed2faHtml(){
    return '<div class="stack" style="gap:4px"><span class="eyebrow">Admin</span><h1>' + ADM.t + '</h1></div><section class="card stack sg-hold"><h2>🔐 ' + esc(MOD.fr.a2fT) + "</h2><p>" + esc(MOD.fr.a2f) + "</p>" +
      (S.mfa ? '<p class="hint">' + esc(MOD.fr.a2fAsk) + "</p>" : '<div class="row"><button type="button" class="btn btn-main" data-mod-2fa>' + esc(MOD.fr.a2fBtn) + "</button></div>") + "</section>";
  }
  var _vAdminMod = vAdmin;
  vAdmin = function(){
    if (role === "admin" && !S.admin && S.adm2fa) return admNeed2faHtml();
    var h = _vAdminMod.apply(this, arguments); if (role !== "admin" || !S.admin) return h;
    var at = h.indexOf('<section class="card stack mod-reports">');
    if (at >= 0) { var end = h.indexOf("</section>", at) + 10; return h.slice(0, at) + modQueueHtml() + h.slice(end); }
    return modQueueHtml() + h;
  };

  /* Fiche de modération (panneau) */
  S.modSheet = null;
  function modOpen(id){
    var el = SG_PANEL("🛡 Fiche de modération", '<p class="muted">…</p>');
    sb.rpc("sg_mod_member", {p_user:id}).then(chk).then(function(v){
      if (!v) { el.querySelector(".sgl-body").innerHTML = '<p class="muted">Membre introuvable (compte supprimé ?).</p>'; return; }
      S.modSheet = v; modDraw(el, v);
    }, function(e){ el.querySelector(".sgl-body").innerHTML = '<p class="sga-err">' + esc(errText(e)) + "</p>"; });
  }
  function modDraw(el, v){
    var open = (v.reports || []).filter(function(r){ return r.status === "open"; }), mot = {};
    open.forEach(function(r){ mot[r.motif] = (mot[r.motif] || 0) + 1; });
    var guess = Object.keys(mot).sort(function(a, b){ return mot[b] - mot[a]; })[0] || (S.modLast && S.modLast.id === v.id ? S.modLast.motif : "");
    var erase = function(item, ref){ return v.self ? "" : ' <button type="button" class="btn btn-ghost btn-sm" data-mod-do="erase|' + item + "|" + esc(ref || "") + '">Effacer</button>'; };
    var line = function(lab, val, item, ref){ return '<div class="q-row"><div><small class="muted">' + esc(lab) + "</small><br>" + (val ? esc(val) : '<span class="muted">—</span>') + "</div>" + (val ? '<div class="row">' + erase(item, ref) + "</div>" : "") + "</div>"; };
    var hold = v.hold, locks = v.locks || [];
    var state = (hold ? "<p><b class=\"ab-bad\">⏸ Suspendu</b>" + (hold.until ? " jusqu'au " + esc(admD(hold.until)) : " sans date de fin") + (hold.note ? " · « " + esc(hold.note) + " »" : "") + "</p>" : "<p>Compte actif.</p>") +
      (locks.length ? "<p>🔒 Verrous : " + locks.map(function(l){ return esc(MOD_ADM.items[l.field] || l.field) + " jusqu'au " + esc(admD(l.until)); }).join(", ") + "</p>" : "") +
      (v.warns ? "<p>" + v.warns + " avertissement" + (v.warns > 1 ? "s" : "") + " en 12 mois" + (v.warns >= 2 ? " : une suspension est envisageable (sanction graduée)." : ".") + "</p>" : "");
    var html = '<p><b>' + esc(v.prenom + " " + v.initiale) + "</b>" + (v.nom ? " (" + esc(v.nom) + ")" : "") + ' · <small class="muted">' + esc(v.email || "") + " · inscrit le " + esc(admD(v.created_at)) + "</small></p>" +
      (v.self ? '<p class="sga-err">C\'est ton propre compte : aucune décision possible.</p>' : "") +
      '<div class="mod-form"><label for="mod-m">Motif de la décision<select id="mod-m"><option value=""></option>' + modOpts(MOD.fr.motifs, MOD_MOTIFS, guess) + "</select></label>" +
      '<label for="mod-n">Message au membre <small class="muted">(montré tel quel ; obligatoire pour avertir ou suspendre)</small><textarea id="mod-n" maxlength="500" rows="2"></textarea></label>' +
      '<p class="hint mod-danger"' + (guess === "danger" ? "" : " hidden") + ">Contenu manifestement illégal ou menace pour la vie ou la sécurité de quelqu'un : garde une capture d'écran avant d'effacer et préviens la police (112 en urgence, sinon la police locale). DSA art. 18.</p></div>" +
      "<h3>Signalements (12 mois)</h3>" + ((v.reports || []).map(function(r){ return '<div class="q-row"><div><b>' + esc(MOD_ADM.items[r.item] || r.item) + "</b> · " + esc(admMotif(r.motif)) + (r.ride ? " · groupe " + esc(r.ride) : "") +
        '<br><small class="muted">' + esc(r.reason || "—") + " · par " + esc(r.by || "?") + " · " + esc(admD(r.created_at)) + " · " + (r.status === "open" ? "<b>ouvert</b>" : esc(MOD_OUT[r.outcome] || (r.status === "done" ? "traité" : "classé"))) + "</small></div>" + (r.status !== "open" && !v.self ? '<div class="row"><button type="button" class="btn btn-ghost btn-sm" data-mq-reopen-f="' + r.id + '">Rouvrir</button></div>' : "") + "</div>"; }).join("") || '<p class="muted">Aucun.</p>') +
      "<h3>Contenus publiés</h3>" +
      '<div class="q-row mod-photo"><div><small class="muted">Photo</small><br>' + (v.photo_path ? '<img alt="" width="96" height="96">' : '<span class="muted">—</span>') + "</div>" + (v.photo_path ? '<div class="row">' + erase("photo") + "</div>" : "") + "</div>" +
      line("Prénom", v.prenom === "Membre" ? "" : v.prenom, "prenom") + line("Nom (privé)", v.nom, "nom") + line("« Comment me reconnaître » (vu des seuls partenaires de sortie)", v.look, "look") +
      (v.messages || []).map(function(m){ return line("Message du " + admD(m.created_at) + " (groupe signalé)", m.body, "message", m.id); }).join("") +
      (v.rides || []).map(function(g){ return line("Groupe du " + admD(g.jour) + " · " + admSp(g.sport), [g.nom, g.rdv, g.adr].filter(Boolean).join(" · "), "groupe", g.id) +
        (g.tag_path ? '<div class="q-row"><div><small class="muted">Photo d\'étiquette du groupe du ' + esc(admD(g.jour)) + '</small><br><img alt="" width="96" height="96" data-mq-tag="' + esc(g.tag_path) + '"></div>' + (v.self ? "" : '<div class="row">' + erase("etiquette", g.id) + "</div>") + "</div>" : ""); }).join("") +
      (v.rdv || []).map(function(r){ return line("RDV habituel" + (r.approved ? "" : " (en attente)"), r.ville + " · " + r.spot, "rdv", r.id); }).join("") +
      (v.captions || []).map(function(c){ return line("Légende du défi photo " + c.month, c.caption, "legende", c.id); }).join("") +
      "<h3>Compte</h3>" + state + (v.self ? "" :
      '<div class="mod-acts"><button type="button" class="btn btn-ghost" data-mod-do="warn">Avertir</button>' +
      '<span class="row"><select id="mod-lf">' + modOpts(MOD.fr.dLocks, ["look","prenom","photo","messages","publier"]) + '</select><select id="mod-ld"><option value="7">7 jours</option><option value="30" selected>30 jours</option><option value="90">90 jours</option></select><button type="button" class="btn btn-ghost" data-mod-do="lock">Verrouiller</button></span>' +
      '<span class="row"><select id="mod-sd"><option value="7">7 jours</option><option value="30">30 jours</option><option value="0">sans date</option></select><label class="mod-radio"><input type="checkbox" id="mod-sc"> annuler ses groupes à venir</label><button type="button" class="btn btn-ghost" data-mod-do="suspend">Suspendre</button></span>' +
      (hold || locks.length ? '<button type="button" class="btn btn-ghost" data-mod-do="lift">Lever suspension et verrous</button>' : "") +
      (open.length ? '<button type="button" class="btn btn-ghost" data-mod-do="dismiss">Classer les signalements sans suite</button>' : "") + "</div>") +
      "<h3>Décisions (12 mois)</h3>" + ((v.decisions || []).map(function(d){ var rm = d.removed || {}, txt = rm.look || rm.prenom || rm.nom || rm.message || rm.legende || rm.rdv || [rm.nom, rm.rdv, rm.adr].filter(Boolean).join(" · ");
        return '<div class="q-row"><div><b>' + esc(MOD_ADM.actions[d.action] || d.action) + "</b> · " + esc(MOD_ADM.items[d.item] || d.item) + " · " + esc(admMotif(d.motif)) + " · " + esc(admD(d.created_at)) + (d.until ? " → " + esc(admD(d.until)) : "") +
          '<br><small class="muted">' + esc(d.note || "—") + (txt ? " · retiré : « " + esc(txt) + " »" : "") + (d.seen_at ? " · lu" : " · pas encore lu") + (MOD_ADM.appeal[d.appeal_status] ? " · " + MOD_ADM.appeal[d.appeal_status] : "") + "</small></div></div>"; }).join("") || '<p class="muted">Aucune.</p>') +
      '<p class="sga-err" role="alert" hidden></p>';
    el.querySelector(".sgl-body").innerHTML = html;
    var ms = el.querySelector("#mod-m"); ms.addEventListener("change", function(){ el.querySelector(".mod-danger").hidden = ms.value !== "danger"; });
    if (v.photo_path) sb.storage.from("avatars").createSignedUrl(v.photo_path, 600).then(function(r){ var im = el.querySelector(".mod-photo img"); if (im && r && r.data && r.data.signedUrl) im.src = r.data.signedUrl; }).catch(function(){});
    el.querySelectorAll("img[data-mq-tag]").forEach(function(im){ sb.storage.from("tags").createSignedUrl(im.dataset.mqTag, 600).then(function(r){ if (r && r.data && r.data.signedUrl) im.src = r.data.signedUrl; }).catch(function(){}); });
    el.querySelectorAll("[data-mod-do]").forEach(function(b){ b.addEventListener("click", function(){ modAct(el, v, b); }); });
    el.querySelectorAll("[data-mq-reopen-f]").forEach(function(b){ b.addEventListener("click", function(){
      if (!confirm("Rouvrir ce signalement ? Il revient dans « À modérer » pour une vraie décision.")) return; b.disabled = true;
      sb.rpc("sg_mod_reopen", {p_report:+b.dataset.mqReopenF}).then(chk).then(function(){ toast("Signalement rouvert."); S.modQAt = 0; modLoadQueue(true); modOpen(v.id); }, function(e){ b.disabled = false; SG_ERR(el, errText(e)); }); }); });
  }
  var MOD_ASK = {erase:"Effacer ce contenu ? Le membre verra la décision et pourra la contester.", warn:"Envoyer cet avertissement au membre ?", lock:"Verrouiller ce champ pour ce membre ?",
    suspend:"Suspendre ce compte ? Le membre ne pourra plus publier, rejoindre ni écrire.", lift:"Lever la suspension et tous les verrous ?", dismiss:"Classer les signalements ouverts sans suite ? Les membres qui ont signalé en seront informés, sans détail."};
  function modAct(el, v, b){
    var p = b.dataset.modDo.split("|"), act = p[0], motif = el.querySelector("#mod-m").value, note = el.querySelector("#mod-n").value.trim(), item = p[1] || "compte", days = 0, cancel = false;
    if (act !== "lift" && act !== "dismiss" && !SG_ERR(el, motif ? "" : "Choisis le motif de la décision (il est montré au membre).")) return;
    if ((act === "warn" || act === "suspend") && !SG_ERR(el, note.length >= 5 ? "" : "Écris le message montré au membre (5 caractères au moins).")) return;
    if (act === "lock") { item = el.querySelector("#mod-lf").value; days = +el.querySelector("#mod-ld").value; }
    if (act === "suspend") { days = +el.querySelector("#mod-sd").value; cancel = el.querySelector("#mod-sc").checked; }
    if (!confirm(MOD_ASK[act])) return;
    b.disabled = true; S.modLast = {id:v.id, motif:motif};   /* garde le motif pour le geste suivant sur la même fiche */
    sb.rpc("sg_mod_act", {p_user:v.id, p_action:act, p_item:item, p_motif:motif || "autre", p_note:note, p_ref:p[2] || "", p_days:days, p_cancel:cancel}).then(chk).then(function(r){
      if (r && r.path) sb.storage.from("avatars").remove([r.path]).catch(function(){});
      if (r && r.tag) sb.storage.from("tags").remove([r.tag]).catch(function(){});
      toast("Décision enregistrée" + (r && r.reports ? " · " + r.reports + " signalement(s) clos" : "") + (r && r.cancelled ? " · " + r.cancelled + " groupe(s) annulé(s)" : "") + ".");
      S.modQAt = 0; modLoadQueue(true); S.admMemAt = 0; S.sig = null; reload(); modOpen(v.id);
    }, function(e){ b.disabled = false; SG_ERR(el, errText(e)); });
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-mod-open], #main [data-mod-appeal], #main [data-mod-2fa], #main [data-mod-sheet]"); if (!b) return;
    if (b.dataset.modOpen) { modOpen(b.dataset.modOpen); return; }
    if (b.dataset.modSheet != null) { var me = MP_FIND(location.hash.slice(8)); if (me && me.id) modOpen(me.id); return; }
    if (b.hasAttribute("data-mod-2fa")) { mfaEnroll(); return; }
    var p = b.dataset.modAppeal.split("|"), rev = p[1] === "1";
    var reply = prompt(rev ? "Annuler la décision. Réponse montrée au membre (le texte retiré revient quand c'est possible) :" : "Maintenir la décision. Réponse motivée montrée au membre :", ""); if (reply === null) return;
    if (reply.trim().length < 5) { toast("Écris une réponse (5 caractères au moins)."); return; }
    b.disabled = true;
    sb.rpc("sg_mod_appeal", {p_decision:+p[0], p_revert:rev, p_reply:reply.trim().slice(0, 500)}).then(chk).then(function(){ toast("Réponse envoyée au membre."); S.modQAt = 0; modLoadQueue(true); S.sig = null; reload(); }, function(err){ b.disabled = false; fail(err); });
  });
  /* Liste des membres : accès à la fiche ; profil d'un membre : bouton « Modérer » pour l'équipe */
  var _abCellMod = abAccountCell;
  abAccountCell = function(r){ return _abCellMod(r) + (r.id === S.uid ? "" : '<br><button type="button" class="btn btn-ghost btn-sm" data-mod-open="' + esc(r.id) + '">🛡 Fiche</button>'); };
  var _bindMod = bind;
  bind = function(h){
    _bindMod.apply(this, arguments);
    if (role !== "admin" || !S.admin || !/^#membre-/.test(location.hash) || location.hash === "#membre-moi") return;
    var rp = document.querySelector("#main [data-mp-report]"); if (!rp || document.querySelector("#main [data-mod-sheet]")) return;
    var mb = document.createElement("button"); mb.type = "button"; mb.className = "mp-report"; mb.dataset.modSheet = ""; mb.textContent = "🛡 Modérer"; rp.after(mb);
  };

  /* ---------- Équipe : liste noire de mots (09/12/2026) ----------
     Volet replié par défaut (les mots ne s'affichent pas à chaque visite de l'Espace admin). La base applique la liste
     (sg_words_guard) ; ici l'équipe la lit, la modifie, l'importe, teste une phrase et cherche dans les contenus existants. */
  S.words = null; S.wordsOpen = false; S.wordsScan = null; S.wordsTest = null;
  function wordsLoad(){ sb.rpc("sg_words").then(function(res){ S.words = chk(res) || []; soft(); }).catch(function(e){ console.warn(e); }); }
  function wordsHtml(){
    var w = S.words, body = "";
    if (S.wordsOpen) {
      if (w === null) { setTimeout(wordsLoad, 0); body = '<p class="muted">…</p>'; }
      else body = '<p class="hint">« Bloquer » : le texte est refusé (le mot n\'est jamais cité au membre). « Surveiller » : le texte passe, un signalement automatique arrive dans « À modérer ». Mots entiers, sans accents ni majuscules ; « 0, 1, 3, 4, @, $ », lettres répétées et lettres séparées par des points sont ramenées au mot. « Aussi dans un mot » : seulement pour un terme qui ne peut pas faire partie d\'un mot innocent. Aucune sanction automatique.</p>' +
        '<div class="row mod-wt"><input type="text" data-w-test maxlength="300" placeholder="Tester une phrase (faux positifs)" value="' + esc((S.wordsTest && S.wordsTest.q) || "") + '"><button type="button" class="btn btn-ghost" data-w-dotest>Tester</button></div>' +
        (S.wordsTest && S.wordsTest.r ? '<p class="' + (S.wordsTest.r.level ? "ab-bad" : "muted") + '">' + (S.wordsTest.r.level ? (S.wordsTest.r.level === "block" ? "Bloqué" : "Surveillé") + " par « " + esc(S.wordsTest.r.term) + " »" : "Rien trouvé") + ' <small class="muted">(texte comparé : « ' + esc(S.wordsTest.r.norm) + " »)</small></p>" : "") +
        '<div class="row mod-wt"><input type="text" data-w-term maxlength="60" placeholder="Nouveau terme ou expression"><select data-w-level><option value="block">Bloquer</option><option value="watch">Surveiller</option></select><label class="mod-radio"><input type="checkbox" data-w-inside> aussi dans un mot</label><button type="button" class="btn btn-main" data-w-add>Ajouter</button></div>' +
        '<details><summary>Importer une liste</summary><p class="hint">Un terme par ligne. « [bloquer] » ou « [surveiller] » change le niveau des lignes suivantes ; « * » à la fin = aussi dans un mot ; lignes « # … » ignorées. Un terme déjà présent est mis à jour.</p><textarea data-w-import rows="6" maxlength="50000"></textarea><div class="row"><button type="button" class="btn btn-ghost" data-w-doimport>Importer</button></div></details>' +
        '<div class="row"><button type="button" class="btn btn-ghost" data-w-scan>Chercher dans l\'existant</button><small class="muted">profils, groupes récents, RDV habituels, légendes (pas les messages)</small></div>' +
        (S.wordsScan ? (S.wordsScan.length ? "<div>" + S.wordsScan.map(function(x){ return '<div class="q-row"><div><b>' + esc(x.who) + "</b> · " + esc(x.field) + " · « " + esc(x.term) + ' »<br><small class="muted">' + esc(x.excerpt) + '</small></div><div class="row"><button class="btn btn-ghost btn-sm" data-mod-open="' + esc(x.user_id) + '">Fiche</button></div></div>'; }).join("") + "</div>" : '<p class="muted">Aucun contenu existant ne contient un terme de la liste.</p>') : "") +
        "<table class=\"adm-dispo\"><thead><tr><th>Terme</th><th>Niveau</th><th>Dans un mot</th><th></th></tr></thead><tbody>" +
        (w.length ? w.map(function(x){ return "<tr><td>" + esc(x.term) + "</td><td>" + (x.level === "block" ? "bloquer" : "surveiller") + "</td><td>" + (x.inside ? "oui" : "") + '</td><td><button type="button" class="btn btn-ghost btn-sm" data-w-del="' + x.id + '">Retirer</button></td></tr>'; }).join("") : '<tr><td colspan="4" class="muted">Liste vide : rien n\'est bloqué.</td></tr>') + "</tbody></table>";
    }
    return '<section class="card stack mod-words"><details data-w-open' + (S.wordsOpen ? " open" : "") + '><summary><h2>🚫 Mots interdits' + (w ? " (" + w.length + ")" : "") + "</h2></summary>" + body + "</details></section>";
  }
  var _vAdminW = vAdmin;
  vAdmin = function(){
    var h = _vAdminW.apply(this, arguments); if (role !== "admin" || !S.admin) return h;
    var at = h.indexOf('<section class="card stack mod-q">'); if (at < 0) return h + wordsHtml();
    var end = h.indexOf("</section>", at) + 10; return h.slice(0, end) + wordsHtml() + h.slice(end);
  };
  document.addEventListener("toggle", function(e){ var d = e.target; if (!d.matches || !d.matches("#main [data-w-open]") || d.open === S.wordsOpen) return;
    S.wordsOpen = d.open; if (d.open) S.words = null; soft(); }, true);
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("#main [data-w-dotest], #main [data-w-add], #main [data-w-doimport], #main [data-w-scan], #main [data-w-del]"); if (!b) return;
    var q = function(sel){ return document.querySelector("#main " + sel); }, done = function(msg){ return function(){ if (msg) toast(msg); S.words = null; S.wordsScan = null; wordsLoad(); }; };
    if (b.hasAttribute("data-w-dotest")) { var t = q("[data-w-test]").value; sb.rpc("sg_words_test", {p_text:t}).then(chk).then(function(r){ S.wordsTest = {q:t, r:r}; soft(); }, fail); return; }
    if (b.hasAttribute("data-w-add")) { var term = q("[data-w-term]").value.trim(); if (term.length < 2) { toast("Terme de 2 caractères au moins."); return; }
      sb.rpc("sg_word_set", {p_term:term, p_level:q("[data-w-level]").value, p_inside:q("[data-w-inside]").checked}).then(chk).then(done("Terme ajouté."), fail); return; }
    if (b.hasAttribute("data-w-doimport")) { var txt = q("[data-w-import]").value; if (!txt.trim()) return;
      sb.rpc("sg_words_import", {p_text:txt}).then(chk).then(function(n){ done(n + " terme(s) importé(s).")(); }, fail); return; }
    if (b.hasAttribute("data-w-scan")) { b.disabled = true; sb.rpc("sg_words_scan").then(chk).then(function(r){ S.wordsScan = r || []; soft(); }, fail); return; }
    if (b.dataset.wDel) { var x = (S.words || []).find(function(y){ return String(y.id) === b.dataset.wDel; }); if (!confirm("Retirer « " + (x ? x.term : "?") + " » de la liste ?")) return;
      sb.rpc("sg_word_del", {p_id:+b.dataset.wDel}).then(chk).then(done("Terme retiré."), fail); }
  });

  /* ---------- Visiteur sans compte (Martin, 19/12/2026) ----------
     Remplace l'écran « Connecte-toi » obligatoire du 02/12/2026 : beaucoup de personnes arrivées par un lien partagé
     abandonnaient devant. Le visiteur voit maintenant les sorties prévues (sans nom, photo ni point de RDV exact) et
     l'inscription est demandée au moment d'agir (« Je viens ! »), voir sports/visiteur.js.
     Pour ne pas montrer l'accueil « visiteur » à un membre pendant que sa session se charge, on regarde seulement si le
     jeton de session Supabase (sb-…-auth-token, déjà listé dans cookies.html) existe. Aucune donnée ni clé en plus. */
  function storedSession(){ try { for (var i = 0; i < localStorage.length; i++) if (/^sb-.+-auth-token$/.test(localStorage.key(i) || "")) return true; } catch(e) {} return false; }
  SG_LV.anon = function(){ return S.started ? !S.uid : !storedSession(); };

  /* ---------- Session ---------- */
  function setUser(user){
    var id = user ? user.id : null, changed = id !== S.uid || !S.started; S.started = true;
    S.user = user || null; S.uid = id;
    if (changed) { S.people.clear(); S.byKey.clear(); S.photoUrl = {}; S.photoPath = {}; S.admin = null; S.adminRdv = []; S.adminClubs = []; S.admMem = null; S.admMemOpen = false; S.admMemQ = ""; S.ready = false; S.lieuSet = false; reload(); }
    if (changed) { S.mfa = null; if (id) mfaRefresh(); }
  }
  /* Langue des e-mails de sécurité (confirmation, mot de passe oublié, changement d'e-mail, lien de connexion) :
     les modèles Supabase lisent user_metadata.lang ({{ .Data.lang }}) et n'affichent que cette langue.
     On la garde égale à la langue choisie sur le site (connexion, changement de langue, profil). */
  function mailLang(){
    var u = S.user, l = LANG;
    if (!u || !S.uid || !/^(fr|nl|en|de)$/.test(l) || (u.user_metadata || {}).lang === l || S.langSync === l) return;
    S.langSync = l;
    sb.auth.updateUser({data:{lang:l}}).then(function(r){ S.langSync = null; if (!r.error && r.data && r.data.user && S.uid === r.data.user.id) S.user = r.data.user; }, function(){ S.langSync = null; });
  }
  document.addEventListener("click", function(e){ if (e.target && e.target.closest && e.target.closest("[data-lang]")) setTimeout(mailLang, 0); });
  sb.auth.onAuthStateChange(function(ev, session){
    if (ev === "PASSWORD_RECOVERY") { S.recovery = true; setTimeout(newPasswordPanel, 0); }
    if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "INITIAL_SESSION" || ev === "USER_UPDATED" || ev === "MFA_CHALLENGE_VERIFIED") {
      setTimeout(function(){
        /* Double authentification active : tant que le code n'est pas donné, on reste comme déconnecté (la base ne montre rien non plus) */
        (session ? mfaNeeded() : Promise.resolve(false)).then(function(need){
          if (need) { setUser(null); var p = document.getElementById("sglegal"); if (!p || p.hidden || !(p.classList.contains("mf-ask") || p.classList.contains("np-panel"))) mfaAskPanel(); return; }
          var was = S.uid; setUser(session ? session.user : null); mailLang();
          if (ev === "SIGNED_IN" && !was && session) setTimeout(function(){ if (!needsOnboard()) toast(SG_A().hello(ME.prenom || "")); }, 600);
        });
      }, 0);
    }
  });
  /* Lien des e-mails de sécurité (supabase/emails, 21/12/2026) : https://sportsgroup.be/…#sg_th=<jeton>&sg_tt=<type>.
     Le lien reste sur notre domaine (Hotmail/Outlook se méfie des liens vers un autre domaine que l'expéditeur) et le jeton
     n'est vérifié qu'ici, en JavaScript : les robots anti-hameçonnage qui ouvrent les liens à l'avance ne le consomment plus.
     Marche dans n'importe quel navigateur. Le jeton quitte l'adresse tout de suite (ni historique, ni partage par erreur). */
  var TH_TYPES = {email:1, signup:1, invite:1, magiclink:1, email_change:1, recovery:1}, thLink = false;
  (function(){ try {
    var h = new URLSearchParams(location.hash.slice(1)), th = h.get("sg_th") || "", tt = h.get("sg_tt") || "";
    if (!th) return;
    thLink = true;
    var u = new URL(location.href); u.searchParams.delete("reset");
    history.replaceState(null, "", u.pathname + u.search);
    if (!/^[A-Za-z0-9_-]{8,200}$/.test(th) || !TH_TYPES[tt]) { setTimeout(function(){ SG_LOGIN(); var lp = document.getElementById("sglegal"); if (lp) SG_ERR(lp, LV("linkBad")); }, 300); return; }
    sb.auth.verifyOtp({token_hash:th, type:tt}).then(function(r){
      if (r.error || !r.data || !r.data.session) {
        /* Déjà utilisé (double clic) mais la session est là : rien à dire. Sinon : lien périmé ou déjà servi. */
        return sb.auth.getSession().then(function(s){ if (s.data.session) return; SG_LOGIN(); var lp = document.getElementById("sglegal"); if (lp) SG_ERR(lp, LV("linkBad")); });
      }
      if (tt !== "recovery") setTimeout(function(){ toast(tt === "email_change" ? LV("emailChanged") : LV("confirmedIn")); }, 700);
    }, function(){ SG_LOGIN(); var lp = document.getElementById("sglegal"); if (lp) SG_ERR(lp, LV("linkBad")); });
  } catch(e) {} })();
  /* Lien de confirmation ouvert dans un autre navigateur : l'adresse est confirmée, il suffit de se connecter */
  (function(){ if (thLink) return; try { var u = new URL(location.href), err = u.searchParams.get("error_description") || new URLSearchParams(location.hash.slice(1)).get("error_description");
    if (u.searchParams.get("code") || u.searchParams.get("reset") || err) setTimeout(function(){
      var reset = u.searchParams.get("reset") === "1";
      sb.auth.getSession().then(function(r){ if (!r.data.session) { SG_LOGIN(); var lp = document.getElementById("sglegal");
        var msg = err && /expired|invalid/i.test(err) ? LV("linkBad") : reset ? LV("resetOther") : LV("confirmed");
        if (lp && (err || reset)) SG_ERR(lp, msg); else toast(msg); } });
      u.searchParams.delete("code"); u.searchParams.delete("reset"); u.searchParams.delete("error"); u.searchParams.delete("error_code"); u.searchParams.delete("error_description");
      history.replaceState(null, "", u.pathname + u.search + (location.hash && !/error/.test(location.hash) ? location.hash : ""));
    }, 1500); } catch(e) {} })();

  /* ---------- Modifier un groupe, chef de file qui se retire, retards annoncés (CGU art. 5.2 bis) ----------
     Tant que personne n'a rejoint : tout se corrige. Ensuite : corrections jusqu'à 24 h avant (les membres voient ce qui a changé).
     Dans les 24 dernières heures : plus de jour, d'heure, de lieu ni d'allure. Le chef de file ne peut plus annuler un groupe rejoint :
     il se retire, le premier membre volontaire reprend le rôle, sinon chacun dit « je maintiens » (à 2 ou plus, la sortie a lieu). */
  var GET = {
  fr:{edit:"✏️ Modifier le groupe", editFree:"Personne n'a encore rejoint : tu peux tout corriger.",
    editSoon:"Des membres ont rejoint : ils verront ce qui a changé. Jusqu'à 24 h avant le départ, tu peux encore corriger le jour, l'heure, le lieu et l'allure.",
    editLocked:"Moins de 24 h avant le départ : le jour, l'heure, le point de rendez-vous et l'allure ne changent plus, les membres se sont organisés.",
    editCommune:"Pour changer de commune, annule le groupe tant que personne ne l'a rejoint et crées-en un autre.",
    fJour:"Jour", fHeure:"Heure", fRdv:"Point de rendez-vous", fAdr:"Adresse", fAllure:"Allure (km/h)", fDuree:"Durée (h)", fMax:"Places", fNom:"Nom du groupe",
    save:"Enregistrer", saved:"Groupe modifié.", savedN:"Groupe modifié. Les membres sont prévenus.", nothing:"Rien n'a changé.", bad:"Vérifie les valeurs.",
    fields:{jour:"jour", heure:"heure", lieu:"commune", rdv:"point de rendez-vous", allure:"allure", duree:"durée", deniv:"dénivelé", nerv:"ambiance", max:"places", nom:"nom", route:"parcours", support:"options"},
    chat:function(l){ return "✏️ Groupe modifié : " + l + "."; }, edited:function(d, l){ return "✏️ Modifié par le chef de file " + d + " : " + l + "."; },
    leave:"Me retirer du groupe", leaveAsk:"Te retirer du groupe ? Il continue sans toi : les membres sont prévenus et l'un d'eux peut reprendre le rôle de chef de file.",
    leaveAskLate:"Le départ est dans moins de 24 h. Si personne ne reprend le rôle de chef de file, tu perds 5 points de confiance. Te retirer quand même ?",
    left:"Tu t'es retiré. Le groupe est prévenu.", orphanT:"🚩 Le chef de file s'est retiré",
    orphanTxt:"Le groupe reste ouvert. Quelqu'un reprend le rôle ? Sinon, dites si vous maintenez : à 2 ou plus, la sortie a lieu.",
    take:"Je reprends le rôle de chef de file", taken:"Tu es le nouveau chef de file. Merci !", takenChat:"🙋 Je reprends le rôle de chef de file.", tooLate:"Quelqu'un a déjà repris le rôle.",
    keep:"Je maintiens", quit:"Je me retire", kept:"Noté : tu maintiens.", keepN:function(n){ return n + (n > 1 ? " maintiennent" : " maintient"); },
    happens:"La sortie a lieu : au moins 2 personnes maintiennent.", alt:"Ou rejoindre un groupe proche :", noAlt:"Pas d'autre groupe proche ce jour-là pour l'instant.",
    oldMe:"Tu t'es retiré de ce groupe.", orphanChip:"sans chef de file",
    lateT:"⏱ Prévenir d'un retard", lateHint:"Prévenir est toujours mieux. Les 2 premiers retards annoncés sur 90 jours ne comptent pas, ensuite -2 points chacun.",
    lateChat:function(m){ return "⏱ J'arrive avec " + m + " min de retard."; }, lateDone:function(m){ return "Le groupe sait que tu arrives avec " + m + " min de retard."; },
    nOrphan:function(g){ return "Le chef de file de <b>" + g + "</b> s'est retiré : reprends le rôle ou dis si tu maintiens."; },
    nEdited:function(g, l){ return "<b>" + g + "</b> a été modifié : " + l + "."; }, nLate:function(n, g, m){ return "<b>" + n + "</b> arrive avec " + m + " min de retard · " + g; },
    trustT:"Ponctualité et engagements", trustLeave:function(n){ return "Retraits de chef de file à moins de 24 h, sans repreneur : " + n + " (-5 points chacun)"; },
    trustLate:function(n){ return "Retards annoncés sur 90 jours : " + n + " (les 2 premiers ne comptent pas, puis -2 points chacun)"; },
    trustRule:"Comme les avis, ces points s'effacent : poids plein pendant 30 jours, moitié jusqu'à 90 jours."},
  nl:{edit:"✏️ Groep aanpassen", editFree:"Nog niemand heeft zich aangesloten: je kunt alles aanpassen.",
    editSoon:"Er hebben zich leden aangesloten: ze zien wat er veranderd is. Tot 24 uur voor de start kun je dag, uur, plaats en tempo nog aanpassen.",
    editLocked:"Minder dan 24 uur voor de start: dag, uur, verzamelpunt en tempo veranderen niet meer, de leden hebben zich georganiseerd.",
    editCommune:"Om van gemeente te veranderen: annuleer de groep zolang niemand zich heeft aangesloten en maak een nieuwe.",
    fJour:"Dag", fHeure:"Uur", fRdv:"Verzamelpunt", fAdr:"Adres", fAllure:"Tempo (km/u)", fDuree:"Duur (u)", fMax:"Plaatsen", fNom:"Naam van de groep",
    save:"Opslaan", saved:"Groep aangepast.", savedN:"Groep aangepast. De leden zijn verwittigd.", nothing:"Er is niets veranderd.", bad:"Controleer de waarden.",
    fields:{jour:"dag", heure:"uur", lieu:"gemeente", rdv:"verzamelpunt", allure:"tempo", duree:"duur", deniv:"hoogtemeters", nerv:"sfeer", max:"plaatsen", nom:"naam", route:"parcours", support:"opties"},
    chat:function(l){ return "✏️ Groep aangepast: " + l + "."; }, edited:function(d, l){ return "✏️ Aangepast door de kopman " + d + ": " + l + "."; },
    leave:"Me terugtrekken uit de groep", leaveAsk:"Je terugtrekken uit de groep? Ze gaat verder zonder jou: de leden worden verwittigd en een van hen kan kopman worden.",
    leaveAskLate:"De start is binnen 24 uur. Als niemand kopman wordt, verlies je 5 vertrouwenspunten. Toch terugtrekken?",
    left:"Je hebt je teruggetrokken. De groep is verwittigd.", orphanT:"🚩 De kopman heeft zich teruggetrokken",
    orphanTxt:"De groep blijft open. Wordt iemand kopman? Zo niet, zeg of je blijft: met 2 of meer gaat de rit door.",
    take:"Ik word kopman", taken:"Jij bent de nieuwe kopman. Bedankt!", takenChat:"🙋 Ik neem de rol van kopman over.", tooLate:"Iemand anders is al kopman geworden.",
    keep:"Ik blijf", quit:"Ik trek me terug", kept:"Genoteerd: je blijft.", keepN:function(n){ return n + (n > 1 ? " blijven" : " blijft"); },
    happens:"De rit gaat door: minstens 2 mensen blijven.", alt:"Of sluit je aan bij een groep in de buurt:", noAlt:"Voorlopig geen andere groep in de buurt die dag.",
    oldMe:"Je hebt je uit deze groep teruggetrokken.", orphanChip:"zonder kopman",
    lateT:"⏱ Laten weten dat je later bent", lateHint:"Verwittigen is altijd beter. De eerste 2 gemelde vertragingen op 90 dagen tellen niet, daarna -2 punten per keer.",
    lateChat:function(m){ return "⏱ Ik ben " + m + " min later."; }, lateDone:function(m){ return "De groep weet dat je " + m + " min later bent."; },
    nOrphan:function(g){ return "De kopman van <b>" + g + "</b> heeft zich teruggetrokken: word kopman of zeg of je blijft."; },
    nEdited:function(g, l){ return "<b>" + g + "</b> is aangepast: " + l + "."; }, nLate:function(n, g, m){ return "<b>" + n + "</b> is " + m + " min later · " + g; },
    trustT:"Stiptheid en afspraken", trustLeave:function(n){ return "Als kopman teruggetrokken binnen 24 uur, zonder overname: " + n + " (-5 punten per keer)"; },
    trustLate:function(n){ return "Gemelde vertragingen op 90 dagen: " + n + " (de eerste 2 tellen niet, daarna -2 punten per keer)"; },
    trustRule:"Net als de beoordelingen verdwijnen deze punten: volle weging 30 dagen, de helft tot 90 dagen."},
  en:{edit:"✏️ Edit the group", editFree:"Nobody has joined yet: you can change everything.",
    editSoon:"Members have joined: they will see what changed. Up to 24 h before the start you can still change the day, time, place and pace.",
    editLocked:"Less than 24 h before the start: the day, time, meeting point and pace can no longer change, members have made plans.",
    editCommune:"To change the town, cancel the group while nobody has joined and create a new one.",
    fJour:"Day", fHeure:"Time", fRdv:"Meeting point", fAdr:"Address", fAllure:"Pace (km/h)", fDuree:"Duration (h)", fMax:"Places", fNom:"Group name",
    save:"Save", saved:"Group updated.", savedN:"Group updated. Members have been told.", nothing:"Nothing changed.", bad:"Check the values.",
    fields:{jour:"day", heure:"time", lieu:"town", rdv:"meeting point", allure:"pace", duree:"duration", deniv:"climbing", nerv:"mood", max:"places", nom:"name", route:"route", support:"options"},
    chat:function(l){ return "✏️ Group updated: " + l + "."; }, edited:function(d, l){ return "✏️ Changed by the ride leader " + d + ": " + l + "."; },
    leave:"Step down from the group", leaveAsk:"Step down from the group? It goes on without you: members are told and one of them can take over as ride leader.",
    leaveAskLate:"The start is less than 24 h away. If nobody takes over as ride leader, you lose 5 trust points. Step down anyway?",
    left:"You stepped down. The group has been told.", orphanT:"🚩 The ride leader stepped down",
    orphanTxt:"The group stays open. Will someone take over? If not, say whether you're still in: with 2 or more, the ride goes ahead.",
    take:"I'll take over as ride leader", taken:"You're the new ride leader. Thanks!", takenChat:"🙋 I'm taking over as ride leader.", tooLate:"Someone already took over.",
    keep:"I'm still in", quit:"I'm out", kept:"Noted: you're still in.", keepN:function(n){ return n + " still in"; },
    happens:"The ride goes ahead: at least 2 people are still in.", alt:"Or join a nearby group:", noAlt:"No other nearby group that day for now.",
    oldMe:"You stepped down from this group.", orphanChip:"no ride leader",
    lateT:"⏱ Say you'll be late", lateHint:"Telling the group is always better. The first 2 announced delays in 90 days don't count, then -2 points each.",
    lateChat:function(m){ return "⏱ I'll be " + m + " min late."; }, lateDone:function(m){ return "The group knows you'll be " + m + " min late."; },
    nOrphan:function(g){ return "The ride leader of <b>" + g + "</b> stepped down: take over or say whether you're still in."; },
    nEdited:function(g, l){ return "<b>" + g + "</b> was changed: " + l + "."; }, nLate:function(n, g, m){ return "<b>" + n + "</b> will be " + m + " min late · " + g; },
    trustT:"Punctuality and commitments", trustLeave:function(n){ return "Stepped down as ride leader less than 24 h before, nobody took over: " + n + " (-5 points each)"; },
    trustLate:function(n){ return "Announced delays in 90 days: " + n + " (the first 2 don't count, then -2 points each)"; },
    trustRule:"Like reviews, these points fade: full weight for 30 days, half until 90 days."},
  de:{edit:"✏️ Gruppe bearbeiten", editFree:"Noch niemand ist beigetreten: du kannst alles ändern.",
    editSoon:"Mitglieder sind beigetreten: sie sehen, was sich geändert hat. Bis 24 Std. vor dem Start kannst du Tag, Uhrzeit, Ort und Tempo noch ändern.",
    editLocked:"Weniger als 24 Std. vor dem Start: Tag, Uhrzeit, Treffpunkt und Tempo ändern sich nicht mehr, die Mitglieder haben sich darauf eingestellt.",
    editCommune:"Um die Gemeinde zu ändern, sage die Gruppe ab, solange niemand beigetreten ist, und erstelle eine neue.",
    fJour:"Tag", fHeure:"Uhrzeit", fRdv:"Treffpunkt", fAdr:"Adresse", fAllure:"Tempo (km/h)", fDuree:"Dauer (Std.)", fMax:"Plätze", fNom:"Name der Gruppe",
    save:"Speichern", saved:"Gruppe geändert.", savedN:"Gruppe geändert. Die Mitglieder sind informiert.", nothing:"Nichts geändert.", bad:"Prüfe die Werte.",
    fields:{jour:"Tag", heure:"Uhrzeit", lieu:"Gemeinde", rdv:"Treffpunkt", allure:"Tempo", duree:"Dauer", deniv:"Höhenmeter", nerv:"Stimmung", max:"Plätze", nom:"Name", route:"Strecke", support:"Optionen"},
    chat:function(l){ return "✏️ Gruppe geändert: " + l + "."; }, edited:function(d, l){ return "✏️ Vom Gruppenleiter geändert " + d + ": " + l + "."; },
    leave:"Mich aus der Gruppe zurückziehen", leaveAsk:"Dich aus der Gruppe zurückziehen? Sie geht ohne dich weiter: die Mitglieder werden informiert und eines von ihnen kann die Leitung übernehmen.",
    leaveAskLate:"Der Start ist in weniger als 24 Std. Wenn niemand die Leitung übernimmt, verlierst du 5 Vertrauenspunkte. Trotzdem zurückziehen?",
    left:"Du hast dich zurückgezogen. Die Gruppe ist informiert.", orphanT:"🚩 Der Gruppenleiter hat sich zurückgezogen",
    orphanTxt:"Die Gruppe bleibt offen. Übernimmt jemand die Leitung? Sonst sagt, ob ihr dabei bleibt: ab 2 Personen findet die Ausfahrt statt.",
    take:"Ich übernehme die Leitung", taken:"Du bist der neue Gruppenleiter. Danke!", takenChat:"🙋 Ich übernehme die Leitung.", tooLate:"Jemand hat die Leitung schon übernommen.",
    keep:"Ich bleibe dabei", quit:"Ich ziehe mich zurück", kept:"Notiert: du bleibst dabei.", keepN:function(n){ return n + " bleiben dabei"; },
    happens:"Die Ausfahrt findet statt: mindestens 2 Personen bleiben dabei.", alt:"Oder einer Gruppe in der Nähe beitreten:", noAlt:"Im Moment keine andere Gruppe in der Nähe an diesem Tag.",
    oldMe:"Du hast dich aus dieser Gruppe zurückgezogen.", orphanChip:"ohne Gruppenleiter",
    lateT:"⏱ Verspätung melden", lateHint:"Bescheid geben ist immer besser. Die ersten 2 gemeldeten Verspätungen in 90 Tagen zählen nicht, danach je -2 Punkte.",
    lateChat:function(m){ return "⏱ Ich komme " + m + " Min. später."; }, lateDone:function(m){ return "Die Gruppe weiß, dass du " + m + " Min. später kommst."; },
    nOrphan:function(g){ return "Der Gruppenleiter von <b>" + g + "</b> hat sich zurückgezogen: übernimm die Leitung oder sag, ob du dabei bleibst."; },
    nEdited:function(g, l){ return "<b>" + g + "</b> wurde geändert: " + l + "."; }, nLate:function(n, g, m){ return "<b>" + n + "</b> kommt " + m + " Min. später · " + g; },
    trustT:"Pünktlichkeit und Zusagen", trustLeave:function(n){ return "Als Gruppenleiter weniger als 24 Std. vorher zurückgezogen, ohne Übernahme: " + n + " (je -5 Punkte)"; },
    trustLate:function(n){ return "Gemeldete Verspätungen in 90 Tagen: " + n + " (die ersten 2 zählen nicht, danach je -2 Punkte)"; },
    trustRule:"Wie die Bewertungen verblassen diese Punkte: volles Gewicht 30 Tage, halbes bis 90 Tage."}
  };
  function GE(k){ var t = GET[LANG] || GET.fr; return t[k] != null ? t[k] : GET.fr[k]; }
  var LATE_MIN = [5, 10, 15, 30];
  function geStart(g){ return atMine(g.jour, g.heure).getTime(); }
  function geLocked(g){ return g.membres.length > 0 && geStart(g) - Date.now() < 24 * 3600e3; }
  function geFields(list){ var F = GE("fields"); return (list || []).map(function(f){ return F[f] || f; }).join(", "); }
  function geAlt(g){
    return GROUPES.filter(function(x){ return x.id !== g.id && !x.orphan && x.jour === g.jour && !!isVirt(x) === !!isVirt(g) && !joined.has(x.id) && nbMembres(x) < x.max && !hasBlocked(x)
        && Math.abs(mins(x.heure) - mins(g.heure)) <= 120 && (isVirt(g) || distKm(x.lieu, g.lieu) <= 30) && geStart(x) > Date.now(); })
      .sort(function(a, b){ return (distKm(a.lieu, g.lieu) - distKm(b.lieu, g.lieu)) || (Math.abs(mins(a.heure) - mins(g.heure)) - Math.abs(mins(b.heure) - mins(g.heure))); }).slice(0, 2);
  }
  /* Parcours modifiable après publication : ajouter, changer ou retirer le .gpx ou le lien */
  function geRouteOk(g){ return rtSportHasRoute() && !isVirt(g); }
  function geRt(g){ if (!S.geRt || S.geRt.id !== g.id) S.geRt = {id:g.id, route:g.route ? JSON.parse(JSON.stringify(g.route)) : null}; return S.geRt; }
  function geRouteVal(r){ return r && (r.pts || r.url || r.km) ? r : null; }
  function geEditHtml(g){
    var lock = geLocked(g), dis = lock ? " disabled" : "", n = g.membres.length;
    var inp = function(lab, k, type, val, extra){ return '<label>' + lab + '<input data-ge="' + k + '" type="' + type + '" value="' + esc(val == null ? "" : val) + '"' + (extra || "") + "></label>"; };
    return '<details class="card stack ge-edit"' + (S.geOpen === g.id ? " open" : "") + ' data-ge-box><summary>' + GE("edit") + "</summary>" +
      '<p class="hint">' + (lock ? GE("editLocked") : n ? GE("editSoon") : GE("editFree")) + "</p>" +
      '<div class="ge-grid">' +
      inp(GE("fJour"), "jour", "date", g.jourL || g.jour, ' min="' + SG_WALL(new Date(), g.tz || SG_MYTZ).jour + '" max="' + addIso(TODAY, 30) + '"' + dis) +
      inp(GE("fHeure"), "heure", "time", g.heureL || g.heure, dis) +
      (g.heureL && g.heureL !== g.heure ? '<p class="hint">🕒 ' + esc(SG_MO("tz")(lieu(g.lieu), g.heure)) + "</p>" : "") +
      (isVirt(g) ? "" : inp(GE("fRdv"), "rdv", "text", g.rdv, ' maxlength="120"' + dis) + inp(GE("fAdr"), "adr", "text", g.adr, ' maxlength="160"' + dis)) +
      inp(GE("fAllure"), "allure", "number", g.allure, ' min="1" max="60" step="0.5"' + dis) +
      inp(GE("fDuree"), "duree", "number", g.duree, ' min="0.25" max="12" step="0.25"' + dis) +
      inp(GE("fMax"), "max", "number", g.max, ' min="' + Math.max(2, n + 1) + '" max="' + (g.event_id ? 49 : 50) + '" step="1"') +
      inp(GE("fNom"), "nom", "text", typeof g.nom === "string" ? g.nom : "", ' maxlength="80"') +
      '</div>' + (n ? "" : '<p class="hint">' + GE("editCommune") + "</p>") + (geRouteOk(g) ? routeBoxHtml(geRt(g)) : "") +
      '<div class="row"><button type="button" class="btn btn-main" data-ge-save>' + GE("save") + "</button></div></details>";
  }
  function geOrphanHtml(g){
    var n = g.keep.length, me = g.keep.indexOf(S.uid) >= 0, alt = geAlt(g);
    return '<section class="card stack ge-orphan"><h2>' + GE("orphanT") + '</h2><p>' + GE("orphanTxt") + "</p>" +
      '<button type="button" class="btn btn-main" data-ge-take>' + GE("take") + "</button>" +
      '<div class="row ge-vote"><button type="button" class="btn ' + (me ? "btn-main" : "btn-ghost") + '" data-ge-keep' + (me ? ' aria-pressed="true" disabled' : "") + ">" + (me ? "✓ " : "") + GE("keep") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-ge-quit>' + GE("quit") + '</button><span class="muted num">' + esc(GE("keepN")(n)) + "</span></div>" +
      (n >= 2 ? '<p class="hint ge-ok">✓ ' + GE("happens") + "</p>" : "") +
      '<p class="muted ge-alt-t">' + (alt.length ? GE("alt") : GE("noAlt")) + "</p>" +
      alt.map(function(x){ return '<a class="kv frow" href="#groupe-' + x.id + '"><span><b>' + esc(gname(x)) + '</b></span><span class="num">' + esc(lieu(x.lieu)) + " · " + x.heure + " · " + x.allure + " " + T("kmh") + "</span></a>"; }).join("") +
      "</section>";
  }
  function geLateHtml(g){
    var t = Date.now(), st = geStart(g);
    var others = g.late.filter(function(k){ return k.user_id !== S.uid; }).map(function(k){ return '<p class="ge-late-of">⏱ ' + esc(msgName(k.user_id)) + " : +" + k.minutes + " min</p>"; }).join("");
    if (t < st - 3 * 3600e3 || t > st + 30 * 60e3) return others ? '<section class="card stack ge-late">' + others + "</section>" : "";
    var mine = g.late.filter(function(k){ return k.user_id === S.uid; })[0];
    return '<section class="card stack ge-late"><h2>' + GE("lateT") + "</h2>" +
      (mine ? '<p class="hint">✓ ' + esc(GE("lateDone")(mine.minutes)) + "</p>"
            : '<div class="row ge-late-btns">' + LATE_MIN.map(function(m){ return '<button type="button" class="btn btn-ghost" data-ge-late="' + m + '">+' + m + " min</button>"; }).join("") + "</div>" +
              '<p class="hint">' + GE("lateHint") + "</p>") + others + "</section>";
  }
  var _vGroupeGe = vGroupe;
  vGroupe = function(id){
    var h = _vGroupeGe.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g || !g.live || !S.uid) return h;
    var add = "", isIn = joined.has(g.id), future = geStart(g) > Date.now();
    if (g.orphan) h = h.split(' <span class="tag">' + T("starter") + "</span>").join("");
    if (g.editedAt && !g.leaderMe && isIn && g.editFields.length)
      add += '<p class="hint ge-edited">' + esc(GE("edited")(fmtDate(String(g.editedAt).slice(0, 10), {day:"numeric", month:"long"}), geFields(g.editFields))) + "</p>";
    if (g.orphan && isIn && future) add += geOrphanHtml(g);
    if (g.orphan && !isIn && g.oldLeader === S.uid) add += '<p class="hint">' + GE("oldMe") + "</p>";
    if (isIn && !g.orphan) add += geLateHtml(g);
    if (g.leaderMe && isIn && future) add += geEditHtml(g);
    if (!add) return h;
    var at = h.indexOf('<div class="lv-acts">'); if (at < 0) at = h.indexOf('<section class="card stack">');
    return at >= 0 ? h.slice(0, at) + add + h.slice(at) : h + add;
  };
  var _rideTileGe = rideTile;
  rideTile = function(g){
    var h = _rideTileGe.apply(this, arguments);
    if (!g.orphan) return h;
    var at = h.indexOf('<div class="chips">'); if (at < 0) return h;
    var end = h.indexOf("</div>", at); return h.slice(0, end) + '<span class="chip ge-chip">🚩 ' + esc(GE("orphanChip")) + "</span>" + h.slice(end);
  };
  var _nitGe = SG_NITEMS;
  SG_NITEMS = function(){
    var out = _nitGe.apply(this, arguments); if (!S.uid) return out;
    GROUPES.filter(function(g){ return joined.has(g.id) && g.live; }).forEach(function(g){
      if (g.orphan && geStart(g) > Date.now()) out.unshift({id:"o-" + g.id + "-" + g.oldLeader, ic:"slot", html:GE("nOrphan")(esc(gname(g))), go:"groupe-" + g.id, ago:""});
      if (g.editedAt && !g.leaderMe && g.editFields.length && geStart(g) > Date.now())
        out.unshift({id:"e-" + g.id + "-" + g.editedAt, ic:"slot", html:GE("nEdited")(esc(gname(g)), esc(geFields(g.editFields))), go:"groupe-" + g.id, ago:""});
      g.late.forEach(function(k){ if (k.user_id !== S.uid && Date.now() < geStart(g) + 3600e3)
        out.unshift({id:"l-" + g.id + "-" + k.user_id, ic:"slot", html:GE("nLate")(esc(msgName(k.user_id)), esc(gname(g)), k.minutes), go:"groupe-" + g.id, ago:""}); });
    });
    return out;
  };
  var _vConfGe = vConfiance;
  vConfiance = function(){
    var h = _vConfGe.apply(this, arguments); if (!S.uid) return h;
    var card = '<section class="card stack ge-trust"><h2>' + GE("trustT") + '</h2><p class="num">' + esc(GE("trustLeave")(TRUST.lateLeave || 0)) + '</p><p class="num">' + esc(GE("trustLate")(TRUST.lateArr || 0)) +
      '</p><p class="muted" style="font-size:13.5px">' + GE("trustRule") + "</p></section>";
    var at = h.lastIndexOf('<section class="card stack">'); return at >= 0 ? h.slice(0, at) + card + h.slice(at) : h + card;
  };
  function geChat(id, body){ return sb.from("messages").insert({ride_id:id, user_id:S.uid, body:body}).then(chk); }
  var _bindGe = bind;
  bind = function(h){
    _bindGe.apply(this, arguments);
    if (h.indexOf("groupe-") !== 0) return;
    var id = h.slice(7), g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return;
    var q = function(s){ return document.querySelector("#main " + s); };
    var box = q("[data-ge-box]");
    if (box) {
      box.addEventListener("toggle", function(){ S.geOpen = box.open ? id : null; });
      if (geRouteOk(g)) bindRouteBox(box, geRt(g), g.lat != null && g.lng != null ? [+g.lat, +g.lng] : null);
      rebind(box.querySelector("[data-ge-save]"), function(){
        var v = function(k){ var i = box.querySelector('[data-ge="' + k + '"]'); return i ? i.value.trim() : null; };
        var lock = geLocked(g), patch = {}, num = function(x){ return parseFloat(String(x).replace(",", ".")); };
        var want = {nom:v("nom"), max:parseInt(v("max"), 10)};
        if (!lock) { want.jour = v("jour"); want.heure = v("heure"); want.allure = num(v("allure")); want.duree = num(v("duree")); if (!isVirt(g)) { want.rdv = v("rdv"); want.adr = v("adr"); } }
        if (!isFinite(want.max) || want.max < Math.max(2, g.membres.length + 1) || want.max > 50 || (want.allure != null && !(want.allure >= 1 && want.allure <= 60))
            || (want.duree != null && !(want.duree >= 0.25 && want.duree <= 12 && want.duree * 4 === Math.round(want.duree * 4))) || (want.jour != null && !/^\d{4}-\d{2}-\d{2}$/.test(want.jour)) || (want.heure != null && !/^\d{2}:\d{2}$/.test(want.heure))) { toast(GE("bad")); return; }
        var cur = {nom:typeof g.nom === "string" ? g.nom : "", max:g.max, jour:g.jourL || g.jour, heure:g.heureL || g.heure, allure:g.allure, duree:g.duree, rdv:g.rdv, adr:g.adr};
        Object.keys(want).forEach(function(k){ if (want[k] != null && want[k] !== cur[k]) patch[k] = want[k]; });
        if (geRouteOk(g)) { var nr = geRouteVal(geRt(g).route); if (JSON.stringify(nr) !== JSON.stringify(g.route || null)) { patch.route = nr; if (nr && nr.dplus && !lock) patch.deniv = Math.round(nr.dplus); } }
        if (!Object.keys(patch).length) { toast(GE("nothing")); return; }
        if (patch.rdv != null || patch.adr != null) { patch.lat = null; patch.lng = null; }
        var list = geFields(Object.keys(patch).filter(function(k){ return k !== "adr" && k !== "lat" && k !== "lng"; }).concat(patch.adr != null && patch.rdv == null ? ["rdv"] : []));
        sb.from("rides").update(patch).eq("id", id).then(chk).then(function(){
          S.geOpen = null; S.geRt = null; toast(g.membres.length ? GE("savedN") : GE("saved"));
          return g.membres.length ? geChat(id, GE("chat")(list)).catch(function(){}) : null;
        }).then(reload, fail);
      });
    }
    rebind(q("[data-ge-take]"), function(){
      sb.rpc("sg_take_lead", {p_ride:id}).then(chk).then(function(ok){
        if (!ok) { toast(GE("tooLate")); return reload(); }
        toast(GE("taken")); return geChat(id, GE("takenChat")).catch(function(){}).then(reload);
      }, fail);
    });
    rebind(q("[data-ge-keep]"), function(){ sb.from("ride_keep").insert({ride_id:id, user_id:S.uid}).then(chk).then(function(){ toast(GE("kept")); return reload(); }, fail); });
    rebind(q("[data-ge-quit]"), function(){ joined.delete(id); toast(LV("left")); rerender(); });
    document.querySelectorAll("#main [data-ge-late]").forEach(function(b){ rebind(b, function(){
      var m = +b.dataset.geLate;
      sb.from("ride_late").insert({ride_id:id, user_id:S.uid, minutes:m}).then(chk).then(function(){ toast(GE("lateDone")(m)); return geChat(id, GE("lateChat")(m)).catch(function(){}); }).then(reload, fail);
    }); });
  };

  /* ---------- Volet « Inviter des amis » : à la création (sur invitation) et sur la fiche du groupe (chef de file) ----------
     Amis = favoris réciproques (sg_my_friends), puis mes favoris, puis les membres déjà croisés. Jamais les personnes évitées. */
  var IVT = {
  fr:{lab:"Invite tes amis", t:"✉ Inviter des amis", friends:"Mes amis (favoris réciproques)", favs:"Mes favoris", met:"Déjà croisés en sortie", search:"Chercher un prénom",
    empty:"Personne à inviter pour l'instant : ajoute des favoris (★) dans tes groupes.", find:"Voir mes amis", send:"Envoyer les invitations", none:"Coche au moins une personne.",
    sent:function(n){ return n > 1 ? n + " invitations envoyées." : "Invitation envoyée."; }, hintPriv:"Seuls les invités voient ce groupe.", hintPub:"Ils reçoivent une notification avec le lien du groupe.",
    already:function(n){ return n + " déjà invité" + (n > 1 ? "s" : ""); }, nInv:function(who, g){ return "<b>" + who + "</b> t'invite à <b>" + g + "</b>"; }},
  nl:{lab:"Nodig je vrienden uit", t:"✉ Vrienden uitnodigen", friends:"Mijn vrienden (wederzijdse favorieten)", favs:"Mijn favorieten", met:"Al eens samen gereden", search:"Zoek een voornaam",
    empty:"Nog niemand om uit te nodigen: voeg favorieten (★) toe in je groepen.", find:"Mijn vrienden bekijken", send:"Uitnodigingen versturen", none:"Vink minstens één persoon aan.",
    sent:function(n){ return n > 1 ? n + " uitnodigingen verstuurd." : "Uitnodiging verstuurd."; }, hintPriv:"Alleen genodigden zien deze groep.", hintPub:"Ze krijgen een melding met de link naar de groep.",
    already:function(n){ return n + " al uitgenodigd"; }, nInv:function(who, g){ return "<b>" + who + "</b> nodigt je uit voor <b>" + g + "</b>"; }},
  en:{lab:"Invite your friends", t:"✉ Invite friends", friends:"My friends (mutual favourites)", favs:"My favourites", met:"Met on a ride", search:"Search a first name",
    empty:"Nobody to invite yet: add favourites (★) in your groups.", find:"See my friends", send:"Send invitations", none:"Tick at least one person.",
    sent:function(n){ return n > 1 ? n + " invitations sent." : "Invitation sent."; }, hintPriv:"Only guests see this group.", hintPub:"They get a notification with the link to the group.",
    already:function(n){ return n + " already invited"; }, nInv:function(who, g){ return "<b>" + who + "</b> invites you to <b>" + g + "</b>"; }},
  de:{lab:"Lade deine Freunde ein", t:"✉ Freunde einladen", friends:"Meine Freunde (gegenseitige Favoriten)", favs:"Meine Favoriten", met:"Schon zusammen gefahren", search:"Vornamen suchen",
    empty:"Noch niemand zum Einladen: füge in deinen Gruppen Favoriten (★) hinzu.", find:"Meine Freunde ansehen", send:"Einladungen senden", none:"Wähle mindestens eine Person.",
    sent:function(n){ return n > 1 ? n + " Einladungen gesendet." : "Einladung gesendet."; }, hintPriv:"Nur Eingeladene sehen diese Gruppe.", hintPub:"Sie erhalten eine Benachrichtigung mit dem Link zur Gruppe.",
    already:function(n){ return n + " schon eingeladen"; }, nInv:function(who, g){ return "<b>" + who + "</b> lädt dich zu <b>" + g + "</b> ein"; }}
  };
  function IV(k){ var t = IVT[LANG] || IVT.fr; return t[k] != null ? t[k] : IVT.fr[k]; }
  function ivGroups(excl){
    var out = {friends:[], favs:[], met:[]}, seen = new Set();
    var add = function(id, kind){ if (!id || id === S.uid || seen.has(id) || (excl && excl.has(id))) return; var p = S.people.get(id); if (!p || blocked.has(p.key)) return; seen.add(id); out[kind].push(p); };
    favs.forEach(function(_, k){ var id = idOfKey(k); if (S.friends.has(id)) add(id, "friends"); });
    favs.forEach(function(_, k){ add(idOfKey(k), "favs"); });
    S.past.concat(GROUPES.filter(function(g){ return joined.has(g.id); })).forEach(function(g){ g.membres.forEach(function(m){ add(m[4], "met"); }); });
    var byName = function(a, b){ return String(a.key).localeCompare(String(b.key)); };
    out.friends.sort(byName); out.favs.sort(byName); out.met.sort(byName);
    return out;
  }
  function ivListHtml(attr, chosen, excl){
    var G = ivGroups(excl), n = G.friends.length + G.favs.length + G.met.length;
    if (!n) return '<p class="muted iv-empty">' + IV("empty") + ' <a href="#cyclos">' + IV("find") + " →</a></p>";
    var sec = function(t, arr, star){ return arr.length ? '<p class="iv-h">' + t + "</p>" + arr.map(function(p){ var idq = "iv" + attr.length + "-" + String(p.id).slice(0, 8);
      return '<label class="check iv-row" for="' + idq + '"><input type="checkbox" id="' + idq + '" ' + attr + '="' + esc(p.key) + '"' + (chosen.indexOf(p.key) >= 0 ? " checked" : "") + "><span>" + esc(p.key) +
        (star ? ' <span class="iv-star">' + star + "</span>" : "") + "</span></label>"; }).join("") : ""; };
    return (n > 8 ? '<input type="search" class="iv-q" aria-label="' + esc(IV("search")) + '" placeholder="' + esc(IV("search")) + '">' : "") +
      '<div class="iv-list">' + sec(IV("friends"), G.friends, "★★") + sec(IV("favs"), G.favs, "★") + sec(IV("met"), G.met, "") + "</div>";
  }
  function ivSearch(root){ var qi = root && root.querySelector(".iv-q"); if (!qi) return;
    qi.addEventListener("input", function(){ var v = qi.value.trim().toLowerCase(); root.querySelectorAll(".iv-row").forEach(function(r){ r.hidden = !!v && r.textContent.toLowerCase().indexOf(v) < 0; }); }); }
  var _vGroupeIv = vGroupe;
  vGroupe = function(id){
    var h = _vGroupeIv.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g || !g.live || !S.uid || !g.leaderMe || !joined.has(g.id) || g.event_id || atMine(g.jour, g.heure) <= Date.now()) return h;
    var excl = new Set((g.invIds || []).concat(g.membres.map(function(m){ return m[4]; })));
    var card = '<details class="card stack iv-card"' + (S.ivOpen === g.id ? " open" : "") + ' data-iv-box><summary>' + IV("t") + ((g.invIds || []).length ? ' <small class="muted">· ' + esc(IV("already")(g.invIds.length)) + "</small>" : "") + "</summary>" +
      '<p class="hint">' + (g.vis === 1 ? IV("hintPriv") : IV("hintPub")) + "</p>" + ivListHtml("data-iv", [], excl) +
      '<div class="row"><button type="button" class="btn btn-main" data-iv-send>' + IV("send") + "</button></div></details>";
    var at = h.indexOf('<div class="lv-acts">'); if (at < 0) at = h.indexOf('<section class="card stack">');
    return at >= 0 ? h.slice(0, at) + card + h.slice(at) : h + card;
  };
  var _nitIv = SG_NITEMS;
  SG_NITEMS = function(){
    var out = _nitIv.apply(this, arguments); if (!S.uid) return out;
    GROUPES.filter(function(g){ return g.invitedMe && !joined.has(g.id) && atMine(g.jour, g.heure) > Date.now(); }).forEach(function(g){
      var p = S.people.get(g.orphan ? null : g.leader);
      out.unshift({id:"i-" + g.id, ic:"slot", html:IV("nInv")(esc(p ? p.key : "?"), esc(gname(g))), go:"groupe-" + g.id, ago:""}); });
    return out;
  };
  var _bindIv = bind;
  bind = function(h){
    _bindIv.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    if (h === "publier" && S.uid) {
      var ib = q("#inv-box");
      if (ib && !ib.dataset.live) {
        ib.dataset.live = "1"; ib.classList.add("iv-box");
        ib.innerHTML = '<small class="muted">' + IV("lab") + "</small>" + ivListHtml("data-inv", (typeof leadForm !== "undefined" && leadForm.inv) || [], null) + '<span class="hint">' + T("invSub") + "</span>";
        ivSearch(ib);
      }
    }
    if (h.indexOf("groupe-") === 0) {
      var box = q("[data-iv-box]"); if (!box) return;
      var id = h.slice(7);
      box.addEventListener("toggle", function(){ S.ivOpen = box.open ? id : null; });
      ivSearch(box);
      rebind(box.querySelector("[data-iv-send]"), function(){
        var ids = Array.prototype.map.call(box.querySelectorAll("[data-iv]:checked"), function(c){ return idOfKey(c.dataset.iv); }).filter(Boolean);
        if (!ids.length) { toast(IV("none")); return; }
        sb.from("ride_invites").insert(ids.map(function(u){ return {ride_id:id, user_id:u}; })).then(chk).then(function(){ S.ivOpen = null; toast(IV("sent")(ids.length)); return reload(); }, fail);
      });
    }
  };

  /* ---------- Regrouper sans chef de file et appel aux chefs de file volontaires (02/12/2026) ----------
     Deux leviers ÉTEINTS par défaut, allumés par l'équipe dans l'espace Admin (app_settings « matching ») selon les chiffres :
     • auto_groups : dans Ma semaine, « Je roule avec eux » forme un groupe sans chef de file (sg_form_open). Tant que
       personne n'a pris le rôle, la fiche et l'étiquette montrent « Je veux être chef de file et proposer le parcours ».
       Les cyclos dispos sur ce créneau reçoivent une notification « Un groupe se forme… ».
     • leader_calls : qui a déjà mené un groupe voit « N cyclos dispos sans groupe près de chez toi » (sg_lead_calls),
       avec « Lancer le groupe » et « Ne plus me proposer » (réglage leadCall, retirable dans Mon profil). */
  var RGT = {
  fr:{opened:"Groupe formé avec les cyclos dispos comme toi. Personne n'est encore chef de file : tu peux te proposer.", joined:"Tu rejoins le groupe qui se forme sur ce créneau.",
    wait:"Pas encore assez de cyclos dispos et compatibles sur ce créneau. On garde ta dispo : le groupe se formera dès qu'ils seront 3.", off:"Le regroupement automatique n'est pas actif pour l'instant.",
    openT:"🤝 Groupe formé par le site, sans chef de file pour l'instant", openTxt:"Vous êtes dispos au même moment, près les uns des autres et à une allure proche. Quelqu'un veut mener le groupe et proposer le parcours ? Sinon, dites si vous maintenez : à 2 ou plus, la sortie a lieu.",
    take:"Je veux être chef de file et proposer le parcours", joinLead:"🙋 Je veux être chef de file et proposer le parcours", joinLeadHint:"Tu rejoins le groupe et tu en deviens le chef de file : tu fixes le point de départ et l'heure exacte, et tu partages ton parcours dans la discussion.",
    leadT:"Personne ne mène encore ce groupe", taken:"Tu es chef de file. Précise le point de départ et l'heure, et partage ton parcours dans la discussion.", chip:"chef de file recherché",
    nOpen:function(d, s, n){ return "Un groupe se forme <b>" + d + " " + s + "</b> avec " + n + " cyclo" + (n > 1 ? "s" : "") + " dispo" + (n > 1 ? "s" : "") + " comme toi. Tu roules avec eux ?"; },
    nOpenIn:function(g){ return "<b>" + g + "</b> n'a pas encore de chef de file : tu veux mener le groupe et proposer le parcours ?"; },
    nCall:function(n, d, s){ return "<b>" + n + " cyclos</b> sont dispos <b>" + d + " " + s + "</b> près de chez toi, sans groupe. Tu lances le groupe ?"; },
    callT:"🙋 Des cyclos attendent un chef de file", callLine:function(d, s, n){ return d + " " + s + " : " + n + " cyclos dispos sans groupe près de chez toi"; },
    callGo:"Lancer le groupe", callStop:"Ne plus me proposer", callWhy:"Tu vois ceci parce que tu as déjà mené un groupe et que tu es dispo sur ce créneau. Tu peux le remettre dans Mon profil.",
    stopped:"C'est noté, on ne te le proposera plus. Tu peux le remettre dans Mon profil.", pref:"Me proposer de lancer un groupe quand des cyclos dispos n'en trouvent pas"},
  nl:{opened:"Groep gevormd met fietsers die net als jij beschikbaar zijn. Nog niemand is kopman: je kunt je opgeven.", joined:"Je sluit aan bij de groep die zich op dit tijdslot vormt.",
    wait:"Nog niet genoeg beschikbare en passende fietsers op dit tijdslot. We houden je beschikbaarheid bij: de groep vormt zich zodra jullie met 3 zijn.", off:"Automatisch groeperen staat momenteel niet aan.",
    openT:"🤝 Groep gevormd door de site, voorlopig zonder kopman", openTxt:"Jullie zijn op hetzelfde moment vrij, dicht bij elkaar en aan een vergelijkbaar tempo. Wil iemand de groep leiden en het parcours voorstellen? Zo niet, zeg of je blijft: met 2 of meer gaat de rit door.",
    take:"Ik wil kopman zijn en het parcours voorstellen", joinLead:"🙋 Ik wil kopman zijn en het parcours voorstellen", joinLeadHint:"Je sluit aan bij de groep en wordt kopman: je legt het vertrekpunt en het juiste uur vast en deelt je parcours in het gesprek.",
    leadT:"Nog niemand leidt deze groep", taken:"Je bent kopman. Geef het vertrekpunt en het uur door en deel je parcours in het gesprek.", chip:"kopman gezocht",
    nOpen:function(d, s, n){ return "Er vormt zich een groep <b>" + d + " " + s + "</b> met " + n + " beschikbare fietser" + (n > 1 ? "s" : "") + " zoals jij. Rijd je mee?"; },
    nOpenIn:function(g){ return "<b>" + g + "</b> heeft nog geen kopman: wil je de groep leiden en het parcours voorstellen?"; },
    nCall:function(n, d, s){ return "<b>" + n + " fietsers</b> zijn vrij <b>" + d + " " + s + "</b> dicht bij jou, zonder groep. Start jij de groep?"; },
    callT:"🙋 Fietsers wachten op een kopman", callLine:function(d, s, n){ return d + " " + s + ": " + n + " beschikbare fietsers zonder groep dicht bij jou"; },
    callGo:"De groep starten", callStop:"Niet meer voorstellen", callWhy:"Je ziet dit omdat je al eens een groep leidde en op dit tijdslot vrij bent. Je kunt het terugzetten in Mijn profiel.",
    stopped:"Genoteerd, we stellen het niet meer voor. Je kunt het terugzetten in Mijn profiel.", pref:"Mij voorstellen een groep te starten als beschikbare fietsers er geen vinden"},
  en:{opened:"Group formed with riders free like you. Nobody leads it yet: you can volunteer.", joined:"You're joining the group forming in this slot.",
    wait:"Not enough free, matching riders in this slot yet. We keep your availability: the group forms as soon as there are 3.", off:"Automatic grouping isn't on right now.",
    openT:"🤝 Group formed by the site, no ride leader yet", openTxt:"You're free at the same time, close to each other and at a similar pace. Does someone want to lead the group and suggest the route? If not, say whether you're still in: with 2 or more, the ride goes ahead.",
    take:"I want to lead and suggest the route", joinLead:"🙋 I want to lead and suggest the route", joinLeadHint:"You join the group and become its ride leader: you set the meeting point and exact time, and share your route in the chat.",
    leadT:"Nobody leads this group yet", taken:"You're the ride leader. Set the meeting point and time, and share your route in the chat.", chip:"ride leader wanted",
    nOpen:function(d, s, n){ return "A group is forming <b>" + d + " " + s + "</b> with " + n + " rider" + (n > 1 ? "s" : "") + " free like you. Ride with them?"; },
    nOpenIn:function(g){ return "<b>" + g + "</b> has no ride leader yet: want to lead the group and suggest the route?"; },
    nCall:function(n, d, s){ return "<b>" + n + " riders</b> are free <b>" + d + " " + s + "</b> near you, with no group. Will you start one?"; },
    callT:"🙋 Riders are waiting for a leader", callLine:function(d, s, n){ return d + " " + s + ": " + n + " free riders with no group near you"; },
    callGo:"Start the group", callStop:"Don't suggest this again", callWhy:"You see this because you've led a group before and you're free in this slot. You can turn it back on in My profile.",
    stopped:"Noted, we won't suggest it again. You can turn it back on in My profile.", pref:"Suggest I start a group when free riders can't find one"},
  de:{opened:"Gruppe mit Fahrern gebildet, die wie du frei sind. Noch niemand leitet sie: Du kannst dich melden.", joined:"Du trittst der Gruppe bei, die sich in diesem Zeitfenster bildet.",
    wait:"Noch nicht genug freie, passende Fahrer in diesem Zeitfenster. Wir behalten deine Verfügbarkeit: Die Gruppe bildet sich, sobald ihr zu dritt seid.", off:"Die automatische Gruppenbildung ist gerade nicht aktiv.",
    openT:"🤝 Von der Seite gebildete Gruppe, noch ohne Gruppenleiter", openTxt:"Ihr seid zur gleichen Zeit frei, nah beieinander und in ähnlichem Tempo. Möchte jemand die Gruppe leiten und die Strecke vorschlagen? Sonst sagt, ob ihr dabei bleibt: ab 2 Personen findet die Ausfahrt statt.",
    take:"Ich will die Gruppe leiten und die Strecke vorschlagen", joinLead:"🙋 Ich will die Gruppe leiten und die Strecke vorschlagen", joinLeadHint:"Du trittst der Gruppe bei und wirst Gruppenleiter: Du legst Treffpunkt und genaue Uhrzeit fest und teilst deine Strecke im Chat.",
    leadT:"Noch niemand leitet diese Gruppe", taken:"Du bist Gruppenleiter. Gib Treffpunkt und Uhrzeit an und teile deine Strecke im Chat.", chip:"Gruppenleiter gesucht",
    nOpen:function(d, s, n){ return "Eine Gruppe bildet sich <b>" + d + " " + s + "</b> mit " + n + " Fahrer" + (n > 1 ? "n" : "") + ", die wie du frei " + (n > 1 ? "sind" : "ist") + ". Fährst du mit?"; },
    nOpenIn:function(g){ return "<b>" + g + "</b> hat noch keinen Gruppenleiter: Willst du die Gruppe leiten und die Strecke vorschlagen?"; },
    nCall:function(n, d, s){ return "<b>" + n + " Fahrer</b> sind <b>" + d + " " + s + "</b> in deiner Nähe frei, ohne Gruppe. Startest du eine?"; },
    callT:"🙋 Fahrer warten auf einen Gruppenleiter", callLine:function(d, s, n){ return d + " " + s + ": " + n + " freie Fahrer ohne Gruppe in deiner Nähe"; },
    callGo:"Gruppe starten", callStop:"Nicht mehr vorschlagen", callWhy:"Du siehst das, weil du schon eine Gruppe geleitet hast und in diesem Zeitfenster frei bist. Du kannst es in Mein Profil wieder einschalten.",
    stopped:"Notiert, wir schlagen es nicht mehr vor. Du kannst es in Mein Profil wieder einschalten.", pref:"Mir vorschlagen, eine Gruppe zu starten, wenn freie Fahrer keine finden"}
  };
  function RG(k){ var t = RGT[LANG] || RGT.fr; return t[k] != null ? t[k] : RGT.fr[k]; }
  SG_LV.RG = RG;
  S.mt = {}; S.calls = [];
  function loadRg(){
    sb.from("app_settings").select("value").eq("key", "matching").maybeSingle().then(function(r){
      var v = r && !r.error && r.data ? r.data.value || {} : {}; var ch = JSON.stringify(v) !== JSON.stringify(S.mt); S.mt = v; if (ch) soft(); }, function(){});
    if (!S.uid || SPORT_KEY === "padel") { if (S.calls.length) { S.calls = []; soft(); } return; }
    sb.rpc("sg_lead_calls", {p_sport:SPORT_KEY}).then(function(r){
      var rows = r && !r.error ? r.data || [] : []; var ch = JSON.stringify(rows) !== JSON.stringify(S.calls); S.calls = rows; if (ch) soft(); }, function(){});
  }
  var _loadRg = load;
  load = function(){ var p = _loadRg.apply(this, arguments); Promise.resolve(p).then(loadRg, loadRg); return p; };
  function rgSlot(i){ return String((T("slots") || [])[i] || "").toLowerCase(); }
  function rgFuture(g){ return atMine(g.jour, g.heure).getTime() > Date.now(); }
  function rgOpen(g){ return g.live && g.openStart && g.orphan && rgFuture(g); }

  var _vGroupeRg = vGroupe;
  vGroupe = function(id){
    var h = _vGroupeRg.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g || !rgOpen(g) || !S.uid) return h;
    h = h.split(GE("orphanT")).join(RG("openT")).split(GE("orphanTxt")).join(RG("openTxt")).split(">" + GE("take") + "<").join(">" + RG("take") + "<");
    if (joined.has(g.id) || hasBlocked(g) || nbMembres(g) >= g.max) return h;
    var add = '<section class="card stack rg-lead"><h2>' + RG("leadT") + '</h2><button type="button" class="btn btn-main" data-rg-joinlead>' + RG("joinLead") + '</button><p class="hint">' + RG("joinLeadHint") + "</p></section>";
    var at = h.indexOf('<div class="lv-acts">'); if (at < 0) at = h.indexOf('<section class="card stack">');
    return at >= 0 ? h.slice(0, at) + add + h.slice(at) : h + add;
  };
  var _rideTileRg = rideTile;
  rideTile = function(g){
    var h = _rideTileRg.apply(this, arguments);
    return rgOpen(g) ? h.split("🚩 " + esc(GE("orphanChip"))).join("🙋 " + esc(RG("chip"))) : h;
  };
  var _nitRg = SG_NITEMS;
  SG_NITEMS = function(){
    var out = _nitRg.apply(this, arguments); if (!S.uid) return out;
    GROUPES.filter(rgOpen).forEach(function(g){
      if (joined.has(g.id)) {
        out = out.filter(function(it){ return String(it.id).indexOf("o-" + g.id + "-") !== 0; });
        out.unshift({id:"rgi-" + g.id, ic:"slot", html:RG("nOpenIn")(esc(gname(g))), go:"groupe-" + g.id, ago:""});
      } else if (g.slot != null && dispos.has(g.jour + "|" + g.slot) && !hasBlocked(g) && nbMembres(g) < g.max && distKm(g.lieu, demande.lieu) <= 30) {
        out.unshift({id:"rgo-" + g.id, ic:"slot", html:RG("nOpen")(esc(jour(g.jour)), esc(rgSlot(g.slot)), nbMembres(g)), go:"groupe-" + g.id, ago:""});
      }
    });
    (S.calls || []).forEach(function(c){ out.unshift({id:"rgc-" + c.jour + "-" + c.slot, ic:"slot", html:RG("nCall")(c.n, esc(jour(c.jour)), esc(rgSlot(c.slot))), go:"semaine", ago:""}); });
    return out;
  };
  var _vSemRg = vSemaine;
  vSemaine = function(){
    var h = _vSemRg.apply(this, arguments); if (!S.uid || !(S.calls || []).length) return h;
    var card = '<section class="card stack rg-call"><h2>' + RG("callT") + "</h2>" +
      S.calls.map(function(c){ return '<div class="row rg-call-row"><span>' + esc(RG("callLine")(jour(c.jour), rgSlot(c.slot), c.n)) + '</span><button type="button" class="btn btn-main" data-rg-lead="' + esc(c.jour + "|" + c.slot) + '">' + RG("callGo") + "</button></div>"; }).join("") +
      '<p class="hint">' + RG("callWhy") + '</p><button type="button" class="back" data-rg-stop>' + RG("callStop") + "</button></section>";
    var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + card + h.slice(at) : card + h;
  };
  var _bindRg = bind;
  bind = function(h){
    _bindRg.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    if (/^groupe-/.test(h)) rebind(q("[data-rg-joinlead]"), function(){
      var id = h.slice(7), b0 = q("[data-rg-joinlead]"); if (b0) b0.disabled = true;
      sb.from("ride_members").insert({ride_id:id, user_id:S.uid}).then(chk)
        .then(function(){ return sb.rpc("sg_take_lead", {p_ride:id}).then(chk); })
        .then(function(ok){ joined.add(id); toast(ok ? RG("taken") : GE("tooLate")); return ok ? geChat(id, GE("takenChat")).catch(function(){}) : null; })
        .then(reload, function(e){ if (b0) b0.disabled = false; fail(e); });
    });
    if (h === "semaine") {
      document.querySelectorAll("#main [data-rg-lead]").forEach(function(b0){ rebind(b0, function(){
        var p = b0.dataset.rgLead.split("|"); demande.jour = p[0]; demande.heure = SLOTH[+p[1]] || demande.heure; location.hash = "publier"; }); });
      rebind(q("[data-rg-stop]"), function(){
        var a = SG_LOAD(); if (a) { a.leadCall = false; SG_STORE(a); } S.calls = []; toast(RG("stopped")); rerender(); });
    }
  };

  /* Équipe : les deux leviers et leurs seuils (app_settings « matching »), juste au-dessus du tableau des dispos */
  var RG_ADM_F = {min_riders:"Taille mini d'un groupe formé (jamais sous 3)", ratio_call:"Appel aux chefs de file à partir de (dispos sans groupe ÷ groupes)",
                  radius_km:"Rayon de la zone (km)", pace_tol:"Écart d'allure toléré (km/h)", min_led:"Sorties déjà menées pour recevoir l'appel"};
  function rgAdmHtml(){
    var v = S.mt || {}, chk2 = function(k, lab){ return '<label class="check"><input type="checkbox" data-rg-on="' + k + '"' + (v[k] ? " checked" : "") + "><span>" + lab + "</span></label>"; };
    return '<section class="card stack rg-adm"><h2>⚖️ Équilibre groupes / cyclos dispos</h2>' +
      '<p class="hint">Deux leviers, éteints par défaut. À allumer quand le tableau des dispos montre beaucoup de cyclos sans groupe. Tout reste réglable ici, sans remettre le site en ligne.</p>' +
      chk2("auto_groups", "<b>Regrouper sans chef de file</b> : dans Ma semaine, « Je roule avec eux » forme un groupe avec les cyclos dispos compatibles ; un membre peut ensuite se proposer chef de file.") +
      chk2("leader_calls", "<b>Appeler des chefs de file volontaires</b> : ceux qui ont déjà mené un groupe voient « N cyclos dispos sans groupe près de chez toi » (avec « Ne plus me proposer »).") +
      '<div class="lb-grid">' + Object.keys(RG_ADM_F).map(function(k){ return "<label>" + RG_ADM_F[k] + '<input type="number" min="0" max="100" step="' + (k === "ratio_call" ? "0.5" : "1") + '" data-rg-n="' + k + '" value="' + esc(v[k] != null ? v[k] : "") + '"></label>'; }).join("") +
      '</div><div class="row"><button class="btn btn-main" data-rg-save>Enregistrer</button></div></section>';
  }
  var _vAdminRg = vAdmin;
  vAdmin = function(){
    var h = _vAdminRg.apply(this, arguments); if (role !== "admin" || !S.admin) return h;
    var at = h.indexOf('<section class="card stack adm-dispos">'); return at >= 0 ? h.slice(0, at) + rgAdmHtml() + h.slice(at) : h + rgAdmHtml();
  };
  var _bindRgAdm = bind;
  bind = function(h){
    _bindRgAdm.apply(this, arguments);
    if (h !== "admin") return;
    rebind(document.querySelector("#main [data-rg-save]"), function(){
      var v = Object.assign({}, S.mt || {}), bad = false;
      document.querySelectorAll("#main [data-rg-on]").forEach(function(i){ v[i.dataset.rgOn] = i.checked; });
      document.querySelectorAll("#main [data-rg-n]").forEach(function(i){ var x = parseFloat(i.value); if (!isFinite(x) || x < 0 || x > 100) bad = true; else v[i.dataset.rgN] = x; });
      if (bad || v.min_riders < 3) { toast("Valeurs invalides (0 à 100, et un groupe formé compte au moins 3 personnes)."); return; }
      sb.from("app_settings").update({value:v, updated_at:new Date().toISOString()}).eq("key", "matching").then(chk).then(function(){ S.mt = v; toast("Réglages enregistrés."); }, fail);
    });
  };

  /* Rafraîchissement : messages et places, toutes les 30 s quand la page est visible */
  setInterval(function(){ if (document.visibilityState === "visible" && S.ready && !S.busy && !typing()) reload(); }, 30000);
  document.addEventListener("visibilitychange", function(){ if (document.visibilityState === "visible" && S.ready && !S.busy) reload(); });
})();
