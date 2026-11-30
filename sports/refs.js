/* ---------- Références de niveau par sport : FTP, chronos, records, classement ----------
   Saisies à la main ou préremplies depuis Strava quand Strava les fournit (FTP et poids, meilleurs temps en course).
   Les autres ne voient qu'une valeur arrondie, jamais la valeur exacte ni le poids, et seulement si la personne l'accepte. */
var REF_L = {
fr:{title:"Mes références", lead:"Elles aident à te proposer les bons partenaires et à jauger un groupe avant de le rejoindre.", vis:"Montrer aux autres", visOpts:["Une valeur arrondie","Rien"],
  strava:"Importer depuis Strava", stravaOk:"Valeurs importées depuis Strava : vérifie-les puis enregistre.", stravaNo:"Strava ne fournit pas cette donnée : saisis-la toi-même.", stravaNeed:"Relie d'abord Strava dans « Applis reliées ».",
  opt:"facultatif", ref:"Réf.", group:"Références du groupe", you:"toi", est:"estimation"},
nl:{title:"Mijn referenties", lead:"Ze helpen om je de juiste partners voor te stellen en een groep in te schatten voor je aansluit.", vis:"Tonen aan anderen", visOpts:["Een afgeronde waarde","Niets"],
  strava:"Importeren uit Strava", stravaOk:"Waarden geïmporteerd uit Strava: controleer ze en sla op.", stravaNo:"Strava levert dit gegeven niet: vul het zelf in.", stravaNeed:"Koppel eerst Strava bij « Gekoppelde apps ».",
  opt:"optioneel", ref:"Ref.", group:"Referenties van de groep", you:"jij", est:"schatting"},
en:{title:"My benchmarks", lead:"They help us suggest the right partners and let you size up a group before joining.", vis:"Show to others", visOpts:["A rounded value","Nothing"],
  strava:"Import from Strava", stravaOk:"Values imported from Strava: check them, then save.", stravaNo:"Strava doesn't provide this: enter it yourself.", stravaNeed:"Connect Strava first under « Connected apps ».",
  opt:"optional", ref:"Ref.", group:"Group benchmarks", you:"you", est:"estimate"},
de:{title:"Meine Referenzwerte", lead:"Sie helfen, dir passende Partner vorzuschlagen und eine Gruppe vor dem Beitritt einzuschätzen.", vis:"Anderen zeigen", visOpts:["Einen gerundeten Wert","Nichts"],
  strava:"Aus Strava importieren", stravaOk:"Werte aus Strava importiert: prüfe sie und speichere.", stravaNo:"Strava liefert diesen Wert nicht: gib ihn selbst ein.", stravaNeed:"Verbinde zuerst Strava unter « Verbundene Apps ».",
  opt:"optional", ref:"Ref.", group:"Referenzwerte der Gruppe", you:"du", est:"Schätzung"}
};
/* Champs par sport. t: "num" ou "time" (mm:ss ou h:mm:ss). pub: false = jamais montré (poids). strava: importable. */
var REF_FIELDS = {
  velo:[{id:"ftp",t:"num",u:"W",strava:true,l:{fr:"FTP",nl:"FTP",en:"FTP",de:"FTP"},h:{fr:"Puissance tenue environ 1 h.",nl:"Vermogen dat je ongeveer 1 u volhoudt.",en:"Power you can hold for about 1 h.",de:"Leistung, die du etwa 1 Std. hältst."}},
        {id:"kg",t:"num",u:"kg",strava:true,pub:false,l:{fr:"Poids",nl:"Gewicht",en:"Weight",de:"Gewicht"},h:{fr:"Pour calculer tes W/kg. Jamais montré.",nl:"Om je W/kg te berekenen. Nooit getoond.",en:"To work out your W/kg. Never shown.",de:"Für deine W/kg. Wird nie gezeigt."}}],
  course:[{id:"t5",t:"time",strava:true,l:{fr:"5 km",nl:"5 km",en:"5 km",de:"5 km"}},{id:"t10",t:"time",strava:true,l:{fr:"10 km",nl:"10 km",en:"10 km",de:"10 km"}},{id:"t20",t:"time",strava:true,l:{fr:"20 km ou semi",nl:"20 km of halve",en:"20 km or half",de:"20 km oder Halbmarathon"}}],
  natation:[{id:"t100",t:"time",l:{fr:"100 m",nl:"100 m",en:"100 m",de:"100 m"}},{id:"t1k",t:"time",l:{fr:"1 km",nl:"1 km",en:"1 km",de:"1 km"}}],
  rando:[{id:"dplus",t:"num",u:"m D+",l:{fr:"Dénivelé sur une journée",nl:"Hoogtemeters op één dag",en:"Climbing in one day",de:"Höhenmeter an einem Tag"}},{id:"km",t:"num",u:"km",l:{fr:"Distance sur une journée",nl:"Afstand op één dag",en:"Distance in one day",de:"Strecke an einem Tag"}}],
  muscu:[{id:"bench",t:"num",u:"kg",l:{fr:"Développé couché (1 rép. max)",nl:"Bankdrukken (1RM)",en:"Bench press (1RM)",de:"Bankdrücken (1RM)"}},{id:"squat",t:"num",u:"kg",l:{fr:"Squat (1 rép. max)",nl:"Squat (1RM)",en:"Squat (1RM)",de:"Kniebeuge (1RM)"}},{id:"dead",t:"num",u:"kg",l:{fr:"Soulevé de terre (1 rép. max)",nl:"Deadlift (1RM)",en:"Deadlift (1RM)",de:"Kreuzheben (1RM)"}}],
  padel:[{id:"cls",t:"text",l:{fr:"Classement",nl:"Klassement",en:"Ranking",de:"Rangliste"},h:{fr:"Catégorie de tournoi (P25 à P1000) ou ton niveau de club.",nl:"Toernooicategorie (P25 tot P1000) of je clubniveau.",en:"Tournament category (P25 to P1000) or your club level.",de:"Turnierkategorie (P25 bis P1000) oder dein Clubniveau."}},{id:"pts",t:"num",u:"pts",l:{fr:"Points de classement",nl:"Klassementspunten",en:"Ranking points",de:"Ranglistenpunkte"}}]
};
function REF_T(){ return REF_L[LANG] || REF_L.fr; }
function REF_FMT_TIME(s){ s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); }
function REF_PARSE_TIME(t){ if (!t) return null; var p = String(t).trim().split(":").map(Number); if (p.some(isNaN)) return null; return p.reduce(function(a, b){ return a * 60 + b; }, 0); }
function REF_DEC(v, d){ return (LANG === "en" ? v.toFixed(d) : v.toFixed(d).replace(".", ",")); }
/* Estimation à partir de l'allure interne (échelle vélo 12 à 38) : sert aux membres fictifs de la démo et au préremplissage Strava */
function REF_EST(k, v){
  v = +v;
  if (k === "velo") return {ftp:Math.round((1.2 + (v - 18) * 0.19) * 72 / 5) * 5, kg:72};
  if (k === "course") { var p = 3600 / (v * 0.42); return {t5:REF_FMT_TIME(p * 5 * 0.93), t10:REF_FMT_TIME(p * 10 * 0.97), t20:REF_FMT_TIME(p * 21.1 * 1.01)}; }
  if (k === "natation") { var q = 360 / (v * 0.111); return {t100:REF_FMT_TIME(q * 0.85), t1k:REF_FMT_TIME(q * 10.4)}; }
  if (k === "rando") return {dplus:Math.round((300 + (v - 18) * 90) / 50) * 50, km:Math.round(12 + (v - 18) * 1.5)};
  if (k === "muscu") return {bench:Math.round((40 + (v - 18) * 5.5) / 2.5) * 2.5, squat:Math.round((55 + (v - 18) * 7) / 5) * 5, dead:Math.round((70 + (v - 18) * 8) / 5) * 5};
  if (k === "padel") { var lv = SPORT_LEVEL(v); return {cls:["P25","P50","P100","P200","P300"][lv - 1], pts:[20,60,150,320,600][lv - 1]}; }
  return {};
}
/* Valeur courte montrée aux autres */
function REF_SHORT(k, r){
  if (!r) return "";
  if (k === "velo") { var f = +r.ftp, kg = +r.kg; if (!f) return ""; return kg ? "≈ " + REF_DEC(Math.round(f / kg * 10) / 10, 1) + " W/kg" : "FTP ≈ " + Math.round(f / 10) * 10 + " W"; }
  if (k === "course") { var x = r.t10 ? ["10 km", r.t10] : r.t5 ? ["5 km", r.t5] : r.t20 ? ["20 km", r.t20] : null; if (!x) return ""; var s = REF_PARSE_TIME(x[1]); return s ? x[0] + " ≈ " + REF_FMT_TIME(Math.round(s / 30) * 30) : ""; }
  if (k === "natation") { var y = r.t100 ? ["100 m", r.t100, 5] : r.t1k ? ["1 km", r.t1k, 30] : null; if (!y) return ""; var t = REF_PARSE_TIME(y[1]); return t ? y[0] + " ≈ " + REF_FMT_TIME(Math.round(t / y[2]) * y[2]) : ""; }
  if (k === "rando") return r.dplus ? "≈ " + Math.round(r.dplus / 100) * 100 + " m D+" : r.km ? "≈ " + r.km + " km" : "";
  if (k === "muscu") return r.bench ? {fr:"Dév. couché",nl:"Bankdrukken",en:"Bench",de:"Bankdrücken"}[LANG] + " ≈ " + Math.round(r.bench / 5) * 5 + " kg" : r.squat ? "Squat ≈ " + Math.round(r.squat / 5) * 5 + " kg" : "";
  if (k === "padel") return r.cls ? String(r.cls).toUpperCase() : r.pts ? r.pts + " pts" : "";
  return "";
}
/* Valeur numérique comparable (plus grand = plus fort) pour les fourchettes du groupe */
function REF_SCORE(k, r){
  if (!r) return null;
  if (k === "velo") return r.ftp && r.kg ? r.ftp / r.kg : null;
  if (k === "course") { var s = REF_PARSE_TIME(r.t10) || (REF_PARSE_TIME(r.t5) && REF_PARSE_TIME(r.t5) * 2.08); return s ? -s : null; }
  if (k === "natation") { var t = REF_PARSE_TIME(r.t100); return t ? -t : null; }
  if (k === "rando") return r.dplus ? +r.dplus : null;
  if (k === "muscu") return r.bench ? +r.bench : null;
  if (k === "padel") return r.pts ? +r.pts : null;
  return null;
}
function REF_ME(){ var a = (typeof SG_LOGGED === "function" && SG_LOGGED()) ? SG_LOAD() : null; return a && a.refs && a.refs[SPORT_KEY] && a.refVis !== 1 ? a.refs[SPORT_KEY] : null; }
/* Fiche du groupe : référence de chaque membre et fourchette du groupe */
function SG_REF_MEMBER(m){ var s = REF_SHORT(SPORT_KEY, REF_EST(SPORT_KEY, m[2])); return s ? ' <span class="refchip" title="' + REF_T().est + '">' + REF_T().ref + " " + s + "</span>" : ""; }
function SG_REF_GROUP(vals){
  if (!vals || !vals.length) return "";
  var rs = vals.map(function(v){ return REF_EST(SPORT_KEY, v); }), sc = rs.map(function(r){ return REF_SCORE(SPORT_KEY, r); });
  var lo = rs[sc.indexOf(Math.min.apply(null, sc))], hi = rs[sc.indexOf(Math.max.apply(null, sc))];
  var a = REF_SHORT(SPORT_KEY, lo), b = REF_SHORT(SPORT_KEY, hi); if (!a) return "";
  var me = REF_ME(), mine = me ? REF_SHORT(SPORT_KEY, me) : "";
  return '<p class="tgt refline">◎ ' + REF_T().group + " : " + (a === b ? a : a + " → " + b) + (mine ? " · " + REF_T().you + " " + mine : "") + "</p>";
}
/* Formulaire (profil et inscription) */
function SG_REF_FORM(k, vals, pre){
  vals = vals || {};
  return '<div class="sga-refs" data-ref-sport="' + k + '">' + REF_FIELDS[k].map(function(f){
    var id = pre + "-" + k + "-" + f.id, ph = {t5:"22:30", t10:"47:00", t20:"1:45:00", t100:"1:45", t1k:"19:30"}[f.id] || "";
    return '<label class="sga-f sga-ref" for="' + id + '"><span>' + f.l[LANG] + (f.u ? " (" + f.u + ")" : "") + ' <small class="sga-hint">' + REF_T().opt + "</small></span>" +
      '<input id="' + id + '" data-ref="' + f.id + '" ' + (f.t === "num" ? 'type="number" inputmode="decimal" min="0"' : f.t === "time" ? 'type="text" inputmode="numeric" pattern="[0-9:]*" placeholder="' + ph + '"' : 'type="text" placeholder="P100"') + ' value="' + SG_ESC(vals[f.id] == null ? "" : vals[f.id]) + '">' +
      (f.h ? '<small class="sga-hint">' + f.h[LANG] + "</small>" : "") + "</label>";
  }).join("") + (REF_FIELDS[k].some(function(f){ return f.strava; }) ? '<button type="button" class="sga-ref-strava" data-ref-strava="' + k + '">' + REF_T().strava + "</button>" : '<small class="sga-hint sga-ref-nostrava">' + REF_T().stravaNo + "</small>") + "</div>";
}
function SG_REF_READ(el, k, pre){
  var out = {}, any = false;
  REF_FIELDS[k].forEach(function(f){ var i = el.querySelector("#" + pre + "-" + k + "-" + f.id); if (!i) return; var v = i.value.trim(); if (!v) return;
    if (f.t === "num") { v = parseFloat(v.replace(",", ".")); if (isNaN(v)) return; } out[f.id] = v; any = true; });
  return any ? out : null;
}
function SG_REF_WIRE(el, pre, getLevel, hasStrava){
  el.querySelectorAll("[data-ref-strava]").forEach(function(b){ b.addEventListener("click", function(){
    var k = b.dataset.refStrava;
    if (!hasStrava()) { toast(REF_T().stravaNeed); return; }
    var lv = getLevel(k), est = REF_EST(k, [17, 21, 25, 29][(lv || 2) - 1] + 1);
    REF_FIELDS[k].forEach(function(f){ if (!f.strava) return; var i = el.querySelector("#" + pre + "-" + k + "-" + f.id); if (i && !i.value) i.value = est[f.id]; });
    toast(REF_T().stravaOk);
  }); });
}
