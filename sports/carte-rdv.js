/* ---------- Point exact du rendez-vous sur une carte (demande de Martin, 02/12/2026) ----------
   Un texte comme « parking de l'église » laisse trop de place au doute. Quand le point de rendez-vous saisi
   n'est pas une adresse précise (rue + numéro), la personne qui crée le RDV doit pointer l'endroit exact sur une carte :
   - « Publier ma sortie » (mode test, champ « Point de rendez-vous précis ») ;
   - « Proposer un RDV habituel » (démo et mode test).
   Le point (latitude, longitude) remplace les coordonnées de la commune : bouton « Itinéraire » exact pour le groupe.

   Vie privée : le fond de carte vient d'OpenStreetMap (tile.openstreetmap.org). Il n'est chargé que dans le formulaire,
   après un clic sur « Pointer sur la carte », et seulement l'adresse IP part chez eux (voir confidentialite.html).
   Les membres qui consultent le groupe ne chargent aucune carte : ils ont un lien « Itinéraire ».
   Carte maison (aucune bibliothèque, aucun script extérieur) : glisser, + / −, molette, clavier (flèches, + / −, Entrée). */
var SG_PINS = {ride:null, spot:null};
var PIN_T = {
  fr:{t:"Point exact du rendez-vous", need:"Ce n'est pas une adresse précise (rue et numéro) : pointe sur la carte l'endroit exact du rendez-vous.",
      opt:"Adresse précise reconnue. Tu peux quand même pointer l'endroit exact sur la carte.", open:"📍 Pointer sur la carte", change:"Déplacer le point", clear:"Retirer le point",
      priv:"La carte vient d'OpenStreetMap : en l'ouvrant, ton navigateur leur transmet ton adresse IP. Rien d'autre n'est envoyé.",
      help:"Touche ou clique l'endroit exact. Glisse pour déplacer la carte. Au clavier : flèches, + et −, Entrée place le point au centre.",
      done:"✓ Point placé", err:"Pointe sur la carte l'endroit exact du rendez-vous : le texte seul n'est pas une adresse précise.", zin:"Zoomer", zout:"Dézoomer",
      map:"Carte : place le point du rendez-vous", home:"Choisis un lieu public (parking, place, gare), jamais ton domicile.", grp:"Point exact placé sur la carte par l'organisateur"},
  nl:{t:"Exacte afspraakplaats", need:"Dit is geen precies adres (straat en nummer): duid op de kaart de exacte afspraakplaats aan.",
      opt:"Precies adres herkend. Je kunt de exacte plek toch op de kaart aanduiden.", open:"📍 Aanduiden op de kaart", change:"Punt verplaatsen", clear:"Punt wissen",
      priv:"De kaart komt van OpenStreetMap: als je ze opent, stuurt je browser hen je IP-adres. Verder wordt niets verstuurd.",
      help:"Tik of klik op de exacte plek. Sleep om de kaart te verschuiven. Met het toetsenbord: pijlen, + en −, Enter zet het punt in het midden.",
      done:"✓ Punt geplaatst", err:"Duid de exacte afspraakplaats aan op de kaart: de tekst alleen is geen precies adres.", zin:"Inzoomen", zout:"Uitzoomen",
      map:"Kaart: plaats het punt van de afspraak", home:"Kies een openbare plek (parking, plein, station), nooit je woning.", grp:"Exacte plek op de kaart aangeduid door de organisator"},
  en:{t:"Exact meeting point", need:"This isn't a precise address (street and number): tap the exact meeting spot on the map.",
      opt:"Precise address recognised. You can still mark the exact spot on the map.", open:"📍 Mark it on the map", change:"Move the pin", clear:"Remove the pin",
      priv:"The map comes from OpenStreetMap: when you open it, your browser sends them your IP address. Nothing else is sent.",
      help:"Tap or click the exact spot. Drag to move the map. With the keyboard: arrows, + and −, Enter puts the pin in the centre.",
      done:"✓ Pin placed", err:"Mark the exact meeting spot on the map: the text alone isn't a precise address.", zin:"Zoom in", zout:"Zoom out",
      map:"Map: place the meeting point", home:"Choose a public place (car park, square, station), never your home.", grp:"Exact spot marked on the map by the organiser"},
  de:{t:"Genauer Treffpunkt", need:"Das ist keine genaue Adresse (Straße und Hausnummer): Markiere auf der Karte die genaue Stelle des Treffpunkts.",
      opt:"Genaue Adresse erkannt. Du kannst die genaue Stelle trotzdem auf der Karte markieren.", open:"📍 Auf der Karte markieren", change:"Punkt verschieben", clear:"Punkt entfernen",
      priv:"Die Karte kommt von OpenStreetMap: Beim Öffnen sendet dein Browser ihnen deine IP-Adresse. Sonst wird nichts gesendet.",
      help:"Tippe oder klicke auf die genaue Stelle. Ziehen verschiebt die Karte. Mit der Tastatur: Pfeile, + und −, Enter setzt den Punkt in die Mitte.",
      done:"✓ Punkt gesetzt", err:"Markiere den genauen Treffpunkt auf der Karte: Der Text allein ist keine genaue Adresse.", zin:"Vergrößern", zout:"Verkleinern",
      map:"Karte: Treffpunkt setzen", home:"Wähle einen öffentlichen Ort (Parkplatz, Platz, Bahnhof), nie deine Wohnung.", grp:"Genaue Stelle vom Organisator auf der Karte markiert"}
};
function PT(k){ return (PIN_T[LANG] || PIN_T.fr)[k]; }

/* Adresse précise = un nom de voie et un numéro (« rue de la Gare 12 », « Kerkstraat 5 », « 3 Market Street »).
   « Parking de l'église », « Grand-Place, devant le beffroi » ou « rond-point N50 » ne le sont pas. */
function SG_ADR_OK(t){
  var s = String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var num = /(^|[\s,])\d{1,4}\s?[a-z]?(?=[\s,]|$)/.test(s.replace(/\b\d{4}\s+[a-z]/g, " x"));   // un code postal suivi de la commune ne compte pas
  var voie = /\b(rue|ruelle|chaussee|avenue|av|place|boulevard|bd|chemin|route|dreve|allee|quai|impasse|square|sentier|clos|cour|venelle|street|st|road|rd|lane|avenue|way)\b/.test(s) ||
             /[a-z]*(straat|laan|weg|plein|steenweg|dreef|baan|kaai|markt|lei|strasse|str|platz|gasse|ring)\b/.test(s);
  return num && voie;
}
/* Coordonnées posées à la main (et non celles d'une commune ou d'un village de la liste) */
function SG_PIN_EXACT(g){
  if (!g || g.lat == null || g.lng == null) return false;
  var same = function(p){ return p && p.lat === +g.lat && p.lng === +g.lng; };
  if (same(LIEUX[g.lieu]) || Object.keys(LIEUX).some(function(k){ return same(LIEUX[k]); })) return false;
  return !(typeof PLACES !== "undefined" && PLACES.some(same));
}

/* ---------- Carte maison : tuiles OpenStreetMap ---------- */
var SG_TILE = "https://tile.openstreetmap.org/";
function sgMap(el, start, pin, onPick){
  var z = pin ? 17 : 15, S2 = function(){ return 256 * Math.pow(2, z); };
  var lx = function(lng){ return (lng + 180) / 360 * S2(); };
  var ly = function(lat){ var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * S2(); };
  var xl = function(x){ return x / S2() * 360 - 180; };
  var yl = function(y){ var n = Math.PI - 2 * Math.PI * y / S2(); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
  var c = pin || start, cx = lx(c.lng), cy = ly(c.lat), cur = pin ? {lat:pin.lat, lng:pin.lng} : null;
  el.innerHTML = '<div class="pin-tiles"></div><span class="pin-cross" aria-hidden="true"></span><span class="pin-mark" aria-hidden="true" hidden>' +
    '<svg viewBox="0 0 24 32" width="28" height="38"><path d="M12 1C6 1 1.5 5.4 1.5 11.2 1.5 19 12 31 12 31s10.5-12 10.5-19.8C22.5 5.4 18 1 12 1z" fill="#d93025" stroke="#fff" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg></span>' +
    '<div class="pin-zoom"><button type="button" data-pz="1" aria-label="' + PT("zin") + '">+</button><button type="button" data-pz="-1" aria-label="' + PT("zout") + '">−</button></div>' +
    '<a class="pin-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  el.tabIndex = 0; el.setAttribute("role", "application"); el.setAttribute("aria-label", PT("map"));
  var tiles = el.querySelector(".pin-tiles"), mark = el.querySelector(".pin-mark"), have = {};
  function draw(){
    var w = el.clientWidth || 320, h = el.clientHeight || 260, x0 = cx - w / 2, y0 = cy - h / 2, n = Math.pow(2, z), want = {};
    for (var tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + w) / 256); tx++) for (var ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + h) / 256); ty++) {
      if (ty < 0 || ty >= n) continue;
      var k = z + "/" + ((tx % n) + n) % n + "/" + ty, im = have[k]; want[k] = 1;
      if (!im) { im = document.createElement("img"); im.alt = ""; im.draggable = false; im.decoding = "async"; im.src = SG_TILE + k + ".png"; tiles.appendChild(im); have[k] = im; }
      im.style.transform = "translate(" + Math.round(tx * 256 - x0) + "px," + Math.round(ty * 256 - y0) + "px)";
    }
    Object.keys(have).forEach(function(k){ if (!want[k]) { have[k].remove(); delete have[k]; } });
    mark.hidden = !cur;
    if (cur) mark.style.transform = "translate(" + Math.round(lx(cur.lng) - x0 - 14) + "px," + Math.round(ly(cur.lat) - y0 - 37) + "px)";
  }
  function zoom(d, px, py){
    var nz = Math.max(6, Math.min(19, z + d)); if (nz === z) return;
    var w = el.clientWidth || 320, h = el.clientHeight || 260; px = px == null ? w / 2 : px; py = py == null ? h / 2 : py;
    var lng = xl(cx - w / 2 + px), lat = yl(cy - h / 2 + py); z = nz;
    cx = lx(lng) - px + w / 2; cy = ly(lat) - py + h / 2; draw();
  }
  function pick(px, py){
    var w = el.clientWidth || 320, h = el.clientHeight || 260;
    cur = {lat:+yl(cy - h / 2 + py).toFixed(6), lng:+xl(cx - w / 2 + px).toFixed(6)}; draw(); onPick(cur);
  }
  var down = null;
  el.addEventListener("pointerdown", function(e){ if (e.target.closest("button,a")) return; down = {x:e.clientX, y:e.clientY, cx:cx, cy:cy, moved:false}; try { el.setPointerCapture(e.pointerId); } catch(er) {} });
  el.addEventListener("pointermove", function(e){ if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true; if (down.moved) { cx = down.cx - dx; cy = down.cy - dy; draw(); } });
  el.addEventListener("pointerup", function(e){ if (!down) return; var r = el.getBoundingClientRect(), mv = down.moved; down = null; if (!mv) pick(e.clientX - r.left, e.clientY - r.top); });
  el.addEventListener("pointercancel", function(){ down = null; });
  el.addEventListener("wheel", function(e){ e.preventDefault(); var r = el.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top); }, {passive:false});
  el.addEventListener("dblclick", function(e){ e.preventDefault(); });
  el.querySelectorAll("[data-pz]").forEach(function(b){ b.addEventListener("click", function(){ zoom(+b.dataset.pz); }); });
  el.addEventListener("keydown", function(e){
    if (e.target !== el) return;
    var st = 60, k = e.key;
    if (k === "ArrowLeft") cx -= st; else if (k === "ArrowRight") cx += st; else if (k === "ArrowUp") cy -= st; else if (k === "ArrowDown") cy += st;
    else if (k === "+" || k === "=") { zoom(1); e.preventDefault(); return; } else if (k === "-") { zoom(-1); e.preventDefault(); return; }
    else if (k === "Enter" || k === " ") { e.preventDefault(); pick((el.clientWidth || 320) / 2, (el.clientHeight || 260) / 2); return; }
    else return;
    e.preventDefault(); draw();
  });
  draw();
  if (window.ResizeObserver) new ResizeObserver(draw).observe(el);
}

/* ---------- Encart « Point exact » ajouté sous le champ du point de rendez-vous ---------- */
function sgPinBox(kind, anchor, textOf, centerOf){
  if (!anchor || anchor.parentNode.querySelector('[data-pin-box="' + kind + '"]')) return;
  var box = document.createElement("div"); box.className = "pin-box stack"; box.dataset.pinBox = kind;
  anchor.after(box);
  var open = false;
  function paint(){
    var p = SG_PINS[kind], ok = SG_ADR_OK(textOf());
    box.classList.toggle("pin-need", !ok && !p);
    box.innerHTML = '<b class="pin-t">' + PT("t") + "</b>" +
      '<p class="hint pin-why">' + (p ? '<span class="pin-done">' + PT("done") + '</span> <small class="num muted">' + p.lat.toFixed(5) + ", " + p.lng.toFixed(5) + "</small>" : ok ? PT("opt") : PT("need")) + "</p>" +
      (open ? '<div class="pin-map"></div><p class="hint">' + PT("help") + " " + PT("home") + "</p>" : "") +
      '<div class="row pin-acts">' + (!open ? '<button type="button" class="btn btn-ghost" data-pin-open>' + (p ? PT("change") : PT("open")) + "</button>" : "") +
      (p ? '<button type="button" class="back" data-pin-clear>' + PT("clear") + "</button>" : "") + "</div>" +
      (!open ? '<small class="muted pin-priv">' + PT("priv") + "</small>" : "");
    var b = box.querySelector("[data-pin-open]"); if (b) b.addEventListener("click", function(){ open = true; paint(); var m = box.querySelector(".pin-map"); if (m) m.focus(); });
    var cl = box.querySelector("[data-pin-clear]"); if (cl) cl.addEventListener("click", function(){ SG_PINS[kind] = null; paint(); });
    var m = box.querySelector(".pin-map");
    if (m) sgMap(m, centerOf(), SG_PINS[kind], function(pt){ SG_PINS[kind] = pt; var why = box.querySelector(".pin-why");
      box.classList.remove("pin-need"); if (why) why.innerHTML = '<span class="pin-done">' + PT("done") + '</span> <small class="num muted">' + pt.lat.toFixed(5) + ", " + pt.lng.toFixed(5) + "</small>";
      if (!box.querySelector("[data-pin-clear]")) { var acts = box.querySelector(".pin-acts"), c2 = document.createElement("button"); c2.type = "button"; c2.className = "back"; c2.dataset.pinClear = ""; c2.textContent = PT("clear");
        c2.addEventListener("click", function(){ SG_PINS[kind] = null; paint(); }); acts.appendChild(c2); } });
  }
  box.sgOpen = function(){ open = true; paint(); var m = box.querySelector(".pin-map"); if (m) { m.scrollIntoView({block:"center"}); m.focus(); } };
  box.sgSync = function(){ open = false; paint(); };   /* nouveau lieu choisi : la carte repart de là */
  box.sgText = function(){ if (!open) paint(); else { var why = box.querySelector(".pin-why"), ok = SG_ADR_OK(textOf());
    if (!SG_PINS[kind] && why) { why.textContent = ok ? PT("opt") : PT("need"); box.classList.toggle("pin-need", !ok); } } };
  paint();
}
function sgPinCenter(lk){
  var L = (typeof geo === "function" && lk && geo(lk)) || LIEUX[lk];
  if (!L || L.lat == null) { var a = typeof SG_LOAD === "function" ? SG_LOAD() : null; L = (a && LIEUX[a.region]) || LIEUX[Object.keys(LIEUX)[0]]; }
  return {lat:+L.lat, lng:+L.lng};
}

(function(){
  var q = function(s){ return document.querySelector("#main " + s); };
  var _bindPin = bind;
  bind = function(h){
    _bindPin.apply(this, arguments);
    /* Publier ma sortie : seulement là où existe le champ « Point de rendez-vous précis » (mode test) */
    if (h === "publier") {
      var rdv = q("#lv-rdv"), lvBox = q(".lv-rdv");
      if (rdv && lvBox) {
        var txt = function(){ var a = q("#lv-adr"); return (rdv.value || "") + " " + (a ? a.value : ""); };
        /* juste sous « Lieu de départ » ; le nom et l'adresse du point sont repliés sous « Plus d'options » */
        sgPinBox("ride", q("#lieu-box"), txt, function(){ var lv = q("#lieu"); return SG_GEO.lead || sgPinCenter(demande.place || (lv && lv.value) || demande.lieu); });
        var pb = q('[data-pin-box="ride"]');
        lvBox.addEventListener("input", function(){ pb.sgText(); hide(); });
        var hide = function(){ var lb = q("#lieu-box"); if (lb) pb.hidden = lb.hidden || !rdv.value.trim(); }; hide(); q("#f").addEventListener("change", function(){ setTimeout(hide, 0); }); q("#f").addEventListener("input", function(){ setTimeout(hide, 0); });
      }
    }
    /* Proposer un RDV habituel (démo et mode test) */
    if (h === "rdv") {
      var sp = q("#rv-spot"), lab = sp && sp.closest("label");
      if (lab) {
        sgPinBox("spot", lab, function(){ return sp.value; }, function(){ return SG_GEO.spot || sgPinCenter((q("#rv-ville") || {}).value || null); });
        var bx = q('[data-pin-box="spot"]'); sp.addEventListener("input", function(){ bx.sgText(); });
      }
    }
  };
  /* Envoi bloqué tant que le point manque (capture : avant l'envoi de la démo et du mode test) */
  document.addEventListener("submit", function(e){
    var f = e.target; if (!f) return;
    var kind = null, txt = "";
    if (f.id === "f" && f.dataset.mode === "lead" && f.querySelector('[data-pin-box="ride"]')) {
      var virt = (f.querySelector("input[name=where]:checked") || {}).value === "1", r = f.querySelector("#lv-rdv"), a = f.querySelector("#lv-adr");
      if (virt || !r || !r.value.trim()) return;   // vide : le message « Indique le point de rendez-vous » de live.js s'en charge
      kind = "ride"; txt = r.value + " " + (a ? a.value : "");
    } else if (f.id === "rdv-form" && f.querySelector('[data-pin-box="spot"]')) {
      var s = f.querySelector("#rv-spot"); if (!s || !s.value.trim()) return;
      kind = "spot"; txt = s.value;
    } else return;
    if (SG_PINS[kind] || SG_ADR_OK(txt)) return;
    e.preventDefault(); e.stopImmediatePropagation(); toast(PT("err"));
    var bx = f.querySelector('[data-pin-box="' + kind + '"]'); if (bx && bx.sgOpen) bx.sgOpen();
  }, true);
  /* Page du groupe : on dit aux membres que le point est exact (le bouton « Itinéraire » y mène) */
  var _vGroupePin = vGroupe;
  vGroupe = function(id){
    var h = _vGroupePin.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (!g || !SG_PIN_EXACT(g) || (typeof isVirt === "function" && isVirt(g))) return h;
    var at = h.indexOf("https://www.google.com/maps/search/"); if (at < 0) return h;
    var end = h.indexOf("</section>", at); if (end < 0) return h;
    return h.slice(0, end) + '<p class="hint pin-grp">📍 ' + esc(PT("grp")) + "</p>" + h.slice(end);
  };
})();
