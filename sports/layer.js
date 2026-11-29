/* ===== Couche sport (injectée par sports/build.py, ne pas modifier dans index.html) =====
   Un seul code de démo, trois sites : vélo, course à pied, randonnée.
   - SPORT_BUILD (ajouté par build.py) : mode "pages" (un dossier par sport) ou "single" (un fichier, bascule par rechargement), sport par défaut, nom de marque, liens.
   - Les allures restent stockées sur l'échelle « vélo » de la démo (12 à 38) ; chaque sport les convertit à l'affichage.
   - Les textes de la démo sont adaptés à la volée (lexique par langue) pour que les ajouts de la démo vélo suivent automatiquement. */
var SPORT_KEY = (function(){
  var k = SPORT_BUILD.sport;
  if (SPORT_BUILD.mode === "single") { try { var s = localStorage.getItem("ronde-sport"); if (s && SPORT_BUILD.links[s] !== undefined) k = s; } catch(e) {} }
  return k;
})();
document.documentElement.setAttribute("data-sport", SPORT_KEY);

var SPORTS = {
  velo:   {tag:"Bike", k:1,    unit:"kmh",   name:{fr:"Vélo",nl:"Fietsen",en:"Cycling",de:"Radfahren"}},
  course: {tag:"Run",  k:0.42, unit:"minkm", name:{fr:"Course à pied",nl:"Lopen",en:"Running",de:"Laufen"}},
  rando:  {tag:"Hike", k:0.17, unit:"kmh",   name:{fr:"Rando",nl:"Wandelen",en:"Hiking",de:"Wandern"}}
};
var SP = SPORTS[SPORT_KEY];

/* Conversions d'allure */
function SPORT_KMH(v){ return v * SP.k; }
function SPORT_NUM(v){
  v = +v; if (SPORT_KEY === "velo") return v;
  if (SP.unit === "minkm") { var s = Math.round(3600 / (v * SP.k)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  return fmtN(v * SP.k, 1);
}
function SPORT_DELTA(v){ /* écart de ±1 « unité vélo » */
  if (SP.unit === "minkm") return Math.round(v * 12) + " s/km";
  return fmtN(v * SP.k, 1) + " km/h";
}
function SPORT_UNIT(){ return SP.unit === "minkm" ? "min/km" : (LANG === "nl" ? "km/u" : "km/h"); }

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

/* ---------- Application des données et textes ---------- */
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
function SPORT_SPEED(n){ var v = parseFloat(String(n).replace(",", ".")); return v <= 3 ? SPORT_DELTA(v) : SPORT_NUM(v) + " " + SPORT_UNIT(); }
function SPORT_FIX(s){
  if (!s) return s;
  var t = s.replace(/Départ groupé/g, SPORT_BUILD.brand);
  if (SPORT_KEY === "velo") return t;
  t = t.replace(RX_RANGE, function(_, a, sep, b){ return SPORT_NUM(parseFloat(a.replace(",", "."))) + sep + SPORT_SPEED(b); })
       .replace(RX_ONE, function(_, a){ return SPORT_SPEED(a); });
  if (SP.unit === "minkm") t = t.replace(/km\/[hu]/g, "min/km");
  var L = SPORT_RX[LANG]; if (L) t = t.replace(L.rx, function(m){ return L.map[m] || m; });
  return t;
}
(function(){
  var SKIP = {SCRIPT:1, STYLE:1, TEXTAREA:1};
  var ATTRS = ["placeholder", "aria-label", "title"];
  function fixText(n){ var p = n.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest("[data-nofix]"))) return; var t = SPORT_FIX(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
  function fixEl(el){
    ATTRS.forEach(function(a){ var v = el.getAttribute && el.getAttribute(a); if (v) { var t = SPORT_FIX(v); if (t !== v) el.setAttribute(a, t); } });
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
  document.title = SPORT_BUILD.brand + " " + SP.tag + " · " + SP.name[LANG];
  var emb = document.querySelector(".logo .emb"), tg = document.querySelector(".logo .stag");
  if (emb && emb.dataset.s !== SPORT_KEY) { emb.innerHTML = SPORT_EMBLEM[SPORT_KEY]; emb.dataset.s = SPORT_KEY; }
  if (tg) tg.textContent = SP.tag;
  var nav = document.getElementById("sports"); if (!nav) return;
  nav.setAttribute("aria-label", {fr:"Choisir le sport",nl:"Kies je sport",en:"Choose your sport",de:"Sportart wählen"}[LANG]);
  nav.innerHTML = Object.keys(SPORTS).map(function(k){
    return '<a href="' + (SPORT_BUILD.mode === "pages" ? SPORT_BUILD.links[k] : "#") + '" data-sport-go="' + k + '"' + (k === SPORT_KEY ? ' aria-current="true"' : "") + ">" + SPORT_EMBLEM[k] + "<span>" + SPORTS[k].name[LANG] + "</span></a>";
  }).join("");
  if (SPORT_BUILD.mode !== "pages") nav.querySelectorAll("[data-sport-go]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); var k = a.dataset.sportGo; if (k === SPORT_KEY) return;
      try { localStorage.setItem("ronde-sport", k); } catch(_) {}
      location.hash = ""; location.reload(); });
  });
}
var _renderSport = render;
render = function(){ _renderSport.apply(this, arguments); SPORT_SHELL(); };
