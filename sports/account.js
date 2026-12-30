/* ---------- Compte : inscription, connexion, profil (démo : tout reste dans le navigateur, aucun mot de passe n'est enregistré) ---------- */
var ACC = {
fr:{login:"Se connecter", signup:"S'inscrire", logout:"Se déconnecter", profile:"Mon profil", demo:"Démo : rien n'est envoyé, le compte reste dans ce navigateur et aucun mot de passe n'est enregistré.",
  first:"Prénom", last:"Nom", lastHint:"Seule l'initiale est visible des autres.", email:"E-mail", pwd:"Mot de passe", pwdHint:"8 caractères minimum.", show:"Afficher",
  age:"J'ai 18 ans ou plus.", agree:"En continuant, tu acceptes les <a data-legal=\"terms\">conditions d'utilisation</a> et tu confirmes avoir lu la <a data-legal=\"privacy\">politique de confidentialité</a>.", gate:"Coche la case ci-dessus pour continuer.", optT:"Facultatif, modifiable à tout moment dans Mon profil", news:"Je veux recevoir les alertes de groupes par e-mail (facultatif).", mailBack:"M'écrire si je ne passe plus pendant 3 semaines (2 e-mails au plus, décochable à tout moment).",
  strava:"Continuer avec Strava", or:"ou avec ton adresse e-mail", next:"Continuer", back:"Retour", finish:"Créer mon compte", save:"Enregistrer", forgot:"Mot de passe oublié ?", forgotOk:"Si un compte existe, un lien de réinitialisation vient d'être envoyé.",
  noAcc:"Pas encore de compte ?", hasAcc:"Déjà inscrit ?", step:function(n){return "Étape "+n+" sur 3"},
  s1:"Ton compte", s2:"Tes sports et ta ville", s3:"Ton niveau par sport", sportsLab:"Sports pratiqués", region:"Ta ville", lang:"Langue",
  levels:["Débutant","Intermédiaire","Confirmé","Avancé"], welcome:function(p){return "Bienvenue "+p+" ! Ton compte est créé."}, hello:function(p){return "Content de te revoir, "+p+"."}, saved:"Profil enregistré.", bye:"Tu es déconnecté.",
  errFirst:"Indique ton prénom.", errEmail:"Cette adresse e-mail n'a pas l'air valide.", errPwd:"Le mot de passe doit faire au moins 8 caractères.", errAge:"Le site est réservé aux personnes de 18 ans et plus.", errSports:"Choisis au moins un sport.", errLogin:"Aucun compte avec cette adresse dans ce navigateur. Inscris-toi d'abord.",
  pId:"Identité", pSports:"Sports et niveaux", pPriv:"Visibilité", pNotif:"Notifications", pLinks:"Applis reliées", pSec:"Sécurité", pData:"Mes données",
  agenda:"Mon agenda de disponibilités est visible par", agendaOpts:["Mes amis (favoris réciproques)","Personne"], agendaHint:"Tes amis : les personnes que tu as mises en favori ★ et qui t'ont aussi mis en favori. Ils voient le jour, le créneau et la commune, rien d'autre. Dans tous les cas, tes disponibilités servent aussi, sans ton nom, à compter combien de personnes sont dispos par créneau (jamais affiché sous 3 personnes).", friendsLink:"Gérer mes amis", suggest:"Me proposer aux personnes avec qui je fais souvent du sport", findable:"Les membres peuvent me trouver par mon prénom (recherche d'amis)", notifMail:"Alertes par e-mail", notifPush:"Notifications sur le téléphone", notifFav:"Quand un favori publie une sortie", notifMsg:"Quand quelqu'un écrit dans « Infos pratiques » d'un de mes groupes", notifRemind:"Me rappeler mes sorties (la veille vers 19 h, ou 2 h avant si je m'inscris le jour même)", notifNudge:"Me relancer quand je n'ai encore rien de prévu dans la semaine", notifMatch:"Quand un groupe se forme près de chez moi, sur un créneau où je suis dispo", notifLead:"Quand je suis chef de file : qui rejoint mon groupe, et la veille s'il est encore seul", notifAlways:"Les changements, les retraits de chef de file et les annulations de mes sorties arrivent toujours, pour que personne ne vienne pour rien.", nudgeOpts:["Jamais","Chaque semaine (le jeudi en fin de journée)","Toutes les deux semaines"], leadCall:"Me proposer de lancer un groupe quand des cyclos dispos n'en trouvent pas (si j'ai déjà mené un groupe)",
  stravaOn:"Strava relié", stravaOff:"Relier Strava", newPwd:"Nouveau mot de passe", changePwd:"Changer le mot de passe", pwdOk:"Mot de passe modifié.",
  export:"Télécharger mes données", del:"Supprimer mon compte", delAsk:"Supprimer définitivement ton compte et toutes tes données ?", delYes:"Oui, supprimer", delOk:"Compte supprimé.", cancel:"Annuler", since:function(d){return "Membre depuis le "+d}},
nl:{login:"Inloggen", signup:"Registreren", logout:"Uitloggen", profile:"Mijn profiel", demo:"Demo: er wordt niets verstuurd, het account blijft in deze browser en er wordt geen wachtwoord bewaard.",
  first:"Voornaam", last:"Achternaam", lastHint:"Enkel de initiaal is zichtbaar voor anderen.", email:"E-mail", pwd:"Wachtwoord", pwdHint:"Minstens 8 tekens.", show:"Tonen",
  age:"Ik ben 18 jaar of ouder.", agree:"Door verder te gaan aanvaard je de <a data-legal=\"terms\">gebruiksvoorwaarden</a> en bevestig je dat je het <a data-legal=\"privacy\">privacybeleid</a> gelezen hebt.", gate:"Vink het vakje hierboven aan om verder te gaan.", optT:"Optioneel, altijd aan te passen in Mijn profiel", news:"Ik wil groepsmeldingen per e-mail ontvangen (optioneel).", mailBack:"Mij mailen als ik 3 weken niet meer langskom (hoogstens 2 e-mails, altijd uit te vinken).",
  strava:"Doorgaan met Strava", or:"of met je e-mailadres", next:"Verder", back:"Terug", finish:"Account aanmaken", save:"Opslaan", forgot:"Wachtwoord vergeten?", forgotOk:"Als er een account bestaat, is er een link gestuurd om het wachtwoord te herstellen.",
  noAcc:"Nog geen account?", hasAcc:"Al geregistreerd?", step:function(n){return "Stap "+n+" van 3"},
  s1:"Je account", s2:"Je sporten en je stad", s3:"Je niveau per sport", sportsLab:"Sporten", region:"Je stad", lang:"Taal",
  levels:["Beginner","Gemiddeld","Gevorderd","Expert"], welcome:function(p){return "Welkom "+p+"! Je account is aangemaakt."}, hello:function(p){return "Fijn je terug te zien, "+p+"."}, saved:"Profiel opgeslagen.", bye:"Je bent uitgelogd.",
  errFirst:"Vul je voornaam in.", errEmail:"Dit e-mailadres lijkt niet geldig.", errPwd:"Het wachtwoord moet minstens 8 tekens hebben.", errAge:"De site is voorbehouden aan personen van 18 jaar en ouder.", errSports:"Kies minstens één sport.", errLogin:"Geen account met dit adres in deze browser. Registreer je eerst.",
  pId:"Identiteit", pSports:"Sporten en niveaus", pPriv:"Zichtbaarheid", pNotif:"Meldingen", pLinks:"Gekoppelde apps", pSec:"Beveiliging", pData:"Mijn gegevens",
  agenda:"Mijn beschikbaarheden zijn zichtbaar voor", agendaOpts:["Mijn vrienden (wederzijdse favorieten)","Niemand"], agendaHint:"Je vrienden: mensen die jij als favoriet ★ hebt en die jou ook als favoriet hebben. Ze zien de dag, het tijdslot en de gemeente, niets meer. Hoe dan ook tellen je beschikbaarheden ook mee, zonder je naam, om te weten hoeveel mensen per tijdslot vrij zijn (nooit getoond onder 3 personen).", friendsLink:"Mijn vrienden beheren", suggest:"Mij voorstellen aan mensen met wie ik vaak sport", findable:"Leden kunnen me vinden via mijn voornaam (vrienden zoeken)", notifMail:"Meldingen per e-mail", notifPush:"Meldingen op de telefoon", notifFav:"Als een favoriet een activiteit plaatst", notifMsg:"Als iemand schrijft in « Praktisch » van een van mijn groepen", notifRemind:"Mij herinneren aan mijn activiteiten (de avond ervoor rond 19 uur, of 2 uur vooraf als ik me dezelfde dag inschrijf)", notifNudge:"Mij aansporen als ik deze week nog niets gepland heb", notifMatch:"Als er in mijn buurt een groep ontstaat op een moment dat ik vrij ben", notifLead:"Als ik groepsleider ben: wie aansluit bij mijn groep, en de avond ervoor als er nog niemand is", notifAlways:"Wijzigingen, een groepsleider die afhaakt en annuleringen van mijn activiteiten komen altijd door, zodat niemand voor niets komt.", nudgeOpts:["Nooit","Elke week (donderdagavond)","Om de twee weken"], leadCall:"Mij voorstellen een groep te starten als beschikbare fietsers er geen vinden (als ik al eens een groep leidde)",
  stravaOn:"Strava gekoppeld", stravaOff:"Strava koppelen", newPwd:"Nieuw wachtwoord", changePwd:"Wachtwoord wijzigen", pwdOk:"Wachtwoord gewijzigd.",
  export:"Mijn gegevens downloaden", del:"Mijn account verwijderen", delAsk:"Je account en al je gegevens definitief verwijderen?", delYes:"Ja, verwijderen", delOk:"Account verwijderd.", cancel:"Annuleren", since:function(d){return "Lid sinds "+d}},
en:{login:"Log in", signup:"Sign up", logout:"Log out", profile:"My profile", demo:"Demo: nothing is sent, the account stays in this browser and no password is stored.",
  first:"First name", last:"Last name", lastHint:"Only your initial is visible to others.", email:"Email", pwd:"Password", pwdHint:"At least 8 characters.", show:"Show",
  age:"I am 18 or older.", agree:"By continuing, you accept the <a data-legal=\"terms\">terms of use</a> and confirm that you have read the <a data-legal=\"privacy\">privacy policy</a>.", gate:"Tick the box above to continue.", optT:"Optional, you can change this any time in My profile", news:"Send me group alerts by email (optional).", mailBack:"Email me if I stop coming for 3 weeks (2 emails at most, untick any time).",
  strava:"Continue with Strava", or:"or with your email address", next:"Continue", back:"Back", finish:"Create my account", save:"Save", forgot:"Forgot your password?", forgotOk:"If an account exists, a reset link has just been sent.",
  noAcc:"No account yet?", hasAcc:"Already signed up?", step:function(n){return "Step "+n+" of 3"},
  s1:"Your account", s2:"Your sports and town", s3:"Your level per sport", sportsLab:"Sports", region:"Your town", lang:"Language",
  levels:["Beginner","Intermediate","Experienced","Advanced"], welcome:function(p){return "Welcome "+p+"! Your account is ready."}, hello:function(p){return "Good to see you again, "+p+"."}, saved:"Profile saved.", bye:"You're logged out.",
  errFirst:"Enter your first name.", errEmail:"This email address doesn't look valid.", errPwd:"The password needs at least 8 characters.", errAge:"The site is for people aged 18 and over.", errSports:"Pick at least one sport.", errLogin:"No account with this address in this browser. Sign up first.",
  pId:"Identity", pSports:"Sports and levels", pPriv:"Visibility", pNotif:"Notifications", pLinks:"Connected apps", pSec:"Security", pData:"My data",
  agenda:"My availability is visible to", agendaOpts:["My friends (mutual favourites)","Nobody"], agendaHint:"Your friends: people you have added as a favourite ★ who have also added you. They see the day, the time slot and the town, nothing else. In any case, your availability is also used, without your name, to count how many people are free per time slot (never shown below 3 people).", friendsLink:"Manage my friends", suggest:"Suggest me to people I often do sport with", findable:"Members can find me by my first name (friend search)", notifMail:"Email alerts", notifPush:"Phone notifications", notifFav:"When a favourite posts an outing", notifMsg:"When someone writes in \"Practical info\" of one of my groups", notifRemind:"Remind me of my outings (the evening before around 7 pm, or 2 hours before if I join on the day)", notifNudge:"Nudge me when I have nothing planned yet this week", notifMatch:"When a group forms near me in a time slot when I'm free", notifLead:"When I lead a group: who joins, and the day before if nobody has yet", notifAlways:"Changes, a leader stepping down and cancellations of my outings always come through, so nobody turns up for nothing.", nudgeOpts:["Never","Every week (Thursday evening)","Every two weeks"], leadCall:"Suggest I start a group when free riders can't find one (if I've led a group before)",
  stravaOn:"Strava connected", stravaOff:"Connect Strava", newPwd:"New password", changePwd:"Change password", pwdOk:"Password changed.",
  export:"Download my data", del:"Delete my account", delAsk:"Permanently delete your account and all your data?", delYes:"Yes, delete", delOk:"Account deleted.", cancel:"Cancel", since:function(d){return "Member since "+d}},
de:{login:"Anmelden", signup:"Registrieren", logout:"Abmelden", profile:"Mein Profil", demo:"Demo: Es wird nichts gesendet, das Konto bleibt in diesem Browser und es wird kein Passwort gespeichert.",
  first:"Vorname", last:"Nachname", lastHint:"Andere sehen nur deine Initiale.", email:"E-Mail", pwd:"Passwort", pwdHint:"Mindestens 8 Zeichen.", show:"Anzeigen",
  age:"Ich bin 18 Jahre oder älter.", agree:"Wenn du fortfährst, akzeptierst du die <a data-legal=\"terms\">Nutzungsbedingungen</a> und bestätigst, dass du die <a data-legal=\"privacy\">Datenschutzerklärung</a> gelesen hast.", gate:"Setze oben das Häkchen, um fortzufahren.", optT:"Freiwillig, jederzeit in Mein Profil änderbar", news:"Gruppen-Benachrichtigungen per E-Mail erhalten (optional).", mailBack:"Mir schreiben, wenn ich 3 Wochen nicht mehr vorbeikomme (höchstens 2 E-Mails, jederzeit abwählbar).",
  strava:"Weiter mit Strava", or:"oder mit deiner E-Mail-Adresse", next:"Weiter", back:"Zurück", finish:"Konto erstellen", save:"Speichern", forgot:"Passwort vergessen?", forgotOk:"Falls ein Konto existiert, wurde ein Link zum Zurücksetzen gesendet.",
  noAcc:"Noch kein Konto?", hasAcc:"Schon registriert?", step:function(n){return "Schritt "+n+" von 3"},
  s1:"Dein Konto", s2:"Deine Sportarten und Stadt", s3:"Deine Stufe pro Sportart", sportsLab:"Sportarten", region:"Deine Stadt", lang:"Sprache",
  levels:["Einsteiger","Mittel","Fortgeschritten","Erfahren"], welcome:function(p){return "Willkommen "+p+"! Dein Konto ist erstellt."}, hello:function(p){return "Schön, dich wiederzusehen, "+p+"."}, saved:"Profil gespeichert.", bye:"Du bist abgemeldet.",
  errFirst:"Gib deinen Vornamen ein.", errEmail:"Diese E-Mail-Adresse scheint ungültig.", errPwd:"Das Passwort braucht mindestens 8 Zeichen.", errAge:"Die Seite ist Personen ab 18 Jahren vorbehalten.", errSports:"Wähle mindestens eine Sportart.", errLogin:"Kein Konto mit dieser Adresse in diesem Browser. Registriere dich zuerst.",
  pId:"Identität", pSports:"Sportarten und Stufen", pPriv:"Sichtbarkeit", pNotif:"Benachrichtigungen", pLinks:"Verbundene Apps", pSec:"Sicherheit", pData:"Meine Daten",
  agenda:"Meine Verfügbarkeit sehen", agendaOpts:["Meine Freunde (gegenseitige Favoriten)","Niemand"], agendaHint:"Deine Freunde: Personen, die du als Favorit ★ markiert hast und die dich auch markiert haben. Sie sehen Tag, Zeitfenster und Gemeinde, sonst nichts. In jedem Fall wird deine Verfügbarkeit auch ohne deinen Namen gezählt, um zu wissen, wie viele Personen pro Zeitfenster frei sind (nie unter 3 Personen angezeigt).", friendsLink:"Meine Freunde verwalten", suggest:"Mich Leuten vorschlagen, mit denen ich oft Sport mache", findable:"Mitglieder können mich über meinen Vornamen finden (Freundesuche)", notifMail:"Benachrichtigungen per E-Mail", notifPush:"Benachrichtigungen auf dem Handy", notifFav:"Wenn ein Favorit eine Aktivität veröffentlicht", notifMsg:"Wenn jemand in „Praktisches“ einer meiner Gruppen schreibt", notifRemind:"Mich an meine Aktivitäten erinnern (am Vorabend gegen 19 Uhr oder 2 Stunden vorher, wenn ich mich am selben Tag anmelde)", notifNudge:"Mich anstupsen, wenn ich diese Woche noch nichts geplant habe", notifMatch:"Wenn sich in meiner Nähe eine Gruppe in einem Zeitfenster bildet, in dem ich Zeit habe", notifLead:"Wenn ich eine Gruppe leite: wer beitritt, und am Vorabend, falls noch niemand dabei ist", notifAlways:"Änderungen, ein Rückzug der Leitung und Absagen meiner Aktivitäten kommen immer an, damit niemand umsonst kommt.", nudgeOpts:["Nie","Jede Woche (Donnerstagabend)","Alle zwei Wochen"], leadCall:"Mir vorschlagen, eine Gruppe zu starten, wenn freie Fahrer keine finden (wenn ich schon eine Gruppe geleitet habe)",
  stravaOn:"Strava verbunden", stravaOff:"Strava verbinden", newPwd:"Neues Passwort", changePwd:"Passwort ändern", pwdOk:"Passwort geändert.",
  export:"Meine Daten herunterladen", del:"Mein Konto löschen", delAsk:"Dein Konto und alle deine Daten endgültig löschen?", delYes:"Ja, löschen", delOk:"Konto gelöscht.", cancel:"Abbrechen", since:function(d){return "Mitglied seit "+d}}
};
var SG_ACC_KEY = "sg-account", SG_SESSION_KEY = "sg-session";
var SG_ME_DEMO = {prenom: ME.prenom, init: ME.init};
function SG_A(){ return ACC[LANG] || ACC.fr; }
function SG_LOAD(){ try { return JSON.parse(localStorage.getItem(SG_ACC_KEY) || "null"); } catch(e) { return null; } }
function SG_STORE(a){ try { if (a) localStorage.setItem(SG_ACC_KEY, JSON.stringify(a)); else localStorage.removeItem(SG_ACC_KEY); } catch(e) {} }
function SG_LOGGED(){ try { return localStorage.getItem(SG_SESSION_KEY) === "1" && !!SG_LOAD(); } catch(e) { return false; } }
function SG_SET_SESSION(on){ try { if (on) localStorage.setItem(SG_SESSION_KEY, "1"); else localStorage.removeItem(SG_SESSION_KEY); } catch(e) {} }
function SG_APPLY_ME(){
  var a = SG_LOGGED() ? SG_LOAD() : null;
  SG_MI = !!a && a.units === "mi";
  ME.prenom = a ? a.prenom : SG_ME_DEMO.prenom;
  ME.init = a ? (a.nom ? a.nom.charAt(0).toUpperCase() + "." : "") : SG_ME_DEMO.init;
}
var SG_ESC = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
var SG_SPORT_ORDER = function(){ return SPORT_GROUPS.main.concat(SPORT_GROUPS.others).filter(function(k){ return SPORTS[k]; }); };

/* Barre de compte : en-tête sur ordinateur, ligne « démo » sur téléphone */
function SG_ACCOUNT_BAR(){
  var A = SG_A(), a = SG_LOGGED() ? SG_LOAD() : null;
  var html = a
    ? '<button type="button" class="sga-me" data-acc="profile" title="' + A.profile + '"><span class="sga-av">' + SG_ESC(a.prenom.charAt(0).toUpperCase()) + '</span><span class="sga-name">' + SG_ESC(a.prenom) + "</span></button>"
    : '<button type="button" class="sga-btn" data-acc="login">' + A.login + '</button><button type="button" class="sga-btn sga-pri" data-acc="signup">' + A.signup + "</button>";
  [[".top", "sgacct-top"], [".demorow", "sgacct-row"]].forEach(function(p){
    var host = document.querySelector(p[0]); if (!host) return;
    var el = document.getElementById(p[1]);
    if (!el) { el = document.createElement("div"); el.id = p[1]; el.className = "sgacct " + p[1]; el.setAttribute("data-nofix", ""); if (p[0] === ".demorow") host.insertBefore(el, host.children[1] || null); else host.appendChild(el); }
    el.innerHTML = html;
    el.querySelectorAll("[data-acc]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.dataset.acc; if (k === "login") SG_LOGIN(); else if (k === "signup") SG_SIGNUP(1); else if (typeof SG_MY_PAGE === "function") SG_MY_PAGE(); else SG_PROFILE(); }); });
  });
}

/* Outils de formulaire */
function SG_FIELD(id, label, type, val, hint, attrs){
  return '<label class="sga-f" for="' + id + '"><span>' + label + "</span>" + (type === "password"
    ? '<span class="sga-pw"><input id="' + id + '" type="password" autocomplete="' + (attrs || "new-password") + '" value=""><button type="button" class="sga-show" data-show="' + id + '">' + SG_A().show + "</button></span>"
    : '<input id="' + id + '" type="' + type + '" value="' + SG_ESC(val) + '"' + (attrs ? " " + attrs : "") + ">") + (hint ? '<small class="sga-hint">' + hint + "</small>" : "") + "</label>";
}
function SG_CHECK(id, html, on){ return '<label class="sga-c"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "><span>" + html + "</span></label>"; }
function SG_ERR(el, msg){ var e = el.querySelector(".sga-err"); if (e) { e.textContent = msg || ""; e.hidden = !msg; } return !msg; }
function SG_WIRE(el){
  el.querySelectorAll("[data-show]").forEach(function(b){ b.addEventListener("click", function(){ var i = el.querySelector("#" + b.dataset.show); i.type = i.type === "password" ? "text" : "password"; }); });
  SG_LEGAL_LINKS(el); SG_GATE_WIRE(el); SG_PLACE_WIRE(el);
}
/* Conditions et confidentialité ouvertes PAR-DESSUS le formulaire : rien de ce qui est déjà rempli n'est perdu */
function SG_LEGAL_LINKS(el){
  el.querySelectorAll("a[data-legal]").forEach(function(x){ if (x.dataset.w) return; x.dataset.w = "1"; x.href = "#legal-" + x.dataset.legal; x.addEventListener("click", function(e){ e.preventDefault(); SG_LEGAL_OVER(x.dataset.legal, x); }); });
}
function SG_LEGAL_OVER(k, from){
  var L = LEGAL[LANG] || LEGAL.fr, p = L.pages[k], old = document.getElementById("sgldoc"); if (!p) return; if (old) old.remove();
  var el = document.createElement("div"); el.id = "sgldoc"; el.className = "sglegal"; el.setAttribute("data-nofix", "");
  el.innerHTML = '<div class="sgl-card" role="dialog" aria-modal="true" aria-labelledby="sgldoc-t"><div class="sgl-head"><h2 id="sgldoc-t">' + p[0] + '</h2><button type="button" class="sgl-x" aria-label="' + L.close + '">×</button></div><div class="sgl-body">' + p[1] + '<p class="sgl-upd">' + L.updated + "</p></div></div>";
  document.body.appendChild(el);
  var close = function(){ window.removeEventListener("keydown", key_, true); el.remove(); if (from && from.isConnected) from.focus(); };
  var key_ = function(e){ if (e.key === "Escape") { e.stopImmediatePropagation(); close(); } };
  window.addEventListener("keydown", key_, true);
  el.addEventListener("click", function(e){ if (e.target === el || e.target.closest(".sgl-x")) close(); });
  el.querySelectorAll(".sgl-body a[data-legal]").forEach(function(x){ x.href = "#legal-" + x.dataset.legal; x.addEventListener("click", function(e){ e.preventDefault(); SG_LEGAL_OVER(x.dataset.legal, from); }); });
  el.querySelector(".sgl-x").focus();
}
/* Une seule case obligatoire (18 ans et plus), juste au-dessus du bouton : bouton grisé tant qu'elle n'est pas cochée */
function SG_AGREE(){ return '<p class="sga-agree">' + SG_A().agree + "</p>"; }
function SG_GATE(on){ var A = SG_A(); return '<div class="sga-gate">' + SG_CHECK("a-age", A.age, on) + '<p class="sga-gate-msg" id="a-age-msg" role="alert"></p></div>' + SG_AGREE(); }
function SG_GATE_BTN(el){ return el.querySelector("[data-next], [data-q-go], [data-g-done]"); }
function SG_GATE_WIRE(el){
  var g = el.querySelector(".sga-gate"), b = SG_GATE_BTN(el); if (!g || !b) return; var i = g.querySelector("#a-age"), m = g.querySelector(".sga-gate-msg");
  i.setAttribute("aria-describedby", "a-age-msg"); i.required = true;
  var paint = function(){ b.setAttribute("aria-disabled", String(!i.checked)); if (i.checked) { g.classList.remove("bad"); i.removeAttribute("aria-invalid"); m.textContent = ""; } };
  i.addEventListener("change", paint); paint();
}
/* true si la case est cochée ; sinon : message, contour rouge et retour sur la case */
function SG_GATE_OK(el){
  var g = el.querySelector(".sga-gate"); if (!g) return true; var i = g.querySelector("#a-age"); if (i.checked) return true;
  g.classList.add("bad"); i.setAttribute("aria-invalid", "true"); g.querySelector(".sga-gate-msg").textContent = SG_A().gate; i.focus(); i.scrollIntoView({block:"center", behavior:"smooth"}); return false;
}
/* E-mails facultatifs : jamais cochés d'avance */
function SG_OPTINS(news, back){ var A = SG_A(); return '<fieldset class="sga-opt"><legend>' + A.optT + "</legend>" + SG_CHECK("a-news", A.news, news === true) + SG_CHECK("a-mailback", A.mailBack, back === true) + "</fieldset>"; }
/* Ville du profil (sports/monde.js) */
function SG_REGION(id, key){ return '<div class="sga-f"><label for="' + id + '-q"><span>' + SG_A().region + "</span></label>" + SG_PLACE_FIELD(id, key, "town") + "</div>"; }
function SG_DRAFT_READ(el){ var v = function(id){ var i = el.querySelector("#" + id); return i ? (i.type === "checkbox" ? i.checked : i.value) : undefined; };
  return Object.assign({}, SG_DRAFT, {prenom:v("a-first"), nom:v("a-last"), email:v("a-email")}); }
var SG_STRAVA_BTN = function(){ return '<button type="button" class="sga-strava" data-strava><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M15.4 17.9l-2.1-4.1h-3.1l5.2 10.2 5.2-10.2h-3.1zM10.2 2L3.3 15.4h4.1l2.8-5.4 2.8 5.4h4.1z"/></svg>' + SG_A().strava + '</button><div class="sga-or"><span>' + SG_A().or + "</span></div>"; };

/* « Comment me reconnaître » (docs/strategie-test.md, décision 4) : texte court, montré seulement aux membres d'une même sortie */
var LOOK_L = {
  fr:{lab:"Comment me reconnaître (facultatif)", ph:"Ex. : maillot rouge, vélo gris", hint:"Visible seulement des membres de tes sorties, une fois dans le même groupe. 80 caractères maximum."},
  nl:{lab:"Hoe herken je mij (optioneel)", ph:"Bv.: rood shirt, grijze fiets", hint:"Enkel zichtbaar voor de leden van je ritten, zodra jullie in dezelfde groep zitten. Maximaal 80 tekens."},
  en:{lab:"How to recognise me (optional)", ph:"E.g. red jersey, grey bike", hint:"Only visible to members of your rides, once you're in the same group. 80 characters max."},
  de:{lab:"Woran man mich erkennt (freiwillig)", ph:"Z. B.: rotes Trikot, graues Rad", hint:"Nur für Mitglieder deiner Ausfahrten sichtbar, sobald ihr in derselben Gruppe seid. Höchstens 80 Zeichen."}
};
function LOOK_T(){ return LOOK_L[LANG] || LOOK_L.fr; }
function LOOK_FIELD(id, val){ var L = LOOK_T(); return SG_FIELD(id, L.lab, "text", val || "", L.hint, 'maxlength="80" autocomplete="off" placeholder="' + SG_ESC(L.ph) + '"'); }
function LOOK_READ(el, id){ var i = el.querySelector("#" + id); return i ? i.value.replace(/\s+/g, " ").trim().slice(0, 80) : undefined; }

/* Inscription en 3 étapes */
var SG_DRAFT = {}, SG_STEP = 1;
function SG_SIGNUP(step, draft){
  var A = SG_A(); SG_STEP = step; if (draft) SG_DRAFT = draft; if (step === 1 && !draft && !SG_DRAFT._started) SG_DRAFT = {_started:true, sports:[SPORT_KEY], levels:{}, region:SG_MODE === "test" ? "tournai" : "namur", lang:LANG};
  var d = SG_DRAFT, body;
  if (step === 1) body = SG_STRAVA_BTN() +
    '<div class="sga-row">' + SG_FIELD("a-first", A.first, "text", d.prenom, "", 'autocomplete="given-name" required') + SG_FIELD("a-last", A.last, "text", d.nom, A.lastHint, 'autocomplete="family-name"') + "</div>" +
    SG_FIELD("a-email", A.email, "email", d.email, "", 'autocomplete="email" required') + SG_FIELD("a-pwd", A.pwd, "password", "", A.pwdHint) + SG_AGREE();
  else if (step === 2) body =
    '<fieldset class="sga-sports"><legend>' + A.sportsLab + "</legend>" + SG_SPORT_ORDER().map(function(k){ return '<label><input type="checkbox" name="a-sport" value="' + k + '"' + (d.sports.indexOf(k) >= 0 ? " checked" : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></label>"; }).join("") + "</fieldset>" +
    '<div class="sga-row">' + SG_REGION("a-region", d.region) +
    '<label class="sga-f" for="a-lang"><span>' + A.lang + '</span><select id="a-lang">' + [["fr","Français"],["nl","Nederlands"],["en","English"],["de","Deutsch"]].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === d.lang ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label></div>";
  else body = d.sports.map(function(k){ var lv = d.levels[k] || 2;
    return '<div class="sga-lv"><span class="sga-lvs">' + SPORT_EMBLEM[k] + SPORTS[k].name[LANG] + '</span><div class="sga-seg" role="radiogroup">' + A.levels.map(function(t, i){ return '<label><input type="radio" name="lv-' + k + '" value="' + (i + 1) + '"' + (lv === i + 1 ? " checked" : "") + "><span>" + t + "</span></label>"; }).join("") + "</div>" + (REF_FIELDS[k] ? '<details class="sga-refd"' + ((d.refs || {})[k] ? " open" : "") + "><summary>" + REF_T().title + " (" + REF_T().opt + ")</summary>" + SG_REF_FORM(k, (d.refs || {})[k], "su") + "</details>" : "") + "</div>"; }).join("") + LOOK_FIELD("a-look", d.look) + SG_OPTINS(d.news, d.mailBack) + SG_GATE(false);
  var el = SG_PANEL(A.signup, '<p class="sga-step">' + A.step(step) + " · " + A["s" + step] + "</p>" + body +
    '<p class="sga-err" role="alert" hidden></p><div class="sga-actions">' + (step > 1 ? '<button type="button" class="btn btn-ghost" data-prev>' + A.back + "</button>" : "") +
    '<button type="button" class="btn btn-main" data-next>' + (step === 3 ? A.finish : A.next) + "</button></div>" +
    (step === 1 ? '<p class="sga-swap">' + A.hasAcc + ' <button type="button" class="sga-link" data-swap>' + A.login + "</button></p>" : "") + '<p class="sga-demo">' + A.demo + "</p>");
  SG_WIRE(el);
  if (step === 3) SG_REF_WIRE(el, "su", function(k){ var r = el.querySelector('input[name="lv-' + k + '"]:checked'); return r ? +r.value : 2; }, function(){ return !!SG_DRAFT.strava; });
  var sw = el.querySelector("[data-swap]"); if (sw) sw.addEventListener("click", function(){ SG_LOGIN(); });
  var st = el.querySelector("[data-strava]"); if (st) st.addEventListener("click", function(){ var dd = SG_DRAFT_READ(el); dd.strava = true; dd.prenom = dd.prenom || SG_ME_DEMO.prenom; SG_SIGNUP(2, dd); });
  var pv = el.querySelector("[data-prev]"); if (pv) pv.addEventListener("click", function(){ SG_SIGNUP(step - 1); });
  el.querySelector("[data-next]").addEventListener("click", function(){
    if (step === 1) {
      var dd = SG_DRAFT_READ(el), pwd = el.querySelector("#a-pwd").value;
      if (!SG_ERR(el, !dd.prenom.trim() ? A.errFirst : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dd.email) ? A.errEmail : pwd.length < 8 ? A.errPwd : "")) return;
      dd.prenom = dd.prenom.trim(); dd.nom = (dd.nom || "").trim(); SG_SIGNUP(2, dd);
    } else if (step === 2) {
      var sp = [].slice.call(el.querySelectorAll('input[name="a-sport"]:checked')).map(function(i){ return i.value; });
      if (!SG_ERR(el, sp.length ? "" : A.errSports)) return;
      SG_DRAFT.sports = sp; SG_DRAFT.region = el.querySelector("#a-region").value; SG_DRAFT.lang = el.querySelector("#a-lang").value; SG_SIGNUP(3);
    } else {
      if (!SG_GATE_OK(el)) return;
      SG_DRAFT.news = el.querySelector("#a-news").checked; SG_DRAFT.mailBack = el.querySelector("#a-mailback").checked;
      SG_DRAFT.sports.forEach(function(k){ var r = el.querySelector('input[name="lv-' + k + '"]:checked'); SG_DRAFT.levels[k] = r ? +r.value : 2; });
      SG_DRAFT.refs = {}; SG_DRAFT.sports.forEach(function(k){ if (REF_FIELDS[k]) { var rr = SG_REF_READ(el, k, "su"); if (rr) SG_DRAFT.refs[k] = rr; } });
      var lk = LOOK_READ(el, "a-look"); if (lk) SG_DRAFT.look = lk;
      var acc = {look:SG_DRAFT.look || "", prenom:SG_DRAFT.prenom, nom:SG_DRAFT.nom || "", email:SG_DRAFT.email || "", news:!!SG_DRAFT.news, strava:!!SG_DRAFT.strava, sports:SG_DRAFT.sports, levels:SG_DRAFT.levels,
        region:SG_DRAFT.region, lang:SG_DRAFT.lang, refs:SG_DRAFT.refs || {}, refVis:1, agenda:1, suggest:true, findable:true, notifMail:!!SG_DRAFT.news, mailBack:SG_DRAFT.mailBack === true, accept:{terms:SG_TERMS_VERSION, privacy:SG_TERMS_VERSION, adult:true, at:new Date().toISOString()}, notifPush:true, notifFav:true, notifMsg:true, created:new Date().toISOString().slice(0, 10)};
      SG_STORE(acc); SG_SET_SESSION(true); SG_DRAFT = {};
      document.getElementById("sglegal").hidden = true;
      if (acc.lang !== LANG) { LANG = acc.lang; try { localStorage.setItem("dg-lang", LANG); } catch(e) {} }
      SG_APPLY_ME(); rerender(); toast(SG_A().welcome(acc.prenom));
    }
  });
}

/* Connexion */
function SG_LOGIN(){
  var A = SG_A(), saved = SG_LOAD();
  var el = SG_PANEL(A.login, SG_STRAVA_BTN() + SG_FIELD("l-email", A.email, "email", saved ? saved.email : "", "", 'autocomplete="email"') + SG_FIELD("l-pwd", A.pwd, "password", "", "", "current-password") +
    '<button type="button" class="sga-link" data-forgot>' + A.forgot + '</button><p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-go-login>' + A.login + "</button></div>" +
    '<p class="sga-swap">' + A.noAcc + ' <button type="button" class="sga-link" data-swap>' + A.signup + '</button></p><p class="sga-demo">' + A.demo + "</p>");
  SG_WIRE(el);
  el.querySelector("[data-swap]").addEventListener("click", function(){ SG_DRAFT = {}; SG_SIGNUP(1); });
  el.querySelector("[data-forgot]").addEventListener("click", function(){ toast(A.forgotOk); });
  var ok = function(){ SG_SET_SESSION(true); document.getElementById("sglegal").hidden = true; SG_APPLY_ME(); rerender(); toast(A.hello(SG_LOAD().prenom)); };
  el.querySelector("[data-strava]").addEventListener("click", function(){ if (saved) ok(); else SG_ERR(el, A.errLogin); });
  el.querySelector("[data-go-login]").addEventListener("click", function(){
    var em = el.querySelector("#l-email").value.trim().toLowerCase(), pw = el.querySelector("#l-pwd").value;
    if (!SG_ERR(el, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? A.errEmail : pw.length < 8 ? A.errPwd : !saved || saved.email.toLowerCase() !== em ? A.errLogin : "")) return;
    ok();
  });
}

/* Profil */
function SG_PROFILE(){
  var A = SG_A(), a = SG_LOAD(); if (!a) return SG_LOGIN();
  var sec = function(t, h){ return '<section class="sga-sec"><h3>' + t + "</h3>" + h + "</section>"; };
  var html =
    '<div class="sga-head"><span class="sga-av big">' + SG_ESC(a.prenom.charAt(0).toUpperCase()) + "</span><div><b>" + SG_ESC(a.prenom) + " " + SG_ESC(a.nom ? a.nom.charAt(0) + "." : "") + "</b><small>" + A.since(fmtDate(a.created, {day:"numeric", month:"long", year:"numeric"})) + "</small></div></div>" +
    sec(A.pId, '<div class="sga-row">' + SG_FIELD("p-first", A.first, "text", a.prenom, "", 'autocomplete="given-name"') + SG_FIELD("p-last", A.last, "text", a.nom, A.lastHint, 'autocomplete="family-name"') + "</div>" + SG_FIELD("p-email", A.email, "email", a.email, "", 'autocomplete="email"') +
      '<div class="sga-row">' + SG_REGION("p-region", a.region) +
      '<label class="sga-f" for="p-lang"><span>' + A.lang + '</span><select id="p-lang">' + [["fr","Français"],["nl","Nederlands"],["en","English"],["de","Deutsch"]].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === a.lang ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label></div>" +
      '<label class="sga-f" for="p-units"><span>' + SG_MO("units") + '</span><select id="p-units"><option value="km">' + SG_MO("km") + '</option><option value="mi"' + (a.units === "mi" ? " selected" : "") + ">" + SG_MO("mi") + "</option></select></label>" + LOOK_FIELD("p-look", a.look)) +
    sec(A.pSports, SG_SPORT_ORDER().map(function(k){ var on = a.sports.indexOf(k) >= 0, lv = a.levels[k] || 2;
      return '<div class="sga-lv"><label class="sga-lvs"><input type="checkbox" name="p-sport" value="' + k + '"' + (on ? " checked" : "") + ">" + SPORT_EMBLEM[k] + SPORTS[k].name[LANG] + '</label><div class="sga-seg">' + A.levels.map(function(t, i){ return '<label><input type="radio" name="plv-' + k + '" value="' + (i + 1) + '"' + (lv === i + 1 ? " checked" : "") + "><span>" + t + "</span></label>"; }).join("") + "</div></div>"; }).join("")) +
    sec(REF_T().title, '<p class="sga-hint">' + REF_T().lead + "</p>" + a.sports.filter(function(k){ return REF_FIELDS[k]; }).map(function(k){ return '<h4 class="sga-refh">' + SPORT_EMBLEM[k] + SPORTS[k].name[LANG] + "</h4>" + SG_REF_FORM(k, (a.refs || {})[k], "pr"); }).join("") +
      '<label class="sga-f" for="p-refvis"><span>' + REF_T().vis + '</span><select id="p-refvis">' + REF_T().visOpts.map(function(t, i){ return '<option value="' + i + '"' + (+(a.refVis || 0) === i ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></label>") +
    sec(A.pPriv, '<label class="sga-f" for="p-agenda"><span>' + A.agenda + '</span><select id="p-agenda">' + A.agendaOpts.map(function(t, i){ return '<option value="' + i + '"' + (+a.agenda === i ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></label>" + '<p class="sga-hint">' + A.agendaHint + ' <a href="#cyclos" class="sga-friends" data-close-panel>' + A.friendsLink + " →</a></p>" + SG_CHECK("p-suggest", A.suggest, a.suggest) + SG_CHECK("p-findable", A.findable, a.findable !== false)) +
    sec(A.pNotif, SG_CHECK("p-mail", A.notifMail, a.notifMail) + SG_CHECK("p-mailback", A.mailBack, a.mailBack === true) + '<div data-push-box>' + SG_CHECK("p-push", A.notifPush, a.notifPush) + "</div>" + SG_CHECK("p-fav", A.notifFav, a.notifFav) + SG_CHECK("p-msg", A.notifMsg, a.notifMsg !== false) + SG_CHECK("p-remind", A.notifRemind, a.notifRemind !== false) + SG_CHECK("p-match", A.notifMatch, a.notifMatch !== false) + SG_CHECK("p-lead", A.notifLead, a.notifLead !== false) +
      '<label class="sga-f" for="p-nudge"><span>' + A.notifNudge + '</span><select id="p-nudge">' + A.nudgeOpts.map(function(t, i){ return '<option value="' + i + '"' + ((a.notifNudge == null ? 1 : +a.notifNudge) === i ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></label>" + (SPORT_KEY === "padel" ? "" : SG_CHECK("p-leadcall", A.leadCall, a.leadCall !== false)) + '<p class="sga-hint">' + A.notifAlways + "</p>") +
    sec(A.pLinks, '<button type="button" class="sga-strava' + (a.strava ? " on" : "") + '" data-strava>' + (a.strava ? "✓ " + A.stravaOn : A.stravaOff) + "</button>") +
    sec(A.pSec, SG_FIELD("p-pwd", A.newPwd, "password", "", A.pwdHint) + '<button type="button" class="btn btn-ghost" data-pwd>' + A.changePwd + "</button>") +
    sec(A.pData, '<div class="sga-actions left"><button type="button" class="btn btn-ghost" data-export>⤓ ' + A.export + '</button><button type="button" class="btn btn-ghost sga-danger" data-del>' + A.del + '</button></div><div class="sga-confirm" hidden><p>' + A.delAsk + '</p><div class="sga-actions left"><button type="button" class="btn btn-ghost" data-del-no>' + A.cancel + '</button><button type="button" class="btn sga-danger-fill" data-del-yes>' + A.delYes + "</button></div></div>") +
    (typeof supportBox === "function" ? supportBox() : "") +
    '<p class="sga-err" role="alert" hidden></p><div class="sga-actions sticky"><button type="button" class="btn btn-ghost" data-logout>' + A.logout + '</button><button type="button" class="btn btn-main" data-save>' + A.save + "</button></div>" +
    '<p class="sga-demo">' + A.demo + "</p>";
  var el = SG_PANEL(A.profile, html); SG_WIRE(el);
  SG_REF_WIRE(el, "pr", function(k){ var r = el.querySelector('input[name="plv-' + k + '"]:checked'); return r ? +r.value : 2; }, function(){ return !!a.strava; });
  var close = function(){ document.getElementById("sglegal").hidden = true; };
  el.querySelector("[data-strava]").addEventListener("click", function(e){ a.strava = !a.strava; e.currentTarget.classList.toggle("on", a.strava); e.currentTarget.textContent = a.strava ? "✓ " + A.stravaOn : A.stravaOff; });
  el.querySelector("[data-pwd]").addEventListener("click", function(){ var v = el.querySelector("#p-pwd").value; if (!SG_ERR(el, v.length < 8 ? A.errPwd : "")) return; el.querySelector("#p-pwd").value = ""; toast(A.pwdOk); });
  el.querySelector("[data-export]").addEventListener("click", function(){
    var blob = new Blob([JSON.stringify(Object.assign({exported:new Date().toISOString(), service:SPORT_BUILD.brand}, SG_LOAD()), null, 2)], {type:"application/json"});
    var u = URL.createObjectURL(blob), x = document.createElement("a"); x.href = u; x.download = "sportsgroup-mes-donnees.json"; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 1000);
  });
  el.querySelector("[data-del]").addEventListener("click", function(){ el.querySelector(".sga-confirm").hidden = false; });
  el.querySelector("[data-del-no]").addEventListener("click", function(){ el.querySelector(".sga-confirm").hidden = true; });
  el.querySelector("[data-del-yes]").addEventListener("click", function(){ SG_STORE(null); SG_SET_SESSION(false); close(); SG_APPLY_ME(); rerender(); toast(A.delOk); });
  el.querySelector("[data-logout]").addEventListener("click", function(){ SG_SET_SESSION(false); close(); SG_APPLY_ME(); rerender(); toast(A.bye); });
  el.querySelector("[data-save]").addEventListener("click", function(){
    var v = function(id){ return el.querySelector("#" + id); }, sp = [].slice.call(el.querySelectorAll('input[name="p-sport"]:checked')).map(function(i){ return i.value; });
    var first = v("p-first").value.trim(), email = v("p-email").value.trim();
    if (!SG_ERR(el, !first ? A.errFirst : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? A.errEmail : !sp.length ? A.errSports : "")) return;
    a.prenom = first; a.nom = v("p-last").value.trim(); a.email = email; a.region = v("p-region").value || a.region; a.lang = v("p-lang").value; a.units = v("p-units").value === "mi" ? "mi" : "km";
    a.sports = sp; sp.forEach(function(k){ var r = el.querySelector('input[name="plv-' + k + '"]:checked'); a.levels[k] = r ? +r.value : 2; });
    a.refs = a.refs || {}; Object.keys(REF_FIELDS).forEach(function(k){ if (el.querySelector('[data-ref-sport="' + k + '"]')) { var r = SG_REF_READ(el, k, "pr"); if (r) a.refs[k] = r; else delete a.refs[k]; } });
    a.refVis = +v("p-refvis").value;
    var lk = LOOK_READ(el, "p-look"); if (lk !== undefined) a.look = lk;
        a.agenda = +v("p-agenda").value; a.suggest = v("p-suggest").checked; if (v("p-findable")) a.findable = v("p-findable").checked; a.notifMail = v("p-mail").checked; if (v("p-mailback")) a.mailBack = v("p-mailback").checked; if (v("p-push")) a.notifPush = v("p-push").checked; a.notifFav = v("p-fav").checked; a.notifMsg = v("p-msg").checked; a.notifRemind = v("p-remind").checked; if (v("p-match")) a.notifMatch = v("p-match").checked; if (v("p-lead")) a.notifLead = v("p-lead").checked; a.notifNudge = +v("p-nudge").value; if (v("p-leadcall")) a.leadCall = v("p-leadcall").checked;
    SG_STORE(a); close();
    if (a.lang !== LANG) { LANG = a.lang; try { localStorage.setItem("dg-lang", LANG); } catch(e) {} }
    SG_APPLY_ME(); rerender(); toast(SG_A().saved);
  });
}
SG_APPLY_ME();
(function(){ var h = (location.hash || "").slice(1); if (h === "inscription" || h === "signup") setTimeout(function(){ SG_SIGNUP(1); }, 0); else if (h === "connexion" || h === "login") setTimeout(SG_LOGIN, 0); })();
