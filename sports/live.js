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
function SG_LIEU(g){
  var L = LIEUX[g.lieu] || LIEUX[Object.keys(LIEUX)[0]];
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
    refBy:function(n){ return n + " t'invite à rejoindre " + SPORT_BUILD.brand + ". Inscris-toi pour rouler ensemble."; }, mailErr:"Le compte n'a pas pu être créé : l'e-mail de confirmation n'est pas parti. Ce n'est pas de ta faute, réessaie dans quelques minutes (tes réponses sont gardées).", badEmail:"Cette adresse e-mail n'est pas acceptée. Vérifie-la.", closed:"Les inscriptions sont fermées pour le moment.", linkBad:"Ce lien n'est plus valable. Demande-en un nouveau.", samePwd:"Choisis un mot de passe différent de l'ancien.", authErr:"Une erreur est survenue. Réessaie dans un instant.", google:"Continuer avec Google", gTitle:"Dernière étape", gIntro:"Bienvenue ! Vérifie ton prénom et ton nom : seuls ton prénom et l'initiale de ton nom seront visibles. Tes autres informations Google ne sont pas utilisées.", gCancel:"Inscription annulée : rien n'a été gardé à part ton adresse e-mail de connexion. Tu peux supprimer le compte depuis ton profil.", gErr:"La connexion avec Google n'a pas abouti. Réessaie ou utilise ton e-mail.", needAcc:"Crée ton compte (gratuit) ou connecte-toi pour faire ça.", checkMail:function(e){ return "Presque fini : on vient d'envoyer un lien à " + e + ". Clique dessus pour activer ton compte, puis connecte-toi."; },
    confirmed:"Adresse confirmée. Tu peux te connecter.", errLogin:"E-mail ou mot de passe incorrect.", notConfirmed:"Ton adresse n'est pas encore confirmée : clique sur le lien reçu par e-mail.",
    taken:"Un compte existe déjà avec cette adresse. Connecte-toi.", weak:"Mot de passe trop faible : mélange lettres, chiffres et au moins 8 caractères.", rate:"Trop d'essais. Réessaie dans quelques minutes.",
    netErr:"Connexion au serveur impossible. Réessaie dans un instant.", saveErr:"Pas enregistré : ", full:"Ce groupe est complet.", gone:"Cette sortie n'est plus disponible.",
    leave:"Quitter cette sortie", left:"Tu as quitté la sortie.", cancelRide:"Annuler la sortie", cancelAsk:"Annuler la sortie pour tout le groupe ?", cancelled:"Sortie annulée. Les inscrits la voient disparaître.", yes:"Oui", no:"Non",
    rdvLab:"Point de rendez-vous précis", rdvPh:"ex. parking de l'église", adrLab:"Adresse (facultatif)", adrPh:"rue, numéro, commune", rdvNeed:"Indique le point de rendez-vous.",
    plusFree:"Offert à tous les membres pendant la phase de test. Aucun paiement.", emailChange:"Un lien de confirmation a été envoyé à ta nouvelle adresse.",
    pwdOk:"Mot de passe modifié.", newPwdT:"Choisis un nouveau mot de passe", resetSent:"Si un compte existe pour cette adresse, un lien vient d'être envoyé.", needEmail:"Indique d'abord ton e-mail.",
    reportAsk:"Qu'est-ce qui pose problème ? (facultatif, l'équipe seule le lit)", reported:"Merci. L'équipe vérifie, la personne n'est pas prévenue.",
    welcome:"Bienvenue", noRides:"Pas encore de sortie de prévue par ici. Lance la première !", deleted:"Compte et données supprimés.", strava:"La connexion Strava arrivera après la phase de test.",
    critSoon:"Le détail par critère des autres membres arrivera quand il y aura assez d'avis.", photoErr:"La photo n'a pas pu être envoyée.", loginFirst:"Connecte-toi pour voir les membres et les messages du groupe.",
    adm:{t:"Tableau de bord", sub:"Chiffres réels de la phase de test.", k:["Membres","Actifs 30 j","Sorties","À venir"], k2:["Inscriptions aux sorties","Messages","Avis donnés","Avis avec signalement"],
      reports:"Profils signalés", flags:"Membres signalés après une sortie (90 j)", rdv:"RDV habituels à valider", clubs:"Clubs à vérifier", none:"Rien à traiter.", done:"Traité", dismiss:"Classer", publish:"Publier", refuse:"Refuser", verify:"Vérifier",
      signups:"Inscriptions par semaine", wd:"Sorties par jour", places:"Lieux les plus actifs", sports:"Sorties par sport", by:"signalé par", times:function(n){ return n + " personne" + (n > 1 ? "s" : ""); }}},
  nl:{noRank:"Nog geen klassement: het vult zich met de afgelopen ritten.", paceFew:"Nog een paar leden nodig om de tempocurve te tekenen.", banner:"Testfase · echte accounts", note:"Testfase: je account is echt en je gegevens worden in Europa bewaard (Supabase, Ierland). Je kunt ze downloaden of alles wissen via je profiel.",
    refBy:function(n){ return n + " nodigt je uit op " + SPORT_BUILD.brand + ". Schrijf je in om samen te rijden."; }, mailErr:"Het account kon niet worden aangemaakt: de bevestigingsmail is niet vertrokken. Het ligt niet aan jou, probeer het over enkele minuten opnieuw (je antwoorden zijn bewaard).", badEmail:"Dit e-mailadres wordt niet aanvaard. Controleer het.", closed:"Inschrijven is momenteel niet mogelijk.", linkBad:"Deze link is niet meer geldig. Vraag een nieuwe aan.", samePwd:"Kies een ander wachtwoord dan het vorige.", authErr:"Er ging iets mis. Probeer het zo meteen opnieuw.", google:"Doorgaan met Google", gTitle:"Laatste stap", gIntro:"Welkom! Controleer je voornaam en naam: alleen je voornaam en de initiaal van je naam zijn zichtbaar. Je andere Google-gegevens worden niet gebruikt.", gCancel:"Inschrijving geannuleerd.", gErr:"Inloggen met Google is niet gelukt. Probeer opnieuw of gebruik je e-mail.", needAcc:"Maak een (gratis) account aan of log in om dit te doen.", checkMail:function(e){ return "Bijna klaar: we stuurden een link naar " + e + ". Klik erop om je account te activeren en log dan in."; },
    confirmed:"Adres bevestigd. Je kunt inloggen.", errLogin:"Verkeerd e-mailadres of wachtwoord.", notConfirmed:"Je adres is nog niet bevestigd: klik op de link in je e-mail.",
    taken:"Er bestaat al een account met dit adres. Log in.", weak:"Wachtwoord te zwak: minstens 8 tekens met letters en cijfers.", rate:"Te veel pogingen. Probeer het over enkele minuten opnieuw.",
    netErr:"Geen verbinding met de server. Probeer het zo meteen opnieuw.", saveErr:"Niet opgeslagen: ", full:"Deze groep is volzet.", gone:"Deze rit is niet meer beschikbaar.",
    leave:"Deze rit verlaten", left:"Je hebt de rit verlaten.", cancelRide:"Rit annuleren", cancelAsk:"De rit voor de hele groep annuleren?", cancelled:"Rit geannuleerd.", yes:"Ja", no:"Nee",
    rdvLab:"Precieze afspraakplaats", rdvPh:"bv. parking aan de kerk", adrLab:"Adres (optioneel)", adrPh:"straat, nummer, gemeente", rdvNeed:"Vul de afspraakplaats in.",
    plusFree:"Gratis voor alle leden tijdens de testfase. Geen betaling.", emailChange:"Er is een bevestigingslink naar je nieuwe adres gestuurd.",
    pwdOk:"Wachtwoord gewijzigd.", newPwdT:"Kies een nieuw wachtwoord", resetSent:"Als er een account bestaat voor dit adres, is er een link gestuurd.", needEmail:"Vul eerst je e-mailadres in.",
    reportAsk:"Wat is het probleem? (optioneel, enkel het team leest dit)", reported:"Bedankt. Het team kijkt het na, de persoon krijgt geen melding.",
    welcome:"Welkom", noRides:"Hier is nog geen rit gepland. Start de eerste!", deleted:"Account en gegevens gewist.", strava:"De koppeling met Strava komt na de testfase.",
    critSoon:"Details per criterium van andere leden volgen zodra er genoeg beoordelingen zijn.", photoErr:"De foto kon niet verstuurd worden.", loginFirst:"Log in om de leden en berichten van de groep te zien.",
    adm:null},
  en:{noRank:"No ranking yet: it fills up as rides are completed.", paceFew:"A few more members are needed to draw the pace curve.", banner:"Test phase · real accounts", note:"Test phase: your account is real and your data is stored in Europe (Supabase, Ireland). You can download it or delete everything from your profile.",
    refBy:function(n){ return n + " invites you to join " + SPORT_BUILD.brand + ". Sign up to ride together."; }, mailErr:"Your account could not be created: the confirmation email was not sent. It's not your fault, try again in a few minutes (your answers are kept).", badEmail:"This email address is not accepted. Please check it.", closed:"Sign-ups are closed for now.", linkBad:"This link is no longer valid. Ask for a new one.", samePwd:"Choose a password different from the old one.", authErr:"Something went wrong. Try again in a moment.", google:"Continue with Google", gTitle:"Last step", gIntro:"Welcome! Check your first and last name: only your first name and the initial of your last name will be visible. Your other Google information is not used.", gCancel:"Sign-up cancelled.", gErr:"Signing in with Google failed. Try again or use your email.", needAcc:"Create a (free) account or log in to do this.", checkMail:function(e){ return "Almost done: we've sent a link to " + e + ". Click it to activate your account, then log in."; },
    confirmed:"Email confirmed. You can log in.", errLogin:"Wrong email or password.", notConfirmed:"Your email isn't confirmed yet: click the link we sent you.",
    taken:"An account already exists with this email. Log in.", weak:"Password too weak: at least 8 characters with letters and numbers.", rate:"Too many attempts. Try again in a few minutes.",
    netErr:"Can't reach the server. Try again in a moment.", saveErr:"Not saved: ", full:"This group is full.", gone:"This ride is no longer available.",
    leave:"Leave this ride", left:"You left the ride.", cancelRide:"Cancel the ride", cancelAsk:"Cancel the ride for the whole group?", cancelled:"Ride cancelled.", yes:"Yes", no:"No",
    rdvLab:"Exact meeting point", rdvPh:"e.g. church car park", adrLab:"Address (optional)", adrPh:"street, number, town", rdvNeed:"Enter the meeting point.",
    plusFree:"Free for all members during the test phase. No payment.", emailChange:"A confirmation link has been sent to your new email.",
    pwdOk:"Password changed.", newPwdT:"Choose a new password", resetSent:"If an account exists for this email, a link has just been sent.", needEmail:"Enter your email first.",
    reportAsk:"What's the problem? (optional, only the team reads it)", reported:"Thanks. The team will check; the person isn't notified.",
    welcome:"Welcome", noRides:"No rides planned around here yet. Start the first one!", deleted:"Account and data deleted.", strava:"Strava linking will come after the test phase.",
    critSoon:"Other members' per-criterion details will come once there are enough reviews.", photoErr:"The photo couldn't be uploaded.", loginFirst:"Log in to see the group's members and messages.",
    adm:null},
  de:{noRank:"Noch keine Wertung: Sie füllt sich mit den beendeten Ausfahrten.", paceFew:"Es braucht noch ein paar Mitglieder, um die Tempokurve zu zeichnen.", banner:"Testphase · echte Konten", note:"Testphase: Dein Konto ist echt und deine Daten liegen in Europa (Supabase, Irland). Du kannst sie in deinem Profil herunterladen oder alles löschen.",
    refBy:function(n){ return n + " lädt dich zu " + SPORT_BUILD.brand + " ein. Melde dich an, um gemeinsam zu fahren."; }, mailErr:"Das Konto konnte nicht erstellt werden: Die Bestätigungs-E-Mail wurde nicht verschickt. Es liegt nicht an dir, versuche es in ein paar Minuten erneut (deine Angaben bleiben erhalten).", badEmail:"Diese E-Mail-Adresse wird nicht akzeptiert. Bitte prüfe sie.", closed:"Anmeldungen sind derzeit geschlossen.", linkBad:"Dieser Link ist nicht mehr gültig. Fordere einen neuen an.", samePwd:"Wähle ein anderes Passwort als das alte.", authErr:"Etwas ist schiefgelaufen. Versuche es gleich noch einmal.", google:"Weiter mit Google", gTitle:"Letzter Schritt", gIntro:"Willkommen! Prüfe Vor- und Nachnamen: Sichtbar sind nur dein Vorname und der Anfangsbuchstabe deines Nachnamens. Deine anderen Google-Daten werden nicht verwendet.", gCancel:"Anmeldung abgebrochen.", gErr:"Die Anmeldung mit Google hat nicht geklappt. Versuche es erneut oder nutze deine E-Mail.", needAcc:"Erstelle ein (kostenloses) Konto oder melde dich an, um das zu tun.", checkMail:function(e){ return "Fast fertig: Wir haben einen Link an " + e + " geschickt. Klicke darauf, um dein Konto zu aktivieren, und melde dich dann an."; },
    confirmed:"Adresse bestätigt. Du kannst dich anmelden.", errLogin:"Falsche E-Mail oder falsches Passwort.", notConfirmed:"Deine Adresse ist noch nicht bestätigt: Klicke auf den Link in der E-Mail.",
    taken:"Mit dieser Adresse gibt es schon ein Konto. Melde dich an.", weak:"Passwort zu schwach: mindestens 8 Zeichen mit Buchstaben und Ziffern.", rate:"Zu viele Versuche. Versuche es in ein paar Minuten erneut.",
    netErr:"Keine Verbindung zum Server. Versuche es gleich noch einmal.", saveErr:"Nicht gespeichert: ", full:"Diese Gruppe ist voll.", gone:"Diese Ausfahrt ist nicht mehr verfügbar.",
    leave:"Ausfahrt verlassen", left:"Du hast die Ausfahrt verlassen.", cancelRide:"Ausfahrt absagen", cancelAsk:"Die Ausfahrt für die ganze Gruppe absagen?", cancelled:"Ausfahrt abgesagt.", yes:"Ja", no:"Nein",
    rdvLab:"Genauer Treffpunkt", rdvPh:"z. B. Parkplatz an der Kirche", adrLab:"Adresse (optional)", adrPh:"Straße, Nummer, Ort", rdvNeed:"Gib den Treffpunkt an.",
    plusFree:"Während der Testphase für alle Mitglieder kostenlos. Keine Zahlung.", emailChange:"Ein Bestätigungslink wurde an deine neue Adresse geschickt.",
    pwdOk:"Passwort geändert.", newPwdT:"Wähle ein neues Passwort", resetSent:"Falls ein Konto mit dieser Adresse existiert, wurde gerade ein Link geschickt.", needEmail:"Gib zuerst deine E-Mail ein.",
    reportAsk:"Was ist das Problem? (optional, nur das Team liest es)", reported:"Danke. Das Team prüft es, die Person wird nicht benachrichtigt.",
    welcome:"Willkommen", noRides:"Hier ist noch keine Ausfahrt geplant. Starte die erste!", deleted:"Konto und Daten gelöscht.", strava:"Die Strava-Verknüpfung kommt nach der Testphase.",
    critSoon:"Details pro Kriterium anderer Mitglieder folgen, sobald es genug Bewertungen gibt.", photoErr:"Das Foto konnte nicht hochgeladen werden.", loginFirst:"Melde dich an, um die Mitglieder und Nachrichten der Gruppe zu sehen.",
    adm:null}
  };
  function LV(k){ var t = LVT[LANG] || LVT.fr; return t[k] != null ? t[k] : LVT.fr[k]; }

  Object.keys(I18N).forEach(function(l){
    var t = LVT[l] || LVT.fr, h = I18N[l].hello;
    I18N[l].demo = t.banner;
    if (typeof h === "function") I18N[l].hello = function(n){ return n ? h(n) : t.welcome; };
  });
  var LGT = {fr:"Phase de test : les comptes, sorties et messages sont réels. Les fonctions évoluent encore.", nl:"Testfase: accounts, ritten en berichten zijn echt. De functies evolueren nog.",
    en:"Test phase: accounts, rides and messages are real. Features are still evolving.", de:"Testphase: Konten, Ausfahrten und Nachrichten sind echt. Die Funktionen entwickeln sich noch."};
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

  /* ---------- Dates : la semaine qui commence aujourd'hui (heure de Bruxelles) ---------- */
  function isoToday(){ return new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Brussels", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date()); }
  function addIso(iso, d){ var x = new Date(iso + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); }
  /* Prochaine date d'un RDV habituel (wd : 0 = dimanche) ; le jour même jusqu'à l'heure du départ */
  function rdvNext(r){ var t = TODAY || isoToday(), d = new Date(t + "T12:00:00Z").getUTCDay(), add = (r.wd - d + 7) % 7;
    if (add === 0 && brussels(t, r.h) < new Date()) add = 7; return addIso(t, add); }
  function brussels(iso, hm){ /* instant UTC d'une heure locale de Bruxelles */
    var guess = new Date(iso + "T" + hm + ":00Z"), off = (new Date(guess.toLocaleString("en-US", {timeZone:"Europe/Brussels"})) - new Date(guess.toLocaleString("en-US", {timeZone:"UTC"})));
    return new Date(guess.getTime() - off); }
  function endOf(g){ return new Date(brussels(g.jour, g.heure).getTime() + g.duree * 3600e3); }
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
    return {sorties:0, km:0, deniv:0, heures:0, allure:0, croises:0, mois:m, podium:[], records:[{v:"–",g:"",d:TODAY},{v:"–",g:"",d:TODAY},{v:"–",g:"",d:TODAY},{streak:0}], departs:[], velos:[], presence:[0,0]}; }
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
  var S = {uid:null, user:null, prof:null, priv:null, acc:null, accJson:"", people:new Map(), byKey:new Map(), past:[], ready:false, snap:null, busy:0, photoUrl:{}, photoPath:{}, admin:null, adminRdv:[], adminClubs:[], form:{rdv:"", adr:""}, seen:{}};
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
  S.refName = "";
  if (refGet()) sb.rpc("sg_ref_name", {p_code:refGet()}).then(function(res){ S.refName = (res && res.data) || ""; var el = document.getElementById("sglegal"); if (el && !el.hidden) refBanner(el); });
  function refBanner(el){
    if (!S.refName || S.uid || !el || !el.querySelector("#a-first") || el.querySelector(".sg-refby")) return;
    var p = document.createElement("p"); p.className = "sga-ok sg-refby"; p.textContent = LV("refBy")(S.refName);
    var st = el.querySelector(".sga-step"); if (st) st.parentNode.insertBefore(p, st); }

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
  var RIDE_COLS = "id,sport,leader,vis,nom,lieu,rdv,adr,lat,lng,jour,heure,duree,allure,max,velo,nerv,deniv,meteo,virtuel,org,mods,fav_first,slot,cancelled,created_at";
  function toG(r, members){
    var leader = S.people.get(r.leader), me = S.uid;
    var others = members.filter(function(id){ return id !== me; });
    others.sort(function(a, b){ return a === r.leader ? -1 : b === r.leader ? 1 : 0; });
    var g = {id:r.id, lieu:LIEUX[r.lieu] ? r.lieu : Object.keys(LIEUX)[0], jour:r.jour, heure:String(r.heure).slice(0, 5), duree:+r.duree, allure:+r.allure, max:r.max,
      velo:r.velo, deniv:r.deniv || 0, temp:"", nerv:r.nerv, meteo:!!r.meteo, virtuel:r.virtuel || null, org:r.org || null, favFirst:r.fav_first,
      leaderMe:!!me && r.leader === me, leader:r.leader, slot:r.slot, rdv:r.rdv || "", adr:r.adr || "", lat:r.lat, lng:r.lng,
      membres:others.map(function(id){ return personArr(id, r.sport); }).filter(Boolean), msgs:[], live:true};
    if (r.slot == null) g.mods = (r.mods || []).slice();
    g.vis = r.vis || 0;
    var lp = leader ? leader.prenom : "";
    g.nom = r.nom ? r.nom : r.slot != null ? function(){ return T("formedName")(jour(g.jour), T("slots")[g.slot].toLowerCase()); } : function(){ return lp ? T("newGroupName")(lp, lieu(g.lieu)) : lieu(g.lieu); };
    return g;
  }

  /* ---------- Chargement ---------- */
  var loading = null;
  function reload(){ if (loading) { loading.again = true; return loading; } loading = load().catch(function(e){ console.warn("SportsGroup", e); toast(LV("netErr")); })
    .then(function(){ var a = loading && loading.again; loading = null; if (a) return reload(); }); return loading; }

  async function load(){
    TODAY = isoToday();
    var end = addIso(TODAY, 6), sport = SPORT_KEY;
    var ridesQ = sb.from("rides").select(RIDE_COLS).eq("sport", sport).gte("jour", TODAY).lte("jour", end).eq("cancelled", false).order("jour").order("heure");
    var rdvQ = sb.from("rdv_spots").select("*").eq("sport", sport).order("created_at");
    var out = {};
    if (!S.uid) {
      var res = await Promise.all([ridesQ, rdvQ, sb.rpc("sg_rdv_counts", {p_sport:sport})]);
      var rides = chk(res[0]) || [], rdv = chk(res[1]) || [];
      var cnt = rides.length ? chk(await sb.rpc("sg_ride_counts", {p_ids:rides.map(function(r){ return r.id; })})) || [] : [];
      var cm = {}; cnt.forEach(function(c){ cm[c.ride_id] = c.n; });
      var ao = {rides:rides, past:[], members:{}, rdv:rdv, anonCounts:cm, rcounts:chk(res[2]) || []};
      if (!same(ao)) apply(ao);
      if (S.refOpen) { S.refOpen = false; setTimeout(function(){ var it = document.getElementById("intro"); if (it) it.hidden = true; if (!S.uid) SG_SIGNUP(1); }, 300); }
      return;
    }
    var uid = S.uid;
    var first = await Promise.all([
      ridesQ, rdvQ,
      sb.from("ride_members").select("ride_id").eq("user_id", uid),
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("private_profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("lists").select("target,kind,alert").eq("owner", uid),
      sb.from("dispos").select("jour,slot,meteo").eq("user_id", uid).eq("sport", sport).gte("jour", TODAY),
      sb.from("reviews").select("ride_id").eq("author", uid),
      sb.rpc("sg_my_trust"), sb.rpc("sg_pace_hist", {p_sport:sport}), sb.rpc("sg_challenges", {p_sport:sport}), sb.rpc("sg_my_referrals"),
      sb.from("rdv_responses").select("rdv_id,jour,resp,split").eq("user_id", uid).gte("jour", TODAY), sb.rpc("sg_rdv_counts", {p_sport:sport})
    ]);
    var rides = chk(first[0]) || [], rdv = chk(first[1]) || [], mineIds = (chk(first[2]) || []).map(function(x){ return x.ride_id; });
    out.prof = chk(first[3]); out.priv = chk(first[4]); out.lists = chk(first[5]) || []; out.dispos = chk(first[6]) || [];
    out.reviewed = new Set((chk(first[7]) || []).map(function(x){ return x.ride_id; }));
    out.trust = chk(first[8]); out.pace = chk(first[9]) || []; out.chal = chk(first[10]) || {}; out.refs = chk(first[11]) || [];
    out.rresp = chk(first[12]) || []; out.rcounts = chk(first[13]) || [];
    if (!out.prof) { /* compte sans profil (profil effacé) : on repart de zéro */ await sb.auth.signOut(); return; }
    var upIds = rides.map(function(r){ return r.id; });
    var since = addIso(TODAY, -365);
    var pastIds = mineIds.filter(function(id){ return upIds.indexOf(id) < 0; });
    var past = pastIds.length ? chk(await sb.from("rides").select(RIDE_COLS).in("id", pastIds).gte("jour", since).lte("jour", end).eq("cancelled", false).order("jour", {ascending:false})) || [] : [];
    past = past.filter(function(r){ return r.jour <= TODAY; });
    var allIds = upIds.concat(past.map(function(r){ return r.id; }));
    var leadIds = rides.filter(function(r){ return r.leader === uid && r.vis === 1; }).map(function(r){ return r.id; });
    var second = await Promise.all([
      allIds.length ? sb.from("ride_members").select("ride_id,user_id,created_at").in("ride_id", allIds) : {data:[]},
      upIds.length ? sb.rpc("sg_hidden_rides", {p_ids:upIds}) : {data:[]},
      rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0; }).length ? sb.from("messages").select("id,ride_id,user_id,body,created_at").in("ride_id", rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0; }).map(function(r){ return r.id; })).order("created_at") : {data:[]},
      upIds.length ? sb.from("ride_maybe").select("ride_id,user_id").in("ride_id", upIds) : {data:[]},
      leadIds.length ? sb.from("ride_invites").select("ride_id,user_id,declined").in("ride_id", leadIds) : {data:[]}
    ]);
    var mem = chk(second[0]) || [], hidden = new Set(chk(second[1]) || []), msgs = chk(second[2]) || [];
    out.maybe = chk(second[3]) || []; out.invites = chk(second[4]) || [];
    var members = {}; mem.forEach(function(m){ (members[m.ride_id] = members[m.ride_id] || []).push(m); });
    var pids = new Set([uid]); mem.forEach(function(m){ pids.add(m.user_id); }); out.lists.forEach(function(l){ pids.add(l.target); }); msgs.forEach(function(m){ pids.add(m.user_id); });
    out.invites.forEach(function(i){ pids.add(i.user_id); });
    rides.forEach(function(r){ pids.add(r.leader); });
    var ids = Array.from(pids);
    var third = await Promise.all([
      sb.from("profiles").select("id,prenom,initiale,sports,cibles,region,photo_path,photo_vis,created_at").in("id", ids),
      sb.rpc("sg_member_stats", {p_ids:ids})
    ]);
    addPeople(chk(third[0]) || []);
    (chk(third[1]) || []).forEach(function(s){ var p = S.people.get(s.id); if (p) { p.n = s.n_rides; p.lvl = s.lvl; } });
    if (out.prof.is_admin) {
      var adm = await Promise.all([sb.rpc("sg_admin_stats"), sb.from("rdv_spots").select("*").eq("approved", false).order("created_at"),
        sb.from("rides").select(RIDE_COLS).not("org", "is", null).gte("jour", TODAY).eq("cancelled", false)]);
      S.admin = chk(adm[0]); S.adminRdv = chk(adm[1]) || []; S.adminClubs = (chk(adm[2]) || []).filter(function(r){ return r.org && !r.org.verified; });
    }
    out.rides = rides.filter(function(r){ return mineIds.indexOf(r.id) >= 0 || (!hidden.has(r.id) && brussels(r.jour, String(r.heure).slice(0, 5)) > new Date()); });
    out.past = past; out.members = members; out.msgs = msgs; out.rdv = rdv; out.mine = new Set(mineIds);
    S.prof = out.prof; S.priv = out.priv;
    if (same([out, S.admin, S.adminRdv, S.adminClubs, Array.from(S.people.values()).map(function(p){ return [p.id, p.n, p.lvl, p.photo_path, p.prenom]; })])) { loadPhotos(); return; }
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
      S.acc = toAcc(); S.accJson = JSON.stringify(S.acc);
      if (S.prof.region && LIEUX[S.prof.region] && !S.lieuSet) { demande.lieu = S.prof.region; S.lieuSet = true; }
      demande.allure = demande.allure || ME.cible;
    } else { ME.prenom = ""; ME.init = ""; plus = false; role = "free"; S.acc = null; S.accJson = ""; }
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
    // Messages
    (o.msgs || []).forEach(function(m){ var g = GROUPES.find(function(x){ return x.id === m.ride_id; }); if (!g) return;
      g.msgs.push([m.user_id === uid ? ME.prenom : msgName(m.user_id), m.body, m.created_at, m.user_id]); });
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
    if (o.trust) { Object.assign(TRUST, {score:o.trust.score, crit:o.trust.crit || TRUST.crit, lowCrit:o.trust.lowCrit, lowRide:o.trust.lowRide || "", reportDate:o.trust.reportDate || TODAY, guide:!!o.trust.guide, cleanRides:o.trust.cleanRides}); TRUST.n = o.trust.n; }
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
        last:Math.max(1, Math.round((Date.now() - new Date(r.created_at)) / 864e5)), going:0, lat:r.lat, lng:r.lng, pending:!r.approved};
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

  /* Stats de la saison à partir de tes vraies sorties */
  function season(){
    var S0 = emptySeason(), P = S.past, kmOf = function(g){ return typeof SPORT_KMH === "function" ? SPORT_KMH(g.allure) * g.duree : g.allure * g.duree; };
    if (!P.length) { Object.assign(SAISON, S0); return; }
    var mates = {}, dep = {}, vel = {};
    S0.sorties = P.length;
    P.forEach(function(g){
      var km = kmOf(g); S0.km += km; S0.deniv += g.deniv || 0; S0.heures += g.duree;
      var m = S0.mois.find(function(x){ return x[0] === g.jour.slice(0, 7); }); if (m) { m[1] += Math.round(km); m[2] += 1; }
      g.membres.forEach(function(x){ var k = x[0] + " " + x[1]; mates[k] = (mates[k] || 0) + 1; });
      if (!isVirt(g)) dep[g.lieu] = (dep[g.lieu] || 0) + 1; vel[g.velo] = (vel[g.velo] || 0) + 1;
    });
    S0.km = Math.round(S0.km); S0.heures = Math.round(S0.heures);
    S0.allure = Math.round(P.reduce(function(a, g){ return a + g.allure; }, 0) / P.length * 10) / 10;
    S0.croises = Object.keys(mates).length;
    S0.podium = Object.keys(mates).sort(function(a, b){ return mates[b] - mates[a]; }).slice(0, 8).map(function(k){ return [k, mates[k]]; });
    S0.departs = Object.keys(dep).sort(function(a, b){ return dep[b] - dep[a]; }).slice(0, 3).map(function(k){ return [k, dep[k]]; });
    S0.velos = Object.keys(vel).filter(function(k){ return T("bikes")[k]; }).sort(function(a, b){ return vel[b] - vel[a]; }).map(function(k){ return [k, vel[k]]; });
    var by = function(f){ return P.slice().sort(function(a, b){ return f(b) - f(a); })[0]; };
    var lg = by(kmOf), hi = by(function(g){ return g.deniv || 0; }), fa = by(function(g){ return g.allure; });
    var weeks = new Set(P.map(function(g){ var d = new Date(g.jour + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }));
    var streak = 0, wk = new Date(TODAY + "T12:00:00Z"); wk.setUTCDate(wk.getUTCDate() - (wk.getUTCDay() + 6) % 7);
    if (!weeks.has(wk.toISOString().slice(0, 10))) wk.setUTCDate(wk.getUTCDate() - 7);
    while (weeks.has(wk.toISOString().slice(0, 10))) { streak++; wk.setUTCDate(wk.getUTCDate() - 7); }
    S0.records = [{v:Math.round(kmOf(lg)) + " km", g:gname(lg), d:lg.jour}, {v:fmtN(hi.deniv || 0) + " m", g:gname(hi), d:hi.jour}, {v:fmtN(fa.allure, 1) + " km/h", g:gname(fa), d:fa.jour}, {streak:streak}];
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
      levels:p.levels || {}, region:p.region, lang:p.lang, refs:st.refs || {}, refVis:st.refVis || 0, agenda:st.agenda || 0, suggest:st.suggest !== false,
      notifMail:!!st.notifMail, notifPush:st.notifPush !== false, notifFav:st.notifFav !== false, created:String(p.created_at).slice(0, 10)};
    if (!a.sports.length) a.sports = [SPORT_KEY];
    if (p.photo_path) a.photo = {src:S.photoUrl[S.uid] || "", vis:p.photo_vis, consent:true, path:p.photo_path};
    return a;
  }
  SG_LOAD = function(){ return S.acc ? JSON.parse(JSON.stringify(S.acc)) : null; };
  SG_LOGGED = function(){ return !!S.uid && !!S.acc; };
  SG_SET_SESSION = function(){};
  SG_APPLY_ME = function(){ if (S.acc) { ME.prenom = S.acc.prenom; ME.init = S.prof ? S.prof.initiale || "" : ""; } else { ME.prenom = ""; ME.init = ""; } };
  SG_STORE = function(a){
    if (!a || !S.uid) return;
    var before = JSON.parse(S.accJson || "{}");
    S.acc = JSON.parse(JSON.stringify(a)); S.accJson = JSON.stringify(S.acc);
    ME.prenom = a.prenom;
    var jobs = [];
    var prof = {prenom:a.prenom, sports:a.sports, levels:a.levels, region:a.region, lang:a.lang};
    if (JSON.stringify(prof) !== JSON.stringify({prenom:before.prenom, sports:before.sports, levels:before.levels, region:before.region, lang:before.lang}))
      jobs.push(sb.from("profiles").update(prof).eq("id", S.uid).then(chk));
    var st = {refs:a.refs || {}, refVis:a.refVis || 0, agenda:a.agenda || 0, suggest:a.suggest !== false, notifMail:!!a.notifMail, notifPush:!!a.notifPush, notifFav:!!a.notifFav, news:!!a.news};
    if (a.nom !== before.nom || JSON.stringify(st) !== JSON.stringify((S.priv && S.priv.settings) || {}))
      jobs.push(sb.from("private_profiles").update({nom:a.nom || "", settings:st}).eq("id", S.uid).then(chk).then(function(){ if (S.priv) { S.priv.nom = a.nom; S.priv.settings = st; } }));
    if (a.email && S.user && a.email.toLowerCase() !== String(S.user.email).toLowerCase())
      jobs.push(sb.auth.updateUser({email:a.email}, {emailRedirectTo:siteUrl()}).then(chk).then(function(){ toast(LV("emailChange")); }));
    var ph = a.photo, bp = before.photo;
    if (ph && ph.src && ph.src.indexOf("data:") === 0) jobs.push(uploadPhoto(ph));
    else if (ph && bp && +ph.vis !== +bp.vis) jobs.push(sb.from("profiles").update({photo_vis:+ph.vis}).eq("id", S.uid).then(chk));
    else if (!ph && bp && S.prof && S.prof.photo_path) jobs.push(sb.storage.from("avatars").remove([S.prof.photo_path]).then(function(){ return sb.from("profiles").update({photo_path:null}).eq("id", S.uid).then(chk); })
      .then(function(){ S.prof.photo_path = null; delete S.photoUrl[S.uid]; delete S.photoPath[S.uid]; S.sig = null; }));
    if (jobs.length) Promise.all(jobs).then(function(){ return reload(); }, fail);
  };
  function uploadPhoto(ph){
    var bin = atob(ph.src.split(",")[1]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    /* Nom de fichier nouveau à chaque photo : les autres membres voient tout de suite la nouvelle (pas d'ancienne en cache) */
    var path = S.uid + "/avatar-" + Date.now().toString(36) + ".jpg", old = S.prof && S.prof.photo_path;
    return sb.storage.from("avatars").upload(path, new Blob([u], {type:"image/jpeg"}), {upsert:true, contentType:"image/jpeg", cacheControl:"3600"}).then(chk)
      .then(function(){ return sb.from("profiles").update({photo_path:path, photo_vis:+ph.vis || 0}).eq("id", S.uid).then(chk); })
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
    if (!S.uid) { restore(o); toast(LV("needAcc")); setTimeout(function(){ SG_SIGNUP(1); }, 0); return; }
    S.snap = n;
    // Nouvelles sorties (publier, ou groupe formé depuis « Ma semaine »)
    GROUPES.filter(function(g){ return !o.gids.has(g.id) && !isUuid(g.id); }).forEach(function(g){
      if (!g.live) { var rowP = {sport:SPORT_KEY, leader:S.uid, nom:typeof g.nom === "string" ? g.nom.slice(0, 80) : "", lieu:g.lieu, rdv:(S.form.rdv || "").slice(0, 120), adr:(S.form.adr || "").slice(0, 160),
        jour:g.jour, heure:g.heure, duree:g.duree, allure:g.allure, max:Math.max(2, Math.min(50, g.max)), velo:g.velo || "route", nerv:g.nerv == null ? 2 : g.nerv, deniv:g.deniv || 0, meteo:!!g.meteo,
        virtuel:g.virtuel || null, org:g.org || null, mods:g.mods || [], fav_first:g.favFirst !== false, slot:g.slot == null ? null : g.slot, vis:g.invite && g.invite.length ? 1 : 0};
        // Lieu précis choisi dans les suggestions : ses coordonnées (carte, itinéraire) et son nom si l'adresse est vide
        var pl = g.slot == null && demande.place ? geo(demande.place) : null;
        if (pl && pl.lat != null) { rowP.lat = pl.lat; rowP.lng = pl.lng; if (!rowP.adr) rowP.adr = pname(demande.place).slice(0, 160); }
        var invIds = (g.invite || []).map(idOfKey).filter(Boolean);
        if (isVirt(g)) { rowP.rdv = ""; rowP.adr = ""; rowP.lat = null; rowP.lng = null; }
        jobs.push(sb.from("rides").insert(rowP).select("id").single().then(chk).then(function(r){
          var old = g.id; g.id = r.id; g.live = true; joined.delete(old); joined.add(r.id);
          Object.keys(formed).forEach(function(k){ if (formed[k] === old) formed[k] = r.id; });
          if (location.hash === "#groupe-" + old) history.replaceState(null, "", "#groupe-" + r.id);
          S.form.rdv = ""; S.form.adr = ""; demande.place = null;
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
    }
    // RDV habituel proposé
    if (n.rdvN > o.rdvN) rdvMine.slice(o.rdvN).forEach(function(r){
      jobs.push(sb.from("rdv_spots").insert({sport:SPORT_KEY, ville:String(r.ville).slice(0, 60), spot:String(r.spot).slice(0, 120), wd:r.wd, h:r.h, saison:r.saison, allure:r.allure || null}).then(chk)); });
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
  var _vPlus = vPlus;
  vPlus = function(){
    return _vPlus.apply(this, arguments).replace(/<button class="btn btn-(?:ghost|main)" id="plus-(?:off|on)">[\s\S]*?<\/button>/, '<p class="hint">' + LV("plusFree") + "</p>");
  };
  var _vGroupe = vGroupe;
  vGroupe = function(id){
    var h = _vGroupe.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g) return h;
    if (g.rdv && !isVirt(g)) h = h.replace(/query=[-\d.]+,[-\d.]+/, "query=" + encodeURIComponent(g.rdv + ", " + (g.adr || lieu(g.lieu))));
    if (!S.uid) h = h.replace('<div class="members">', '<p class="hint">' + LV("loginFirst") + '</p><div class="members">');
    if (joined.has(id) && isUuid(id) && (g.leaderMe || h.indexOf('id="leave"') < 0)) {
      var btn = g.leaderMe ? '<button type="button" class="btn btn-ghost sgl-act" data-lv-cancel>' + LV("cancelRide") + "</button>" : '<button type="button" class="btn btn-ghost sgl-act" data-lv-leave>' + LV("leave") + "</button>";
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
    var hit = null;
    S.people.forEach(function(p){ if (!hit && p.id !== S.uid && MP_SLUG(p.key) === slug) hit = p; });
    if (!hit) return null;
    return {k:hit.key, m:personArr(hit.id), groups:GROUPES.filter(function(g){ return g.leader === hit.id || g.membres.some(function(m){ return m[4] === hit.id; }); }), id:hit.id};
  };
  var _mpMe = MP_ME;
  MP_ME = function(){ var e = _mpMe.apply(this, arguments); e.m[3] = S.past.length; return e; };
  MP_SPORTS = function(e){
    if (e.me) { var a = SG_LOAD(); return a && a.sports && a.sports.length ? a.sports.filter(function(k){ return SPORTS[k]; }) : [SPORT_KEY]; }
    var p = S.people.get(e.id || idOfKey(e.k)); var s = p && p.sports && p.sports.length ? p.sports.filter(function(k){ return SPORTS[k]; }) : [];
    return s.length ? s : [SPORT_KEY];
  };
  MP_COMMON = function(e){
    var id = e.id || idOfKey(e.k), both = S.past.filter(function(g){ return g.membres.some(function(m){ return m[4] === id; }); });
    var kmOf = function(g){ return typeof SPORT_KMH === "function" ? SPORT_KMH(g.allure) * g.duree : g.allure * g.duree; };
    var last = both[0] ? {nom:gname(both[0]), d:new Date(both[0].jour + "T12:00:00")} : null;
    return {n:both.length, km:Math.round(both.reduce(function(a, g){ return a + kmOf(g); }, 0)), hours:Math.round(both.reduce(function(a, g){ return a + g.duree; }, 0)), last:last,
      next:e.groups.filter(function(g){ return joined.has(g.id); }).sort(MP_SORT)[0] || null};
  };
  MP_SINCE = function(e){
    var p = e.me ? S.prof : S.people.get(e.id || idOfKey(e.k));
    return MP_DATE(p && p.created_at ? new Date(p.created_at) : new Date(), {month:"long", year:"numeric"});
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
      if (news.length) { var m = news[news.length - 1]; out.push({id:"m-" + g.id + "-" + news.length + "-" + m[2], ic:"slot", html:"<b>" + esc(m[0]) + "</b> · " + esc(gname(g)) + " : " + esc(String(m[1]).slice(0, 80)), go:"groupe-" + g.id, ago:ago(m[2])}); }
    });
    var tight = GROUPES.filter(function(g){ var r = g.max - nbMembres(g); return !joined.has(g.id) && r > 0 && r <= 2; })[0];
    if (tight) out.push({id:"f-" + tight.id + "-" + nbMembres(tight), ic:"full", html:L.full(esc(gname(tight)), tight.max - nbMembres(tight)), go:"groupe-" + tight.id, ago:""});
    if (!rated && PAST.id) out.push({id:"a-" + PAST.id, ic:"rate", html:L.rate(esc(PAST.nom)), go:"avis", ago:""});
    return out;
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
      '<section class="card stack"><h2>' + ADM.reports + "</h2><div>" + ((A.reports || []).map(function(r){ return '<div class="q-row"><div><b>' + esc(r.who) + "</b><br><small class=\"muted\">" + esc(r.reason || "—") + " · " + ADM.by + " " + esc(r.by || "?") + " · " + fmtDate(String(r.created_at).slice(0, 10), {day:"numeric", month:"short"}) + '</small></div><div class="row">' + b('data-lv-rep="' + r.id + '|done"', ADM.done, true) + b('data-lv-rep="' + r.id + '|dismissed"', ADM.dismiss) + "</div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack"><h2>' + ADM.flags + "</h2><div>" + ((A.flags || []).map(function(f){ return '<div class="q-row"><div><b>' + esc(f.who) + "</b><br><small class=\"muted\">" + ADM.times(f.n) + " · " + esc(f.g) + "</small></div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack adm-side"><h2>' + ADM.rdv + "</h2><div>" + (S.adminRdv.map(function(r){ return '<div class="q-row"><div><b>' + esc(r.ville) + "</b> · " + wdName(r.wd) + " " + String(r.h).slice(0, 5) + '<br><small class="muted">' + esc(r.spot) + '</small></div><div class="row">' + b('data-lv-rdv="' + r.id + '|ok"', ADM.publish, true) + b('data-lv-rdv="' + r.id + '|no"', ADM.refuse) + "</div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      '<section class="card stack adm-side"><h2>' + ADM.clubs + "</h2><div>" + (S.adminClubs.map(function(r){ return '<div class="q-row"><div><b>' + esc(r.org.name || "?") + "</b><br><small class=\"muted\">" + esc(r.nom || "") + " · " + fmtDate(r.jour, {day:"numeric", month:"short"}) + '</small></div><div class="row">' + b('data-lv-club="' + r.id + '"', ADM.verify, true) + "</div></div>"; }).join("") || '<p class="muted">' + ADM.none + "</p>") + "</div></section>" +
      admCharts();
  };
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
    if (h === "groupes") rebind(q("#wait-on"), function(){ waitAlert = {jour:demande.jour, a:addMin(demande.heure, -60), b:addMin(demande.heure, 60)}; rerender(); });
    if (h === "semaine") document.querySelectorAll("#main [data-form]").forEach(function(b0){ rebind(b0, function(){
      if (!S.uid) { toast(LV("needAcc")); SG_SIGNUP(1); return; }
      var sk = b0.dataset.form, k = sk.split("|")[0], i = +sk.split("|")[1];
      var g = GROUPES.find(function(x){ return x.slot === i && x.jour === k && !isVirt(x) && distKm(x.lieu, demande.lieu) <= 30; });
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
        var sync_ = function(){ S.form.rdv = q("#lv-rdv").value.trim(); S.form.adr = q("#lv-adr").value.trim(); box.hidden = lb.hidden; };
        box.addEventListener("input", sync_); q("#f").addEventListener("input", sync_); sync_();
      }
    }
    if (h.indexOf("groupe-") === 0) {
      var id = h.slice(7);
      if (joined.has(id)) { S.seen[id] = Date.now(); try { localStorage.setItem("sg-live-seen", JSON.stringify(S.seen)); } catch(e) {} }
      var lv = q("[data-lv-leave]"); if (lv) lv.addEventListener("click", function(){ joined.delete(id); toast(LV("left")); rerender(); });
      var cc = q("[data-lv-cancel]"); if (cc) cc.addEventListener("click", function(){
        if (!confirm(LV("cancelAsk"))) return;
        sb.from("rides").update({cancelled:true}).eq("id", id).then(chk).then(function(){ toast(LV("cancelled")); history.replaceState(null, "", "#mes-sorties"); return reload(); }, fail); });
    }
    if (h === "admin") {
      document.querySelectorAll("#main [data-lv-rep]").forEach(function(b0){ b0.addEventListener("click", function(){ var p = b0.dataset.lvRep.split("|");
        sb.from("reports").update({status:p[1]}).eq("id", +p[0]).then(chk).then(reload, fail); }); });
      document.querySelectorAll("#main [data-lv-rdv]").forEach(function(b0){ b0.addEventListener("click", function(){ var p = b0.dataset.lvRdv.split("|");
        (p[1] === "ok" ? sb.from("rdv_spots").update({approved:true}).eq("id", p[0]) : sb.from("rdv_spots").delete().eq("id", p[0])).then(chk).then(reload, fail); }); });
      document.querySelectorAll("#main [data-lv-club]").forEach(function(b0){ b0.addEventListener("click", function(){ var r = S.adminClubs.find(function(x){ return x.id === b0.dataset.lvClub; });
        if (r) sb.from("rides").update({org:Object.assign({}, r.org, {verified:true})}).eq("id", r.id).then(chk).then(reload, fail); }); });
    }
    var rp = document.querySelector("#main [data-mp-report]");
    if (rp && /^#membre-/.test(location.hash)) rebind(rp, function(){
      if (!S.uid) { toast(LV("needAcc")); SG_SIGNUP(1); return; }
      var e = MP_FIND(location.hash.slice(8)); if (!e) return;
      var why = prompt(LV("reportAsk"), ""); if (why === null) return;
      sb.from("reports").insert({reporter:S.uid, target:e.id, reason:String(why).slice(0, 500)}).then(chk).then(function(){ rp = document.querySelector("#main [data-mp-report]"); if (rp) rp.disabled = true; toast(LV("reported")); }, fail);
    });
  };

  /* Photos des autres membres sur leur avatar (selon la visibilité qu'ils ont choisie) */
  function finish(){
    document.querySelectorAll("#main a.mlink[data-member]").forEach(function(a){
      var k = MP_SEEN[a.dataset.member] || null, id = k ? idOfKey(k) : null, url = id && S.photoUrl[id]; if (!url) return;
      var row = a.closest(".member, .rate-row, .pod, li"), av = row && row.querySelector(".av"); if (!av || av.classList.contains("me")) return;
      av.style.backgroundImage = 'url("' + url + '")'; av.classList.add("ph-on");
    });
    var mh = document.querySelector("#main .mp-av:not(.me)");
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
    console.warn("SportsGroup auth", m);
    return LV("authErr"); }
  function panelFix(el){
    if (!el) return;
    var lk = el.querySelector(".sga-sec [data-strava]"); if (lk) lk.closest(".sga-sec").remove();
    var st = el.querySelector("[data-strava]");
    if (st && S.google && el.querySelector("#a-first, #l-email")) {
      var gb = document.createElement("button"); gb.type = "button"; gb.className = "sga-google"; gb.setAttribute("data-google", "");
      gb.innerHTML = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg><span>' + esc(LV("google")) + "</span>";
      st.replaceWith(gb);
      gb.addEventListener("click", function(){ google(el); });
    }
    el.querySelectorAll("[data-strava]").forEach(function(x){ x.remove(); });
    if (!el.querySelector("[data-google]")) el.querySelectorAll(".sga-or").forEach(function(x){ x.remove(); });
  }
  /* ---------- Connexion avec Google (Supabase OAuth) ----------
     À l'inscription, les cases « 18 ans et plus » et « conditions » restent obligatoires avant de partir chez Google.
     Au retour, un dernier écran fait vérifier prénom, nom, région et sports, et redemande les cases si elles manquent. */
  function google(el){
    var signup = !!el.querySelector("#a-first"), A = SG_A(), c = {};
    if (signup) {
      c = {age:el.querySelector("#a-age").checked, terms:el.querySelector("#a-terms").checked, news:!!(el.querySelector("#a-news") || {}).checked};
      if (!SG_ERR(el, !c.age ? A.errAge : !c.terms ? A.errTerms : "")) { var bx = el.querySelector(!c.age ? "#a-age" : "#a-terms"); bx.focus(); bx.scrollIntoView({block:"center", behavior:"smooth"}); return; }
      c.at = new Date().toISOString();
    }
    try { sessionStorage.setItem("sg-google", JSON.stringify(c)); } catch(e) {}
    sb.auth.signInWithOAuth({provider:"google", options:{redirectTo:siteUrl()}}).then(function(res){ if (res.error) SG_ERR(el, LV("gErr")); });
  }
  function needsOnboard(){
    var u = S.user, st = (S.priv && S.priv.settings) || {};
    return !!(u && S.prof && !st.onboarded && u.app_metadata && u.app_metadata.provider && u.app_metadata.provider !== "email");
  }
  function onboardPanel(){
    if (S.onb || !needsOnboard()) return;
    S.onb = true;
    var A = SG_A(), md = (S.user && S.user.user_metadata) || {}, full = String(md.full_name || md.name || "").trim().split(/\s+/);
    var pre = S.prof.prenom && S.prof.prenom !== "Membre" ? S.prof.prenom : (md.given_name || full[0] || ""), nom = (S.priv && S.priv.nom) || md.family_name || (full.length > 1 ? full.slice(1).join(" ") : "");
    var c = {}; try { c = JSON.parse(sessionStorage.getItem("sg-google") || "{}"); } catch(e) {}
    var region = S.prof.region && LIEUX[S.prof.region] ? S.prof.region : demande.lieu, sports = (S.prof.sports && S.prof.sports.length) ? S.prof.sports : [SPORT_KEY];
    var el = SG_PANEL(LV("gTitle"), '<p class="muted" style="font-size:14px">' + esc(LV("gIntro")) + "</p>" +
      '<div class="sga-row">' + SG_FIELD("g-first", A.first, "text", pre.slice(0, 40), "", 'autocomplete="given-name" required') + SG_FIELD("g-last", A.last, "text", nom.slice(0, 60), A.lastHint, 'autocomplete="family-name"') + "</div>" +
      '<fieldset class="sga-sports"><legend>' + A.sportsLab + "</legend>" + SG_SPORT_ORDER().map(function(k){ return '<label><input type="checkbox" name="g-sport" value="' + k + '"' + (sports.indexOf(k) >= 0 ? " checked" : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></label>"; }).join("") + "</fieldset>" +
      '<label class="sga-f" for="g-region"><span>' + A.region + '</span><select id="g-region">' + Object.keys(LIEUX).map(function(k){ return '<option value="' + k + '"' + (k === region ? " selected" : "") + ">" + esc(LIEUX[k].nom[LANG] || LIEUX[k].nom.fr) + "</option>"; }).join("") + "</select></label>" +
      SG_CHECK("a-age", A.age, c.age) + SG_CHECK("a-terms", A.terms, c.terms) + SG_CHECK("a-news", A.news, c.news) +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-g-done>' + A.finish + "</button></div>");
    SG_WIRE(el);
    var done = false;
    var mo = new MutationObserver(function(){ if (el.hidden && !done) { mo.disconnect(); S.onb = false; sb.auth.signOut().then(function(){ toast(LV("gCancel")); }); } });
    mo.observe(el, {attributes:true, attributeFilter:["hidden"]});
    el.querySelector("[data-g-done]").addEventListener("click", function(){
      var b = this, p = el.querySelector("#g-first").value.trim(), n = el.querySelector("#g-last").value.trim();
      var sp = [].slice.call(el.querySelectorAll('input[name="g-sport"]:checked')).map(function(i){ return i.value; });
      var age = el.querySelector("#a-age").checked, terms = el.querySelector("#a-terms").checked, news = el.querySelector("#a-news").checked;
      if (!SG_ERR(el, !p ? A.errFirst : !sp.length ? A.errSports : !age ? A.errAge : !terms ? A.errTerms : "")) return;
      var ini = /^\p{Lu}$/u.test(n.charAt(0).toUpperCase()) ? n.charAt(0).toUpperCase() + "." : "";
      var st = Object.assign({refVis:0, agenda:0, suggest:true, notifPush:true, notifFav:true}, (S.priv && S.priv.settings) || {},
        {onboarded:true, news:news, notifMail:news});
      /* Preuve d'acceptation : même format que l'inscription par e-mail (cases cochées par la personne elle-même) */
      var tv = typeof SG_TERMS_VERSION !== "undefined" ? SG_TERMS_VERSION : "";
      st.accept = {terms:tv, privacy:tv, adult:true, at:c.at || new Date().toISOString(), via:"google"}; delete st.consent;
      b.disabled = true;
      Promise.all([
        sb.from("profiles").update({prenom:p.slice(0, 40), initiale:ini, sports:sp, region:el.querySelector("#g-region").value, lang:LANG}).eq("id", S.uid).then(chk),
        sb.from("private_profiles").update({nom:n.slice(0, 60), settings:st}).eq("id", S.uid).then(chk)
      ]).then(function(){
        done = true; mo.disconnect(); S.onb = false; S.lieuSet = false; try { sessionStorage.removeItem("sg-google"); } catch(e) {}
        if (refGet()) sb.rpc("sg_set_referrer", {p_code:refGet()}).then(refClear, function(){});
        el.hidden = true; toast(A.welcome(p)); S.people.clear(); S.byKey.clear(); reload();
      }, function(e){ b.disabled = false; SG_ERR(el, errText(e)); });
    });
  }
  SG_LV.onboard = onboardPanel;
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
    var D = SG_DRAFT, A = SG_A();
    D.sports.forEach(function(k){ var r = el.querySelector('input[name="lv-' + k + '"]:checked'); D.levels[k] = r ? +r.value : 2; });
    D.refs = {}; D.sports.forEach(function(k){ if (REF_FIELDS[k]) { var rr = SG_REF_READ(el, k, "su"); if (rr) D.refs[k] = rr; } });
    if (!PWD || PWD.length < 8) { SG_SIGNUP(1, D); return; }
    var ref = refGet();
    nx.disabled = true;
    sb.auth.signUp({email:D.email.trim(), password:PWD, options:{emailRedirectTo:siteUrl(), data:{prenom:D.prenom, nom:D.nom || "", sports:D.sports, levels:D.levels, region:D.region, lang:D.lang, ref:ref,
      settings:{refs:D.refs, refVis:0, agenda:0, suggest:true, notifMail:!!D.news, notifPush:true, notifFav:true, news:!!D.news,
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
    if (!S.uid) { e.preventDefault(); e.stopImmediatePropagation(); toast(LV("needAcc")); SG_SIGNUP(1); return; }
    if (!virt && !S.form.rdv) { e.preventDefault(); e.stopImmediatePropagation(); toast(LV("rdvNeed")); var i = f.querySelector("#lv-rdv"); if (i) i.focus(); }
  }, true);
  var _login = SG_LOGIN;
  SG_LOGIN = function(){
    _login.apply(this, arguments);
    var el = document.getElementById("sglegal"); panelFix(el);
    rebind(el.querySelector("[data-forgot]"), function(){
      var em = el.querySelector("#l-email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { SG_ERR(el, LV("needEmail")); return; }
      sb.auth.resetPasswordForEmail(em, {redirectTo:siteUrl()}).then(function(res){ if (res.error && !/rate/i.test(res.error.message)) SG_ERR(el, authErr(res.error)); else { SG_ERR(el, ""); toast(LV("resetSent")); } });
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
      (S.prof && S.prof.photo_path ? sb.storage.from("avatars").remove([S.prof.photo_path]) : Promise.resolve()).then(function(){ return sb.rpc("sg_delete_me"); }).then(chk)
        .then(function(){ return sb.auth.signOut({scope:"local"}); }).then(function(){ close(); toast(LV("deleted")); }, function(e){ b0.disabled = false; SG_ERR(el, errText(e)); });
    });
  };
  async function exportData(){
    try {
      var u = S.uid, all = await Promise.all([
        sb.from("profiles").select("*").eq("id", u), sb.from("private_profiles").select("*").eq("id", u),
        sb.from("rides").select("*").eq("leader", u), sb.from("ride_members").select("*").eq("user_id", u),
        sb.from("messages").select("*").eq("user_id", u), sb.from("dispos").select("*").eq("user_id", u),
        sb.from("lists").select("*").eq("owner", u), sb.from("reviews").select("*").eq("author", u),
        sb.from("reports").select("*").eq("reporter", u), sb.from("rdv_spots").select("*").eq("author", u),
        sb.from("rdv_responses").select("*").eq("user_id", u), sb.from("ride_maybe").select("*").eq("user_id", u),
        sb.from("ride_invites").select("*").eq("user_id", u), sb.rpc("sg_my_trust")]);
      var names = ["profil", "donnees_privees", "sorties_lancees", "inscriptions", "messages", "disponibilites", "listes", "avis_donnes", "signalements", "rdv_proposes",
        "reponses_rdv", "peut_etre", "invitations_recues", "note_de_confiance"], data = {};
      all.forEach(function(r, i){ data[names[i]] = chk(r); });
      var blob = new Blob([JSON.stringify(Object.assign({exported:new Date().toISOString(), service:SPORT_BUILD.brand, email:S.user && S.user.email}, data), null, 2)], {type:"application/json"});
      var url = URL.createObjectURL(blob), x = document.createElement("a"); x.href = url; x.download = "sportsgroup-mes-donnees.json"; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    } catch(e) { toast(errText(e)); }
  }
  function newPasswordPanel(){
    var A = SG_A();
    var el = SG_PANEL(LV("newPwdT"), SG_FIELD("np-pwd", A.newPwd, "password", "", A.pwdHint) + '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-np>' + A.save + "</button></div>");
    SG_WIRE(el);
    el.querySelector("[data-np]").addEventListener("click", function(){
      var v = el.querySelector("#np-pwd").value; if (!SG_ERR(el, v.length < 8 ? A.errPwd : "")) return;
      sb.auth.updateUser({password:v}).then(function(res){ if (res.error) { SG_ERR(el, authErr(res.error)); return; } el.hidden = true; toast(LV("pwdOk")); });
    });
  }

  /* ---------- Session ---------- */
  function setUser(user){
    var id = user ? user.id : null, changed = id !== S.uid || !S.started; S.started = true;
    S.user = user || null; S.uid = id;
    if (changed) { S.people.clear(); S.byKey.clear(); S.photoUrl = {}; S.photoPath = {}; S.admin = null; S.adminRdv = []; S.adminClubs = []; S.ready = false; S.lieuSet = false; reload(); }
  }
  sb.auth.onAuthStateChange(function(ev, session){
    if (ev === "PASSWORD_RECOVERY") setTimeout(newPasswordPanel, 0);
    if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "INITIAL_SESSION" || ev === "USER_UPDATED") {
      setTimeout(function(){
        var was = S.uid; setUser(session ? session.user : null);
        if (ev === "SIGNED_IN" && !was && session) setTimeout(function(){ if (!needsOnboard()) toast(SG_A().hello(ME.prenom || "")); }, 600);
      }, 0);
    }
  });
  /* Lien de confirmation ouvert dans un autre navigateur : l'adresse est confirmée, il suffit de se connecter */
  (function(){ try { var u = new URL(location.href), err = u.searchParams.get("error_description") || new URLSearchParams(location.hash.slice(1)).get("error_description");
    if (u.searchParams.get("code") || err) setTimeout(function(){
      sb.auth.getSession().then(function(r){ if (!r.data.session) { toast(err && /expired|invalid/i.test(err) ? err : LV("confirmed")); SG_LOGIN(); } });
      u.searchParams.delete("code"); u.searchParams.delete("error"); u.searchParams.delete("error_code"); u.searchParams.delete("error_description");
      history.replaceState(null, "", u.pathname + u.search + (location.hash && !/error/.test(location.hash) ? location.hash : ""));
    }, 1500); } catch(e) {} })();

  /* Rafraîchissement : messages et places, toutes les 30 s quand la page est visible */
  setInterval(function(){ if (document.visibilityState === "visible" && S.ready && !S.busy && !typing()) reload(); }, 30000);
  document.addEventListener("visibilitychange", function(){ if (document.visibilityState === "visible" && S.ready && !S.busy) reload(); });
})();
