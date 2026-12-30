/* ---------- RDV habituels classés selon ce que le membre cherche (Martin, 02/12/2026) ----------
   La page des RDV habituels reprend le filtre de l'accueil (jour, heure, d'où, allure ou niveau) et classe les RDV du
   plus adapté au moins adapté, avec les mêmes tolérances que les propositions de l'accueil (SG_TOL, sports/accueil.js) :
   ±30 min, ±2 km/h, départ à moins de 15 km. Chaque RDV dit ce qui s'écarte de la recherche (autre jour, heure, distance,
   allure, hors saison). Rien n'est masqué : les RDV qui ne collent pas passent en dessous, sous « Les autres RDV ».
   Le filtre reprend la dernière recherche de l'accueil tant que le membre ne l'a pas changé ici. Rien n'est enregistré :
   la recherche vit dans la page seulement (aucune donnée nouvelle, aucun stockage du navigateur).
   Ne modifie ni rdvCard ni ses boutons : il ajoute le filtre avant la liste, une ligne d'écarts en tête de chaque carte,
   et trie RDVS le temps de l'affichage (l'ordre d'origine est rendu juste après).
   Injecté par sports/build.py après sports/accueil.js. */
var SG_RV_T = {
  fr:{title:"Trouver les bons RDV", sub:"Dis-nous quand, d'où et à quelle allure : les RDV qui collent passent en premier.",
      subp:"Dis-nous quand, d'où et à quel niveau : les RDV qui collent passent en premier.", any:"Tous les jours", go:"Classer les RDV",
      fit:function(n){ return n === 1 ? "1 RDV colle à ta recherche" : n + " RDV collent à ta recherche"; }, none:"Aucun RDV ne colle pile : voici les plus proches, avec leurs écarts.",
      others:"Les autres RDV, du plus proche au moins proche", season:function(s){ return "Hors saison : " + s; }},
  nl:{title:"De juiste afspraken vinden", sub:"Zeg ons wanneer, van waar en aan welk tempo: de afspraken die passen, staan bovenaan.",
      subp:"Zeg ons wanneer, van waar en op welk niveau: de afspraken die passen, staan bovenaan.", any:"Elke dag", go:"Afspraken rangschikken",
      fit:function(n){ return n === 1 ? "1 afspraak past bij je zoekopdracht" : n + " afspraken passen bij je zoekopdracht"; }, none:"Geen afspraak past precies: hier de dichtstbijzijnde, met hun verschillen.",
      others:"De andere afspraken, van best tot minst passend", season:function(s){ return "Buiten het seizoen: " + s; }},
  en:{title:"Find the right meet-ups", sub:"Tell us when, where from and at what pace: the meet-ups that fit come first.",
      subp:"Tell us when, where from and at what level: the meet-ups that fit come first.", any:"Any day", go:"Sort the meet-ups",
      fit:function(n){ return n === 1 ? "1 meet-up fits your search" : n + " meet-ups fit your search"; }, none:"No meet-up fits exactly: here are the closest, with their differences.",
      others:"The other meet-ups, closest first", season:function(s){ return "Out of season: " + s; }},
  de:{title:"Die passenden Treffs finden", sub:"Sag uns wann, von wo und in welchem Tempo: Die passenden Treffs stehen oben.",
      subp:"Sag uns wann, von wo und auf welchem Niveau: Die passenden Treffs stehen oben.", any:"Jeder Tag", go:"Treffs sortieren",
      fit:function(n){ return n === 1 ? "1 Treff passt zu deiner Suche" : n + " Treffs passen zu deiner Suche"; }, none:"Kein Treff passt genau: Hier die nächsten, mit ihren Abweichungen.",
      others:"Die anderen Treffs, die passendsten zuerst", season:function(s){ return "Außerhalb der Saison: " + s; }}};
function SG_RV_TX(k){ var t = SG_RV_T[LANG] || SG_RV_T.fr; return t[k]; }
var SG_RV = {manual:false, f:null, sc:{}, first:"", firstOther:"", nFit:0, n:0};

/* Recherche en cours : celle saisie ici, sinon la dernière de l'accueil (jour seulement si une recherche a été faite) */
function SG_RV_FILTER(){
  if (SG_RV.manual && SG_RV.f) return SG_RV.f;
  var d = typeof demande !== "undefined" ? demande : {}, asked = typeof SG_HQ !== "undefined" && SG_HQ.asked;
  return {jour:asked ? d.jour : "", heure:d.heure || "09:00", lieu:d.lieu, allure:+d.allure || (typeof ME !== "undefined" && ME.cible) || 25};
}
function SG_RV_WD(k){ var x = new Date((JOURS[k] || "") + "T12:00:00"); return isNaN(x) ? null : x.getDay(); }
/* Saison d'un RDV pour la date cherchée (ou aujourd'hui) : basse saison = octobre à mars, belle saison = avril à septembre */
function SG_RV_INSEASON(r, f){
  if (!r.saison || r.saison === "all") return true;
  var m = new Date(((f.jour && JOURS[f.jour]) || new Date().toISOString().slice(0, 10)) + "T12:00:00").getMonth() + 1, low = m >= 10 || m <= 3;
  return r.saison === "low" ? low : r.saison === "summer" ? !low : true;
}
/* Score d'un RDV habituel (mêmes poids que compat() et SG_HQ_RDV) ; jamais nul : un RDV loin de la recherche descend, il ne disparaît pas */
function SG_RV_SCORE(r, f){
  var s = 100, why = [], wd = f.jour ? SG_RV_WD(f.jour) : null;
  if (wd != null && r.wd !== wd) { var dd = Math.abs(r.wd - wd); dd = Math.min(dd, 7 - dd); s -= 18 * dd; why.push({ok:false, t:SG_PR_TX("otherDay")(wdName(r.wd))}); }
  var dt = Math.abs(mins(r.h) - mins(f.heure)); s -= dt / 3;
  why.push(SG_PR_ITEM(dt, SG_TOL.min, dt === 0 ? T("sameTime")(r.h) : T("diffTime")(r.h, dt)));
  var L = LIEUX[f.lieu];
  if (r.lat != null && r.lng != null && L) {
    var t = Math.PI / 180, dl = (r.lat - L.lat) * t, dg = (r.lng - L.lng) * t;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(L.lat * t) * Math.cos(r.lat * t) * Math.sin(dg / 2) * Math.sin(dg / 2);
    var km = 2 * 6371 * Math.asin(Math.sqrt(h)); s -= Math.min(km, 80) * 1.2;
    if (km >= SG_TOL.kmOk) why.push({ok:false, tol:km <= SG_RADIUS(), t:T("farPlace")(Math.round(km))});
  }
  if (r.allure) { var da = Math.abs(r.allure - f.allure); s -= da * 4; why.push(SG_PR_ITEM(da, SG_TOL.pace, da === 0 ? T("samePace")(r.allure) : T("diffPace")(r.allure, f.allure))); }
  if (!SG_RV_INSEASON(r, f)) { s -= 25; why.push({ok:false, t:SG_RV_TX("season")(T("seasons")[r.saison])}); }
  return {rdv:r, score:Math.max(0, Math.min(100, Math.round(s))), why:why, fit:why.every(function(w){ return w.ok || w.tol; })};
}
function SG_RV_FORM(f){
  var P = typeof SPORT_KEY !== "undefined" && SPORT_KEY === "padel", velo = typeof SPORT_KEY === "undefined" || SPORT_KEY === "velo";
  var max = typeof SG_PACE_MAX !== "undefined" ? SG_PACE_MAX : 36, a = Math.max(14, Math.min(max, +f.allure || 25));
  var num = function(v){ return velo ? kmh(v) : SPORT_NUM(v); };
  return '<form class="card stack sg-hq-form sg-rv-form" id="sg-rv" novalidate><div><h2>' + SG_RV_TX("title") + '</h2><p class="muted" style="font-size:14px">' + SG_RV_TX(P ? "subp" : "sub") + "</p></div>" +
    '<div class="two"><label for="rv-f-day">' + SG_HQ_TX("day") + '<select id="rv-f-day"><option value="">' + SG_RV_TX("any") + "</option>" +
    WEEK.map(function(k){ return '<option value="' + k + '"' + (k === f.jour ? " selected" : "") + ">" + jour(k) + "</option>"; }).join("") + "</select></label>" +
    '<label for="rv-f-time">' + SG_HQ_TX("time") + '<input id="rv-f-time" type="time" step="900" value="' + esc(f.heure || "09:00") + '"></label></div>' +
    '<div class="two sg-place-row"><div class="sg-place-f"><label for="rv-f-from-q">' + SG_HQ_TX("from") + "</label>" + SG_PLACE_FIELD("rv-f-from", f.lieu, "town") + "</div>" + SG_RADIUS_FIELD("rv-f-rayon") + "</div>" +
    '<label for="rv-f-pace"><span class="range-head">' + SG_HQ_TX(P ? "level" : "pace") + ' <output class="num" id="rv-f-o">' + num(a) + "</output></span>" +
    '<input id="rv-f-pace" type="range" min="14" max="' + max + '" step="1" value="' + a + '"></label>' +
    '<button class="btn btn-main" type="submit">' + SG_RV_TX("go") + "</button></form>";
}

(function(){
  if (typeof vRdv !== "function" || typeof rdvCard !== "function") return;
  var baseView = vRdv, baseCard = rdvCard;
  var byScore = function(a, b){ return SG_RV.sc[b.id].score - SG_RV.sc[a.id].score || mins(a.h) - mins(b.h); };
  vRdv = function(){
    if (!rdvAccepted || !RDVS.length) return baseView();
    var f = SG_RV_FILTER(), keep = RDVS.slice(), at = LIEUX[f.lieu], near = RDVS.filter(function(r){ return !at || r.lat == null || SG_KM2(at, r) <= SG_TOL.max2 || rdvResp.get(r.id); });
    /* un RDV d'un autre pays à plus de 200 km n'aide personne à partir cette semaine ; sans rien de proche, on les garde tous */
    if (near.length) { RDVS.length = 0; near.forEach(function(r){ RDVS.push(r); }); }
    SG_RV.f = f; SG_RV.sc = {}; SG_RV.n = 0;
    RDVS.forEach(function(r){ SG_RV.sc[r.id] = SG_RV_SCORE(r, f); });
    RDVS.sort(byScore);
    var fits = RDVS.filter(function(r){ return SG_RV.sc[r.id].fit; }), other = RDVS.filter(function(r){ return !SG_RV.sc[r.id].fit; });
    SG_RV.nFit = fits.length; SG_RV.first = RDVS[0].id; SG_RV.firstOther = fits.length && other.length ? other[0].id : "";
    try { return baseView(); } finally { RDVS.length = 0; keep.forEach(function(r){ RDVS.push(r); }); }
  };
  rdvCard = function(r){
    var html = baseCard(r), x = SG_RV.sc[r.id], pre = "";
    if (SG_RV.n++ === 0 && SG_RV.f) pre += SG_RV_FORM(SG_RV.f);
    if (!x || r.pending) return pre + html;
    if (r.id === SG_RV.first) pre += SG_RV.nFit ? '<h2 class="sg-rv-sec">' + SG_RV_TX("fit")(SG_RV.nFit) + "</h2>" : '<p class="sg-pr-wider sg-rv-sec">' + SG_RV_TX("none") + "</p>";
    if (r.id === SG_RV.firstOther) pre += '<h2 class="sg-rv-sec">' + SG_RV_TX("others") + "</h2>";
    var strip = '<div class="sg-rv-match">' + (x.fit ? '<span class="score num ' + (x.score >= 75 ? "hi" : "mid") + '">' + x.score + "%</span>" : "") + SG_PR_DIFF(x) + "</div>";
    return pre + html.replace(/(<article\b[^>]*class="card rdv[^"]*"[^>]*>)/, "$1" + strip);
  };
  document.addEventListener("input", function(e){
    if (!e.target || e.target.id !== "rv-f-pace") return;
    var o = document.getElementById("rv-f-o"); if (o) o.textContent = SPORT_KEY === "velo" ? kmh(+e.target.value) : SPORT_NUM(+e.target.value);
  });
  var _bindRV = bind;
  bind = function(h){ _bindRV.apply(this, arguments); var f = h === "rdv" && document.getElementById("sg-rv"); if (f) SG_PLACE_WIRE(f); };
  document.addEventListener("submit", function(e){
    if (!e.target || e.target.id !== "sg-rv") return;
    e.preventDefault();
    var v = function(id){ return document.getElementById(id).value; };
    SG_RV.manual = true; demande.rayon = +v("rv-f-rayon");
    SG_RV.f = {jour:v("rv-f-day"), heure:v("rv-f-time") || "09:00", lieu:v("rv-f-from"), allure:+v("rv-f-pace")};
    rerender();
    setTimeout(function(){ var h = document.querySelector(".sg-rv-sec"); if (h) h.scrollIntoView({behavior:"smooth", block:"start"}); }, 40);
  });
})();
