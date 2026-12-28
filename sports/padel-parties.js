/* ---------- Padel : trouver et créer une partie plus simplement (idées de Piet, feu vert de Martin le 08/12/2026) ----------
   Seulement au padel (SPORT_KEY === "padel"). Les autres sports ne changent pas.
   1. Créneaux fixes de 1 h 30, à choix multiple dans un menu déroulant (plus d'horloge) : accueil, « Trouver » et « Créer ».
   2. « Club souhaité » : un ou plusieurs clubs dans un menu déroulant (sports/padel-clubs.js), tes derniers clubs en tête.
      À la création, l'adresse se remplit depuis le club ; le point de RDV précis et la carte disparaissent.
   3. Retirés : durée souhaitée (toujours 1 h 30), taille max du groupe (toujours 4 ; 2 seulement si le club a un terrain
      simple) et type de partie.
   4. Créer une partie avec des amis déjà partants (amis = favoris réciproques), par exemple 3 joueurs qui en cherchent 1.
      Celui qui rejoint voit avec qui il va jouer (et leur fiche officielle quand ils l'ont donnée eux-mêmes).
   5. « Créer ma partie » directement depuis l'accueil, sans passer d'abord par la recherche.
   Pas de réservation ni de paiement : le lien vers le site du club suffit (réservation chez le club, V1).
   Aucune nouvelle clé de stockage du navigateur : les « derniers clubs » viennent des parties du membre.
   Base : rides.creneaux (créneaux encore possibles), ride_members.added_by (ami qui t'a ajouté), sg_padel_add_friends,
   sg_padel_fix_slot (supabase/schema.sql). Injecté par sports/build.py après sports/padel-clubs.js. */
var PP_SLOTS = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30", "18:00", "19:30", "21:00"];
var PP_T = {
  fr:{ailleurs:"Jouer hors de Belgique ou dans un autre club", belge:"Choisir parmi les clubs belges", places:function(n, m){ return m + " places au total"; },
      slots:"Quel(s) créneau(x) ?", slotsCreate:"Créneau(x) possible(s)", slotsHint:"Une partie dure 1 h 30. Coche tous les créneaux qui te vont.",
      slotsCreateHint:"Un seul créneau si le terrain est déjà réservé. Plusieurs si tu es flexible : tu fixeras l'heure quand la partie est complète.",
      clubs:"Club(s) souhaité(s)", club:"Club", clubsHint:"Coche un ou plusieurs clubs : on te montre les parties de ces clubs, puis celles des clubs proches.",
      clubHint:"L'adresse du club est reprise automatiquement.", search:"Rechercher un club ou une commune", recent:"Tes derniers clubs", all:"Tous les clubs",
      none:"Aucun club trouvé.", missing:"Ton club n'est pas dans la liste ? Dis-le-nous par la page Contact.", ok:"OK", pick:"Choisir…",
      more:function(n){ return " +" + n; }, needSlot:"Choisis au moins un créneau.", needClub:"Choisis un club.", km:function(k){ return k < 1 ? "< 1 km" : Math.round(k) + " km"; },
      atClub:function(c){ return "Au club que tu cherches : " + c; }, otherClub:function(c, k){ return "Autre club : " + c + " (" + k + " km)"; },
      nearClub:function(c){ return "Club proche : " + c; },
      friends:"Déjà partants avec toi", friendsHint:function(n){ return "Ajoute jusqu'à " + n + " ami" + (n > 1 ? "s" : "") + " qui t'ont déjà dit oui. Ils sont prévenus et peuvent se retirer en un clic. Celui qui rejoint voit avec qui il va jouer."; },
      friendsNone:"Pas encore d'amis sur SportsGroup. Un ami = vous vous êtes mis en favori ★ tous les deux.", friendsMax:function(n){ return "Au plus " + n + " : il faut laisser au moins une place à trouver."; },
      single:"Partie à 2 (terrain simple du club)", lookFor:function(n){ return n > 1 ? "On cherche " + n + " joueurs" : "On cherche 1 joueur"; },
      addedBy:function(p){ return "ajouté·e par " + p; }, friendsDone:function(n){ return n > 1 ? n + " amis ajoutés à la partie." : "1 ami ajouté à la partie."; },
      friendsErr:"La partie est créée, mais tes amis n'ont pas pu être ajoutés : ajoute-les depuis la page de la partie ou demande-leur de la rejoindre.",
      clubLine:"Club", siteBtn:"Réserver sur le site du club ↗", noSite:"Réservation : directement auprès du club (téléphone ou système du club).",
      crLine:"Créneaux encore possibles", crLead:"Fixe le créneau dès que vous êtes 4 et que le terrain est réservé :", crFix:function(h){ return "Fixer " + h; },
      crFixed:"Créneau fixé. Les joueurs voient la nouvelle heure.", crOthers:function(l){ return "ou " + l; },
      create:"＋ Créer ma partie directement", createSub:"Tu as déjà des partenaires ou un terrain ? Publie ta partie sans passer par la recherche.",
      level:"Niveau"},
  nl:{ailleurs:"Buiten België of in een andere club spelen", belge:"Kiezen uit de Belgische clubs", places:function(n, m){ return m + " plaatsen in totaal"; },
      slots:"Welk(e) tijdslot(en)?", slotsCreate:"Mogelijke tijdslot(en)", slotsHint:"Een match duurt 1 u 30. Vink alle tijdsloten aan die passen.",
      slotsCreateHint:"Eén tijdslot als het terrein al gereserveerd is. Meerdere als je flexibel bent: je legt het uur vast zodra de match volzet is.",
      clubs:"Gewenste club(s)", club:"Club", clubsHint:"Vink één of meer clubs aan: we tonen de matchen van die clubs, daarna die van clubs in de buurt.",
      clubHint:"Het adres van de club wordt automatisch ingevuld.", search:"Zoek een club of gemeente", recent:"Je laatste clubs", all:"Alle clubs",
      none:"Geen club gevonden.", missing:"Staat je club er niet bij? Laat het ons weten via de pagina Contact.", ok:"OK", pick:"Kiezen…",
      more:function(n){ return " +" + n; }, needSlot:"Kies minstens één tijdslot.", needClub:"Kies een club.", km:function(k){ return k < 1 ? "< 1 km" : Math.round(k) + " km"; },
      atClub:function(c){ return "In de club die je zoekt: " + c; }, otherClub:function(c, k){ return "Andere club: " + c + " (" + k + " km)"; },
      nearClub:function(c){ return "Club in de buurt: " + c; },
      friends:"Al partant met jou", friendsHint:function(n){ return "Voeg tot " + n + " vriend" + (n > 1 ? "en" : "") + " toe die al ja zeiden. Ze worden verwittigd en kunnen zich met één klik terugtrekken. Wie aansluit, ziet met wie hij speelt."; },
      friendsNone:"Nog geen vrienden op SportsGroup. Een vriend = jullie hebben elkaar allebei als favoriet ★.", friendsMax:function(n){ return "Hoogstens " + n + ": er moet minstens één plaats vrij blijven."; },
      single:"Match met 2 (enkelterrein van de club)", lookFor:function(n){ return n > 1 ? "We zoeken " + n + " spelers" : "We zoeken 1 speler"; },
      addedBy:function(p){ return "toegevoegd door " + p; }, friendsDone:function(n){ return n > 1 ? n + " vrienden aan de match toegevoegd." : "1 vriend aan de match toegevoegd."; },
      friendsErr:"De match is aangemaakt, maar je vrienden konden niet worden toegevoegd: vraag hen om zelf aan te sluiten.",
      clubLine:"Club", siteBtn:"Reserveren op de site van de club ↗", noSite:"Reserveren: rechtstreeks bij de club (telefoon of systeem van de club).",
      crLine:"Nog mogelijke tijdsloten", crLead:"Leg het tijdslot vast zodra jullie met 4 zijn en het terrein gereserveerd is:", crFix:function(h){ return h + " vastleggen"; },
      crFixed:"Tijdslot vastgelegd. De spelers zien het nieuwe uur.", crOthers:function(l){ return "of " + l; },
      create:"＋ Mijn match meteen aanmaken", createSub:"Heb je al partners of een terrein? Plaats je match zonder eerst te zoeken.",
      level:"Niveau"},
  en:{ailleurs:"Play outside Belgium or at another club", belge:"Choose from the Belgian clubs", places:function(n, m){ return m + " places in total"; },
      slots:"Which time slot(s)?", slotsCreate:"Possible time slot(s)", slotsHint:"A match lasts 1 h 30. Tick every slot that suits you.",
      slotsCreateHint:"One slot if the court is already booked. Several if you're flexible: you'll set the time once the match is full.",
      clubs:"Preferred club(s)", club:"Club", clubsHint:"Tick one or more clubs: we show matches at those clubs first, then at nearby clubs.",
      clubHint:"The club's address is filled in automatically.", search:"Search for a club or town", recent:"Your recent clubs", all:"All clubs",
      none:"No club found.", missing:"Your club isn't listed? Tell us via the Contact page.", ok:"OK", pick:"Choose…",
      more:function(n){ return " +" + n; }, needSlot:"Choose at least one time slot.", needClub:"Choose a club.", km:function(k){ return k < 1 ? "< 1 km" : Math.round(k) + " km"; },
      atClub:function(c){ return "At the club you're looking for: " + c; }, otherClub:function(c, k){ return "Other club: " + c + " (" + k + " km)"; },
      nearClub:function(c){ return "Nearby club: " + c; },
      friends:"Already in with you", friendsHint:function(n){ return "Add up to " + n + " friend" + (n > 1 ? "s" : "") + " who already said yes. They are told and can drop out in one click. Whoever joins sees who they'll play with."; },
      friendsNone:"No friends on SportsGroup yet. A friend = you've both added each other as favourites ★.", friendsMax:function(n){ return "At most " + n + ": at least one place must stay open."; },
      single:"Match for 2 (the club's singles court)", lookFor:function(n){ return n > 1 ? "Looking for " + n + " players" : "Looking for 1 player"; },
      addedBy:function(p){ return "added by " + p; }, friendsDone:function(n){ return n > 1 ? n + " friends added to the match." : "1 friend added to the match."; },
      friendsErr:"The match is created, but your friends couldn't be added: ask them to join it themselves.",
      clubLine:"Club", siteBtn:"Book on the club's website ↗", noSite:"Booking: directly with the club (phone or the club's own system).",
      crLine:"Slots still possible", crLead:"Set the slot once you're 4 and the court is booked:", crFix:function(h){ return "Set " + h; },
      crFixed:"Slot set. Players see the new time.", crOthers:function(l){ return "or " + l; },
      create:"＋ Create my match directly", createSub:"Already have partners or a court? Post your match without searching first.",
      level:"Level"},
  de:{ailleurs:"Außerhalb Belgiens oder in einem anderen Club spielen", belge:"Aus den belgischen Clubs wählen", places:function(n, m){ return m + " Plätze insgesamt"; },
      slots:"Welche(s) Zeitfenster?", slotsCreate:"Mögliche(s) Zeitfenster", slotsHint:"Ein Spiel dauert 1 Std. 30. Kreuze alle passenden Zeitfenster an.",
      slotsCreateHint:"Ein Zeitfenster, wenn der Platz schon gebucht ist. Mehrere, wenn du flexibel bist: Du legst die Uhrzeit fest, sobald das Spiel voll ist.",
      clubs:"Gewünschte(r) Club(s)", club:"Club", clubsHint:"Kreuze einen oder mehrere Clubs an: Wir zeigen zuerst die Spiele dort, dann die in Clubs in der Nähe.",
      clubHint:"Die Adresse des Clubs wird automatisch übernommen.", search:"Club oder Gemeinde suchen", recent:"Deine letzten Clubs", all:"Alle Clubs",
      none:"Kein Club gefunden.", missing:"Dein Club fehlt? Sag es uns über die Seite Kontakt.", ok:"OK", pick:"Auswählen…",
      more:function(n){ return " +" + n; }, needSlot:"Wähle mindestens ein Zeitfenster.", needClub:"Wähle einen Club.", km:function(k){ return k < 1 ? "< 1 km" : Math.round(k) + " km"; },
      atClub:function(c){ return "Im gesuchten Club: " + c; }, otherClub:function(c, k){ return "Anderer Club: " + c + " (" + k + " km)"; },
      nearClub:function(c){ return "Club in der Nähe: " + c; },
      friends:"Schon mit dir dabei", friendsHint:function(n){ return "Füge bis zu " + n + " Freund" + (n > 1 ? "e" : "") + " hinzu, die schon zugesagt haben. Sie werden benachrichtigt und können sich mit einem Klick zurückziehen. Wer beitritt, sieht, mit wem er spielt."; },
      friendsNone:"Noch keine Freunde auf SportsGroup. Freunde = ihr habt euch gegenseitig als Favorit ★ markiert.", friendsMax:function(n){ return "Höchstens " + n + ": Mindestens ein Platz muss frei bleiben."; },
      single:"Spiel zu zweit (Einzelplatz des Clubs)", lookFor:function(n){ return n > 1 ? "Wir suchen " + n + " Spieler" : "Wir suchen 1 Spieler"; },
      addedBy:function(p){ return "hinzugefügt von " + p; }, friendsDone:function(n){ return n > 1 ? n + " Freunde zum Spiel hinzugefügt." : "1 Freund zum Spiel hinzugefügt."; },
      friendsErr:"Das Spiel ist erstellt, aber deine Freunde konnten nicht hinzugefügt werden: Bitte sie, selbst beizutreten.",
      clubLine:"Club", siteBtn:"Auf der Website des Clubs buchen ↗", noSite:"Buchung: direkt beim Club (Telefon oder System des Clubs).",
      crLine:"Noch mögliche Zeitfenster", crLead:"Lege das Zeitfenster fest, sobald ihr zu viert seid und der Platz gebucht ist:", crFix:function(h){ return h + " festlegen"; },
      crFixed:"Zeitfenster festgelegt. Die Spieler sehen die neue Uhrzeit.", crOthers:function(l){ return "oder " + l; },
      create:"＋ Mein Spiel direkt erstellen", createSub:"Schon Partner oder einen Platz? Veröffentliche dein Spiel, ohne zuerst zu suchen.",
      level:"Stufe"}
};
function PPT(k){ var t = PP_T[LANG] || PP_T.fr; return t[k] != null ? t[k] : PP_T.fr[k]; }
function PP_ON(){ return typeof SPORT_KEY !== "undefined" && SPORT_KEY === "padel" && typeof PADEL_CLUBS !== "undefined"; }
function PP_MIN(h){ var p = String(h || "").split(":"); return (+p[0] || 0) * 60 + (+p[1] || 0); }
function PP_HM(m){ return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
function PP_SLOTLAB(h){ return h.replace(":", "h") + " – " + PP_HM(PP_MIN(h) + 90).replace(":", "h"); }
function PP_SHORT(h){ return String(h).replace(":", "h"); }
function PP_KM(a, b){ if (!a || !b || a.lat == null || b.lat == null) return 999; var t = Math.PI / 180, dl = (b.lat - a.lat) * t, dg = (b.lng - a.lng) * t;
  var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dg / 2) * Math.sin(dg / 2); return 2 * 6371 * Math.asin(Math.sqrt(h)); }
var PP = {ready:false, cr:{}, ab:{}, asked:{}, open:null};

/* Chaque club devient un lieu connu du site (geo(), pname()) : clé "club-<id>", ville de référence la plus proche */
function PP_TOWN(c){ var best = null, bk = 1e9; Object.keys(LIEUX).forEach(function(k){ var d = PP_KM(c, LIEUX[k]); if (d < bk) { bk = d; best = k; } }); return best; }
function PP_INIT(){
  if (PP.ready || !PP_ON()) return; PP.ready = true;
  PADEL_CLUBS.forEach(function(c){ c.town = PP_TOWN(c); var p = {k:"club-" + c.id, lieu:c.town, label:c.name, lat:c.lat, lng:c.lng};
    if (!PBK[p.k]) { PLACES.push(p); PBK[p.k] = p; } });
}
function PP_CLUB_KEY(k){ return k && String(k).indexOf("club-") === 0 ? PADEL_CLUB[String(k).slice(5)] || null : null; }
/* Le club d'une partie : par son nom (champ « rdv »), sinon le club le plus proche de ses coordonnées (300 m) */
function PP_CLUB_OF(g){
  if (!g) return null;
  if (g.ppClub && PADEL_CLUB[g.ppClub]) return PADEL_CLUB[g.ppClub];
  var n = String(g.rdv || "").trim().toLowerCase();
  if (n) { var c = PADEL_CLUBS.filter(function(x){ return x.name.toLowerCase() === n; })[0]; if (c) return c; }
  if (g.lat != null) { var best = null, bk = .3; PADEL_CLUBS.forEach(function(x){ var d = PP_KM(g, x); if (d < bk) { bk = d; best = x; } }); return best; }
  return null;
}
function PP_POS(g){ var c = PP_CLUB_OF(g); if (c) return c; if (g.lat != null) return {lat:g.lat, lng:g.lng}; return LIEUX[g.lieu] || null; }
/* Les créneaux d'une partie : son heure, plus ceux encore possibles (rides.creneaux) */
function PP_GSLOTS(g){ var a = [g.heure].concat(g.creneaux || []); return a.filter(function(h, i){ return h && a.indexOf(h) === i; }); }
/* Point de départ pour classer les clubs : la région du profil, sinon le lieu de la recherche */
function PP_HOME(){ var S = typeof SG_LV !== "undefined" && SG_LV.S, r = S && S.prof && S.prof.region;
  return (r && LIEUX[r]) || LIEUX[demande.lieu] || LIEUX[Object.keys(LIEUX)[0]]; }
/* Derniers clubs : ceux des parties du membre (rejointes ou créées), du plus récent au plus ancien, puis ceux cochés dans la page */
function PP_RECENT(){
  var S = typeof SG_LV !== "undefined" && SG_LV.S, mine = GROUPES.filter(function(g){ return joined.has(g.id) || g.leaderMe; }).concat((S && S.past) || []);
  mine.sort(function(a, b){ return String(b.jour).localeCompare(String(a.jour)); });
  var out = [];
  (demande.clubs || []).forEach(function(id){ if (PADEL_CLUB[id] && out.indexOf(id) < 0) out.push(id); });
  mine.forEach(function(g){ var c = PP_CLUB_OF(g); if (c && out.indexOf(c.id) < 0) out.push(c.id); });
  return out.slice(0, 5);
}
/* Le club choisi par défaut : le dernier utilisé, sinon le plus proche de la région du membre */
function PP_DEFAULT_CLUB(){ var r = PP_RECENT(); if (r.length) return r[0]; var h = PP_HOME(), best = null, bk = 1e9;
  PADEL_CLUBS.forEach(function(c){ var d = PP_KM(h, c); if (d < bk) { bk = d; best = c.id; } }); return best; }
/* Hors de Belgique (28/12/2026) : la liste des clubs est belge. Loin d'elle (60 km), ou au choix, on cherche et on crée par adresse et par rayon. */
function PP_TOWN_MODE(){
  if (demande.ppTown == null) { var L = LIEUX[demande.lieu] || PP_HOME(); return !PADEL_CLUBS.some(function(c){ return PP_KM(L, c) < 60; }); }
  return !!demande.ppTown;
}
function PP_SWITCH(){ return '<button type="button" class="lnk pp-switch" data-pp-town>' + esc(PPT(PP_TOWN_MODE() ? "belge" : "ailleurs")) + "</button>"; }
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-pp-town]"); if (!b) return; e.preventDefault();
  demande.ppTown = !PP_TOWN_MODE(); demande.clubs = []; demande.place = null; if (typeof SG_PINS !== "undefined") SG_PINS.ride = null;
  var S = typeof SG_LV !== "undefined" && SG_LV.S; if (S && S.form) { S.form.rdv = ""; S.form.adr = ""; } rerender(); });
function PP_DEFAULTS(){
  if (!demande.slots || !demande.slots.length) { var m = PP_MIN(demande.heure || "10:30"), best = PP_SLOTS[0];
    PP_SLOTS.forEach(function(h){ if (Math.abs(PP_MIN(h) - m) < Math.abs(PP_MIN(best) - m)) best = h; }); demande.slots = [best]; }
  if (PP_TOWN_MODE()) demande.clubs = [];
  else if (!demande.clubs || !demande.clubs.length) { var c = PP_DEFAULT_CLUB(); demande.clubs = c ? [c] : []; }
  demande.slots = PP_SLOTS.filter(function(h){ return demande.slots.indexOf(h) >= 0; });
  demande.clubs = demande.clubs.filter(function(id){ return !!PADEL_CLUB[id]; });
}
/* Reporte les choix sur les champs que lit le reste du site (heure, lieu de référence, lieu précis) */
function PP_APPLY(){
  if (demande.slots.length) demande.heure = demande.slots[0];
  var c = PADEL_CLUB[demande.clubs[0]];
  if (c) { demande.lieu = c.town; demande.place = "club-" + c.id; demande.placeOk = true; }
  demande.duree = 1.5; demande.anyDur = true;
}

/* ---------- Menus déroulants à choix multiple (bouton + panneau de cases à cocher, clavier et lecteur d'écran) ---------- */
function PP_SUMMARY(kind, sel){
  if (!sel.length) return PPT("pick");
  if (kind === "slot") { var t = sel.slice(0, 2).map(PP_SLOTLAB).join(", "); return t + (sel.length > 2 ? PPT("more")(sel.length - 2) : ""); }
  var n = PADEL_CLUB[sel[0]] ? PADEL_CLUB[sel[0]].name : ""; return n + (sel.length > 1 ? PPT("more")(sel.length - 1) : "");
}
function PP_CLUB_ROW(c, sel, h, multi){
  return '<label class="check pp-opt" data-pp-name="' + esc(norm(c.name + " " + c.commune + " " + c.cp)) + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="pp-club" data-pp-club="' + esc(c.id) + '"' + (sel.indexOf(c.id) >= 0 ? " checked" : "") + ">" +
    "<span><b>" + esc(c.name) + "</b><small>" + esc(c.cp + " " + c.commune) + " · " + esc(PPT("km")(PP_KM(h, c))) + "</small></span></label>";
}
function PP_DD(kind, opts){
  var multi = opts.multi !== false, id = "pp-" + kind + "-" + (opts.ctx || "f"), sel = kind === "slot" ? demande.slots : demande.clubs, body;
  if (kind === "slot") body = '<div class="pp-list" role="group" aria-label="' + esc(opts.label) + '">' + PP_SLOTS.map(function(h){
      return '<label class="check pp-opt"><input type="checkbox" data-pp-slot="' + h + '"' + (sel.indexOf(h) >= 0 ? " checked" : "") + "><span><b class=\"num\">" + PP_SLOTLAB(h) + "</b></span></label>"; }).join("") + "</div>";
  else { var h = PP_HOME(), rec = PP_RECENT(), rest = PADEL_CLUBS.slice().sort(function(a, b){ return PP_KM(h, a) - PP_KM(h, b) || a.name.localeCompare(b.name); });
    body = '<input type="search" class="pp-search" placeholder="' + esc(PPT("search")) + '" aria-label="' + esc(PPT("search")) + '" autocomplete="off">' +
      '<div class="pp-list" role="group" aria-label="' + esc(opts.label) + '">' +
      (rec.length ? '<p class="pp-sec">' + PPT("recent") + "</p>" + rec.map(function(cid){ return PP_CLUB_ROW(PADEL_CLUB[cid], sel, h, multi).replace('class="check pp-opt"', 'class="check pp-opt pp-rec"'); }).join("") + '<p class="pp-sec">' + PPT("all") + "</p>" : "") +
      rest.filter(function(c){ return rec.indexOf(c.id) < 0; }).map(function(c){ return PP_CLUB_ROW(c, sel, h, multi); }).join("") +
      '<p class="pp-none muted" hidden>' + PPT("none") + "</p></div>" + '<p class="hint pp-missing">' + PPT("missing") + "</p>"; }
  return '<div class="pp-dd" data-pp-dd="' + kind + '" data-multi="' + (multi ? 1 : 0) + '"><span class="pp-lab" id="' + id + '-l">' + esc(opts.label) + "</span>" +
    '<button type="button" class="pp-btn" aria-haspopup="true" aria-expanded="false" aria-controls="' + id + '" aria-describedby="' + id + '-l"><span class="pp-sum">' + esc(PP_SUMMARY(kind, sel)) + '</span><span aria-hidden="true">▾</span></button>' +
    '<div class="pp-pan" id="' + id + '" hidden>' + body + '<div class="pp-acts"><button type="button" class="btn btn-main pp-done">' + PPT("ok") + "</button></div></div>" +
    (opts.hint ? '<small class="hint">' + esc(opts.hint) + "</small>" : "") + '<small class="sga-err pp-err" hidden></small></div>';
}
/* Les cartes ont un flou d'arrière-plan (backdrop-filter) : chacune est un « plan » à part, et la carte suivante passait
   par-dessus le menu ouvert (19h30 et 21h00 cachés sous « Le calendrier de tes favoris », 09/12/2026). La carte du menu
   ouvert passe donc au premier plan tant qu'il est ouvert. */
function PP_UP(dd, on){ var c = dd.closest(".card") || dd.parentElement; if (c) c.classList.toggle("pp-up", !!on); }
function PP_CLOSE(dd, focus){ if (!dd) return; var p = dd.querySelector(".pp-pan"), b = dd.querySelector(".pp-btn"); p.hidden = true; b.setAttribute("aria-expanded", "false"); PP_UP(dd, false); if (focus) b.focus(); if (PP.open === dd) PP.open = null; }
/* Relie un menu : change = appelé après chaque case cochée */
function PP_WIRE(root, change){
  root.querySelectorAll(".pp-dd").forEach(function(dd){
    if (dd.dataset.w) return; dd.dataset.w = "1";
    var kind = dd.dataset.ppDd, multi = dd.dataset.multi === "1", btn = dd.querySelector(".pp-btn"), pan = dd.querySelector(".pp-pan"), sum = dd.querySelector(".pp-sum");
    btn.addEventListener("click", function(){ var open = pan.hidden; if (PP.open && PP.open !== dd) PP_CLOSE(PP.open); pan.hidden = !open; btn.setAttribute("aria-expanded", String(open)); PP_UP(dd, open); PP.open = open ? dd : null;
      if (open) { var s = pan.querySelector(".pp-search") || pan.querySelector("input"); if (s) s.focus(); } });
    dd.querySelector(".pp-done").addEventListener("click", function(){ PP_CLOSE(dd, true); });
    dd.addEventListener("keydown", function(e){ if (e.key === "Escape" && !pan.hidden) { e.preventDefault(); e.stopPropagation(); PP_CLOSE(dd, true); } });
    var s = pan.querySelector(".pp-search");
    if (s) { s.addEventListener("input", function(){ var t = norm(s.value.trim()), n = 0;
        pan.querySelectorAll(".pp-opt").forEach(function(o){ var on = !t || o.dataset.ppName.indexOf(t) >= 0; o.hidden = !on; if (on) n++; });
        pan.querySelectorAll(".pp-sec").forEach(function(x){ x.hidden = !!t; }); pan.querySelector(".pp-none").hidden = n > 0; });
      s.addEventListener("keydown", function(e){ if (e.key === "Enter") e.preventDefault(); }); }
    pan.addEventListener("change", function(e){
      var i = e.target; if (!i || i.tagName !== "INPUT" || i.type === "search") return; e.stopPropagation();
      if (kind === "slot") demande.slots = PP_SLOTS.filter(function(h){ var x = pan.querySelector('[data-pp-slot="' + h + '"]'); return x && x.checked; });
      else if (multi) { var ids = []; pan.querySelectorAll("[data-pp-club]").forEach(function(x){ if (x.checked && ids.indexOf(x.dataset.ppClub) < 0) ids.push(x.dataset.ppClub); });
        var keep = (demande.clubs || []).filter(function(id){ return ids.indexOf(id) >= 0; }); ids.forEach(function(id){ if (keep.indexOf(id) < 0) keep.push(id); }); demande.clubs = keep; }
      else { demande.clubs = [i.dataset.ppClub]; pan.querySelectorAll("[data-pp-club]").forEach(function(x){ x.checked = x.dataset.ppClub === i.dataset.ppClub; }); }
      /* la même case peut apparaître deux fois (derniers clubs + tous les clubs) */
      if (kind === "club") pan.querySelectorAll("[data-pp-club]").forEach(function(x){ x.checked = demande.clubs.indexOf(x.dataset.ppClub) >= 0; });
      sum.textContent = PP_SUMMARY(kind, kind === "slot" ? demande.slots : demande.clubs);
      var er = dd.querySelector(".pp-err"); er.hidden = true;
      if (!multi && kind === "club") PP_CLOSE(dd, true);
      change(kind);
    });
  });
}
document.addEventListener("click", function(e){ if (PP.open && !PP.open.contains(e.target)) PP_CLOSE(PP.open); }, true);
function PP_CHECK(root){
  var bad = null;
  if (!demande.slots.length) { bad = root.querySelector('[data-pp-dd="slot"]'); if (bad) { var e1 = bad.querySelector(".pp-err"); e1.textContent = PPT("needSlot"); e1.hidden = false; } }
  if (!demande.clubs.length && !PP_TOWN_MODE()) { var c = root.querySelector('[data-pp-dd="club"]'); if (c) { var e2 = c.querySelector(".pp-err"); e2.textContent = PPT("needClub"); e2.hidden = false; bad = bad || c; } }
  if (bad) { var b = bad.querySelector(".pp-btn"); if (b) b.focus(); }
  return !bad;
}

/* ---------- 1. Accueil : « Quand veux-tu jouer ? » avec créneaux et clubs ---------- */
var _ppHqForm = SG_HQ_FORM;
SG_HQ_FORM = function(){
  if (!PP_ON()) return _ppHqForm.apply(this, arguments);
  PP_INIT(); PP_DEFAULTS(); PP_APPLY();
  var h = _ppHqForm.apply(this, arguments);
  /* l'horloge devient un champ caché (lu par l'accueil) + le menu des créneaux ; la ville devient le menu des clubs */
  h = h.replace(/<label for="hq-time">[\s\S]*?<\/label>/, '<input type="hidden" id="hq-time" value="' + esc(demande.heure) + '">');
  h = h.replace('<div class="two"><label for="hq-day">', '<div class="stack pp-hq" style="gap:12px"><label for="hq-day">');
  if (PP_TOWN_MODE()) h = h.replace("<!--/lieu-->", PP_SWITCH());
  else h = h.replace(/<div class="two sg-place-row">[\s\S]*?<!--\/lieu-->/, '<input type="hidden" id="hq-from" value="' + esc(demande.lieu) + '">' +
    PP_DD("club", {label:PPT("clubs"), hint:PPT("clubsHint"), ctx:"hq"}) + PP_SWITCH());
  return h.replace('<input type="hidden" id="hq-time"', PP_DD("slot", {label:PPT("slots"), hint:PPT("slotsHint"), ctx:"hq"}) + '<input type="hidden" id="hq-time"');
};
var _ppHqView = SG_HQ_VIEW;
SG_HQ_VIEW = function(){
  var h = _ppHqView.apply(this, arguments);
  if (!PP_ON()) return h;
  /* « Indique ton niveau padel » (sports/live.js) : l'accueil à une question ne la montrait plus */
  var ask = typeof SG_LV !== "undefined" && typeof SG_LV.padelAsk === "function" ? SG_LV.padelAsk() : "";
  if (ask && h.indexOf("pd-ask") < 0) { var e0 = h.indexOf("</section>"); h = e0 >= 0 ? h.slice(0, e0 + 10) + ask + h.slice(e0 + 10) : ask + h; }
  /* 5. Créer sa partie directement, sans passer par la recherche */
  var cta = '<aside class="card pp-create"><div><b>' + esc(PPT("create").replace(/^＋\s*/, "")) + '</b><p class="muted">' + esc(PPT("createSub")) + '</p></div><a class="btn btn-ghost" href="#publier">' + esc(PPT("create")) + "</a></aside>";
  var at = h.indexOf('<nav class="sg-hq-alt"');
  return at >= 0 ? h.slice(0, at) + cta + h.slice(at) : h + cta;
};
function PP_HQ_WIRE(){
  var f = document.getElementById("sg-hq"); if (!f || f.dataset.pp) return; f.dataset.pp = "1";
  var sync = function(){ PP_APPLY(); var t = document.getElementById("hq-time"), fr = document.getElementById("hq-from"); if (t) t.value = demande.heure; if (fr && !PP_TOWN_MODE()) fr.value = demande.lieu; };
  PP_WIRE(f, sync); sync();
  f.addEventListener("submit", function(e){ if (!PP_CHECK(f)) { e.preventDefault(); e.stopImmediatePropagation(); } else sync(); }, true);
}

/* ---------- 2 et 3. « Trouver une partie » et « Créer une partie » ---------- */
function PP_FRIENDS(){
  /* Mode réel : favoris réciproques (sg_my_friends). Démo : les favoris. */
  var S = typeof SG_LV !== "undefined" && SG_LV.S;
  /* Le nom affiché est la clé du site (« Martin N. », puis « Martin N.2 » pour un second membre du même prénom et de la même
     initiale), comme partout ailleurs : deux amis homonymes ne se ressemblent plus (09/12/2026). */
  if (S && S.uid) return Array.from(S.friends || []).map(function(id){ var p = S.people.get(id); return p ? {id:id, name:p.key || ((p.prenom || "") + (p.initiale ? " " + p.initiale : ""))} : null; })
    .filter(Boolean).filter(function(x){ return !blocked.has(x.name); }).sort(function(a, b){ return a.name.localeCompare(b.name); });
  return Array.from(favs.keys()).filter(function(k){ return !blocked.has(k); }).map(function(k){ return {id:k, name:k}; });
}
function PP_MAX(){ var c = PADEL_CLUB[demande.clubs[0]]; return c && c.single && demande.ppSingle ? 2 : 4; }
function PP_FRIENDS_BOX(){
  var list = PP_FRIENDS(), max = PP_MAX() - 2, sel = (demande.ppFriends || []).filter(function(id){ return list.some(function(x){ return x.id === id; }); });
  demande.ppFriends = sel.slice(0, Math.max(0, max));
  var c = PADEL_CLUB[demande.clubs[0]];
  return '<fieldset class="pp-friends"><legend>' + esc(PPT("friends")) + "</legend>" +
    (c && c.single ? '<label class="check"><input type="checkbox" id="pp-single"' + (demande.ppSingle ? " checked" : "") + "><span>" + esc(PPT("single")) + "</span></label>" : "") +
    (max <= 0 ? "" : !list.length ? '<p class="hint">' + esc(PPT("friendsNone")) + "</p>" :
      '<p class="hint">' + esc(PPT("friendsHint")(max)) + '</p><div class="pp-fr-list">' + list.map(function(x){
        return '<label class="check"><input type="checkbox" data-pp-friend="' + esc(x.id) + '"' + (demande.ppFriends.indexOf(x.id) >= 0 ? " checked" : "") + "><span>" + esc(x.name) + "</span></label>"; }).join("") + "</div>") +
    '<p class="pp-look num">' + esc(PPT("lookFor")(PP_MAX() - 1 - demande.ppFriends.length)) + '</p><small class="sga-err pp-fr-err" hidden></small></fieldset>';
}
function PP_FORM(h){
  var f = document.getElementById("f"); if (!f || f.dataset.pp) return; f.dataset.pp = "1";
  var lead = f.dataset.mode === "lead";
  if (!lead) demande.ppFriends = [];
  PP_INIT(); PP_DEFAULTS(); PP_APPLY();
  var q = function(s){ return f.querySelector(s); }, hide = function(el){ if (el) { el.hidden = true; el.classList.add("pp-hidden"); } };
  /* L'horloge → champ caché + menu des créneaux */
  var he = q("#heure"), hl = he && he.closest("label");
  if (hl) { var box = document.createElement("div"); box.innerHTML = PP_DD("slot", {label:PPT(lead ? "slotsCreate" : "slots"), hint:PPT(lead ? "slotsCreateHint" : "slotsHint")});
    hl.parentNode.classList.remove("two"); hl.parentNode.classList.add("stack", "pp-row"); hl.after(box.firstChild);
    he.type = "hidden"; he.value = demande.heure; hl.after(he); hl.remove(); }
  /* Lieu de départ → menu des clubs (plusieurs pour chercher, un seul pour créer : la partie a lieu dans un club) */
  var lb = q("#lieu-box");
  if (lb && PP_TOWN_MODE()) { var sw = document.createElement("div"); sw.innerHTML = PP_SWITCH(); lb.appendChild(sw.firstChild); }
  else if (lb) { var cb = document.createElement("div");
    if (lead && demande.clubs.length > 1) demande.clubs = demande.clubs.slice(0, 1);
    cb.innerHTML = PP_DD("club", {label:PPT(lead ? "club" : "clubs"), hint:PPT(lead ? "clubHint" : "clubsHint"), multi:!lead});
    cb.firstChild.classList.add("pp-clubdd"); lb.after(cb.firstChild); q(".pp-clubdd").insertAdjacentHTML("beforeend", PP_SWITCH()); hide(lb); hide(q(".lv-rdv")); hide(q('[data-pin-box="ride"]')); }
  /* Retirés au padel : durée (toujours 1 h 30), taille max (toujours 4), type de partie, point de RDV précis et carte */
  hide(q("#duree") && q("#duree").closest("label")); hide(q("#max") && q("#max").closest("label"));
  var vf = q('input[name="velo"]'); hide(vf && vf.closest("fieldset"));
  var du = q("#duree"); if (du) du.value = "1.5";
  /* Amis déjà partants (créer une partie) */
  if (lead) { var cl = q(".pp-clubdd"), fb = document.createElement("div"); fb.className = "pp-fr-wrap"; fb.innerHTML = PP_FRIENDS_BOX(); var al = q("#allure"), mi = q(".lv-more-in");
    /* 5 champs visibles : les places restent en vue, les amis déjà partants sont sous « Plus d'options » */
    if (mi) { mi.insertBefore(fb, mi.firstChild); var pl = document.createElement("p"); pl.className = "pp-places num"; al.closest("label").after(pl); } else (al && al.closest("label") || cl).after(fb); }
  var places = function(){ var x = q(".pp-places"); if (x) x.textContent = "👥 " + PPT("places")(0, PP_MAX()) + " · " + PPT("lookFor")(PP_MAX() - 1 - (demande.ppFriends || []).length); };
  var sync = function(kind){
    PP_APPLY(); places();
    if (he) he.value = demande.heure;
    var li = q("#lieu"); if (li && !PP_TOWN_MODE()) li.value = demande.lieu;
    var mx = q("#max"); if (mx) { mx.min = "2"; mx.value = String(PP_MAX()); }
    var c = PADEL_CLUB[demande.clubs[0]];
    if (lead && c) {
      /* L'adresse vient du club : on remplit les champs cachés du point de RDV (sports/live.js) et le point sur la carte */
      var r = q("#lv-rdv"), a = q("#lv-adr");
      if (r) { r.value = c.name.slice(0, 120); if (a) a.value = c.adr.slice(0, 160); r.dispatchEvent(new Event("input", {bubbles:true})); }
      if (typeof SG_PINS !== "undefined") SG_PINS.ride = {lat:c.lat, lng:c.lng};
      if (kind === "club") { var fw = q(".pp-fr-wrap"); if (fw) { fw.innerHTML = PP_FRIENDS_BOX(); } }
    }
    f.dispatchEvent(new Event("input", {bubbles:true}));
  };
  if (!PADEL_BE()) { var sc = document.createElement("p"); sc.className = "hint pp-scale"; sc.textContent = PADEL_WORLD[LANG] || PADEL_WORLD.fr; var a1 = q("#allure"); if (a1) a1.closest("label").after(sc); }
  PP_WIRE(f, sync);
  f.addEventListener("change", function(e){
    var t = e.target; if (!t) return;
    if (t.id === "pp-single") { demande.ppSingle = t.checked; var fw = q(".pp-fr-wrap"); if (fw) fw.innerHTML = PP_FRIENDS_BOX(); sync(); return; }
    if (t.dataset && t.dataset.ppFriend != null) {
      var ids = []; f.querySelectorAll("[data-pp-friend]").forEach(function(x){ if (x.checked) ids.push(x.dataset.ppFriend); });
      var max = PP_MAX() - 2, er = q(".pp-fr-err");
      if (ids.length > max) { t.checked = false; ids = ids.filter(function(x){ return x !== t.dataset.ppFriend; }); er.textContent = PPT("friendsMax")(max); er.hidden = false; } else er.hidden = true;
      demande.ppFriends = ids; var lk = q(".pp-look"); if (lk) lk.textContent = PPT("lookFor")(PP_MAX() - 1 - ids.length); places();
    }
  });
  /* Avant les autres contrôles (point de RDV de live.js, point exact de carte-rdv.js) */
  f.addEventListener("submit", function(e){ sync(); if (!PP_CHECK(f)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  sync();
}
/* La partie créée garde ses créneaux encore possibles, son club et les amis cochés */
var _ppCreate = createRide;
createRide = function(d){
  var id = _ppCreate.apply(this, arguments);
  if (!PP_ON()) return id;
  var g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return id;
  var c = PADEL_CLUB[(d.clubs || [])[0]];
  g.duree = 1.5; g.max = PP_MAX(); g.velo = "route";
  if (c) { g.ppClub = c.id; g.rdv = c.name; g.adr = c.adr; g.lat = c.lat; g.lng = c.lng; }
  var sl = (d.slots || []).slice(); g.heure = sl[0] || g.heure; g.creneaux = sl.length > 1 ? sl.slice(1) : null;
  var fr = (d.ppFriends || []).slice(0, Math.max(0, g.max - 2));
  var S = typeof SG_LV !== "undefined" && SG_LV.S;
  if (S && S.uid) g.ppFriends = fr;
  else fr.forEach(function(k){ var p = String(k).split(" "); g.membres.push([p[0], p.slice(1).join(" "), d.allure, 0]); g.ppAdded = (g.ppAdded || {}); g.ppAdded[k] = ME.prenom; });
  demande.ppFriends = [];
  return id;
};
/* Mode réel : une fois la partie enregistrée (sports/live.js), on enregistre ses créneaux possibles et on ajoute les amis */
function SG_AFTER_RIDE(g, id){
  if (!PP_ON() || typeof SG_LV === "undefined" || !SG_LV.sb) return;
  var sb = SG_LV.sb, jobs = [];
  if (g.creneaux && g.creneaux.length) { PP.cr[id] = g.creneaux.slice(); jobs.push(sb.from("rides").update({creneaux:g.creneaux}).eq("id", id).then(function(r){ if (r.error) console.warn("SportsGroup", r.error); })); }
  else PP.cr[id] = [];
  if (g.ppFriends && g.ppFriends.length) {
    var n = g.ppFriends.length;
    jobs.push(sb.rpc("sg_padel_add_friends", {p_ride:id, p_ids:g.ppFriends}).then(function(r){ if (r.error) { toast(PPT("friendsErr")); return; } toast(PPT("friendsDone")(n)); }));
  }
  if (jobs.length) Promise.all(jobs).then(function(){ delete PP.ab[id]; if (SG_LV.reload) SG_LV.reload(); });
}

/* ---------- Recherche : on compare aux créneaux et aux clubs choisis ---------- */
var _ppCompat = compat;
compat = function(g, d, o){
  if (!PP_ON() || !d || !g || (typeof isVirt === "function" && isVirt(g)) || !d.clubs || !d.slots) return _ppCompat.apply(this, arguments);
  PP_INIT();
  var gs = PP_GSLOTS(g), slots = d.slots.length ? d.slots : [d.heure], bestG = gs[0], bestD = slots[0], bd = 1e9;
  gs.forEach(function(a){ slots.forEach(function(b){ var x = Math.abs(PP_MIN(a) - PP_MIN(b)); if (x < bd) { bd = x; bestG = a; bestD = b; } }); });
  var pos = PP_POS(g), clubs = d.clubs.map(function(id){ return PADEL_CLUB[id]; }).filter(Boolean), near = null, nk = 1e9;
  clubs.forEach(function(c){ var k = PP_KM(pos, c); if (k < nk) { nk = k; near = c; } });
  var gc = PP_CLUB_OF(g), same = !!(gc && d.clubs.indexOf(gc.id) >= 0) || (near && nk < .3);
  var wide = (o && o.wide) || 0;
  if (near && !same && nk > (wide === 2 ? 200 : wide ? 80 : 15)) return null;
  var g2 = Object.create(g); g2.heure = bestG;
  var d2 = Object.assign({}, d, {heure:bestD, anyDur:true, velo:g.velo, lieu:near ? near.town : d.lieu});
  if (!LIEUX[d2.lieu]) d2.lieu = d.lieu;
  var r = _ppCompat.call(this, g2, d2, o);
  if (!r || r.hidden || r.profHidden || !r.why) return r;
  r.g = g; if (!near) return r;   /* recherche par ville : la distance à la ville suffit */
  var km0 = Math.round(distKm(g.lieu, d2.lieu)), sp = T("samePlace")(lieu(g.lieu)), fp = T("farPlace")(km0), at = -1;
  r.why = r.why.filter(function(w, i){ var hit = w.t === sp || w.t === fp; if (hit && at < 0) at = i; return !hit; });
  var item = same ? {ok:true, t:PPT("atClub")((gc || near).name)} : gc ? {ok:false, tol:nk <= 15, t:PPT("otherClub")(gc.name, Math.round(nk))} : {ok:nk < 5, tol:nk >= 5 && nk <= 15, t:PPT("nearClub")(lieu(g.lieu))};
  r.why.splice(at < 0 ? 0 : at, 0, item);
  /* Score : la distance réelle au club remplace celle entre villes */
  r.score = Math.max(0, Math.min(100, Math.round(r.score + km0 * 1.2 - (same ? 0 : nk * 1.2))));
  r.fit = !r.full && r.why.every(function(w){ return w.ok || w.tol; });
  return r;
};

/* ---------- Page d'une partie : club, adresse, lien du club, créneaux encore possibles, amis ajoutés ---------- */
function PP_GROUP(id){
  var g = GROUPES.find(function(x){ return x.id === id; }), h1 = document.querySelector("#main h1");
  if (!g || !h1 || document.querySelector("#main .pp-info") || (typeof isVirt === "function" && isVirt(g))) return;
  var c = PP_CLUB_OF(g), cr = (g.creneaux || []).filter(function(x){ return x !== g.heure; }), S = typeof SG_LV !== "undefined" && SG_LV.S;
  var html = "";
  if (c || g.rdv) html += '<p class="pp-club">🎾 <b>' + esc(PPT("clubLine")) + "</b> : " + esc(c ? c.name : g.rdv) + (c || g.adr ? '<br><small class="muted">' + esc(c ? c.adr : g.adr) + "</small>" : "") + "</p>" +
    (c && c.site ? '<p><a class="btn btn-ghost pp-site" href="' + esc(c.site) + '" target="_blank" rel="noopener noreferrer">' + esc(PPT("siteBtn")) + "</a></p>" : '<p class="hint">' + esc(PPT("noSite")) + "</p>");
  if (cr.length) {
    html += '<p class="pp-cr"><b>' + esc(PPT("crLine")) + "</b> : " + [g.heure].concat(cr).map(PP_SLOTLAB).map(esc).join(", ") + "</p>";
    if (g.leaderMe && S && S.uid && /^[0-9a-f-]{36}$/.test(g.id)) html += '<div class="pp-fix"><small class="muted">' + esc(PPT("crLead")) + "</small><div class=\"row\">" +
      [g.heure].concat(cr).map(function(hh){ return '<button type="button" class="btn btn-ghost" data-pp-fix="' + esc(hh) + '">' + esc(PPT("crFix")(PP_SHORT(hh))) + "</button>"; }).join("") + "</div></div>";
  }
  if (!html) return;
  var box = document.createElement("section"); box.className = "card stack pp-info"; box.style.gap = "6px"; box.innerHTML = html;
  var head = h1.closest("section") || h1.parentNode; head.after(box);
  box.querySelectorAll("[data-pp-fix]").forEach(function(b){ b.addEventListener("click", function(){
    b.disabled = true;
    SG_LV.sb.rpc("sg_padel_fix_slot", {p_ride:g.id, p_heure:PP_SHIFT(g, b.dataset.ppFix, true)}).then(function(r){ b.disabled = false;
      if (r.error) { toast(r.error.message || String(r.error)); return; } PP.cr[g.id] = []; toast(PPT("crFixed")); SG_LV.reload(); }); }); });
}
function PP_ADDED(id){
  var g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return;
  var map = PP.ab[id] || {}, S = typeof SG_LV !== "undefined" && SG_LV.S;
  document.querySelectorAll("#main .member").forEach(function(row){
    var who = row.querySelector(".who"), b = who && who.querySelector("b"); if (!b || who.querySelector(".pp-added")) return;
    var by = null;
    if (g.ppAdded) by = g.ppAdded[b.textContent.trim()] || null;
    else { var mid = row.querySelector(".av.me") && S ? S.uid : null; if (!mid) { var m = g.membres.find(function(x){ return key(x) === b.textContent.trim(); }); mid = m && m[4]; }
      var aid = mid && map[mid]; if (aid) { var p = aid === (S && S.uid) ? {prenom:ME.prenom} : S && S.people.get(aid); by = p ? p.prenom : null; } }
    if (!by) return;
    var sm = document.createElement("small"); sm.className = "pp-added"; sm.textContent = "🤝 " + PPT("addedBy")(by); who.appendChild(document.createElement("br")); who.appendChild(sm);
  });
}
/* Mode réel : créneaux possibles (rides.creneaux) et « ajouté par » (ride_members.added_by), lus à part pour ne rien casser
   si la base n'a pas encore ces colonnes (schema.sql pas encore recollé) */
function PP_FETCH(){
  var S = typeof SG_LV !== "undefined" && SG_LV.S; if (!S || !S.uid || !SG_LV.sb) return;
  var ids = GROUPES.filter(function(g){ return g.live && /^[0-9a-f-]{36}$/.test(g.id) && !PP.asked[g.id]; }).map(function(g){ return g.id; });
  if (!ids.length) return;
  ids.forEach(function(id){ PP.asked[id] = 1; });
  var mine = ids.filter(function(id){ return joined.has(id); });
  Promise.all([SG_LV.sb.from("rides").select("id,creneaux").in("id", ids),
               mine.length ? SG_LV.sb.from("ride_members").select("ride_id,user_id,added_by").in("ride_id", mine).not("added_by", "is", null) : {data:[]}]).then(function(res){
    var any = false;
    if (!res[0].error) (res[0].data || []).forEach(function(r){ var v = (r.creneaux || []).map(function(x){ return String(x).slice(0, 5); }); PP.cr[r.id] = v; if (v.length) any = true; });
    if (!res[1].error) (res[1].data || []).forEach(function(r){ (PP.ab[r.ride_id] = PP.ab[r.ride_id] || {})[r.user_id] = r.added_by; any = true; });
    if (any && typeof rerender === "function") rerender();
  });
}
/* Les créneaux enregistrés sont à l'heure du club ; on les montre à l'heure de l'appareil, comme g.heure (sports/monde.js) */
function PP_SHIFT(g, h, back){ if (!g.heureL || g.heureL === g.heure) return h; var d = PP_MIN(g.heure) - PP_MIN(g.heureL), m = ((PP_MIN(h) + (back ? -d : d)) % 1440 + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
function PP_PREP(){ GROUPES.forEach(function(g){ if (PP.cr[g.id] && PP.cr[g.id].length) g.creneaux = PP.cr[g.id].map(function(h){ return PP_SHIFT(g, h); }); else if (PP.cr[g.id]) g.creneaux = null; }); }

/* Carte d'une partie : le club au lieu de la ville, les autres créneaux encore possibles, plus de type de partie */
var _ppTile = rideTile;
rideTile = function(g){
  var h = _ppTile.apply(this, arguments);
  if (!PP_ON() || !g || (typeof isVirt === "function" && isVirt(g)) || (typeof isEv === "function" && isEv(g))) return h;
  h = h.replace(/<span class="chip velo">[^<]*<\/span>/, "");
  var c = PP_CLUB_OF(g); if (c) h = h.replace(/(<p class="muted" style="font-size:14px">)[^·<]*·/, "$1🎾 " + esc(c.name) + " ·");
  var cr = (g.creneaux || []).filter(function(x){ return x !== g.heure; });
  if (cr.length) h = h.replace("<b>" + g.heure + "</b>", "<b>" + g.heure + '</b><small class="pp-alt">' + esc(PPT("crOthers")(cr.join(", "))) + "</small>");
  return h;
};

var _ppGroupe = vGroupe;
vGroupe = function(id){ var h = _ppGroupe.apply(this, arguments); return PP_ON() ? h.replace(/<span class="chip velo">[^<]*<\/span>/, "") : h; };

/* ---------- Branchement ---------- */
var _ppRender = render;
render = function(){
  if (PP_ON()) { PP_INIT(); PP_PREP(); }
  _ppRender.apply(this, arguments);
  if (!PP_ON()) return;
  try {
    var h = (location.hash || "#accueil").slice(1);
    if (h === "accueil" || h === "" || h === "trouver") PP_HQ_WIRE();
    if (h === "trouver" || h === "publier") PP_FORM(h);
    if (h.indexOf("groupe-") === 0) { PP_GROUP(h.slice(7)); PP_ADDED(h.slice(7)); }
    PP_FETCH();
  } catch(e) { console.warn("SportsGroup padel", e); }
};
