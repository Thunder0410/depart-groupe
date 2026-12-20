/* ---------- Réglages des fonctions (drapeaux) : un seul mécanisme pour tout le site ----------
   Injecté par sports/build.py AVANT toutes les autres couches (SG_ON est utilisable partout).
   • Valeur par défaut : SG_MODE ("test" pendant le test entre amis, "complet" sinon), fixé dans sports/build.py.
   • Valeur réelle : l'admin rallume ou éteint une fonction dans l'espace admin ; l'état et la date d'allumage
     sont gardés dans la table app_settings (clé "features"), lue par sports/live.js au chargement.
   • Une fonction éteinte ne laisse aucune trace : route renvoyée vers l'accueil, liens, boutons, cartes
     et entrées de menu retirés de la page (même ceux ajoutés plus tard par une autre couche), appels à la base sautés.
   Liste et rôle de chaque drapeau : docs/feature-flags.md. Ne jamais supprimer le code d'une fonction : l'éteindre ici. */
var SG_MODE = typeof SG_MODE_BUILD !== "undefined" ? SG_MODE_BUILD : "complet";
var SG_FROZEN_SPORTS = ["course", "rando", "natation", "muscu"];   /* gelés pendant le test (drapeau "sports") */

/* k : clé · test : valeur en mode test · routes : vues qui renvoient à l'accueil · sel : éléments retirés de la page
   css : éléments seulement cachés (champs de formulaire que le code relit : les retirer casserait l'enregistrement)
   soon : phrase de la section « Bientôt sur SportsGroup » (aucune = pas annoncée) */
var SG_FLAG_DEFS = [
  {k:"accueil", test:false, routes:[], sel:"",
   name:{fr:"Ancien accueil (tableau de bord)", nl:"Oude startpagina (dashboard)", en:"Former home page (dashboard)", de:"Alte Startseite (Übersicht)"}},
  {k:"confiance", test:false, routes:["confiance"],
   sel:'a[href="#confiance"], .member .tb, .rate-row .tb, .mp-crit, .ge-trust, [data-blk="trust"]',
   name:{fr:"Confiance détaillée", nl:"Gedetailleerd vertrouwen", en:"Detailed trust", de:"Detailliertes Vertrauen"},
   soon:{fr:"Un repère simple pour rouler avec des gens ponctuels et prudents, sans notes ni jugement.",
         nl:"Een eenvoudig houvast om te rijden met stipte en voorzichtige mensen, zonder punten of oordeel.",
         en:"A simple way to ride with punctual, careful people, without ratings or judgement.",
         de:"Ein einfacher Anhaltspunkt, um mit pünktlichen und umsichtigen Leuten zu fahren, ohne Noten und Urteile."}},
  {k:"competition", test:false, routes:["defis"],
   sel:'a[href="#defis"], .sg-cup, .lb-won',
   name:{fr:"Défis et classements", nl:"Uitdagingen en klassementen", en:"Challenges and rankings", de:"Challenges und Ranglisten"},
   soon:{fr:"Des défis entre communes où l'on gagne en roulant ensemble, jamais en roulant plus vite.",
         nl:"Uitdagingen tussen gemeenten waarin je wint door samen te rijden, nooit door sneller te rijden.",
         en:"Challenges between towns where you win by riding together, never by riding faster.",
         de:"Challenges zwischen Gemeinden, bei denen man gewinnt, indem man zusammen fährt, nie schneller."}},
  {k:"plus", test:false, routes:["plus"],
   sel:'a[href="#plus"], .plusb, .pflock, .sg-jer-ed, .sg-jsvg, .sg-peloton, .lb-adm, .gd-plus', css:'#lv-lb, .lv-lb',
   name:{fr:"Plus (maillot, carnet, bonus chef de file)", nl:"Plus (shirt, logboek, bonus kopman)", en:"Plus (jersey, logbook, ride leader bonus)", de:"Plus (Trikot, Logbuch, Bonus Gruppenleiter)"},
   soon:{fr:"Une formule Plus pour aller plus loin : ton maillot aux couleurs de ton choix et ton carnet de sorties.",
         nl:"Een Plus-formule om verder te gaan: je shirt in de kleuren van je keuze en je rittenlogboek.",
         en:"A Plus plan to go further: your jersey in the colours you choose and your ride logbook.",
         de:"Ein Plus-Angebot für mehr: dein Trikot in deinen Farben und dein Ausfahrten-Logbuch."}},
  {k:"stories", test:false, routes:[], sel:'.sg-story, .sg-story-card, [data-story]', css:'label:has(> [data-story-ok]), :has(> [data-prof-story])',
   name:{fr:"Stories de sortie", nl:"Rit-stories", en:"Ride stories", de:"Ausfahrt-Stories"},
   soon:{fr:"Partage le souvenir de ta sortie en une image.", nl:"Deel de herinnering aan je rit in één beeld.",
         en:"Share the memory of your ride in one picture.", de:"Teile die Erinnerung an deine Ausfahrt in einem Bild."}},
  {k:"defiphoto", test:false, routes:[], sel:'.sg-contest, .sg-ct',
   name:{fr:"Défi photo du mois", nl:"Fotowedstrijd van de maand", en:"Photo of the month", de:"Foto des Monats"},
   soon:{fr:"La plus belle photo de peloton du mois, choisie par les membres.", nl:"De mooiste groepsfoto van de maand, gekozen door de leden.",
         en:"The best group photo of the month, chosen by members.", de:"Das schönste Gruppenfoto des Monats, gewählt von den Mitgliedern."}},
  {k:"invitations", test:false, routes:[], sel:'.iv-card, .iv-list, [data-iv], [data-vis-invite]', css:'fieldset:has(> .seg input[name="vis"])',
   name:{fr:"Sorties sur invitation", nl:"Ritten op uitnodiging", en:"Invitation-only rides", de:"Ausfahrten nur auf Einladung"},
   soon:{fr:"Des sorties réservées aux amis que tu invites.", nl:"Ritten alleen voor de vrienden die je uitnodigt.",
         en:"Rides just for the friends you invite.", de:"Ausfahrten nur für Freunde, die du einlädst."}},
  {k:"virtuel", test:false, routes:[], sel:'.virtcard, [data-blk="virt"], [data-virt]', css:'fieldset:has(> .seg input[name="where"])',
   name:{fr:"Sorties virtuelles", nl:"Virtuele ritten", en:"Virtual rides", de:"Virtuelle Ausfahrten"}},
  {k:"allures", test:false, routes:[], sel:'#pace > :not(label[for="cible"])',
   name:{fr:"Courbe des allures", nl:"Tempocurve", en:"Pace curve", de:"Tempokurve"}},
  {k:"refs", test:false, routes:[], sel:'.refchip, .refline', css:'.sga-refd, .sga-sec:has(#p-refvis)',
   name:{fr:"FTP, W/kg et références de niveau", nl:"FTP, W/kg en niveaureferenties", en:"FTP, W/kg and level references", de:"FTP, W/kg und Leistungsreferenzen"}},
  {k:"parrainage", test:false, routes:["parrainer"], sel:'a[href="#parrainer"], [data-blk="ref"]',
   name:{fr:"Parrainage récompensé", nl:"Beloonde peterschap", en:"Rewarded referrals", de:"Belohnte Empfehlungen"},
   soon:{fr:"Une récompense quand un ami que tu invites part en groupe.", nl:"Een beloning wanneer een vriend die je uitnodigt in groep vertrekt.",
         en:"A reward when a friend you invite rides with a group.", de:"Eine Belohnung, wenn ein eingeladener Freund mit einer Gruppe fährt."}},
  {k:"granddepart", test:false, routes:[], sel:'.gd-card, .gd-badge, .gd-adm, [data-gd]',
   name:{fr:"Grand Départ mensuel", nl:"Maandelijkse Grand Départ", en:"Monthly Grand Départ", de:"Monatlicher Grand Départ"}},
  {k:"strava", test:false, routes:[], sel:'.sga-ref-strava, .sga-ref-nostrava', css:'.sga-strava, .sga-sec:has(> [data-strava])',
   name:{fr:"Strava", nl:"Strava", en:"Strava", de:"Strava"}},
  {k:"profil", test:true, routes:[], sel:'[data-mp-report]',   /* ouvert à tous les membres connectés depuis le 08/12/2026 (Martin) */
   name:{fr:"Profil public des membres", nl:"Openbaar ledenprofiel", en:"Public member profile", de:"Öffentliches Mitgliederprofil"}},
  {k:"avis", test:false, routes:[], sel:"",   /* en pause depuis le 20/12/2026 (Martin) : rallumable depuis l'admin */
   name:{fr:"Demande d'avis des testeurs (fenêtre)", nl:"Feedbackvraag aan testers (venster)", en:"Tester feedback prompt (pop-up)", de:"Feedback-Abfrage an Tester (Fenster)"}},
  {k:"sports", test:false, routes:[],
   sel:SG_FROZEN_SPORTS.map(function(s){ return '[data-sport-go="' + s + '"], a[href$="' + s + '/"]'; }).join(", "),
   css:SG_FROZEN_SPORTS.map(function(s){ return 'label:has(> input[name="a-sport"][value="' + s + '"]), .sga-lv:has(input[name="p-sport"][value="' + s + '"])'; }).join(", "),
   name:{fr:"Course, rando, natation, muscu", nl:"Lopen, wandelen, zwemmen, fitness", en:"Running, hiking, swimming, gym", de:"Laufen, Wandern, Schwimmen, Fitness"},
   soon:{fr:"La course à pied, la randonnée, la natation et la muscu, quand le vélo et le padel tourneront seuls.",
         nl:"Lopen, wandelen, zwemmen en fitness, zodra fietsen en padel vanzelf draaien.",
         en:"Running, hiking, swimming and gym, once cycling and padel run on their own.",
         de:"Laufen, Wandern, Schwimmen und Fitness, sobald Radfahren und Padel von selbst laufen."}}
];
/* Le profil public, l'invitation à une sortie précise et la page membre restent possibles pour l'admin (modération). */

var SG_FLAGS = {};      /* clé → {on, since} : état réel (défaut du mode, puis réglage de l'admin) */
var SG_FLAGS_REMOTE = {};
(function(){ SG_FLAG_DEFS.forEach(function(d){ SG_FLAGS[d.k] = {on: SG_MODE === "test" ? d.test : true, since: null}; }); })();
function SG_FLAG_DEF(k){ for (var i = 0; i < SG_FLAG_DEFS.length; i++) if (SG_FLAG_DEFS[i].k === k) return SG_FLAG_DEFS[i]; return null; }
function SG_ON(k){ var f = SG_FLAGS[k]; return !f || f.on !== false; }
function SG_FLAG_SINCE(k){ var f = SG_FLAGS[k]; return f && f.on ? f.since : null; }
/* Réglage lu dans app_settings.features : {"plus":{"on":true,"since":"2026-12-15"}, …} (clés absentes = défaut du mode) */
function SG_FLAGS_APPLY(v){
  v = v && typeof v === "object" ? v : {};
  var before = JSON.stringify(SG_FLAGS);
  SG_FLAGS_REMOTE = v;
  SG_FLAG_DEFS.forEach(function(d){
    var r = v[d.k], dflt = SG_MODE === "test" ? d.test : true;
    SG_FLAGS[d.k] = r && typeof r === "object" ? {on: r.on !== false, since: typeof r.since === "string" ? r.since.slice(0, 10) : null} : {on: dflt, since: null};
  });
  SG_FLAGS_CLASSES();
  return before !== JSON.stringify(SG_FLAGS);
}
function SG_FLAGS_CLASSES(){
  var h = document.documentElement, css = "";
  SG_FLAG_DEFS.forEach(function(d){ var off = !SG_ON(d.k); h.classList.toggle("sg-off-" + d.k, off); if (off && d.css) css += d.css + "{display:none!important}\n"; });
  var st = document.getElementById("sg-flags-css");
  if (!st) { st = document.createElement("style"); st.id = "sg-flags-css"; document.head.appendChild(st); }
  if (st.textContent !== css) st.textContent = css;
}
function SG_SPORT_OPEN(s){ return SG_ON("sports") || SG_FROZEN_SPORTS.indexOf(s) < 0; }

/* Retire de la page tout ce qui mène à une fonction éteinte */
function SG_FLAGS_SCRUB(root){
  root = root || document;
  SG_FLAG_DEFS.forEach(function(d){
    if (SG_ON(d.k) || !d.sel) return;
    if (d.k === "profil" && typeof role !== "undefined" && role === "admin") return;
    try {
      if (root.nodeType === 1 && root.matches(d.sel)) { root.remove(); return; }
      root.querySelectorAll(d.sel).forEach(function(el){ el.remove(); });
    } catch(e) {}
  });
}
function SG_ROUTE_OFF(h){
  h = (h || "").replace(/^#/, "");
  if (/^membre-/.test(h) && !SG_ON("profil") && !(typeof role !== "undefined" && role === "admin")) return true;
  return SG_FLAG_DEFS.some(function(d){ return !SG_ON(d.k) && d.routes.indexOf(h) >= 0; });
}

/* ---------- Section « Bientôt sur SportsGroup » (accueil) : une phrase par fonction annoncée et éteinte, aucun bouton ---------- */
var SG_SOON_T = {fr:{t:"Bientôt sur SportsGroup", sub:"Pendant le test, on garde l'essentiel. Ces fonctions arrivent ensuite, une par une."},
  nl:{t:"Binnenkort op SportsGroup", sub:"Tijdens de test houden we het bij de kern. Deze functies volgen daarna, een voor een."},
  en:{t:"Coming soon to SportsGroup", sub:"During the test we keep to the essentials. These features come next, one by one."},
  de:{t:"Bald bei SportsGroup", sub:"Während des Tests bleiben wir beim Wesentlichen. Diese Funktionen folgen danach, eine nach der anderen."}};
function SG_SOON_HTML(){
  var L = typeof LANG !== "undefined" ? LANG : "fr", T0 = SG_SOON_T[L] || SG_SOON_T.fr;
  var items = SG_FLAG_DEFS.filter(function(d){ return d.soon && !SG_ON(d.k); });
  if (!items.length) return "";
  var e = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
  return '<details class="card sg-soon" data-sg-soon><summary><span class="eyebrow">' + e(T0.t) + "</span></summary>" +
    '<p class="muted">' + e(T0.sub) + '</p><ul class="sg-soon-list">' +
    items.map(function(d){ return "<li><b>" + e(d.name[L] || d.name.fr) + "</b><span>" + e(d.soon[L] || d.soon.fr) + "</span></li>"; }).join("") + "</ul></details>";
}
function SG_SOON_PLACE(){
  if (location.hash && location.hash !== "#accueil" && location.hash !== "#") return;
  var view = document.querySelector("#main .view"); if (!view || view.querySelector("[data-sg-soon]")) return;
  var html = SG_SOON_HTML(); if (!html) return;
  var how = view.querySelector(".sg-how, [data-blk='how']") || null;
  var box = document.createElement("div"); box.innerHTML = html; var el = box.firstChild;
  if (how) how.before(el); else view.appendChild(el);
}

/* ---------- Espace admin : rallumer ou éteindre chaque fonction ---------- */
var SG_FLAGS_AT = {fr:{t:"Fonctions du test", sub:"Une fonction éteinte disparaît du site pour tous les membres (rien n'est effacé). La date d'allumage sert à l'avis des testeurs une semaine après.", on:"Allumée", off:"Éteinte", since:"depuis le", mode:"Mode du site", saved:"Réglage enregistré pour tous les membres."},
  nl:{t:"Functies van de test", sub:"Een uitgeschakelde functie verdwijnt voor alle leden (er wordt niets gewist). De inschakeldatum dient voor de mening van de testers een week later.", on:"Aan", off:"Uit", since:"sinds", mode:"Modus van de site", saved:"Instelling opgeslagen voor alle leden."},
  en:{t:"Test features", sub:"A switched-off feature disappears for all members (nothing is deleted). The switch-on date is used for the testers' feedback one week later.", on:"On", off:"Off", since:"since", mode:"Site mode", saved:"Setting saved for all members."},
  de:{t:"Funktionen des Tests", sub:"Eine ausgeschaltete Funktion verschwindet für alle Mitglieder (nichts wird gelöscht). Das Einschaltdatum dient für die Meinung der Tester eine Woche später.", on:"An", off:"Aus", since:"seit", mode:"Modus der Website", saved:"Einstellung für alle Mitglieder gespeichert."}};
var SG_FLAGS_PERSIST = null;   /* branché par sports/live.js (enregistre app_settings.features) */
function SG_FLAGS_ADMIN_HTML(){
  if (!SG_FLAGS_PERSIST) return "";
  var L = typeof LANG !== "undefined" ? LANG : "fr", A = SG_FLAGS_AT[L] || SG_FLAGS_AT.fr;
  return '<section class="card stack sg-flags-adm"><h2>' + A.t + '</h2><p class="hint">' + A.sub + " " + A.mode + " : <b>" + SG_MODE + "</b>.</p><div>" +
    SG_FLAG_DEFS.map(function(d){ var f = SG_FLAGS[d.k];
      return '<label class="q-row sg-flag-row"><span><b>' + (d.name[L] || d.name.fr) + "</b>" + (f.on && f.since ? '<br><small class="muted">' + A.since + " " + f.since + "</small>" : "") +
        '</span><span class="row" style="gap:8px"><small>' + (f.on ? A.on : A.off) + '</small><input type="checkbox" role="switch" data-sg-flag="' + d.k + '"' + (f.on ? " checked" : "") + "></span></label>"; }).join("") +
    "</div></section>";
}
function SG_FLAGS_ADMIN_WIRE(){
  document.querySelectorAll("[data-sg-flag]").forEach(function(cb){
    if (cb.dataset.wired) return; cb.dataset.wired = "1";
    cb.addEventListener("change", function(){
      var k = cb.dataset.sgFlag, v = JSON.parse(JSON.stringify(SG_FLAGS_REMOTE || {})), now = new Date().toISOString().slice(0, 10);
      v[k] = {on: cb.checked, since: cb.checked ? now : null};
      cb.disabled = true;
      Promise.resolve(SG_FLAGS_PERSIST(v)).then(function(ok){
        if (ok !== false) { SG_FLAGS_APPLY(v); if (typeof toast === "function") toast((SG_FLAGS_AT[LANG] || SG_FLAGS_AT.fr).saved); }
        if (typeof rerender === "function") rerender();
      });
    });
  });
}

/* ---------- Mise en place : appelé par sports/build.py après toutes les couches (enveloppe la plus externe) ---------- */
var SG_FROZEN_T = {fr:{t:"Bientôt sur SportsGroup", p:"Pendant la phase de test, SportsGroup se concentre sur le vélo et le padel. Ce sport revient dès que ces deux-là tourneront seuls.", v:"Aller au vélo", pd:"Aller au padel"},
  nl:{t:"Binnenkort op SportsGroup", p:"Tijdens de testfase richt SportsGroup zich op fietsen en padel. Deze sport komt terug zodra die twee vanzelf draaien.", v:"Naar fietsen", pd:"Naar padel"},
  en:{t:"Coming soon to SportsGroup", p:"During the test phase, SportsGroup focuses on cycling and padel. This sport comes back once those two run on their own.", v:"Go to cycling", pd:"Go to padel"},
  de:{t:"Bald bei SportsGroup", p:"Während der Testphase konzentriert sich SportsGroup auf Radfahren und Padel. Diese Sportart kommt zurück, sobald beide von selbst laufen.", v:"Zum Radfahren", pd:"Zum Padel"}};
/* Sport gelé : la page ne montre qu'un message et les liens vers les sports ouverts (et n'est pas indexée) */
function SG_FROZEN_PAGE(){
  if (typeof SPORT_KEY === "undefined" || SG_SPORT_OPEN(SPORT_KEY)) return false;
  var L = typeof LANG !== "undefined" ? LANG : "fr", F = SG_FROZEN_T[L] || SG_FROZEN_T.fr, links = (typeof SPORT_BUILD !== "undefined" && SPORT_BUILD.links) || {};
  if (!document.querySelector('meta[name="robots"][content*="noindex"]')) { var m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m); }
  var main = document.getElementById("main"); if (!main) return true;
  main.innerHTML = '<div class="view narrow"><section class="card stack sg-frozen"><span class="eyebrow">' + F.t + "</span><h1>" + (SPORTS[SPORT_KEY] ? SPORTS[SPORT_KEY].name[L] : "") + "</h1><p>" + F.p +
    '</p><div class="row"><a class="btn btn-main" href="' + (links.velo || "../") + '">' + F.v + '</a><a class="btn btn-ghost" href="' + (links.padel || "../padel/") + '">' + F.pd + "</a></div></section></div>";
  return true;
}

function SG_FLAGS_INSTALL(){
  SG_FLAGS_CLASSES();
  var _renderFlags = render;
  render = function(){
    if (SG_ROUTE_OFF(location.hash)) { history.replaceState(null, "", location.pathname + location.search + "#accueil"); }
    _renderFlags.apply(this, arguments);
    if (SG_FROZEN_PAGE()) return;
    try { SG_SOON_PLACE(); SG_FLAGS_SCRUB(document); SG_FLAGS_ADMIN_WIRE(); } catch(e) { console.warn("SportsGroup flags", e); }
  };
  /* Ce que d'autres couches ajoutent plus tard (menu, fenêtres, notifications) est nettoyé aussitôt */
  if (window.MutationObserver) new MutationObserver(function(ms){
    ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if (n.nodeType === 1) SG_FLAGS_SCRUB(n); }); });
  }).observe(document.body, {childList: true, subtree: true});
}
