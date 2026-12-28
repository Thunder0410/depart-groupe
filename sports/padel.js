/* ---------- Padel : recherche de joueurs pour compléter une partie à 4 (niveaux 1 à 5) ---------- */
SPORTS.padel = {tag:"Padel", k:0, unit:"level", name:{fr:"Padel",nl:"Padel",en:"Padel",de:"Padel"}};
function PADEL_MISS(n, m, lang){
  var x = m - n;
  if (x <= 0) return {fr:"Partie complète",nl:"Match volzet",en:"Match full",de:"Spiel voll"}[lang];
  return {fr:"Cherche "+x+" joueur"+(x>1?"s":""), nl:"Zoekt "+x+" speler"+(x>1?"s":""), en:"Looking for "+x+" player"+(x>1?"s":""), de:"Sucht "+x+" Spieler"}[lang] + " · " + n + "/" + m;
}
SPORT_TXT.padel = {
  fr:{heroTitle:"Il te manque des joueurs ?", heroText:"Publie ta partie : jour, heure, club et niveau. On te trouve les 1, 2 ou 3 joueurs qui manquent, sans passer par un groupe WhatsApp.",
    bike:"Type de partie", veloLab:"Type", bikesTitle:"Tes parties", pace:"Niveau",
    bikes:{route:"Partie amicale",gravel:"Partie compétitive",vtt:"Américaine",vae:"Initiation"},
    facts:["RDV","Durée","niveau","terrain n°"], tiles:["parties","sets gagnés","terrains","h sur le terrain","niveau moyen","joueurs croisés"],
    riders:function(n,m){return PADEL_MISS(n,m,"fr")},
    rules:function(d){return ["On réserve le terrain et on partage le prix à quatre.","Niveau annoncé respecté : la partie reste équilibrée.","Début "+d+" précis, 10 min après le RDV à l'accueil du club.","Chaussures de padel, et chacun amène des balles neuves à tour de rôle."]},
    paceHint:["Initiation, on découvre les règles.","Intermédiaire, échanges réguliers.","Confirmé, on joue avec les vitres.","Avancé, niveau tournoi."], paceChip:["Initiation","Intermédiaire","Confirmé","Avancé"],
    groupTargets:function(a,b,m){return "Niveaux des joueurs : "+a+" à "+b+" km/h"}},
  nl:{heroTitle:"Mis je nog spelers?", heroText:"Plaats je match: dag, uur, club en niveau. We vinden de 1, 2 of 3 spelers die ontbreken, zonder WhatsApp-groep.",
    bike:"Soort match", veloLab:"Soort", bikesTitle:"Jouw matchen", pace:"Niveau",
    bikes:{route:"Vriendschappelijk",gravel:"Competitief",vtt:"Americano",vae:"Initiatie"},
    facts:["Verzamel","Duur","niveau","terrein nr."], tiles:["matchen","sets gewonnen","terreinen","uur op het terrein","gemiddeld niveau","spelers ontmoet"],
    riders:function(n,m){return PADEL_MISS(n,m,"nl")},
    rules:function(d){return ["We reserveren het terrein en delen de prijs door vier.","Aangekondigd niveau respecteren: de match blijft evenwichtig.","Start stipt om "+d+", 10 min na het verzamelen aan het onthaal van de club.","Padelschoenen, en om beurten nieuwe ballen meebrengen."]},
    paceHint:["Initiatie, we leren de regels.","Gemiddeld, regelmatige rally's.","Gevorderd, we spelen met de wanden.","Expert, toernooiniveau."], paceChip:["Initiatie","Gemiddeld","Gevorderd","Expert"],
    groupTargets:function(a,b,m){return "Niveaus van de spelers: "+a+" tot "+b+" km/u"}},
  en:{heroTitle:"Missing players?", heroText:"Post your match: day, time, club and level. We find the 1, 2 or 3 players you're missing, no WhatsApp group needed.",
    bike:"Match type", veloLab:"Type", bikesTitle:"Your matches", pace:"Level",
    bikes:{route:"Friendly",gravel:"Competitive",vtt:"Americano",vae:"Beginners"},
    facts:["Meet","Length","level","court no."], tiles:["matches","sets won","courts","hours on court","average level","players met"],
    riders:function(n,m){return PADEL_MISS(n,m,"en")},
    rules:function(d){return ["We book the court and split the price four ways.","Stick to the announced level: the match stays balanced.","Start sharp at "+d+", 10 min after meeting at the club's reception.","Padel shoes, and we take turns bringing new balls."]},
    paceHint:["Beginners, learning the rules.","Intermediate, steady rallies.","Experienced, playing off the glass.","Advanced, tournament level."], paceChip:["Beginners","Intermediate","Experienced","Advanced"],
    groupTargets:function(a,b,m){return "Players' levels: "+a+" to "+b+" km/h"}},
  de:{heroTitle:"Fehlen dir Mitspieler?", heroText:"Veröffentliche dein Spiel: Tag, Uhrzeit, Club und Stufe. Wir finden die 1, 2 oder 3 fehlenden Spieler, ganz ohne WhatsApp-Gruppe.",
    bike:"Spielart", veloLab:"Art", bikesTitle:"Deine Spiele", pace:"Stufe",
    bikes:{route:"Freundschaftsspiel",gravel:"Wettkampf",vtt:"Americano",vae:"Einsteiger"},
    facts:["Treff","Dauer","Stufe","Platz Nr."], tiles:["Spiele","Sätze gewonnen","Plätze","Std. auf dem Platz","Ø Stufe","Spieler getroffen"],
    riders:function(n,m){return PADEL_MISS(n,m,"de")},
    rules:function(d){return ["Wir buchen den Platz und teilen den Preis durch vier.","Angekündigte Stufe einhalten: Das Spiel bleibt ausgeglichen.","Start pünktlich um "+d+", 10 Min. nach dem Treffen am Empfang des Clubs.","Padelschuhe, und abwechselnd bringt jemand neue Bälle mit."]},
    paceHint:["Einsteiger, wir lernen die Regeln.","Mittel, regelmäßige Ballwechsel.","Fortgeschritten, wir spielen über die Wände.","Erfahren, Turnierniveau."], paceChip:["Einsteiger","Mittel","Fortgeschritten","Erfahren"],
    groupTargets:function(a,b,m){return "Stufen der Spieler: "+a+" bis "+b+" km/h"}}
};
SPORT_LEX.padel = {
  fr:[/* 16/12/2026 : phrases du vélo restées dans le padel (audit) */["Des départs qui existent depuis des années, sans organisateur","Des rendez-vous qui existent depuis des années, sans organisateur"],["sur l'allure ou le parcours","sur le niveau"],["sous sa propre responsabilité et doit respecter le code de la route","sous sa propre responsabilité"],["depuis la page d'un groupe","depuis la page d'une partie"],["Rejoins le groupe pour écrire aux autres","Rejoins la partie pour écrire aux autres"],["maillot rouge, vélo gris","t-shirt rouge, raquette noire"],["qu'on te reconnaisse au départ","qu'on te reconnaisse au club"],["Cyclo-club Les Mosans","Padel Club mosan"],["Les allures des cyclos","Les niveaux des joueurs"],["vises plus vite","vises plus haut"],["m de dénivelé","terrains"],["en selle","sur le terrain"],["Vitesses cibles","Niveaux visés"],["vitesses cibles","niveaux visés"],["Vitesse cible","Niveau visé"],["vitesse cible","niveau visé"],["la même allure","le même niveau"],["même allure","même niveau"],["cette allure","ce niveau"],["ton allure","ton niveau"],["leur allure","leur niveau"],["l'allure","le niveau"],["allures","niveaux"],["allure","niveau"],["Allure","Niveau"],["cyclistes","joueurs"],["cycliste","joueur"],["cyclos","joueurs"],["cyclo","joueur"],["Roule","Joue"],["roulage","jeu"],["roulent","jouent"],["roulez","jouez"],["roulons","jouons"],["rouler","jouer"],["roulés","joués"],["roulé","joué"],["roulant","jouant"],["roules","joues"],["roule","joue"],["vélos","parties"],["vélo","partie"],["peloton","groupe"],["crevaisons","blessures"],["crevaison","blessure"],["sorties","parties"],["sortie","partie"]],
  nl:[/* 16/12/2026 : phrases du vélo restées dans le padel (audit) */["Vertrekken die al jaren bestaan, zonder organisator","Afspraken die al jaren bestaan, zonder organisator"],["noch over tempo of parcours","noch over het niveau"],["op eigen verantwoordelijkheid en moet de verkeersregels volgen","op eigen verantwoordelijkheid"],["vanaf de pagina van een groep","vanaf de pagina van een match"],["Rijd mee om de anderen te schrijven","Speel mee om de anderen te schrijven"],["rood shirt, grijze fiets","rood shirt, zwart racket"],["herkennen bij het vertrek","herkennen in de club"],["Cyclo-club Les Mosans","Padelclub Maasvallei"],["Hoe snel fietsers rijden","Op welk niveau spelers spelen"],["uur op de fiets","uur op het terrein"],["hoogtemeters","terreinen"],["doelsnelheden","niveaus"],["doelsnelheid","niveau"],["tempo","niveau"],["fietsmaten","medespelers"],["Fietsbeheersing","Techniek"],["wielrenners","spelers"],["fietsers","spelers"],["fietser","speler"],["fietsen","spelen"],["fiets","soort"],["Clubrit","Clubmatch"],["groepsritten","groepsmatchen"],["vriendenkringritten","vriendenmatchen"],["ritten","matchen"],["rit","match"],["rijden","spelen"],["rijdt","speelt"],["rijd","speel"],["reed","speelde"],["peloton","groep"],["lekke banden","blessures"],["lekke band","blessure"]],
  en:[/* 16/12/2026 : phrases du vélo restées dans le padel (audit) */["Departures that have existed for years, with no organiser","Meetups that have existed for years, with no organiser"],["nor about pace or route","nor about the level"],["at their own risk and must follow the highway code","at their own risk"],["from a group's page","from a match's page"],["Join the group to message the others","Join the match to message the others"],["red jersey, grey bike","red T-shirt, black racket"],["recognise you at the start","recognise you at the club"],["Cyclo-club Les Mosans","Meuse Padel Club"],["How fast riders ride","Who plays at what level"],["aim for that speed","aim for that level"],["aim faster than","aim higher than"],["Bike handling","Technique"],["m climbed","courts"],["target speeds","target levels"],["target speed","target level"],["pace","level"],["cyclists","players"],["cyclist","player"],["cycling","padel"],["riders","players"],["rider","player"],["riding","playing"],["ridden","played"],["rides","matches"],["ride","match"],["rode","played"],["bike type","match type"],["bikes","match types"],["bike","match"],["bunch","group"],["peloton","group"],["punctures","injuries"],["puncture","injury"]],
  de:[/* 16/12/2026 : phrases du vélo restées dans le padel (audit) */["Starts, die es seit Jahren gibt, ohne Organisator","Treffs, die es seit Jahren gibt, ohne Organisator"],["noch zu Tempo oder Strecke","noch zur Stufe"],["auf eigene Verantwortung und muss die Verkehrsregeln einhalten","auf eigene Verantwortung"],["auf der Seite einer Gruppe","auf der Seite eines Spiels"],["Tritt der Gruppe bei, um den anderen zu schreiben","Spiel mit, um den anderen zu schreiben"],["rotes Trikot, graues Rad","rotes T-Shirt, schwarzer Schläger"],["am Start erkennt","im Club erkennt"],["Cyclo-club Les Mosans","Padelclub Maastal"],["Wie schnell Radfahrer fahren","Wer auf welcher Stufe spielt"],["Fahrtechnik","Technik"],["Zielgeschwindigkeit","Zielstufe"],["Zieltempo","Zielstufe"],["Tempo","Stufe"],["im Sattel","auf dem Platz"],["Höhenmeter","Plätze"],["Radfahrern","Spielern"],["Radfahrer","Spieler"],["Radfahren","Padel"],["Radlern","Spielern"],["Radler","Spieler"],["Fahrern","Spielern"],["Fahrer","Spieler"],["Vereinsausfahrt","Vereinsspiel"],["Gruppenausfahrten","Gruppenspiele"],["Freundeskreisausfahrten","Freundeskreis-Spiele"],["Mitfahrer","Mitspieler"],["mitfahren","mitspielen"],["gefahren","gespielt"],["Ausfahrten","Spiele"],["Ausfahrt","Spiel"],["Fahrradtyp","Spielart"],["Radtyp","Spielart"],["Räder","Spielarten"],["Fahrt","Spiel"],["fahren","spielen"],["fährst","spielst"],["fährt","spielt"],["fahre","spiele"],["Rad","Spielart"],["im Feld","in der Gruppe"]]
};
SPORT_DATA.padel = {
  demande:{duree:1.5, heure:"10:30", max:4},
  pace:{N:3870, velo:{route:[24,4,.55],gravel:[28,3.5,.25],vtt:[25,3,.12],vae:[18,3,.08]}},
  saison:{sorties:41, km:0, deniv:41, heures:62, allure:25.6, croises:46,
    mois:[["2026-03",14,3],["2026-04",18,4],["2026-05",20,5],["2026-06",22,6],["2026-07",16,4],["2026-08",15,3],["2026-09",24,5],["2026-10",28,6],["2026-11",29,5]],
    records:[{v:"6-1 6-2",g:"Partie du vendredi à Kain",d:"2026-10-02"},{v:"11 parties",g:"Mois d'octobre",d:"2026-10-31"},{v:"30 km/h",g:"Américaine du Padel Club mosan",d:"2026-06-21"},{streak:9}],
    velos:[["route",26],["gravel",10],["vtt",5]]},
  strava:{sorties:58, km:0, deniv:0},
  trustRide:"Partie du vendredi à Kain",
  lieux:{namur:{rdv:"Padel Club de Jambes, accueil",adr:"5100 Jambes (Namur)"},bxl:{rdv:"Padel Ixelles, accueil",adr:"1050 Ixelles"},wavre:{rdv:"Padel Club de Wavre, accueil",adr:"1300 Wavre"},lln:{rdv:"Centre sportif du Blocry, terrains de padel",adr:"1348 Louvain-la-Neuve"},liege:{rdv:"Padel Liège Guillemins, accueil",adr:"4000 Liège"},spa:{rdv:"Padel du lac, accueil",adr:"4900 Spa"},gand:{rdv:"Padel Gent-Zuid, onthaal",adr:"9000 Gent"},tournai:{rdv:"Padel Club de Kain, accueil",adr:"7540 Kain (Tournai)"},oudenaarde:{rdv:"Padel Oudenaarde, onthaal",adr:"9700 Oudenaarde"}},
  groupes:[
  {id:"g1", nom:"Partie amicale à Jambes", lieu:"namur", jour:"dim6", heure:"10:30", duree:1.5, allure:26, max:4, velo:"route", deniv:2, temp:"18 °C",
   membres:[["Sophie","L.",27,42],["Karim","B.",26,18]],
   msgs:[["Karim","Terrain 2 réservé, 10 € chacun."],["Sophie","J'amène un tube de balles neuves."]]},
  {id:"g2", nom:"Initiation du dimanche", lieu:"namur", jour:"dim6", heure:"10:30", duree:1.5, allure:19, max:4, velo:"vae", deniv:4, temp:"18 °C", org:{type:"club",name:"Padel Club mosan",verified:true,open:true},
   membres:[["Marc","F.",19,60]],
   msgs:[["Marc","Raquettes prêtées par le club pour les débutants."]]},
  {id:"g3", nom:"Américaine du Padel Club mosan", lieu:"namur", jour:"dim6", heure:"08:30", duree:1.5, allure:28, max:8, velo:"vtt", deniv:1, temp:"18 °C", org:{type:"club",name:"Padel Club mosan",verified:true,open:true},
   membres:[["Lucas","P.",28,14],["Amélie","G.",27,9],["Bart","S.",29,40],["Youssef","A.",28,6],["Chloé","T.",27,3]],
   msgs:[["Bart","On tourne toutes les 20 minutes, 2 terrains."]]},
  {id:"g4", nom:"Partie du vendredi à Kain", lieu:"tournai", jour:"ven4", heure:"15:00", duree:1.5, allure:25, max:4, velo:"route", deniv:3, temp:"18 °C",
   membres:[["Dylan","V.",25,70],["Julie","M.",26,22]],
   msgs:[["Dylan","On cherche encore 2 joueurs de niveau 3, terrain 3."]]},
  {id:"g5", nom:"Early Padel Ixelles", lieu:"bxl", jour:"sam5", heure:"08:30", duree:1.5, allure:27, max:4, velo:"gravel", deniv:1, temp:"18 °C",
   membres:[["Wout","D.",28,80],["Sarah","B.",26,19],["Mehdi","Z.",27,26]],
   msgs:[["Sarah","One more player and we're on!"]]},
  {id:"g6", nom:"Zaterdagmatch Oudenaarde", lieu:"oudenaarde", jour:"sam5", heure:"10:30", duree:1.5, allure:25, max:4, velo:"route", deniv:2, temp:"18 °C",
   membres:[["Pieter","V.",27,120]],
   msgs:[["Pieter","Nog 3 spelers gezocht, niveau 3 à 4."]]},
  {id:"g7", nom:"Partie compétitive à Wavre", lieu:"wavre", jour:"dim6", heure:"10:30", duree:1.5, allure:30, max:4, velo:"gravel", deniv:1, temp:"18 °C",
   membres:[["Antoine","J.",30,36],["Sam","V.",29,28],["Hugo","E.",30,12]],
   msgs:[["Antoine","Niveau tournoi, on joue en 2 sets gagnants."]]},
  {id:"g8", nom:"Padel Guillemins", lieu:"liege", jour:"dim6", heure:"10:30", duree:1.5, allure:24, max:4, velo:"route", deniv:2, temp:"18 °C",
   membres:[["Arnaud","T.",24,25],["Sofia","D.",23,8]],
   msgs:[["Sofia","Wir suchen noch zwei Spieler, Stufe 2 bis 3."]]}],
  rdvs:{r1:{ville:"Tournai",spot:"Padel Club de Kain",wd:5,h:"15:00",saison:"all",allure:25},r2:{spot:"Padel du centre sportif",wd:3,h:"19:00",allure:25},r3:{spot:"Padel, créneau du matin",h:"08:00",allure:27},r4:{spot:"Padel Club de Ciney",h:"10:30",allure:24},r5:{spot:"Padel Club de Leuze",wd:4,h:"18:00",allure:26}}
};
SPORT_VOCAB.padel = {
  fr:{singles:["En retard au RDV","Annule au dernier moment","Ne partage pas le prix du terrain","Conteste les points sans raison","Joue dangereusement près du partenaire"],
    pairs:[["Niveau","En dessous de l'annoncé","Au-dessus, déséquilibre la partie"],["Jeu d'équipe","Trop discret","Prend toutes les balles"]],
    crit:["Ponctualité au RDV","Niveau annoncé respecté","Fair-play sur les points","Partage le prix du terrain","Présent comme prévu","Jeu sûr pour le partenaire","Esprit d'équipe"],
    profTitle:"Ton profil de joueur", profAxes:[["Rythme","Posé","Intense"],["Jeu","Défense, fond de court","Attaque, au filet"]],
    safety:["Échauffe-toi avant de jouer, surtout les épaules et les mollets.","Annonce « à moi » ou « à toi » pour éviter les chocs avec ton partenaire.","Porte des chaussures de padel adaptées au revêtement.","Attache la dragonne de ta raquette au poignet.","Vérifie que ton assurance couvre la pratique du padel."],
    nervLab:"Ambiance de la partie", nervDesc:["Pour le plaisir, on ne compte pas toujours les points.","Partie détendue, on compte les points.","Partie disputée, chaque point compte.","Rythme élevé, beaucoup de smashs."],
    ups:{1:["Lire le guide du padel en partie libre (5 min)","+3, une fois"],2:["Jouer avec un Pilier qui te parraine","+2"]},
    mods:["Prix du terrain partagé","Équipes mélangées à chaque set","Balles neuves","Échauffement de 10 min","Raquettes prêtées"],
    tiles:{}, infoText:"Pour la logistique du jour : retard, terrain réservé, désistement."},
  nl:{singles:["Te laat op de afspraak","Zegt op het laatste moment af","Deelt de terreinprijs niet","Betwist punten zonder reden","Speelt gevaarlijk dicht bij de partner"],
    pairs:[["Niveau","Onder het aangekondigde","Erboven, maakt de match onevenwichtig"],["Teamspel","Te terughoudend","Neemt alle ballen"]],
    crit:["Stipt op de afspraak","Respecteert het aangekondigde niveau","Fairplay bij de punten","Deelt de terreinprijs","Aanwezig zoals gepland","Veilig spel voor de partner","Teamgeest"],
    profTitle:"Je spelersprofiel", profAxes:[["Tempo","Rustig","Intens"],["Spel","Verdedigend, achteraan","Aanvallend, aan het net"]],
    safety:["Warm op voor je speelt, vooral schouders en kuiten.","Roep « mijn » of « jouw » om botsingen met je partner te vermijden.","Draag padelschoenen die passen bij de ondergrond.","Maak de polslus van je racket vast.","Controleer of je verzekering padel dekt."],
    nervLab:"Sfeer van de match", nervDesc:["Voor het plezier, we tellen niet altijd.","Ontspannen match, we tellen de punten.","Spannende match, elk punt telt.","Hoog tempo, veel smashes."],
    ups:{1:["De gids over vrije padelmatchen lezen (5 min)","+3, één keer"],2:["Spelen met een Steunpilaar als peter","+2"]},
    mods:["Terreinprijs gedeeld","Teams wisselen per set","Nieuwe ballen","10 min opwarmen","Rackets te leen"],
    tiles:{}, infoText:"Voor de praktische kant: vertraging, gereserveerd terrein, afzegging."},
  en:{singles:["Late at the meetup","Cancels at the last minute","Doesn't share the court fee","Disputes points for no reason","Plays dangerously close to their partner"],
    pairs:[["Level","Below what was announced","Above, unbalances the match"],["Teamwork","Too passive","Takes every ball"]],
    crit:["On time at the meetup","Sticks to the announced level","Fair play on points","Shares the court fee","Shows up as planned","Safe play for the partner","Team spirit"],
    profTitle:"Your player profile", profAxes:[["Rhythm","Steady","Intense"],["Game","Defence, back court","Attack, at the net"]],
    safety:["Warm up before playing, especially shoulders and calves.","Call « mine » or « yours » to avoid collisions with your partner.","Wear padel shoes suited to the surface.","Fasten your racket's wrist strap.","Check that your insurance covers padel."],
    nervLab:"Match mood", nervDesc:["Just for fun, we don't always keep score.","Relaxed match, we keep score.","Close match, every point counts.","High pace, lots of smashes."],
    ups:{1:["Read the open-match padel guide (5 min)","+3, once"],2:["Play with a Pillar who sponsors you","+2"]},
    mods:["Court fee shared","Teams mixed every set","New balls","10 min warm-up","Rackets on loan"],
    tiles:{}, infoText:"For the day's logistics: running late, booked court, dropouts."},
  de:{singles:["Zu spät am Treffpunkt","Sagt in letzter Minute ab","Teilt die Platzmiete nicht","Bestreitet Punkte ohne Grund","Spielt gefährlich nah am Partner"],
    pairs:[["Stufe","Unter der angekündigten","Darüber, macht das Spiel unausgeglichen"],["Teamspiel","Zu zurückhaltend","Nimmt jeden Ball"]],
    crit:["Pünktlich am Treffpunkt","Hält die angekündigte Stufe ein","Fairplay bei den Punkten","Teilt die Platzmiete","Erscheint wie geplant","Sicheres Spiel für den Partner","Teamgeist"],
    profTitle:"Dein Spielerprofil", profAxes:[["Rhythmus","Ruhig","Intensiv"],["Spiel","Defensiv, hinten","Offensiv, am Netz"]],
    safety:["Wärm dich vor dem Spiel auf, besonders Schultern und Waden.","Ruf « meiner » oder « deiner », um Zusammenstöße mit dem Partner zu vermeiden.","Trag Padelschuhe, die zum Belag passen.","Befestige die Handschlaufe deines Schlägers.","Prüfe, ob deine Versicherung Padel abdeckt."],
    nervLab:"Stimmung im Spiel", nervDesc:["Nur zum Spaß, wir zählen nicht immer.","Entspanntes Spiel, wir zählen die Punkte.","Umkämpftes Spiel, jeder Punkt zählt.","Hohes Tempo, viele Smashes."],
    ups:{1:["Den Leitfaden für offene Padelspiele lesen (5 Min.)","+3, einmalig"],2:["Mit einer Stütze als Pate spielen","+2"]},
    mods:["Platzmiete geteilt","Teams wechseln jeden Satz","Neue Bälle","10 Min. Aufwärmen","Leihschläger"],
    tiles:{}, infoText:"Für die Organisation am Tag: Verspätung, gebuchter Platz, Absagen."}
};

/* ---------- Padel : niveaux wallons 100 à 1000 (Piet, 08/12/2026 ; 1000 ajouté le 09/12) au lieu de P50 à P1000 ----------
   En Wallonie et à Bruxelles, on parle de MD (messieurs), WD (dames) ou MX (mixte) suivi du niveau : 100, 150, 200, 300,
   400, 500, 700 ou, plus rarement, 1000 (« P500 » est la notation française). Le site compare seulement le niveau ; la série (MD, WD, MX) reste
   une information du profil, jamais un filtre (on ne demande pas le sexe des membres).
   Échelle interne du site (celle des allures) : chaque niveau a une valeur, la recherche compare ces valeurs. */
var PADEL_CATS = [["100",16],["150",19],["200",22],["300",25],["400",28],["500",31],["700",34],["1000",35]];
var PADEL_SERIES = ["MD","WD","MX"];
/* Anciennes valeurs (P50 à P1000, avant le 08/12/2026) : ramenées au niveau le plus proche */
var PADEL_OLD = {P25:"100",P50:"100",P100:"100",P200:"200",P300:"300",P400:"400",P500:"500",P700:"700",P1000:"1000"};
function PADEL_NORM(cat){ cat = String(cat == null ? "" : cat).trim(); return PADEL_OLD[cat] || cat.replace(/^(MD|WD|MX)\s*/i, ""); }
function PADEL_CAT(v){ v = +v; var best = PADEL_CATS[0]; PADEL_CATS.forEach(function(c){ if (Math.abs(c[1] - v) < Math.abs(best[1] - v)) best = c; }); return best[0]; }
function PADEL_VAL(cat){ cat = PADEL_NORM(cat); var c = PADEL_CATS.filter(function(x){ return x[0] === cat; })[0]; return c ? c[1] : null; }
/* Les niveaux 100 à 1000 sont belges. Ailleurs (région du profil, sinon ville cherchée), on montre une échelle simple de 1 à 8,
   du premier échange au niveau national. La valeur enregistrée ne change pas : un Belge et un Lillois se comparent sans conversion. */
function PADEL_BE(){ var a = typeof SG_LOGGED === "function" && SG_LOGGED() ? SG_LOAD() : null, L = (a && LIEUX[a.region]) || LIEUX[demande.lieu]; return !L || !L.pays || L.pays === "BE"; }
function PADEL_RANK(cat){ cat = PADEL_NORM(cat); for (var i = 0; i < PADEL_CATS.length; i++) if (PADEL_CATS[i][0] === cat) return i + 1; return 0; }
function PADEL_SHOW(cat){ var n = PADEL_NORM(cat); return PADEL_BE() || !PADEL_RANK(n) ? n : PADEL_RANK(n) + "/8"; }
var PADEL_WORLD = {fr:"Échelle de 1 (je découvre le padel) à 8 (niveau national).", nl:"Schaal van 1 (ik ontdek padel) tot 8 (nationaal niveau).", en:"Scale from 1 (new to padel) to 8 (national level).", de:"Skala von 1 (ich entdecke Padel) bis 8 (nationales Niveau)."};
if (SPORT_KEY === "padel") {
  LEVEL_WORD = {fr:"niveau", nl:"niveau", en:"level", de:"Stufe"};
  SPORT_LEVEL = function(v){ return PADEL_BE() ? PADEL_CAT(v) : PADEL_RANK(PADEL_CAT(v)); };
  SPORT_NUM = function(v){ return PADEL_SHOW(PADEL_CAT(v)); };
  SPORT_DELTA = function(){ return {fr:"1 niveau", nl:"1 niveau", en:"1 level", de:"1 Stufe"}[LANG] || "1 niveau"; };
  var _padelFix = SPORT_FIX;
  SPORT_FIX = function(s){ var t = _padelFix(s); return t ? t.replace(/\b(100|150|200|300|400|500|700|1000)\/5\b/g, "$1").replace(PADEL_BE() ? /^\b$/ : /\b([1-8])\/5\b/g, "$1/8")
    .replace(/\b(niveau|level|Stufe)\s(100|150|200|300|400|500|700|1000)\b/g, "$2").replace(/\bTa niveau visé habituelle\b/g, "Ton niveau visé habituel").replace(/\bTa niveau\b/g, "Ton niveau") : t; };
}
