/* ---------- Pied de page, pages légales et installation de l'appli ----------
   Les textes juridiques sont dans sports/legal/*.html (source unique, voir sports/legal/LISEZMOI.md),
   injectés par build.py dans LEGAL_DOCS. Textes à faire relire par un avocat avant l'ouverture au public. */

/* Identité de l'exploitant et paramètres repris dans tous les textes. Une valeur vide s'affiche « [à compléter] ». */
var SG_ORG = {
  EXPLOITANT: "",                 // ex. « Martin Dupont » (personne physique) ou « SportsGroup SRL »
  FORME: "",                      // ex. « personne physique exerçant à titre indépendant » ou « société à responsabilité limitée »
  ADRESSE: "",                    // adresse en Belgique (siège ou domiciliation)
  BCE: "",                        // numéro d'entreprise, ex. 0123.456.789
  TVA: "",                        // ex. « BE 0123.456.789 » ou « non assujetti (franchise des petites entreprises) »
  MENTION_TVA: "",                // en franchise : « Régime particulier de franchise des petites entreprises : TVA non applicable (art. 56bis du Code de la TVA). »
  RESP_PUBLICATION: "",           // prénom et nom
  EMAIL: "contact@sportsgroup.be",
  EMAIL_PRIVACY: "privacy@sportsgroup.be",
  EMAIL_ABUSE: "signalement@sportsgroup.be",
  EMAIL_PRESTATAIRE: "OVHcloud (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France)", // envoi par la boîte OVH admin@sportsgroup.be (SMTP ssl0.ovh.net), réglé dans Supabase
  PAIEMENT: "",                   // ex. « Mollie B.V. (Amsterdam) » ou « Stripe Payments Europe Ltd (Dublin) »
  PRIX_MOIS: "3,99 €",
  PRIX_AN: "29,99 €",
  PLAFOND_PARRAINAGE: "6 mois offerts par année civile",
  DATE: "28 décembre 2026"
};
var SG_TERMS_VERSION = "2026-12-28";   // à changer à chaque modification de fond des CGU ou de la politique de confidentialité
var TODO = function(t){ return '<mark class="sg-fill">[' + t + ']</mark>'; };
function SG_O(k){ return SG_ORG[k] ? SG_ORG[k] : TODO("à compléter : " + k.toLowerCase().replace(/_/g, " ")); }
function SG_DOC(name){
  var h = (typeof LEGAL_DOCS !== "undefined" && LEGAL_DOCS[name]) || "";
  return h.replace(/\{\{([A-Z_]+)\}\}/g, function(_, k){ return SG_O(k); });
}
/* Pages juridiques : clé du pied de page → fichier de sports/legal/ */
var SG_DOCS = {legal:"mentions", terms:"cgu", sales:"cgv", privacy:"confidentialite", cookies:"cookies", a11y:"accessibilite", contact:"contact"};
var SG_TR_NOTE = {
  nl:"<p class=\"sgl-note\"><b>Vertaling volgt.</b> De Nederlandse vertaling van deze tekst wordt gepubliceerd zodra de Franse versie juridisch is nagekeken. Hieronder vind je de officiële Franse tekst. Vragen? Schrijf ons in het Nederlands. Bij een ongeval of onmiddellijk gevaar: bel <b>112</b>.</p>",
  en:"<p class=\"sgl-note\"><b>Translation coming.</b> The English version of this text will be published once the French version has been legally reviewed. The official French text is below. Questions? Write to us in English. In case of an accident or immediate danger, call <b>112</b>.</p>",
  de:"<p class=\"sgl-note\"><b>Übersetzung folgt.</b> Die deutsche Fassung dieses Textes wird veröffentlicht, sobald die französische Fassung juristisch geprüft ist. Unten steht der offizielle französische Text. Fragen? Schreib uns auf Deutsch. Bei einem Unfall oder unmittelbarer Gefahr: <b>112</b> anrufen.</p>"
};
var SG_DOC_TITLES = {
  fr:{legal:"Mentions légales", terms:"Conditions générales d'utilisation", sales:"Conditions générales de vente Plus", privacy:"Politique de confidentialité", cookies:"Cookies et stockage local", a11y:"Accessibilité", contact:"Contact et signalements"},
  nl:{legal:"Wettelijke vermeldingen", terms:"Algemene gebruiksvoorwaarden", sales:"Algemene verkoopvoorwaarden Plus", privacy:"Privacybeleid", cookies:"Cookies en lokale opslag", a11y:"Toegankelijkheid", contact:"Contact en meldingen"},
  en:{legal:"Legal notice", terms:"Terms of use", sales:"Plus terms of sale", privacy:"Privacy policy", cookies:"Cookies and local storage", a11y:"Accessibility", contact:"Contact and reports"},
  de:{legal:"Impressum", terms:"Nutzungsbedingungen", sales:"Verkaufsbedingungen Plus", privacy:"Datenschutzerklärung", cookies:"Cookies und lokaler Speicher", a11y:"Barrierefreiheit", contact:"Kontakt und Meldungen"}
};
var LEGAL = {
fr:{
  foot:{about:"Qui sommes-nous",legal:"Mentions légales",terms:"Conditions d'utilisation",sales:"Conditions de vente Plus",privacy:"Confidentialité",cookies:"Cookies",a11y:"Accessibilité",contact:"Contact",install:"Installer l'appli",rights:"Tous droits réservés",demo:"Site de démonstration : les groupes et les membres affichés sont fictifs.",sports:"Nos sites"},
  close:"Fermer", updated:"Dernière mise à jour : " + SG_ORG.DATE,
  inst:{title:"Installer SportsGroup",lead:"Ajoute l'appli sur ton écran d'accueil ou ton bureau : elle s'ouvre dans sa propre fenêtre, avec le logo de ton sport.",ios:"<b>iPhone et iPad (Safari)</b> : touche le bouton Partager, puis « Sur l'écran d'accueil ».",android:"<b>Android (Chrome)</b> : menu ⋮, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».",desktop:"<b>Ordinateur (Chrome, Edge)</b> : clique sur l'icône d'installation à droite de la barre d'adresse, ou menu ⋮ puis « Installer SportsGroup ».",done:"L'appli est installée.",btn:"Installer maintenant"},
  pages:{
  about:["Qui sommes-nous",
   "<p>SportsGroup est né en Belgique d'un constat simple : on se motive mieux à plusieurs, mais trouver des partenaires au bon moment, au bon endroit et au bon niveau reste compliqué. Les groupes sur les réseaux sociaux sont trop restreints et les sorties de club n'ont pas toujours lieu quand on est libre.</p>"+
   "<p>Le principe : tu publies ton intention (jour, heure, lieu, durée, allure ou niveau), et SportsGroup te propose les personnes qui veulent la même chose, ou crée le groupe pour toi. Vélo, course à pied, randonnée, natation, muscu : un site par sport, une seule communauté.</p>"+
   "<h3>Nos engagements</h3><ul><li>Pas un site de rencontre : on se retrouve pour faire du sport, c'est tout.</li><li>La sécurité n'est jamais payante, et les défis publics restent gratuits.</li><li>Tes listes de favoris et de personnes évitées restent privées.</li><li>Le site existe en français, en néerlandais, en anglais et en allemand.</li></ul>"+
   "<p>SportsGroup est un projet indépendant fondé par "+SG_O("EXPLOITANT")+".</p>"]
  }},
nl:{
  foot:{about:"Over ons",legal:"Wettelijke vermeldingen",terms:"Gebruiksvoorwaarden",sales:"Verkoopvoorwaarden Plus",privacy:"Privacy",cookies:"Cookies",a11y:"Toegankelijkheid",contact:"Contact",install:"App installeren",rights:"Alle rechten voorbehouden",demo:"Demosite: de getoonde groepen en leden zijn fictief.",sports:"Onze sites"},
  close:"Sluiten", updated:"Laatst bijgewerkt: " + SG_TERMS_VERSION.split("-").reverse().join("/"),
  inst:{title:"SportsGroup installeren",lead:"Zet de app op je startscherm of bureaublad: ze opent in een eigen venster, met het logo van je sport.",ios:"<b>iPhone en iPad (Safari)</b>: tik op Delen en dan op « Zet op beginscherm ».",android:"<b>Android (Chrome)</b>: menu ⋮, dan « App installeren » of « Toevoegen aan startscherm ».",desktop:"<b>Computer (Chrome, Edge)</b>: klik op het installatie-icoon rechts in de adresbalk, of menu ⋮ en dan « SportsGroup installeren ».",done:"De app is geïnstalleerd.",btn:"Nu installeren"},
  pages:{
  about:["Over ons","<p>SportsGroup ontstond in België vanuit een eenvoudige vaststelling: samen motiveer je je beter, maar partners vinden op het juiste moment, op de juiste plek en op het juiste niveau blijft lastig.</p><p>Het principe: je plaatst je plan (dag, uur, plaats, duur, tempo of niveau) en SportsGroup stelt mensen voor die hetzelfde willen, of maakt de groep voor je aan. Fietsen, lopen, wandelen, zwemmen, fitness: één site per sport, één gemeenschap.</p><h3>Onze beloften</h3><ul><li>Geen datingsite: we spreken af om te sporten, meer niet.</li><li>Veiligheid is nooit betalend en publieke uitdagingen blijven gratis.</li><li>Je lijsten met favorieten en vermeden personen blijven privé.</li><li>De site bestaat in het Frans, Nederlands, Engels en Duits.</li></ul><p>SportsGroup is een onafhankelijk project, opgericht door "+SG_O("EXPLOITANT")+".</p>"]
  }},
en:{
  foot:{about:"About us",legal:"Legal notice",terms:"Terms of use",sales:"Plus terms of sale",privacy:"Privacy",cookies:"Cookies",a11y:"Accessibility",contact:"Contact",install:"Install the app",rights:"All rights reserved",demo:"Demo site: the groups and members shown are fictional.",sports:"Our sites"},
  close:"Close", updated:"Last updated: " + SG_TERMS_VERSION.split("-").reverse().join("/"),
  inst:{title:"Install SportsGroup",lead:"Add the app to your home screen or desktop: it opens in its own window, with your sport's logo.",ios:"<b>iPhone and iPad (Safari)</b>: tap Share, then « Add to Home Screen ».",android:"<b>Android (Chrome)</b>: menu ⋮, then « Install app » or « Add to Home screen ».",desktop:"<b>Computer (Chrome, Edge)</b>: click the install icon on the right of the address bar, or menu ⋮ then « Install SportsGroup ».",done:"The app is installed.",btn:"Install now"},
  pages:{
  about:["About us","<p>SportsGroup was born in Belgium from a simple observation: we stay more motivated together, but finding partners at the right time, place and level is still hard.</p><p>How it works: you post your plan (day, time, place, length, pace or level) and SportsGroup suggests people who want the same, or creates the group for you. Cycling, running, hiking, swimming, gym: one site per sport, one community.</p><h3>Our commitments</h3><ul><li>Not a dating site: we meet to do sport, that's all.</li><li>Safety is never paid for, and public challenges stay free.</li><li>Your favourites and avoided lists stay private.</li><li>The site is available in French, Dutch, English and German.</li></ul><p>SportsGroup is an independent project founded by "+SG_O("EXPLOITANT")+".</p>"]
  }},
de:{
  foot:{about:"Über uns",legal:"Impressum",terms:"Nutzungsbedingungen",sales:"Verkaufsbedingungen Plus",privacy:"Datenschutz",cookies:"Cookies",a11y:"Barrierefreiheit",contact:"Kontakt",install:"App installieren",rights:"Alle Rechte vorbehalten",demo:"Demoseite: Die angezeigten Gruppen und Mitglieder sind fiktiv.",sports:"Unsere Seiten"},
  close:"Schließen", updated:"Zuletzt aktualisiert: " + SG_TERMS_VERSION.split("-").reverse().join("/"),
  inst:{title:"SportsGroup installieren",lead:"Lege die App auf deinen Startbildschirm oder Desktop: Sie öffnet sich in einem eigenen Fenster, mit dem Logo deiner Sportart.",ios:"<b>iPhone und iPad (Safari)</b>: Tippe auf Teilen, dann auf « Zum Home-Bildschirm ».",android:"<b>Android (Chrome)</b>: Menü ⋮, dann « App installieren » oder « Zum Startbildschirm hinzufügen ».",desktop:"<b>Computer (Chrome, Edge)</b>: Klicke auf das Installationssymbol rechts in der Adressleiste oder Menü ⋮ und « SportsGroup installieren ».",done:"Die App ist installiert.",btn:"Jetzt installieren"},
  pages:{
  about:["Über uns","<p>SportsGroup entstand in Belgien aus einer einfachen Feststellung: Gemeinsam motiviert man sich besser, aber Partner zur richtigen Zeit, am richtigen Ort und auf dem richtigen Niveau zu finden, bleibt schwierig.</p><p>Das Prinzip: Du veröffentlichst dein Vorhaben (Tag, Uhrzeit, Ort, Dauer, Tempo oder Stufe), und SportsGroup schlägt dir Leute vor, die dasselbe wollen, oder gründet die Gruppe für dich. Radfahren, Laufen, Wandern, Schwimmen, Krafttraining: eine Seite pro Sportart, eine Gemeinschaft.</p><h3>Unsere Versprechen</h3><ul><li>Keine Dating-Seite: Wir treffen uns zum Sport, sonst nichts.</li><li>Sicherheit kostet nie etwas, öffentliche Challenges bleiben kostenlos.</li><li>Deine Favoriten- und Meideliste bleiben privat.</li><li>Die Seite gibt es auf Französisch, Niederländisch, Englisch und Deutsch.</li></ul><p>SportsGroup ist ein unabhängiges Projekt, gegründet von "+SG_O("EXPLOITANT")+".</p>"]
  }}
};
/* Pages juridiques : texte français (référence) ; en NL/EN/DE, note de traduction + texte français */
Object.keys(LEGAL).forEach(function(l){
  Object.keys(SG_DOCS).forEach(function(k){
    LEGAL[l].pages[k] = [SG_DOC_TITLES[l][k], (l === "fr" ? "" : SG_TR_NOTE[l]) + SG_DOC(SG_DOCS[k])];
  });
});
/* Vocabulaire : le badge ne certifie que l'identité du club (voir CGU art. 1 et 5.6) */
if (typeof I18N !== "undefined") {
  var SG_CLUB_WORDS = {
    fr:["✓ Club identifié", "Le badge « Club identifié » signifie seulement que nous avons vérifié que le club existe et que la personne qui publie le représente. Il ne garantit ni l'organisation ni la sécurité de ses sorties. Pour faire identifier ton club, contacte-nous."],
    nl:["✓ Geïdentificeerde club", "De badge « Geïdentificeerde club » betekent enkel dat we nagingen dat de club bestaat en dat de persoon die publiceert hem vertegenwoordigt. Hij garandeert niets over de organisatie of de veiligheid van de activiteiten. Neem contact op om je club te laten identificeren."],
    en:["✓ Identified club", "The « Identified club » badge only means we checked that the club exists and that the person posting represents it. It does not guarantee how its rides are organised or their safety. Contact us to have your club identified."],
    de:["✓ Identifizierter Verein", "Das Abzeichen « Identifizierter Verein » bedeutet nur, dass wir geprüft haben, dass der Verein existiert und die veröffentlichende Person ihn vertritt. Es garantiert weder die Organisation noch die Sicherheit der Ausfahrten. Kontaktiere uns, um deinen Verein identifizieren zu lassen."]
  };
  Object.keys(SG_CLUB_WORDS).forEach(function(l){ if (I18N[l]) { I18N[l].verified = SG_CLUB_WORDS[l][0]; I18N[l].clubHint = SG_CLUB_WORDS[l][1]; } });
}

/* Logo du pied de page et de « Installer l'appli » : symbole SportsGroup validé (17/12/2026) dans les trois univers,
   emblème du sport seulement pour « Avant » (identities.css). Dégradé renommé : le symbole du bandeau a déjà id="sgl". */
function SG_BRAND_ICON(){
  var m = typeof SG_BRANDMARK === "string" ? SG_BRANDMARK.replace(/id="sgl"/g, 'id="sgl-f"').replace(/url\(#sgl\)/g, "url(#sgl-f)") : "";
  return (m ? '<span class="sg-brandmark">' + m + "</span>" : "") + '<span class="emb">' + SPORT_EMBLEM[SPORT_KEY] + "</span>";
}

/* Pied de page */
var SG_FOOT_KEYS = ["about","legal","terms","sales","privacy","cookies","a11y","contact"];
var SG_PROMPT = null;
var SG_STANDALONE = function(){ try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches || navigator.standalone === true; } catch(e) { return false; } };
function SG_FOOTER(){
  var L = LEGAL[LANG] || LEGAL.fr, app = document.querySelector(".app"); if (!app) return;
  var f = document.getElementById("sgfoot");
  if (!f) { f = document.createElement("footer"); f.id = "sgfoot"; f.className = "sgfoot"; f.setAttribute("data-nofix", ""); app.appendChild(f); }
  var siteLink = function(k){ var href = SPORT_BUILD.mode === "pages" ? SPORT_BUILD.links[k] : "#";
    return '<a href="' + href + '" data-sport-go="' + k + '">' + SPORT_BUILD.brand + " " + SPORTS[k].tag + "</a>"; };
  var sites = SPORT_GROUPS.main.map(siteLink).join("") + "<span>" + SPORT_GROUPS.label[LANG] + "</span>" + SPORT_GROUPS.others.filter(function(k){ return SPORTS[k]; }).map(siteLink).join("");
  f.innerHTML =
    '<div class="sgf-brand">' + SG_BRAND_ICON() + '<div><b>' + SPORT_BUILD.brand + '</b><p>' + L.pages.about[1].replace(/<[^>]+>/g, " ").split(". ")[0] + '.</p></div></div>' +
    '<nav class="sgf-links" aria-label="' + L.foot.legal + '">' + SG_FOOT_KEYS.map(function(k){ return '<button type="button" data-legal="' + k + '">' + L.foot[k] + "</button>"; }).join("") + "</nav>" +
    '<div class="sgf-sites"><span>' + L.foot.sports + "</span>" + sites + "</div>" +
    (SG_STANDALONE() || SPORT_BUILD.mode !== "pages" ? "" : '<button type="button" class="btn btn-ghost sgf-install" data-install>⤓ ' + L.foot.install + "</button>") +
    '<div class="sgf-lang" role="group" aria-label="Langue / Taal / Language / Sprache">' + [["fr","Français"],["nl","Nederlands"],["en","English"],["de","Deutsch"]].map(function(x){ return '<button type="button" lang="' + x[0] + '" data-foot-lang="' + x[0] + '" aria-pressed="' + (x[0] === LANG) + '">' + x[1] + "</button>"; }).join("") + "</div>" +
    '<p class="sgf-copy">© 2026 ' + SPORT_BUILD.brand + (SG_ORG.EXPLOITANT ? " (" + SG_ORG.EXPLOITANT + ")" : "") + " · " + L.foot.rights + " · " + L.foot.demo + "</p>";
  document.body.dataset.wcoTitle = SPORT_BUILD.brand + " " + SP.tag;
  f.querySelectorAll("[data-legal]").forEach(function(b){ b.addEventListener("click", function(){ SG_LEGAL(b.dataset.legal); }); });
  f.querySelectorAll("[data-foot-lang]").forEach(function(b){ b.addEventListener("click", function(){ LANG = b.dataset.footLang; try { localStorage.setItem("dg-lang", LANG); } catch(e) {} rerender(); var n = document.querySelector('#sgfoot [data-foot-lang="' + LANG + '"]'); if (n) n.focus({preventScroll:true}); }); });
  f.querySelectorAll("[data-install]").forEach(function(b){ b.addEventListener("click", SG_INSTALL); });
  if (typeof SG_ACCOUNT_BAR === "function") SG_ACCOUNT_BAR();
  if (SPORT_BUILD.mode !== "pages") f.querySelectorAll("[data-sport-go]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); try { localStorage.setItem("sg-sport", a.dataset.sportGo); } catch(_) {} location.hash = ""; location.reload(); });
  });
}
function SG_PANEL(title, html){
  var L = LEGAL[LANG] || LEGAL.fr, el = document.getElementById("sglegal");
  if (!el) { el = document.createElement("div"); el.id = "sglegal"; el.className = "sglegal"; el.setAttribute("data-nofix", ""); document.body.appendChild(el); }
  el.innerHTML = '<div class="sgl-card" role="dialog" aria-modal="true" aria-labelledby="sgl-t"><div class="sgl-head"><h2 id="sgl-t">' + title + '</h2><button type="button" class="sgl-x" aria-label="' + L.close + '">×</button></div><div class="sgl-body">' + html + "</div></div>";
  el.hidden = false;
  var close = function(){ el.hidden = true; document.removeEventListener("keydown", esc_); };
  var esc_ = function(e){ if (e.key === "Escape") close(); };
  el.querySelector(".sgl-x").addEventListener("click", close);
  el.addEventListener("click", function(e){ if (e.target === el) close(); });
  document.addEventListener("keydown", esc_);
  el.querySelector(".sgl-x").focus();
  return el;
}
function SG_LEGAL(k){
  var L = LEGAL[LANG] || LEGAL.fr, p = L.pages[k]; if (!p) return;
  var el = SG_PANEL(p[0], p[1] + '<p class="sgl-upd">' + L.updated + "</p>");
  el.querySelectorAll(".sgl-body a[data-legal]").forEach(function(x){ x.href = "#legal-" + x.dataset.legal; x.addEventListener("click", function(e){ e.preventDefault(); SG_LEGAL(x.dataset.legal); }); });
  return el;
}
function SG_INSTALL(){
  var L = (LEGAL[LANG] || LEGAL.fr).inst;
  if (SG_PROMPT) { SG_PROMPT.prompt(); SG_PROMPT.userChoice.then(function(){ SG_PROMPT = null; SG_FOOTER(); SPORT_SHELL(); }); return; }
  var ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  var order = ios ? ["ios","android","desktop"] : android ? ["android","ios","desktop"] : ["desktop","android","ios"];
  SG_PANEL(L.title, '<div class="sgl-inst">' + SG_BRAND_ICON() + "<p>" + L.lead + "</p></div><ul>" + order.map(function(k){ return "<li>" + L[k] + "</li>"; }).join("") + "</ul>");
}
window.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); SG_PROMPT = e; });
window.addEventListener("appinstalled", function(){ SG_PROMPT = null; toast((LEGAL[LANG] || LEGAL.fr).inst.done); });
if (SPORT_BUILD.mode === "pages" && "serviceWorker" in navigator) { try { navigator.serviceWorker.register("sw.js").catch(function(){}); } catch(e) {} }
(function(){ var h = (location.hash || "").slice(1); if (h.indexOf("legal-") === 0) setTimeout(function(){ SG_LEGAL(h.slice(6)); }, 0); })();
