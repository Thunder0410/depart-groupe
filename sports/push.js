/* ---------- Notifications sur le téléphone et l'ordinateur (Web Push, 09/12/2026) ----------
   Seulement en mode test (vrais comptes, sports/live.js). Le membre active les notifications appareil par appareil,
   dans « Mon profil » ou depuis la carte de l'accueil : la permission est demandée par le navigateur, jamais d'office.
   L'appareil est enregistré par sg_push_subscribe ; les envois sont décidés par la base (sg_push_due) et faits
   par la fonction Edge supabase/functions/push-send (rappels, messages, invitations, favoris, relance du jeudi).
   iPhone / iPad : les notifications ne marchent que si le site est installé sur l'écran d'accueil (iOS 16.4 et plus).
   Stockage du navigateur : clé « sg-push » ({u: membre qui a activé cet appareil, d: dernier rafraîchissement, later}). */
(function(){
  if (typeof SG_LV === "undefined" || !SG_LV.sb || !SG_LIVE_ON) return;
  var sb = SG_LV.sb, S = SG_LV.S;
  var PT = {
    fr:{on:"✓ Activées sur cet appareil.", off:"Pas encore activées sur cet appareil.", enable:"🔔 Activer sur cet appareil", disable:"Couper sur cet appareil", test:"M'envoyer un essai",
      testOk:"Essai demandé : il arrive dans les 5 minutes.", testWait:"Un essai est déjà en route.", enabled:"Notifications activées sur cet appareil.", disabled:"Notifications coupées sur cet appareil.",
      denied:"Les notifications sont bloquées pour ce site dans les réglages du navigateur ou du téléphone. Autorise-les là, puis reviens ici.",
      none:"Ce navigateur ne peut pas recevoir de notifications. Essaie avec Chrome, Edge, Firefox ou Safari à jour.",
      ios:"Sur iPhone et iPad, les notifications marchent quand SportsGroup est installé sur l'écran d'accueil : bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite SportsGroup depuis son icône et reviens ici.", iosBtn:"Comment l'installer",
      soon:"Les notifications arrivent très bientôt.", err:"Activation impossible pour le moment. Réessaie plus tard.",
      hint:"Marche sur téléphone et sur ordinateur. Tu choisis ci-dessous ce que tu reçois, rien la nuit (22 h à 7 h 30), et tu peux couper à tout moment.",
      title:"Notifications sur cet appareil", askT:"🔔 Ne rate plus tes sorties", askS:"Un rappel la veille, les messages de ton groupe et un petit coup de pouce quand ta semaine est vide. Tu choisis, tu coupes quand tu veux.",
      later:"Plus tard", local:"Tu recevras ici tes rappels et les messages de tes groupes.", nudgeOff:"C'est noté : plus de relances. Tu peux les remettre dans « Mon profil »."},
    nl:{on:"✓ Aan op dit toestel.", off:"Nog niet aan op dit toestel.", enable:"🔔 Aanzetten op dit toestel", disable:"Uitzetten op dit toestel", test:"Stuur me een test",
      testOk:"Test aangevraagd: hij komt binnen 5 minuten.", testWait:"Er is al een test onderweg.", enabled:"Meldingen staan aan op dit toestel.", disabled:"Meldingen staan uit op dit toestel.",
      denied:"Meldingen zijn geblokkeerd voor deze site in de instellingen van je browser of telefoon. Sta ze daar toe en kom dan terug.",
      none:"Deze browser kan geen meldingen ontvangen. Probeer een recente Chrome, Edge, Firefox of Safari.",
      ios:"Op iPhone en iPad werken meldingen als SportsGroup op je beginscherm staat: knop Deel, dan « Zet op beginscherm ». Open SportsGroup daarna via het icoon en kom hier terug.", iosBtn:"Hoe installeren",
      soon:"Meldingen komen er heel binnenkort aan.", err:"Aanzetten lukt nu niet. Probeer later opnieuw.",
      hint:"Werkt op telefoon en computer. Hieronder kies je wat je ontvangt, niets 's nachts (22 tot 7.30 uur), en je kunt altijd uitzetten.",
      title:"Meldingen op dit toestel", askT:"🔔 Mis geen enkele activiteit meer", askS:"Een herinnering de avond ervoor, de berichten van je groep en een duwtje in de rug als je week leeg is. Jij kiest, je zet het uit wanneer je wilt.",
      later:"Later", local:"Hier krijg je je herinneringen en de berichten van je groepen.", nudgeOff:"Genoteerd: geen aanmoedigingen meer. Je kunt ze terugzetten in « Mijn profiel »."},
    en:{on:"✓ On for this device.", off:"Not on for this device yet.", enable:"🔔 Turn on for this device", disable:"Turn off for this device", test:"Send me a test",
      testOk:"Test requested: it will arrive within 5 minutes.", testWait:"A test is already on its way.", enabled:"Notifications are on for this device.", disabled:"Notifications are off for this device.",
      denied:"Notifications are blocked for this site in your browser or phone settings. Allow them there, then come back here.",
      none:"This browser can't receive notifications. Try an up-to-date Chrome, Edge, Firefox or Safari.",
      ios:"On iPhone and iPad, notifications work once SportsGroup is on your home screen: tap Share, then \"Add to Home Screen\". Then open SportsGroup from its icon and come back here.", iosBtn:"How to install",
      soon:"Notifications are coming very soon.", err:"Can't turn them on right now. Please try again later.",
      hint:"Works on phones and computers. Choose below what you receive, nothing at night (10 pm to 7:30 am), and turn it off whenever you like.",
      title:"Notifications on this device", askT:"🔔 Never miss an outing", askS:"A reminder the evening before, your group's messages and a gentle nudge when your week is empty. You choose, and you can turn it off anytime.",
      later:"Later", local:"Your reminders and group messages will show up here.", nudgeOff:"Got it: no more nudges. You can turn them back on in \"My profile\"."},
    de:{on:"✓ Auf diesem Gerät aktiv.", off:"Auf diesem Gerät noch nicht aktiv.", enable:"🔔 Auf diesem Gerät aktivieren", disable:"Auf diesem Gerät ausschalten", test:"Test schicken",
      testOk:"Test angefordert: Er kommt innerhalb von 5 Minuten.", testWait:"Ein Test ist schon unterwegs.", enabled:"Benachrichtigungen auf diesem Gerät aktiv.", disabled:"Benachrichtigungen auf diesem Gerät ausgeschaltet.",
      denied:"Benachrichtigungen sind für diese Seite in den Browser- oder Handy-Einstellungen blockiert. Erlaube sie dort und komm dann zurück.",
      none:"Dieser Browser kann keine Benachrichtigungen empfangen. Versuch es mit aktuellem Chrome, Edge, Firefox oder Safari.",
      ios:"Auf iPhone und iPad funktionieren Benachrichtigungen, wenn SportsGroup auf dem Home-Bildschirm ist: Teilen, dann „Zum Home-Bildschirm“. Öffne SportsGroup danach über das Symbol und komm hierher zurück.", iosBtn:"So installierst du es",
      soon:"Benachrichtigungen kommen sehr bald.", err:"Aktivieren klappt gerade nicht. Versuch es später noch einmal.",
      hint:"Funktioniert auf Handy und Computer. Unten wählst du, was du bekommst, nachts nichts (22 bis 7:30 Uhr), und du kannst jederzeit ausschalten.",
      title:"Benachrichtigungen auf diesem Gerät", askT:"🔔 Verpasse keine Aktivität mehr", askS:"Eine Erinnerung am Vorabend, die Nachrichten deiner Gruppe und ein kleiner Anstoß, wenn deine Woche leer ist. Du entscheidest und kannst jederzeit ausschalten.",
      later:"Später", local:"Hier erscheinen deine Erinnerungen und die Nachrichten deiner Gruppen.", nudgeOff:"Notiert: keine Anstupser mehr. Du kannst sie in „Mein Profil“ wieder einschalten."}};
  function P(k){ var t = PT[LANG] || PT.fr; return t[k] != null ? t[k] : PT.fr[k]; }
  function esc_(s){ return String(s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function flag(){ try { return JSON.parse(localStorage.getItem("sg-push") || "{}") || {}; } catch(e) { return {}; } }
  function setFlag(o){ try { if (o) localStorage.setItem("sg-push", JSON.stringify(o)); else localStorage.removeItem("sg-push"); } catch(e) {} }
  function today(){ return new Date().toISOString().slice(0, 10); }
  var ua = navigator.userAgent || "", IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function supported(){ return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function standalone(){ return typeof SG_STANDALONE === "function" && SG_STANDALONE(); }
  function key2bytes(k){ var t = k.replace(/-/g, "+").replace(/_/g, "/"), b = atob(t + "===".slice((t.length + 3) % 4)), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function sameKey(sub, k){ try { var a = new Uint8Array(sub.options.applicationServerKey), b = key2bytes(k); if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; } catch(e) { return true; } }
  function reg(){ return Promise.race([navigator.serviceWorker.ready, new Promise(function(_, no){ setTimeout(function(){ no(new Error("sw")); }, 8000); })]); }
  var vapid = null, state = "?";   /* état : ? (inconnu), none, ios, soon, denied, off, on */
  function loadKey(){ return vapid !== null ? Promise.resolve(vapid) : sb.from("app_settings").select("value").eq("key", "push").maybeSingle().then(function(r){ vapid = (r.data && r.data.value && r.data.value.vapid) || ""; return vapid; }, function(){ return ""; }); }
  function current(){ return reg().then(function(r){ return r.pushManager.getSubscription(); }); }
  function send(sub){ var j = sub.toJSON(); return sb.rpc("sg_push_subscribe", {p_endpoint:j.endpoint, p_p256dh:j.keys.p256dh, p_auth:j.keys.auth, p_sport:SPORT_KEY}).then(function(r){ if (r.error) throw r.error; setFlag({u:S.uid, d:today()}); }); }
  /* Où en est cet appareil ? */
  function refresh(){
    if (!supported()) { state = IOS && !standalone() ? "ios" : "none"; return Promise.resolve(state); }
    if (IOS && !standalone()) { state = "ios"; return Promise.resolve(state); }
    return loadKey().then(function(k){
      if (!k) return (state = "soon");
      if (Notification.permission === "denied") return (state = "denied");
      return current().then(function(sub){
        var f = flag();
        if (sub && !sameKey(sub, k)) return sub.unsubscribe().then(function(){ return autoSub(k, f); });   /* clé changée par l'équipe : on réabonne sans rien demander */
        if (sub) { if (S.uid && f.u === S.uid && f.d !== today()) send(sub).catch(function(){}); return (state = f.u === S.uid ? "on" : "off"); }
        return autoSub(k, f);
      });
    }).catch(function(){ return (state = "none"); });
  }
  /* Même membre, permission déjà donnée (reconnexion, clé changée) : on réactive sans nouvelle question */
  function autoSub(k, f){
    if (S.uid && f.u === S.uid && Notification.permission === "granted")
      return reg().then(function(r){ return r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:key2bytes(k)}); }).then(send).then(function(){ return (state = "on"); }, function(){ return (state = "off"); });
    return Promise.resolve(state = "off");
  }
  function enable(){
    return loadKey().then(function(k){
      if (!k) throw new Error("soon");
      return Notification.requestPermission().then(function(p){
        if (p !== "granted") { state = p === "denied" ? "denied" : "off"; throw new Error("perm"); }
        return reg().then(function(r){ return r.pushManager.getSubscription().then(function(old){ return old && !sameKey(old, k) ? old.unsubscribe() : null; })
          .then(function(){ return r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:key2bytes(k)}); })
          .then(send).then(function(){ state = "on"; try { r.showNotification(P("enabled"), {body:P("local"), tag:"sg-on", icon:iconUrl()}); } catch(e) {} }); });
      });
    }).then(function(){ var a = SG_LOAD(); if (a && !a.notifPush) { a.notifPush = true; SG_STORE(a); } toast(P("enabled")); },
      function(e){ if (e && e.message === "perm") toast(state === "denied" ? P("denied") : P("off")); else toast(P(e && e.message === "soon" ? "soon" : "err")); });
  }
  function disable(){
    return current().then(function(sub){ if (!sub) return; var ep = sub.endpoint;
      return sb.rpc("sg_push_unsubscribe", {p_endpoint:ep}).then(function(){ return sub.unsubscribe(); }); })
      .then(function(){ setFlag(null); state = "off"; toast(P("disabled")); }, function(){ state = "off"; toast(P("err")); });
  }
  function iconUrl(){ return (SPORT_KEY === "velo" ? "" : "../") + "assets/icons/v2/" + SPORT_KEY + "-192.png"; }

  /* « Mon profil » : état de l'appareil et boutons, à la place de l'ancienne case « Notifications sur le téléphone » */
  function boxHtml(){
    var st = state, btn = function(attr, lab, main){ return '<button type="button" class="btn ' + (main ? "btn-main" : "btn-ghost") + '" ' + attr + ">" + lab + "</button>"; };
    var msg = {on:P("on"), off:P("off"), denied:P("denied"), none:P("none"), ios:P("ios"), soon:P("soon"), "?":"…"}[st];
    var acts = st === "on" ? btn("data-push-test", P("test")) + btn("data-push-off", P("disable")) : st === "off" ? btn("data-push-on", P("enable"), true) : st === "ios" ? btn("data-push-ios", P("iosBtn")) : "";
    return '<div class="sg-push"><b>' + P("title") + '</b><p class="sg-push-st' + (st === "on" ? " on" : "") + '" role="status">' + esc_(msg) + "</p>" + (acts ? '<div class="row">' + acts + "</div>" : "") + '<p class="sga-hint">' + P("hint") + "</p></div>";
  }
  function wireBox(box){
    if (!box) return;
    box.innerHTML = boxHtml();
    var b = function(sel, fn){ var x = box.querySelector(sel); if (x) x.addEventListener("click", function(){ x.disabled = true; Promise.resolve(fn()).then(function(){ wireBox(box); }); }); };
    b("[data-push-on]", enable); b("[data-push-off]", disable);
    b("[data-push-ios]", function(){ SG_INSTALL(); });
    b("[data-push-test]", function(){ return current().then(function(sub){ return sub && sb.rpc("sg_push_test", {p_endpoint:sub.endpoint}); }).then(function(r){ toast(r && r.data ? P("testOk") : P("testWait")); }, function(){ toast(P("err")); }); });
  }
  var _prof = SG_PROFILE;
  SG_PROFILE = function(){
    _prof.apply(this, arguments);
    var box = document.querySelector("#sglegal [data-push-box]"); if (!box) return;
    wireBox(box); refresh().then(function(){ if (box.isConnected) wireBox(box); });
  };

  /* Accueil : une carte, une fois, pour proposer d'activer (jamais la question du navigateur sans geste du membre) */
  function askCard(){
    if (!S.uid || state !== "off" || !supported() || Notification.permission !== "default") return "";
    var f = flag(); if (f.later && Date.now() - f.later < 30 * 864e5) return "";
    return '<section class="card sg-push-card"><div><b>' + P("askT") + '</b><p class="muted">' + P("askS") + '</p><div class="row"><button class="btn btn-main" data-push-ask>' + P("enable") + '</button><button class="btn btn-ghost" data-push-later>' + P("later") + "</button></div></div></section>";
  }
  var _acc = vAccueil;
  vAccueil = function(){ var h = _acc.apply(this, arguments), c = askCard(); if (!c) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c; };

  /* Espace Admin : clés d'envoi et chiffres */
  var AD = {t:"Notifications sur téléphone", keyOn:"Clé d'envoi en place depuis le ", keyOff:"Pas encore de clé d'envoi : les membres ne peuvent pas activer les notifications.",
    make:"Créer les clés d'envoi", remake:"Recréer les clés", remakeAsk:"Recréer les clés ? Les appareils déjà activés se réabonneront seuls à la prochaine visite du membre. Il faudra aussi remplacer les deux secrets VAPID dans Supabase.",
    made:"Clés créées. Copie maintenant la clé privée dans Supabase : elle n'est enregistrée nulle part ailleurs et ne sera plus affichée.",
    pub:"VAPID_PUBLIC (clé publique, déjà enregistrée pour le site)", priv:"VAPID_PRIVATE (clé privée : à copier dans Supabase > Edge Functions > Secrets, ne la donne à personne)",
    stats:function(s){ return s.devices + " appareil(s) actif(s) pour " + s.members + " membre(s) · " + s.sent7 + " envoi(s) en 7 jours · relance coupée par " + s.nudge_off + " membre(s)"; }};
  var _adm = vAdmin;
  vAdmin = function(){
    var h = _adm.apply(this, arguments);
    if (typeof role === "undefined" || role !== "admin" || !S.admin) return h;
    var on = vapid && vapid.length > 20, at = (S.pushAt || "");
    return h + '<section class="card stack sg-push-adm"><h2>' + AD.t + '</h2><p class="muted">' + (on ? AD.keyOn + esc_(at) : AD.keyOff) + '</p><p class="muted" data-push-stats></p>' +
      '<div class="row"><button class="btn ' + (on ? "btn-ghost" : "btn-main") + '" data-push-keys>' + (on ? AD.remake : AD.make) + '</button></div><div data-push-out></div></section>';
  };
  function makeKeys(btn){
    if (vapid && !confirm(AD.remakeAsk)) return;
    btn.disabled = true;
    crypto.subtle.generateKey({name:"ECDSA", namedCurve:"P-256"}, true, ["sign", "verify"]).then(function(kp){
      return Promise.all([crypto.subtle.exportKey("raw", kp.publicKey), crypto.subtle.exportKey("jwk", kp.privateKey)]);
    }).then(function(x){
      var b = new Uint8Array(x[0]), s = ""; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
      var pub = btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), priv = x[1].d, at = today();
      return sb.from("app_settings").update({value:{vapid:pub, at:at}, updated_at:new Date().toISOString()}).eq("key", "push").select("key").then(function(r){
        if (r.error || !r.data || !r.data.length) throw r.error || new Error("app_settings");
        vapid = pub; S.pushAt = at;
        var out = document.querySelector("#main [data-push-out]"); if (!out) return;
        out.innerHTML = '<p class="sga-ok">' + AD.made + '</p><label class="sga-f"><span>' + AD.pub + '</span><input readonly value="' + esc_(pub) + '"></label><label class="sga-f"><span>' + AD.priv + '</span><input readonly data-push-priv value="' + esc_(priv) + '"></label>';
        out.querySelectorAll("input").forEach(function(i){ i.addEventListener("focus", function(){ i.select(); }); });
        btn.textContent = AD.remake; btn.disabled = false;
      });
    }).catch(function(e){ btn.disabled = false; toast("Erreur : " + ((e && e.message) || e)); });
  }

  /* Après chaque affichage : boutons de l'accueil et de l'admin */
  var _bind = bind;
  bind = function(h){
    _bind.apply(this, arguments);
    var q = function(s){ return document.querySelector("#main " + s); };
    var ask = q("[data-push-ask]");
    if (ask) ask.addEventListener("click", function(){ ask.disabled = true; enable().then(function(){ var c = ask.closest(".sg-push-card"); if (c) c.remove(); }); });
    var lt = q("[data-push-later]");
    if (lt) lt.addEventListener("click", function(){ var f = flag(); f.later = Date.now(); setFlag(f); var c = lt.closest(".sg-push-card"); if (c) c.remove(); });
    var mk = q("[data-push-keys]");
    if (mk) {
      mk.addEventListener("click", function(){ makeKeys(mk); });
      sb.rpc("sg_push_admin").then(function(r){ var el = q("[data-push-stats]"); if (el && r.data) el.textContent = AD.stats(r.data); });
    }
  };

  /* Connexion / déconnexion : cet appareil suit le membre connecté */
  var lastUid = null;
  function onUser(){
    if (S.uid === lastUid) return;
    var was = lastUid; lastUid = S.uid;
    if (!S.uid && was && supported()) {   /* déconnexion ou compte supprimé : plus rien n'arrive sur cet appareil */
      current().then(function(sub){ return sub && sub.unsubscribe(); }).catch(function(){}); state = "off"; return; }
    if (!S.uid) return;
    loadKey().then(function(){ return refresh(); }).then(function(){
      /* bouton « Plus de relances » d'une notification : ?push=nonudge */
      try { var u = new URL(location.href); if (u.searchParams.get("push") === "nonudge") {
        u.searchParams.delete("push"); history.replaceState(null, "", u.pathname + u.search + u.hash);
        var a = SG_LOAD(); if (a) { a.notifNudge = 0; SG_STORE(a); toast(P("nudgeOff")); } } } catch(e) {}
      if (location.hash === "" || location.hash === "#accueil") rerender();
    });
    sb.from("app_settings").select("value").eq("key", "push").maybeSingle().then(function(r){ if (r.data && r.data.value) S.pushAt = r.data.value.at || ""; });
  }
  setInterval(onUser, 1000);
  setTimeout(onUser, 300);
})();
