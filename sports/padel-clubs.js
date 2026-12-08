/* ---------- Clubs de padel belges (idées de Piet, feu vert de Martin le 08/12/2026) ----------
   Liste de départ : Hainaut (région du test) et Bruxelles. Ajouter un club = ajouter une ligne ici (puis construire).
   Sources : uniquement des documents publics, jamais Playtomic ni aucune plateforme de réservation (pas de scraping) :
     - nom, code postal et commune : liste publique des clubs de l'action « Brussels Premier Padel 2024 »
       (brusselspremierpadel.be, PDF « BPP24 Action Clubs Liste ») ;
     - adresse et site des trois clubs de Tournai : leurs propres sites (kaintennisclub.be, vautour.be, rtctournai.com).
   Ce sont des informations sur des entreprises et des ASBL (pas des données personnelles). Une extraction limitée
   (une province et Bruxelles) ne reprend pas une partie substantielle d'une base de données protégée (CDE, livre XI).
   Coordonnées : celles de la commune (approchées, à ±2 km) sauf mention ; elles servent seulement à classer par distance.
   Format : [id, nom, code postal, commune, lat, lng, adresse (rue et numéro, "" si inconnue), site du club ("" si inconnu), terrain pour 2 (true/false)]
   « terrain pour 2 » : le club a un terrain simple (partie à 2). Inconnu pour tous pour l'instant. */
var PADEL_CLUBS_RAW = [
  /* Tournai et alentours (test) */
  ["kain", "Kain Tennis et Padel Club", "7540", "Kain (Tournai)", 50.6395, 3.3745, "Rue de Breuze 26B", "https://kaintennisclub.be/", false],
  ["vautour", "Vautour Tennis & Padel Club", "7536", "Vaulx (Tournai)", 50.5925, 3.4175, "Rue de la Trondeloire 18A", "https://www.vautour.be/", false],
  ["rtc-tournai", "Royal Tennis Club Tournaisien", "7503", "Froyennes (Tournai)", 50.6235, 3.3560, "Rue de la Borgnette 48", "https://www.rtctournai.com/", false],
  ["tum-mouscron", "TUM Padel", "7700", "Mouscron", 50.7440, 3.2060, "", "", false],
  ["pc-mouscron", "Padel Club Mouscron", "7700", "Mouscron", 50.7440, 3.2060, "", "", false],
  ["dottignies", "Dottignies Padel Club", "7711", "Dottignies", 50.7330, 3.3000, "", "", false],
  ["court17", "Court 17", "7903", "Leuze-en-Hainaut", 50.5900, 3.6800, "", "", false],
  ["abbaye-ath", "Padel Club de l'Abbaye", "7800", "Ath", 50.6290, 3.7780, "", "", false],
  ["athois", "Athois Le Padel", "7800", "Ath", 50.6290, 3.7780, "", "", false],
  ["chievres", "Padel Club de Chièvres", "7950", "Chièvres", 50.5870, 3.8080, "", "", false],
  ["flobecq", "Padel Flobecq (Centre sportif Jacky Leroy)", "7880", "Flobecq", 50.7370, 3.7380, "", "", false],
  ["chalet-radar", "Tennisclub Chalet Radar", "7880", "Vloesberg (Flobecq)", 50.7250, 3.7200, "", "", false],
  ["venerie", "TPS Club la Vénerie", "7830", "Silly", 50.6480, 3.9240, "", "", false],
  ["quievrain", "Tennis Padel Club Quiévrain", "7380", "Quiévrain", 50.4050, 3.6840, "", "", false],
  /* Mons, Centre */
  ["raetc", "Padel Raetc", "7000", "Mons", 50.4540, 3.9520, "", "", false],
  ["rtc-nimy", "RTC Nimy Padel Club", "7020", "Nimy (Mons)", 50.4760, 3.9520, "", "", false],
  ["aramis", "Aramis Padel Club Mons", "7020", "Nimy (Mons)", 50.4760, 3.9520, "", "", false],
  ["dock79", "Dock 79", "7333", "Tertre (Saint-Ghislain)", 50.4740, 3.8100, "", "", false],
  ["padel-vous", "Padel & Vous", "7063", "Neufvilles (Soignies)", 50.5600, 4.0000, "", "", false],
  ["us-neufvilles", "US Neufvilles", "7063", "Neufvilles (Soignies)", 50.5600, 4.0000, "", "", false],
  ["roeulx", "Smashing Club Le Roeulx", "7070", "Le Rœulx", 50.5030, 4.1120, "", "", false],
  ["wolf", "WOLF Padel Park", "7100", "Haine-Saint-Pierre (La Louvière)", 50.4610, 4.2000, "", "", false],
  ["plainchamp", "Tennis Padel Club Plainchamp", "7100", "Saint-Vaast (La Louvière)", 50.4520, 4.1630, "", "", false],
  ["ressaix", "Tennis Padel Club Ressaix", "7134", "Ressaix (Binche)", 50.4320, 4.1800, "", "", false],
  ["morlanwelz", "Padel Club Morlanwelz", "7140", "Morlanwelz", 50.4520, 4.2430, "", "", false],
  ["padel-one", "Padel One", "7170", "Manage", 50.5060, 4.2340, "", "", false],
  /* Charleroi, Thudinie, Botte du Hainaut */
  ["garrincha", "Garrincha Charleroi", "6020", "Dampremy (Charleroi)", 50.4180, 4.4250, "", "", false],
  ["soccer-city", "Soccer City Padel", "6041", "Gosselies (Charleroi)", 50.4680, 4.4330, "", "", false],
  ["kalypso", "Kalypso Padel Club", "6041", "Gosselies (Charleroi)", 50.4680, 4.4330, "", "", false],
  ["pc-charleroi", "Padel Club Charleroi", "6041", "Gosselies (Charleroi)", 50.4680, 4.4330, "", "", false],
  ["acacias", "Acacias Padel Club", "6110", "Montigny-le-Tilleul", 50.3810, 4.3750, "", "", false],
  ["bois-prince", "Padel Club Bois du Prince", "6110", "Montigny-le-Tilleul", 50.3810, 4.3750, "", "", false],
  ["fontainois", "Fontainois", "6140", "Fontaine-l'Évêque", 50.4100, 4.3240, "", "", false],
  ["bjorn", "Bjorn's Padel Club", "6240", "Farciennes", 50.4300, 4.5530, "", "", false],
  ["beaumont", "Beaumont Padel du Grand Vivier", "6500", "Beaumont", 50.2360, 4.2380, "", "", false],
  ["thuin", "Royal Tennis & Padel Club de Thuin", "6530", "Thuin", 50.3390, 4.2860, "", "", false],
  ["gozee", "Padel Club Gozée", "6534", "Gozée (Thuin)", 50.3360, 4.3540, "", "", false],
  ["padhall", "Pad'Hall", "6534", "Gozée (Thuin)", 50.3360, 4.3540, "", "", false],
  ["le-domaine", "Le Domaine", "6560", "Solre-sur-Sambre (Erquelinnes)", 50.3110, 4.1550, "", "", false],
  ["chimay", "Viking Padel Club Chimay", "6460", "Chimay", 50.0480, 4.3170, "", "", false],
  ["sivry-rance", "Sivry Rance Padel Club", "6470", "Sivry (Sivry-Rance)", 50.1670, 4.1810, "", "", false],
  /* Bruxelles et sa périphérie */
  ["tour-taxis", "Tour & Taxis Padel Club", "1000", "Bruxelles", 50.8660, 4.3480, "", "", false],
  ["primerose", "Royal Primerose Club", "1020", "Laeken (Bruxelles)", 50.8850, 4.3550, "", "", false],
  ["demuyter", "Centre Sportif Albert Demuyter", "1050", "Ixelles", 50.8180, 4.3820, "", "", false],
  ["urban-padel", "Urban Padel Brussels", "1070", "Anderlecht", 50.8360, 4.3000, "", "", false],
  ["charles-quint", "Charles-Quint Padel Club", "1083", "Ganshoren", 50.8720, 4.3120, "", "", false],
  ["white-star", "White Star Padel", "1140", "Evere", 50.8700, 4.4000, "", "", false],
  ["oree", "Royal Orée Tennis, Hockey & Padel", "1150", "Woluwe-Saint-Pierre", 50.8300, 4.4400, "", "", false],
  ["eglantiers", "Les Églantiers", "1150", "Woluwe-Saint-Pierre", 50.8350, 4.4450, "", "", false],
  ["sainte-anne", "Château Sainte-Anne", "1160", "Auderghem", 50.8100, 4.4250, "", "", false],
  ["3tilleuls", "3Tilleuls", "1170", "Watermael-Boitsfort", 50.8000, 4.4100, "", "", false],
  ["montjoie", "Padel Tennis Club Montjoie", "1180", "Uccle", 50.8000, 4.3500, "", "", false],
  ["vibora", "La Vibora @ David Lloyd Brussels", "1180", "Uccle", 50.7850, 4.3650, "", "", false],
  ["racing", "Royal Racing Club de Bruxelles", "1180", "Uccle", 50.7900, 4.3800, "", "", false],
  ["leopold", "Royal Leopold Padel Club", "1180", "Uccle", 50.8070, 4.3720, "", "", false],
  ["uccle-sport", "Uccle Sport Padel Club", "1180", "Uccle", 50.7940, 4.3470, "", "", false],
  ["wellington", "Wellington", "1180", "Uccle", 50.8000, 4.3600, "", "", false],
  ["forest-domaine", "Forest Domaine", "1190", "Forest", 50.8100, 4.3200, "", "", false],
  ["chiquita", "La Chiquita", "1190", "Forest", 50.8120, 4.3180, "", "", false],
  ["mounier", "Mounier Padel Club", "1200", "Woluwe-Saint-Lambert", 50.8500, 4.4300, "", "", false],
  ["foret-soignes", "Tennis Club Forêt de Soignes", "1640", "Rhode-Saint-Genèse", 50.7450, 4.3600, "", "", false],
  ["laeken-tc", "Royal Laeken Tennis Club", "1780", "Wemmel", 50.9050, 4.3050, "", "", false],
  ["kraainem", "Kraainem", "1950", "Kraainem", 50.8610, 4.4680, "", "", false],
  ["csg-total", "Padel CSG Total Brussels", "1970", "Wezembeek-Oppem", 50.8400, 4.4930, "", "", false],
  ["europadel", "Europadel", "3090", "Overijse", 50.7740, 4.5370, "", "", false]
];
var PADEL_CLUBS = PADEL_CLUBS_RAW.map(function(c){
  return {id:c[0], name:c[1], cp:c[2], commune:c[3], lat:c[4], lng:c[5], street:c[6], site:c[7], single:!!c[8],
          adr:(c[6] ? c[6] + ", " : "") + c[2] + " " + c[3]};
});
var PADEL_CLUB = {}; PADEL_CLUBS.forEach(function(c){ PADEL_CLUB[c.id] = c; });
