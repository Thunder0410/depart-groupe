/* ---------- Avis, critères de confiance, sécurité et ambiance propres à chaque sport ----------
   Fusionné dans SPORT_TXT. Un objet {index: valeur} remplace seulement ces cases d'un tableau. */
var SPORT_VOCAB = {
course: {
  fr:{singles:["En retard au RDV","Imprudent avec les autres usagers","Court à plusieurs de front sur la route","Ne prévient pas des obstacles et des voitures","N'attend pas aux points de regroupement"],
    pairs:[["Allure","En dessous du groupe","Au-dessus, étire le groupe"],["Régularité","À-coups, s'arrête souvent","Accélère sans cesse"]],
    crit:["Ponctualité au RDV","Allure annoncée respectée","Prudence avec les autres usagers","Au plus à deux de front sur la route","Régularité de l'allure","Prévient des obstacles et des voitures","Esprit de groupe"],
    profTitle:"Ton profil de coureur", profAxes:[["Rythme","Posé","Rythmé"],["Terrain","Plat, bitume","Chemins, dénivelé"]],
    safety:["Vêtements clairs ou réfléchissants, lampe frontale dès la tombée de la nuit.","Sur la route, cours face aux voitures et au plus à deux de front.","Annonce les obstacles, les racines et les voitures qui arrivent.","Hydrate-toi et adapte l'allure à la chaleur ou au froid.","Vérifie que ton assurance responsabilité civile couvre la course à pied."],
    nervLab:"Ambiance du groupe", nervDesc:["On papote, footing tranquille, personne ne pousse.","Allure annoncée tenue, quelques relances en côte.","Allure soutenue, ça accélère dans les montées.","Fractionnés improvisés, ça relance souvent.","Ça finit en course. Pour ceux qui aiment souffrir."],
    ups:{1:["Lire le guide de la course en groupe (5 min)","+3, une fois"],2:["Courir avec un Pilier qui te parraine","+2"]},
    mods:["On se regroupe en haut des côtes","Personne n'est lâché","Pause boisson","Fractionné en fin de sortie","Frontale obligatoire"],
    tiles:{3:"h de course"}, infoText:"Pour la logistique du jour : retard, météo, changement de parcours."},
  nl:{singles:["Te laat op de afspraak","Onvoorzichtig met andere weggebruikers","Loopt met meerderen naast elkaar op de weg","Waarschuwt niet voor obstakels en auto's","Wacht niet op de verzamelpunten"],
    pairs:[["Tempo","Trager dan de groep","Sneller, trekt de groep uiteen"],["Regelmaat","Met horten en stoten","Versnelt voortdurend"]],
    crit:["Stipt op de afspraak","Houdt het aangekondigde tempo","Voorzichtig met andere weggebruikers","Hoogstens met twee naast elkaar op de weg","Regelmatig tempo","Waarschuwt voor obstakels en auto's","Groepsgeest"],
    profTitle:"Je loopprofiel", profAxes:[["Tempo","Rustig","Pittig"],["Terrein","Vlak, asfalt","Paden, hoogtemeters"]],
    safety:["Lichte of reflecterende kledij, hoofdlamp zodra het donker wordt.","Loop op de weg tegen het verkeer in en hoogstens met twee naast elkaar.","Waarschuw voor obstakels, wortels en naderende auto's.","Drink voldoende en pas je tempo aan bij hitte of kou.","Controleer of je verzekering burgerlijke aansprakelijkheid lopen dekt."],
    nervLab:"Sfeer in de groep", nervDesc:["We babbelen, rustige duurloop, niemand duwt.","Aangekondigd tempo, af en toe versnellen bergop.","Stevig tempo, het gaat sneller bergop.","Geïmproviseerde intervallen, vaak versnellingen.","Het eindigt in een wedstrijd. Voor wie graag afziet."],
    ups:{1:["De gids over lopen in groep lezen (5 min)","+3, één keer"],2:["Lopen met een Steunpilaar als peter","+2"]},
    mods:["We wachten boven op de hellingen","Niemand wordt gelost","Drankpauze","Intervallen op het einde","Hoofdlamp verplicht"],
    tiles:{3:"uur gelopen"}, infoText:"Voor de praktische kant: vertraging, weer, ander parcours."},
  en:{singles:["Late at the meetup","Careless with other road users","Runs several abreast on the road","Doesn't warn about hazards and cars","Doesn't wait at regroup points"],
    pairs:[["Pace","Slower than the group","Faster, strings the group out"],["Steadiness","Stop-start","Keeps surging"]],
    crit:["On time at the meetup","Sticks to the announced pace","Care with other road users","No more than two abreast on the road","Steady pace","Warns about hazards and cars","Group spirit"],
    profTitle:"Your running profile", profAxes:[["Rhythm","Steady","Punchy"],["Terrain","Flat, tarmac","Trails, climbs"]],
    safety:["Bright or reflective clothing, and a head torch once it gets dark.","On the road, run facing traffic and no more than two abreast.","Call out hazards, roots and oncoming cars.","Drink enough and adapt your pace to heat or cold.","Check that your liability insurance covers running."],
    nervLab:"Group mood", nervDesc:["Chatting, easy jog, nobody pushes.","Announced pace held, a few surges on hills.","Solid pace, it speeds up on the climbs.","Impromptu intervals, frequent surges.","It ends in a race. For those who like to suffer."],
    ups:{1:["Read the group running guide (5 min)","+3, once"],2:["Run with a Pillar who sponsors you","+2"]},
    mods:["We regroup at the top of hills","Nobody gets dropped","Drinks stop","Intervals at the end","Head torch required"],
    tiles:{3:"hours running"}, infoText:"For the day's logistics: running late, weather, route change."},
  de:{singles:["Zu spät am Treffpunkt","Unvorsichtig mit anderen Verkehrsteilnehmern","Läuft zu mehreren nebeneinander auf der Straße","Warnt nicht vor Hindernissen und Autos","Wartet nicht an den Sammelpunkten"],
    pairs:[["Tempo","Langsamer als die Gruppe","Schneller, zieht die Gruppe auseinander"],["Gleichmäßigkeit","Stop-and-go","Zieht ständig an"]],
    crit:["Pünktlich am Treffpunkt","Hält das angekündigte Tempo","Rücksicht auf andere Verkehrsteilnehmer","Höchstens zu zweit nebeneinander auf der Straße","Gleichmäßiges Tempo","Warnt vor Hindernissen und Autos","Gruppengeist"],
    profTitle:"Dein Laufprofil", profAxes:[["Rhythmus","Ruhig","Zügig"],["Gelände","Flach, Asphalt","Trails, Höhenmeter"]],
    safety:["Helle oder reflektierende Kleidung, Stirnlampe bei Dunkelheit.","Auf der Straße dem Verkehr entgegen und höchstens zu zweit nebeneinander laufen.","Hindernisse, Wurzeln und entgegenkommende Autos ansagen.","Genug trinken und das Tempo an Hitze oder Kälte anpassen.","Prüfe, ob deine Haftpflichtversicherung das Laufen abdeckt."],
    nervLab:"Stimmung in der Gruppe", nervDesc:["Wir plaudern, lockerer Dauerlauf, niemand drängt.","Angekündigtes Tempo, ein paar Tempowechsel am Berg.","Zügiges Tempo, bergauf wird es schneller.","Spontane Intervalle, häufige Tempowechsel.","Es endet im Wettkampf. Für alle, die gern leiden."],
    ups:{1:["Den Leitfaden zum Laufen in der Gruppe lesen (5 Min.)","+3, einmalig"],2:["Mit einer Stütze als Pate laufen","+2"]},
    mods:["Wir sammeln uns oben am Anstieg","Niemand wird abgehängt","Trinkpause","Intervalle am Ende","Stirnlampe Pflicht"],
    tiles:{3:"Std. gelaufen"}, infoText:"Für die Organisation am Tag: Verspätung, Wetter, Streckenänderung."}
},
rando: {
  fr:{singles:["En retard au RDV","Imprudent en bord de route","Sort des sentiers, ne respecte pas la nature","Ne prévient pas des passages délicats","N'attend pas aux points de regroupement"],
    pairs:[["Rythme de marche","Trop lent pour le groupe","Trop rapide, étire le groupe"],["Pauses","Trop nombreuses","Trop rares"]],
    crit:["Ponctualité au RDV","Rythme annoncé respecté","Prudence en bord de route","Respect des sentiers et de la nature","Équipement adapté","Prévient des passages délicats","Esprit de groupe"],
    profTitle:"Ton profil de randonneur", profAxes:[["Rythme","Contemplatif","Sportif"],["Terrain","Chemins faciles","Sentiers techniques"]],
    safety:["Chaussures de marche, couche imperméable et vêtements visibles en bord de route.","Reste sur les sentiers balisés, respecte les propriétés privées et la faune.","Emporte de l'eau, un en-cas, une trousse de secours et un téléphone chargé.","Vérifie la météo et les dates de chasse avant de partir.","Vérifie que ton assurance responsabilité civile couvre la randonnée."],
    nervLab:"Ambiance du groupe", nervDesc:["Balade, pauses photo, on prend le temps.","Rythme régulier, une pause par heure.","Bon rythme, pauses courtes.","Sportif, peu de pauses, ça grimpe.","On avale le dénivelé. Pour les jambes affûtées."],
    ups:{1:["Lire le guide de la randonnée en groupe (5 min)","+3, une fois"],2:["Marcher avec un Pilier qui te parraine","+2"]},
    mods:["On se regroupe à chaque carrefour","Personne n'est lâché","Pique-nique","Pauses photo","Bâtons conseillés"],
    tiles:{3:"h de marche"}, infoText:"Pour la logistique du jour : retard, météo, covoiturage."},
  nl:{singles:["Te laat op de afspraak","Onvoorzichtig langs de weg","Verlaat de paden, respecteert de natuur niet","Waarschuwt niet voor lastige passages","Wacht niet op de verzamelpunten"],
    pairs:[["Wandeltempo","Te traag voor de groep","Te snel, trekt de groep uiteen"],["Pauzes","Te veel","Te weinig"]],
    crit:["Stipt op de afspraak","Houdt het aangekondigde tempo","Voorzichtig langs de weg","Respect voor paden en natuur","Gepaste uitrusting","Waarschuwt voor lastige passages","Groepsgeest"],
    profTitle:"Je wandelprofiel", profAxes:[["Tempo","Genieten","Sportief"],["Terrein","Makkelijke paden","Technische paden"]],
    safety:["Wandelschoenen, regenjas en zichtbare kledij langs de weg.","Blijf op de bewegwijzerde paden, respecteer privéterrein en dieren.","Neem water, een tussendoortje, een EHBO-set en een opgeladen telefoon mee.","Controleer het weer en de jachtdata voor vertrek.","Controleer of je verzekering burgerlijke aansprakelijkheid wandelen dekt."],
    nervLab:"Sfeer in de groep", nervDesc:["Rustig, fotostops, we nemen onze tijd.","Regelmatig tempo, een pauze per uur.","Goed tempo, korte pauzes.","Sportief, weinig pauzes, het gaat bergop.","We malen hoogtemeters. Voor getrainde benen."],
    ups:{1:["De gids over wandelen in groep lezen (5 min)","+3, één keer"],2:["Wandelen met een Steunpilaar als peter","+2"]},
    mods:["We wachten aan elk kruispunt","Niemand wordt gelost","Picknick","Fotostops","Wandelstokken aangeraden"],
    tiles:{3:"uur gewandeld"}, infoText:"Voor de praktische kant: vertraging, weer, carpoolen."},
  en:{singles:["Late at the meetup","Careless by the roadside","Leaves the trails, doesn't respect nature","Doesn't warn about tricky sections","Doesn't wait at regroup points"],
    pairs:[["Walking pace","Too slow for the group","Too fast, strings the group out"],["Breaks","Too many","Too few"]],
    crit:["On time at the meetup","Sticks to the announced pace","Care by the roadside","Respect for trails and nature","Suitable gear","Warns about tricky sections","Group spirit"],
    profTitle:"Your hiking profile", profAxes:[["Rhythm","Leisurely","Brisk"],["Terrain","Easy paths","Technical trails"]],
    safety:["Walking shoes, a waterproof layer and visible clothing by the road.","Stay on marked trails, respect private land and wildlife.","Bring water, a snack, a first aid kit and a charged phone.","Check the weather and hunting dates before you set off.","Check that your liability insurance covers hiking."],
    nervLab:"Group mood", nervDesc:["Gentle stroll, photo stops, we take our time.","Steady pace, one break an hour.","Good pace, short breaks.","Brisk, few breaks, plenty of climbing.","We eat up the climbs. For well-trained legs."],
    ups:{1:["Read the group hiking guide (5 min)","+3, once"],2:["Hike with a Pillar who sponsors you","+2"]},
    mods:["We regroup at every junction","Nobody gets dropped","Picnic","Photo stops","Poles recommended"],
    tiles:{3:"hours walking"}, infoText:"For the day's logistics: running late, weather, car sharing."},
  de:{singles:["Zu spät am Treffpunkt","Unvorsichtig am Straßenrand","Verlässt die Wege, respektiert die Natur nicht","Warnt nicht vor schwierigen Passagen","Wartet nicht an den Sammelpunkten"],
    pairs:[["Gehtempo","Zu langsam für die Gruppe","Zu schnell, zieht die Gruppe auseinander"],["Pausen","Zu viele","Zu wenige"]],
    crit:["Pünktlich am Treffpunkt","Hält das angekündigte Tempo","Vorsicht am Straßenrand","Respekt vor Wegen und Natur","Passende Ausrüstung","Warnt vor schwierigen Passagen","Gruppengeist"],
    profTitle:"Dein Wanderprofil", profAxes:[["Rhythmus","Genießer","Sportlich"],["Gelände","Leichte Wege","Technische Pfade"]],
    safety:["Wanderschuhe, Regenjacke und sichtbare Kleidung am Straßenrand.","Bleib auf markierten Wegen, respektiere Privatgrund und Wildtiere.","Nimm Wasser, einen Snack, ein Erste-Hilfe-Set und ein geladenes Handy mit.","Prüfe vor dem Start Wetter und Jagdtermine.","Prüfe, ob deine Haftpflichtversicherung das Wandern abdeckt."],
    nervLab:"Stimmung in der Gruppe", nervDesc:["Gemütlich, Fotopausen, wir lassen uns Zeit.","Gleichmäßiges Tempo, eine Pause pro Stunde.","Gutes Tempo, kurze Pausen.","Sportlich, wenige Pausen, es geht bergauf.","Wir sammeln Höhenmeter. Für trainierte Beine."],
    ups:{1:["Den Leitfaden zum Wandern in der Gruppe lesen (5 Min.)","+3, einmalig"],2:["Mit einer Stütze als Pate wandern","+2"]},
    mods:["Wir sammeln uns an jeder Kreuzung","Niemand wird abgehängt","Picknick","Fotopausen","Stöcke empfohlen"],
    tiles:{3:"Std. gewandert"}, infoText:"Für die Organisation am Tag: Verspätung, Wetter, Fahrgemeinschaft."}
},
natation: {
  fr:{singles:["En retard au RDV","Ne respecte pas le sens de nage dans la ligne","Double sans prévenir","Ne laisse pas passer plus rapide","N'attend pas le groupe entre les séries"],
    pairs:[["Allure dans la ligne","Trop lente","Trop rapide, bouscule"],["Écart avec le nageur devant","Trop grand","Trop collé"]],
    crit:["Ponctualité au RDV","Respect du sens de nage","Dépassements prudents","Laisse passer plus rapide","Régularité de l'allure","Respect du règlement de la piscine","Esprit de groupe"],
    profTitle:"Ton profil de nageur", profAxes:[["Rythme","Endurance","Séries rapides"],["Nage","Brasse et dos","Crawl et papillon"]],
    safety:["Respecte le règlement de la piscine et le sens de nage dans les lignes.","Laisse environ 5 secondes d'écart avec le nageur devant toi.","Pour doubler, touche le pied du nageur et passe au milieu de la ligne.","Bois entre les séries : on transpire aussi dans l'eau.","En eau libre : bouée de signalisation, jamais seul, et seulement dans les zones autorisées."],
    nervLab:"Ambiance de la ligne", nervDesc:["Nage tranquille, on discute entre les longueurs.","Allure régulière, quelques séries.","Séries soutenues, récupération courte.","Gros volume, on enchaîne les séries.","Entraînement de compétiteurs. Pour ceux qui aiment souffrir."],
    ups:{1:["Lire le guide de la nage en ligne (5 min)","+3, une fois"],2:["Nager avec un Pilier qui te parraine","+2"]},
    mods:["Une ligne réservée au groupe","Personne n'est lâché","Échauffement ensemble","Séries organisées","Bonnet obligatoire"],
    tiles:{2:"longueurs",3:"h dans l'eau"}, infoText:"Pour la logistique du jour : retard, ligne réservée, fermeture du bassin."},
  nl:{singles:["Te laat op de afspraak","Respecteert de zwemrichting in de baan niet","Haalt in zonder te waarschuwen","Laat snellere zwemmers niet voor","Wacht niet op de groep tussen de reeksen"],
    pairs:[["Tempo in de baan","Te traag","Te snel, duwt"],["Afstand tot de zwemmer voor je","Te groot","Te dicht"]],
    crit:["Stipt op de afspraak","Respecteert de zwemrichting","Haalt voorzichtig in","Laat snellere zwemmers voor","Regelmatig tempo","Respecteert het zwembadreglement","Groepsgeest"],
    profTitle:"Je zwemprofiel", profAxes:[["Tempo","Uithouding","Snelle reeksen"],["Slag","School- en rugslag","Crawl en vlinderslag"]],
    safety:["Respecteer het zwembadreglement en de zwemrichting in de banen.","Laat ongeveer 5 seconden ruimte met de zwemmer voor je.","Om in te halen tik je op de voet van de zwemmer en zwem je door het midden van de baan.","Drink tussen de reeksen: ook in het water zweet je.","In open water: zwemboei, nooit alleen en enkel in toegelaten zones."],
    nervLab:"Sfeer in de baan", nervDesc:["Rustig zwemmen, we babbelen tussen de lengtes.","Regelmatig tempo, enkele reeksen.","Stevige reeksen, korte recuperatie.","Veel volume, reeks na reeks.","Training op wedstrijdniveau. Voor wie graag afziet."],
    ups:{1:["De gids over zwemmen in de baan lezen (5 min)","+3, één keer"],2:["Zwemmen met een Steunpilaar als peter","+2"]},
    mods:["Een baan voorbehouden voor de groep","Niemand wordt gelost","Samen opwarmen","Georganiseerde reeksen","Badmuts verplicht"],
    tiles:{2:"lengtes",3:"uur in het water"}, infoText:"Voor de praktische kant: vertraging, gereserveerde baan, sluiting van het bad."},
  en:{singles:["Late at the meetup","Ignores the swimming direction in the lane","Overtakes without warning","Doesn't let faster swimmers through","Doesn't wait for the group between sets"],
    pairs:[["Pace in the lane","Too slow","Too fast, crowds others"],["Gap to the swimmer ahead","Too big","Too close"]],
    crit:["On time at the meetup","Follows the swimming direction","Overtakes with care","Lets faster swimmers through","Steady pace","Follows the pool rules","Group spirit"],
    profTitle:"Your swimming profile", profAxes:[["Rhythm","Endurance","Fast sets"],["Stroke","Breaststroke and back","Crawl and fly"]],
    safety:["Follow the pool rules and the swimming direction in the lanes.","Leave about 5 seconds to the swimmer ahead of you.","To overtake, tap the swimmer's foot and pass in the middle of the lane.","Drink between sets: you sweat in the water too.","Open water: tow float, never alone, and only in permitted areas."],
    nervLab:"Lane mood", nervDesc:["Easy swim, chatting between lengths.","Steady pace, a few sets.","Solid sets, short rest.","Big volume, set after set.","Competitive training. For those who like to suffer."],
    ups:{1:["Read the lane swimming guide (5 min)","+3, once"],2:["Swim with a Pillar who sponsors you","+2"]},
    mods:["A lane booked for the group","Nobody gets dropped","Warm-up together","Organised sets","Swim cap required"],
    tiles:{2:"lengths",3:"hours in the water"}, infoText:"For the day's logistics: running late, booked lane, pool closure."},
  de:{singles:["Zu spät am Treffpunkt","Hält die Schwimmrichtung auf der Bahn nicht ein","Überholt ohne Vorwarnung","Lässt Schnellere nicht vorbei","Wartet zwischen den Serien nicht auf die Gruppe"],
    pairs:[["Tempo auf der Bahn","Zu langsam","Zu schnell, drängelt"],["Abstand zum Vordermann","Zu groß","Zu dicht"]],
    crit:["Pünktlich am Treffpunkt","Hält die Schwimmrichtung ein","Überholt vorsichtig","Lässt Schnellere vorbei","Gleichmäßiges Tempo","Hält die Badeordnung ein","Gruppengeist"],
    profTitle:"Dein Schwimmprofil", profAxes:[["Rhythmus","Ausdauer","Schnelle Serien"],["Lage","Brust und Rücken","Kraul und Delfin"]],
    safety:["Halte die Badeordnung und die Schwimmrichtung auf den Bahnen ein.","Lass etwa 5 Sekunden Abstand zum Schwimmer vor dir.","Zum Überholen den Fuß antippen und in der Bahnmitte vorbeischwimmen.","Trink zwischen den Serien: Auch im Wasser schwitzt man.","Im Freiwasser: Schwimmboje, nie allein und nur in erlaubten Bereichen."],
    nervLab:"Stimmung auf der Bahn", nervDesc:["Locker schwimmen, zwischen den Bahnen wird geplaudert.","Gleichmäßiges Tempo, ein paar Serien.","Zügige Serien, kurze Pausen.","Viel Umfang, Serie um Serie.","Wettkampftraining. Für alle, die gern leiden."],
    ups:{1:["Den Leitfaden zum Bahnenschwimmen lesen (5 Min.)","+3, einmalig"],2:["Mit einer Stütze als Pate schwimmen","+2"]},
    mods:["Eine Bahn für die Gruppe reserviert","Niemand wird abgehängt","Gemeinsames Aufwärmen","Geplante Serien","Badekappe Pflicht"],
    tiles:{2:"Bahnen",3:"Std. im Wasser"}, infoText:"Für die Organisation am Tag: Verspätung, reservierte Bahn, Schließung des Beckens."}
},
muscu: {
  fr:{singles:["En retard au RDV","Ne pare pas quand on le lui demande","Ne range pas les charges","Monopolise les machines","N'attend pas son partenaire entre les séries"],
    pairs:[["Charges","Trop prudent","Trop lourd, technique dégradée"],["Rythme des séries","Trop de pauses","Pas assez de récupération"]],
    crit:["Ponctualité au RDV","Technique et sécurité","Pare correctement","Range le matériel","Partage les machines","Respect du règlement de la salle","Esprit d'équipe"],
    profTitle:"Ton profil d'entraînement", profAxes:[["Rythme","Posé","Intense"],["Style","Machines, technique","Charges libres, lourd"]],
    safety:["Échauffe-toi et commence léger avant les charges lourdes.","Demande un pareur pour le développé couché et le squat lourd.","Utilise les sécurités du rack et les colliers sur la barre.","Range les charges et essuie le matériel après usage.","Vérifie que ton assurance couvre la pratique en salle."],
    nervLab:"Ambiance de la séance", nervDesc:["Séance cool, on discute entre les séries.","Programme suivi, rythme régulier.","Séance soutenue, récupération courte.","Gros volume, ça pousse lourd.","Force maximale. Pour ceux qui aiment souffrir."],
    ups:{1:["Lire le guide de la sécurité en salle (5 min)","+3, une fois"],2:["S'entraîner avec un Pilier qui te parraine","+2"]},
    mods:["Échauffement ensemble","Personne n'est laissé seul","Pause shake","Pareur à chaque série lourde","Serviette obligatoire"],
    tiles:{3:"h de séance"}, infoText:"Pour la logistique du jour : retard, salle bondée, changement de programme."},
  nl:{singles:["Te laat op de afspraak","Spot niet wanneer het gevraagd wordt","Ruimt de gewichten niet op","Bezet de toestellen te lang","Wacht niet op zijn partner tussen de sets"],
    pairs:[["Gewichten","Te voorzichtig","Te zwaar, slechte techniek"],["Tempo van de sets","Te veel pauzes","Te weinig rust"]],
    crit:["Stipt op de afspraak","Techniek en veiligheid","Spot correct","Ruimt het materiaal op","Deelt de toestellen","Respecteert het reglement van de zaal","Teamgeest"],
    profTitle:"Je trainingsprofiel", profAxes:[["Tempo","Rustig","Intens"],["Stijl","Toestellen, techniek","Vrije gewichten, zwaar"]],
    safety:["Warm op en begin licht voor de zware gewichten.","Vraag een spotter voor bankdrukken en zware squats.","Gebruik de veiligheidssteunen van het rek en sluitingen op de stang.","Ruim de gewichten op en veeg het toestel af na gebruik.","Controleer of je verzekering trainen in de zaal dekt."],
    nervLab:"Sfeer van de sessie", nervDesc:["Rustige sessie, we babbelen tussen de sets.","Programma volgen, regelmatig tempo.","Stevige sessie, korte rust.","Veel volume, zwaar duwen.","Maximale kracht. Voor wie graag afziet."],
    ups:{1:["De gids over veiligheid in de zaal lezen (5 min)","+3, één keer"],2:["Trainen met een Steunpilaar als peter","+2"]},
    mods:["Samen opwarmen","Niemand blijft alleen","Shakepauze","Spotter bij elke zware set","Handdoek verplicht"],
    tiles:{3:"uur getraind"}, infoText:"Voor de praktische kant: vertraging, volle zaal, ander programma."},
  en:{singles:["Late at the meetup","Doesn't spot when asked","Doesn't put weights away","Hogs the machines","Doesn't wait for their partner between sets"],
    pairs:[["Weights","Too cautious","Too heavy, form breaks down"],["Set rhythm","Too many breaks","Not enough rest"]],
    crit:["On time at the meetup","Form and safety","Spots properly","Puts equipment away","Shares the machines","Follows the gym rules","Team spirit"],
    profTitle:"Your training profile", profAxes:[["Rhythm","Steady","Intense"],["Style","Machines, technique","Free weights, heavy"]],
    safety:["Warm up and start light before heavy lifts.","Ask for a spotter on bench press and heavy squats.","Use the rack safeties and collars on the bar.","Put weights away and wipe equipment after use.","Check that your insurance covers gym training."],
    nervLab:"Session mood", nervDesc:["Easy session, chatting between sets.","Following the plan, steady rhythm.","Solid session, short rest.","Big volume, lifting heavy.","Max strength. For those who like to suffer."],
    ups:{1:["Read the gym safety guide (5 min)","+3, once"],2:["Train with a Pillar who sponsors you","+2"]},
    mods:["Warm-up together","Nobody left alone","Shake break","Spotter on every heavy set","Towel required"],
    tiles:{3:"hours training"}, infoText:"For the day's logistics: running late, busy gym, change of plan."},
  de:{singles:["Zu spät am Treffpunkt","Sichert nicht, wenn man darum bittet","Räumt die Gewichte nicht weg","Blockiert die Geräte","Wartet zwischen den Sätzen nicht auf den Partner"],
    pairs:[["Gewichte","Zu vorsichtig","Zu schwer, Technik leidet"],["Satzrhythmus","Zu viele Pausen","Zu wenig Erholung"]],
    crit:["Pünktlich am Treffpunkt","Technik und Sicherheit","Sichert richtig","Räumt das Material weg","Teilt die Geräte","Hält die Hallenordnung ein","Teamgeist"],
    profTitle:"Dein Trainingsprofil", profAxes:[["Rhythmus","Ruhig","Intensiv"],["Stil","Geräte, Technik","Freie Gewichte, schwer"]],
    safety:["Wärm dich auf und beginne leicht vor schweren Gewichten.","Bitte beim Bankdrücken und schweren Kniebeugen um Sicherung.","Nutze die Sicherheitsablagen im Rack und Verschlüsse an der Stange.","Räum die Gewichte weg und wisch die Geräte nach Gebrauch ab.","Prüfe, ob deine Versicherung das Training im Studio abdeckt."],
    nervLab:"Stimmung im Training", nervDesc:["Lockeres Training, wir plaudern zwischen den Sätzen.","Nach Plan, gleichmäßiger Rhythmus.","Zügiges Training, kurze Pausen.","Viel Volumen, es wird schwer.","Maximalkraft. Für alle, die gern leiden."],
    ups:{1:["Den Leitfaden zur Sicherheit im Studio lesen (5 Min.)","+3, einmalig"],2:["Mit einer Stütze als Pate trainieren","+2"]},
    mods:["Gemeinsames Aufwärmen","Niemand bleibt allein","Shake-Pause","Sicherung bei jedem schweren Satz","Handtuch Pflicht"],
    tiles:{3:"Std. Training"}, infoText:"Für die Organisation am Tag: Verspätung, volles Studio, Planänderung."}
}};

/* Sorties virtuelles : la course passe sur tapis connecté, les autres sports n'en ont pas (voir layer.css) */
var VIRT_COURSE = {
  fr:{types:{virtual:"Course sur tapis"}, whereOpts:["Dehors","Sur tapis"], virtHint:"Sur tapis connecté, d'où tu veux : ni lieu ni météo.", virtTitle:"Sur tapis cette semaine", virtSub:"Les soirs de pluie, on court ensemble sur Zwift, Kinomap…",
    virtRules:function(d){return ["On garde le groupe ensemble : chacun règle son tapis sur l'allure annoncée.","Départ "+d+" dans l'appli, connexion 10 min avant.","Le chat de l'appli sert à se regrouper et à prévenir en cas de souci."]}, virtSame:function(a){return "Sur tapis avec "+a}},
  nl:{types:{virtual:"Loopband"}, whereOpts:["Buiten","Op de loopband"], virtHint:"Op een slimme loopband, waar je maar wilt: geen plaats en geen weer.", virtTitle:"Op de loopband deze week", virtSub:"Op regenavonden lopen we samen op Zwift, Kinomap…",
    virtRules:function(d){return ["We houden de groep samen: iedereen zet de loopband op het aangekondigde tempo.","Start "+d+" in de app, inloggen 10 min vooraf.","De chat van de app dient om te hergroeperen en problemen te melden."]}, virtSame:function(a){return "Op de loopband met "+a}},
  en:{types:{virtual:"Treadmill run"}, whereOpts:["Outdoors","Treadmill"], virtHint:"On a smart treadmill, from wherever you like: no place, no weather.", virtTitle:"On the treadmill this week", virtSub:"On rainy evenings, run together on Zwift, Kinomap…",
    virtRules:function(d){return ["We keep the group together: everyone sets the treadmill to the announced pace.","Start "+d+" in the app, log in 10 min early.","Use the app chat to regroup and flag any problem."]}, virtSame:function(a){return "Treadmill on "+a}},
  de:{types:{virtual:"Laufband"}, whereOpts:["Draußen","Laufband"], virtHint:"Auf dem smarten Laufband, von wo du willst: kein Ort, kein Wetter.", virtTitle:"Laufband diese Woche", virtSub:"An Regenabenden laufen wir zusammen auf Zwift, Kinomap…",
    virtRules:function(d){return ["Wir halten die Gruppe zusammen: Jeder stellt das Laufband auf das angekündigte Tempo.","Start "+d+" in der App, 10 Min. vorher einloggen.","Über den App-Chat sammeln wir uns und melden Probleme."]}, virtSame:function(a){return "Laufband auf "+a}}
};
Object.keys(VIRT_COURSE).forEach(function(l){ Object.assign(SPORT_VOCAB.course[l], VIRT_COURSE[l]); });
if (typeof SPORT_VOCAB_PADEL !== "undefined") SPORT_VOCAB.padel = SPORT_VOCAB_PADEL;
if (SPORT_DATA.course && SPORT_DATA.course.groupes) SPORT_DATA.course.groupes.push(
  {id:"g11", nom:"Tapis du mardi soir", lieu:"namur", jour:"mar1", heure:"20:00", duree:0.75, allure:26, max:20, velo:"route", deniv:0, temp:"", nerv:1, virtuel:{app:"Zwift",event:"Groupe « Mardi tapis SportsGroup »"},
   membres:[["Elke","V.",27,7],["Thomas","D.",26,23],["Nadia","R.",25,11]], msgs:[["Elke","45 min à allure footing, on finit par 5 min plus vite."]]});
if (typeof APPS !== "undefined" && SPORT_KEY !== "velo") { APPS.length = 0; (SPORT_KEY === "course" ? ["Zwift","Kinomap","iFit"] : []).forEach(function(a){ APPS.push(a); }); }
Object.keys(SPORT_DATA).forEach(function(k){ if (SPORT_DATA[k].demande) SPORT_DATA[k].demande.virt = false; });

Object.keys(SPORT_VOCAB).forEach(function(s){
  SPORT_TXT[s] = SPORT_TXT[s] || {};
  Object.keys(SPORT_VOCAB[s]).forEach(function(l){
    var dst = SPORT_TXT[s][l] = SPORT_TXT[s][l] || {}, src = SPORT_VOCAB[s][l];
    Object.keys(src).forEach(function(k){
      var v = src[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        var cur = dst[k] || (I18N[l] && I18N[l][k]) || [];
        if (Array.isArray(cur)) { var base = cur.slice(); Object.keys(v).forEach(function(i){ base[+i] = v[i]; }); dst[k] = base; }
        else dst[k] = Object.assign({}, cur, v);
      } else dst[k] = v;
    });
  });
});
/* Allure du jour, écart d'allure et niveau en double */
(function(){
  var PACE_DAY = {fr:"Ton allure du jour", nl:"Je tempo van vandaag", en:"Your pace today", de:"Dein Tempo heute"};
  ["course","rando","natation"].forEach(function(s){ Object.keys(PACE_DAY).forEach(function(l){ SPORT_TXT[s][l] = SPORT_TXT[s][l] || {}; SPORT_TXT[s][l].pace = PACE_DAY[l]; }); });
  var FIND = {fr:"Trouver une partie", nl:"Vind een match", en:"Find a match", de:"Spiel finden"};
  Object.keys(FIND).forEach(function(l){ var t = SPORT_TXT.padel[l]; t.find = FIND[l];
    t.ridersPlaces = (function(L){ return function(n, m){ return PADEL_MISS(n, m, L); }; })(l); });
  if (SPORT_KEY !== "velo") Object.keys(I18N).forEach(function(l){
    var orig = I18N[l].diffPace; if (typeof orig !== "function") return;
    I18N[l].diffPace = function(a, b){ return String(orig(a, b)).replace(/\(([^\d(]*?)(\d+(?:[.,]\d+)?)\)/, function(_, w, n){ return "(" + w + n + " km/h)"; }); };
  });
})();
/* Bouton de création : « Lancer mon groupe » plutôt que « Publier ma sortie » (demande de Martin, 2026-11-30) */
(function(){
  var padel = SPORT_KEY === "padel";
  var L = padel ? {
    fr:{publish:"Proposer ma partie", leadBtn:"Proposer la partie", noneFitsLead:"Proposer ma partie et l'organiser"},
    nl:{publish:"Mijn match voorstellen", leadBtn:"Match voorstellen", noneFitsLead:"Mijn match voorstellen en organiseren"},
    en:{publish:"Propose my match", leadBtn:"Propose the match", noneFitsLead:"Propose my match and organise it"},
    de:{publish:"Mein Spiel vorschlagen", leadBtn:"Spiel vorschlagen", noneFitsLead:"Mein Spiel vorschlagen und organisieren"}
  } : {
    fr:{publish:"Lancer mon groupe", leadBtn:"Lancer le groupe", noneFitsLead:"Lancer mon groupe et devenir chef de file"},
    nl:{publish:"Mijn groep starten", leadBtn:"Groep starten", noneFitsLead:"Mijn groep starten en de leiding nemen"},
    en:{publish:"Start my group", leadBtn:"Start the group", noneFitsLead:"Start my group and lead it"},
    de:{publish:"Meine Gruppe starten", leadBtn:"Gruppe starten", noneFitsLead:"Meine Gruppe starten und leiten"}
  };
  Object.keys(L).forEach(function(l){ if (I18N[l]) Object.assign(I18N[l], L[l]); });
})();
