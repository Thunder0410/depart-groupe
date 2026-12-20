/* ---------- Photo d'étiquette d'un groupe (sports/etiquette.js, injecté par build.py) ----------
   Demande de Martin (20/12/2026) : le chef de file peut mettre sa propre photo sur le groupe qu'il crée, pour que les
   groupes habituels se reconnaissent d'un coup d'œil quand on fait défiler une liste.
   - Formulaire « Publier » (dans « Plus de détails », à côté du nom) : choisir une photo, reprendre celle d'un de ses groupes, ou rien.
     Facultative, jamais mise par défaut. Recadrage carré (sports/photo.js), JPEG 256 px : le GPS et l'appareil disparaissent.
     Case obligatoire : droit d'utiliser l'image, aucune personne reconnaissable sans son accord.
   - Page du groupe : le chef de file la change ou la retire (retirée de tous ses groupes et effacée).
   - Listes (accueil, propositions, mes sorties…) et titre de la page du groupe : petite vignette devant le nom.
   - Mode test (sports/live.js) : bucket privé « tags », chemin <id du chef de file>/tag-<horodatage>.jpg dans rides.tag_path,
     liens signés d'une heure. Les visiteurs sans compte ne la voient pas. Règles : supabase/schema.sql, section « Photo d'étiquette ». */
var TG_L = {
fr:{lab:"Photo d'étiquette", opt:"facultatif", hint:"Ta propre photo (logo, paysage, maillot du groupe…) pour que ton groupe habituel se reconnaisse d'un coup d'œil dans les listes. Visible des membres connectés qui voient le groupe.",
  pick:"Choisir une photo", change:"Changer la photo", none:"Sans photo", reuse:"Reprendre la photo d'un de tes groupes :", reuseOne:function(n){ return "Reprendre la photo de « " + n + " »"; },
  cropT:"Recadre la photo d'étiquette", drag:"Fais glisser la photo pour la centrer dans le carré.", consent:"J'ai le droit d'utiliser cette image et aucune personne reconnaissable n'y figure sans son accord.", use:"Utiliser cette photo",
  ownT:"Photo d'étiquette du groupe", ownHint:"Elle s'affiche devant le nom du groupe dans les listes.", add:"Ajouter une photo d'étiquette", remove:"Retirer la photo",
  removeAsk:"Retirer cette photo de tous tes groupes ? Elle sera effacée.", saved:"Photo d'étiquette enregistrée.", removed:"Photo retirée.", err:"La photo n'a pas pu être enregistrée. Réessaie dans un instant."},
nl:{lab:"Groepsfoto", opt:"optioneel", hint:"Je eigen foto (logo, landschap, groepsshirt…) zodat je vaste groep in een lijst meteen herkenbaar is. Zichtbaar voor ingelogde leden die de groep zien.",
  pick:"Foto kiezen", change:"Foto wijzigen", none:"Geen foto", reuse:"De foto van een van je groepen hergebruiken:", reuseOne:function(n){ return "De foto van « " + n + " » hergebruiken"; },
  cropT:"Snijd de groepsfoto bij", drag:"Sleep de foto om ze in het vierkant te centreren.", consent:"Ik mag deze afbeelding gebruiken en er staat niemand herkenbaar op zonder zijn of haar toestemming.", use:"Deze foto gebruiken",
  ownT:"Groepsfoto", ownHint:"Ze staat voor de naam van de groep in de lijsten.", add:"Een groepsfoto toevoegen", remove:"Foto verwijderen",
  removeAsk:"Deze foto uit al je groepen verwijderen? Ze wordt gewist.", saved:"Groepsfoto opgeslagen.", removed:"Foto verwijderd.", err:"De foto kon niet worden opgeslagen. Probeer het zo meteen opnieuw."},
en:{lab:"Group label photo", opt:"optional", hint:"Your own photo (logo, landscape, group jersey…) so your regular group stands out at a glance in lists. Visible to logged-in members who can see the group.",
  pick:"Choose a photo", change:"Change photo", none:"No photo", reuse:"Reuse the photo of one of your groups:", reuseOne:function(n){ return "Reuse the photo of « " + n + " »"; },
  cropT:"Crop the label photo", drag:"Drag the photo to centre it in the square.", consent:"I have the right to use this image and no recognisable person appears in it without their consent.", use:"Use this photo",
  ownT:"Group label photo", ownHint:"It appears in front of the group's name in lists.", add:"Add a label photo", remove:"Remove photo",
  removeAsk:"Remove this photo from all your groups? It will be deleted.", saved:"Label photo saved.", removed:"Photo removed.", err:"The photo couldn't be saved. Try again in a moment."},
de:{lab:"Gruppenfoto", opt:"freiwillig", hint:"Dein eigenes Foto (Logo, Landschaft, Gruppentrikot…), damit deine feste Gruppe in Listen auf einen Blick zu erkennen ist. Sichtbar für angemeldete Mitglieder, die die Gruppe sehen.",
  pick:"Foto auswählen", change:"Foto ändern", none:"Kein Foto", reuse:"Das Foto einer deiner Gruppen übernehmen:", reuseOne:function(n){ return "Das Foto von « " + n + " » übernehmen"; },
  cropT:"Gruppenfoto zuschneiden", drag:"Ziehe das Foto, um es im Quadrat zu zentrieren.", consent:"Ich darf dieses Bild verwenden und niemand ist darauf ohne seine Zustimmung erkennbar.", use:"Dieses Foto verwenden",
  ownT:"Gruppenfoto", ownHint:"Es erscheint in Listen vor dem Namen der Gruppe.", add:"Ein Gruppenfoto hinzufügen", remove:"Foto entfernen",
  removeAsk:"Dieses Foto aus allen deinen Gruppen entfernen? Es wird gelöscht.", saved:"Gruppenfoto gespeichert.", removed:"Foto entfernt.", err:"Das Foto konnte nicht gespeichert werden. Versuche es gleich noch einmal."}
};
function TG_T(){ return TG_L[LANG] || TG_L.fr; }
var TG_OUT = 256, TG_URL = {}, TG_PEND = {}, TG_BAD = {};
function TG_LIVE(){ return typeof SG_LIVE_ON !== "undefined" && SG_LIVE_ON && SG_LV && SG_LV.sb; }
function TG_UID(){ return TG_LIVE() && SG_LV.S ? SG_LV.S.uid : null; }

/* Image à montrer pour un groupe (ou pour le formulaire) : photo locale, sinon lien signé en cache (demandé au besoin) */
function TG_SRC(x){
  if (!x) return "";
  if (x.tag) return x.tag;
  var p = x.tagPath; if (!p || TG_BAD[p]) return "";
  var u = TG_URL[p];
  if (!u || (u.at && Date.now() - u.at > 50 * 60e3)) TG_NEED(p);
  return u ? u.src : "";
}
function TG_NEED(p){
  if (!TG_LIVE() || !TG_UID() || TG_PEND[p]) return;
  TG_PEND[p] = 1;
  clearTimeout(TG_NEED.t);
  TG_NEED.t = setTimeout(function(){
    var paths = Object.keys(TG_PEND).filter(function(k){ return TG_PEND[k] === 1; });
    paths.forEach(function(k){ TG_PEND[k] = 2; });
    if (!paths.length) return;
    SG_LV.sb.storage.from("tags").createSignedUrls(paths, 3600).then(function(res){
      (res.data || []).forEach(function(x, i){ if (x && x.signedUrl && !x.error) TG_URL[paths[i]] = {src:x.signedUrl, at:Date.now()}; else TG_BAD[paths[i]] = 1; });
      paths.forEach(function(k){ delete TG_PEND[k]; });
      TG_DECORATE();
    }, function(){ paths.forEach(function(k){ delete TG_PEND[k]; }); });
  }, 0);
}
function TG_FIND(id){
  var all = GROUPES.slice();
  if (TG_LIVE() && SG_LV.S) all = all.concat(SG_LV.S.past || [], SG_LV.S.evRides || []);
  return all.filter(function(g){ return String(g.id) === String(id); })[0] || null;
}

/* Vignette devant le titre d'une carte de groupe ou de la page du groupe */
function TG_PUT(h, g){
  if (!h) return;
  var src = g ? TG_SRC(g) : "", im = h.querySelector(":scope > img.sg-tag");
  if (!src) { if (im) { im.remove(); h.classList.remove("sg-tag-h"); } return; }
  if (!im) {
    im = document.createElement("img"); im.className = "sg-tag"; im.alt = ""; im.width = im.height = 44; im.decoding = "async";
    im.addEventListener("error", function(){ im.remove(); h.classList.remove("sg-tag-h"); });
    h.insertBefore(im, h.firstChild); h.classList.add("sg-tag-h");
  }
  if (im.getAttribute("src") !== src) im.src = src;
}
function TG_DECORATE(){
  var main = document.getElementById("main"); if (!main) return;
  main.querySelectorAll('.card[data-go^="groupe-"], a.card[href^="#groupe-"], .card.match [data-go^="groupe-"]').forEach(function(el){
    var card = el.classList.contains("card") ? el : el.closest(".card"); if (!card) return;
    var id = (el.dataset.go || (el.getAttribute("href") || "").slice(1)).slice(7);
    TG_PUT(card.querySelector("h3"), TG_FIND(id));
  });
  var hs = (location.hash || "").slice(1);
  if (hs.indexOf("groupe-") === 0) {
    var g = TG_FIND(hs.slice(7)), h1 = main.querySelector(".view h1");
    TG_PUT(h1, g);
    TG_OWN(main, g, h1);
  }
}

/* Choisir une photo : même contrôle et même recadrage que la photo de profil, en carré */
function TG_PICK(done){
  var T_ = TG_T();
  if (typeof PH_PICK !== "function") return;
  PH_PICK({T:{cropT:T_.cropT, drag:T_.drag, consent:T_.consent, use:T_.use}, out:TG_OUT, square:true, use:done});
}

/* Photos déjà utilisées par mes groupes (pour un groupe habituel : la même chaque semaine) */
function TG_MINE(){
  var uid = TG_UID(), seen = {}, out = [];
  var all = GROUPES.filter(function(g){ return g.leaderMe; });
  if (TG_LIVE() && SG_LV.S) all = all.concat((SG_LV.S.past || []).filter(function(g){ return g.leader === uid || g.leaderMe; }));
  all.sort(function(a, b){ return (b.jour + b.heure) > (a.jour + a.heure) ? 1 : -1; });
  all.forEach(function(g){ var k = g.tagPath || g.tag; if (!k || seen[k] || out.length >= 6) return; seen[k] = 1; out.push(g); });
  return out;
}

/* ---------- Formulaire « Publier » ---------- */
function TG_BOX_INNER(){
  var T_ = TG_T(), f = leadForm, src = TG_SRC({tag:f.tag, tagPath:f.tagPath}), has = !!(f.tag || f.tagPath);
  var mine = TG_MINE().filter(function(g){ return (g.tagPath || g.tag) !== (f.tagPath || f.tag); });
  return '<span class="sg-tag-lab">' + esc(T_.lab) + ' <small class="muted">(' + esc(T_.opt) + ")</small></span>" +
    '<div class="sg-tag-row"><span class="sg-tag-prev' + (src ? "" : " empty") + '" aria-hidden="true">' + (src ? '<img alt="" src="' + esc(src) + '">' : "📷") + "</span>" +
    '<span class="row"><button type="button" class="btn btn-ghost btn-sm" data-tag-pick>' + esc(has ? T_.change : T_.pick) + "</button>" +
    (has ? '<button type="button" class="linkbtn" data-tag-none>' + esc(T_.none) + "</button>" : "") + "</span></div>" +
    (mine.length ? '<div class="sg-tag-reuse"><small class="muted">' + esc(T_.reuse) + "</small><span>" + mine.map(function(g, i){
      var s = TG_SRC(g); return '<button type="button" class="sg-tag-opt" data-tag-reuse="' + i + '" aria-label="' + esc(T_.reuseOne(gname(g))) + '" title="' + esc(gname(g)) + '">' + (s ? '<img alt="" src="' + esc(s) + '">' : "📷") + "</button>"; }).join("") + "</span></div>" : "") +
    '<p class="hint">' + esc(T_.hint) + "</p>";
}
function TG_BOX_WIRE(box){
  box.innerHTML = TG_BOX_INNER();
  var redraw = function(){ TG_BOX_WIRE(box); };
  box.querySelector("[data-tag-pick]").addEventListener("click", function(){ TG_PICK(function(du){ leadForm.tag = du; leadForm.tagPath = null; redraw(); }); });
  var no = box.querySelector("[data-tag-none]"); if (no) no.addEventListener("click", function(){ leadForm.tag = null; leadForm.tagPath = null; redraw(); });
  var mine = TG_MINE().filter(function(g){ return (g.tagPath || g.tag) !== (leadForm.tagPath || leadForm.tag); });
  box.querySelectorAll("[data-tag-reuse]").forEach(function(b){ b.addEventListener("click", function(){
    var g = mine[+b.dataset.tagReuse]; if (!g) return;
    if (g.tagPath) { leadForm.tagPath = g.tagPath; leadForm.tag = null; } else { leadForm.tag = g.tag; leadForm.tagPath = null; }
    redraw(); }); });
}
var _tgPublier = vPublier;
vPublier = function(mode){
  var h = _tgPublier.apply(this, arguments);
  if (mode !== "lead") return h;
  var i = h.indexOf('<label for="ride-name"'), j = i >= 0 ? h.indexOf("</label>", i) : -1;
  return j < 0 ? h : h.slice(0, j + 8) + '<div class="sg-tag-box stack"></div>' + h.slice(j + 8);
};

/* Publier : la photo choisie part avec le groupe */
var _tgCreate = createRide;
createRide = function(d){
  var id = _tgCreate.apply(this, arguments), g = GROUPES.filter(function(x){ return x.id === id; })[0];
  if (g) { g.tag = leadForm.tag || null; g.tagPath = leadForm.tagPath || null; }
  leadForm.tag = null; leadForm.tagPath = null;
  return id;
};
/* Mode test : la photo nouvelle est envoyée une fois le groupe enregistré (la reprise d'une photo part dans l'enregistrement même) */
function TG_UPLOAD(du){
  var uid = TG_UID(), bin = atob(du.split(",")[1]), u = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  var path = uid + "/tag-" + Date.now().toString(36) + ".jpg";
  return SG_LV.sb.storage.from("tags").upload(path, new Blob([u], {type:"image/jpeg"}), {upsert:false, contentType:"image/jpeg", cacheControl:"3600"})
    .then(function(r){ if (r && r.error) throw r.error; TG_URL[path] = {src:du, at:0}; return path; });
}
function TG_SAVE(id, path){
  return SG_LV.sb.from("rides").update({tag_path:path}).eq("id", id).then(function(r){ if (r && r.error) throw r.error; });
}
var _tgAfter = typeof SG_AFTER_RIDE === "function" ? SG_AFTER_RIDE : null;
SG_AFTER_RIDE = function(g, id){
  if (_tgAfter) _tgAfter.apply(this, arguments);
  if (!g || !g.tag || g.tagPath || !TG_UID()) return;
  var du = g.tag;
  TG_UPLOAD(du).then(function(path){ return TG_SAVE(id, path).then(function(){ g.tagPath = path; }); })
    .then(function(){ if (SG_LV.reload) SG_LV.reload(); }, function(e){ console.warn("SportsGroup", e); toast(TG_T().err); });
};

/* ---------- Page du groupe : le chef de file change ou retire la photo ---------- */
function TG_CAN(g){
  if (!g || !g.leaderMe || (typeof isEv === "function" && isEv(g)) || g.event_id) return false;
  if (!TG_LIVE()) return true;   /* démo : semaine fictive à date fixe */
  if (!(SG_LV.auth && SG_LV.auth.isUuid(g.id))) return false;
  return new Date(g.jour + "T" + g.heure + ":00") > new Date();
}
function TG_OWN(main, g, h1){
  var old = main.querySelector(".sg-tag-own");
  if (!TG_CAN(g) || !h1) { if (old) old.remove(); return; }
  var T_ = TG_T(), src = TG_SRC(g), has = !!(g.tag || g.tagPath);
  var html = '<span class="sg-tag-prev' + (src ? "" : " empty") + '" aria-hidden="true">' + (src ? '<img alt="" src="' + esc(src) + '">' : "📷") + "</span>" +
    '<div class="stack" style="gap:4px"><b>' + esc(T_.ownT) + '</b><small class="muted">' + esc(T_.ownHint) + '</small><span class="row">' +
    '<button type="button" class="btn btn-ghost btn-sm" data-tag-own-pick>' + esc(has ? T_.change : T_.add) + "</button>" +
    (has ? '<button type="button" class="linkbtn" data-tag-own-del>' + esc(T_.remove) + "</button>" : "") + "</span></div>";
  var box = old;
  if (!box) { box = document.createElement("section"); box.className = "card sg-tag-own"; var st = h1.closest(".stack") || h1; st.after(box); }
  if (box.dataset.h === html) return;
  box.dataset.h = html; box.innerHTML = html;
  box.querySelector("[data-tag-own-pick]").addEventListener("click", function(){ TG_PICK(function(du){ TG_CHANGE(g, du); }); });
  var del = box.querySelector("[data-tag-own-del]"); if (del) del.addEventListener("click", function(){ if (confirm(T_.removeAsk)) TG_REMOVE(g); });
}
function TG_CHANGE(g, du){
  var T_ = TG_T();
  if (!TG_LIVE()) { g.tag = du; g.tagPath = null; TG_DECORATE(); toast(T_.saved); return; }
  TG_UPLOAD(du).then(function(path){ return TG_SAVE(g.id, path).then(function(){ g.tagPath = path; g.tag = null; }); })
    .then(function(){ TG_DECORATE(); toast(T_.saved); if (SG_LV.reload) SG_LV.reload(); }, function(e){ console.warn("SportsGroup", e); toast(T_.err); });
}
/* Retirer : de tous mes groupes qui l'utilisent, puis le fichier est effacé (droit de retirer en un clic) */
function TG_REMOVE(g){
  var T_ = TG_T(), path = g.tagPath, key = g.tagPath || g.tag;
  var mine = GROUPES.filter(function(x){ return x.leaderMe; });
  if (TG_LIVE() && SG_LV.S) mine = mine.concat(SG_LV.S.past || []);
  if (!TG_LIVE() || !path) { mine.forEach(function(x){ if ((x.tagPath || x.tag) === key) { x.tag = null; x.tagPath = null; } }); g.tag = null; g.tagPath = null; TG_DECORATE(); toast(T_.removed); return; }
  SG_LV.sb.from("rides").update({tag_path:null}).eq("leader", TG_UID()).eq("tag_path", path).then(function(r){ if (r && r.error) throw r.error; })
    .then(function(){ return SG_LV.sb.storage.from("tags").remove([path]).then(function(){}, function(){}); })
    .then(function(){ mine.forEach(function(x){ if (x.tagPath === path) x.tagPath = null; }); g.tagPath = null; g.tag = null; delete TG_URL[path];
      TG_DECORATE(); toast(T_.removed); if (SG_LV.reload) SG_LV.reload(); }, function(e){ console.warn("SportsGroup", e); toast(T_.err); });
}

/* Après chaque affichage : formulaire, vignettes, bloc du chef de file */
var _tgRender = render;
render = function(){
  _tgRender.apply(this, arguments);
  var box = document.querySelector("#main .sg-tag-box"); if (box && !box.dataset.w) { box.dataset.w = 1; TG_BOX_WIRE(box); }
  TG_DECORATE();
};
