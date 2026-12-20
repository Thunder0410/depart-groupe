/* ---------- Photo de profil (sports/photo.js, injecté par build.py) ----------
   Ajouter, changer, supprimer sa photo depuis « Mon profil » ou depuis son profil public.
   Sécurité, dès la démo : formats JPEG, PNG, WebP seulement (type déclaré ET signature du fichier), 8 Mo maximum,
   200 × 200 px minimum ; recadrage en carré puis réenregistrement en JPEG 320 × 320 : les métadonnées (EXIF, lieu GPS,
   appareil, date) et tout contenu caché ne passent pas. Consentement à chaque photo, visibilité au choix : membres de mes sorties (groupe formé) ou personne.
   « Tous les membres » (valeur 0) n'est plus proposé (docs/strategie-test.md, décision 4) ; la base la traite comme 1.
   Démo : la photo reste dans ce navigateur (compte local). La vraie version : voir docs dans la PR (stockage, modération). */
var PH_L = {
fr:{title:"Photo de profil", add:"Ajouter une photo", change:"Changer la photo", remove:"Supprimer la photo", removed:"Photo supprimée.", saved:"Photo enregistrée.",
  rules:"JPEG, PNG ou WebP, 8 Mo maximum. Elle est recadrée en carré et réduite, et ses données cachées (lieu GPS, appareil, date) sont supprimées avant l'envoi.",
  check:"Chaque photo est vérifiée avant d'être visible des autres. Tu peux la supprimer à tout moment.",
  cropT:"Recadre ta photo", zoom:"Zoom", drag:"Fais glisser la photo pour la centrer dans le cercle.", vis:"Qui voit ta photo",
  visOpts:["Tous les membres","Les membres de mes sorties, une fois le groupe formé","Personne (initiale seulement)"],
  consent:"C'est bien moi (ou une image dont j'ai les droits), sans autre personne reconnaissable.", consentErr:"Coche la case pour continuer.", use:"Utiliser cette photo", cancel:"Annuler",
  errType:"Format non accepté : choisis une photo JPEG, PNG ou WebP.", errSize:"Photo trop lourde (8 Mo maximum).", errSmall:"Photo trop petite (200 × 200 px minimum).", errRead:"Impossible de lire cette photo.",
  needAcc:"Crée ton compte (ou connecte-toi) pour ajouter une photo.", visNow:function(v){ return "Visible par : " + v; }},
nl:{title:"Profielfoto", add:"Foto toevoegen", change:"Foto wijzigen", remove:"Foto verwijderen", removed:"Foto verwijderd.", saved:"Foto opgeslagen.",
  rules:"JPEG, PNG of WebP, maximaal 8 MB. Ze wordt vierkant bijgesneden en verkleind, en verborgen gegevens (gps-locatie, toestel, datum) worden verwijderd vóór het versturen.",
  check:"Elke foto wordt gecontroleerd voor anderen ze zien. Je kunt ze altijd verwijderen.",
  cropT:"Snij je foto bij", zoom:"Zoom", drag:"Versleep de foto om ze in de cirkel te centreren.", vis:"Wie ziet je foto",
  visOpts:["Alle leden","De leden van mijn ritten, zodra de groep gevormd is","Niemand (enkel initiaal)"],
  consent:"Dit ben ik (of een beeld waarvan ik de rechten heb), zonder andere herkenbare personen.", consentErr:"Vink het vakje aan om verder te gaan.", use:"Deze foto gebruiken", cancel:"Annuleren",
  errType:"Formaat niet aanvaard: kies een JPEG-, PNG- of WebP-foto.", errSize:"Foto te groot (maximaal 8 MB).", errSmall:"Foto te klein (minimaal 200 × 200 px).", errRead:"Deze foto kan niet gelezen worden.",
  needAcc:"Maak een account aan (of log in) om een foto toe te voegen.", visNow:function(v){ return "Zichtbaar voor: " + v; }},
en:{title:"Profile photo", add:"Add a photo", change:"Change photo", remove:"Delete photo", removed:"Photo deleted.", saved:"Photo saved.",
  rules:"JPEG, PNG or WebP, 8 MB max. It's cropped square and resized, and its hidden data (GPS location, device, date) is removed before upload.",
  check:"Every photo is checked before others can see it. You can delete it at any time.",
  cropT:"Crop your photo", zoom:"Zoom", drag:"Drag the photo to centre it in the circle.", vis:"Who sees your photo",
  visOpts:["All members","Members of my rides, once the group is formed","Nobody (initial only)"],
  consent:"This is me (or an image I have the rights to), with no other recognisable person.", consentErr:"Tick the box to continue.", use:"Use this photo", cancel:"Cancel",
  errType:"Format not accepted: choose a JPEG, PNG or WebP photo.", errSize:"Photo too large (8 MB max).", errSmall:"Photo too small (200 × 200 px min).", errRead:"This photo can't be read.",
  needAcc:"Create an account (or log in) to add a photo.", visNow:function(v){ return "Visible to: " + v; }},
de:{title:"Profilfoto", add:"Foto hinzufügen", change:"Foto ändern", remove:"Foto löschen", removed:"Foto gelöscht.", saved:"Foto gespeichert.",
  rules:"JPEG, PNG oder WebP, höchstens 8 MB. Es wird quadratisch zugeschnitten und verkleinert, versteckte Daten (GPS-Ort, Gerät, Datum) werden vor dem Hochladen entfernt.",
  check:"Jedes Foto wird geprüft, bevor andere es sehen. Du kannst es jederzeit löschen.",
  cropT:"Foto zuschneiden", zoom:"Zoom", drag:"Zieh das Foto, um es im Kreis zu zentrieren.", vis:"Wer sieht dein Foto",
  visOpts:["Alle Mitglieder","Mitglieder meiner Ausfahrten, sobald die Gruppe steht","Niemand (nur Initiale)"],
  consent:"Das bin ich (oder ein Bild, an dem ich die Rechte habe), ohne andere erkennbare Personen.", consentErr:"Setze das Häkchen, um fortzufahren.", use:"Dieses Foto verwenden", cancel:"Abbrechen",
  errType:"Format nicht erlaubt: wähle ein JPEG-, PNG- oder WebP-Foto.", errSize:"Foto zu groß (höchstens 8 MB).", errSmall:"Foto zu klein (mindestens 200 × 200 px).", errRead:"Dieses Foto kann nicht gelesen werden.",
  needAcc:"Erstelle ein Konto (oder melde dich an), um ein Foto hinzuzufügen.", visNow:function(v){ return "Sichtbar für: " + v; }}
};
function PH_T(){ return PH_L[LANG] || PH_L.fr; }
var PH_MAX = 8 * 1024 * 1024, PH_MIN = 200, PH_OUT = 320, PH_TYPES = ["image/jpeg", "image/png", "image/webp"];
function PH_ACC(){ return (typeof SG_LOGGED === "function" && SG_LOGGED()) ? SG_LOAD() : null; }
function PH_GET(){ var a = PH_ACC(); return a && a.photo && a.photo.src ? a.photo.src : ""; }

/* Signature du fichier : on ne se fie pas à l'extension ni au type annoncé */
function PH_MAGIC(b){
  var u = new Uint8Array(b), s = function(i, n){ return String.fromCharCode.apply(null, u.slice(i, i + n)); };
  if (u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF) return "image/jpeg";
  if (u[0] === 0x89 && s(1, 3) === "PNG") return "image/png";
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image/webp";
  return "";
}
/* o (facultatif) : autre usage du même recadrage, par exemple la photo d'étiquette d'un groupe (sports/etiquette.js) :
   {T:{cropT, drag, consent, use}, out:taille en px, square:true, use:function(dataUrl)} ; pas de compte demandé ni de visibilité */
function PH_PICK(o){
  var T_ = PH_T();
  if (!o && !PH_ACC()) { toast(T_.needAcc); if (typeof SG_SIGNUP === "function") SG_SIGNUP(1); return; }
  var inp = document.createElement("input"); inp.type = "file"; inp.accept = PH_TYPES.join(","); inp.hidden = true;
  document.body.appendChild(inp);
  inp.addEventListener("change", function(){ var f = inp.files && inp.files[0]; inp.remove(); if (f) PH_CHECK(f, o); });
  inp.click();
}
function PH_CHECK(f, o){
  var T_ = PH_T();
  if (PH_TYPES.indexOf(f.type) < 0) { toast(T_.errType); return; }
  if (f.size > PH_MAX) { toast(T_.errSize); return; }
  f.slice(0, 12).arrayBuffer().then(function(b){
    if (PH_MAGIC(b) !== f.type) { toast(T_.errType); return; }
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function(){ if (img.naturalWidth < PH_MIN || img.naturalHeight < PH_MIN) { URL.revokeObjectURL(url); toast(T_.errSmall); return; } PH_CROP(img, url, o); };
    img.onerror = function(){ URL.revokeObjectURL(url); toast(T_.errRead); };
    img.src = url;
  }, function(){ toast(T_.errRead); });
}

/* Recadrage : glisser pour centrer, curseur de zoom ; sortie JPEG 320 × 320 sans métadonnées */
function PH_CROP(img, url, o){
  var T_ = o ? Object.assign({}, PH_T(), o.T) : PH_T(), a = PH_ACC() || {}, V = 280, R = 2, st = {z:1, x:0, y:0}, OUT = o && o.out || PH_OUT;
  var ov = document.createElement("div"); ov.className = "ph-ov" + (o && o.square ? " ph-sq" : ""); ov.setAttribute("data-nofix", "");
  ov.innerHTML = '<div class="ph-dlg" role="dialog" aria-modal="true" aria-labelledby="ph-t"><h2 id="ph-t">' + T_.cropT + "</h2>" +
    '<div class="ph-view"><canvas width="' + V * R + '" height="' + V * R + '"></canvas><span class="ph-mask" aria-hidden="true"></span></div>' +
    '<p class="hint">' + T_.drag + "</p>" +
    '<label class="ph-zoom" for="ph-z"><span>' + T_.zoom + '</span><input id="ph-z" type="range" min="1" max="4" step="0.01" value="1"></label>' +
    (o ? "" : '<label class="sga-f" for="ph-vis"><span>' + T_.vis + '</span><select id="ph-vis">' + T_.visOpts.map(function(t, i){ return i === 0 ? "" : '<option value="' + i + '"' + (Math.max(1, a.photo ? +a.photo.vis : 1) === i ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></label>") +
    '<label class="switch ph-consent" for="ph-ok"><input type="checkbox" id="ph-ok"> ' + T_.consent + "</label>" +
    '<p class="ph-err" role="alert" hidden></p>' +
    '<div class="row"><button type="button" class="btn btn-ghost" data-ph-cancel style="flex:1">' + T_.cancel + '</button><button type="button" class="btn btn-main" data-ph-use style="flex:1">' + T_.use + "</button></div></div>";
  document.body.appendChild(ov);
  var cv = ov.querySelector("canvas"), cx = cv.getContext("2d"), w = img.naturalWidth, h = img.naturalHeight;
  var geo = function(size){ var s = Math.max(size / w, size / h) * st.z, dw = w * s, dh = h * s, k = size / V;
    var mx = (dw - size) / 2, my = (dh - size) / 2;
    st.x = Math.max(-mx / k, Math.min(mx / k, st.x)); st.y = Math.max(-my / k, Math.min(my / k, st.y));
    return [(size - dw) / 2 + st.x * k, (size - dh) / 2 + st.y * k, dw, dh]; };
  var draw = function(){ var g = geo(V * R); cx.fillStyle = "#fff"; cx.fillRect(0, 0, V * R, V * R); cx.drawImage(img, g[0], g[1], g[2], g[3]); };
  draw();
  var drag = null;
  cv.addEventListener("pointerdown", function(e){ drag = [e.clientX, e.clientY, st.x, st.y]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", function(e){ if (!drag) return; var r = V / cv.getBoundingClientRect().width; st.x = drag[2] + (e.clientX - drag[0]) * r; st.y = drag[3] + (e.clientY - drag[1]) * r; draw(); });
  cv.addEventListener("pointerup", function(){ drag = null; });
  var z = ov.querySelector("#ph-z");
  z.addEventListener("input", function(){ st.z = +z.value; draw(); });
  cv.addEventListener("wheel", function(e){ e.preventDefault(); st.z = Math.max(1, Math.min(4, st.z - e.deltaY * 0.002)); z.value = st.z; draw(); }, {passive:false});
  var close = function(){ ov.remove(); URL.revokeObjectURL(url); document.removeEventListener("keydown", esc_); };
  var esc_ = function(e){ if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  ov.querySelector("[data-ph-cancel]").addEventListener("click", close);
  ov.addEventListener("click", function(e){ if (e.target === ov) close(); });
  ov.querySelector("[data-ph-use]").addEventListener("click", function(){
    var err = ov.querySelector(".ph-err");
    if (!ov.querySelector("#ph-ok").checked) { err.textContent = T_.consentErr; err.hidden = false; return; }
    var out = document.createElement("canvas"); out.width = out.height = OUT;
    var c2 = out.getContext("2d"), g = geo(OUT); c2.fillStyle = "#fff"; c2.fillRect(0, 0, OUT, OUT); c2.drawImage(img, g[0], g[1], g[2], g[3]);
    if (o) { var du = out.toDataURL("image/jpeg", 0.85); close(); o.use(du); return; }
    var acc = PH_ACC(); if (!acc) { close(); return; }
    acc.photo = {src:out.toDataURL("image/jpeg", 0.86), vis:+ov.querySelector("#ph-vis").value, consent:true, at:new Date().toISOString()};
    SG_STORE(acc); close(); PH_PANEL_REFRESH(); rerender(); toast(T_.saved);
  });
  ov.querySelector("[data-ph-use]").focus();
}
function PH_REMOVE(){ var a = PH_ACC(); if (!a) return; delete a.photo; SG_STORE(a); PH_PANEL_REFRESH(); rerender(); toast(PH_T().removed); }

/* Bloc « Photo de profil » dans « Mon profil » */
function PH_SECTION_HTML(){
  var T_ = PH_T(), a = PH_ACC(), has = !!(a && a.photo);
  return "<h3>" + T_.title + '</h3><div class="ph-row"><button type="button" class="btn btn-main" data-ph-pick>' + (has ? T_.change : T_.add) + "</button>" +
    (has ? '<button type="button" class="btn btn-ghost sga-danger" data-ph-del>' + T_.remove + "</button>" : "") + "</div>" +
    (has ? '<p class="sga-hint">' + T_.visNow(T_.visOpts[Math.max(1, +a.photo.vis || 1)]) + "</p>" : "") +
    '<p class="sga-hint">' + T_.rules + '</p><p class="sga-hint">' + T_.check + "</p>";
}
function PH_WIRE(el){
  el.querySelectorAll("[data-ph-pick]").forEach(function(b){ b.addEventListener("click", PH_PICK); });
  el.querySelectorAll("[data-ph-del]").forEach(function(b){ b.addEventListener("click", PH_REMOVE); });
}
function PH_PANEL_REFRESH(){ var s = document.querySelector("#sglegal .ph-sec"); if (s) { s.innerHTML = PH_SECTION_HTML(); PH_WIRE(s); } PH_DECORATE(); }
var _phProfile = SG_PROFILE;
SG_PROFILE = function(){
  _phProfile.apply(this, arguments);
  var head = document.querySelector("#sglegal .sga-head"); if (!head || !PH_ACC()) return;
  var s = document.createElement("section"); s.className = "sga-sec ph-sec"; s.innerHTML = PH_SECTION_HTML(); head.after(s); PH_WIRE(s); PH_DECORATE();
};

/* Affichage : ta photo remplace ton initiale partout où tu apparais */
function PH_DECORATE(){
  var src = PH_GET();
  document.querySelectorAll('.av.me, .sga-av, a.av[data-member="moi"]').forEach(function(el){
    if (src) { el.style.backgroundImage = 'url("' + src + '")'; el.classList.add("ph-on"); }
    else if (el.classList.contains("ph-on")) { el.style.backgroundImage = ""; el.classList.remove("ph-on"); }
  });
}
var _renderPhoto = render;
render = function(){ _renderPhoto.apply(this, arguments); PH_WIRE(document.getElementById("main")); PH_DECORATE(); };
