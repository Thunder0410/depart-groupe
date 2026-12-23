/* ===== Mise en page des identités visuelles (injectée par sports/build.py après les autres couches) =====
   S'applique seulement quand <html data-da> vaut teal, neon ou nature (pas pour « orig »).
   Ne touche ni aux données ni aux fonctions : après chaque affichage, réorganise la présentation
   (navigation latérale, accueil en tableau de bord, rangée des sports, en-têtes photo) et ajoute des repères
   construits avec les données existantes (saison, compagnons de route). */
var SG_DA_ON = function(){ var d = document.documentElement.getAttribute("data-da"); return d === "teal" || d === "neon" || d === "nature"; };
var SG_TXT = {
  fr:{groups:"Groupes", friends:"Amis", trust:"Confiance", rdv:"RDV habituels", plus:"Plus", invite:"Parrainer", reviews:"Avis", stats:"Statistiques", week:"Ma semaine",
      see:"Voir tout", sports:"Disciplines", hours:"heures", goStats:"Voir mes statistiques", community:"Ta communauté", start:"Lancer mon groupe", find:"Trouver mon groupe", menu:"Menu"},
  nl:{groups:"Groepen", friends:"Vrienden", trust:"Vertrouwen", rdv:"Vaste afspraken", plus:"Plus", invite:"Uitnodigen", reviews:"Beoordelingen", stats:"Statistieken", week:"Mijn week",
      see:"Alles bekijken", sports:"Sporten", hours:"uur", goStats:"Mijn statistieken", community:"Jouw community", start:"Mijn groep starten", find:"Mijn groep vinden", menu:"Menu"},
  en:{groups:"Groups", friends:"Friends", trust:"Trust", rdv:"Regular meet-ups", plus:"Plus", invite:"Invite", reviews:"Reviews", stats:"Statistics", week:"My week",
      see:"See all", sports:"Sports", hours:"hours", goStats:"See my statistics", community:"Your community", start:"Start my group", find:"Find my group", menu:"Menu"},
  de:{groups:"Gruppen", friends:"Freunde", trust:"Vertrauen", rdv:"Feste Treffs", plus:"Plus", invite:"Einladen", reviews:"Bewertungen", stats:"Statistiken", week:"Meine Woche",
      see:"Alle ansehen", sports:"Sportarten", hours:"Stunden", goStats:"Meine Statistiken", community:"Deine Community", start:"Meine Gruppe starten", find:"Meine Gruppe finden", menu:"Menü"}
};
var SG_IC = {
  groups:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.6.2 4.4 2 5 4.9"/></svg>',
  friends:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  trust:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.6 12l2.4 2.4 4.4-4.6" stroke-linecap="round"/></svg>',
  rdv:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
  invite:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.4"/><path d="M3.5 20c.7-3.6 3.3-5.8 6.5-5.8 1.4 0 2.6.4 3.6 1.1M18 13v6M15 16h6"/></svg>',
  reviews:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5" stroke-linecap="round"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  dist:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8 16.5c3-1 2-5 5-6.5 1.6-.8 2.6-1.6 3.2-2"/></svg>',
  time:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
  climb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2.5 20l6.5-10 4 6 3-4 5.5 8z"/></svg>'
};
function SG_T(k){ return (SG_TXT[LANG] || SG_TXT.fr)[k]; }

/* Liens supplémentaires du menu (navigation latérale sur ordinateur) */
function SG_NAV(h){
  var nav = document.getElementById("topnav"); if (!nav) return;
  nav.querySelectorAll(".sgx").forEach(function(a){ a.remove(); });
  if (!SG_DA_ON()) return;
  var items = [["groupes","groups"],["cyclos","friends"],["confiance","trust"],["rdv","rdv"],["plus","plus"],["parrainer","invite"],["avis","reviews"]];
  var after = nav.querySelector('a[href="#mes-sorties"]') || nav.querySelector('a[href="#defis"]');
  var frag = document.createDocumentFragment();
  items.forEach(function(it){
    var a = document.createElement("a"); a.href = "#" + it[0]; a.className = "sgx";
    if (h === it[0]) a.setAttribute("aria-current", "page");
    a.innerHTML = SG_IC[it[1]] + "<span>" + SG_T(it[1]) + "</span>";
    frag.appendChild(a);
  });
  if (after) after.after(frag); else nav.appendChild(frag);
  /* Dans la barre latérale, « Mes sorties » passe juste après l'accueil pour regrouper l'espace perso */
  /* Une seule entrée allumée : la page ouverte, pas aussi l'onglet dont elle dépend (« Mes sorties », « Rouler ») */
  if (nav.querySelector(".sgx[aria-current]")) nav.querySelectorAll("a[aria-current]:not(.sgx)").forEach(function(a){ a.removeAttribute("aria-current"); });
}

/* Rangée des disciplines avec photo et couleur de chaque sport */
function SG_SPORTS_ROW(){
  var all = SPORT_GROUPS.main.concat(SPORT_GROUPS.others).filter(function(k){ return SPORTS[k]; });
  var href = function(k){ return SPORT_BUILD.mode === "pages" ? SPORT_BUILD.links[k] : "#"; };
  var el = document.createElement("nav");
  el.className = "sg-sports"; el.setAttribute("data-nofix", ""); el.setAttribute("aria-label", SG_T("sports"));
  el.innerHTML = all.map(function(k){
    return '<a href="' + href(k) + '" data-sport-go="' + k + '" class="sg-sp" style="--sc:var(--c-' + k + ');--sp:var(--ph-' + k + ')"' + (k === SPORT_KEY ? ' aria-current="true"' : "") + '>' +
      '<span class="sg-sp-ph" aria-hidden="true"></span><span class="sg-sp-ic">' + SPORT_EMBLEM[k] + "</span><b>" + SPORTS[k].name[LANG] + "</b></a>";
  }).join("");
  if (SPORT_BUILD.mode !== "pages") el.querySelectorAll("[data-sport-go]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); var k = a.dataset.sportGo; if (k === SPORT_KEY) return;
      try { localStorage.setItem("sg-sport", k); } catch(_) {} location.hash = ""; location.reload(); });
  });
  return el;
}

/* Panneau « Ta saison » superposé à la photo d'accueil */
function SG_STATS(){
  /* Chiffres sûrs seulement (Martin, 08/12/2026) : groupes rejoints, groupes créés, partenaires ; barres = sorties par mois */
  var S = SAISON, tl = SG_SURE_LABELS(), mx = Math.max(1, Math.max.apply(null, S.mois.map(function(m){ return m[2]; })));
  var el = document.createElement("a");
  el.className = "sg-stats"; el.href = "#mes-sorties";
  var row = function(ic, v, lab){ return '<div class="sg-st"><span class="sg-st-ic" aria-hidden="true">' + ic + '</span><div><b class="num">' + v + "</b><small>" + lab + "</small></div></div>"; };
  el.innerHTML = '<span class="sg-stats-h">' + T("season") + SG_IC.arrow + "</span>" +
    '<div class="sg-st-grid">' + row(SG_IC.groups, fmtN(S.rejoints || 0), tl[0]) + row(SG_IC.rdv, fmtN(S.crees || 0), tl[1]) + row(SG_IC.invite, fmtN(S.croises || 0), tl[2]) + "</div>" +
    '<div class="sg-bars" aria-hidden="true">' + S.mois.map(function(m, i){ return '<i style="height:' + Math.max(8, Math.round(m[2] / mx * 100)) + '%"' + (i === S.mois.length - 1 ? ' class="now"' : "") + "></i>"; }).join("") + "</div>" +
    '<span class="sg-sr">' + SG_T("goStats") + "</span>";
  return el;
}

/* Bloc « compagnons de route » (données de la saison) pour la colonne communauté */
function SG_BUDDIES(){
  var P = SAISON.podium, el = document.createElement("section");
  el.className = "sg-buddies"; el.setAttribute("data-blk", "buddies");
  el.innerHTML = '<div class="sg-bh"><h2>' + T("podiumTitle") + '</h2><a href="#mes-sorties" class="sg-more">' + SG_T("see") + SG_IC.arrow + "</a></div>" +
    '<ol class="sg-blist">' + P.slice(0, 4).map(function(p, i){ return '<li><span class="av">' + esc(p[0][0]) + '</span><span class="sg-bn">' + esc(p[0]) + '</span><span class="sg-bc num">' + T("together")(p[1]) + '</span><i style="--w:' + Math.round(p[1] / P[0][1] * 100) + '%"></i></li>'; }).join("") + "</ol>";
  return el;
}

function SG_HOME(view){
  var blocks = [];
  view.querySelectorAll(":scope > *").forEach(function(el){
    if (el.matches(".cols")) el.querySelectorAll(":scope > .col-main > *, :scope > .col-side > *").forEach(function(x){ blocks.push(x); });
    else blocks.push(el);
  });
  var pick = function(fn){ for (var i = 0; i < blocks.length; i++) if (blocks[i] && fn(blocks[i])) { var b = blocks[i]; blocks[i] = null; return b; } return null; };
  var h2 = function(el, key){ var t = el.querySelector("h2"), x = t ? t.textContent.trim() : ""; return !!t && (x === T(key) || x === SPORT_FIX(T(key))); };
  var hero = pick(function(el){ return el.matches(".hero"); });
  var wait = pick(function(el){ return el.matches('a.alert[href="#cyclos"]'); });
  var favs = pick(function(el){ return el.matches("section.stack") && el.querySelector(".alert"); });
  var friends = pick(function(el){ return el.matches('a.card[href="#cyclos"]'); });
  var ref = pick(function(el){ return el.matches('a.card[href="#parrainer"]'); });
  var rdv = pick(function(el){ return el.querySelector('a[href="#rdv"]'); });
  var how = pick(function(el){ return el.querySelector("[data-intro]"); });
  var soon = pick(function(el){ return el.matches("section.stack") && h2(el, "soon"); });
  var clubs = pick(function(el){ return el.matches("section.stack") && h2(el, "clubsTitle"); });
  var virt = pick(function(el){ return el.matches("section.stack") && el.querySelector(".ride"); });
  var rest = blocks.filter(Boolean);

  view.innerHTML = "";
  view.classList.add("sg-home");
  if (hero) {
    hero.classList.add("sg-hero");
    var inner = document.createElement("div"); inner.className = "sg-hero-txt";
    [].slice.call(hero.children).forEach(function(c){ if (!c.matches(".road")) inner.appendChild(c); });
    hero.appendChild(inner); hero.appendChild(SG_STATS());
    view.appendChild(hero);
  }
  view.appendChild(SG_DOCK());
  view.appendChild(SG_SPORTS_ROW());
  var dash = document.createElement("div"); dash.className = "sg-dash";
  var a = document.createElement("div"); a.className = "sg-col-a";
  var b = document.createElement("div"); b.className = "sg-col-b";
  if (wait) { wait.setAttribute("data-blk", "wait"); a.appendChild(wait); }
  [[soon, "soon"], [clubs, "clubs"], [virt, "virt"]].forEach(function(x){ if (x[0]) { x[0].setAttribute("data-blk", x[1]); a.appendChild(x[0]); } });
  rest.forEach(function(x){ a.appendChild(x); });
  b.appendChild(SG_BUDDIES());
  [[rdv, "rdv"], [favs, "favs"], [friends, "friends"], [ref, "ref"]].forEach(function(x){ if (x[0]) { x[0].setAttribute("data-blk", x[1]); b.appendChild(x[0]); } });
  dash.append(a, b); view.appendChild(dash);
  if (how) { how.setAttribute("data-blk", "how"); how.classList.add("sg-how"); view.appendChild(how); }
  /* Sous-titres de section : lien « Voir tout » vers la page correspondante */
  if (soon) { var t = soon.querySelector(".row"); if (t && !t.querySelector(".sg-more")) t.insertAdjacentHTML("beforeend", '<a href="#groupes" class="sg-more">' + SG_T("see") + SG_IC.arrow + "</a>"); }
}

/* Accès direct au cœur du service : trouver un groupe, lancer le sien, organiser sa semaine */
function SG_DOCK(){
  var el = document.createElement("nav"); el.className = "sg-dock"; el.setAttribute("aria-label", SG_T("menu"));
  var ic = {
    trouver:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    publier:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    semaine:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'};
  el.innerHTML = [["trouver", T("find"), T("modeFindSub"), "pri"], ["publier", T("publish"), T("modeLeadSub"), "sec"], ["semaine", T("weekTitle"), T("weekModeSub"), "ter"]].map(function(m){
    return '<a href="#' + m[0] + '" class="sg-dk sg-dk-' + m[3] + '"><span class="sg-dk-ic" aria-hidden="true">' + ic[m[0]] + '</span><span class="sg-dk-t"><b>' + m[1] + "</b><small>" + m[2] + "</small></span>" + SG_IC.arrow + "</a>";
  }).join("");
  return el;
}

/* En-tête de page : bandeau photo pour les pages communautaires, sobre pour les pages pratiques */
/* Refonte de décembre 2026 : les pages communautaires gardent la photo ; les pages de données (statistiques, défis, confiance)
   ont un en-tête graphique propre à chaque univers, pour mettre les chiffres en avant plutôt que de répéter la même photo. */
var SG_PHOTO_PAGES = {groupes:1, groupe:1, rdv:1, cyclos:1, parrainer:1, plus:1};
var SG_DATA_PAGES = {defis:1, "mes-sorties":1, confiance:1};
function SG_PAGE(view, key){
  var head = view.querySelector(":scope > .stack:has(h1), :scope > div:has(> h1)");
  if (!head) { var h1 = view.querySelector("h1"); head = h1 && h1.closest(".view > *"); }
  if (!head) return;
  head.classList.add("sg-head");
  if (SG_PHOTO_PAGES[key]) head.classList.add("sg-head-ph");
  else if (SG_DATA_PAGES[key]) head.classList.add("sg-head-data");
}

/* Accueil du test entre amis (sports/accueil.js) : le texte de la photo est regroupé dans un bloc et, quand le membre a des
   sorties prévues, un panneau « Prochaine sortie » reprend la première de la liste affichée juste en dessous (mêmes données,
   aucun calcul nouveau). Un clic sur le panneau fait exactement le clic de la carte d'origine. */
var SG_NEXT_TX = {fr:{next:"Prochaine sortie", n:function(n){ return n + (n > 1 ? " prévues" : " prévue"); }},
  nl:{next:"Volgende rit", n:function(n){ return n + " gepland"; }}, en:{next:"Next outing", n:function(n){ return n + " planned"; }},
  de:{next:"Nächste Ausfahrt", n:function(n){ return n + " geplant"; }}};
function SG_HQ_DECOR(view){
  var hero = view.querySelector(":scope > .hero.sg-hq-hero"); if (!hero || hero.querySelector(".sg-hq-in")) return;
  var inner = document.createElement("div"); inner.className = "sg-hq-in";
  [].slice.call(hero.children).forEach(function(c){ inner.appendChild(c); });
  hero.appendChild(inner);
  var items = view.querySelectorAll("#sg-hq-plan .sg-hq-item"), first = items[0] && items[0].querySelector(".card.ride");
  if (!first) return;
  var L = SG_NEXT_TX[LANG] || SG_NEXT_TX.fr, tm = first.querySelector(".time"), h3 = first.querySelector(".meta h3"), sub = first.querySelector(".meta p.muted");
  var b = document.createElement("button"); b.type = "button"; b.className = "sg-next";
  b.innerHTML = '<span class="sg-next-h"><span>' + esc(L.next) + '</span><b class="num">' + esc(L.n(items.length)) + "</b></span>" +
    '<span class="sg-next-t"><span class="sg-next-d">' + (tm ? '<b class="num">' + esc((tm.querySelector("b") || tm).textContent) + "</b><small>" + esc((tm.querySelector("small") || {textContent:""}).textContent) + "</small>" : "") + "</span>" +
    '<span class="sg-next-n"><b>' + esc(h3 ? h3.textContent : "") + "</b><small>" + esc(sub ? sub.textContent : "") + "</small></span>" +
    '<span class="sg-next-go" aria-hidden="true">' + SG_IC.arrow + "</span></span>";
  b.addEventListener("click", function(){ first.click(); });
  hero.appendChild(b);
}

function SG_DESIGN(){
  var h = (location.hash || "#accueil").slice(1) || "accueil";
  var key = h.indexOf("groupe-") === 0 ? "groupe" : h;
  document.documentElement.setAttribute("data-view", key);
  SG_NAV(h);
  if (!SG_DA_ON()) return;
  var view = document.querySelector("#main .view"); if (!view) return;
  view.setAttribute("data-v", key);
  if (key === "accueil") { if (SG_ON("accueil")) SG_HOME(view); else view.classList.add("sg-home-q"); } else SG_PAGE(view, key);
  SG_HQ_DECOR(view);
}
var _renderDesign = render;
render = function(){ _renderDesign.apply(this, arguments); SG_DESIGN(); };

/* ---------- Notifications : personnes suivies, places, RDV, avis ----------
   États du bouton : « aucune » (cloche simple), « nouvelles » (pastille avec le nombre), « ouvert » (panneau),
   « à jour » (tout est lu), « en pause » (cloche barrée). Démo : tout reste dans le navigateur. */
var SG_NTXT = {
  fr:{title:"Notifications", empty:"Tu es à jour. On te prévient dès qu'une personne suivie bloque un créneau.", all:"Tout marquer comme lu",
      pause:"Mettre en pause", paused:"Notifications en pause", resume:"Réactiver", pausedHint:"Tu ne reçois plus d'alertes. Les nouveautés t'attendent ici.",
      slot:function(n,g,w){return "<b>"+n+"</b> a bloqué un créneau : "+g+", "+w}, week:function(n){return "<b>"+n+"</b> a coché ses dispos de la semaine"},
      full:function(g,n){return "<b>"+g+"</b> : plus que "+n+(n>1?" places":" place")}, rdv:function(v,w){return "RDV habituel à <b>"+v+"</b>, "+w},
      rate:function(g){return "Comment s'est passée <b>"+g+"</b> ? Donne ton avis"}, msg:function(n,g,t){return "<b>"+n+"</b> dans "+T("infoTitle")+" · "+g+" : "+t}, ago:["à l'instant","il y a 12 min","il y a 2 h","hier","il y a 2 jours"], unread:"non lues", bell:"Notifications"},
  nl:{title:"Meldingen", empty:"Je bent helemaal mee. We laten het weten zodra iemand die je volgt een tijdslot vastlegt.", all:"Alles als gelezen markeren",
      pause:"Pauzeren", paused:"Meldingen gepauzeerd", resume:"Weer aanzetten", pausedHint:"Je krijgt geen meldingen meer. Nieuwtjes wachten hier op je.",
      slot:function(n,g,w){return "<b>"+n+"</b> heeft een tijdslot vastgelegd: "+g+", "+w}, week:function(n){return "<b>"+n+"</b> heeft zijn beschikbaarheid voor de week aangeduid"},
      full:function(g,n){return "<b>"+g+"</b>: nog "+n+(n>1?" plaatsen":" plaats")}, rdv:function(v,w){return "Vaste afspraak in <b>"+v+"</b>, "+w},
      rate:function(g){return "Hoe was <b>"+g+"</b>? Geef je mening"}, msg:function(n,g,t){return "<b>"+n+"</b> in "+T("infoTitle")+" · "+g+": "+t}, ago:["zonet","12 min geleden","2 u geleden","gisteren","2 dagen geleden"], unread:"ongelezen", bell:"Meldingen"},
  en:{title:"Notifications", empty:"You're all caught up. We'll tell you as soon as someone you follow books a slot.", all:"Mark all as read",
      pause:"Pause", paused:"Notifications paused", resume:"Turn back on", pausedHint:"You won't get alerts. New items wait for you here.",
      slot:function(n,g,w){return "<b>"+n+"</b> booked a slot: "+g+", "+w}, week:function(n){return "<b>"+n+"</b> ticked their availability for the week"},
      full:function(g,n){return "<b>"+g+"</b>: only "+n+(n>1?" places":" place")+" left"}, rdv:function(v,w){return "Regular meet-up in <b>"+v+"</b>, "+w},
      rate:function(g){return "How was <b>"+g+"</b>? Leave a review"}, msg:function(n,g,t){return "<b>"+n+"</b> in "+T("infoTitle")+" · "+g+": "+t}, ago:["just now","12 min ago","2 h ago","yesterday","2 days ago"], unread:"unread", bell:"Notifications"},
  de:{title:"Benachrichtigungen", empty:"Du bist auf dem neuesten Stand. Wir melden uns, sobald jemand, dem du folgst, einen Termin festlegt.", all:"Alle als gelesen markieren",
      pause:"Pausieren", paused:"Benachrichtigungen pausiert", resume:"Wieder einschalten", pausedHint:"Du bekommst keine Hinweise mehr. Neues wartet hier auf dich.",
      slot:function(n,g,w){return "<b>"+n+"</b> hat einen Termin festgelegt: "+g+", "+w}, week:function(n){return "<b>"+n+"</b> hat die Verfügbarkeit für die Woche eingetragen"},
      full:function(g,n){return "<b>"+g+"</b>: nur noch "+n+(n>1?" Plätze":" Platz")}, rdv:function(v,w){return "Fester Treff in <b>"+v+"</b>, "+w},
      rate:function(g){return "Wie war <b>"+g+"</b>? Gib eine Bewertung ab"}, msg:function(n,g,t){return "<b>"+n+"</b> in "+T("infoTitle")+" · "+g+": "+t}, ago:["gerade eben","vor 12 Min.","vor 2 Std.","gestern","vor 2 Tagen"], unread:"ungelesen", bell:"Benachrichtigungen"}
};
var SG_NST = {open:false, read:{}, paused:false};
try { var _n = JSON.parse(localStorage.getItem("sg-notif") || "{}"); SG_NST.read = _n.read || {}; SG_NST.paused = !!_n.paused; } catch(e) {}
function SG_NSAVE(){ try { localStorage.setItem("sg-notif", JSON.stringify({read:SG_NST.read, paused:SG_NST.paused})); } catch(e) {} }
function SG_NITEMS(){
  var L = SG_NTXT[LANG] || SG_NTXT.fr, out = [], i = 0;
  var libres = GROUPES.filter(function(g){ return !joined.has(g.id) && !hasBlocked(g); });
  libres.forEach(function(g){ favsIn(g).forEach(function(k){ if (out.length < 2) out.push({id:"s-" + g.id + "-" + k, ic:"slot", html:L.slot(esc(k), esc(gname(g)), jour(g.jour) + " " + g.heure), go:"groupe-" + g.id}); }); });
  var fk = Array.from(favs.keys());
  if (fk.length) out.push({id:"w-" + fk[fk.length - 1], ic:"week", html:L.week(esc(fk[fk.length - 1])), go:"cyclos"});
  var tight = libres.filter(function(g){ var r = g.max - nbMembres(g); return r > 0 && r <= 2; })[0];
  if (tight) out.push({id:"f-" + tight.id, ic:"full", html:L.full(esc(gname(tight)), tight.max - nbMembres(tight)), go:"groupe-" + tight.id});
  if (RDVS[0]) out.push({id:"r-" + RDVS[0].id, ic:"rdv", html:L.rdv(esc(RDVS[0].ville), wdName(RDVS[0].wd) + " " + RDVS[0].h), go:"rdv"});
  if (!rated) out.push({id:"a-" + PAST.id, ic:"rate", html:L.rate(esc(PAST.nom)), go:"avis"});
  /* Infos pratiques : un message d'un autre membre dans un de mes groupes (désactivable dans Mon profil) */
  if (SG_NMSG_ON()) GROUPES.filter(function(g){ return joined.has(g.id) && g.msgs.length; }).forEach(function(g){
    var m = g.msgs[g.msgs.length - 1]; if (m[0] === ME.prenom) return;
    out.unshift({id:"m-" + g.id + "-" + g.msgs.length, ic:"msg", html:L.msg(esc(m[0]), esc(gname(g)), esc(String(m[1]).slice(0, 80))), go:"groupe-" + g.id}); });
  out.forEach(function(it){ it.ago = L.ago[Math.min(i++, L.ago.length - 1)]; });
  return out;
}
/* Réglage « Quand quelqu'un écrit dans Infos pratiques » (Mon profil > Notifications), activé par défaut */
function SG_NMSG_ON(){ var a = typeof SG_LOAD === "function" ? SG_LOAD() : null; return !a || a.notifMsg !== false; }
var SG_NIC = {msg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>', slot:SG_IC.groups, week:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8.5 15l2 2 4-4"/></svg>',
  full:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', rdv:SG_IC.rdv, rate:SG_IC.reviews};
var SG_BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
var SG_BELL_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 4.3A6 6 0 0 1 18 9c0 3 .6 4.9 1.3 6M17 16.5H3.5S6 15 6 9c0-.6.1-1.2.3-1.8"/><path d="M10 20a2 2 0 0 0 4 0M3 3l18 18"/></svg>';
function SG_NOTIF(){
  var top = document.querySelector(".top"); if (!top) return;
  var box = document.getElementById("sgnotif");
  if (!box) {
    box = document.createElement("div"); box.id = "sgnotif"; box.className = "sgn";
    var langs = top.querySelector(".langs"); top.insertBefore(box, langs || null);
    document.addEventListener("click", function(e){ if (SG_NST.open && e.target.isConnected && !box.contains(e.target)) { SG_NST.open = false; SG_NDRAW(); } });
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && SG_NST.open) { SG_NST.open = false; SG_NDRAW(); box.querySelector(".sgn-btn").focus(); } });
  }
  SG_NDRAW();
}
function SG_NDRAW(){
  var box = document.getElementById("sgnotif"); if (!box) return;
  var L = SG_NTXT[LANG] || SG_NTXT.fr, items = SG_NITEMS();
  var unread = items.filter(function(it){ return !SG_NST.read[it.id]; }).length;
  var state = SG_NST.paused ? "paused" : SG_NST.open ? "open" : unread ? "new" : items.length ? "read" : "none";
  box.setAttribute("data-state", state);
  box.innerHTML = '<button type="button" class="sgn-btn" aria-haspopup="true" aria-expanded="' + SG_NST.open + '" aria-label="' + L.bell + (unread && !SG_NST.paused ? " · " + unread + " " + L.unread : SG_NST.paused ? " · " + L.paused : "") + '">' +
      (SG_NST.paused ? SG_BELL_OFF : SG_BELL) + (unread && !SG_NST.paused ? '<span class="sgn-n num">' + unread + "</span>" : "") + '<span class="sgn-lab">' + L.bell + "</span></button>" +
    (SG_NST.open ? '<div class="sgn-panel" role="dialog" aria-label="' + L.title + '"><div class="sgn-h"><b>' + L.title + "</b>" +
      (unread ? '<button type="button" class="sgn-all">' + L.all + "</button>" : "") + "</div>" +
      (SG_NST.paused ? '<p class="sgn-paused">' + SG_BELL_OFF + "<span><b>" + L.paused + "</b><br>" + L.pausedHint + "</span></p>" : "") +
      (unread || items.length ? '<ul class="sgn-list">' + items.map(function(it){ return '<li><button type="button" data-ngo="' + it.go + '" data-nid="' + it.id + '" class="' + (SG_NST.read[it.id] ? "" : "unread") + '"><span class="sgn-ic">' + SG_NIC[it.ic] + "</span><span class=\"sgn-t\">" + it.html + "<small>" + it.ago + "</small></span></button></li>"; }).join("") + "</ul>" : "") +
      (!unread && !SG_NST.paused ? '<p class="sgn-empty">✓ ' + L.empty + "</p>" : "") +
      '<div class="sgn-f"><button type="button" class="sgn-pause">' + (SG_NST.paused ? L.resume : L.pause) + "</button></div></div>" : "");
  var btn = box.querySelector(".sgn-btn");
  btn.onclick = function(){ SG_NST.open = !SG_NST.open; SG_NDRAW(); if (SG_NST.open) { var f = box.querySelector(".sgn-panel button"); if (f) f.focus(); } };
  var all = box.querySelector(".sgn-all"); if (all) all.onclick = function(){ items.forEach(function(it){ SG_NST.read[it.id] = 1; }); SG_NSAVE(); SG_NDRAW(); box.querySelector(".sgn-pause").focus(); };
  var pz = box.querySelector(".sgn-pause"); if (pz) pz.onclick = function(){ SG_NST.paused = !SG_NST.paused; SG_NSAVE(); SG_NDRAW(); box.querySelector(".sgn-pause").focus(); };
  box.querySelectorAll("[data-ngo]").forEach(function(b){ b.onclick = function(){ SG_NST.read[b.dataset.nid] = 1; SG_NST.open = false; SG_NSAVE(); go(b.dataset.ngo); }; });
}
var _renderNotif = render;
render = function(){ _renderNotif.apply(this, arguments); SG_NOTIF(); };

/* ---------- En-tête mobile épuré : logo, cloche, menu ----------
   Sous 960 px, la langue, les boutons de compte et le mode démo passent dans un menu qui s'ouvre depuis l'en-tête. */
var SG_MTXT = {fr:{menu:"Menu", close:"Fermer", lang:"Langue", account:"Compte", demo:"Démo"}, nl:{menu:"Menu", close:"Sluiten", lang:"Taal", account:"Account", demo:"Demo"},
  en:{menu:"Menu", close:"Close", lang:"Language", account:"Account", demo:"Demo"}, de:{menu:"Menü", close:"Schließen", lang:"Sprache", account:"Konto", demo:"Demo"}};
var SG_MQ = window.matchMedia("(max-width:959px)");
var SG_MOPEN = false;
function SG_MPLACE(){
  var top = document.querySelector(".top"), langs = document.getElementById("langs"), demo = document.querySelector(".demorow"), sheet = document.getElementById("sgm-sheet");
  if (!top || !langs || !demo || !sheet) return;
  var inSheet = SG_MQ.matches && SG_MOPEN;
  var slotL = sheet.querySelector(".sgm-lang"), slotD = sheet.querySelector(".sgm-demo");
  if (inSheet) { if (langs.parentNode !== slotL) slotL.appendChild(langs); if (demo.parentNode !== slotD) slotD.appendChild(demo); }
  else {
    if (langs.parentNode !== top) top.insertBefore(langs, document.getElementById("sgm-btn"));
    if (demo.parentNode === slotD) { var main = document.getElementById("main"); main.parentNode.insertBefore(demo, main); }
  }
}
function SG_MMENU(){
  var top = document.querySelector(".top"); if (!top) return;
  var L = SG_MTXT[LANG] || SG_MTXT.fr, btn = document.getElementById("sgm-btn"), sheet = document.getElementById("sgm-sheet");
  if (!btn) {
    btn = document.createElement("button"); btn.type = "button"; btn.id = "sgm-btn"; btn.className = "sgm-btn"; btn.setAttribute("aria-controls", "sgm-sheet");
    top.appendChild(btn);
    sheet = document.createElement("div"); sheet.id = "sgm-sheet"; sheet.className = "sgm-sheet"; sheet.hidden = true; sheet.setAttribute("role", "dialog"); sheet.setAttribute("data-nofix", "");
    sheet.innerHTML = '<div class="sgm-card"><div class="sgm-h"><b class="sgm-t"></b><button type="button" class="sgm-x"></button></div><p class="sgm-k sgm-k-lang"></p><div class="sgm-lang"></div><p class="sgm-k sgm-k-demo"></p><div class="sgm-demo"></div></div>';
    document.body.appendChild(sheet);
    var toggle = function(v){ SG_MOPEN = v; sheet.hidden = !v; btn.setAttribute("aria-expanded", v); document.documentElement.classList.toggle("sgm-open", v); SG_MPLACE(); if (v) sheet.querySelector(".sgm-x").focus(); else btn.focus(); };
    btn.onclick = function(){ toggle(!SG_MOPEN); };
    sheet.querySelector(".sgm-x").onclick = function(){ toggle(false); };
    sheet.addEventListener("click", function(e){ if (e.target === sheet) toggle(false); });
    /* Choisir une action dans le menu (profil, connexion, installer, une page…) ferme le menu tout de suite */
    sheet.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("[data-acc], [data-install], [data-close-menu], a[href]");
      if (t && SG_MOPEN && !t.closest(".sgm-sports")) { SG_MOPEN = false; sheet.hidden = true; btn.setAttribute("aria-expanded", false); document.documentElement.classList.remove("sgm-open"); SG_MPLACE(); } }, true);
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && SG_MOPEN) toggle(false); });
    SG_MQ.addEventListener("change", function(){ if (!SG_MQ.matches && SG_MOPEN) toggle(false); SG_MPLACE(); });
    window.addEventListener("hashchange", function(){ if (SG_MOPEN) toggle(false); });
  }
  btn.setAttribute("aria-label", L.menu); btn.setAttribute("aria-expanded", SG_MOPEN);
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  sheet.setAttribute("aria-label", L.menu);
  sheet.querySelector(".sgm-t").textContent = L.menu;
  sheet.querySelector(".sgm-x").setAttribute("aria-label", L.close); sheet.querySelector(".sgm-x").textContent = "×";
  sheet.querySelector(".sgm-k-lang").textContent = L.lang; sheet.querySelector(".sgm-k-demo").textContent = typeof SG_LIVE_ON !== "undefined" && SG_LIVE_ON ? L.account : L.account + " · " + L.demo;  /* vrais comptes : pas de « Démo » */
  SG_MPLACE();
}
var _renderMenu = render;
render = function(){ _renderMenu.apply(this, arguments); SG_MMENU(); };

/* ---------- Bandeaux fixes sur mobile (sous 960 px) ----------
   Haut : menu d'options à gauche, logo et sport choisi au centre (un appui ouvre le menu sur la liste des sports), cloche à droite.
   Bas : 5 boutons de navigation (Accueil, Mes sorties, publier au centre, Défis, Records). Seul le milieu défile. */
var SG_BTXT = {fr:{sport:"Sport", rec:"Records", week:"Ma semaine", change:"Changer de sport"}, nl:{sport:"Sport", rec:"Records", week:"Mijn week", change:"Sport wijzigen"},
  en:{sport:"Sport", rec:"Records", week:"My week", change:"Change sport"}, de:{sport:"Sport", rec:"Rekorde", week:"Meine Woche", change:"Sportart wechseln"}};
/* Pendant le test entre amis, le 5e bouton mène à « Ma semaine » (cœur du test) : « Records » serait vide pour un nouveau venu */
var SG_TAB5_WEEK = typeof SG_MODE !== "undefined" && SG_MODE === "test";
var SG_REC = false;
function SG_SHORT(k){ var n = SPORTS[k].name[LANG]; return n.length > 9 ? n.split(" ")[0] : n; }
function SG_BANDS(){
  var B = SG_BTXT[LANG] || SG_BTXT.fr, top = document.querySelector(".top"), logo = top && top.querySelector(".logo");
  if (!top || !logo) return;
  /* Puce du sport choisi, juste après le logo */
  var chip = document.getElementById("sgb-sport");
  if (!chip) {
    chip = document.createElement("button"); chip.type = "button"; chip.id = "sgb-sport"; chip.className = "sgb-sport"; chip.setAttribute("data-nofix", "");
    logo.after(chip);
    chip.onclick = function(){ var b = document.getElementById("sgm-btn"); if (b && !SG_MOPEN) b.click(); var s = document.querySelector(".sgm-sports [aria-current]"); if (s) s.focus(); };
  }
  chip.style.setProperty("--sc", "var(--c-" + SPORT_KEY + ")");
  chip.setAttribute("aria-label", B.change + " (" + SPORTS[SPORT_KEY].name[LANG] + ")");
  chip.innerHTML = "<span>" + SG_SHORT(SPORT_KEY) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  /* Liste des sports dans le menu d'options */
  var sheet = document.getElementById("sgm-sheet");
  if (sheet) {
    var card = sheet.querySelector(".sgm-card"), box = card.querySelector(".sgm-sports");
    if (!box) {
      card.querySelector(".sgm-h").insertAdjacentHTML("afterend", '<p class="sgm-k sgm-k-sport"></p><div class="sgm-sports"></div>');
      box = card.querySelector(".sgm-sports");
    }
    card.querySelector(".sgm-k-sport").textContent = B.sport;
    var href = function(k){ return SPORT_BUILD.mode === "pages" ? SPORT_BUILD.links[k] : "#"; };
    box.innerHTML = Object.keys(SPORTS).map(function(k){
      return '<a href="' + href(k) + '" data-sport-go="' + k + '" style="--sc:var(--c-' + k + ')"' + (k === SPORT_KEY ? ' aria-current="true"' : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></a>";
    }).join("");
    if (SPORT_BUILD.mode !== "pages") box.querySelectorAll("[data-sport-go]").forEach(function(a){
      a.addEventListener("click", function(e){ e.preventDefault(); var k = a.dataset.sportGo; if (k === SPORT_KEY) return;
        try { localStorage.setItem("sg-sport", k); } catch(_) {} location.hash = ""; location.reload(); });
    });
  }
  /* Barre du bas : 5 boutons */
  var bar = document.querySelector("#tabs div");
  if (bar && !bar.querySelector(".sgb-rec")) {
    var links = [].slice.call(bar.children); /* accueil, publier, défis, mes sorties */
    if (links.length === 4) {
      var rec = document.createElement("a"); rec.href = SG_TAB5_WEEK ? "#semaine" : "#mes-sorties"; rec.className = "sgb-rec";
      rec.innerHTML = SG_TAB5_WEEK
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="m8.5 15 2.2 2.2 4.8-4.7"/></svg>' + B.week
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="m9 14.5-1.5 7L12 19l4.5 2.5-1.5-7"/><path d="m12 6.3.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/></svg>' + B.rec;
      if (!SG_TAB5_WEEK) rec.addEventListener("click", function(){ SG_REC = true; if (location.hash === "#mes-sorties") SG_GOREC(); });
      bar.append(links[0], links[3], links[1], links[2], rec);
      bar.classList.add("sgb-five");
    }
  }
  /* Place de « Défis » (compétition éteinte pendant le test) : bouton « Amis » vers la page Mes amis (Martin, 08/12/2026).
     Si l'admin rallume la compétition, « Défis » reprend sa place et « Amis » reste dans le menu ☰. */
  if (bar) {
    var fr = bar.querySelector(".sgb-friends"), wantFr = typeof SG_ON !== "function" || !SG_ON("competition");
    if (wantFr && !fr) {
      fr = document.createElement("a"); fr.href = "#cyclos"; fr.className = "sgb-friends";
      var five = bar.querySelector(".sgb-rec"); if (five) bar.insertBefore(fr, five); else bar.appendChild(fr);
    } else if (!wantFr && fr) { fr.remove(); fr = null; }
    if (fr) {
      var lab = {fr:"Amis", nl:"Vrienden", en:"Friends", de:"Freunde"}[LANG] || "Amis";
      var html = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>' + lab;
      if (fr.innerHTML !== html) fr.innerHTML = html;
      if (location.hash === "#cyclos") { [].forEach.call(bar.querySelectorAll("a[aria-current]"), function(x){ x.removeAttribute("aria-current"); }); fr.setAttribute("aria-current", "page"); }
      else fr.removeAttribute("aria-current");
    }
  }
  if (SG_REC && location.hash === "#mes-sorties") SG_GOREC();
}
function SG_GOREC(){
  SG_REC = false;
  var r = document.querySelector(".records"); if (!r) return;
  var sec = r.closest("section") || r;
  setTimeout(function(){ sec.scrollIntoView({behavior: "smooth", block: "start"}); }, 30);
}
var _renderBands = render;
render = function(){ _renderBands.apply(this, arguments); SG_BANDS(); };
