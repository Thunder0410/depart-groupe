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
      nudge:"Pour qu'on te reconnaisse au départ : ajoute une photo ou une phrase (« maillot rouge, vélo gris »). Seuls les membres de tes sorties la voient.", nudgeGo:"Compléter mon profil", plan:"Tes sorties prévues", planp:"Tes parties prévues", planSub:"Les groupes que tu as rejoints ou lancés, et les RDV habituels où tu as répondu « Je participe » ou « Peut-être ». Le plus proche en premier.", lead:"Tu es chef de file", going:"Tu y vas", rdvGo:"RDV habituel · tu participes", rdvMaybe:"RDV habituel · peut-être", forDate:function(w){ return "Ta réponse vaut pour " + w + "."; }, goDate:function(w){ return "Tu participes " + w + "."; }, maybeDate:function(w){ return "Peut-être " + w + "."; }, at:" à ", add:"Ajouter une sortie", addp:"Ajouter une partie", crowd:function(n, w, s, l){ return n + " cyclos ont donné leurs dispos pour " + w + " " + s + " autour de " + l + "."; }, crowdp:function(n, w, s, l){ return n + " joueurs ont donné leurs dispos pour " + w + " " + s + " autour de " + l + "."; }, crowdGo:"Choisir ce moment", more:"Plus de critères (vélo, durée, parcours…)", morep:"Plus de critères"},
  nl:{q:"Wanneer wil je fietsen?", qp:"Wanneer wil je spelen?", sub:"Zeg ons wanneer, van waar en aan welk tempo: we tonen je de groepen die op hetzelfde moment vertrekken.",
      subp:"Zeg ons wanneer, van waar en op welk niveau: we tonen je de matchen die zich op hetzelfde moment vormen.",
      day:"Welke dag?", time:"Rond hoe laat?", from:"Van waar?", pace:"Aan welk tempo?", level:"Op welk niveau?",
      go:"Toon mijn voorstellen", res:function(n){ return n === 1 ? "1 voorstel voor jou" : n + " voorstellen voor jou"; }, none:"Nog niets dat past",
      sort:"Van best passend tot minst passend.", forming:"Groep in vorming", club:"Clubrit", rdv:"Vaste afspraak", rdvSee:"Bekijk de afspraak",
      every:function(d){ return "Elke " + d; }, near:"Dicht bij je tijdslot", alt:"Andere manieren om te fietsen", week:"Mijn week", rdvAll:"Vaste afspraken", edit:"Wijzigen",
      nudge:"Zodat ze je herkennen bij het vertrek: voeg een foto of een zin toe (« rood shirt, grijze fiets »). Enkel de leden van je ritten zien dit.", nudgeGo:"Mijn profiel aanvullen", plan:"Je geplande ritten", planp:"Je geplande matchen", planSub:"De groepen waar je bij bent of die je startte, en de vaste afspraken waarvoor je « Ik doe mee » of « Misschien » antwoordde. Het dichtstbije eerst.", lead:"Jij bent kopman", going:"Je gaat mee", rdvGo:"Vaste afspraak · je doet mee", rdvMaybe:"Vaste afspraak · misschien", forDate:function(w){ return "Je antwoord geldt voor " + w + "."; }, goDate:function(w){ return "Je doet mee op " + w + "."; }, maybeDate:function(w){ return "Misschien op " + w + "."; }, at:" om ", add:"Een rit toevoegen", addp:"Een match toevoegen", crowd:function(n, w, s, l){ return n + " fietsers gaven hun beschikbaarheid voor " + w + " " + s + " rond " + l + "."; }, crowdp:function(n, w, s, l){ return n + " spelers gaven hun beschikbaarheid voor " + w + " " + s + " rond " + l + "."; }, crowdGo:"Dit moment kiezen", more:"Meer criteria (fiets, duur, route…)", morep:"Meer criteria"},
  en:{q:"When do you want to ride?", qp:"When do you want to play?", sub:"Tell us when, where from and at what pace: we show you the groups leaving at the same time.",
      subp:"Tell us when, where from and at what level: we show you the matches forming at the same time.",
      day:"Which day?", time:"Around what time?", from:"Where from?", pace:"What pace?", level:"What level?",
      go:"See my suggestions", res:function(n){ return n === 1 ? "1 suggestion for you" : n + " suggestions for you"; }, none:"Nothing fits yet",
      sort:"Best match first.", forming:"Group forming", club:"Club ride", rdv:"Regular meet-up", rdvSee:"See the meet-up",
      every:function(d){ return "Every " + d; }, near:"Close to your slot", alt:"Other ways to ride", week:"My week", rdvAll:"Regular meet-ups", edit:"Change",
      nudge:"So people recognise you at the start: add a photo or a line (\"red jersey, grey bike\"). Only members of your rides see it.", nudgeGo:"Complete my profile", plan:"Your planned rides", planp:"Your planned matches", planSub:"The groups you joined or started, and the regular meet-ups where you answered \"I'm in\" or \"Maybe\". Soonest first.", lead:"You're the ride leader", going:"You're going", rdvGo:"Regular meet-up · you're going", rdvMaybe:"Regular meet-up · maybe", forDate:function(w){ return "Your answer is for " + w + "."; }, goDate:function(w){ return "You're going on " + w + "."; }, maybeDate:function(w){ return "Maybe on " + w + "."; }, at:" at ", add:"Add a ride", addp:"Add a match", crowd:function(n, w, s, l){ return n + " riders are free on " + w + " " + s + " around " + l + "."; }, crowdp:function(n, w, s, l){ return n + " players are free on " + w + " " + s + " around " + l + "."; }, crowdGo:"Pick this time", more:"More criteria (bike, duration, route…)", morep:"More criteria"},
  de:{q:"Wann willst du fahren?", qp:"Wann willst du spielen?", sub:"Sag uns wann, von wo und in welchem Tempo: Wir zeigen dir die Gruppen, die zur gleichen Zeit starten.",
      subp:"Sag uns wann, von wo und auf welchem Niveau: Wir zeigen dir die Spiele, die sich zur gleichen Zeit bilden.",
      day:"Welcher Tag?", time:"Ungefähr wann?", from:"Von wo?", pace:"Welches Tempo?", level:"Welches Niveau?",
      go:"Meine Vorschläge anzeigen", res:function(n){ return n === 1 ? "1 Vorschlag für dich" : n + " Vorschläge für dich"; }, none:"Noch nichts Passendes",
      sort:"Am besten passend zuerst.", forming:"Gruppe bildet sich", club:"Clubausfahrt", rdv:"Fester Treff", rdvSee:"Treff ansehen",
      every:function(d){ return "Jeden " + d; }, near:"Nah an deinem Zeitfenster", alt:"Andere Wege zu fahren", week:"Meine Woche", rdvAll:"Feste Treffs", edit:"Ändern",
      nudge:"Damit man dich am Start erkennt: füge ein Foto oder einen Satz hinzu („rotes Trikot, graues Rad“). Nur Mitglieder deiner Ausfahrten sehen es.", nudgeGo:"Profil ergänzen", plan:"Deine geplanten Ausfahrten", planp:"Deine geplanten Spiele", planSub:"Die Gruppen, denen du beigetreten bist oder die du gestartet hast, und die festen Treffs, bei denen du „Ich bin dabei“ oder „Vielleicht“ geantwortet hast. Das Nächste zuerst.", lead:"Du bist Gruppenleiter", going:"Du bist dabei", rdvGo:"Fester Treff · du bist dabei", rdvMaybe:"Fester Treff · vielleicht", forDate:function(w){ return "Deine Antwort gilt für " + w + "."; }, goDate:function(w){ return "Du bist dabei am " + w + "."; }, maybeDate:function(w){ return "Vielleicht am " + w + "."; }, at:" um ", add:"Ausfahrt hinzufügen", addp:"Spiel hinzufügen", crowd:function(n, w, s, l){ return n + " Radfahrer haben sich für " + w + " " + s + " rund um " + l + " eingetragen."; }, crowdp:function(n, w, s, l){ return n + " Spieler haben sich für " + w + " " + s + " rund um " + l + " eingetragen."; }, crowdGo:"Diesen Zeitpunkt wählen", more:"Weitere Kriterien (Rad, Dauer, Strecke…)", morep:"Weitere Kriterien"}};
/* ---------- Propositions permissives (Martin, 02/12/2026) ----------
   Toujours au moins une proposition ; idéalement trois ; jusqu'à dix quand cinq sorties ou plus collent au filtre.
   Le filtre est souple : ±2 km/h d'allure (±2 crans de niveau au padel), ±30 min, ambiance à un cran près, départ
   à moins de 15 km. Chaque proposition dit ce qui s'écarte du filtre. Un autre type de vélo reste proposé, mais
   en rouge, avec la question « ça te va ? » (Non = la proposition disparaît pour cette visite, rien n'est enregistré).
   Quand trop peu de sorties collent, on élargit : jours voisins (3 jours max) et 80 km, puis toute la semaine.
   Les RDV habituels du même jour à ±1 h de l'heure cherchée sont toujours ajoutés, avec leurs écarts. */
var SG_TOL = {pace:2, min:30, kmOk:5, kmTol:15, near:30, far:80, days:3, want:3, many:5, max:10, rdvNear:60};
var SG_PR_T = {
  fr:{fit:"Colle à ton filtre", otherDay:function(d){ return "Autre jour : " + d; }, ask:"Ce n'est pas le type que tu as choisi. Ça te va ?",
      yes:"Oui, ça me va", no:"Non, merci", wider:"Pas assez de sorties pile dans ton filtre : on a élargi un peu. Chaque écart est indiqué.", type:"Quel type ?"},
  nl:{fit:"Past bij je filter", otherDay:function(d){ return "Andere dag: " + d; }, ask:"Dit is niet het type dat je koos. Is dat oké?",
      yes:"Ja, dat is oké", no:"Nee, bedankt", wider:"Niet genoeg ritten precies binnen je filter: we hebben wat verruimd. Elk verschil staat erbij.", type:"Welk type?"},
  en:{fit:"Fits your filter", otherDay:function(d){ return "Other day: " + d; }, ask:"This isn't the type you chose. Is that OK?",
      yes:"Yes, that's fine", no:"No, thanks", wider:"Not enough outings right inside your filter, so we widened it a little. Each difference is shown.", type:"What type?"},
  de:{fit:"Passt zu deinem Filter", otherDay:function(d){ return "Anderer Tag: " + d; }, ask:"Das ist nicht der Typ, den du gewählt hast. Passt dir das?",
      yes:"Ja, passt", no:"Nein, danke", wider:"Nicht genug Termine genau in deinem Filter: Wir haben etwas erweitert. Jede Abweichung wird angezeigt.", type:"Welcher Typ?"}};
function SG_PR_TX(k){ var t = SG_PR_T[LANG] || SG_PR_T.fr; return t[k]; }
var SG_PR_NO = new Set();      /* propositions refusées (« Non, merci ») : mémoire de la page seulement */
function SG_PR_DAYS(a, b){ var i = WEEK.indexOf(a), j = WEEK.indexOf(b); return a === b ? 0 : i < 0 || j < 0 ? 99 : Math.abs(i - j); }
/* Écart d'un critère : ok = identique, tol = petit écart toléré (compte comme « dans le filtre »), sinon hors filtre */
function SG_PR_ITEM(diff, tol, t){ return {ok:diff === 0, tol:diff > 0 && diff <= tol, t:t}; }

/* Score de compatibilité (remplace compat() de la démo, mêmes poids). o.wide : 1 = jours voisins et 80 km, 2 = toute la semaine, sans limite de distance */
compat = function(g, d, o){
  var wide = (o && o.wide) || 0, dd = SG_PR_DAYS(g.jour, d.jour);
  if (dd && (!wide || (wide === 1 && dd > SG_TOL.days) || dd === 99)) return null;
  if (hasBlocked(g)) return {hidden:true};
  if (!!d.virt !== isVirt(g)) return null;
  var km = isVirt(g) ? 0 : distKm(g.lieu, d.lieu);
  if (km > (wide === 2 ? Infinity : wide ? SG_TOL.far : SG_TOL.near)) return null;
  var why = [], s = 100;
  if (dd) { s -= 18 * dd; why.push({ok:false, t:SG_PR_TX("otherDay")(jour(g.jour))}); }
  var dt = Math.abs(mins(g.heure) - mins(d.heure)); s -= dt / 3;
  why.push(SG_PR_ITEM(dt, SG_TOL.min, dt === 0 ? T("sameTime")(g.heure) : T("diffTime")(g.heure, dt)));
  s -= km * 1.2;
  why.push(isVirt(g) ? {ok:true, t:T("virtSame")(g.virtuel.app)} : {ok:km < SG_TOL.kmOk, tol:km >= SG_TOL.kmOk && km <= SG_TOL.kmTol, t:km < SG_TOL.kmOk ? T("samePlace")(lieu(g.lieu)) : T("farPlace")(Math.round(km))});
  if (!d.anyDur) { var du = Math.abs(g.duree - d.duree); s -= du * 14;
    why.push(SG_PR_ITEM(du, .5, du === 0 ? T("sameDur")(fmtDuree(g.duree)) : T("diffDur")(fmtDuree(g.duree), fmtDuree(d.duree)))); }
  var da = Math.abs(g.allure - d.allure); s -= da * 4;
  why.push(SG_PR_ITEM(da, SG_TOL.pace, da === 0 ? T("samePace")(g.allure) : T("diffPace")(g.allure, d.allure)));
  if (!isEv(g)) { var gn = nervOf(g), dn = d.nerv == null ? 2 : d.nerv, dv = gn - dn; s -= Math.abs(dv) * (PROFILE.rythme > .4 && dv === 1 ? 4 : 10);
    why.push(SG_PR_ITEM(Math.abs(dv), 1, dv === 0 ? T("nervSame")(T("nerv")[gn]) : T("nervDiff")(T("nerv")[gn], T("nerv")[dn]))); }
  if (g.membres.some(function(m){ return SENS[key(m)] === TRUST.lowCrit; })) { s -= 12; why.push({ok:false, t:T("sensWhy")(T("crit")[TRUST.lowCrit])}); }
  var low = profLow(d);
  if (low && !isEv(g) && g.allure < low) return {profHidden:true};
  if (Math.abs(PROFILE.rythme) > .3 && d.allure >= ME.cible && g.allure !== d.allure) { var up = g.allure > d.allure; s += PROFILE.rythme * (g.allure - d.allure) * 2.5;
    if (up && g.allure - d.allure <= 2) why.push({ok:true, t:T("profFit")}); else if (!up) why.push({ok:false, tol:g.allure >= d.allure - SG_TOL.pace, t:T("profSlow")}); }
  var bike = !isVirt(g) && g.velo !== d.velo;
  if (bike) { var proche = (g.velo + d.velo).match(/route.*gravel|gravel.*route/); s -= proche ? 15 : 35; why.push({ok:false, bike:true, t:T("diffBike")(T("bikes")[g.velo], T("bikes")[d.velo])}); }
  var fv = favsIn(g);
  if (fv.length) { s += 8; why.unshift({ok:true, fav:true, t:T("favGoes")(fv.join(", "), fv.length)}); }
  var full = nbMembres(g) >= g.max;
  return {g:g, score:Math.max(0, Math.min(100, Math.round(s))), why:why, full:full, wide:!!dd || km > SG_TOL.near,
          fit:!full && why.every(function(w){ return w.ok || w.tol; })};
};

/* Choix des propositions. extra : propositions déjà notées (RDV habituels). Renvoie {list, fits, widened}. */
function SG_PROPOSE(d, opt){
  opt = opt || {};
  var ok = function(r){ return r && !r.hidden && !r.profHidden && !(r.g && SG_PR_NO.has(r.g.id)); };
  var byScore = function(a, b){ return b.score - a.score; };
  var pool = GROUPES.filter(function(g){ return !(opt.skipJoined && joined.has(g.id)); });
  var strict = (opt.extra || []).slice(), rest = [];
  pool.forEach(function(g){ var r = compat(g, d); if (ok(r)) strict.push(r); else if (!r) rest.push(g); });
  strict.sort(byScore);
  var fits = strict.filter(function(r){ return r.fit; }), list, widened = false;
  if (fits.length >= SG_TOL.many) list = fits.slice(0, SG_TOL.max);
  else {
    list = strict.slice(0, SG_TOL.max);
    for (var w = 1; w <= 2 && list.length < SG_TOL.want; w++) {
      var add = rest.map(function(g){ return compat(g, d, {wide:w}); }).filter(function(r){ return ok(r) && list.every(function(x){ return x.g !== r.g; }); }).sort(byScore);
      add = add.slice(0, SG_TOL.want - list.length);
      if (add.length) { list = list.concat(add); widened = true; }
    }
  }
  /* RDV habituels proches de l'heure cherchée (±1 h) : toujours montrés, ils font vivre le côté unique du site (Martin, 02/12) */
  (opt.extra || []).forEach(function(x){ if (x.rdv && x.near && list.indexOf(x) < 0) list.push(x); });
  return {list:list, fits:fits.length, widened:widened};
}
/* Les écarts d'une proposition avec le filtre (seulement ce qui change, plus les favoris) */
function SG_PR_DIFF(x, all){
  var why = x.why || [], diffs = why.filter(function(w){ return all || w.fav || !w.ok; }), id = x.g ? x.g.id : "";
  if (!all && !diffs.some(function(w){ return !w.ok; })) diffs.push({ok:true, fitLine:true, t:SG_PR_TX("fit")});
  return '<ul class="why sg-pr-why">' + diffs.map(function(w){
    if (w.bike) return '<li class="off sg-pr-bike">' + esc(w.t) + "<br><b>" + SG_PR_TX("ask") + "</b>" +
      (id ? '<span class="sg-pr-ask"><button type="button" class="btn btn-ghost" data-go="groupe-' + esc(id) + '">' + SG_PR_TX("yes") + '</button><button type="button" class="btn btn-ghost" data-pr-no="' + esc(id) + '">' + SG_PR_TX("no") + "</button></span>" : "") + "</li>";
    return '<li class="' + (w.ok ? "" : w.tol ? "tol" : "off") + '"' + (w.fav ? ' style="color:var(--warn);font-weight:600"' : "") + ">" + esc(w.t) + "</li>";
  }).join("") + "</ul>";
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-pr-no]"); if (!b) return;
  SG_PR_NO.add(b.getAttribute("data-pr-no")); rerender();
});
var SG_HQ = {asked:false};
var SG_HQ_MIN = 60;            /* en dessous de ce score, rien ne « convient » : on propose de lancer son groupe */
var SG_HQ_ONASK = typeof SG_HQ_ONASK === "function" ? SG_HQ_ONASK : null;        /* branché par sports/live.js : enregistre la sortie voulue (indicateurs du test) */
function SG_HQ_TX(k){ var t = SG_HQ_T[LANG] || SG_HQ_T.fr; return t[k]; }
function SG_HQ_PADEL(){ return SPORT_KEY === "padel"; }

/* Score d'un RDV habituel pour la sortie voulue (mêmes poids que compat()) */
function SG_HQ_RDV(r, d){
  var dt0 = new Date((JOURS[d.jour] || d.jour) + "T12:00:00"); if (isNaN(dt0)) return null;
  if (r.wd !== dt0.getDay()) return null;
  var s = 95, why = [], dt = Math.abs(mins(r.h) - mins(d.heure)); if (dt > 180) return null; s -= dt / 3;
  why.push(SG_PR_ITEM(dt, SG_TOL.min, dt === 0 ? T("sameTime")(r.h) : T("diffTime")(r.h, dt)));
  var L = LIEUX[d.lieu];
  if (r.lat != null && r.lng != null && L) {
    var t = Math.PI / 180, dl = (r.lat - L.lat) * t, dg = (r.lng - L.lng) * t;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(L.lat * t) * Math.cos(r.lat * t) * Math.sin(dg / 2) * Math.sin(dg / 2);
    var km = 2 * 6371 * Math.asin(Math.sqrt(h)); if (km > SG_TOL.near) return null; s -= km * 1.2;
    if (km >= SG_TOL.kmOk) why.push({ok:false, tol:km <= SG_TOL.kmTol, t:T("farPlace")(Math.round(km))});
  }
  if (r.allure) { var da = Math.abs(r.allure - d.allure); s -= da * 4; why.push(SG_PR_ITEM(da, SG_TOL.pace, da === 0 ? T("samePace")(r.allure) : T("diffPace")(r.allure, d.allure))); }
  return {rdv:r, near:dt <= SG_TOL.rdvNear, score:Math.max(0, Math.min(100, Math.round(s))), why:why, fit:why.every(function(w){ return w.ok || w.tol; })};
}
function SG_HQ_LIST(){
  var d = demande, rdv = [];
  (typeof RDVS !== "undefined" ? RDVS : []).forEach(function(r){ var x = SG_HQ_RDV(r, d); if (x) rdv.push(x); });
  return SG_PROPOSE(d, {skipJoined:true, extra:rdv});
}
function SG_HQ_RDVTILE(x){
  var r = x.rdv;
  return '<a class="card ride sg-hq-rdv" href="#rdv"><div class="time num"><b>' + esc(r.h) + "</b><small>" + wdName(r.wd, "short").replace(".", "") + "</small></div>" +
    '<div class="meta"><span class="sg-hq-kind">' + SG_HQ_TX("rdv") + "</span><h3>" + esc(r.ville) + '</h3><p class="muted" style="font-size:14px">' + esc(r.spot) + "</p>" +
    '<div class="chips"><span class="chip">' + SG_HQ_TX("every")(wdName(r.wd)) + "</span>" + (r.allure ? '<span class="chip num">≈ ' + (SPORT_KEY === "velo" ? kmh(r.allure) : SPORT_NUM(r.allure)) + "</span>" : "") + "</div>" +
    SG_PR_DIFF(x) + '<span class="sg-hq-see">' + SG_HQ_TX("rdvSee") + " →</span></div></a>";
}
function SG_HQ_FORM(){
  var d = demande, P = SG_HQ_PADEL(), max = typeof SG_PACE_MAX !== "undefined" ? SG_PACE_MAX : 36;
  var a = Math.max(14, Math.min(max, +d.allure || (typeof ME !== "undefined" ? ME.cible : 25) || 25));
  var lieux = Object.keys(LIEUX).sort(function(x, y){ return lieu(x).localeCompare(lieu(y), LANGS[LANG]); });
  return '<form class="card stack sg-hq-form" id="sg-hq" novalidate>' +
    '<div class="two"><label for="hq-day">' + SG_HQ_TX("day") + '<select id="hq-day">' + WEEK.map(function(k){ return '<option value="' + k + '"' + (k === d.jour ? " selected" : "") + ">" + jour(k) + "</option>"; }).join("") + "</select></label>" +
    '<label for="hq-time">' + SG_HQ_TX("time") + '<input id="hq-time" type="time" step="900" value="' + esc(d.heure || "09:00") + '"></label></div>' +
    (SPORT_KEY === "velo" ? '<label for="hq-bike">' + SG_PR_TX("type") + '<select id="hq-bike">' + Object.keys(T("bikes")).map(function(k){ return '<option value="' + k + '"' + (k === (d.velo || "route") ? " selected" : "") + ">" + esc(T("bikes")[k]) + "</option>"; }).join("") + "</select></label>" : "") +
    '<label for="hq-from">' + SG_HQ_TX("from") + '<select id="hq-from">' + lieux.map(function(k){ return '<option value="' + k + '"' + (k === d.lieu ? " selected" : "") + ">" + esc(lieu(k)) + "</option>"; }).join("") + "</select></label>" +
    '<label for="hq-pace"><span class="range-head">' + SG_HQ_TX(P ? "level" : "pace") + ' <output class="num" id="hq-o">' + (SPORT_KEY === "velo" ? kmh(a) : SPORT_NUM(a)) + "</output></span>" +
    '<input id="hq-pace" type="range" min="14" max="' + max + '" step="1" value="' + a + '"></label>' +
    '<button class="btn btn-main" type="submit">' + SG_HQ_TX("go") + "</button></form>";
}
function SG_HQ_RESULTS(){
  if (!SG_HQ.asked) return "";
  var P = SG_HQ_LIST(), list = P.list, good = list.filter(function(x){ return x.score >= SG_HQ_MIN && !x.full; });
  var head = '<div class="stack" style="gap:2px"><h2>' + (list.length ? SG_HQ_TX("res")(list.length) : SG_HQ_TX("none")) + "</h2>" + (list.length > 1 ? '<p class="muted" style="font-size:13.5px">' + SG_HQ_TX("sort") + "</p>" : "") +
    (P.widened ? '<p class="sg-pr-wider">' + SG_PR_TX("wider") + "</p>" : "") + "</div>";
  var items = list.map(function(x){
    if (x.rdv) return SG_HQ_RDVTILE(x);
    var g = x.g, kind = g.org ? SG_HQ_TX("club") : SG_HQ_TX("forming");
    return '<div class="sg-hq-item"><span class="sg-hq-kind">' + kind + '</span>' + (x.wide ? "" : '<span class="score num ' + (x.score >= 75 ? "hi" : x.score >= SG_HQ_MIN ? "mid" : "lo") + '">' + x.score + "%</span>") + rideTile(g) + SG_PR_DIFF(x) + "</div>";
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
/* ---------- Sorties prévues en tête de l'accueil (Martin, 02/12/2026) ----------
   Dès que le membre s'est engagé (groupe rejoint ou lancé, RDV habituel avec « Je participe »), l'accueil s'ouvre sur
   ses sorties prévues, en cartes, de la plus proche à la plus lointaine. La question « Quand veux-tu rouler ? » reste
   juste en dessous, sous le titre « Ajouter une sortie ». Sans engagement, l'accueil ne change pas. */
function SG_HQ_WHEN(jourKey, h){ return ((typeof JOURS !== "undefined" && JOURS[jourKey]) || jourKey || "") + " " + (h || ""); }
function SG_HQ_RDVDATE(r){       /* prochaine date du RDV dans la semaine affichée (clé de WEEK), sinon "" */
  for (var i = 0; i < WEEK.length; i++) { var d = new Date(JOURS[WEEK[i]] + "T12:00:00"); if (!isNaN(d) && d.getDay() === r.wd) return WEEK[i]; }
  return "";
}
/* Une réponse à un RDV habituel vaut pour UNE date, la prochaine (r.jour en mode réel, sports/live.js) : on la dit en toutes lettres */
function SG_RDV_ISO(r){ return r.jour || (JOURS[SG_HQ_RDVDATE(r)] || ""); }
function SG_RDV_WHEN(r){
  var iso = SG_RDV_ISO(r), d = new Date(iso + "T12:00:00"); if (isNaN(d)) return wdName(r.wd) + SG_HQ_TX("at") + r.h;
  return new Intl.DateTimeFormat(LANGS[LANG], {weekday:"long", day:"numeric", month:"long"}).format(d) + SG_HQ_TX("at") + r.h;
}
var _rdvCardHQ = rdvCard;
rdvCard = function(r){
  var h = _rdvCardHQ.apply(this, arguments), at = h.indexOf('<div class="rsvp">'); if (at < 0) return h;
  var resp = rdvResp.get(r.id), w = esc(SG_RDV_WHEN(r));
  var line = '<p class="sg-rdv-when' + (resp === "yes" || resp === "maybe" ? " on" : "") + '">📅 ' + (resp === "yes" ? SG_HQ_TX("goDate")(w) : resp === "maybe" ? SG_HQ_TX("maybeDate")(w) : SG_HQ_TX("forDate")(w)) + "</p>";
  return h.slice(0, at) + line + h.slice(at);
};
function SG_HQ_PLANNED(){
  var out = GROUPES.filter(function(g){ return joined.has(g.id); }).map(function(g){ return {g:g, at:SG_HQ_WHEN(g.jour, g.heure)}; });
  (typeof RDVS !== "undefined" ? RDVS : []).forEach(function(r){
    var resp = typeof rdvResp !== "undefined" ? rdvResp.get(r.id) : null;
    if (resp === "yes" || resp === "maybe") { var iso = SG_RDV_ISO(r); out.push({rdv:r, maybe:resp === "maybe", at:(iso || "9999") + " " + r.h}); }
  });
  return out.sort(function(a, b){ return a.at.localeCompare(b.at); });
}
function SG_HQ_PLANVIEW(list){
  return '<section class="stack sg-hq-plan" id="sg-hq-plan">' + list.map(function(x){
    if (x.rdv) { var r = x.rdv;
      return '<div class="sg-hq-item"><span class="sg-hq-kind">' + SG_HQ_TX(x.maybe ? "rdvMaybe" : "rdvGo") + '</span><a class="card ride sg-hq-rdv" href="#rdv"><div class="time num"><b>' + esc(r.h) + "</b><small>" + wdName(r.wd, "short").replace(".", "") + "</small></div>" +
        '<div class="meta"><h3>' + esc(r.ville) + '</h3><p class="muted" style="font-size:14px">' + esc(r.spot) + "</p>" +
        '<p class="sg-rdv-when on">📅 ' + esc(SG_RDV_WHEN(r)) + "</p>" +
        (r.allure ? '<div class="chips"><span class="chip num">≈ ' + (SPORT_KEY === "velo" ? kmh(r.allure) : SPORT_NUM(r.allure)) + "</span></div>" : "") +
        '<span class="sg-hq-see">' + SG_HQ_TX("rdvSee") + " →</span></div></a></div>"; }
    return '<div class="sg-hq-item"><span class="sg-hq-kind">' + SG_HQ_TX(x.g.leaderMe ? "lead" : "going") + "</span>" + rideTile(x.g) + "</div>";
  }).join("") + "</section>";
}
/* Accueil d'un membre engagé (Martin, 08/12/2026) : ses sorties prévues, puis le calendrier de ses favoris sur deux semaines
   (sports/membres.js, SG_FAVCAL). « Ajouter une sortie » et son formulaire sont retirés : le bouton « + » suffit (rejoindre ou
   créer un groupe). Sans engagement, la question « Quand veux-tu rouler ? » reste en tête, le calendrier vient juste après. */
/* Premier jour (audit du 16/12/2026) : un nouveau venu voit qu'il n'est pas seul. Le meilleur créneau de la semaine autour de
   sa région (sg_slot_counts, 30 km, compté seulement à partir de 3 personnes : jamais qui), et un bouton qui remplit la question. */
var SG_HQ_SLOT_H = ["09:00", "12:00", "14:00", "18:00"];
function SG_HQ_CROWD(){
  var m = typeof SG_LV !== "undefined" && SG_LV.slots ? SG_LV.slots : {}, best = null;
  Object.keys(m).forEach(function(k){ var n = +m[k] || 0, d = k.split("|")[0];
    if (n >= 3 && WEEK.indexOf(d) >= 0 && (!best || n > best.n)) best = {k:k, n:n, d:d, s:+k.split("|")[1]}; });
  if (!best || !(T("slots") || [])[best.s]) return "";
  var txt = SG_HQ_TX(SG_HQ_PADEL() ? "crowdp" : "crowd")(best.n, new Intl.DateTimeFormat(LANGS[LANG], {weekday:"long"}).format(new Date(JOURS[best.d] + "T12:00:00")).toLowerCase(), String(T("slots")[best.s]).toLowerCase(), lieu(demande.lieu));
  return '<p class="sg-hq-crowd" id="sg-hq-crowd">👥 ' + esc(txt) + ' <button type="button" class="btn btn-ghost btn-sm" data-hq-crowd="' + esc(best.d + "|" + best.s) + '">' + SG_HQ_TX("crowdGo") + "</button></p>";
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-hq-crowd]"); if (!b) return;
  var p = b.getAttribute("data-hq-crowd").split("|"), d = document.getElementById("hq-day"), t = document.getElementById("hq-time");
  if (d) d.value = p[0]; if (t) t.value = SG_HQ_SLOT_H[+p[1]] || "09:00";
  var f = document.getElementById("sg-hq"); if (f) f.scrollIntoView({behavior:"smooth", block:"center"});
});
function SG_HQ_VIEW(){
  var P = SG_HQ_PADEL(), hello = typeof ME !== "undefined" && ME.prenom ? T("hello")(esc(ME.prenom)) : "", plan = SG_HQ_PLANNED();
  var eyebrow = hello ? '<span class="eyebrow" style="color:#ffcc1f">' + hello + "</span>" : "";
  var cal = typeof SG_FAVCAL === "function" ? SG_FAVCAL() : "";
  /* Martin, 17/12/2026 : le petit calendrier doit se voir dès l'accueil, dans le même ordre pour tous les sports : juste sous le
     titre. Le nouveau venu sans favori ni sortie n'a qu'une ligne d'aide : elle reste après la question. */
  var calTop = cal && cal.indexOf("sg-cal-empty") < 0;
  var top = plan.length
    ? '<section class="hero sg-hq-hero sg-hq-hero-plan">' + eyebrow + "<h1>" + SG_HQ_TX(P ? "planp" : "plan") + "</h1><p>" + SG_HQ_TX("planSub") + "</p></section>" +
      cal + SG_HQ_PLANVIEW(plan)
    : '<section class="hero sg-hq-hero">' + eyebrow + "<h1>" + SG_HQ_TX(P ? "qp" : "q") + "</h1><p>" + SG_HQ_TX(P ? "subp" : "sub") + "</p></section>" +
      (calTop ? cal : "") + SG_HQ_CROWD() + SG_HQ_FORM() + SG_HQ_RESULTS() + (calTop ? "" : cal);
  return top + SG_HQ_NUDGE() +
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
    var bk = document.getElementById("hq-bike"); if (bk) demande.velo = bk.value;
    SG_PR_NO.clear();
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
/* Une seule porte (Martin, 17/12/2026, choix A) : « Rejoindre un groupe » sous le « + » ouvre la même question courte que l'accueil.
   L'ancien formulaire complet reste replié sous « Plus de critères ». */
var _vPublierHQ = vPublier;
vPublier = function(mode){
  var h = _vPublierHQ.apply(this, arguments);
  if (mode !== "find" || SG_ON("accueil")) return h;
  var P = SG_HQ_PADEL();
  return '<section class="hero sg-hq-hero sg-hq-find">' + "<h1>" + SG_HQ_TX(P ? "qp" : "q") + "</h1><p>" + SG_HQ_TX(P ? "subp" : "sub") + "</p></section>" +
    SG_HQ_CROWD() + SG_HQ_FORM() + SG_HQ_RESULTS() +
    '<details class="card sg-hq-more" id="sg-hq-more"' + (SG_HQ.more ? " open" : "") + "><summary>" + SG_HQ_TX(P ? "morep" : "more") + "</summary>" + h + "</details>";
};
/* le compteur « Étape 2 sur 2 » de la colonne de droite suit l'ancien formulaire : visible seulement quand il est déplié */
function SG_HQ_SIDE(){ var lv = document.querySelector(".col-side .live"); if (lv && location.hash === "#trouver" && !SG_ON("accueil")) lv.hidden = !SG_HQ.more; }
document.addEventListener("toggle", function(e){ if (e.target && e.target.id === "sg-hq-more") { SG_HQ.more = e.target.open; SG_HQ_SIDE(); } }, true);
var _renderHQ = render;
render = function(){ _renderHQ.apply(this, arguments); if (!SG_ON("accueil") && (!location.hash || location.hash === "#accueil" || location.hash === "#trouver")) { SG_HQ_WIRE(); SG_HQ_SIDE(); } };
/* Pendant le test entre amis, la région par défaut (visiteur sans compte) est Tournai ; le profil du membre l'emporte ensuite */
if (SG_MODE === "test" && LIEUX.tournai && demande.lieu === "namur") demande.lieu = "tournai";
