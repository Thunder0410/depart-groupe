/* ---------- Visiteur sans compte, inscription au dernier moment (Martin, 19/12/2026) ----------
   Remplace la connexion obligatoire du 02/12/2026 : après un lien partagé, beaucoup abandonnaient devant l'écran
   « Connecte-toi ». Désormais :
   1. Sans compte, on voit les sorties et parties prévues (commune, jour, heure, allure, places) mais jamais les prénoms,
      photos, messages ni le point de rendez-vous exact : la base ne donne pas ces colonnes aux visiteurs (schema.sql).
   2. L'inscription est demandée au moment d'agir (« Je viens ! ») : e-mail, mot de passe, 18 ans et plus, conditions.
      Le groupe choisi est gardé (clé « sg-want » 7 jours, et avec le compte jusqu'à la première connexion) puis rejoint
      dès que la personne a donné son prénom (dernière étape, sports/live.js onboardPanel).
   3. Ma semaine, Mes sorties, les fiches des membres, les défis, l'admin et la création d'un groupe restent réservés aux membres.
   La confirmation de l'adresse e-mail (sg_guard, anti-robots) reste obligatoire avant toute action.
   Seulement en mode test (vrais comptes). Injecté par sports/build.py en dernier. */
var SG_VI_T = {
  fr:{bT:"Regarde ce qui se prépare près de chez toi", bP:"Pas besoin de compte pour regarder. Pour rejoindre un groupe, une adresse e-mail et un mot de passe suffisent : on te les demande au moment de le rejoindre.",
      signup:"Créer mon compte", login:"Me connecter", tour:"Comment ça marche ?", age:"Réservé aux personnes de 18 ans et plus.",
      lockT:"Réservé aux membres", lockP:"Ma semaine, Mes sorties, les fiches des membres, les messages et la création d'un groupe sont réservés aux membres : c'est ce qui protège leurs informations. L'inscription est gratuite.",
      back:"Voir les sorties prévues", backp:"Voir les parties prévues",
      lead:"Une adresse e-mail et un mot de passe suffisent. Ton prénom et ton sport te seront demandés juste après.",
      keep:function(g, w){ return "Ton choix est gardé : « " + g + " », " + w + ". Tu seras ajouté au groupe dès ta première connexion."; },
      go:"Créer mon compte", after:"On t'envoie un e-mail pour confirmer ton adresse : c'est ce qui protège le site des faux comptes.",
      full:"Je préfère remplir tout mon profil maintenant", kept:"Ton choix est gardé : tu seras ajouté au groupe dès que tu te connectes.",
      gone:"Le groupe que tu avais choisi n'est plus disponible (complet, annulé ou déjà parti). Regarde les autres sorties prévues.",
      joined:function(g){ return "C'est fait : tu es dans le groupe « " + g + " »."; }},
  nl:{bT:"Kijk wat er bij jou in de buurt gepland is", bP:"Je hebt geen account nodig om te kijken. Om bij een groep aan te sluiten volstaan een e-mailadres en een wachtwoord: we vragen ze pas wanneer je aansluit.",
      signup:"Account aanmaken", login:"Inloggen", tour:"Hoe werkt het?", age:"Enkel voor personen van 18 jaar en ouder.",
      lockT:"Enkel voor leden", lockP:"Mijn week, Mijn ritten, de fiches van de leden, de berichten en een groep aanmaken zijn voorbehouden aan leden: zo blijven hun gegevens beschermd. Inschrijven is gratis.",
      back:"Bekijk de geplande ritten", backp:"Bekijk de geplande matchen",
      lead:"Een e-mailadres en een wachtwoord volstaan. Je voornaam en je sport vragen we meteen daarna.",
      keep:function(g, w){ return "Je keuze is bewaard: « " + g + " », " + w + ". Je wordt bij de groep gevoegd zodra je voor het eerst inlogt."; },
      go:"Account aanmaken", after:"We sturen je een e-mail om je adres te bevestigen: zo beschermen we de site tegen nepaccounts.",
      full:"Ik vul liever nu mijn hele profiel in", kept:"Je keuze is bewaard: je wordt bij de groep gevoegd zodra je inlogt.",
      gone:"De groep die je koos is niet meer beschikbaar (volzet, geannuleerd of al vertrokken). Bekijk de andere geplande ritten.",
      joined:function(g){ return "Gelukt: je zit in de groep « " + g + " »."; }},
  en:{bT:"See what's coming up near you", bP:"No account needed to look around. To join a group, an email address and a password are enough: we only ask for them when you join.",
      signup:"Create my account", login:"Log in", tour:"How does it work?", age:"For people aged 18 and over only.",
      lockT:"Members only", lockP:"My week, My rides, member profiles, messages and creating a group are for members only: that's what keeps their information safe. Signing up is free.",
      back:"See planned rides", backp:"See planned matches",
      lead:"An email address and a password are enough. We'll ask for your first name and sport right after.",
      keep:function(g, w){ return "Your choice is kept: \"" + g + "\", " + w + ". You'll be added to the group as soon as you first log in."; },
      go:"Create my account", after:"We'll email you to confirm your address: that's how we keep fake accounts out.",
      full:"I'd rather fill in my whole profile now", kept:"Your choice is kept: you'll be added to the group as soon as you log in.",
      gone:"The group you chose is no longer available (full, cancelled or already gone). Have a look at the other planned rides.",
      joined:function(g){ return "Done: you're in the group \"" + g + "\"."; }},
  de:{bT:"Sieh dir an, was in deiner Nähe geplant ist", bP:"Zum Anschauen brauchst du kein Konto. Um einer Gruppe beizutreten, genügen eine E-Mail-Adresse und ein Passwort: Wir fragen erst danach, wenn du beitrittst.",
      signup:"Konto erstellen", login:"Anmelden", tour:"Wie funktioniert's?", age:"Nur für Personen ab 18 Jahren.",
      lockT:"Nur für Mitglieder", lockP:"Meine Woche, Meine Ausfahrten, die Profile der Mitglieder, die Nachrichten und das Erstellen einer Gruppe sind Mitgliedern vorbehalten: So bleiben ihre Daten geschützt. Die Anmeldung ist kostenlos.",
      back:"Geplante Ausfahrten ansehen", backp:"Geplante Spiele ansehen",
      lead:"Eine E-Mail-Adresse und ein Passwort genügen. Deinen Vornamen und deinen Sport fragen wir gleich danach.",
      keep:function(g, w){ return "Deine Wahl ist gespeichert: „" + g + "“, " + w + ". Du wirst der Gruppe hinzugefügt, sobald du dich zum ersten Mal anmeldest."; },
      go:"Konto erstellen", after:"Wir schicken dir eine E-Mail, um deine Adresse zu bestätigen: So halten wir falsche Konten fern.",
      full:"Ich fülle lieber gleich mein ganzes Profil aus", kept:"Deine Wahl ist gespeichert: Du wirst der Gruppe hinzugefügt, sobald du dich anmeldest.",
      gone:"Die gewählte Gruppe ist nicht mehr verfügbar (voll, abgesagt oder schon gestartet). Sieh dir die anderen geplanten Ausfahrten an.",
      joined:function(g){ return "Erledigt: Du bist in der Gruppe „" + g + "“."; }}
};
function SG_VI_TX(k){ var t = SG_VI_T[LANG] || SG_VI_T.fr; return t[k]; }
var SG_QUICK = null;
(function(){
  if (typeof SG_LIVE_ON === "undefined" || !SG_LIVE_ON || typeof SG_LV === "undefined" || !SG_LV.sb || !SG_LV.auth) return;
  var sb = SG_LV.sb, S = SG_LV.S, H = SG_LV.auth, KEY = "sg-want", DAYS = 7;
  var anon = function(){ return SG_LV.anon(); };
  var padel = function(){ return SPORT_KEY === "padel"; };

  /* Le groupe choisi avant d'avoir un compte : gardé 7 jours sur l'appareil (cookies.html) */
  function wantSave(id){ try { localStorage.setItem(KEY, JSON.stringify({r:id, at:Date.now()})); } catch(e) {} }
  function wantGet(){ try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && H.isUuid(o.r) && Date.now() - o.at < DAYS * 864e5) return o.r; localStorage.removeItem(KEY); } catch(e) {} return ""; }
  function wantClear(){ try { localStorage.removeItem(KEY); } catch(e) {} }
  function when(g){ return (typeof jour === "function" ? jour(g.jour) : g.jour) + " · " + g.heure; }

  /* ---------- Inscription courte ---------- */
  SG_QUICK = function(ctx, draft){
    ctx = ctx || {}; draft = draft || {};
    if (!anon()) return;
    var A = SG_A(), g = ctx.ride ? GROUPES.find(function(x){ return x.id === ctx.ride; }) : null;
    if (g && !ctx.gl) wantSave(g.id);
    var ck = function(id, html, on){ return SG_CHECK(id, html, on); };
    var el = SG_PANEL(A.signup,
      '<p class="sgq-ctx' + (g ? " sga-ok" : "") + '">' + esc(g ? SG_VI_TX("keep")(gname(g), when(g)) : SG_VI_TX("lead")) + "</p>" +
      SG_STRAVA_BTN() + '<div class="sgq-form">' +
      SG_FIELD("a-email", A.email, "email", draft.email || "", "", 'autocomplete="email" required') + SG_FIELD("a-pwd", A.pwd, "password", "", A.pwdHint) +
      '<div class="sg-trap" aria-hidden="true"><label for="a-site">Ne pas remplir</label><input id="a-site" name="a-site" type="text" tabindex="-1" autocomplete="off"></div>' +
      ck("a-age", A.age, draft.age) + ck("a-terms", A.terms, draft.terms) + ck("a-news", A.news, draft.news) + ck("a-mailback", A.mailBack, draft.mailBack !== false) + "</div>" +
      '<p class="sga-err" role="alert" hidden></p><div class="sga-actions"><button type="button" class="btn btn-main" data-q-go>' + esc(SG_VI_TX("go")) + "</button></div>" +
      '<p class="sga-hint sgq-after">' + esc(SG_VI_TX("after")) + "</p>" +
      '<p class="sga-swap">' + A.hasAcc + ' <button type="button" class="sga-link" data-swap>' + A.login + "</button></p>" +
      '<p class="sgq-full"><button type="button" class="sga-link" data-q-full>' + esc(SG_VI_TX("full")) + "</button></p>");
    var card = el.querySelector(".sgl-card"); if (card) card.classList.add("sgq");
    H.panelFix(el); if (SG_LV.refBanner) SG_LV.refBanner(el);
    var read = function(){ var v = function(id){ var i = el.querySelector("#" + id); return i ? (i.type === "checkbox" ? i.checked : i.value) : ""; };
      return {email:String(v("a-email")).trim(), age:v("a-age"), terms:v("a-terms"), news:v("a-news"), mailBack:v("a-mailback")}; };
    el.querySelectorAll("[data-show]").forEach(function(b){ b.addEventListener("click", function(){ var i = el.querySelector("#" + b.dataset.show); i.type = i.type === "password" ? "text" : "password"; }); });
    /* Lire les conditions puis revenir au formulaire, sans perdre ce qui est rempli (sauf le mot de passe) */
    el.querySelectorAll("a[data-legal]").forEach(function(x){ x.href = "#"; x.addEventListener("click", function(e){ e.preventDefault(); var d = read(); SG_LEGAL(x.dataset.legal);
      var c = document.querySelector("#sglegal .sgl-x"); if (c) c.addEventListener("click", function(){ SG_QUICK(ctx, d); }, {once:true}); }); });
    el.querySelector("[data-swap]").addEventListener("click", function(){ SG_LOGIN(); });
    el.querySelector("[data-q-full]").addEventListener("click", function(){ var d = read(); SG_DRAFT = {}; SG_SIGNUP(1); var e2 = document.getElementById("sglegal"), m = e2 && e2.querySelector("#a-email"); if (m && d.email) m.value = d.email; });
    var go = el.querySelector("[data-q-go]");
    el.querySelector("#a-pwd").addEventListener("keydown", function(e){ if (e.key === "Enter") go.click(); });
    go.addEventListener("click", function(){
      var d = read(), pw = el.querySelector("#a-pwd").value;
      if (!SG_ERR(el, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ? A.errEmail : pw.length < 8 ? A.errPwd : !d.age ? A.errAge : !d.terms ? A.errTerms : "")) {
        var bad = el.querySelector(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ? "#a-email" : pw.length < 8 ? "#a-pwd" : !d.age ? "#a-age" : "#a-terms"); if (bad) bad.focus(); return; }
      var want = ctx.gl ? "" : wantGet(), done = function(msg){ SG_PANEL(A.signup, '<p class="sga-ok">' + esc(msg) + "</p>" + (want || ctx.gl ? '<p class="sga-hint">' + esc(SG_VI_TX("kept")) + "</p>" : "")); };
      /* champ piège rempli (robot) : même réponse, aucun compte créé */
      if (el.querySelector("#a-site").value) { done(H.LV("checkMail")(d.email)); return; }
      var st = {quick:true, refVis:1, agenda:1, agendaFriends:false, suggest:true, notifMail:!!d.news, notifPush:true, notifFav:true, news:!!d.news, mailBack:d.mailBack !== false,
        /* preuve de l'acceptation (version des conditions, date, majorité déclarée), comme l'inscription complète */
        accept:{terms:SG_TERMS_VERSION, privacy:SG_TERMS_VERSION, adult:true, at:new Date().toISOString(), via:"quick"}};
      if (want) st.want = want;
      go.disabled = true;
      sb.auth.signUp({email:d.email, password:pw, options:{emailRedirectTo:H.siteUrl(), data:{prenom:"", nom:"", sports:[SPORT_KEY], levels:{}, region:LIEUX[demande.lieu] ? demande.lieu : "", lang:LANG, ref:H.refGet(), settings:st}}}).then(function(res){
        go.disabled = false;
        if (res.error) { SG_ERR(el, H.err(res.error)); return; }
        H.refClear();
        if (res.data && res.data.session) { el.hidden = true; return; }
        if (res.data && res.data.user && res.data.user.identities && !res.data.user.identities.length) { SG_PANEL(A.signup, '<p class="sga-ok">' + esc(H.LV("taken")) + "</p>"); return; }
        done(H.LV("checkMail")(d.email));
      }, function(e){ go.disabled = false; SG_ERR(el, H.err(e)); });
    });
    var f = el.querySelector("#a-email"); if (f) setTimeout(function(){ try { f.focus({preventScroll:true}); } catch(e) {} }, 0);
    return el;
  };

  /* Bouton « S'inscrire » du menu : la version courte aussi */
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest('[data-acc="signup"]'); if (!b || !anon()) return;
    e.preventDefault(); e.stopImmediatePropagation(); SG_QUICK();
  }, true);
  /* « Je viens ! » sans compte : on garde le choix et on demande l'inscription (avant le message « Tu as rejoint ») */
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest("#main #join"); if (!b || !anon()) return;
    var h = (location.hash || "").slice(1); if (h.indexOf("groupe-") !== 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var id = h.slice(7), gl = typeof SG_GL !== "undefined" && SG_GL.token && SG_GL.info && SG_GL.info.ride === id;
    SG_QUICK({ride:id, gl:!!gl});
  }, true);

  /* ---------- Après la première connexion : rejoindre le groupe gardé ---------- */
  var busy = false;
  function wantRun(){
    if (busy || !S.uid || !S.ready || !S.snap || !S.prof || !S.priv || !S.priv.settings || !S.priv.settings.accept || S.onb || SG_LV.needsOnboard()) return;
    var st = S.priv.settings, id = wantGet() || (typeof st.want === "string" ? st.want : "");
    if (!id && st.want == null) return;
    busy = true; wantClear();
    if (st.want != null) { var ns = Object.assign({}, st); delete ns.want; S.priv.settings = ns;
      sb.from("private_profiles").update({settings:ns}).eq("id", S.uid).then(function(){}, function(){}); }
    var g = H.isUuid(id) ? GROUPES.find(function(x){ return x.id === id; }) : null;
    busy = false;
    if (!g) { if (id) toast(SG_VI_TX("gone")); return; }
    if (location.hash !== "#groupe-" + id) location.hash = "groupe-" + id;
    if (joined.has(id)) return;
    if (g.cancelled || g.max - nbMembres(g) <= 0) { toast(SG_VI_TX("gone")); return; }
    joined.add(id); gMaybe.delete(id); rerender(); toast(SG_VI_TX("joined")(gname(g)));
  }

  /* ---------- Bandeau de l'accueil et pages réservées aux membres ---------- */
  function acts(){ return '<div class="row sgv-acts"><button type="button" class="btn btn-main" data-v-signup>' + esc(SG_VI_TX("signup")) + '</button><button type="button" class="btn btn-ghost" data-v-login>' + esc(SG_VI_TX("login")) + "</button></div>"; }
  function banner(){
    return '<section class="card sgv-banner" aria-labelledby="sgv-t"><h2 id="sgv-t">👋 ' + esc(SG_VI_TX("bT")) + "</h2><p>" + esc(SG_VI_TX("bP")) + "</p>" + acts() +
      '<p class="sgv-age">' + esc(SG_VI_TX("age")) + (typeof showIntro === "function" ? ' · <button type="button" class="lnk" data-v-tour>' + esc(SG_VI_TX("tour")) + "</button>" : "") + "</p></section>";
  }
  function lock(){
    return '<section class="card stack sgv-lock" aria-labelledby="sgv-lt"><h2 id="sgv-lt">🔒 ' + esc(SG_VI_TX("lockT")) + "</h2><p>" + esc(SG_VI_TX("lockP")) + "</p>" + acts() +
      '<p><a href="#accueil" class="lnk">← ' + esc(SG_VI_TX(padel() ? "backp" : "back")) + '</a></p><p class="sgv-age">' + esc(SG_VI_TX("age")) + "</p></section>";
  }
  var LOCKED = ["semaine", "publier", "mes-sorties", "cyclos", "confiance", "avis", "plus", "parrainer", "defis", "admin"];
  function locked(h){ return LOCKED.indexOf(h) >= 0 || h.indexOf("membre-") === 0; }
  var _vAccueilV = vAccueil;
  vAccueil = function(){ var h = _vAccueilV.apply(this, arguments); if (!anon()) return h; var at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + banner() + h.slice(at) : banner() + h; };
  var _renderV = render;
  render = function(){
    _renderV.apply(this, arguments);
    var h = (location.hash || "#accueil").slice(1), m = document.getElementById("main");
    document.documentElement.classList.toggle("sg-visitor", anon());
    if (anon() && m && locked(h)) m.innerHTML = '<div class="view">' + lock() + "</div>";
    if (m) m.querySelectorAll("[data-v-signup]").forEach(function(b){ b.addEventListener("click", function(){ SG_QUICK(); }); });
    if (m) m.querySelectorAll("[data-v-login]").forEach(function(b){ b.addEventListener("click", function(){ SG_LOGIN(); }); });
    var t = m && m.querySelector("[data-v-tour]"); if (t) t.addEventListener("click", function(){ showIntro(0); });
    setTimeout(wantRun, 0);
  };
  rerender = function(){ keepScroll = true; render(); };
  /* Inscription demandée par un lien (#inscription) ou par la fin de la présentation : la version courte */
  (function(){ var h = (location.hash || "").slice(1); if (h === "inscription" || h === "signup") setTimeout(function(){ if (anon()) SG_QUICK(); }, 50); })();
})();
