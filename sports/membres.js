/* ---------- Fiches des membres, recherche d'amis et calendrier des favoris (Martin, 08/12/2026) ----------
   1. Chiffres sûrs : partout (accueil « Ta saison », Mes sorties, fiche d'un membre), on ne montre plus de kilomètres ni
      d'heures estimés à partir d'une vitesse théorique. Seulement : groupes rejoints, groupes créés, partenaires différents.
   2. Recherche d'amis (page « Mes amis », #cyclos) : chercher un membre par son prénom, ouvrir sa fiche, l'ajouter en favori ★.
      Deux favoris réciproques = amis (règle de l'agenda partagé). En mode test : sg_find_members (2 à 40 caractères,
      20 résultats au plus, sans les comptes en pause, sans qui t'évite, sans qui a refusé d'apparaître).
   3. Calendrier des favoris sur deux semaines (accueil d'un membre connecté, SG_FAVCAL appelé par sports/accueil.js) :
      tes sorties, les groupes où roulent tes favoris, et les disponibilités que tes amis partagent avec toi (sg_friend_dispos).
      Rien de nouveau n'est collecté ni stocké dans le navigateur.
   Injecté par sports/build.py après sports/guide.js. */
var SG_MB_T = {
  fr:{sure:["groupes rejoints","groupes créés","partenaires différents"], sureP:["parties rejointes","parties créées","partenaires différents"],
      sT:"Chercher un membre", sSub:"Par son prénom. Ajoute-le en favori ★ : quand vous êtes favoris l'un de l'autre, vous êtes amis.",
      sPh:"Prénom (2 lettres au moins)", sGo:"Chercher", sNone:"Personne trouvé. Certains membres choisissent de ne pas apparaître dans la recherche.", sShort:"Tape au moins 2 lettres.",
      sSee:"Voir la fiche", fav:"Ajouter en favori", unfav:"Retirer des favoris", friend:"Ami (favoris réciproques)",
      cT:"Le calendrier de tes favoris", cSub:"Les deux prochaines semaines : tes sorties, les groupes où vont tes favoris ★ et les disponibilités que tes amis partagent avec toi.",
      lMe:"Toi", lFav:"Favoris", lFree:"Amis dispos", dNone:"Rien de prévu ce jour-là.", noFav:"Ajoute des favoris ★ pour voir ici quand ils sortent.", find:"Chercher des membres",
      you:"tu y vas", free:function(s){ return "dispo · " + s; }, today:"Aujourd'hui", wk:function(n){ return n === 1 ? "Cette semaine" : "Semaine suivante"; }},
  nl:{sure:["groepen aangesloten","groepen gestart","verschillende partners"], sureP:["matchen meegedaan","matchen gestart","verschillende partners"],
      sT:"Een lid zoeken", sSub:"Op voornaam. Voeg toe als favoriet ★: als jullie elkaars favoriet zijn, zijn jullie vrienden.",
      sPh:"Voornaam (minstens 2 letters)", sGo:"Zoeken", sNone:"Niemand gevonden. Sommige leden kiezen ervoor niet in de zoekresultaten te verschijnen.", sShort:"Typ minstens 2 letters.",
      sSee:"Fiche bekijken", fav:"Als favoriet toevoegen", unfav:"Uit favorieten halen", friend:"Vriend (wederzijdse favorieten)",
      cT:"De kalender van je favorieten", cSub:"De komende twee weken: je eigen ritten, de groepen van je favorieten ★ en de beschikbaarheden die je vrienden met je delen.",
      lMe:"Jij", lFav:"Favorieten", lFree:"Vrienden vrij", dNone:"Niets gepland die dag.", noFav:"Voeg favorieten ★ toe om hier te zien wanneer ze vertrekken.", find:"Leden zoeken",
      you:"je gaat mee", free:function(s){ return "vrij · " + s; }, today:"Vandaag", wk:function(n){ return n === 1 ? "Deze week" : "Volgende week"; }},
  en:{sure:["groups joined","groups created","different partners"], sureP:["matches joined","matches created","different partners"],
      sT:"Find a member", sSub:"By first name. Add them as a favourite ★: when you are each other's favourites, you are friends.",
      sPh:"First name (at least 2 letters)", sGo:"Search", sNone:"Nobody found. Some members choose not to appear in search.", sShort:"Type at least 2 letters.",
      sSee:"See profile", fav:"Add to favourites", unfav:"Remove from favourites", friend:"Friend (mutual favourites)",
      cT:"Your favourites' calendar", cSub:"The next two weeks: your outings, the groups your favourites ★ are joining and the availability your friends share with you.",
      lMe:"You", lFav:"Favourites", lFree:"Friends free", dNone:"Nothing planned that day.", noFav:"Add favourites ★ to see here when they go out.", find:"Find members",
      you:"you're going", free:function(s){ return "free · " + s; }, today:"Today", wk:function(n){ return n === 1 ? "This week" : "Next week"; }},
  de:{sure:["Gruppen beigetreten","Gruppen erstellt","verschiedene Partner"], sureP:["Spiele beigetreten","Spiele erstellt","verschiedene Partner"],
      sT:"Ein Mitglied suchen", sSub:"Nach Vornamen. Füge es als Favorit ★ hinzu: Wenn ihr gegenseitig Favoriten seid, seid ihr Freunde.",
      sPh:"Vorname (mindestens 2 Buchstaben)", sGo:"Suchen", sNone:"Niemand gefunden. Manche Mitglieder möchten nicht in der Suche erscheinen.", sShort:"Gib mindestens 2 Buchstaben ein.",
      sSee:"Profil ansehen", fav:"Zu Favoriten hinzufügen", unfav:"Aus Favoriten entfernen", friend:"Freund (gegenseitige Favoriten)",
      cT:"Der Kalender deiner Favoriten", cSub:"Die nächsten zwei Wochen: deine Termine, die Gruppen deiner Favoriten ★ und die Verfügbarkeit, die deine Freunde mit dir teilen.",
      lMe:"Du", lFav:"Favoriten", lFree:"Freunde frei", dNone:"An diesem Tag ist nichts geplant.", noFav:"Füge Favoriten ★ hinzu, um hier zu sehen, wann sie unterwegs sind.", find:"Mitglieder suchen",
      you:"du bist dabei", free:function(s){ return "frei · " + s; }, today:"Heute", wk:function(n){ return n === 1 ? "Diese Woche" : "Nächste Woche"; }}};
function SG_MB_TX(k){ var t = SG_MB_T[LANG] || SG_MB_T.fr; return t[k] != null ? t[k] : SG_MB_T.fr[k]; }
/* Libellés des trois chiffres sûrs (utilisés par src/demo.html, sports/design.js et sports/profile.js) */
function SG_SURE_LABELS(){ return SG_MB_TX(typeof SPORT_KEY !== "undefined" && SPORT_KEY === "padel" ? "sureP" : "sure"); }

/* ---------- Recherche de membres (page « Mes amis ») ---------- */
var SG_MB = {q:"", res:null, busy:false, day:null};
function SG_MB_LIVE(){ return typeof SG_LIVE_ON !== "undefined" && SG_LIVE_ON && typeof SG_LV !== "undefined" && typeof SG_LV.findMembers === "function"; }
/* Démo : tous les membres fictifs connus (groupes, suggestions, dernière sortie, podium) */
function SG_MB_DEMO(q){
  var seen = {}, out = [], ql = q.toLowerCase(), me = typeof MP_MEKEY === "function" ? MP_MEKEY() : "";
  var add = function(m){ if (!m) return; var k = key(m); if (seen[k] || k === me) return; seen[k] = 1; if (k.toLowerCase().indexOf(ql) >= 0) out.push({k:k, region:"", sports:[]}); };
  GROUPES.forEach(function(g){ g.membres.forEach(add); });
  [typeof POOL !== "undefined" ? POOL : [], typeof PAST !== "undefined" ? PAST.membres : [], typeof SUGG !== "undefined" ? SUGG.map(function(x){ return x[0]; }) : []].forEach(function(L){ L.forEach(add); });
  (SAISON.podium || []).forEach(function(p){ var a = String(p[0]).split(" "); add([a[0], a.slice(1).join(" ")]); });
  return out.slice(0, 20);
}
function SG_MB_SEARCH(q){
  q = String(q || "").trim().slice(0, 40); SG_MB.q = q;
  if (q.length < 2) { SG_MB.res = "short"; rerender(); return; }
  if (!SG_MB_LIVE()) { SG_MB.res = SG_MB_DEMO(q); rerender(); return; }
  SG_MB.busy = true; rerender();
  SG_LV.findMembers(q).then(function(r){ SG_MB.res = r; }, function(){ SG_MB.res = []; }).then(function(){ SG_MB.busy = false; if (location.hash === "#cyclos") rerender(); });
}
function SG_MB_ROW(x){
  var k = x.k, slug = MP_SLUG(k), f = favs.has(k), name = k.trim();
  if (typeof MP_SEEN !== "undefined") MP_SEEN[slug] = k;
  var friend = f && typeof SG_LV !== "undefined" && SG_LV.S && SG_LV.S.friends && x.id && (SG_LV.S.friends.has ? SG_LV.S.friends.has(x.id) : false);
  var meta = [x.region && LIEUX[x.region] ? lieu(x.region) : "", (x.sports || []).filter(function(s){ return SPORTS[s]; }).map(function(s){ return SPORTS[s].name[LANG]; }).join(", ")].filter(Boolean).join(" · ");
  var link = typeof SG_ON !== "function" || SG_ON("profil") || (typeof role !== "undefined" && role === "admin");
  return '<div class="member sg-mb-row"><span class="av" aria-hidden="true">' + esc(name[0] || "?") + '</span><div class="who">' +
    (link ? '<a class="mlink" href="#membre-' + esc(slug) + '" data-member="' + esc(slug) + '" title="' + esc(SG_MB_TX("sSee")) + '">' + esc(name) + "</a>" : "<b>" + esc(name) + "</b>") +
    (meta ? "<br><small>" + esc(meta) + "</small>" : "") + (friend ? '<br><small class="sg-mb-friend">★ ' + SG_MB_TX("friend") + "</small>" : "") + "</div>" +
    '<div class="mact"><button class="ib ' + (f ? "on-fav" : "") + '" data-fav="' + esc(k) + '" aria-pressed="' + f + '" aria-label="' + esc((f ? SG_MB_TX("unfav") : SG_MB_TX("fav")) + " : " + name) + '">' + STAR + "</button></div></div>";
}
function SG_MB_CARD(){
  var r = SG_MB.res, body = "";
  if (SG_MB.busy) body = '<p class="muted">…</p>';
  else if (r === "short") body = '<p class="hint">' + SG_MB_TX("sShort") + "</p>";
  else if (r && !r.length) body = '<p class="muted">' + SG_MB_TX("sNone") + "</p>";
  else if (r) body = '<div class="members">' + r.map(SG_MB_ROW).join("") + "</div>";
  return '<section class="card stack sg-mb-search" id="sg-mb"><div><h2>🔎 ' + SG_MB_TX("sT") + '</h2><p class="muted" style="font-size:13.5px">' + SG_MB_TX("sSub") + "</p></div>" +
    '<form class="row sg-mb-form" id="sg-mb-form" role="search"><label class="sr-only" for="sg-mb-q">' + SG_MB_TX("sT") + '</label>' +
    '<input id="sg-mb-q" type="search" maxlength="40" autocomplete="off" placeholder="' + esc(SG_MB_TX("sPh")) + '" value="' + esc(SG_MB.q) + '">' +
    '<button class="btn btn-main" type="submit">' + SG_MB_TX("sGo") + "</button></form>" + body + "</section>";
}
if (typeof vCyclos === "function") {
  var _vCyclosMB = vCyclos;
  vCyclos = function(){
    var h = _vCyclosMB.apply(this, arguments), c = SG_MB_CARD(), at = h.indexOf("<section");
    return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c;
  };
}
document.addEventListener("submit", function(e){
  if (!e.target || e.target.id !== "sg-mb-form") return;
  e.preventDefault(); var i = document.getElementById("sg-mb-q"); SG_MB_SEARCH(i ? i.value : "");
});

/* ---------- Calendrier des favoris sur deux semaines (accueil) ---------- */
function SG_CAL_ISO(d){ var x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0, 10); }
function SG_CAL_DAYS(){
  var start = new Date(((typeof JOURS !== "undefined" && JOURS[WEEK[0]]) || SG_CAL_ISO(new Date())) + "T12:00:00"), out = [];
  for (var i = 0; i < 14; i++) { var d = new Date(start); d.setDate(start.getDate() + i); out.push(SG_CAL_ISO(d)); }
  return out;
}
function SG_CAL_DATA(){
  var days = SG_CAL_DAYS(), by = {}; days.forEach(function(d){ by[d] = []; });
  var put = function(iso, it){ if (by[iso]) by[iso].push(it); };
  GROUPES.forEach(function(g){
    var iso = (typeof JOURS !== "undefined" && JOURS[g.jour]) || g.jour, fv = favsIn(g), me = joined.has(g.id);
    if (!me && !fv.length) return;
    if (typeof isVirt === "function" && isVirt(g) && typeof SG_ON === "function" && !SG_ON("virtuel")) return;
    if (!me && typeof hasBlocked === "function" && hasBlocked(g)) return;
    put(iso, {t:g.heure, txt:gname(g), who:fv, me:me, href:"#groupe-" + g.id, kind:me ? "me" : "fav"});
  });
  (typeof RDVS !== "undefined" ? RDVS : []).forEach(function(r){
    var resp = typeof rdvResp !== "undefined" ? rdvResp.get(r.id) : null;
    if (resp !== "yes" && resp !== "maybe") return;
    var iso = typeof SG_RDV_ISO === "function" ? SG_RDV_ISO(r) : ""; if (!iso) return;
    put(iso, {t:r.h, txt:r.ville, who:[], me:true, href:"#rdv", kind:"me", maybe:resp === "maybe"});
  });
  var fd = typeof SG_LV !== "undefined" && typeof SG_LV.friendDispos === "function" && SG_LIVE_ON ? SG_LV.friendDispos() : null;
  var sl = T("slots") || [], starts = ["08:00", "12:00", "14:00", "18:00"];
  (fd || []).forEach(function(r){
    put(String(r.jour).slice(0, 10), {t:starts[r.slot] || "", txt:SG_MB_TX("free")(sl[r.slot] || ""), who:[String(r.prenom || "") + (r.initiale ? " " + r.initiale : "")], kind:"free",
      sub:LIEUX[r.lieu] ? lieu(r.lieu) : ""});
  });
  days.forEach(function(d){ by[d].sort(function(a, b){ return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; }); });
  return {days:days, by:by};
}
function SG_FAVCAL(){
  var D = SG_CAL_DATA(), today = D.days[0], nfav = favs.size;
  /* Premier jour (audit du 16/12/2026) : sans favori et sans rien sur deux semaines, pas de calendrier vide, une seule ligne utile */
  if (!nfav && !D.days.some(function(d){ return D.by[d].length; }))
    return '<section class="card sg-cal sg-cal-empty" id="sg-cal"><p class="hint">📅 ' + SG_MB_TX("noFav") + ' <a href="#cyclos">' + SG_MB_TX("find") + " →</a></p></section>";
  if (!SG_MB.day || D.days.indexOf(SG_MB.day) < 0) SG_MB.day = D.days.filter(function(d){ return D.by[d].some(function(x){ return x.kind !== "me"; }); })[0] || D.days.filter(function(d){ return D.by[d].length; })[0] || today;
  var fmt = function(d, o){ return new Intl.DateTimeFormat(LANGS[LANG], o).format(new Date(d + "T12:00:00")); };
  var wd = [0, 1, 2, 3, 4, 5, 6].map(function(i){ return fmt(D.days[i], {weekday:"short"}).replace(".", ""); });
  var cell = function(d){
    var it = D.by[d], k = {me:0, fav:0, free:0}; it.forEach(function(x){ k[x.kind]++; });
    var dots = ["me", "fav", "free"].filter(function(x){ return k[x]; }).map(function(x){ return '<i class="sg-cal-dot ' + x + '"></i>'; }).join("");
    var lab = fmt(d, {weekday:"long", day:"numeric", month:"long"}) + (it.length ? " · " + it.length : "");
    return '<button type="button" class="sg-cal-day' + (d === today ? " today" : "") + (d === SG_MB.day ? " on" : "") + (it.length ? " has" : "") + '" data-cal-day="' + d + '" aria-pressed="' + (d === SG_MB.day) + '" aria-label="' + esc(lab) + '">' +
      '<b class="num">' + fmt(d, {day:"numeric"}) + '</b><span class="sg-cal-dots" aria-hidden="true">' + dots + "</span></button>";
  };
  var sel = D.by[SG_MB.day] || [];
  var list = sel.length ? '<ul class="sg-cal-list">' + sel.map(function(x){
      var who = x.who && x.who.length ? '<span class="sg-cal-who">' + (x.kind === "fav" ? "★ " : "") + esc(x.who.join(", ")) + "</span>" : "";
      var tag = x.me ? '<span class="sg-cal-me">' + (x.maybe ? "?" : "✓") + " " + SG_MB_TX("you") + "</span>" : "";
      var inner = '<span class="sg-cal-t num">' + esc(x.t) + '</span><span class="sg-cal-txt"><b>' + esc(x.txt) + "</b>" + (x.sub ? ' <small class="muted">· ' + esc(x.sub) + "</small>" : "") + "<br>" + who + tag + "</span>";
      return '<li class="' + x.kind + '">' + (x.href ? '<a href="' + x.href + '">' + inner + "</a>" : "<div>" + inner + "</div>") + "</li>"; }).join("") + "</ul>"
    : '<p class="muted sg-cal-none">' + SG_MB_TX("dNone") + "</p>";
  return '<section class="card stack sg-cal" id="sg-cal"><div><h2>📅 ' + SG_MB_TX("cT") + '</h2><p class="muted" style="font-size:13.5px">' + SG_MB_TX("cSub") + "</p></div>" +
    '<div class="sg-cal-legend" aria-hidden="true"><span><i class="sg-cal-dot me"></i>' + SG_MB_TX("lMe") + '</span><span><i class="sg-cal-dot fav"></i>' + SG_MB_TX("lFav") + '</span><span><i class="sg-cal-dot free"></i>' + SG_MB_TX("lFree") + "</span></div>" +
    '<div class="sg-cal-grid" role="group" aria-label="' + esc(SG_MB_TX("cT")) + '">' + wd.map(function(w){ return '<span class="sg-cal-wd" aria-hidden="true">' + esc(w) + "</span>"; }).join("") +
      D.days.map(cell).join("") + "</div>" +
    '<div class="sg-cal-sel"><h3>' + esc(SG_MB.day === today ? SG_MB_TX("today") + " · " + fmt(SG_MB.day, {day:"numeric", month:"long"}) : fmt(SG_MB.day, {weekday:"long", day:"numeric", month:"long"})) + "</h3>" + list + "</div>" +
    (nfav ? "" : '<p class="hint">' + SG_MB_TX("noFav") + ' <a href="#cyclos">' + SG_MB_TX("find") + " →</a></p>") + "</section>";
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-cal-day]"); if (!b) return;
  SG_MB.day = b.getAttribute("data-cal-day");
  var c = document.getElementById("sg-cal"); if (!c) return;
  var tmp = document.createElement("div"); tmp.innerHTML = SG_FAVCAL(); c.replaceWith(tmp.firstChild);
  var nb = document.querySelector('#sg-cal [data-cal-day="' + SG_MB.day + '"]'); if (nb) nb.focus();
});
