/* ---------- Accueil à une seule question (docs/strategie-test.md, décision 1) ----------
   « Quand veux-tu rouler ? » (« jouer ? » au padel) : quand, d'où, à quelle allure / quel niveau.
   La réponse est UNE liste qui mélange groupes en formation, sorties de club et RDV habituels, du plus adapté au
   moins adapté (même score que « Trouver mon groupe », fonction compat()). « Lancer mon groupe » n'apparaît qu'en
   dernier recours, quand rien ne convient. Ma semaine et les RDV habituels passent en liens secondaires.
   Drapeau « accueil » (sports/flags.js) : éteint = cet accueil ; allumé = l'ancien tableau de bord.
   Injecté par sports/build.py après sports/live.js : cette vue remplace celle des autres couches. */
var SG_HQ_T = {
  fr:{q:"Quand veux-tu rouler ?", qp:"Quand veux-tu jouer ?", sub:"Dis-nous quand, d'où et à quelle allure : on te montre les groupes qui partent au même moment.",
      subp:"Dis-nous quand, d'où et à quel niveau : on te montre les parties qui se forment au même moment.",
      day:"Quel jour ?", time:"Vers quelle heure ?", from:"D'où ?", pace:"À quelle allure ?", level:"À quel niveau ?",
      go:"Voir mes propositions", res:function(n){ return n === 1 ? "1 proposition pour toi" : n + " propositions pour toi"; }, none:"Rien ne colle pour l'instant",
      sort:"Du plus adapté au moins adapté.", forming:"Groupe en formation", club:"Sortie de club", rdv:"RDV habituel", rdvSee:"Voir le RDV",
      every:function(d){ return "Chaque " + d; }, near:"Proche de ton créneau", alt:"Autres façons de rouler", week:"Ma semaine", rdvAll:"RDV habituels", edit:"Changer",
      nudge:"Pour qu'on te reconnaisse au départ : ajoute une photo ou une phrase (« maillot rouge, vélo gris »). Seuls les membres de tes sorties la voient.", nudgeGo:"Compléter mon profil"},
  nl:{q:"Wanneer wil je fietsen?", qp:"Wanneer wil je spelen?", sub:"Zeg ons wanneer, van waar en aan welk tempo: we tonen je de groepen die op hetzelfde moment vertrekken.",
      subp:"Zeg ons wanneer, van waar en op welk niveau: we tonen je de matchen die zich op hetzelfde moment vormen.",
      day:"Welke dag?", time:"Rond hoe laat?", from:"Van waar?", pace:"Aan welk tempo?", level:"Op welk niveau?",
      go:"Toon mijn voorstellen", res:function(n){ return n === 1 ? "1 voorstel voor jou" : n + " voorstellen voor jou"; }, none:"Nog niets dat past",
      sort:"Van best passend tot minst passend.", forming:"Groep in vorming", club:"Clubrit", rdv:"Vaste afspraak", rdvSee:"Bekijk de afspraak",
      every:function(d){ return "Elke " + d; }, near:"Dicht bij je tijdslot", alt:"Andere manieren om te fietsen", week:"Mijn week", rdvAll:"Vaste afspraken", edit:"Wijzigen",
      nudge:"Zodat ze je herkennen bij het vertrek: voeg een foto of een zin toe (« rood shirt, grijze fiets »). Enkel de leden van je ritten zien dit.", nudgeGo:"Mijn profiel aanvullen"},
  en:{q:"When do you want to ride?", qp:"When do you want to play?", sub:"Tell us when, where from and at what pace: we show you the groups leaving at the same time.",
      subp:"Tell us when, where from and at what level: we show you the matches forming at the same time.",
      day:"Which day?", time:"Around what time?", from:"Where from?", pace:"What pace?", level:"What level?",
      go:"See my suggestions", res:function(n){ return n === 1 ? "1 suggestion for you" : n + " suggestions for you"; }, none:"Nothing fits yet",
      sort:"Best match first.", forming:"Group forming", club:"Club ride", rdv:"Regular meet-up", rdvSee:"See the meet-up",
      every:function(d){ return "Every " + d; }, near:"Close to your slot", alt:"Other ways to ride", week:"My week", rdvAll:"Regular meet-ups", edit:"Change",
      nudge:"So people recognise you at the start: add a photo or a line (\"red jersey, grey bike\"). Only members of your rides see it.", nudgeGo:"Complete my profile"},
  de:{q:"Wann willst du fahren?", qp:"Wann willst du spielen?", sub:"Sag uns wann, von wo und in welchem Tempo: Wir zeigen dir die Gruppen, die zur gleichen Zeit starten.",
      subp:"Sag uns wann, von wo und auf welchem Niveau: Wir zeigen dir die Spiele, die sich zur gleichen Zeit bilden.",
      day:"Welcher Tag?", time:"Ungefähr wann?", from:"Von wo?", pace:"Welches Tempo?", level:"Welches Niveau?",
      go:"Meine Vorschläge anzeigen", res:function(n){ return n === 1 ? "1 Vorschlag für dich" : n + " Vorschläge für dich"; }, none:"Noch nichts Passendes",
      sort:"Am besten passend zuerst.", forming:"Gruppe bildet sich", club:"Clubausfahrt", rdv:"Fester Treff", rdvSee:"Treff ansehen",
      every:function(d){ return "Jeden " + d; }, near:"Nah an deinem Zeitfenster", alt:"Andere Wege zu fahren", week:"Meine Woche", rdvAll:"Feste Treffs", edit:"Ändern",
      nudge:"Damit man dich am Start erkennt: füge ein Foto oder einen Satz hinzu („rotes Trikot, graues Rad“). Nur Mitglieder deiner Ausfahrten sehen es.", nudgeGo:"Profil ergänzen"}};
var SG_HQ = {asked:false};
var SG_HQ_MIN = 60;            /* en dessous de ce score, rien ne « convient » : on propose de lancer son groupe */
var SG_HQ_ONASK = typeof SG_HQ_ONASK === "function" ? SG_HQ_ONASK : null;        /* branché par sports/live.js : enregistre la sortie voulue (indicateurs du test) */
function SG_HQ_TX(k){ var t = SG_HQ_T[LANG] || SG_HQ_T.fr; return t[k]; }
function SG_HQ_PADEL(){ return SPORT_KEY === "padel"; }

/* Score d'un RDV habituel pour la sortie voulue (mêmes poids que compat()) */
function SG_HQ_RDV(r, d){
  var dt0 = new Date((JOURS[d.jour] || d.jour) + "T12:00:00"); if (isNaN(dt0)) return null;
  if (r.wd !== dt0.getDay()) return null;
  var s = 95, dt = Math.abs(mins(r.h) - mins(d.heure)); s -= dt / 3;
  var L = LIEUX[d.lieu];
  if (r.lat != null && r.lng != null && L) {
    var t = Math.PI / 180, dl = (r.lat - L.lat) * t, dg = (r.lng - L.lng) * t;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(L.lat * t) * Math.cos(r.lat * t) * Math.sin(dg / 2) * Math.sin(dg / 2);
    var km = 2 * 6371 * Math.asin(Math.sqrt(h)); if (km > 30) return null; s -= km * 1.2;
  }
  if (r.allure) s -= Math.abs(r.allure - d.allure) * 4;
  return {rdv:r, score:Math.max(0, Math.min(100, Math.round(s)))};
}
function SG_HQ_LIST(){
  var d = demande, out = [];
  GROUPES.forEach(function(g){ if (joined.has(g.id)) return; var r = compat(g, d); if (r && !r.hidden && !r.profHidden) out.push(r); });
  (typeof RDVS !== "undefined" ? RDVS : []).forEach(function(r){ var x = SG_HQ_RDV(r, d); if (x) out.push(x); });
  return out.sort(function(a, b){ return b.score - a.score; });
}
function SG_HQ_RDVTILE(x){
  var r = x.rdv;
  return '<a class="card ride sg-hq-rdv" href="#rdv"><div class="time num"><b>' + esc(r.h) + "</b><small>" + wdName(r.wd, "short").replace(".", "") + "</small></div>" +
    '<div class="meta"><span class="sg-hq-kind">' + SG_HQ_TX("rdv") + "</span><h3>" + esc(r.ville) + '</h3><p class="muted" style="font-size:14px">' + esc(r.spot) + "</p>" +
    '<div class="chips"><span class="chip">' + SG_HQ_TX("every")(wdName(r.wd)) + "</span>" + (r.allure ? '<span class="chip num">≈ ' + (SPORT_KEY === "velo" ? kmh(r.allure) : SPORT_NUM(r.allure)) + "</span>" : "") + "</div>" +
    '<span class="sg-hq-see">' + SG_HQ_TX("rdvSee") + " →</span></div></a>";
}
function SG_HQ_FORM(){
  var d = demande, P = SG_HQ_PADEL(), max = typeof SG_PACE_MAX !== "undefined" ? SG_PACE_MAX : 36;
  var a = Math.max(14, Math.min(max, +d.allure || (typeof ME !== "undefined" ? ME.cible : 25) || 25));
  var lieux = Object.keys(LIEUX).sort(function(x, y){ return lieu(x).localeCompare(lieu(y), LANGS[LANG]); });
  return '<form class="card stack sg-hq-form" id="sg-hq" novalidate>' +
    '<div class="two"><label for="hq-day">' + SG_HQ_TX("day") + '<select id="hq-day">' + WEEK.map(function(k){ return '<option value="' + k + '"' + (k === d.jour ? " selected" : "") + ">" + jour(k) + "</option>"; }).join("") + "</select></label>" +
    '<label for="hq-time">' + SG_HQ_TX("time") + '<input id="hq-time" type="time" step="900" value="' + esc(d.heure || "09:00") + '"></label></div>' +
    '<label for="hq-from">' + SG_HQ_TX("from") + '<select id="hq-from">' + lieux.map(function(k){ return '<option value="' + k + '"' + (k === d.lieu ? " selected" : "") + ">" + esc(lieu(k)) + "</option>"; }).join("") + "</select></label>" +
    '<label for="hq-pace"><span class="range-head">' + SG_HQ_TX(P ? "level" : "pace") + ' <output class="num" id="hq-o">' + (SPORT_KEY === "velo" ? kmh(a) : SPORT_NUM(a)) + "</output></span>" +
    '<input id="hq-pace" type="range" min="14" max="' + max + '" step="1" value="' + a + '"></label>' +
    '<button class="btn btn-main" type="submit">' + SG_HQ_TX("go") + "</button></form>";
}
function SG_HQ_RESULTS(){
  if (!SG_HQ.asked) return "";
  var list = SG_HQ_LIST(), good = list.filter(function(x){ return x.score >= SG_HQ_MIN && !x.full; });
  var head = '<div class="stack" style="gap:2px"><h2>' + (list.length ? SG_HQ_TX("res")(list.length) : SG_HQ_TX("none")) + "</h2>" + (list.length > 1 ? '<p class="muted" style="font-size:13.5px">' + SG_HQ_TX("sort") + "</p>" : "") + "</div>";
  var items = list.map(function(x){
    if (x.rdv) return SG_HQ_RDVTILE(x);
    var g = x.g, kind = g.org ? SG_HQ_TX("club") : SG_HQ_TX("forming");
    return '<div class="sg-hq-item"><span class="sg-hq-kind">' + kind + '</span><span class="score num ' + (x.score >= 75 ? "hi" : x.score >= SG_HQ_MIN ? "mid" : "lo") + '">' + x.score + "%</span>" + rideTile(g) + "</div>";
  }).join("");
  var lead = good.length ? "" : '<article class="card new-group stack sg-hq-lead"><h3>' + T("noneFits") + '</h3><p class="muted" style="font-size:14.5px">' + T("noneFitsText") + "</p>" +
    '<button class="btn btn-main" data-go="publier">' + T("noneFitsLead") + "</button></article>";
  return '<section class="stack sg-hq-res" id="sg-hq-res">' + head + items + lead + "</section>";
}
/* Rappel discret : ni photo ni « Comment me reconnaître » → on le propose (jamais obligatoire) */
function SG_HQ_NUDGE(){
  var a = typeof SG_LOGGED === "function" && SG_LOGGED() ? SG_LOAD() : null;
  if (!a || a.photo || a.look) return "";
  return '<aside class="card sg-hq-nudge"><p>' + SG_HQ_TX("nudge") + '</p><button type="button" class="btn btn-ghost" data-hq-prof>' + SG_HQ_TX("nudgeGo") + "</button></aside>";
}
function SG_HQ_VIEW(){
  var P = SG_HQ_PADEL(), hello = typeof ME !== "undefined" && ME.prenom ? T("hello")(esc(ME.prenom)) : "";
  return '<section class="hero sg-hq-hero">' + (hello ? '<span class="eyebrow" style="color:#ffcc1f">' + hello + "</span>" : "") +
    "<h1>" + SG_HQ_TX(P ? "qp" : "q") + "</h1><p>" + SG_HQ_TX(P ? "subp" : "sub") + "</p></section>" +
    SG_HQ_FORM() + SG_HQ_RESULTS() + SG_HQ_NUDGE() +
    '<nav class="sg-hq-alt" aria-label="' + SG_HQ_TX("alt") + '"><a href="#semaine">📅 ' + SG_HQ_TX("week") + '</a><a href="#rdv">📍 ' + SG_HQ_TX("rdvAll") + "</a></nav>";
}
function SG_HQ_WIRE(){
  var np = document.querySelector("[data-hq-prof]"); if (np && !np.dataset.w) { np.dataset.w = "1"; np.addEventListener("click", function(){ SG_PROFILE(); }); }
  var f = document.getElementById("sg-hq"); if (!f || f.dataset.w) return; f.dataset.w = "1";
  var o = document.getElementById("hq-o"), pc = document.getElementById("hq-pace");
  pc.addEventListener("input", function(){ o.textContent = SPORT_KEY === "velo" ? kmh(+pc.value) : SPORT_NUM(+pc.value); });
  f.addEventListener("submit", function(e){
    e.preventDefault();
    demande.jour = document.getElementById("hq-day").value; demande.heure = document.getElementById("hq-time").value || "09:00";
    demande.lieu = document.getElementById("hq-from").value; demande.allure = +pc.value; demande.virt = false; demande.anyDur = true;
    SG_HQ.asked = true;
    if (typeof SG_HQ_ONASK === "function") { try { SG_HQ_ONASK({jour:demande.jour, heure:demande.heure, lieu:demande.lieu, allure:demande.allure}); } catch(_) {} }
    rerender();
    setTimeout(function(){ var r = document.getElementById("sg-hq-res"); if (r) r.scrollIntoView({behavior:"smooth", block:"start"}); }, 40);
  });
}
var _vAccueilHQ = vAccueil;
/* window.SG_HQ_TOP (mode test, sports/live.js) : encart prioritaire sous la question, par exemple « compte en pause » */
vAccueil = function(){
  if (SG_ON("accueil")) return _vAccueilHQ.apply(this, arguments);
  var h = SG_HQ_VIEW(), top = typeof window.SG_HQ_TOP === "function" ? window.SG_HQ_TOP() : "", at = h.indexOf("</section>");
  return top ? (at >= 0 ? h.slice(0, at + 10) + top + h.slice(at + 10) : top + h) : h;
};
var _renderHQ = render;
render = function(){ _renderHQ.apply(this, arguments); if (!SG_ON("accueil") && (!location.hash || location.hash === "#accueil")) SG_HQ_WIRE(); };
/* Pendant le test entre amis, la région par défaut (visiteur sans compte) est Tournai ; le profil du membre l'emporte ensuite */
if (SG_MODE === "test" && LIEUX.tournai && demande.lieu === "namur") demande.lieu = "tournai";
