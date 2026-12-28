/* ---------- Inviter quelqu'un dans un groupe précis par un lien (Martin, 16/12/2026) ----------
   1. Sur la page d'un groupe où il est inscrit, un membre touche « Inviter dans ce groupe » : le menu de partage du téléphone
      s'ouvre (WhatsApp, SMS…) avec un récapitulatif et un lien ?groupe=<code> (sg_ride_link ; copié sur ordinateur).
   2. La personne qui ouvre le lien sans être connectée arrive directement sur la page du groupe (19/12/2026, s'il est public ;
      sinon sur l'accueil) avec, en tête, qui y va et l'invite, le groupe, le jour, l'heure, la commune et les places (jamais le
      nom des participants : sg_ride_link_info), et ce qu'est SportsGroup en trois phrases. « Je viens ! » ouvre l'inscription
      courte (sports/visiteur.js). Le code est gardé 7 jours sur l'appareil (clé « sg-join », cookies.html) le temps de créer son compte.
   3. Une fois connectée, elle est ajoutée au groupe (sg_ride_link_join) et voit tout de suite un récapitulatif : type de
      sortie, groupe, jour, heure, lieu, participants, et le bouton « Sortez-moi du groupe ».
   Seulement en mode test (vrais comptes). Injecté par sports/build.py après sports/inviter.js. */
var SG_GL_T = {
  fr:{btn:"Inviter dans ce groupe", cardT:"Invite quelqu'un dans ce groupe", cardSub:"Envoie le lien par WhatsApp, SMS ou e-mail. En l'ouvrant, la personne rejoint le groupe (elle peut en sortir en un clic). Un nouveau crée d'abord son compte.",
      share:function(sp, g, w, l){ return "Je t'ajoute à mon groupe sur SportsGroup : " + sp + " « " + g + " », " + w + ", " + l + ". Ouvre le lien pour voir le groupe ; tu peux en sortir en un clic :"; },
      copied:"Lien copié : colle-le dans un message.", manual:"Copie ce lien :", inv:function(n){ return n + " y va et t'invite dans son groupe"; }, invAnon:"On t'invite dans un groupe",
      places:function(n, m){ return n + " inscrit" + (n > 1 ? "s" : "") + " sur " + m; }, gateNext:"Touche « Je viens ! » : une adresse e-mail et un mot de passe suffisent pour créer ton compte, et tu seras ajouté au groupe, avec un bouton pour en sortir si tu changes d'avis.", want:"Je viens !", login:"J'ai déjà un compte",
      aboutT:"SportsGroup, c'est quoi ?", about:["Tu dis quand tu veux faire du sport, le site forme un groupe près de chez toi, à ton niveau.","On cherche une sortie, pas une personne : ce n'est pas un site de rencontre.","Gratuit pour l'essentiel. Chacun part sous sa propre responsabilité."],
      st:{full:"Ce groupe est complet.", started:"Ce groupe est déjà parti.", cancelled:"Ce groupe a été annulé.", refused:"Ce lien ne peut pas être utilisé avec ton compte.", invalid:"Ce lien d'invitation n'est pas (ou plus) valable."},
      recapT:"Tu es dans le groupe", by:function(n){ return n + " t'a ajouté à ce groupe avec son lien."; }, type:"Type", grp:"Groupe", when:"Quand", where:"Rendez-vous", who:"Participants", you:"toi",
      see:"Voir le groupe", out:"Sortez-moi du groupe", outOk:"C'est fait : tu n'es plus dans ce groupe.", already:"Tu étais déjà dans ce groupe.",
      sp:{velo:"Sortie vélo", padel:"Partie de padel", course:"Course à pied", rando:"Randonnée", natation:"Natation", muscu:"Séance de muscu"}},
  nl:{btn:"Uitnodigen in deze groep", cardT:"Nodig iemand uit in deze groep", cardSub:"Stuur de link via WhatsApp, sms of e-mail. Wie hem opent, sluit aan bij de groep (en kan er met één klik weer uit). Een nieuwkomer maakt eerst een account aan.",
      share:function(sp, g, w, l){ return "Ik voeg je toe aan mijn groep op SportsGroup: " + sp + " « " + g + " », " + w + ", " + l + ". Open de link om de groep te zien; je kunt er met één klik weer uit:"; },
      copied:"Link gekopieerd: plak hem in een bericht.", manual:"Kopieer deze link:", inv:function(n){ return n + " gaat mee en nodigt je uit in zijn of haar groep"; }, invAnon:"Je bent uitgenodigd in een groep",
      places:function(n, m){ return n + " van " + m + " ingeschreven"; }, gateNext:"Tik op « Ik kom! »: een e-mailadres en een wachtwoord volstaan om je account aan te maken, en je wordt aan de groep toegevoegd, met een knop om eruit te gaan als je van gedacht verandert.", want:"Ik kom!", login:"Ik heb al een account",
      aboutT:"Wat is SportsGroup?", about:["Je zegt wanneer je wilt sporten, de site vormt een groep bij jou in de buurt, op jouw niveau.","Je zoekt een activiteit, geen persoon: dit is geen datingsite.","Gratis voor het belangrijkste. Iedereen vertrekt op eigen verantwoordelijkheid."],
      st:{full:"Deze groep is volzet.", started:"Deze groep is al vertrokken.", cancelled:"Deze groep is geannuleerd.", refused:"Deze link kan niet met je account gebruikt worden.", invalid:"Deze uitnodigingslink is niet (meer) geldig."},
      recapT:"Je zit in de groep", by:function(n){ return n + " heeft je met zijn of haar link aan deze groep toegevoegd."; }, type:"Soort", grp:"Groep", when:"Wanneer", where:"Afspraakplaats", who:"Deelnemers", you:"jij",
      see:"Groep bekijken", out:"Haal me uit de groep", outOk:"Gedaan: je zit niet meer in deze groep.", already:"Je zat al in deze groep.",
      sp:{velo:"Fietstocht", padel:"Padelmatch", course:"Looptraining", rando:"Wandeling", natation:"Zwemmen", muscu:"Krachttraining"}},
  en:{btn:"Invite to this group", cardT:"Invite someone to this group", cardSub:"Send the link by WhatsApp, text or email. Opening it adds the person to the group (they can leave in one click). Newcomers create their account first.",
      share:function(sp, g, w, l){ return "I'm adding you to my group on SportsGroup: " + sp + " \"" + g + "\", " + w + ", " + l + ". Open the link to see the group; you can leave in one click:"; },
      copied:"Link copied: paste it in a message.", manual:"Copy this link:", inv:function(n){ return n + " is going and invites you to their group"; }, invAnon:"You're invited to a group",
      places:function(n, m){ return n + " of " + m + " signed up"; }, gateNext:"Tap \"I'm in!\": an email address and a password are enough to create your account, and you'll be added to the group, with a button to leave if you change your mind.", want:"I'm in!", login:"I already have an account",
      aboutT:"What is SportsGroup?", about:["You say when you want to do sport, the site forms a group near you, at your level.","You look for an outing, not a person: it's not a dating site.","Free for the essentials. Everyone takes part under their own responsibility."],
      st:{full:"This group is full.", started:"This group has already left.", cancelled:"This group was cancelled.", refused:"This link can't be used with your account.", invalid:"This invitation link isn't valid (any more)."},
      recapT:"You're in the group", by:function(n){ return n + " added you to this group with their link."; }, type:"Type", grp:"Group", when:"When", where:"Meeting point", who:"Participants", you:"you",
      see:"See the group", out:"Take me out of the group", outOk:"Done: you're no longer in this group.", already:"You were already in this group.",
      sp:{velo:"Bike ride", padel:"Padel match", course:"Run", rando:"Hike", natation:"Swim", muscu:"Gym session"}},
  de:{btn:"In diese Gruppe einladen", cardT:"Lade jemanden in diese Gruppe ein", cardSub:"Schick den Link per WhatsApp, SMS oder E-Mail. Wer ihn öffnet, tritt der Gruppe bei (und kann mit einem Klick wieder raus). Neue legen zuerst ein Konto an.",
      share:function(sp, g, w, l){ return "Ich füge dich meiner Gruppe auf SportsGroup hinzu: " + sp + " „" + g + "“, " + w + ", " + l + ". Öffne den Link, um die Gruppe zu sehen; du kannst mit einem Klick wieder raus:"; },
      copied:"Link kopiert: Füge ihn in eine Nachricht ein.", manual:"Kopiere diesen Link:", inv:function(n){ return n + " ist dabei und lädt dich in seine bzw. ihre Gruppe ein"; }, invAnon:"Du bist in eine Gruppe eingeladen",
      places:function(n, m){ return n + " von " + m + " angemeldet"; }, gateNext:"Tippe auf „Ich komme!“: Eine E-Mail-Adresse und ein Passwort genügen für dein Konto, und du wirst der Gruppe hinzugefügt, mit einem Knopf, um wieder auszutreten.", want:"Ich komme!", login:"Ich habe schon ein Konto",
      aboutT:"Was ist SportsGroup?", about:["Du sagst, wann du Sport machen willst, die Seite bildet eine Gruppe in deiner Nähe, auf deinem Niveau.","Du suchst eine Aktivität, keine Person: Das ist keine Dating-Seite.","Im Wesentlichen kostenlos. Jeder nimmt auf eigene Verantwortung teil."],
      st:{full:"Diese Gruppe ist voll.", started:"Diese Gruppe ist schon gestartet.", cancelled:"Diese Gruppe wurde abgesagt.", refused:"Dieser Link kann mit deinem Konto nicht verwendet werden.", invalid:"Dieser Einladungslink ist nicht (mehr) gültig."},
      recapT:"Du bist in der Gruppe", by:function(n){ return n + " hat dich mit seinem bzw. ihrem Link zu dieser Gruppe hinzugefügt."; }, type:"Art", grp:"Gruppe", when:"Wann", where:"Treffpunkt", who:"Teilnehmer", you:"du",
      see:"Gruppe ansehen", out:"Nimm mich aus der Gruppe", outOk:"Erledigt: Du bist nicht mehr in dieser Gruppe.", already:"Du warst schon in dieser Gruppe.",
      sp:{velo:"Radtour", padel:"Padel-Match", course:"Lauf", rando:"Wanderung", natation:"Schwimmen", muscu:"Krafttraining"}}
};
function SG_GL_TX(k){ var t = SG_GL_T[LANG] || SG_GL_T.fr; return t[k]; }
var SG_GL = {token:"", info:null, busy:false}, SG_GL_GATE = null;
(function(){
  if (typeof SG_LIVE_ON === "undefined" || !SG_LIVE_ON || typeof SG_LV === "undefined" || !SG_LV.sb) return;
  var sb = SG_LV.sb, S = SG_LV.S, KEY = "sg-join", DAYS = 7;
  function save(t){ try { localStorage.setItem(KEY, JSON.stringify({t:t, at:Date.now()})); } catch(e) {} }
  function stored(){ try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && /^[0-9a-f]{32}$/.test(o.t) && Date.now() - o.at < DAYS * 864e5) return o.t; localStorage.removeItem(KEY); } catch(e) {} return ""; }
  function forget(){ try { localStorage.removeItem(KEY); } catch(e) {} SG_GL.token = ""; }
  function fmtWhen(jour, heure){ var d = new Date(jour + "T12:00:00");
    return new Intl.DateTimeFormat(LANGS[LANG] || "fr-BE", {weekday:"long", day:"numeric", month:"long"}).format(d) + " · " + String(heure || "").slice(0, 5); }
  function town(k){ return LIEUX[k] ? LIEUX[k].nom[LANG] : (k ? String(k) : ""); }
  function spName(k){ return (SG_GL_TX("sp") || {})[k] || ""; }

  /* 1. Le lien ouvert : ?groupe=<code> est gardé puis retiré de l'adresse */
  try { var u = new URL(location.href), t = u.searchParams.get("groupe");
    if (t !== null) { u.searchParams.delete("groupe"); history.replaceState(null, "", u.pathname + u.search + u.hash); if (/^[0-9a-f]{32}$/.test(t)) { save(t); localStorage.setItem("dg-intro", "1"); /* l'aperçu présente déjà le site ; l'intro viendra après l'inscription */ } else toast(SG_GL_TX("st").invalid); }
  } catch(e) {}
  SG_GL.token = stored();

  /* 2. Aperçu pour la personne pas encore connectée : en tête de la page du groupe (ou de l'accueil s'il n'y est pas) */
  var anon = function(){ return SG_LV.anon ? SG_LV.anon() : !S.uid; };
  SG_GL_GATE = function(){
    var i = SG_GL.info; if (!i || !anon()) return "";
    var st = i.state !== "open" ? '<p class="sg-gl-st">' + esc(SG_GL_TX("st")[i.state] || "") + "</p>" : "";
    return '<section class="sg-gl-gate" aria-label="' + esc(i.by ? SG_GL_TX("inv")(i.by) : SG_GL_TX("invAnon")) + '"><p class="sg-gl-by">👋 ' + esc(i.by ? SG_GL_TX("inv")(i.by) : SG_GL_TX("invAnon")) + "</p>" +
      '<p class="sg-gl-what"><b>' + esc(spName(i.sport)) + (i.nom ? " « " + esc(i.nom) + " »" : "") + "</b><br>" + esc(fmtWhen(i.jour, i.heure)) + " · " + esc(town(i.lieu)) + " · " + esc(SG_GL_TX("places")(i.n, i.max)) + "</p>" + SG_LOCAL(i) + st +
      (i.state === "open" ? '<p class="sg-gl-next">' + esc(SG_GL_TX("gateNext")) + '</p><div class="row sgv-acts"><button type="button" class="btn btn-main" data-gl-want>' + esc(SG_GL_TX("want")) + '</button><button type="button" class="btn btn-ghost" data-gl-login>' + esc(SG_GL_TX("login")) + "</button></div>" : "") +
      '<details class="sg-gl-about"><summary>' + esc(SG_GL_TX("aboutT")) + "</summary><ul>" + SG_GL_TX("about").map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details></section>";
  };
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest("[data-gl-want], [data-gl-login]"); if (!b || !SG_GL.info) return;
    if (b.hasAttribute("data-gl-login")) { SG_LOGIN(); return; }
    if (typeof SG_QUICK === "function") SG_QUICK({ride:SG_GL.info.ride, gl:true}); else SG_SIGNUP(1);
  });
  /* Le lien ouvre la page du groupe quand le visiteur peut la voir (groupe public de ce sport, chargé) */
  var moved = false;
  function here(){ var i = SG_GL.info; return i && GROUPES.some(function(g){ return g.id === i.ride; }); }
  var _vAccueilGL = vAccueil;
  vAccueil = function(){
    var h = _vAccueilGL.apply(this, arguments), i = SG_GL.info; if (!i || !anon()) return h;
    if (here()) { if (!moved) { moved = true; setTimeout(function(){ location.hash = "groupe-" + i.ride; }, 0); } return h; }
    var c = SG_GL_GATE(), at = h.indexOf("<section"); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : c + h;
  };
  if (SG_GL.token) sb.rpc("sg_ride_link_info", {p_token:SG_GL.token}).then(function(res){
    var i = res && !res.error ? res.data : null;
    if (!i) { if (res && !res.error) { forget(); setTimeout(function(){ toast(SG_GL_TX("st").invalid); }, 1500); } return;   /* après le « Content de te revoir » */ }
    /* l'heure de la base est celle du lieu : on montre celle de l'appareil, et l'heure sur place si elle diffère */
    if (i.tz && /^\d{4}-/.test(String(i.jour))) { i.jourL = i.jour; i.heureL = String(i.heure).slice(0, 5); var w = SG_WALL(SG_INST(i.jour, i.heureL, i.tz), SG_MYTZ); i.jour = w.jour; i.heure = w.heure; }
    SG_GL.info = i;
    /* qui invite compte aussi comme parrain si la personne s'inscrit (même règle que le lien ?ref=, 30 jours) */
    try { if (i.ref && /^[a-z0-9]{6,12}$/i.test(i.ref) && !localStorage.getItem("sg-ref")) localStorage.setItem("sg-ref", JSON.stringify({c:i.ref, t:Date.now()})); } catch(e) {}
    if (anon()) rerender();
  });

  /* 3. Connecté (et inscription terminée) : ajout au groupe, puis récapitulatif */
  function ready(){ return S.uid && S.prof && S.priv && S.priv.settings && S.priv.settings.accept && !S.onb && !(SG_LV.needsOnboard && SG_LV.needsOnboard()); }
  function tryJoin(){
    if (!SG_GL.token || SG_GL.busy || !ready()) return;
    SG_GL.busy = true; var tok = SG_GL.token;
    sb.rpc("sg_ride_link_join", {p_token:tok}).then(function(res){
      if (res.error) { SG_GL.busy = false; return; }   /* hors ligne, 2FA à confirmer… : on réessaiera au prochain affichage */
      var r = res.data || {}; forget();
      if (r.state === "joined" || r.state === "already") {
        return SG_LV.reload().then(function(){ SG_GL.busy = false; location.hash = "groupe-" + r.ride; setTimeout(function(){ recap(r.ride, tok, r.state === "already"); }, 400); });
      }
      SG_GL.busy = false; toast(SG_GL_TX("st")[r.state] || SG_GL_TX("st").invalid);
    }, function(){ SG_GL.busy = false; });
  }
  function recap(id, tok, already){
    var g = GROUPES.find(function(x){ return x.id === id; }), i = SG_GL.info || {};
    var sport = g ? (g.sport || SPORT_KEY) : (i.sport || SPORT_KEY);
    var iso = g ? (/^\d{4}-\d{2}-\d{2}$/.test(String(g.jour)) ? g.jour : (typeof JOURS !== "undefined" && JOURS[g.jour]) || "") : i.jour;
    var nom = g ? gname(g) : (i.nom || ""), when = iso ? fmtWhen(iso, g ? g.heure : i.heure) : jour(g.jour) + " · " + g.heure;
    var where = g ? [g.rdv, town(g.lieu)].filter(Boolean).join(" · ") : town(i.lieu);
    var who = g ? g.membres.map(function(m){ return esc(m[0] + (m[1] ? " " + m[1] : "")); }).concat(["<b>" + esc(SG_GL_TX("you")) + "</b>"]) : [];
    var row = function(k, v){ return '<div class="kv"><span>' + esc(SG_GL_TX(k)) + "</span><b>" + v + "</b></div>"; };
    var el = SG_PANEL(esc(SG_GL_TX("recapT")),
      (already ? '<p class="sga-ok">' + esc(SG_GL_TX("already")) + "</p>" : (i.by ? '<p class="sga-ok">' + esc(SG_GL_TX("by")(i.by)) + "</p>" : "")) +
      '<div class="sg-gl-recap">' + row("type", esc(spName(sport))) + (nom ? row("grp", esc(nom)) : "") + row("when", esc(when)) + (where ? row("where", esc(where)) : "") +
      (who.length ? row("who", who.join(", ")) : "") + "</div>" +
      '<div class="sga-actions"><button type="button" class="btn btn-ghost" data-gl-out>' + esc(SG_GL_TX("out")) + '</button><button type="button" class="btn btn-main" data-gl-see>' + esc(SG_GL_TX("see")) + "</button></div>");
    el.querySelector("[data-gl-see]").addEventListener("click", function(){ el.hidden = true; });
    el.querySelector("[data-gl-out]").addEventListener("click", function(){ var b = this; b.disabled = true;
      sb.from("ride_members").delete().eq("ride_id", id).eq("user_id", S.uid).then(function(res){
        if (res.error) { b.disabled = false; toast(SG_LV.errText(res.error)); return; }
        el.hidden = true; joined.delete(id); toast(SG_GL_TX("outOk")); location.hash = "accueil"; SG_LV.reload(); }); });
  }
  SG_GL.recap = recap;
  var _renderGL = render;
  render = function(){ _renderGL.apply(this, arguments); if (SG_GL.token) tryJoin(); };

  /* 4. Page d'un groupe où l'on est inscrit : « Inviter dans ce groupe » */
  var _vGroupeGL = vGroupe;
  vGroupe = function(id){
    var h = _vGroupeGL.apply(this, arguments), g = GROUPES.find(function(x){ return x.id === id; });
    if (SG_GL.info && SG_GL.info.ride === id && anon()) { var c = SG_GL_GATE(), a0 = h.indexOf("<section"); return a0 >= 0 ? h.slice(0, a0) + c + h.slice(a0) : c + h; }
    if (!g || !S.uid || !joined.has(id) || !/^[0-9a-f-]{36}$/i.test(id) || g.cancelled) return h;
    var card = '<section class="card stack sg-gl-card"><div><h2>✉️ ' + esc(SG_GL_TX("cardT")) + '</h2><p class="muted" style="font-size:13.5px">' + esc(SG_GL_TX("cardSub")) + "</p></div>" +
      '<button type="button" class="btn btn-main" data-gl-share="' + esc(id) + '">' + esc(SG_GL_TX("btn")) + '</button><div class="sg-inv-manual" hidden><label for="sg-gl-url">' + esc(SG_GL_TX("manual")) + '</label><input id="sg-gl-url" class="sg-inv-url" type="text" readonly></div></section>';
    var at = h.indexOf('<div class="lv-acts">'); if (at >= 0) { var end = h.indexOf("</div>", at); return h.slice(0, end + 6) + card + h.slice(end + 6); }
    at = h.indexOf('<section class="card stack">'); return at >= 0 ? h.slice(0, at) + card + h.slice(at) : h + card;
  };
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-gl-share]"); if (!b) return;
    var id = b.getAttribute("data-gl-share"), g = GROUPES.find(function(x){ return x.id === id; }); if (!g) return;
    b.disabled = true;
    sb.rpc("sg_ride_link", {p_ride:id}).then(function(res){
      b.disabled = false; if (res.error || !res.data) { toast(res.error ? SG_LV.errText(res.error) : SG_GL_TX("st").invalid); return; }
      var url = location.origin + location.pathname.replace(/index\.html$/, "") + "?groupe=" + res.data;
      var text = SG_GL_TX("share")(spName(g.sport || SPORT_KEY), gname(g), (typeof jour === "function" ? jour(g.jourL || g.jour) : g.jour) + " " + (g.heureL || g.heure), town(g.lieu));   /* message : l'heure du lieu, la même pour tout le monde */
      var show = function(){ var c = b.closest(".sg-gl-card"), m = c && c.querySelector(".sg-inv-manual"); if (!m) return; var i = m.querySelector("input"); i.value = url; m.hidden = false; i.focus(); i.select(); };
      var copy = function(){ if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text + " " + url).then(function(){ toast(SG_GL_TX("copied")); }, show); else show(); };
      var data = {title:"SportsGroup", text:text, url:url};
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) navigator.share(data).catch(function(err){ if (!err || err.name !== "AbortError") copy(); });
      else copy();
    });
  });
})();
