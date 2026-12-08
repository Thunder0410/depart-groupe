/* ---------- Profil public d'un membre (sports/profile.js, injecté par build.py) ----------
   Partout où un membre apparaît (fiche d'un groupe, mes cyclos, compagnons de route, avis, défis, messages),
   sa photo et son nom deviennent un lien vers #membre-<nom>. La page profil montre :
   - ses sports, son allure cible, sa référence de niveau arrondie, son niveau de confiance (jamais le score ; caché quand
     le drapeau « confiance » est éteint) et trois chiffres sûrs : groupes rejoints, groupes créés, partenaires différents ;
   Depuis le 08/12/2026, la fiche est ouverte à tous les membres connectés (drapeau « profil » allumé en mode test).
   - les boutons favoris (liste blanche) et évités (liste noire), visibles par toi seul ;
   - vos sorties en commun et ses prochaines sorties.
   Jamais montré : le poids, le score exact, les avis un par un, ses propres listes. La personne évitée n'en sait rien.
   Données fictives : les membres de la démo n'ont qu'un prénom, une initiale, une allure et un nombre de sorties ;
   le reste (sports, ancienneté, sorties en commun) est tiré du nom de façon stable. */
var MP_L = {
fr:{eyebrow:"Profil public", meTitle:"Ton profil public", meLead:"Voici ce que les autres voient quand ils touchent ta photo ou ton nom.",
  since:"Membre depuis", area:"Départs habituels", sportsT:"Sports", refT:"Référence de niveau", refNote:"valeur arrondie", ambT:"Ambiance préférée",
  target:"cible", groupRides:"sorties de groupe", together:"ensemble",
  white:"★ Favoris · liste blanche", black:"Évités · liste noire", avoiding:function(k){ return "Tu évites " + k + "."; }, unavoid:"Ne plus éviter",
  commonT:"Vos sorties en commun", cRides:"sorties ensemble",
  last:"Dernière sortie ensemble", next:"Prochaine sortie ensemble", none:"Vous n'avez pas encore fait de sortie ensemble.", noneHint:"Rejoins une de ses prochaines sorties pour faire connaissance.",
  upT:"Ses prochaines sorties", meUpT:"Tes prochaines sorties", upNone:"Aucune sortie prévue pour l'instant.", alsoYou:"✓ toi aussi", upHidden:"Tant que tu l'évites, ces groupes ne te sont plus proposés.",
  trustTxt:function(k){ return "Niveau donné par les avis anonymes des cyclos qui ont roulé avec " + k.replace(/\.$/, "") + ". Le score exact n'est jamais affiché."; },
  meTrust:"Les autres voient ton niveau, jamais ton score.", critOk:"RAS", critWork:"en progrès", critNew:"Pas encore assez d'avis pour un détail.", critLocked:"Le détail par critère est réservé à Plus.",
  priv:function(k){ return "🔒 Jamais affiché : son poids, son score exact, les avis reçus un par un et ses propres listes. " + k + " ne sait pas si tu l'as mis dans tes favoris ou tes évités (sauf si vous êtes favoris l'un de l'autre et que tu partages ton agenda avec tes amis)."; },
  mePriv:"🔒 Jamais affiché : ton poids, ton score exact, les avis reçus un par un, tes favoris et tes évités.",
  visT:"Ce que les autres voient de toi", visLead:"Ta vitrine : c'est cette page que voient les membres qui touchent ta photo ou ton nom. Pour changer un réglage, touche « Modifier mon profil ».", vPhoto:"Ta photo", vNoPhoto:"Pas de photo : ton initiale", vAgenda:"Ton agenda de disponibilités", vRefs:"Tes références de niveau", vStory:"Toi sur les stories des autres", yes:"Oui", no:"Non (silhouette grise)", edit:"Modifier mon profil", notFound:"Ce profil n'est plus disponible.", report:"Signaler ce profil (photo, comportement)", reported:"Merci. L'équipe vérifie sous 24 h, la personne n'est pas prévenue.", see:function(k){ return "Voir le profil de " + k; }},
nl:{eyebrow:"Openbaar profiel", meTitle:"Je openbaar profiel", meLead:"Dit zien anderen wanneer ze op je foto of je naam tikken.",
  since:"Lid sinds", area:"Vaste vertrekplaatsen", sportsT:"Sporten", refT:"Niveaureferentie", refNote:"afgeronde waarde", ambT:"Favoriete sfeer",
  target:"doel", groupRides:"groepsritten", together:"samen",
  white:"★ Favorieten · witte lijst", black:"Vermeden · zwarte lijst", avoiding:function(k){ return "Je vermijdt " + k + "."; }, unavoid:"Niet meer vermijden",
  commonT:"Jullie gedeelde ritten", cRides:"ritten samen",
  last:"Laatste rit samen", next:"Volgende rit samen", none:"Jullie hebben nog geen rit samen gedaan.", noneHint:"Rij mee met een van zijn of haar volgende ritten om kennis te maken.",
  upT:"Volgende ritten", meUpT:"Je volgende ritten", upNone:"Nog geen rit gepland.", alsoYou:"✓ jij ook", upHidden:"Zolang je deze persoon vermijdt, worden deze groepen je niet meer voorgesteld.",
  trustTxt:function(k){ return "Niveau op basis van de anonieme beoordelingen van wie met " + k + " heeft gereden. De exacte score wordt nooit getoond."; },
  meTrust:"Anderen zien je niveau, nooit je score.", critOk:"OK", critWork:"in opbouw", critNew:"Nog niet genoeg beoordelingen voor details.", critLocked:"Details per criterium zijn voorbehouden aan Plus.",
  priv:function(k){ return "🔒 Nooit getoond: gewicht, exacte score, afzonderlijke beoordelingen en eigen lijsten. " + k + " weet niet of je hem of haar bij je favorieten of vermeden personen hebt gezet (behalve als jullie elkaars favoriet zijn en je je agenda met je vrienden deelt)."; },
  mePriv:"🔒 Nooit getoond: je gewicht, je exacte score, afzonderlijke beoordelingen, je favorieten en vermeden personen.",
  visT:"Wat anderen van je zien", visLead:"Je etalage: deze pagina zien leden die op je foto of naam tikken. Om een instelling te wijzigen, tik op « Mijn profiel bewerken ».", vPhoto:"Je foto", vNoPhoto:"Geen foto: je initiaal", vAgenda:"Je beschikbaarheden", vRefs:"Je niveaureferenties", vStory:"Jij op de stories van anderen", yes:"Ja", no:"Nee (grijs silhouet)", edit:"Mijn profiel bewerken", notFound:"Dit profiel is niet meer beschikbaar.", report:"Dit profiel melden (foto, gedrag)", reported:"Bedankt. Het team controleert binnen 24 u, de persoon krijgt geen melding.", see:function(k){ return "Profiel van " + k + " bekijken"; }},
en:{eyebrow:"Public profile", meTitle:"Your public profile", meLead:"This is what others see when they tap your photo or your name.",
  since:"Member since", area:"Usual starts", sportsT:"Sports", refT:"Level benchmark", refNote:"rounded value", ambT:"Favourite vibe",
  target:"target", groupRides:"group rides", together:"together",
  white:"★ Favourites · whitelist", black:"Avoided · blacklist", avoiding:function(k){ return "You're avoiding " + k + "."; }, unavoid:"Stop avoiding",
  commonT:"Your rides together", cRides:"rides together",
  last:"Last ride together", next:"Next ride together", none:"You haven't ridden together yet.", noneHint:"Join one of their upcoming rides to get to know them.",
  upT:"Upcoming rides", meUpT:"Your upcoming rides", upNone:"No ride planned yet.", alsoYou:"✓ you too", upHidden:"While you avoid them, these groups are no longer suggested to you.",
  trustTxt:function(k){ return "Level based on anonymous reviews from riders who rode with " + k.replace(/\.$/, "") + ". The exact score is never shown."; },
  meTrust:"Others see your level, never your score.", critOk:"All good", critWork:"improving", critNew:"Not enough reviews yet for details.", critLocked:"The per-criterion detail is a Plus feature.",
  priv:function(k){ return "🔒 Never shown: their weight, exact score, individual reviews and their own lists. " + k + " doesn't know whether you added them to your favourites or avoided list (unless you are each other's favourites and you share your schedule with your friends)."; },
  mePriv:"🔒 Never shown: your weight, your exact score, individual reviews, your favourites and avoided list.",
  visT:"What others see of you", visLead:"Your showcase: this is the page members see when they tap your photo or name. To change a setting, tap « Edit my profile ».", vPhoto:"Your photo", vNoPhoto:"No photo: your initial", vAgenda:"Your availability", vRefs:"Your level benchmarks", vStory:"You on other people's stories", yes:"Yes", no:"No (grey silhouette)", edit:"Edit my profile", notFound:"This profile is no longer available.", report:"Report this profile (photo, behaviour)", reported:"Thanks. The team checks within 24 h; the person isn't notified.", see:function(k){ return "See " + k + "'s profile"; }},
de:{eyebrow:"Öffentliches Profil", meTitle:"Dein öffentliches Profil", meLead:"Das sehen andere, wenn sie auf dein Foto oder deinen Namen tippen.",
  since:"Mitglied seit", area:"Übliche Startorte", sportsT:"Sportarten", refT:"Leistungsreferenz", refNote:"gerundeter Wert", ambT:"Bevorzugte Stimmung",
  target:"Ziel", groupRides:"Gruppenfahrten", together:"zusammen",
  white:"★ Favoriten · weiße Liste", black:"Gemieden · schwarze Liste", avoiding:function(k){ return "Du meidest " + k + "."; }, unavoid:"Nicht mehr meiden",
  commonT:"Eure gemeinsamen Ausfahrten", cRides:"Ausfahrten zusammen",
  last:"Letzte gemeinsame Ausfahrt", next:"Nächste gemeinsame Ausfahrt", none:"Ihr seid noch nicht zusammen gefahren.", noneHint:"Fahr bei einer der nächsten Ausfahrten mit, um euch kennenzulernen.",
  upT:"Nächste Ausfahrten", meUpT:"Deine nächsten Ausfahrten", upNone:"Noch keine Ausfahrt geplant.", alsoYou:"✓ du auch", upHidden:"Solange du diese Person meidest, werden dir diese Gruppen nicht mehr vorgeschlagen.",
  trustTxt:function(k){ return "Stufe aus den anonymen Bewertungen derer, die mit " + k + " gefahren sind. Der genaue Wert wird nie angezeigt."; },
  meTrust:"Andere sehen deine Stufe, nie deinen Wert.", critOk:"OK", critWork:"im Aufbau", critNew:"Noch nicht genug Bewertungen für Details.", critLocked:"Die Details pro Kriterium gibt es mit Plus.",
  priv:function(k){ return "🔒 Nie angezeigt: Gewicht, genauer Wert, einzelne Bewertungen und eigene Listen. " + k + " weiß nicht, ob du die Person zu deinen Favoriten oder Gemiedenen hinzugefügt hast (außer ihr seid gegenseitig Favoriten und du teilst deinen Kalender mit deinen Freunden)."; },
  mePriv:"🔒 Nie angezeigt: dein Gewicht, dein genauer Wert, einzelne Bewertungen, deine Favoriten und Gemiedenen.",
  visT:"Was andere von dir sehen", visLead:"Dein Schaufenster: Diese Seite sehen Mitglieder, die auf dein Foto oder deinen Namen tippen. Um eine Einstellung zu ändern, tippe auf « Mein Profil bearbeiten ».", vPhoto:"Dein Foto", vNoPhoto:"Kein Foto: deine Initiale", vAgenda:"Deine Verfügbarkeit", vRefs:"Deine Referenzwerte", vStory:"Du in den Stories anderer", yes:"Ja", no:"Nein (graue Silhouette)", edit:"Mein Profil bearbeiten", notFound:"Dieses Profil ist nicht mehr verfügbar.", report:"Dieses Profil melden (Foto, Verhalten)", reported:"Danke. Das Team prüft innerhalb von 24 Std., die Person wird nicht benachrichtigt.", see:function(k){ return "Profil von " + k + " ansehen"; }}
};
function MP_T(){ return MP_L[LANG] || MP_L.fr; }
function MP_SLUG(k){ return String(k).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function MP_HASH(s){ var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
var MP_NAME_RX = /^[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'’-]+ [A-ZÀ-ÖØ-Þ]\.$/;
var MP_SEEN = {};
function MP_MEKEY(){ return ME.prenom + " " + ME.init; }
function MP_DEF(n){ try { return eval("typeof " + n) !== "undefined" ? eval(n) : null; } catch(e) { return null; } }

/* Tous les membres connus : membres des groupes (avec leurs groupes), puis listes annexes, puis noms vus à l'écran */
function MP_FIND(slug){
  var hit = null;
  GROUPES.forEach(function(g){ g.membres.forEach(function(m){ if (MP_SLUG(key(m)) !== slug) return;
    if (!hit) hit = {k:key(m), m:m, groups:[]}; if (hit.groups.indexOf(g) < 0) hit.groups.push(g); }); });
  if (hit) return hit;
  var past = MP_DEF("PAST"), sugg = MP_DEF("SUGG"), lists = [MP_DEF("POOL") || [], past ? past.membres : [], sugg ? sugg.map(function(x){ return x[0]; }) : [], MP_DEF("FILLEULS") || []];
  lists.forEach(function(L){ L.forEach(function(m){ if (!hit && MP_SLUG(key(m)) === slug) hit = {k:key(m), m:m, groups:[]}; }); });
  if (hit) return hit;
  var names = Object.keys(MP_SEEN).map(function(s){ return MP_SEEN[s]; })
    .concat((SAISON.podium || []).map(function(p){ return p[0]; }), (MP_DEF("RALLY") || []).map(function(p){ return p[0]; }));
  names.forEach(function(k){ if (!hit && MP_SLUG(k) === slug && k !== MP_MEKEY()) { var h = MP_HASH(k), p = k.split(" "); hit = {k:k, m:[p[0], p[1], 22 + h % 9, 6 + h % 70], groups:[]}; } });
  return hit;
}
function MP_ME(){
  return {k:MP_MEKEY(), m:[ME.prenom, ME.init, ME.cible, SAISON.sorties || 12], groups:GROUPES.filter(function(g){ return joined.has(g.id); }), me:true};
}

/* Données dérivées */
function MP_DATE(d, opt){ return new Intl.DateTimeFormat(LANGS[LANG], opt || {day:"numeric", month:"long"}).format(d); }
function MP_SPORTS(e){
  if (e.me) { var a = (typeof SG_LOGGED === "function" && SG_LOGGED()) ? SG_LOAD() : null; if (a && a.sports && a.sports.length) return a.sports.filter(function(k){ return SPORTS[k]; }); }
  var all = SPORT_GROUPS.main.concat(SPORT_GROUPS.others).filter(function(k){ return SPORTS[k] && k !== SPORT_KEY; });
  var h = MP_HASH(e.k), out = [SPORT_KEY], n = e.me ? 0 : h % 3;
  for (var i = 0; i < n; i++) { var k = all[(h >>> (4 + i * 5)) % all.length]; if (out.indexOf(k) < 0) out.push(k); }
  return out;
}
function MP_COMMON(e){
  var k = e.k, h = MP_HASH(k), S = SAISON, pod = (S.podium || []).filter(function(p){ return p[0] === k; })[0];
  var past = MP_DEF("PAST"), inPast = past && past.membres.some(function(m){ return key(m) === k; });
  var n = pod ? pod[1] : (h % 5 === 0 ? 0 : h % 4);
  if (inPast && n < 1) n = 1;
  var last = null;
  if (inPast) last = {nom:past.nom, d:new Date(past.jour + "T12:00:00")};
  else if (n) { var recs = (S.records || []).filter(function(r){ return r.g; }), nm = recs.length ? recs[h % recs.length].g : (e.groups[0] ? gname(e.groups[0]) : "");
    last = {nom:nm, d:new Date(2026, 5 + (h >>> 3) % 6, 1 + (h >>> 7) % 27, 12)}; }
  return {n:n, last:last,
          next:e.groups.filter(function(g){ return joined.has(g.id); }).sort(MP_SORT)[0] || null};
}
/* Chiffres sûrs de la fiche (Martin, 08/12/2026) : groupes rejoints, groupes créés, partenaires différents.
   Plus de km ni d'heures estimés. Démo : tirés du nom (moi : ma saison) ; mode test : sg_member_counts (sports/live.js). null = en cours. */
function MP_COUNTS(e){
  if (e.me) return {joined:SAISON.rejoints || 0, led:SAISON.crees || 0, partners:SAISON.croises || 0};
  var h = MP_HASH(e.k + "@"), n = e.m[3] || 0, led = Math.round(n * ((h % 4) / 10));
  return {joined:n - led, led:led, partners:Math.max(n ? 1 : 0, Math.round(n * 0.5) + h % 5)};
}
/* Nom affiché → clé du membre (démo : « Prénom I. » ; mode test : tous les prénoms connus, même sans initiale) */
function MP_KEYOF(txt){ return MP_NAME_RX.test(txt) ? txt : null; }
function MP_PENDING(){ return false; }
function MP_SORT(a, b){ return (WEEK.indexOf(a.jour) - WEEK.indexOf(b.jour)) || (a.heure < b.heure ? -1 : 1); }
function MP_SINCE(e){ if (e.me) { var ac = (typeof SG_LOGGED === "function" && SG_LOGGED()) ? SG_LOAD() : null; return MP_DATE(ac && ac.created ? new Date(ac.created) : new Date(2026, 2, 1), {month:"long", year:"numeric"}); }
  var h = MP_HASH(e.k + "#"), y = e.m[3] > 60 ? 2024 : e.m[3] > 15 ? 2025 : 2026, mo = y === 2026 ? h % 10 : h % 12;
  return MP_DATE(new Date(y, mo, 1), {month:"long", year:"numeric"}); }
function MP_AREA(e){ var c = {}; e.groups.forEach(function(g){ if (!isVirt(g)) c[g.lieu] = (c[g.lieu] || 0) + 1; });
  var ks = Object.keys(c).sort(function(a, b){ return c[b] - c[a]; }); return ks.slice(0, 2).map(lieu).join(", "); }
function MP_AMB(e){ var gs = e.groups.filter(function(g){ return !isEv(g); }); if (!gs.length || typeof nervOf !== "function") return "";
  var c = [0, 0, 0, 0, 0]; gs.forEach(function(g){ c[nervOf(g)]++; }); return T("nerv")[c.indexOf(Math.max.apply(null, c))]; }
function MP_REF(e){
  if (typeof REF_SHORT !== "function") return "";
  if (e.me) { var r = REF_ME(); return r ? REF_SHORT(SPORT_KEY, r) : REF_SHORT(SPORT_KEY, REF_EST(SPORT_KEY, ME.cible)); }
  return REF_SHORT(SPORT_KEY, REF_EST(SPORT_KEY, e.m[2]));
}

/* Vue #membre-<slug> */
function SG_MEMBER_VIEW(slug){
  var M = MP_T(), e = slug === "moi" ? MP_ME() : MP_FIND(slug);
  if (e && !e.me && e.k === MP_MEKEY()) e = MP_ME();
  if (!e) return '<button class="back" data-back>' + T("back") + '</button><h1>' + (MP_PENDING(slug) ? "…" : M.notFound) + "</h1>";
  var k = e.k, m = e.m, f = !e.me && favs.has(k), b = !e.me && blocked.has(k);
  var lvl = e.me ? lvlOfScore(trustScore()) : trustLvl(m), C = e.me ? null : MP_COMMON(e), ref = (typeof SG_ON !== "function" || SG_ON("refs")) ? MP_REF(e) : "", amb = MP_AMB(e), area = MP_AREA(e);
  var trustOn = typeof SG_ON !== "function" || SG_ON("confiance"), N = MP_COUNTS(e), SL = SG_SURE_LABELS(), cnt = function(v){ return v == null ? "…" : fmtN(v); };
  var ups = e.groups.slice().sort(MP_SORT);
  var tags = (f ? ' <span class="tag" style="color:var(--warn)">' + T("favTag") + "</span>" : "") + (b ? ' <span class="tag" style="color:var(--muted)">' + T("avoidedTag") + "</span>" : "") + (e.me ? ' <span class="tag">' + T("you") + "</span>" : "");
  var kv = function(l, v){ return v ? '<div class="kv"><span class="muted">' + l + "</span><b>" + v + "</b></div>" : ""; };
  var head = '<button class="back" data-back>' + T("back") + "</button>" +
    '<div class="mp-head"><span class="av mp-av' + (e.me ? " me" : "") + (f ? " mp-fav" : "") + '" aria-hidden="true">' + esc(m[0][0]) + "</span>" +
    '<div class="stack" style="gap:4px;min-width:0"><span class="eyebrow">' + (e.me ? M.meTitle : M.eyebrow) + "</span><h1>" + esc(k) + "</h1>" +
    '<div class="mp-badges">' + (trustOn ? tBadge(lvl) : "") + (e.me && plus ? ' <span class="plusb">Plus</span>' : "") + tags + "</div>" +
    (e.me && typeof SG_PROFILE === "function" ? '<button class="btn btn-main mp-edit-top" data-mp-edit>✎ ' + M.edit + "</button>" : "") + "</div></div>";
  var facts = '<div class="facts num mp-facts"><div><b>' + SPORT_NUM(m[2]) + "</b><small>" + M.target + " · " + SPORT_UNIT() + "</small></div>" +
    "<div><b>" + cnt(N && N.joined) + "</b><small>" + SL[0] + "</small></div>" +
    "<div><b>" + cnt(N && N.led) + "</b><small>" + SL[1] + "</small></div>" +
    "<div><b>" + cnt(N && N.partners) + "</b><small>" + SL[2] + "</small></div>" + "</div>";
  var vis = e.me ? MP_VIS() : "";
  var about = '<section class="card stack mp-about">' + (e.me && !vis ? '<p class="muted" style="font-size:14px">' + M.meLead + "</p>" : "") +
    '<div class="mp-sports" aria-label="' + M.sportsT + '">' + MP_SPORTS(e).map(function(s){ return '<span class="chip mp-sp' + (s === SPORT_KEY ? " on" : "") + '">' + (SPORT_EMBLEM[s] || "") + SPORTS[s].name[LANG] + "</span>"; }).join("") + "</div>" +
    kv(M.refT, ref ? esc(ref) + ' <small class="muted">· ' + M.refNote + "</small>" : "") + kv(M.area, esc(area)) + kv(M.ambT, amb) + kv(M.since, MP_SINCE(e)) + "</section>";

  var lists = "";
  if (!e.me) {
    var al = favs.get(k);
    lists = '<section class="card stack mp-side mp-lists"><div><h2>' + T("listsEyebrow") + '</h2><p class="muted" style="font-size:13.5px">' + T("nobodyNotified") + "</p></div>" +
      '<div class="mp-list"><b>' + M.white + '</b><p class="muted">' + T("favText") + "</p>" +
        '<button class="btn ' + (f ? "btn-ghost" : "btn-main") + '" data-fav="' + esc(k) + '" aria-pressed="' + f + '">' + (f ? T("removeFav") : STAR + " " + T("addFav")) + "</button>" +
        (f ? '<label class="switch" for="mp-alert"><input type="checkbox" id="mp-alert" data-alert="' + esc(k) + '"' + (al ? " checked" : "") + "> " + T("alertMe") + "</label>" : "") + "</div>" +
      '<div class="mp-list"><b>' + M.black + '</b><p class="muted">' + T("avoidText") + "</p>" +
        (b ? '<p class="mp-avoiding">' + HIDE + esc(M.avoiding(k.replace(/\.$/, ""))) + '</p><button class="btn btn-ghost" data-block="' + esc(k) + '">' + M.unavoid + "</button>"
           : pending === k ? '<div class="confirm"><span>' + T("confirmAvoid")(esc(k)) + '</span><div class="row"><button class="btn btn-ghost" style="padding:8px" data-cancel>' + T("cancel") + '</button><button class="btn btn-main" style="padding:8px;font-size:15px" data-confirm="' + esc(k) + '">' + T("avoidBtn") + "</button></div></div>"
           : '<button class="btn btn-ghost" data-block="' + esc(k) + '">' + HIDE + " " + esc(T("avoid")(k)) + "</button>") + "</div></section>";
  } else {
    var ph = typeof PH_GET === "function" ? PH_GET() : null;
    lists = '<section class="card stack mp-side mp-mine">' + (ph !== null ? "<h2>" + PH_T().title + '</h2><button class="btn btn-main" data-ph-pick>' + (ph ? PH_T().change : PH_T().add) + "</button>" : "") +
      (typeof SG_PROFILE === "function" ? '<button class="btn btn-ghost" data-mp-edit>' + M.edit + "</button>" : "") + "</section>";
  }

  var common = "";
  if (C) {
    common = '<section class="card stack mp-common"><h2>' + M.commonT + "</h2>" +
      (C.n ? '<div class="tiles num"><div class="tile"><b>' + C.n + "</b><small>" + M.cRides + "</small></div></div>" +
        (C.last ? kv(M.last, esc(C.last.nom) + ' <small class="muted">· ' + MP_DATE(C.last.d) + "</small>") : "")
        : '<p>' + M.none + '</p><p class="muted" style="font-size:13.5px">' + M.noneHint + "</p>") +
      (C.next ? '<a class="kv frow" href="#groupe-' + C.next.id + '"><span class="muted">' + M.next + "</span><b>" + esc(gname(C.next)) + ' <small class="muted num">· ' + jour(C.next.jour) + " " + C.next.heure + "</small></b></a>" : "") +
      "</section>";
  }
  var upcoming = '<section class="card stack mp-up"><h2>' + (e.me ? M.meUpT : M.upT) + "</h2>" + (b && ups.length ? '<p class="hint">' + M.upHidden + "</p>" : "") +
    (ups.map(function(g){ return '<a class="kv frow" href="#groupe-' + g.id + '"><span><b>' + esc(gname(g)) + '</b><br><small class="muted num">' + jour(g.jour) + " · " + g.heure + " · " + whereOf(g) + " · " + kmh(g.allure) + "</small></span>" +
      (!e.me && joined.has(g.id) ? '<span class="fw">' + M.alsoYou + "</span>" : "") + "</a>"; }).join("") || '<p class="muted">' + M.upNone + "</p>") + "</section>";

  var crit = T("crit") || [], h = MP_HASH(k), weak = lvl === 1 ? h % crit.length : -1;
  var trust = !trustOn ? "" : '<section class="card stack mp-side mp-trust"><h2>' + T("trustTitle") + "</h2><div>" + tBadge(lvl) + "</div>" +
    '<p class="muted" style="font-size:13.5px">' + (e.me ? M.meTrust : esc(M.trustTxt(k))) + "</p>" +
    (e.me ? "" : lvl === 0 ? '<p class="hint">' + M.critNew + "</p>" : plus ?
      '<ul class="mp-crit">' + crit.map(function(c, i){ return "<li><span>" + c + '</span><b class="' + (i === weak ? "w" : "ok") + '">' + (i === weak ? M.critWork : "✓ " + M.critOk) + "</b></li>"; }).join("") + "</ul>"
      : '<p class="hint">' + M.critLocked + ' <a href="#plus" style="color:var(--brand)">' + T("seePlus") + " →</a></p>") + "</section>";
  var priv = '<p class="hint mp-priv">' + (e.me ? M.mePriv : esc(M.priv(k))) + "</p>" + (e.me ? "" : '<button type="button" class="mp-report" data-mp-report>⚑ ' + M.report + "</button>");
  return head + facts + vis + about + common + upcoming + lists + trust + priv + (e.me && typeof supportBox === "function" ? supportBox() : "");
}

/* Ma vitrine : résumé de ce que voient les autres, selon mes réglages (on change tout dans « Modifier mon profil ») */
function MP_VIS(){
  var M = MP_T(), a = (typeof SG_LOGGED === "function" && SG_LOGGED()) ? SG_LOAD() : null; if (!a) return "";
  var A = SG_A(), row = function(l, v){ return '<div class="kv"><span class="muted">' + l + "</span><b>" + v + "</b></div>"; };
  var ph = typeof PH_T === "function" ? PH_T() : null, rt = typeof REF_T === "function" ? REF_T() : null;
  var lv = typeof SG_LV !== "undefined" && SG_LV.S && SG_LV.S.prof ? SG_LV.S.prof : null;
  return '<section class="card stack mp-vis"><div><h2>👁 ' + M.visT + '</h2><p class="muted" style="font-size:13.5px">' + M.visLead + "</p></div>" +
    (ph ? row(M.vPhoto, a.photo ? esc(ph.visOpts[+a.photo.vis || 0]) : esc(M.vNoPhoto)) : "") +
    (A.agendaOpts ? row(M.vAgenda, esc(A.agendaOpts[+a.agenda === 0 ? 0 : 1])) : "") +
    (rt ? row(M.vRefs, esc(rt.visOpts[+a.refVis || 0] || rt.visOpts[0])) : "") +
    (lv ? row(M.vStory, lv.story_ok ? M.yes : M.no) : "") + "</section>";
}
function SG_MY_PAGE(){ if (!SG_ON("profil") && typeof SG_PROFILE === "function") { SG_PROFILE(); return; } if (location.hash === "#membre-moi") { if (typeof rerender === "function") rerender(); } else location.hash = "membre-moi"; }

/* Photo et nom cliquables partout */
var MP_NAMES = ".member .who > b:first-child, .rate-row .who > b:first-child, .pod .nm, .sg-bn, .lb:not(.blur) .lb-row > span:nth-child(2), .msg > b";
function MP_LINK(root){
  if (!SG_ON("profil") && role !== "admin") return;   /* pas de profil à consulter pendant le test (sports/flags.js) */
  var h = (location.hash || "").slice(1), g = h.indexOf("groupe-") === 0 ? GROUPES.filter(function(x){ return x.id === h.slice(7); })[0] : null, me = MP_MEKEY();
  root.querySelectorAll(MP_NAMES).forEach(function(el){
    if (el.closest("a, [data-mp-done]")) return;
    var t = el.firstChild; if (!t || t.nodeType !== 3) return;
    var txt = t.nodeValue.trim(), k = null;
    if (el.matches(".msg > b")) { if (txt === ME.prenom) k = me; else if (g) { var mm = g.membres.filter(function(x){ return x[0] === txt; })[0]; if (mm) k = key(mm); } }
    else if (txt === me) k = me;
    else k = MP_KEYOF(txt);
    if (!k) return;
    var slug = k === me ? "moi" : MP_SLUG(k); if (slug !== "moi") MP_SEEN[slug] = k;
    var a = document.createElement("a"); a.className = "mlink"; a.href = "#membre-" + slug; a.dataset.member = slug; a.title = MP_T().see(k);
    a.textContent = txt; var rest = t.nodeValue.slice(t.nodeValue.indexOf(txt) + txt.length);
    el.replaceChild(a, t); if (rest) a.after(document.createTextNode(rest));
    el.setAttribute("data-mp-done", "");
    var row = el.closest(".member, .rate-top, .pod, li"), av = row && row.querySelector(":scope > .av");
    if (av && av.tagName !== "A") {
      var b = document.createElement("a"); b.className = av.className + " mlink-av"; b.href = a.href; b.dataset.member = slug;
      b.setAttribute("tabindex", "-1"); b.setAttribute("aria-hidden", "true"); b.title = a.title;
      if (av.getAttribute("style")) b.setAttribute("style", av.getAttribute("style")); b.innerHTML = av.innerHTML; av.replaceWith(b);
    }
  });
}
document.addEventListener("click", function(ev){
  var a = ev.target.closest && ev.target.closest("a[data-member]"); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
  ev.preventDefault(); history_.push(location.hash || "#accueil"); go("membre-" + a.dataset.member);
}, true);
SIDE.membre = function(el){ return el.matches(".mp-side"); };
var _renderMember = render;
render = function(){
  _renderMember.apply(this, arguments);
  MP_LINK(document);
  document.querySelectorAll("[data-mp-edit]").forEach(function(ed){ ed.addEventListener("click", function(){ SG_PROFILE(); }); });
  var rp = document.querySelector("[data-mp-report]"); if (rp) rp.addEventListener("click", function(){ rp.disabled = true; toast(MP_T().reported); });
};
