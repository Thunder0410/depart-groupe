/* ---------- Le site partout dans le monde (28/12/2026) ----------
   1. Heures : une sortie part à l'heure de SON lieu ; chacun la voit à l'heure de son appareil, avec l'heure sur place quand elle diffère.
   2. Lieux : une ville est une clé « PAYS~lat~lng~Fuseau~Nom » (placeOf dans src/demo.html, sg_place dans supabase/schema.sql).
      Recherche d'une ville : Open-Meteo (API de géocodage). Recherche d'une adresse ou d'un endroit : Photon (komoot, données OpenStreetMap).
      Rien n'est envoyé avant la 3e lettre tapée ou le clic sur « Autour de ma position ». Les réponses restent en mémoire, le temps de la page.
      Si ces services ne répondent pas : villes déjà connues du site + point posé à la main sur la carte (sports/carte-rdv.js).
   3. Distances : rayon choisi (5, 10, 25 ou 50 km) ; kilomètres par défaut, miles au choix dans le profil. */
var SG_MO_T = {
  fr:{ph:"Ville, adresse ou lieu", phTown:"Tape le nom d'une ville", me:"📍 Autour de ma position", wait:"Recherche…", none:"Aucun lieu trouvé. Vérifie l'orthographe ou ajoute le pays.",
      off:"La recherche d'adresses ne répond pas. Choisis une ville connue ci-dessous.", pick:"Choisis un lieu dans la liste.", geoNo:"Position refusée ou introuvable. Tape le nom de ta ville.",
      radius:"Dans un rayon de", here:function(h){ return h + " sur place"; }, tz:function(v, h){ return "Heure de " + v + (h ? " (" + h + " chez toi)" : ""); }, units:"Distances", km:"Kilomètres", mi:"Miles",
      priv:"Ce que tu tapes ici est envoyé à Photon (komoot) et Open-Meteo pour trouver le lieu, avec ton adresse IP."},
  nl:{ph:"Stad, adres of plek", phTown:"Typ de naam van een stad", me:"📍 Rond mijn locatie", wait:"Zoeken…", none:"Geen plaats gevonden. Controleer de spelling of voeg het land toe.",
      off:"De adreszoeker antwoordt niet. Kies hieronder een bekende stad.", pick:"Kies een plaats uit de lijst.", geoNo:"Locatie geweigerd of niet gevonden. Typ de naam van je stad.",
      radius:"Binnen een straal van", here:function(h){ return h + " ter plaatse"; }, tz:function(v, h){ return "Tijd in " + v + (h ? " (" + h + " bij jou)" : ""); }, units:"Afstanden", km:"Kilometers", mi:"Mijlen",
      priv:"Wat je hier typt, wordt samen met je IP-adres naar Photon (komoot) en Open-Meteo gestuurd om de plaats te vinden."},
  en:{ph:"Town, address or place", phTown:"Type the name of a town", me:"📍 Around my location", wait:"Searching…", none:"No place found. Check the spelling or add the country.",
      off:"The address search isn't responding. Pick a known town below.", pick:"Pick a place from the list.", geoNo:"Location refused or not found. Type the name of your town.",
      radius:"Within", here:function(h){ return h + " local time"; }, tz:function(v, h){ return "Time in " + v + (h ? " (" + h + " for you)" : ""); }, units:"Distances", km:"Kilometres", mi:"Miles",
      priv:"What you type here is sent, with your IP address, to Photon (komoot) and Open-Meteo to find the place."},
  de:{ph:"Stadt, Adresse oder Ort", phTown:"Name einer Stadt eingeben", me:"📍 In meiner Nähe", wait:"Suche…", none:"Kein Ort gefunden. Prüfe die Schreibweise oder ergänze das Land.",
      off:"Die Adresssuche antwortet nicht. Wähle unten eine bekannte Stadt.", pick:"Wähle einen Ort aus der Liste.", geoNo:"Standort abgelehnt oder nicht gefunden. Gib den Namen deiner Stadt ein.",
      radius:"Im Umkreis von", here:function(h){ return h + " vor Ort"; }, tz:function(v, h){ return "Uhrzeit in " + v + (h ? " (" + h + " bei dir)" : ""); }, units:"Entfernungen", km:"Kilometer", mi:"Meilen",
      priv:"Was du hier eingibst, wird mit deiner IP-Adresse an Photon (komoot) und Open-Meteo gesendet, um den Ort zu finden."}
};
function SG_MO(k){ return (SG_MO_T[LANG] || SG_MO_T.fr)[k]; }

/* ---------- 1. Fuseaux horaires ---------- */
var SG_MYTZ = (function(){ try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Brussels"; } catch(e) { return "Europe/Brussels"; } })();
var SG_TZF = {};
function SG_WALL(d, tz){      /* instant → {jour, heure} dans un fuseau */
  if (isNaN(d)) return {jour:"", heure:"", sec:"00"};   /* heure effacée dans un formulaire */
  var f = SG_TZF[tz] || (SG_TZF[tz] = new Intl.DateTimeFormat("en-CA", {timeZone:tz, hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit"}));
  var o = {}; f.formatToParts(d).forEach(function(p){ o[p.type] = p.value; });
  return {jour:o.year + "-" + o.month + "-" + o.day, heure:o.hour + ":" + o.minute, sec:o.second};
}
function SG_INST(iso, hm, tz){   /* jour et heure dans un fuseau → instant (changements d'heure compris) */
  iso = (typeof JOURS !== "undefined" && JOURS[iso]) || iso;   /* la démo nomme ses jours (« sam5 ») */
  var t = Date.parse(iso + "T" + String(hm).slice(0, 5) + ":00Z"), g = t; if (isNaN(t)) return new Date(NaN);
  for (var i = 0; i < 2; i++) { var w = SG_WALL(new Date(g), tz || "Europe/Brussels"); g += t - Date.parse(w.jour + "T" + w.heure + ":" + w.sec + "Z"); }
  return new Date(g);
}
function SG_TZ(k){ var L = LIEUX[k]; return (L && L.tz) || "Europe/Brussels"; }
/* Date d'aujourd'hui sur l'appareil du visiteur */
function SG_TODAY(){ return SG_WALL(new Date(), SG_MYTZ).jour; }
/* Ligne « 10:00 sur place » sous l'heure du visiteur, seulement quand les deux diffèrent */
function SG_LOCAL(g){
  if (!g || !g.heureL || (typeof isVirt === "function" && isVirt(g)) || (g.heureL === g.heure && g.jourL === g.jour)) return "";
  return '<p class="sg-local num">🕒 ' + esc((g.jourL !== g.jour ? jour(g.jourL) + ", " : "") + SG_MO("here")(g.heureL)) + "</p>";
}
/* Les RDV habituels (jour de semaine + heure) restent à l'heure de leur lieu */

/* ---------- 2. Recherche de lieux ---------- */
var SG_GEO = {mem:{}, last:null};
function SG_CLEAN(t){ return String(t || "").replace(/['`]/g, "’").replace(/[~<>"&\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim(); }
function SG_COUNTRY(cc){ try { return new Intl.DisplayNames([LANG], {type:"region"}).of(cc) || cc; } catch(e) { return cc; } }
function SG_KM2(a, b){ var R = 6371, t = Math.PI / 180, dl = (b.lat - a.lat) * t, dg = (b.lng - a.lng) * t;
  var h = Math.pow(Math.sin(dl / 2), 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.pow(Math.sin(dg / 2), 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
/* Clé d'une ville. Les villes belges d'origine gardent leur clé courte : les sorties d'avant et d'après se retrouvent sous le même nom. */
function SG_PLACE_KEY(cc, lat, lng, tz, name){
  var n = norm(name), old = cc === "BE" ? Object.keys(LIEUX).filter(function(k){ var L = LIEUX[k]; return SG_KM2(L, {lat:lat, lng:lng}) < 9 && ["fr", "nl", "en", "de"].some(function(l){ return norm(L.nom[l] || "").replace(/ \(.*/, "") === n; }); })[0] : null;
  if (old) return old;
  var k = [String(cc).toUpperCase(), (+lat).toFixed(2), (+lng).toFixed(2), tz, SG_CLEAN(name).slice(0, 60).trim()].join("~");
  return LIEUX[k] ? k : null;
}
function SG_FETCH(url){
  if (SG_GEO.mem[url]) return SG_GEO.mem[url];
  var c = typeof AbortController === "function" ? new AbortController() : null, t = c && setTimeout(function(){ c.abort(); }, 6000);
  return SG_GEO.mem[url] = fetch(url, {signal:c ? c.signal : undefined, credentials:"omit", referrerPolicy:"no-referrer"}).then(function(r){ clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .catch(function(e){ clearTimeout(t); delete SG_GEO.mem[url]; throw e; });
}
/* Villes : Open-Meteo donne le nom dans la langue du site, le centre et le fuseau */
function SG_TOWNS(q, cc){
  return SG_FETCH("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=" + (cc ? 10 : 8) + "&language=" + LANG + "&format=json" + (cc ? "&countryCode=" + cc : "")).then(function(j){
    return ((j && j.results) || []).filter(function(x){ return x.country_code && x.timezone && isFinite(x.latitude); }).map(function(x){
      return {name:SG_CLEAN(x.name), sub:[x.admin1, SG_COUNTRY(x.country_code)].filter(function(v, i, a){ return v && v !== x.name && a.indexOf(v) === i; }).join(", "), lat:x.latitude, lng:x.longitude, cc:x.country_code, tz:x.timezone, town:true}; });
  });
}
/* Adresses, places, parkings, gares… : Photon (komoot) */
function SG_ADDRS(q, near){
  var l = /^(fr|en|de)$/.test(LANG) ? LANG : "default";
  return SG_FETCH("https://photon.komoot.io/api/?q=" + encodeURIComponent(q) + "&limit=7&lang=" + l + (near ? "&lat=" + (+near.lat).toFixed(1) + "&lon=" + (+near.lng).toFixed(1) : "")).then(function(j){
    return ((j && j.features) || []).map(SG_PHOTON).filter(Boolean); });
}
function SG_PHOTON(f){
  var p = f.properties || {}, c = (f.geometry || {}).coordinates || []; if (!p.countrycode || !isFinite(c[1])) return null;
  var street = [p.street || (p.type === "street" ? p.name : ""), p.housenumber].filter(Boolean).join(" ");
  var isTown = p.type === "city" || p.type === "district" || p.type === "locality" || (p.osm_key === "place" && /city|town|village|hamlet|suburb/.test(p.osm_value || ""));
  if (/^(state|country|county|region)$/.test(p.type || "") || p.osm_key === "boundary" && !isTown) return null;
  var city = p.city || (isTown ? p.name : "") || p.locality || p.district || p.county || p.name;
  var name = SG_CLEAN(isTown ? p.name : p.name || street); if (!name) return null;
  return {name:name, sub:[street && street !== name ? SG_CLEAN(street) : "", SG_CLEAN([p.postcode, isTown && city === p.name ? p.state : city].filter(Boolean).join(" ")), SG_COUNTRY(String(p.countrycode).toUpperCase())].filter(Boolean).join(", "),
    lat:+c[1], lng:+c[0], cc:String(p.countrycode).toUpperCase(), city:SG_CLEAN(city), town:isTown, exact:!isTown && (p.type === "house" || !!p.housenumber || (!!p.name && p.type !== "street")),
    adr:SG_CLEAN([street, [p.postcode, city].filter(Boolean).join(" ")].filter(Boolean).join(", "))};
}
/* La commune (centre et fuseau) d'un point : jamais le point lui-même, que seuls les membres connectés peuvent voir */
function SG_TOWN_OF(x){
  if (x.tz) return Promise.resolve(SG_PLACE_KEY(x.cc, x.lat, x.lng, x.tz, x.name));
  var city = x.city || x.name;
  return SG_TOWNS(city, x.cc).catch(function(){ return []; }).then(function(L){
    var best = L.map(function(t){ return {t:t, d:SG_KM2(t, x)}; }).filter(function(o){ return o.d < 30; }).sort(function(a, b){ return a.d - b.d; })[0];
    if (best) return SG_PLACE_KEY(best.t.cc, best.t.lat, best.t.lng, best.t.tz, x.town || norm(best.t.name) === norm(city) ? best.t.name : city);
    /* village inconnu d'Open-Meteo : position arrondie à 10 km environ, fuseau demandé au service météo */
    return SG_FETCH("https://api.open-meteo.com/v1/forecast?latitude=" + x.lat.toFixed(1) + "&longitude=" + x.lng.toFixed(1) + "&daily=weather_code&forecast_days=1&timezone=auto").then(function(j){ return j.timezone; }, function(){ return SG_MYTZ; })
      .then(function(tz){ return SG_PLACE_KEY(x.cc, +x.lat.toFixed(1), +x.lng.toFixed(1), tz || SG_MYTZ, city); });
  });
}
/* Villes déjà connues du site : secours sans réseau et propositions avant la 3e lettre */
function SG_KNOWN(q){
  var t = norm(q), prof = typeof SG_LOGGED === "function" && SG_LOGGED() ? (SG_LOAD() || {}).region : null;
  var mine = [demande.lieu, prof].filter(function(k, i, a){ return k && LIEUX[k] && a.indexOf(k) === i; });
  var keys = !t ? mine : mine.concat(Object.keys(LIEUX)).filter(function(k, i, a){ return a.indexOf(k) === i && ["fr", "nl", "en", "de"].some(function(l){ return norm(LIEUX[k].nom[l] || "").indexOf(t) >= 0; }); });
  return keys.sort(function(a, b){ return t ? norm(lieu(a)).indexOf(t) - norm(lieu(b)).indexOf(t) : 0; }).slice(0, 6).map(function(k){ var L = LIEUX[k]; return {key:k, name:lieu(k), sub:SG_COUNTRY(L.pays || "BE"), lat:L.lat, lng:L.lng, town:true}; });
}
/* Champ de recherche. Le champ caché #<id> porte la clé de la ville, comme l'ancienne liste déroulante. mode : "town" ou "addr". */
function SG_PLACE_FIELD(id, key, mode, text){
  return '<span class="combo sg-place" data-place="' + id + '" data-mode="' + (mode || "town") + '"><input id="' + id + '-q" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + id + '-sug" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="120" value="' +
    esc(text != null ? text : key && LIEUX[key] ? lieu(key) : "") + '" placeholder="' + esc(SG_MO(mode === "addr" ? "ph" : "phTown")) + '"><ul id="' + id + '-sug" class="sg-place-sug" role="listbox" hidden></ul><input type="hidden" id="' + id + '" value="' + esc(key || "") + '"></span>';
}
function SG_PLACE_WIRE(root, onPick){
  (root || document).querySelectorAll("[data-place]").forEach(function(box){
    if (box.dataset.w) return; box.dataset.w = "1";
    var id = box.dataset.place, addr = box.dataset.mode === "addr", q = box.querySelector("#" + id + "-q"), hid = box.querySelector("#" + id), sug = box.querySelector(".sg-place-sug");
    var opts = [], act = -1, seq = 0, timer = 0, shown = q.value;
    var state = function(ok){ box.dataset.ok = ok ? "1" : "0"; if (ok) delete box.dataset.bad; }; state(!!hid.value && (!addr || !!q.value));
    var close = function(){ sug.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); };
    var draw = function(L, note){
      opts = L; act = -1;
      sug.innerHTML = (note ? '<li class="sg-place-note" role="presentation">' + esc(note) + "</li>" : "") + L.map(function(p, i){ return '<li role="option" id="' + id + "-o" + i + '" data-i="' + i + '" aria-selected="false"><b>' + esc(p.name) + "</b>" + (p.sub ? "<small>" + esc(p.sub) + "</small>" : "") + "</li>"; }).join("") +
        (navigator.geolocation ? '<li class="sg-place-me" role="option" id="' + id + '-ome" data-i="me" aria-selected="false">' + esc(SG_MO("me")) + "</li>" : "");
      sug.hidden = false; q.setAttribute("aria-expanded", "true");
    };
    var set = function(key, p){
      if (!key) { draw([], SG_MO("none")); return; }
      hid.value = key; q.value = shown = p.town || !addr ? lieu(key) : p.name; SG_GEO.last = p; state(true); close();
      hid.dispatchEvent(new Event("input", {bubbles:true})); hid.dispatchEvent(new Event("change", {bubbles:true}));
      if (onPick) onPick(id, key, p);
    };
    var pick = function(p){ q.value = p.name; var n = ++seq; box.classList.add("busy"); (p.key ? Promise.resolve(p.key) : SG_TOWN_OF(p)).then(function(k){ box.classList.remove("busy"); if (n === seq) set(k, p); }); };
    var me = function(){
      var n = ++seq; draw([], SG_MO("wait"));
      navigator.geolocation.getCurrentPosition(function(o){
        /* arrondi à 1 km environ avant tout envoi */
        var lat = +o.coords.latitude.toFixed(2), lng = +o.coords.longitude.toFixed(2);
        SG_FETCH("https://photon.komoot.io/reverse?lat=" + lat + "&lon=" + lng + "&lang=" + (/^(fr|en|de)$/.test(LANG) ? LANG : "default")).then(function(j){
          var x = SG_PHOTON(((j && j.features) || [])[0] || {}); if (!x) throw 0; x.lat = lat; x.lng = lng; x.name = x.city; x.town = true; x.exact = false; return SG_TOWN_OF(x).then(function(k){ if (n === seq) set(k, x); }); })
          .catch(function(){ if (n === seq) draw(SG_KNOWN(""), SG_MO("geoNo")); });
      }, function(){ if (n === seq) draw(SG_KNOWN(""), SG_MO("geoNo")); }, {maximumAge:600000, timeout:8000});
    };
    var search = function(){
      var t = q.value.trim(), n = ++seq; clearTimeout(timer);
      if (t.length < 3) { draw(SG_KNOWN(t)); return; }
      timer = setTimeout(function(){
        if (sug.hidden) draw([], SG_MO("wait"));
        var L = LIEUX[hid.value] || LIEUX[demande.lieu];
        (addr ? SG_ADDRS(t, L).then(function(r){ return r.length ? r : SG_TOWNS(t); }, function(){ return SG_TOWNS(t); }) : SG_TOWNS(t)).then(function(r){ if (n === seq && document.activeElement === q) draw(r, r.length ? "" : SG_MO("none")); },
          function(){ if (n === seq && document.activeElement === q) draw(SG_KNOWN(t), SG_MO("off")); });
      }, 300);
    };
    q.addEventListener("input", function(){ state(q.value === shown && !!hid.value); search(); });
    q.addEventListener("focus", function(){ q.select(); draw(SG_KNOWN("")); });
    q.addEventListener("blur", function(){ setTimeout(function(){ if (document.activeElement === q) return; close(); if (box.dataset.ok === "0" && !q.value.trim() && hid.value && !addr) { q.value = shown; state(true); } }, 180); });
    var mark = function(){ sug.querySelectorAll("[data-i]").forEach(function(li, i){ var on = i === act; li.setAttribute("aria-selected", String(on)); if (on) { q.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({block:"nearest"}); } }); };
    var go = function(li){ if (!li) return; if (li.dataset.i === "me") me(); else pick(opts[+li.dataset.i]); };
    q.addEventListener("keydown", function(e){
      if (sug.hidden) { if (e.key === "ArrowDown") search(); return; }
      var L = sug.querySelectorAll("[data-i]");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (L.length) { act = (act + (e.key === "ArrowDown" ? 1 : act < 0 ? 0 : -1) + L.length) % L.length; mark(); } }
      else if (e.key === "Enter") { e.preventDefault(); go(L[act < 0 && opts.length ? 0 : act]); }
      else if (e.key === "Escape") { e.stopPropagation(); close(); }
    });
    sug.addEventListener("mousedown", function(e){ var li = e.target.closest("[data-i]"); e.preventDefault(); go(li); });
  });
}

/* Un lieu tapé mais pas choisi dans la liste n'a pas de position : on bloque l'envoi et on rouvre la liste */
function SG_PLACE_MISSING(root){
  var b = Array.from(root.querySelectorAll('[data-place][data-ok="0"]')).filter(function(x){
    /* champ retiré du formulaire (padel : le club donne le lieu) : rien à choisir ; un champ sous « Plus d'options » replié compte */
    for (var n = x; n && n !== root; n = n.parentElement) if (n.hidden || getComputedStyle(n).display === "none") return false;
    return true; })[0]; if (!b) return false;
  for (var d = b.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
  b.dataset.bad = "1"; toast(SG_MO("pick")); var q = b.querySelector("input"); q.focus(); q.dispatchEvent(new Event("input", {bubbles:true})); return true;
}
document.addEventListener("submit", function(e){ if (e.target && e.target.querySelectorAll && SG_PLACE_MISSING(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#sglegal [data-next], #sglegal [data-g-done], #sglegal [data-save], [data-gd-create]"); if (b && SG_PLACE_MISSING(b.closest("#sglegal, .gd-adm"))) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* ---------- 3. Rayon de recherche et unités ---------- */
var SG_RADII = [5, 10, 25, 50];
function SG_RADIUS(){ var r = +demande.rayon; return SG_RADII.indexOf(r) >= 0 ? r : 25; }
function SG_RADIUS_FIELD(id){ return '<label for="' + id + '">' + esc(SG_MO("radius")) + '<select id="' + id + '">' + SG_RADII.map(function(r){ return '<option value="' + r + '"' + (r === SG_RADIUS() ? " selected" : "") + ">" + r + " km</option>"; }).join("") + "</select></label>"; }
var SG_MI = false;   /* true = miles (réglage du profil, settings.units) */
function SG_MI_TXT(s){
  if (!SG_MI || !s || s.indexOf("km") < 0) return s;
  var num = function(t, d){ return parseFloat(String(t).replace(",", ".")) * .621371; }, N = "(\\d+(?:[.,]\\d+)?)";
  var f = function(v, d){ return fmtN(v, d != null ? d : v < 10 && Math.abs(v - Math.round(v)) > .05 ? 1 : 0); };
  return s.replace(new RegExp(N + "(\\s*(?:à|tot|to|bis|-|–)\\s*)" + N + "([\\s\\u00a0\\u202f]*)km\\/[hu]", "g"), function(_, a, m, b, sp){ return f(num(a), 0) + m + f(num(b), 0) + sp + "mph"; })
    .replace(new RegExp(N + "([\\s\\u00a0\\u202f]*)km\\/[hu]", "g"), function(_, a, sp){ return f(num(a)) + sp + "mph"; })
    .replace(/(\d{1,2}):(\d{2})([\s\u00a0\u202f]*)min\/km/g, function(_, m, x, sp){ var t = Math.round((+m * 60 + +x) / .621371); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0") + sp + "min/mi"; })
    .replace(new RegExp(N + "([\\s\\u00a0\\u202f]*)s\\/km", "g"), function(_, a, sp){ return Math.round(parseFloat(a) / .621371) + sp + "s/mi"; })
    .replace(new RegExp(N + "([\\s\\u00a0\\u202f]*)km\\b(?!\\/)", "g"), function(_, a, sp){ return f(num(a)) + sp + "mi"; });
}
