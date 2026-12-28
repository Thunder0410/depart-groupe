/* ===== Couche sport (injectée par sports/build.py, ne pas modifier dans index.html) =====
   Un seul code de démo, un site par sport : vélo, course, natation (triathlon), puis « Autres sports » (rando, muscu, padel).
   - SPORT_BUILD (ajouté par build.py) : mode "pages" (un dossier par sport) ou "single" (un fichier, bascule par rechargement), sport par défaut, nom de marque, liens.
   - Les allures restent stockées sur l'échelle « vélo » de la démo (12 à 38) ; chaque sport les convertit à l'affichage.
   - Les textes de la démo sont adaptés à la volée (lexique par langue) pour que les ajouts de la démo vélo suivent automatiquement. */
var SPORT_KEY = (function(){
  var k = SPORT_BUILD.sport;
  if (SPORT_BUILD.mode === "single") { try { var s = localStorage.getItem("sg-sport"); if (s && SPORT_BUILD.links[s] !== undefined) k = s; } catch(e) {} }
  return k;
})();
document.documentElement.setAttribute("data-sport", SPORT_KEY);

var SPORTS = {
  velo:   {tag:"Bike", k:1,    unit:"kmh",   name:{fr:"Vélo",nl:"Fietsen",en:"Cycling",de:"Radfahren"}},
  course: {tag:"Run",  k:0.42, unit:"minkm", name:{fr:"Course à pied",nl:"Lopen",en:"Running",de:"Laufen"}},
  rando:  {tag:"Hike", k:0.17, unit:"kmh",   name:{fr:"Rando",nl:"Wandelen",en:"Hiking",de:"Wandern"}},
  natation:{tag:"Swim", k:0.111, unit:"min100", name:{fr:"Natation",nl:"Zwemmen",en:"Swimming",de:"Schwimmen"}}
};
var SP = SPORTS[SPORT_KEY];

/* Conversions d'allure */
function SPORT_KMH(v){ return v * SP.k; }
function SPORT_NUM(v){
  v = +v; if (SPORT_KEY === "velo") return v;
  if (SP.unit === "level") return SPORT_LEVEL(v) + "/5";
  if (SP.unit === "minkm" || SP.unit === "min100") { var s = Math.round((SP.unit === "minkm" ? 3600 : 360) / (v * SP.k)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  return fmtN(v * SP.k, 1);
}
function SPORT_DELTA(v){ /* écart de ±1 « unité vélo » */
  if (SP.unit === "level") return "1 " + LEVEL_WORD[LANG];
  if (SP.unit === "minkm") return Math.round(v * 12) + "\u202fs/km";
  if (SP.unit === "min100") return Math.round(v * 4) + "\u202fs/100\u00a0m";
  return fmtN(v * SP.k, 1) + "\u202fkm/h";
}
function SPORT_UNIT(){ if (SP.unit === "level") return LEVEL_WORD[LANG]; return SP.unit === "min100" ? "min/100\u00a0m" : SP.unit === "minkm" ? "min/km" : (LANG === "nl" ? "km/u" : "km/h"); }

/* ---------- Textes par sport ---------- */
var SPORT_TXT = {
course: {
  fr:{heroTitle:"Tu cours quand ce week-end ?", bike:"Type de terrain", veloLab:"Terrain", bikesTitle:"Tes terrains",
    bikes:{route:"Route",gravel:"Trail",vtt:"Chemins",vae:"Piste"},
    rules:function(d){return ["On se regroupe au sommet des côtes et à chaque demi-tour.","Personne n'est lâché : on court à l'allure annoncée.","Départ "+d+" précis, 10 min après le RDV.","Vêtements bien visibles, lampe frontale en hiver."]},
    paceHint:["Footing, on discute en courant.","Rythme cool, accessible.","Rythme soutenu, coureur régulier.","Rapide, prépa de course."], paceChip:["Footing","Cool","Soutenu","Rapide"],
    groupTargets:function(a,b,m){return "Allures cibles des membres : "+a+" à "+b+" km/h, moyenne "+m+" km/h"}},
  nl:{heroTitle:"Wanneer loop jij dit weekend?", bike:"Ondergrond", veloLab:"Ondergrond", bikesTitle:"Jouw ondergronden",
    bikes:{route:"Weg",gravel:"Trail",vtt:"Onverhard",vae:"Piste"},
    rules:function(d){return ["We hergroeperen boven op de hellingen en bij elk keerpunt.","Niemand wordt gelost: we lopen aan het aangekondigde tempo.","Vertrek stipt om "+d+", 10 min na het verzamelen.","Opvallende kleding, hoofdlamp in de winter."]},
    paceHint:["Rustige duurloop, we babbelen onderweg.","Rustig tempo, toegankelijk.","Stevig tempo, regelmatige loper.","Snel, wedstrijdvoorbereiding."], paceChip:["Duurloop","Rustig","Stevig","Snel"],
    groupTargets:function(a,b,m){return "Doeltempo's van de leden: "+a+" tot "+b+" km/u, gemiddeld "+m+" km/u"}},
  en:{heroTitle:"When are you running this weekend?", bike:"Terrain", veloLab:"Terrain", bikesTitle:"Your terrains",
    bikes:{route:"Road",gravel:"Trail",vtt:"Off-road",vae:"Track"},
    rules:function(d){return ["We regroup at the top of climbs and at every turnaround.","No one gets dropped: we run at the stated pace.","Start sharp at "+d+", 10 min after meeting.","Bright clothing, head torch in winter."]},
    paceHint:["Easy jog, chatting as we go.","Relaxed pace, open to all.","Steady pace, regular runners.","Fast, race preparation."], paceChip:["Easy","Relaxed","Steady","Fast"],
    groupTargets:function(a,b,m){return "Members' target paces: "+a+" to "+b+" km/h, average "+m+" km/h"}},
  de:{heroTitle:"Wann läufst du am Wochenende?", bike:"Untergrund", veloLab:"Untergrund", bikesTitle:"Deine Untergründe",
    bikes:{route:"Straße",gravel:"Trail",vtt:"Feldweg",vae:"Bahn"},
    rules:function(d){return ["Oben am Anstieg und an jedem Wendepunkt wird gesammelt.","Niemand wird abgehängt: Wir laufen im angekündigten Tempo.","Start pünktlich um "+d+", 10 Min. nach dem Treffen.","Gut sichtbare Kleidung, im Winter Stirnlampe."]},
    paceHint:["Lockerer Dauerlauf, wir plaudern unterwegs.","Lockeres Tempo, für alle.","Zügiges Tempo, regelmäßige Läufer.","Schnell, Wettkampfvorbereitung."], paceChip:["Locker","Ruhig","Zügig","Schnell"],
    groupTargets:function(a,b,m){return "Zieltempo der Mitglieder: "+a+" bis "+b+" km/h, im Schnitt "+m+" km/h"}}
},
rando: {
  fr:{heroTitle:"Tu marches où ce week-end ?", bike:"Type de rando", veloLab:"Type", bikesTitle:"Tes types de rando",
    bikes:{route:"Randonnée",gravel:"Marche nordique",vtt:"Grande rando (GR)",vae:"Balade"},
    rules:function(d){return ["On attend tout le monde aux carrefours et en haut des montées.","Personne n'est laissé derrière : on marche à l'allure annoncée.","Départ "+d+" précis, 10 min après le RDV.","Chaussures de marche, eau et coupe-vent. On reste sur les sentiers balisés."]},
    paceHint:["Balade tranquille, pauses photo.","Rythme cool, accessible à tous.","Bon rythme, randonneur régulier.","Sportif, on avale les kilomètres."], paceChip:["Balade","Cool","Bon rythme","Sportif"],
    groupTargets:function(a,b,m){return "Allures cibles des membres : "+a+" à "+b+" km/h, moyenne "+m+" km/h"}},
  nl:{heroTitle:"Waar wandel jij dit weekend?", bike:"Soort wandeling", veloLab:"Soort", bikesTitle:"Jouw wandeltypes",
    bikes:{route:"Wandeling",gravel:"Nordic walking",vtt:"Lange afstand (GR)",vae:"Rustige wandeling"},
    rules:function(d){return ["We wachten op iedereen aan de kruispunten en boven op de hellingen.","Niemand blijft achter: we wandelen aan het aangekondigde tempo.","Vertrek stipt om "+d+", 10 min na het verzamelen.","Wandelschoenen, water en windjack. We blijven op de bewegwijzerde paden."]},
    paceHint:["Rustige wandeling, fotostops.","Rustig tempo, voor iedereen.","Goed tempo, regelmatige wandelaar.","Sportief, we malen kilometers."], paceChip:["Rustig","Ontspannen","Goed tempo","Sportief"],
    groupTargets:function(a,b,m){return "Doeltempo's van de leden: "+a+" tot "+b+" km/u, gemiddeld "+m+" km/u"}},
  en:{heroTitle:"Where are you hiking this weekend?", bike:"Hike type", veloLab:"Type", bikesTitle:"Your hike types",
    bikes:{route:"Hike",gravel:"Nordic walking",vtt:"Long-distance (GR)",vae:"Easy walk"},
    rules:function(d){return ["We wait for everyone at junctions and at the top of climbs.","No one is left behind: we walk at the stated pace.","Start sharp at "+d+", 10 min after meeting.","Walking boots, water and a windproof. We stay on waymarked trails."]},
    paceHint:["Gentle stroll, photo stops.","Relaxed pace, open to all.","Good pace, regular hikers.","Brisk, we eat up the miles."], paceChip:["Stroll","Relaxed","Good pace","Brisk"],
    groupTargets:function(a,b,m){return "Members' target paces: "+a+" to "+b+" km/h, average "+m+" km/h"}},
  de:{heroTitle:"Wo wanderst du am Wochenende?", bike:"Art der Tour", veloLab:"Art", bikesTitle:"Deine Tourenarten",
    bikes:{route:"Wanderung",gravel:"Nordic Walking",vtt:"Fernwanderweg (GR)",vae:"Spaziergang"},
    rules:function(d){return ["An Kreuzungen und oben am Anstieg wird auf alle gewartet.","Niemand bleibt zurück: Wir gehen im angekündigten Tempo.","Start pünktlich um "+d+", 10 Min. nach dem Treffen.","Wanderschuhe, Wasser und Windjacke. Wir bleiben auf markierten Wegen."]},
    paceHint:["Gemütlich, mit Fotopausen.","Lockeres Tempo, für alle.","Gutes Tempo, regelmäßige Wanderer.","Sportlich, wir machen Kilometer."], paceChip:["Gemütlich","Locker","Gutes Tempo","Sportlich"],
    groupTargets:function(a,b,m){return "Zieltempo der Mitglieder: "+a+" bis "+b+" km/h, im Schnitt "+m+" km/h"}}
}};

/* Lexique : remplacements de mots appliqués à tout le texte affiché (ordre = priorité). */
var SPORT_LEX = {
course: {
  fr:[["Cyclo-club Les Mosans","Namur Running Club"],["en selle","de course"],["Vitesses cibles","Allures cibles"],["vitesses cibles","allures cibles"],["Vitesse cible","Allure cible"],["vitesse cible","allure cible"],["cyclistes","coureurs"],["cycliste","coureur"],["cyclos","coureurs"],["cyclo","coureur"],["Roule","Cours"],["roulage","course en groupe"],["roulent","courent"],["roulez","courez"],["roulons","courons"],["rouler","courir"],["roulés","courus"],["roulé","couru"],["roulant","courant"],["roules","cours"],["roule","court"],["vélos","terrains"],["vélo","terrain"],["peloton","groupe"],["crevaisons","ampoules"],["crevaison","ampoule"]],
  nl:[["Cyclo-club Les Mosans","Namur Running Club"],["uur op de fiets","uur gelopen"],["doelsnelheden","doeltempo's"],["doelsnelheid","doeltempo"],["fietsmaten","loopmaatjes"],["Fietsbeheersing","Looptechniek"],["wielrenners","lopers"],["fietsers","lopers"],["fietser","loper"],["fietsen","lopen"],["fiets","ondergrond"],["Clubrit","Clubtraining"],["groepsritten","groepstrainingen"],["vriendenkringritten","vriendentrainingen"],["ritten","trainingen"],["rit","training"],["rijden","lopen"],["rijdt","loopt"],["rijd","loop"],["reed","liep"],["peloton","groep"],["lekke banden","blaren"],["lekke band","blaar"]],
  en:[["Cyclo-club Les Mosans","Namur Running Club"],["Bike handling","Running form"],["target speeds","target paces"],["target speed","target pace"],["cyclists","runners"],["cyclist","runner"],["cycling","running"],["riders","runners"],["rider","runner"],["riding","running"],["ridden","run"],["rides","runs"],["ride","run"],["rode","ran"],["bikes","terrains"],["bike","terrain"],["bunch","group"],["peloton","group"],["punctures","blisters"],["puncture","blister"]],
  de:[["Cyclo-club Les Mosans","Namur Running Club"],["Fahrtechnik","Lauftechnik"],["Zielgeschwindigkeit","Zieltempo"],["im Sattel","unterwegs"],["Radfahrern","Läufern"],["Radfahrer","Läufer"],["Radfahren","Laufen"],["Radlern","Läufern"],["Radler","Läufer"],["Fahrern","Läufern"],["Fahrer","Läufer"],["Vereinsausfahrt","Vereinslaufrunde"],["Gruppenausfahrten","Gruppenlaufrunden"],["Freundeskreisausfahrten","Freundeskreis-Laufrunden"],["Mitfahrer","Laufpartner"],["mitfahren","mitlaufen"],["gefahren","gelaufen"],["Ausfahrten","Laufrunden"],["Ausfahrt","Laufrunde"],["Fahrradtyp","Untergrund"],["Radtyp","Untergrund"],["Räder","Untergründe"],["Fahrt","Runde"],["fahren","laufen"],["fährst","läufst"],["fährt","läuft"],["fahre","laufe"],["Rad","Untergrund"],["im Feld","in der Gruppe"]]
},
rando: {
  fr:[["Cyclo-club Les Mosans","Les Marcheurs mosans"],["en selle","de marche"],["Vitesses cibles","Allures cibles"],["vitesses cibles","allures cibles"],["Vitesse cible","Allure cible"],["vitesse cible","allure cible"],["cyclistes","randonneurs"],["cycliste","randonneur"],["cyclos","randonneurs"],["cyclo","randonneur"],["Roule","Marche"],["roulage","marche en groupe"],["roulent","marchent"],["roulez","marchez"],["roulons","marchons"],["rouler","marcher"],["roulés","marchés"],["roulé","marché"],["roulant","marchant"],["roules","marches"],["roule","marche"],["vélos","parcours"],["vélo","parcours"],["peloton","groupe"],["crevaisons","ampoules"],["crevaison","ampoule"]],
  nl:[["Cyclo-club Les Mosans","Wandelclub De Maasstappers"],["uur op de fiets","uur gewandeld"],["doelsnelheden","doeltempo's"],["doelsnelheid","doeltempo"],["fietsmaten","wandelmaatjes"],["Fietsbeheersing","Trefzekerheid"],["wielrenners","wandelaars"],["fietsers","wandelaars"],["fietser","wandelaar"],["fietsen","wandelen"],["fiets","soort"],["Clubrit","Clubwandeling"],["groepsritten","groepswandelingen"],["vriendenkringritten","vriendenwandelingen"],["ritten","wandelingen"],["rit","wandeling"],["rijden","wandelen"],["rijdt","wandelt"],["rijd","wandel"],["reed","wandelde"],["peloton","groep"],["lekke banden","blaren"],["lekke band","blaar"]],
  en:[["Cyclo-club Les Mosans","Meuse Valley Walkers"],["Bike handling","Sure-footedness"],["target speeds","target paces"],["target speed","target pace"],["cyclists","hikers"],["cyclist","hiker"],["cycling","hiking"],["riders","hikers"],["rider","hiker"],["riding","hiking"],["ridden","hiked"],["rides","hikes"],["ride","hike"],["rode","hiked"],["bike type","hike type"],["bikes","hike types"],["bike","hike"],["bunch","group"],["peloton","group"],["punctures","blisters"],["puncture","blister"]],
  de:[["Cyclo-club Les Mosans","Wanderfreunde Maastal"],["Fahrtechnik","Trittsicherheit"],["Zielgeschwindigkeit","Zieltempo"],["im Sattel","unterwegs"],["Radfahrern","Wanderern"],["Radfahrer","Wanderer"],["Radfahren","Wandern"],["Radlern","Wanderern"],["Radler","Wanderer"],["Fahrern","Wanderern"],["Fahrer","Wanderer"],["Vereinsausfahrt","Vereinswanderung"],["Gruppenausfahrten","Gruppenwanderungen"],["Freundeskreisausfahrten","Freundeskreis-Wanderungen"],["Mitfahrer","Wanderpartner"],["mitfahren","mitwandern"],["gefahren","gewandert"],["Ausfahrten","Wanderungen"],["Ausfahrt","Wanderung"],["Fahrradtyp","Tourenart"],["Radtyp","Tourenart"],["Räder","Touren"],["Fahrt","Tour"],["fahren","wandern"],["fährst","wanderst"],["fährt","wandert"],["fahre","wandere"],["Rad","Tour"],["im Feld","in der Gruppe"]]
}};

/* ---------- Données par sport ---------- */
var SPORT_DATA = {
course: {
  demande:{duree:1, heure:"09:00"},
  pace:{N:6130, velo:{route:[25.6,2.8,.55],gravel:[21.5,2.6,.25],vtt:[22.5,2.6,.12],vae:[29,2.4,.08]}},
  saison:{sorties:14, km:186, deniv:2140, heures:17, allure:25.6, croises:38,
    mois:[["2026-03",14,1],["2026-04",22,1],["2026-05",28,2],["2026-06",31,2],["2026-07",24,2],["2026-08",18,1],["2026-09",21,2],["2026-10",16,2],["2026-11",12,1]],
    records:[{v:"21,1 km",g:"Jogging de la Citadelle",d:"2026-10-04"},{v:"640 m",g:"Trail des bois de Malonne",d:"2026-08-02"},{v:"28,6 km/h",g:"Footing du Brabant wallon",d:"2026-06-21"},{streak:6}],
    velos:[["route",10],["gravel",3],["vae",1]]},
  strava:{sorties:132, km:1380, deniv:9800},
  trustRide:"Trail des bois de Malonne",
  groupes:[
  {id:"g1", nom:"Footing de la Citadelle", lieu:"namur", jour:"dim6", heure:"09:00", duree:1, allure:26, max:12, velo:"route", deniv:180, temp:"4 °C",
   membres:[["Sophie","L.",27,42],["Karim","B.",26,18],["Jean-Luc","M.",25,95],["Elke","V.",27,7],["Thomas","D.",26,23],["Nadia","R.",25,11]],
   msgs:[["Jean-Luc","On monte par la route Merveilleuse puis on fait le tour de l'esplanade. Regroupement en haut."],["Elke","Je prends une frontale, il fera encore gris."],["Karim","Parking gratuit le dimanche matin."]]},
  {id:"g2", nom:"Sortie longue en bord de Meuse", lieu:"namur", jour:"dim6", heure:"08:30", duree:2, allure:23, max:10, velo:"route", deniv:90, temp:"5 °C", org:{type:"club",name:"Namur Running Club",verified:true,open:true},
   membres:[["Marc","F.",23,60],["Inès","C.",22,5],["Pierre","H.",24,31]],
   msgs:[["Marc","Allure conversation, ravito d'eau à Wépion."]]},
  {id:"g3", nom:"Trail des bois de Malonne", lieu:"namur", jour:"dim6", heure:"08:00", duree:1.5, allure:21, max:8, velo:"gravel", deniv:450, temp:"3 °C",
   membres:[["Lucas","P.",21,14],["Amélie","G.",22,9],["Bart","S.",20,40],["Youssef","A.",21,6],["Chloé","T.",22,3],["Olivier","N.",21,52],["Ruben","K.",22,12],["Lea","W.",21,8]],
   msgs:[["Bart","Chaussures de trail conseillées, ça glisse dans les sous-bois."]]},
  {id:"g4", nom:"Footing du Brabant wallon", lieu:"wavre", jour:"dim6", heure:"09:00", duree:1.25, allure:27, max:12, velo:"route", deniv:140, temp:"4 °C",
   membres:[["Antoine","J.",28,70],["Julie","M.",26,22],["Sam","V.",27,30],["Hugo","E.",27,15]],
   msgs:[["Antoine","Deux boucles de 6 km autour du lac de Gastuche."]]},
  {id:"g5", nom:"Sonian Forest Morning Run", lieu:"bxl", jour:"sam5", heure:"07:30", duree:1, allure:28, max:10, velo:"route", deniv:160, temp:"3 °C",
   membres:[["Wout","D.",29,80],["Sarah","B.",27,19],["Mehdi","Z.",28,26],["Laura","P.",28,14],["Gilles","R.",29,44]],
   msgs:[["Sarah","Back by 8:45, coffee at the Lac des Enfants after."],["Wout","Ik neem een extra drinkfles mee."]]},
  {id:"g6", nom:"Trail van de Vlaamse Ardennen", lieu:"oudenaarde", jour:"sam5", heure:"09:00", duree:1.5, allure:22, max:10, velo:"gravel", deniv:520, temp:"5 °C", org:{type:"club",name:"Running Club Oudenaarde",verified:true,open:true},
   membres:[["Pieter","V.",23,120],["Ann","D.",22,33],["Jens","M.",22,21],["Lotte","C.",21,9],["Frank","H.",23,64],["Margot","L.",22,17],["Koen","B.",22,48]],
   msgs:[["Pieter","Oude Kwaremont en Koppenberg te voet: modderig, trailschoenen aanbevolen."],["Margot","Je serai là, on se regroupe en haut du Koppenberg ?"]]},
  {id:"g7", nom:"Fractionné sur piste", lieu:"liege", jour:"mer2", heure:"18:30", duree:1, allure:30, max:12, velo:"vae", deniv:0, temp:"6 °C",
   membres:[["Michel","G.",30,36],["Brigitte","S.",29,28]],
   msgs:[["Michel","10 × 400 m, récup 1 min. Piste éclairée."]]},
  {id:"g8", nom:"Lauftreff Hohes Venn", lieu:"spa", jour:"dim6", heure:"09:30", duree:1.5, allure:22, max:10, velo:"vtt", deniv:300, temp:"2 °C",
   membres:[["Arnaud","T.",22,25],["Sofia","D.",21,8],["Kevin","L.",23,40]],
   msgs:[["Kevin","Treffpunkt wie immer, Matsch garantiert."]]},
  {id:"g9", nom:"Jogging de la Citadelle", lieu:"namur", jour:"dim6", heure:"10:00", duree:1.25, allure:25, max:999, velo:"route", deniv:260, temp:"5 °C", inscrits:428,
   org:{type:"event",name:"Namur Running Club",verified:true,open:true,fee:"8 €",routes:[5,10,21],supplies:2,window:["10:00","10:15"]},
   membres:[["Sophie","L.",27,42],["Marc","F.",23,60],["Thomas","D.",26,23]], msgs:[]},
  {id:"g10", nom:"Corrida de l'Escaut", lieu:"tournai", jour:"sam5", heure:"10:00", duree:1, allure:26, max:999, velo:"route", deniv:40, temp:"5 °C", inscrits:312,
   org:{type:"event",name:"Jogging Club du Tournaisis",verified:true,open:true,fee:"6 €",routes:[5,10],supplies:1,window:["10:00","10:30"]},
   membres:[["Antoine","J.",28,70]], msgs:[]}],
  rdvs:{r1:{spot:"Parc de Taintignies, entrée rue de l'Église",wd:2,h:"18:30",saison:"all",allure:25},r2:{spot:"Chemin de halage, pont sur l'Escaut",wd:0,h:"09:00",allure:26},r3:{spot:"Kerkplein Kwaremont",h:"09:30",allure:22},r4:{spot:"Place Monseu",h:"10:00",allure:24},r5:{spot:"Gare de Leuze, côté parking",h:"19:00",allure:27}}
},
rando: {
  demande:{duree:3, heure:"09:30"},
  pace:{N:9750, velo:{route:[26,2.8,.52],gravel:[31,2.4,.2],vtt:[24,2.6,.12],vae:[20,2.4,.16]}},
  saison:{sorties:16, km:214, deniv:3900, heures:52, allure:25.6, croises:54,
    mois:[["2026-03",12,1],["2026-04",24,2],["2026-05",30,2],["2026-06",34,2],["2026-07",26,2],["2026-08",22,2],["2026-09",28,2],["2026-10",22,2],["2026-11",16,1]],
    records:[{v:"28 km",g:"Crêtes de la Semois",d:"2026-09-13"},{v:"860 m",g:"Hautes Fagnes et Baraque Michel",d:"2026-08-02"},{v:"30,6 km/h",g:"Sentiers du Brabant wallon",d:"2026-06-21"},{streak:4}],
    velos:[["route",11],["gravel",3],["vtt",2]]},
  strava:{sorties:64, km:840, deniv:14200},
  trustRide:"Hautes Fagnes et Baraque Michel",
  groupes:[
  {id:"g1", nom:"Vallée de la Meuse et rochers de Marche-les-Dames", lieu:"namur", jour:"dim6", heure:"09:30", duree:3.5, allure:26, max:14, velo:"route", deniv:420, temp:"4 °C",
   membres:[["Sophie","L.",27,42],["Karim","B.",26,18],["Jean-Luc","M.",25,95],["Elke","V.",27,7],["Thomas","D.",26,23],["Nadia","R.",25,11]],
   msgs:[["Jean-Luc","Pique-nique au sommet des rochers si la météo tient."],["Elke","Je prends des bâtons, la descente est raide."],["Karim","Parking gratuit près de l'abbaye."]]},
  {id:"g2", nom:"Promenade mosane tranquille", lieu:"namur", jour:"dim6", heure:"10:00", duree:2.5, allure:22, max:16, velo:"vae", deniv:150, temp:"5 °C", org:{type:"club",name:"Les Marcheurs mosans",verified:true,open:true},
   membres:[["Marc","F.",22,60],["Inès","C.",21,5],["Pierre","H.",23,31]],
   msgs:[["Marc","Rythme tranquille, pause café à Wépion."]]},
  {id:"g3", nom:"Marche nordique au bois de Malonne", lieu:"namur", jour:"dim6", heure:"09:00", duree:2, allure:31, max:12, velo:"gravel", deniv:220, temp:"3 °C",
   membres:[["Lucas","P.",31,14],["Amélie","G.",30,9],["Bart","S.",32,40],["Youssef","A.",31,6],["Chloé","T.",30,3],["Olivier","N.",31,52],["Ruben","K.",30,12],["Lea","W.",31,8]],
   msgs:[["Bart","Bâtons de marche nordique prêtés pour les nouveaux."]]},
  {id:"g4", nom:"Sentiers du Brabant wallon", lieu:"wavre", jour:"dim6", heure:"09:30", duree:3, allure:28, max:14, velo:"route", deniv:260, temp:"4 °C",
   membres:[["Antoine","J.",29,70],["Julie","M.",27,22],["Sam","V.",28,30],["Hugo","E.",28,15]],
   msgs:[["Antoine","Boucle de 14 km par les vallées de la Dyle."]]},
  {id:"g5", nom:"Sonian Forest Walk", lieu:"bxl", jour:"sam5", heure:"09:00", duree:2.5, allure:27, max:15, velo:"route", deniv:180, temp:"3 °C",
   membres:[["Wout","D.",28,80],["Sarah","B.",27,19],["Mehdi","Z.",27,26],["Laura","P.",28,14],["Gilles","R.",28,44]],
   msgs:[["Sarah","Lunch at Groenendaal afterwards, who's in?"],["Wout","Ik breng thee mee in de thermos."]]},
  {id:"g6", nom:"Wandeling langs de hellingen van de Ronde", lieu:"oudenaarde", jour:"sam5", heure:"10:00", duree:4, allure:26, max:16, velo:"route", deniv:480, temp:"5 °C", org:{type:"club",name:"Wandelclub Vlaamse Ardennen",verified:true,open:true},
   membres:[["Pieter","V.",27,120],["Ann","D.",26,33],["Jens","M.",26,21],["Lotte","C.",25,9],["Frank","H.",27,64],["Margot","L.",26,17],["Koen","B.",26,48]],
   msgs:[["Pieter","Oude Kwaremont, Paterberg en Koppenberg te voet. Natte kasseien: stevige schoenen."],["Margot","Je serai là, on pique-nique en haut du Kwaremont ?"]]},
  {id:"g7", nom:"Hautes Fagnes et Baraque Michel", lieu:"spa", jour:"sam5", heure:"09:30", duree:5, allure:25, max:12, velo:"vtt", deniv:600, temp:"1 °C",
   membres:[["Michel","G.",25,36],["Brigitte","S.",24,28]],
   msgs:[["Michel","Caillebotis glissants : bonnes chaussures et guêtres."]]},
  {id:"g8", nom:"Venn-Wanderung", lieu:"liege", jour:"dim6", heure:"10:00", duree:3, allure:25, max:12, velo:"route", deniv:350, temp:"3 °C",
   membres:[["Arnaud","T.",25,25],["Sofia","D.",24,8],["Kevin","L.",26,40]],
   msgs:[["Kevin","Treffpunkt wie immer, Einkehr danach im Café."]]},
  {id:"g9", nom:"Marche Adeps des Crêtes mosanes", lieu:"namur", jour:"dim6", heure:"08:00", duree:3, allure:26, max:999, velo:"route", deniv:380, temp:"4 °C", inscrits:640,
   org:{type:"event",name:"Les Marcheurs mosans",verified:true,open:true,fee:"Gratuit",routes:[5,10,15,20],supplies:2,window:["08:00","15:00"]},
   membres:[["Sophie","L.",27,42],["Marc","F.",22,60],["Thomas","D.",26,23]], msgs:[]},
  {id:"g10", nom:"Marche hivernale de l'Escaut", lieu:"tournai", jour:"sam5", heure:"08:00", duree:3, allure:26, max:999, velo:"route", deniv:120, temp:"5 °C", inscrits:415,
   org:{type:"event",name:"Amicale des marcheurs du Tournaisis",verified:true,open:true,fee:"2 €",routes:[6,12,21],supplies:2,window:["08:00","14:00"]},
   membres:[["Antoine","J.",29,70]], msgs:[]}],
  rdvs:{r1:{spot:"Place de Taintignies, devant l'église",wd:0,h:"09:30",saison:"all",allure:26},r2:{spot:"Pont sur l'Escaut, rive gauche",wd:3,h:"14:00",allure:25},r3:{spot:"Kerkplein Kwaremont",h:"10:00",allure:26},r4:{spot:"Place Monseu",h:"13:30",allure:24},r5:{spot:"Gare de Leuze, côté parking",wd:6,h:"09:00",allure:27}}
}};

/* ---------- Natation (piscine et eau libre) ---------- */
SPORT_TXT.natation = {
  fr:{heroTitle:"Tu nages quand cette semaine ?", bike:"Bassin", veloLab:"Bassin", bikesTitle:"Tes bassins",
    bikes:{route:"Piscine 25 m",gravel:"Piscine 50 m",vtt:"Eau libre",vae:"Découverte"},
    facts:["RDV","Durée","km/h","m prévus"], tiles:["séances","km en groupe","longueurs","h dans l'eau","km/h de moyenne","nageurs croisés"],
    rules:function(d){return ["Une ligne d'eau par allure : on double par la gauche, on attend au mur.","Personne n'est lâché : on nage à l'allure annoncée.","Départ "+d+" précis, 10 min après le RDV au bord du bassin.","Bonnet et lunettes. En eau libre : bouée de signalement et combinaison obligatoires."]},
    paceHint:["Découverte, chacun à son rythme.","Rythme cool, nageur occasionnel.","Rythme soutenu, nageur régulier.","Rapide, habitué des séries."], paceChip:["Découverte","Cool","Soutenu","Rapide"],
    groupTargets:function(a,b,m){return "Allures cibles des membres : "+a+" à "+b+" km/h, moyenne "+m+" km/h"}},
  nl:{heroTitle:"Wanneer zwem jij deze week?", bike:"Bad", veloLab:"Bad", bikesTitle:"Jouw baden",
    bikes:{route:"Zwembad 25 m",gravel:"Zwembad 50 m",vtt:"Open water",vae:"Kennismaking"},
    facts:["Verzamel","Duur","km/u","m gepland"], tiles:["trainingen","km in groep","baantjes","uur in het water","km/u gemiddeld","zwemmers ontmoet"],
    rules:function(d){return ["Eén baan per tempo: links inhalen, wachten aan de muur.","Niemand wordt gelost: we zwemmen aan het aangekondigde tempo.","Vertrek stipt om "+d+", 10 min na het verzamelen aan de rand.","Badmuts en bril. In open water: zwemboei en wetsuit verplicht."]},
    paceHint:["Kennismaking, iedereen op zijn ritme.","Rustig tempo, occasionele zwemmer.","Stevig tempo, regelmatige zwemmer.","Snel, gewend aan reeksen."], paceChip:["Kennismaking","Rustig","Stevig","Snel"],
    groupTargets:function(a,b,m){return "Doeltempo's van de leden: "+a+" tot "+b+" km/u, gemiddeld "+m+" km/u"}},
  en:{heroTitle:"When are you swimming this week?", bike:"Pool", veloLab:"Pool", bikesTitle:"Your pools",
    bikes:{route:"25 m pool",gravel:"50 m pool",vtt:"Open water",vae:"Beginners"},
    facts:["Meet","Length","km/h","m planned"], tiles:["sessions","km in a group","lengths","hours in the water","km/h average","swimmers met"],
    rules:function(d){return ["One lane per pace: overtake on the left, wait at the wall.","No one gets dropped: we swim at the stated pace.","Start sharp at "+d+", 10 min after meeting poolside.","Cap and goggles. Open water: tow float and wetsuit required."]},
    paceHint:["Beginners, everyone at their own pace.","Relaxed pace, occasional swimmers.","Steady pace, regular swimmers.","Fast, used to interval sets."], paceChip:["Beginners","Relaxed","Steady","Fast"],
    groupTargets:function(a,b,m){return "Members' target paces: "+a+" to "+b+" km/h, average "+m+" km/h"}},
  de:{heroTitle:"Wann schwimmst du diese Woche?", bike:"Becken", veloLab:"Becken", bikesTitle:"Deine Becken",
    bikes:{route:"25-m-Becken",gravel:"50-m-Becken",vtt:"Freiwasser",vae:"Einsteiger"},
    facts:["Treff","Dauer","km/h","m geplant"], tiles:["Einheiten","km in der Gruppe","Bahnen","Std. im Wasser","km/h Schnitt","Schwimmer getroffen"],
    rules:function(d){return ["Eine Bahn pro Tempo: links überholen, an der Wand warten.","Niemand wird abgehängt: Wir schwimmen im angekündigten Tempo.","Start pünktlich um "+d+", 10 Min. nach dem Treffen am Beckenrand.","Badekappe und Brille. Im Freiwasser: Schwimmboje und Neoprenanzug Pflicht."]},
    paceHint:["Einsteiger, jeder in seinem Tempo.","Lockeres Tempo, gelegentliche Schwimmer.","Zügiges Tempo, regelmäßige Schwimmer.","Schnell, Intervalle gewohnt."], paceChip:["Einsteiger","Locker","Zügig","Schnell"],
    groupTargets:function(a,b,m){return "Zieltempo der Mitglieder: "+a+" bis "+b+" km/h, im Schnitt "+m+" km/h"}}
};
SPORT_LEX.natation = {
  fr:[["Cyclo-club Les Mosans","Cercle de natation mosan"],["m de dénivelé","longueurs"],["en selle","dans l'eau"],["Vitesses cibles","Allures cibles"],["vitesses cibles","allures cibles"],["Vitesse cible","Allure cible"],["vitesse cible","allure cible"],["cyclistes","nageurs"],["cycliste","nageur"],["cyclos","nageurs"],["cyclo","nageur"],["Roule","Nage"],["roulage","nage en groupe"],["roulent","nagent"],["roulez","nagez"],["roulons","nageons"],["rouler","nager"],["roulés","nagés"],["roulé","nagé"],["roulant","nageant"],["roules","nages"],["roule","nage"],["vélos","bassins"],["vélo","bassin"],["peloton","groupe"],["crevaisons","crampes"],["crevaison","crampe"]],
  nl:[["Cyclo-club Les Mosans","Zwemclub Maasvallei"],["uur op de fiets","uur in het water"],["hoogtemeters","baantjes"],["doelsnelheden","doeltempo's"],["doelsnelheid","doeltempo"],["fietsmaten","zwemmaatjes"],["Fietsbeheersing","Baandiscipline"],["wielrenners","zwemmers"],["fietsers","zwemmers"],["fietser","zwemmer"],["fietsen","zwemmen"],["fiets","bad"],["Clubrit","Clubtraining"],["groepsritten","groepstrainingen"],["vriendenkringritten","vriendentrainingen"],["ritten","trainingen"],["rit","training"],["rijden","zwemmen"],["rijdt","zwemt"],["rijd","zwem"],["reed","zwom"],["peloton","groep"],["lekke banden","krampen"],["lekke band","kramp"]],
  en:[["Cyclo-club Les Mosans","Meuse Valley Swim Club"],["Bike handling","Lane etiquette"],["m climbed","lengths"],["target speeds","target paces"],["target speed","target pace"],["cyclists","swimmers"],["cyclist","swimmer"],["cycling","swimming"],["riders","swimmers"],["rider","swimmer"],["riding","swimming"],["ridden","swum"],["rides","sessions"],["ride","swim"],["rode","swam"],["bike type","pool type"],["bikes","pools"],["bike","pool"],["bunch","group"],["peloton","group"],["punctures","cramps"],["puncture","cramp"]],
  de:[["Cyclo-club Les Mosans","Schwimmverein Maastal"],["Fahrtechnik","Bahndisziplin"],["Zielgeschwindigkeit","Zieltempo"],["im Sattel","im Wasser"],["Höhenmeter","Bahnen"],["Radfahrern","Schwimmern"],["Radfahrer","Schwimmer"],["Radfahren","Schwimmen"],["Radlern","Schwimmern"],["Radler","Schwimmer"],["Fahrern","Schwimmern"],["Fahrer","Schwimmer"],["Vereinsausfahrt","Vereinseinheit"],["Gruppenausfahrten","Gruppeneinheiten"],["Freundeskreisausfahrten","Freundeskreis-Einheiten"],["Mitfahrer","Schwimmpartner"],["mitfahren","mitschwimmen"],["gefahren","geschwommen"],["Ausfahrten","Schwimmeinheiten"],["Ausfahrt","Schwimmeinheit"],["Fahrradtyp","Beckenart"],["Radtyp","Beckenart"],["Räder","Becken"],["Fahrt","Einheit"],["fahren","schwimmen"],["fährst","schwimmst"],["fährt","schwimmt"],["fahre","schwimme"],["Rad","Becken"],["im Feld","in der Gruppe"]]
};
SPORT_DATA.natation = {
  demande:{duree:1, heure:"09:00"},
  pace:{N:4380, velo:{route:[25.5,3,.62],gravel:[28,2.8,.18],vtt:[24,3,.08],vae:[19,2.4,.12]}},
  saison:{sorties:22, km:58, deniv:2320, heures:24, allure:25.6, croises:29,
    mois:[["2026-03",5,2],["2026-04",6,2],["2026-05",7,3],["2026-06",9,3],["2026-07",8,2],["2026-08",6,2],["2026-09",7,3],["2026-10",6,3],["2026-11",4,2]],
    records:[{v:"3 800 m",g:"Longueurs du dimanche matin",d:"2026-10-04"},{v:"1 500 m",g:"Openwater Watersportbaan",d:"2026-08-02"},{v:"30,0 km/h",g:"Nage du Brabant wallon",d:"2026-06-21"},{streak:8}],
    velos:[["route",16],["gravel",4],["vtt",2]]},
  strava:{sorties:118, km:310, deniv:0},
  trustRide:"Openwater Watersportbaan",
  lieux:{namur:{rdv:"Piscine de Jambes, entrée principale",adr:"5100 Jambes (Namur)"},bxl:{rdv:"Piscine Victor Boin",adr:"1060 Saint-Gilles"},wavre:{rdv:"Piscine de Wavre",adr:"1300 Wavre"},lln:{rdv:"Piscine du Blocry, bassin 50 m",adr:"1348 Louvain-la-Neuve"},liege:{rdv:"Piscine de la Sauvenière",adr:"4000 Liège"},spa:{rdv:"Lac de Warfaaz (eau libre, l'été)",adr:"4900 Spa"},gand:{rdv:"Watersportbaan, ponton eau libre",adr:"9000 Gent"},tournai:{rdv:"Piscine de l'Orient",adr:"7500 Tournai"},oudenaarde:{rdv:"Stedelijk zwembad",adr:"9700 Oudenaarde"}},
  groupes:[
  {id:"g1", nom:"Longueurs du dimanche matin", lieu:"namur", jour:"dim6", heure:"09:00", duree:1, allure:26, max:8, velo:"route", deniv:2500, temp:"28 °C (eau)",
   membres:[["Sophie","L.",27,42],["Karim","B.",26,18],["Jean-Luc","M.",25,95],["Elke","V.",27,7],["Thomas","D.",26,23],["Nadia","R.",25,11]],
   msgs:[["Jean-Luc","Échauffement 400 m, puis 8 × 100 m, récup 20 s. Ligne 3."],["Elke","Je prends mes plaquettes, qui en veut ?"],["Karim","Entrée avec l'abonnement, pensez à votre carte."]]},
  {id:"g2", nom:"Nage découverte", lieu:"namur", jour:"dim6", heure:"10:00", duree:1, allure:20, max:10, velo:"vae", deniv:1200, temp:"29 °C (eau)", org:{type:"club",name:"Cercle de natation mosan",verified:true,open:true},
   membres:[["Marc","F.",21,60],["Inès","C.",19,5],["Pierre","H.",21,31]],
   msgs:[["Marc","Rythme tranquille, conseils de crawl pour ceux qui le veulent."]]},
  {id:"g3", nom:"Séries en bassin olympique", lieu:"lln", jour:"dim6", heure:"08:00", duree:1.5, allure:30, max:8, velo:"gravel", deniv:4000, temp:"27 °C (eau)",
   membres:[["Lucas","P.",30,14],["Amélie","G.",29,9],["Bart","S.",31,40],["Youssef","A.",30,6],["Chloé","T.",29,3],["Olivier","N.",30,52],["Ruben","K.",29,12],["Lea","W.",30,8]],
   msgs:[["Bart","10 × 200 m au seuil, pull-buoy conseillé."]]},
  {id:"g4", nom:"Nage du Brabant wallon", lieu:"wavre", jour:"dim6", heure:"09:00", duree:1, allure:27, max:8, velo:"route", deniv:2800, temp:"28 °C (eau)",
   membres:[["Antoine","J.",28,70],["Julie","M.",26,22],["Sam","V.",27,30],["Hugo","E.",27,15]],
   msgs:[["Antoine","Pyramide 100-200-300-200-100, ligne rapide."]]},
  {id:"g5", nom:"Early Swim Victor Boin", lieu:"bxl", jour:"sam5", heure:"07:00", duree:1, allure:29, max:8, velo:"route", deniv:3000, temp:"28 °C (eau)",
   membres:[["Wout","D.",30,80],["Sarah","B.",28,19],["Mehdi","Z.",29,26],["Laura","P.",29,14],["Gilles","R.",30,44]],
   msgs:[["Sarah","Out by 8:00, breakfast at the Parvis after."],["Wout","Ik neem de pull-buoys mee."]]},
  {id:"g6", nom:"Zaterdagbaantjes Oudenaarde", lieu:"oudenaarde", jour:"sam5", heure:"09:00", duree:1, allure:26, max:10, velo:"route", deniv:2400, temp:"28 °C (eau)", org:{type:"club",name:"Zwemclub Oudenaarde",verified:true,open:true},
   membres:[["Pieter","V.",27,120],["Ann","D.",26,33],["Jens","M.",26,21],["Lotte","C.",25,9],["Frank","H.",27,64],["Margot","L.",26,17],["Koen","B.",26,48]],
   msgs:[["Pieter","Twee banen gereserveerd, één snel en één rustig."],["Margot","Je serai là, ligne rustig pour moi !"]]},
  {id:"g7", nom:"Openwater Watersportbaan", lieu:"gand", jour:"sam5", heure:"10:00", duree:0.75, allure:24, max:10, velo:"vtt", deniv:1000, temp:"9 °C (eau)",
   membres:[["Michel","G.",24,36],["Brigitte","S.",23,28]],
   msgs:[["Michel","Winterzwemmen : combinaison, bonnet néoprène, et on reste groupés le long de la berge."]]},
  {id:"g8", nom:"Schwimmtreff Sauvenière", lieu:"liege", jour:"dim6", heure:"10:00", duree:1, allure:24, max:8, velo:"route", deniv:2000, temp:"28 °C (eau)",
   membres:[["Arnaud","T.",24,25],["Sofia","D.",23,8],["Kevin","L.",25,40]],
   msgs:[["Kevin","Treffpunkt wie immer am Eingang, danach Kaffee."]]},
  {id:"g9", nom:"Nage solidaire : 1 000 longueurs pour Namur", lieu:"namur", jour:"dim6", heure:"09:00", duree:1, allure:25, max:999, velo:"route", deniv:1000, temp:"28 °C (eau)", inscrits:212,
   org:{type:"event",name:"Cercle de natation mosan",verified:true,open:true,fee:"5 €",routes:[1,2,5],supplies:1,window:["09:00","17:00"]},
   membres:[["Sophie","L.",27,42],["Marc","F.",21,60],["Thomas","D.",26,23]], msgs:[]},
  {id:"g10", nom:"Défi des 1 500 m de l'Orient", lieu:"tournai", jour:"sam5", heure:"14:00", duree:1, allure:26, max:999, velo:"gravel", deniv:1500, temp:"27 °C (eau)", inscrits:96,
   org:{type:"event",name:"Tournai Natation",verified:true,open:true,fee:"4 €",routes:[0.5,1,1.5],supplies:1,window:["14:00","16:00"]},
   membres:[["Antoine","J.",28,70]], msgs:[]}],
  rdvs:{r1:{ville:"Tournai",spot:"Piscine de l'Orient, ligne du midi",wd:2,h:"12:15",saison:"all",allure:26},r2:{spot:"Piscine communale",wd:0,h:"09:00",allure:25},r3:{spot:"Zwembad, vroege baantjes",h:"07:30",allure:27},r4:{spot:"Piscine de Ciney",h:"10:00",allure:24},r5:{spot:"Piscine de Leuze",wd:3,h:"19:30",allure:26}}
};

/* ---------- Muscu (salle, binôme) : pas de vitesse, des niveaux de 1 à 5 ---------- */
SPORTS.muscu = {tag:"Gym", k:0, unit:"level", name:{fr:"Muscu",nl:"Fitness",en:"Gym",de:"Krafttraining"}};
var LEVEL_WORD = {fr:"niveau", nl:"niveau", en:"level", de:"Stufe"};
function SPORT_LEVEL(v){ v = +v; return v < 19 ? 1 : v < 23 ? 2 : v < 27 ? 3 : v < 31 ? 4 : 5; }
SPORT_TXT.muscu = {
  fr:{heroTitle:"Tu t'entraînes quand cette semaine ?", heroText:"Dis-nous quand, dans quelle salle et à quel niveau. On te trouve un binôme ou un petit groupe qui s'entraîne au même moment.",
    bike:"Type d'entraînement", veloLab:"Type", bikesTitle:"Tes entraînements", pace:"Niveau",
    bikes:{route:"Musculation",gravel:"Cross-training",vtt:"Haltérophilie",vae:"Remise en forme"},
    facts:["RDV","Durée","niveau","exercices"], tiles:["séances","t soulevées","séries","h en salle","niveau moyen","partenaires croisés"],
    rules:function(d){return ["On se pare à tour de rôle sur les charges lourdes.","On ajuste la charge, pas l'ambiance : chacun à son niveau.","Début "+d+" précis, 10 min après le RDV à l'accueil.","Serviette et chaussures propres, on range le matériel après."]},
    paceHint:["Débutant, on apprend les bons gestes.","Régulier, deux séances par semaine.","Confirmé, programme structuré.","Avancé, charges lourdes avec pareur."], paceChip:["Débutant","Régulier","Confirmé","Avancé"],
    groupTargets:function(a,b,m){return "Niveaux des membres : "+a+" à "+b+" km/h"}},
  nl:{heroTitle:"Wanneer train jij deze week?", heroText:"Zeg wanneer, in welke zaal en op welk niveau. We vinden een trainingsmaatje of een kleine groep die op hetzelfde moment traint.",
    bike:"Soort training", veloLab:"Soort", bikesTitle:"Jouw trainingen", pace:"Niveau",
    bikes:{route:"Krachttraining",gravel:"Crosstraining",vtt:"Gewichtheffen",vae:"Conditie"},
    facts:["Verzamel","Duur","niveau","oefeningen"], tiles:["trainingen","ton gelift","sets","uur in de zaal","gemiddeld niveau","partners ontmoet"],
    rules:function(d){return ["Bij zware gewichten spotten we om beurten.","We passen het gewicht aan, niet de sfeer: iedereen op zijn niveau.","Start stipt om "+d+", 10 min na het verzamelen aan het onthaal.","Handdoek en propere schoenen, materiaal opruimen na gebruik."]},
    paceHint:["Beginner, we leren de juiste techniek.","Regelmatig, twee keer per week.","Gevorderd, gestructureerd programma.","Expert, zware gewichten met spotter."], paceChip:["Beginner","Regelmatig","Gevorderd","Expert"],
    groupTargets:function(a,b,m){return "Niveaus van de leden: "+a+" tot "+b+" km/u"}},
  en:{heroTitle:"When are you training this week?", heroText:"Tell us when, at which gym and at what level. We find you a training partner or a small group working out at the same time.",
    bike:"Training type", veloLab:"Type", bikesTitle:"Your training types", pace:"Level",
    bikes:{route:"Strength",gravel:"Cross-training",vtt:"Weightlifting",vae:"General fitness"},
    facts:["Meet","Length","level","exercises"], tiles:["sessions","t lifted","sets","hours at the gym","average level","partners met"],
    rules:function(d){return ["We take turns spotting on heavy lifts.","Adjust the weight, not the mood: everyone at their own level.","Start sharp at "+d+", 10 min after meeting at reception.","Towel and clean shoes, put the kit back after use."]},
    paceHint:["Beginner, learning good form.","Regular, twice a week.","Experienced, structured programme.","Advanced, heavy lifts with a spotter."], paceChip:["Beginner","Regular","Experienced","Advanced"],
    groupTargets:function(a,b,m){return "Members' levels: "+a+" to "+b+" km/h"}},
  de:{heroTitle:"Wann trainierst du diese Woche?", heroText:"Sag uns wann, in welchem Studio und auf welcher Stufe. Wir finden dir einen Trainingspartner oder eine kleine Gruppe, die zur selben Zeit trainiert.",
    bike:"Trainingsart", veloLab:"Art", bikesTitle:"Deine Trainingsarten", pace:"Stufe",
    bikes:{route:"Krafttraining",gravel:"Cross-Training",vtt:"Gewichtheben",vae:"Fitness"},
    facts:["Treff","Dauer","Stufe","Übungen"], tiles:["Einheiten","t gehoben","Sätze","Std. im Studio","Ø Stufe","Partner getroffen"],
    rules:function(d){return ["Bei schweren Gewichten sichern wir uns abwechselnd.","Wir passen das Gewicht an, nicht die Stimmung: jeder auf seiner Stufe.","Start pünktlich um "+d+", 10 Min. nach dem Treffen am Empfang.","Handtuch und saubere Schuhe, Geräte nach Gebrauch aufräumen."]},
    paceHint:["Einsteiger, wir lernen die Technik.","Regelmäßig, zweimal pro Woche.","Fortgeschritten, strukturierter Plan.","Erfahren, schwere Gewichte mit Sicherung."], paceChip:["Einsteiger","Regelmäßig","Fortgeschritten","Erfahren"],
    groupTargets:function(a,b,m){return "Stufen der Mitglieder: "+a+" bis "+b+" km/h"}}
};
SPORT_LEX.muscu = {
  fr:[["Cyclo-club Les Mosans","Mosan Fitness Club"],["Les allures des cyclos","Les niveaux des sportifs"],["vises plus vite","vises plus haut"],["m de dénivelé","séries"],["en selle","en salle"],["Vitesses cibles","Niveaux visés"],["vitesses cibles","niveaux visés"],["Vitesse cible","Niveau visé"],["vitesse cible","niveau visé"],["la même allure","le même niveau"],["même allure","même niveau"],["cette allure","ce niveau"],["ton allure","ton niveau"],["leur allure","leur niveau"],["l'allure","le niveau"],["allures","niveaux"],["allure","niveau"],["Allure","Niveau"],["cyclistes","sportifs"],["cycliste","sportif"],["cyclos","sportifs"],["cyclo","sportif"],["Roule","Entraîne-toi"],["roulage","entraînement en groupe"],["roulent","s'entraînent"],["roulez","vous entraînez"],["roulons","nous entraînons"],["rouler","s'entraîner"],["roulés","faits"],["roulé","fait"],["roulant","s'entraînant"],["roules","t'entraînes"],["roule","s'entraîne"],["vélos","entraînements"],["vélo","entraînement"],["peloton","groupe"],["crevaisons","blessures"],["crevaison","blessure"],["sorties","séances"],["sortie","séance"]],
  nl:[["Cyclo-club Les Mosans","Maas Fitness Club"],["Hoe snel fietsers rijden","Op welk niveau sporters trainen"],["uur op de fiets","uur in de zaal"],["hoogtemeters","sets"],["doelsnelheden","niveaus"],["doelsnelheid","niveau"],["tempo","niveau"],["fietsmaten","trainingsmaatjes"],["Fietsbeheersing","Techniek"],["wielrenners","sporters"],["fietsers","sporters"],["fietser","sporter"],["fietsen","trainen"],["fiets","soort"],["Clubrit","Clubtraining"],["groepsritten","groepstrainingen"],["vriendenkringritten","vriendentrainingen"],["ritten","trainingen"],["rit","training"],["rijden","trainen"],["rijdt","traint"],["rijd","train"],["reed","trainde"],["peloton","groep"],["lekke banden","blessures"],["lekke band","blessure"]],
  en:[["Cyclo-club Les Mosans","Meuse Fitness Club"],["How fast riders ride","Who trains at what level"],["aim for that speed","aim for that level"],["aim faster than","aim higher than"],["Bike handling","Lifting technique"],["m climbed","sets"],["target speeds","target levels"],["target speed","target level"],["pace","level"],["cyclists","athletes"],["cyclist","athlete"],["cycling","training"],["riders","athletes"],["rider","athlete"],["riding","training"],["ridden","trained"],["rides","sessions"],["ride","session"],["rode","trained"],["bike type","training type"],["bikes","training types"],["bike","training"],["bunch","group"],["peloton","group"],["punctures","injuries"],["puncture","injury"]],
  de:[["Cyclo-club Les Mosans","Fitnessclub Maastal"],["Wie schnell Radfahrer fahren","Wer auf welcher Stufe trainiert"],["Fahrtechnik","Technik"],["Zielgeschwindigkeit","Zielstufe"],["Zieltempo","Zielstufe"],["Tempo","Stufe"],["im Sattel","im Studio"],["Höhenmeter","Sätze"],["Radfahrern","Sportlern"],["Radfahrer","Sportler"],["Radfahren","Trainieren"],["Radlern","Sportlern"],["Radler","Sportler"],["Fahrern","Sportlern"],["Fahrer","Sportler"],["Vereinsausfahrt","Vereinstraining"],["Gruppenausfahrten","Gruppentrainings"],["Freundeskreisausfahrten","Freundeskreis-Trainings"],["Mitfahrer","Trainingspartner"],["mitfahren","mittrainieren"],["gefahren","trainiert"],["Ausfahrten","Trainingseinheiten"],["Ausfahrt","Trainingseinheit"],["Fahrradtyp","Trainingsart"],["Radtyp","Trainingsart"],["Räder","Trainingsarten"],["Fahrt","Einheit"],["fahren","trainieren"],["fährst","trainierst"],["fährt","trainiert"],["fahre","trainiere"],["Rad","Training"],["im Feld","in der Gruppe"]]
};
SPORT_DATA.muscu = {
  demande:{duree:1, heure:"18:30"},
  pace:{N:5240, velo:{route:[25,4,.5],gravel:[27,3.5,.25],vtt:[29,3,.07],vae:[20,3,.18]}},
  saison:{sorties:48, km:186, deniv:940, heures:61, allure:25.6, croises:17,
    mois:[["2026-03",14,4],["2026-04",18,5],["2026-05",20,6],["2026-06",22,6],["2026-07",16,4],["2026-08",15,4],["2026-09",24,7],["2026-10",28,7],["2026-11",29,5]],
    records:[{v:"140 kg",g:"Squat du lundi soir",d:"2026-10-04"},{v:"100 kg",g:"Développé couché en binôme",d:"2026-09-12"},{v:"30 km/h",g:"Séance cross-training",d:"2026-06-21"},{streak:11}],
    velos:[["route",30],["gravel",12],["vae",6]]},
  strava:{sorties:96, km:0, deniv:0},
  trustRide:"Squat du lundi soir",
  lieux:{namur:{rdv:"Salle de sport de Jambes, accueil",adr:"5100 Jambes (Namur)"},bxl:{rdv:"Basic-Fit Ixelles, accueil",adr:"1050 Ixelles"},wavre:{rdv:"Salle de sport du centre, accueil",adr:"1300 Wavre"},lln:{rdv:"Centre sportif du Blocry, salle de muscu",adr:"1348 Louvain-la-Neuve"},liege:{rdv:"Salle de muscu Guillemins, accueil",adr:"4000 Liège"},spa:{rdv:"Fitness du lac, accueil",adr:"4900 Spa"},gand:{rdv:"Fitness Gent-Zuid, onthaal",adr:"9000 Gent"},tournai:{rdv:"Salle de sport de Kain, accueil",adr:"7540 Kain"},oudenaarde:{rdv:"Sporthal Oudenaarde, fitnesszaal",adr:"9700 Oudenaarde"}},
  groupes:[
  {id:"g1", nom:"Squat et soulevé de terre", lieu:"namur", jour:"dim6", heure:"10:00", duree:1.5, allure:26, max:4, velo:"route", deniv:5, temp:"20 °C",
   membres:[["Sophie","L.",27,42],["Karim","B.",26,18],["Jean-Luc","M.",25,95]],
   msgs:[["Jean-Luc","5 × 5 au squat, on se pare à tour de rôle."],["Karim","Je prends ma ceinture, on partage la cage 2."]]},
  {id:"g2", nom:"Remise en forme du dimanche", lieu:"namur", jour:"dim6", heure:"11:00", duree:1, allure:19, max:8, velo:"vae", deniv:8, temp:"20 °C", org:{type:"club",name:"Mosan Fitness Club",verified:true,open:true},
   membres:[["Marc","F.",19,60],["Inès","C.",18,5],["Pierre","H.",20,31]],
   msgs:[["Marc","Circuit léger, coach présent pour les nouveaux."]]},
  {id:"g3", nom:"WOD cross-training", lieu:"namur", jour:"dim6", heure:"09:00", duree:1, allure:28, max:10, velo:"gravel", deniv:6, temp:"20 °C",
   membres:[["Lucas","P.",28,14],["Amélie","G.",27,9],["Bart","S.",29,40],["Youssef","A.",28,6],["Chloé","T.",27,3],["Olivier","N.",28,52]],
   msgs:[["Bart","WOD du jour : 21-15-9 thrusters et tractions."]]},
  {id:"g4", nom:"Développé couché en binôme", lieu:"wavre", jour:"dim6", heure:"10:00", duree:1.25, allure:27, max:4, velo:"route", deniv:6, temp:"20 °C",
   membres:[["Antoine","J.",28,70],["Julie","M.",26,22],["Sam","V.",27,30]],
   msgs:[["Antoine","Pecs et triceps, on alterne pareur et tireur."]]},
  {id:"g5", nom:"Early Gym Ixelles", lieu:"bxl", jour:"sam5", heure:"07:00", duree:1, allure:27, max:6, velo:"route", deniv:7, temp:"20 °C",
   membres:[["Wout","D.",28,80],["Sarah","B.",26,19],["Mehdi","Z.",27,26],["Laura","P.",27,14]],
   msgs:[["Sarah","Upper body today, out by 8."],["Wout","Ik neem de weerstandsbanden mee."]]},
  {id:"g6", nom:"Zaterdagtraining Oudenaarde", lieu:"oudenaarde", jour:"sam5", heure:"09:00", duree:1.5, allure:25, max:8, velo:"route", deniv:8, temp:"20 °C", org:{type:"club",name:"Fitnessclub Oudenaarde",verified:true,open:true},
   membres:[["Pieter","V.",27,120],["Ann","D.",25,33],["Jens","M.",25,21],["Lotte","C.",24,9],["Frank","H.",26,64],["Margot","L.",25,17]],
   msgs:[["Pieter","Benen en core, daarna koffie."],["Margot","Je serai là, je cherche un binôme pour la presse !"]]},
  {id:"g7", nom:"Haltérophilie : technique de l'arraché", lieu:"lln", jour:"sam5", heure:"10:00", duree:1.5, allure:30, max:6, velo:"vtt", deniv:4, temp:"20 °C",
   membres:[["Michel","G.",30,36],["Brigitte","S.",29,28]],
   msgs:[["Michel","Barres d'entraînement de 15 et 20 kg, on filme pour corriger."]]},
  {id:"g8", nom:"Krafttraining Guillemins", lieu:"liege", jour:"dim6", heure:"10:00", duree:1, allure:24, max:6, velo:"route", deniv:6, temp:"20 °C",
   membres:[["Arnaud","T.",24,25],["Sofia","D.",23,8],["Kevin","L.",25,40]],
   msgs:[["Kevin","Treffpunkt am Empfang, Ganzkörperplan."]]}],
  rdvs:{r1:{ville:"Tournai",spot:"Salle de sport de Kain, accueil",wd:1,h:"18:30",saison:"all",allure:26},r2:{spot:"Salle omnisports, coin muscu",wd:3,h:"19:00",allure:25},r3:{spot:"Fitness, vroege sessie",h:"07:00",allure:27},r4:{spot:"Salle de sport de Ciney",h:"10:00",allure:24},r5:{spot:"Salle de sport de Leuze",wd:4,h:"18:00",allure:26}}
};

/* ---------- Présentation (intro) : textes courts et icônes, pour tous les sports ----------
   Écrits en vocabulaire vélo : SPORT_FIX les adapte ensuite à chaque sport. */
(function(){
  var IN = {
    fr:[["Bienvenue sur Départ groupé","Trouve des cyclos qui roulent au même moment que toi, près de chez toi. Ici, on se donne rendez-vous pour rouler ensemble, rien d'autre."],
        ["Lance ta sortie","Choisis le jour, le départ et ton allure. On te montre les groupes qui partent au même moment, ou tu crées le tien."],
        ["Roule en confiance","Après chaque sortie, chacun peut signaler anonymement un comportement à risque. La note de confiance aide à rouler avec des gens fiables."],
        ["Les RDV du coin","Retrouve les départs habituels, les sorties des clubs et les défis du mois. Ici, on gagne en roulant ensemble, pas en allant plus vite."]],
    nl:[["Welkom bij Départ groupé","Vind fietsers in je buurt die op hetzelfde moment rijden als jij. Hier spreek je af om samen te fietsen, niets anders."],
        ["Start je rit","Kies de dag, het vertrekpunt en je tempo. We tonen je de groepen die op hetzelfde moment vertrekken, of je maakt je eigen groep."],
        ["Rij met vertrouwen","Na elke rit kan iedereen anoniem riskant gedrag melden. De vertrouwensscore helpt je om met betrouwbare mensen te rijden."],
        ["Afspraken in de buurt","Vind de vaste vertrekken, de clubritten en de uitdagingen van de maand. Hier win je door samen te rijden, niet door sneller te gaan."]],
    en:[["Welcome to Départ groupé","Find riders near you who ride when you do. Here, people meet up to ride together, nothing else."],
        ["Start your ride","Pick the day, the start and your pace. We show you the groups leaving at the same time, or you create your own."],
        ["Ride with confidence","After each ride, anyone can anonymously flag risky behaviour. The trust score helps you ride with reliable people."],
        ["Local meetups","Find the regular departures, club rides and this month's challenges. Here you win by riding together, not by going faster."]],
    de:[["Willkommen bei Départ groupé","Finde Radfahrer in deiner Nähe, die zur gleichen Zeit fahren wie du. Hier verabredet man sich zum gemeinsamen Fahren, sonst nichts."],
        ["Starte deine Ausfahrt","Wähle Tag, Startpunkt und Tempo. Wir zeigen dir die Gruppen, die zur gleichen Zeit starten, oder du legst deine eigene an."],
        ["Fahr mit Vertrauen","Nach jeder Ausfahrt kann jeder riskantes Verhalten anonym melden. Der Vertrauenswert hilft dir, mit zuverlässigen Leuten zu fahren."],
        ["Treffs in der Nähe","Finde die festen Starts, die Vereinsausfahrten und die Challenges des Monats. Hier gewinnt man durch gemeinsames Fahren, nicht durch Tempo."]]
  };
  Object.keys(IN).forEach(function(l){ if (I18N[l]) I18N[l].intro = IN[l]; });
})();
/* Allure maximale proposée (échelle vélo en km/h) : 45 pour le vélo, 35 pour les autres sports */
var SG_PACE_MAX = SPORT_KEY === "velo" ? 45 : 35, SG_PACE_HI = SG_PACE_MAX + 3;
/* ---------- Guide du roulage en groupe (+3 de confiance, une fois) ----------
   Écrit en vocabulaire vélo (SPORT_FIX l'adapte à chaque sport) ; la partie « Avant de partir » reprend les consignes de sécurité du sport. */
var SG_GUIDE_TXT = {
  fr:{title:"Guide de la sortie en groupe", intro:"Cinq minutes pour que chaque sortie se passe bien, pour toi comme pour le groupe.", done:"J'ai lu le guide",
    h:["Avant de partir","Au rendez-vous","En groupe","Après la sortie"],
    rdv:["Arrive 5 minutes avant le départ : le groupe part à l'heure annoncée.","Dis bonjour, présente-toi et préviens si tu doutes de ton allure ou si tu dois partir plus tôt.","Écoute le chef de file : il rappelle le parcours, les arrêts et les points de regroupement."],
    grp:["Garde l'allure annoncée : ce n'est pas une course.","Roule de façon régulière et prévisible, sans à-coups ni écarts brusques.","Annonce ce que les autres ne voient pas : trous, obstacles, voiture qui arrive, arrêt.","Personne n'est lâché : on se regroupe en haut des côtes et on attend en cas de problème.","Si tu es en difficulté, dis-le tout de suite : ralentir un peu vaut mieux que perdre quelqu'un."],
    aft:["Donne ton avis sur les membres : il est anonyme et ne compte que si au moins deux personnes signalent la même chose.","Signale seulement ce que tu as vu toi-même, sans régler de comptes.","Un problème grave (agression, comportement dangereux) ? Signale le profil : l'équipe s'en occupe."]},
  nl:{title:"Gids voor ritten in groep", intro:"Vijf minuten zodat elke rit goed verloopt, voor jou en voor de groep.", done:"Ik heb de gids gelezen",
    h:["Voor je vertrekt","Op de afspraak","In de groep","Na de rit"],
    rdv:["Kom 5 minuten voor het vertrek: de groep vertrekt op het aangekondigde uur.","Zeg goeiedag, stel je voor en laat weten als je twijfelt over je tempo of vroeger moet vertrekken.","Luister naar de kopman of kopvrouw: die overloopt het parcours, de stops en de verzamelpunten."],
    grp:["Hou het aangekondigde tempo aan: het is geen wedstrijd.","Rij regelmatig en voorspelbaar, zonder rukken of plotse zwenkingen.","Meld wat anderen niet zien: putten, obstakels, een naderende auto, een stop.","Niemand wordt gelost: we hergroeperen boven op de hellingen en wachten bij een probleem.","Heb je het moeilijk? Zeg het meteen: wat trager rijden is beter dan iemand kwijtraken."],
    aft:["Geef je mening over de leden: die is anoniem en telt pas als minstens twee mensen hetzelfde melden.","Meld alleen wat je zelf gezien hebt, zonder rekeningen te vereffenen.","Een ernstig probleem (agressie, gevaarlijk gedrag)? Meld het profiel: het team volgt het op."]},
  en:{title:"Group ride guide", intro:"Five minutes so every ride goes well, for you and for the group.", done:"I've read the guide",
    h:["Before you leave","At the meeting point","In the group","After the ride"],
    rdv:["Arrive 5 minutes before the start: the group leaves at the announced time.","Say hello, introduce yourself and say so if you're unsure about your pace or need to leave early.","Listen to the ride leader: they go over the route, the stops and the regroup points."],
    grp:["Stick to the announced pace: it's not a race.","Ride smoothly and predictably, with no surges or sudden swerves.","Call out what others can't see: potholes, obstacles, an approaching car, a stop.","Nobody gets dropped: we regroup at the top of climbs and wait if there's a problem.","Struggling? Say so straight away: slowing down a little is better than losing someone."],
    aft:["Rate the members: it's anonymous and only counts if at least two people flag the same thing.","Only flag what you saw yourself, and never to settle scores.","A serious problem (aggression, dangerous behaviour)? Report the profile: the team will handle it."]},
  de:{title:"Leitfaden für Gruppenausfahrten", intro:"Fünf Minuten, damit jede Ausfahrt gut läuft, für dich und für die Gruppe.", done:"Ich habe den Leitfaden gelesen",
    h:["Vor dem Start","Am Treffpunkt","In der Gruppe","Nach der Ausfahrt"],
    rdv:["Sei 5 Minuten vor dem Start da: Die Gruppe fährt zur angekündigten Zeit los.","Sag Hallo, stell dich vor und sag Bescheid, wenn du beim Tempo unsicher bist oder früher weg musst.","Hör auf die Gruppenleitung: Sie erklärt Strecke, Pausen und Sammelpunkte."],
    grp:["Halte das angekündigte Tempo: Es ist kein Rennen.","Fahr gleichmäßig und vorhersehbar, ohne Antritte oder plötzliche Schlenker.","Melde, was andere nicht sehen: Schlaglöcher, Hindernisse, ein nahendes Auto, einen Halt.","Niemand wird abgehängt: Oben am Anstieg wird gesammelt, bei Problemen wird gewartet.","Hast du Mühe? Sag es sofort: Etwas langsamer fahren ist besser, als jemanden zu verlieren."],
    aft:["Bewerte die Mitglieder: anonym, und es zählt nur, wenn mindestens zwei Personen dasselbe melden.","Melde nur, was du selbst gesehen hast, ohne Rechnungen zu begleichen.","Ein ernstes Problem (Aggression, gefährliches Verhalten)? Melde das Profil: Das Team kümmert sich darum."]}
};
function SG_GUIDE(onDone){
  var G = SG_GUIDE_TXT[LANG] || SG_GUIDE_TXT.fr, ul = function(a){ return '<ul class="rules">' + a.map(function(x){ return "<li>" + x + "</li>"; }).join("") + "</ul>"; };
  var safety = (typeof T === "function" && Array.isArray(T("safety"))) ? T("safety") : [];
  /* Sports en salle, en piscine ou sur terrain (padel, muscu, natation) : les règles du sport remplacent les consignes de route */
  var rdv = G.rdv, grp = G.grp;
  if (SPORT_KEY === "padel" || SPORT_KEY === "muscu" || SPORT_KEY === "natation") {
    var R = typeof T("rules") === "function" ? T("rules")("") : [];
    rdv = G.rdv.slice(0, 2); grp = [R[0], R[1], R[3]].filter(Boolean).concat(G.grp.slice(-1));
  }
  var el = SG_PANEL(G.title, '<p class="muted" style="font-size:14.5px">' + G.intro + "</p>" +
    "<h3>" + G.h[0] + "</h3>" + ul(safety) + "<h3>" + G.h[1] + "</h3>" + ul(rdv) + "<h3>" + G.h[2] + "</h3>" + ul(grp) + "<h3>" + G.h[3] + "</h3>" + ul(G.aft) +
    '<div class="sga-actions"><button type="button" class="btn btn-main" data-guide-done>' + G.done + "</button></div>");
  el.querySelector("[data-guide-done]").addEventListener("click", function(){ el.hidden = true; if (onDone) onDone(); });
}
/* Illustration de chaque écran de l'intro : l'emblème du sport, puis des pictogrammes (au lieu des chiffres) */
function SG_INTRO_ILL(i){
  var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">';
  return ["DG",
    S + '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.8v3.4M16 2.8v3.4"/><path d="M12 12.2c-1.9 0-3.2 1.4-3.2 3.1 0 2.2 3.2 4.4 3.2 4.4s3.2-2.2 3.2-4.4c0-1.7-1.3-3.1-3.2-3.1z"/><circle cx="12" cy="15.2" r="1"/></svg>',
    S + '<path d="M12 2.8l7.5 3v5.6c0 4.7-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.1-7.5-9.8V5.8z"/><path d="M8.6 12.2l2.4 2.4 4.6-4.8"/></svg>',
    S + '<path d="M12 21s-6.5-5.4-6.5-11a6.5 6.5 0 0113 0c0 5.6-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/><path d="M4 21h16"/></svg>'][i] || "";
}

/* ---------- Application des données et textes ---------- */
SP = SPORTS[SPORT_KEY];
(function(){
  if (SPORT_KEY === "velo") return;
  var T_ = SPORT_TXT[SPORT_KEY], D = SPORT_DATA[SPORT_KEY];
  Object.keys(T_).forEach(function(l){ if (I18N[l]) Object.keys(T_[l]).forEach(function(k){ I18N[l][k] = T_[l][k]; }); });
  try {
    GROUPES.length = 0; D.groupes.forEach(function(g){ GROUPES.push(g); });
    Object.assign(demande, D.demande);
    PACE.N = D.pace.N; Object.assign(PACE.velo, D.pace.velo);
    Object.assign(SAISON, D.saison);
    Object.assign(STRAVA_ALL, D.strava);
    TRUST.lowRide = D.trustRide;
    PAST.nom = GROUPES[3].nom;
    RDVS.forEach(function(r){ if (D.rdvs[r.id]) Object.assign(r, D.rdvs[r.id]); });
    if (D.lieux) Object.keys(D.lieux).forEach(function(k){ if (LIEUX[k]) Object.assign(LIEUX[k], D.lieux[k]); });
  } catch(e) { console.warn("Couche sport : données non appliquées", e); }
})();

/* ---------- Adaptation du texte affiché ---------- */
var SPORT_RX = (function(){
  var out = {};
  if (SPORT_KEY === "velo") return out;
  var lex = SPORT_LEX[SPORT_KEY];
  Object.keys(lex).forEach(function(l){
    var pairs = [];
    lex[l].forEach(function(p){
      pairs.push(p);
      var a = p[0], b = p[1];
      if (a[0] !== a[0].toUpperCase()) pairs.push([a[0].toUpperCase()+a.slice(1), b[0].toUpperCase()+b.slice(1)]);
    });
    var map = {}; pairs.forEach(function(p){ if (!(p[0] in map)) map[p[0]] = p[1]; });
    var keys = Object.keys(map).sort(function(x,y){ return y.length - x.length; });
    var esc_ = function(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    out[l] = {map:map, rx:new RegExp("(?<![\\p{L}-])(" + keys.map(esc_).join("|") + ")(?![\\p{L}])", "gu")};
  });
  return out;
})();
var NUM_ = "(\\d+(?:[.,]\\d+)?)";
var RX_RANGE = new RegExp(NUM_ + "(\\s+(?:à|tot|to|bis|-|–)\\s+)" + NUM_ + "[ \\u00a0]?km\\/[hu]", "g");
var RX_ONE = new RegExp(NUM_ + "[ \\u00a0]?km\\/[hu]", "g");
function SPORT_SPEED(n){ var v = parseFloat(String(n).replace(",", ".")); if (v <= 3) return SPORT_DELTA(v);
  if (SP.unit === "level") return LEVEL_WORD[LANG] + "\u202f" + SPORT_NUM(v);
  return SPORT_NUM(v) + "\u202f" + SPORT_UNIT(); }
function SPORT_DIST(g){ return SP.unit === "level" ? "" : '<span class="chip num">~' + Math.round(SPORT_KMH(g.allure) * g.duree) + " km</span>"; }
function SPORT_FIX(s){
  if (!s) return s;
  var t = s.replace(/Départ groupé/g, SPORT_BUILD.brand);
  if (SPORT_KEY === "velo") return t;
  t = t.replace(RX_RANGE, function(_, a, sep, b){ var x = parseFloat(a.replace(",", ".")), y = parseFloat(b.replace(",", "."));
         if (SP.unit === "level") return LEVEL_WORD[LANG] + "\u202f" + SPORT_LEVEL(x) + sep + SPORT_LEVEL(y) + "/5";
         return SPORT_NUM(x) + sep + SPORT_SPEED(b); })
       .replace(RX_ONE, function(_, a){ return SPORT_SPEED(a); });
  if (SP.unit !== "kmh") t = t.replace(/km\/[hu]/g, SPORT_UNIT());
  var L = SPORT_RX[LANG]; if (L) t = t.replace(L.rx, function(m){ return L.map[m] || m; });
  if (SP.unit === "level") t = t.replace(/\b(Niveau|Level|Stufe) (niveau|level|Stufe)\s/g, "$1 ");
  return t;
}
(function(){
  var SKIP = {SCRIPT:1, STYLE:1, TEXTAREA:1};
  var ATTRS = ["placeholder", "aria-label", "title"];
  /* Miles (sports/monde.js) : jamais dans ce qu'écrivent les membres */
  var OWN = "[data-nofix], .msg, .sg-look, [data-own]";
  function mi(t, p){ return typeof SG_MI !== "undefined" && SG_MI && !(p.closest && p.closest(OWN)) ? SG_MI_TXT(t) : t; }
  function fixText(n){ var p = n.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest("[data-nofix]"))) return; var t = mi(SPORT_FIX(n.nodeValue), p); if (t !== n.nodeValue) n.nodeValue = t; }
  function fixEl(el){
    ATTRS.forEach(function(a){ var v = el.getAttribute && el.getAttribute(a); if (v) { var t = mi(SPORT_FIX(v), el); if (t !== v) el.setAttribute(a, t); } });
    if (el.classList && el.classList.contains("intro-ill") && el.textContent.trim() === "DG") el.innerHTML = SPORT_EMBLEM[SPORT_KEY];
  }
  function walk(root){
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName] || root.closest("[data-nofix]")) return;
    fixEl(root); root.querySelectorAll("*").forEach(fixEl);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n; while ((n = tw.nextNode())) fixText(n);
  }
  new MutationObserver(function(ms){
    ms.forEach(function(m){
      if (m.type === "characterData") fixText(m.target);
      else if (m.type === "attributes") fixEl(m.target);
      else m.addedNodes.forEach(walk);
    });
  }).observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:ATTRS});
  walk(document.body);
})();

/* ---------- Logo, titre et sélecteur de sport ---------- */
function SPORT_SHELL(){
  if (typeof SG_SEO_APPLY === "function") SG_SEO_APPLY(); /* titre de référencement (sports/seo.py) */
  else document.title = SPORT_BUILD.brand + " " + SP.tag + " · " + SP.name[LANG];
  var emb = document.querySelector(".logo .emb"), tg = document.querySelector(".logo .stag");
  if (emb && emb.dataset.s !== SPORT_KEY) { emb.innerHTML = SPORT_EMBLEM[SPORT_KEY]; emb.dataset.s = SPORT_KEY; }
  if (tg) tg.textContent = SP.tag;
  SG_FOOTER();
  var nav = document.getElementById("sports"); if (!nav) return;
  nav.setAttribute("aria-label", {fr:"Choisir le sport",nl:"Kies je sport",en:"Choose your sport",de:"Sportart wählen"}[LANG]);
  var href = function(k){ return SPORT_BUILD.mode === "pages" ? SPORT_BUILD.links[k] : "#"; };
  var chip = function(k){ return '<a href="' + href(k) + '" data-sport-go="' + k + '" aria-label="' + SPORTS[k].name[LANG] + '" title="' + SPORTS[k].name[LANG] + '"' + (k === SPORT_KEY ? ' aria-current="true"' : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></a>"; };
  /* Seulement les sports ouverts : pendant le test (sports/flags.js), les sports gelés sont retirés de la page, et
     « Autres sports » qui menait au premier d'entre eux (la rando, gelée) disparaissait avec lui : sur ordinateur, plus
     aucun moyen de passer du vélo au padel (Martin, 09/12/2026). Avec peu de sports ouverts, tous sont des puces directes. */
  var open = function(k){ return SPORTS[k] && (typeof SG_SPORT_OPEN !== "function" || SG_SPORT_OPEN(k)); };
  var main = SPORT_GROUPS.main.filter(open), others = SPORT_GROUPS.others.filter(open);
  if (main.length + others.length <= 4 || others.length < 2) { main = main.concat(others); others = []; }
  var inOthers = others.indexOf(SPORT_KEY) >= 0, oLab = SPORT_GROUPS.label[LANG];
  nav.innerHTML = main.map(chip).join("") + (others.length ? '<span class="sep" aria-hidden="true"></span>' +
    '<a class="others" href="' + href(inOthers ? SPORT_KEY : others[0]) + '" data-sport-go="' + (inOthers ? SPORT_KEY : others[0]) + '"' + (inOthers ? ' aria-current="true"' : "") + ' title="' + oLab + '"><span class="dots">' + others.map(function(k){ return SPORT_EMBLEM[k]; }).join("") + '</span><span class="t">' + oLab + "</span></a>" : "");
  var sub = document.getElementById("subsports");
  if (inOthers) {
    if (!sub) { sub = document.createElement("nav"); sub.id = "subsports"; sub.className = "subsports"; sub.setAttribute("data-nofix", ""); nav.after(sub); }
    sub.setAttribute("aria-label", oLab);
    sub.innerHTML = '<span class="lab">' + oLab + " :</span>" + others.map(function(k){ return '<a href="' + href(k) + '" data-sport-go="' + k + '"' + (k === SPORT_KEY ? ' aria-current="true"' : "") + ">" + SPORT_EMBLEM[k] + SPORTS[k].name[LANG] + "</a>"; }).join("");
  } else if (sub) sub.remove();
  if (SPORT_BUILD.mode !== "pages") document.querySelectorAll("#sports [data-sport-go], #subsports [data-sport-go]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); var k = a.dataset.sportGo; if (k === SPORT_KEY) return;
      try { localStorage.setItem("sg-sport", k); } catch(_) {}
      location.hash = ""; location.reload(); });
  });
}
var SPORT_GROUPS = {main:["velo","course","natation"], others:["rando","muscu","padel"],
  label:{fr:"Autres sports",nl:"Andere sporten",en:"Other sports",de:"Weitere Sportarten"}};
var _renderSport = render;
render = function(){ _renderSport.apply(this, arguments); SPORT_SHELL(); };

/* ---------- Ajouter une sortie à son agenda (Google Agenda, ou fichier .ics pour Apple, Outlook…) ----------
   Sur la fiche d'une sortie rejointe, et « Toutes mes sorties » dans Mes sorties. Rien n'est envoyé à un service :
   le lien Google s'ouvre chez Google seulement si la personne clique, le fichier .ics est créé dans le navigateur. */
var SG_CAL_T = {
  fr:{add:"Ajouter à mon agenda", google:"Google Agenda", ics:"Apple, Outlook… (.ics)", all:"Toutes mes sorties dans mon agenda (.ics)", more:"Fiche de la sortie"},
  nl:{add:"Toevoegen aan mijn agenda", google:"Google Agenda", ics:"Apple, Outlook… (.ics)", all:"Al mijn ritten in mijn agenda (.ics)", more:"Fiche van de rit"},
  en:{add:"Add to my calendar", google:"Google Calendar", ics:"Apple, Outlook… (.ics)", all:"All my rides in my calendar (.ics)", more:"Ride page"},
  de:{add:"Zu meinem Kalender hinzufügen", google:"Google Kalender", ics:"Apple, Outlook… (.ics)", all:"Alle meine Ausfahrten in meinen Kalender (.ics)", more:"Seite der Ausfahrt"}
};
function SG_CAL_EV(g){
  var iso = /^\d{4}-\d{2}-\d{2}$/.test(g.jour) ? g.jour : JOURS[g.jour]; if (!iso) return null;
  var hm = String(g.heure || "09:00").slice(0, 5);
  var start = g.at ? new Date(g.at) : SG_INST(iso, hm, SG_TZ(g.lieu)), end = new Date(start.getTime() + (+g.duree || 2) * 3600e3);
  var L = typeof SG_LIEU === "function" ? SG_LIEU(g) : LIEUX[g.lieu] || {}, virt = typeof isVirt === "function" && isVirt(g);
  var where = virt ? (g.virtuel && g.virtuel.app) || "" : [L.rdv, L.adr].filter(Boolean).join(", ");
  var url = location.origin + location.pathname + "#groupe-" + g.id;
  var nm = typeof gname === "function" ? gname(g) : String(g.nom || "");
  return {id:g.id, title:SPORT_FIX(nm) + " · " + SPORT_BUILD.brand, start:start, end:end, where:SPORT_FIX(where), url:url,
    desc:(SG_CAL_T[LANG] || SG_CAL_T.fr).more + " : " + url};
}
function SG_CAL_STAMP(d){ return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
function SG_CAL_GOOGLE(e){
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(e.title) + "&dates=" + SG_CAL_STAMP(e.start) + "/" + SG_CAL_STAMP(e.end) +
    "&details=" + encodeURIComponent(e.desc) + "&location=" + encodeURIComponent(e.where);
}
function SG_CAL_ICS(list){
  var esc = function(t){ return String(t).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1"); };
  var fold = function(l){ var out = []; while (l.length > 74) { out.push(l.slice(0, 74)); l = " " + l.slice(74); } out.push(l); return out.join("\r\n"); };
  var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//" + SPORT_BUILD.brand + "//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  list.forEach(function(e){ lines.push("BEGIN:VEVENT", "UID:" + e.id + "@" + (location.hostname || "sportsgroup.be"), "DTSTAMP:" + SG_CAL_STAMP(new Date()),
    "DTSTART:" + SG_CAL_STAMP(e.start), "DTEND:" + SG_CAL_STAMP(e.end), "SUMMARY:" + esc(e.title), "LOCATION:" + esc(e.where), "DESCRIPTION:" + esc(e.desc), "URL:" + e.url, "END:VEVENT"); });
  lines.push("END:VCALENDAR");
  var blob = new Blob([lines.map(fold).join("\r\n") + "\r\n"], {type:"text/calendar;charset=utf-8"}), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = (list.length === 1 ? "sortie" : "mes-sorties") + ".ics"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
}
var _vGroupeCal = vGroupe;
vGroupe = function(id){
  var h = _vGroupeCal.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
  if (!g || !joined.has(id)) return h;
  var e = SG_CAL_EV(g); if (!e) return h;
  var C = SG_CAL_T[LANG] || SG_CAL_T.fr;
  var box = '<div class="sg-cal"><span class="muted">📅 ' + C.add + '</span><div class="sg-cal-b"><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + SG_CAL_GOOGLE(e) + '">' + C.google + '</a><button type="button" class="btn btn-ghost" data-cal-ics="' + id + '">' + C.ics + "</button></div></div>";
  var at = h.indexOf('<a class="reflnk"'); if (at < 0) at = h.indexOf('<section class="card stack">');
  return at < 0 ? h + box : h.slice(0, at) + box + h.slice(at);
};
var _vMesCal = vMes;
vMes = function(){
  var h = _vMesCal.apply(this, arguments);
  var mine = GROUPES.filter(function(g){ return joined.has(g.id); });
  if (!mine.length) return h;
  var C = SG_CAL_T[LANG] || SG_CAL_T.fr, btn = '<button type="button" class="btn btn-ghost sg-cal-all" data-cal-all>📅 ' + C.all + "</button>";
  var i = h.indexOf("</h1>"); i = i < 0 ? -1 : h.indexOf("</div>", i);
  return i < 0 ? h + btn : h.slice(0, i + 6) + btn + h.slice(i + 6);
};
document.addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest("[data-cal-ics], [data-cal-all]"); if (!b) return;
  var list = b.hasAttribute("data-cal-all") ? GROUPES.filter(function(g){ return joined.has(g.id); }) : GROUPES.filter(function(g){ return g.id === b.dataset.calIcs; });
  list = list.map(SG_CAL_EV).filter(Boolean); if (list.length) SG_CAL_ICS(list);
});
