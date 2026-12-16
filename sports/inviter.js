/* ---------- « Inviter des amis » : faire venir ses amis avec son lien d'inscription (Martin, 16/12/2026) ----------
   Un site web ne peut pas lire le carnet de contacts du téléphone (impossible sur iPhone) et on ne le veut pas (RGPD) :
   le bouton ouvre le menu de partage du téléphone (WhatsApp, SMS, Messenger, e-mail…) avec un message et le lien
   personnel ?ref= déjà remplis ; le membre choisit lui-même ses amis dans ses propres applis.
   • Aucun contact n'est lu, envoyé ni gardé ; aucune donnée nouvelle, aucune clé de stockage nouvelle.
   • Sans menu de partage (ordinateur) : le lien est copié ; si la copie est refusée, il s'affiche, prêt à copier.
   • Le lien ?ref= existe déjà (parrainage, sports/live.js) : la personne qui l'ouvre voit « X t'invite », s'inscrit,
     et le lien parrain-filleul est noté. Pendant le test, aucune récompense : le parrainage récompensé reste éteint.
   Carte placée sur l'accueil d'un membre connecté (avant les liens du bas) et en tête de « Mes amis ».
   Injecté par sports/build.py après sports/push.js. */
var SG_INV_T = {
  fr:{t:"Fais venir tes amis", sub:"Plus vous êtes nombreux près de chez toi, plus le site forme de groupes. Envoie ton lien par WhatsApp, SMS ou e-mail.",
      btn:"Inviter des amis", priv:"On ne lit pas tes contacts : tu choisis toi-même à qui l'envoyer.", copied:"Lien copié : colle-le dans un message à tes amis.",
      manual:"Copie ce lien et envoie-le à tes amis :", title:"SportsGroup",
      msg:{velo:"Viens rouler avec moi ! Sur SportsGroup, on dit quand on veut rouler et le site forme un groupe près de chez soi, à son allure. Inscris-toi avec mon lien :",
           padel:"Viens jouer au padel avec moi ! Sur SportsGroup, on dit quand on est libre et le site forme une partie à quatre, de niveau proche. Inscris-toi avec mon lien :"}},
  nl:{t:"Breng je vrienden mee", sub:"Hoe meer jullie in de buurt zijn, hoe meer groepen de site vormt. Stuur je link via WhatsApp, sms of e-mail.",
      btn:"Vrienden uitnodigen", priv:"We lezen je contacten niet: jij kiest zelf naar wie je hem stuurt.", copied:"Link gekopieerd: plak hem in een bericht aan je vrienden.",
      manual:"Kopieer deze link en stuur hem naar je vrienden:", title:"SportsGroup",
      msg:{velo:"Kom met me fietsen! Op SportsGroup zeg je wanneer je wilt rijden en de site vormt een groep in de buurt, op jouw tempo. Schrijf je in met mijn link:",
           padel:"Kom met me padellen! Op SportsGroup zeg je wanneer je vrij bent en de site vormt een match met vier, van gelijk niveau. Schrijf je in met mijn link:"}},
  en:{t:"Bring your friends", sub:"The more of you there are nearby, the more groups the site can form. Send your link by WhatsApp, text or email.",
      btn:"Invite friends", priv:"We don't read your contacts: you choose who to send it to.", copied:"Link copied: paste it in a message to your friends.",
      manual:"Copy this link and send it to your friends:", title:"SportsGroup",
      msg:{velo:"Come ride with me! On SportsGroup you say when you want to ride and the site forms a group near you, at your pace. Sign up with my link:",
           padel:"Come play padel with me! On SportsGroup you say when you're free and the site forms a match of four at a similar level. Sign up with my link:"}},
  de:{t:"Hol deine Freunde dazu", sub:"Je mehr ihr in der Nähe seid, desto mehr Gruppen bildet die Seite. Schick deinen Link per WhatsApp, SMS oder E-Mail.",
      btn:"Freunde einladen", priv:"Wir lesen deine Kontakte nicht: Du entscheidest selbst, wem du ihn schickst.", copied:"Link kopiert: Füge ihn in eine Nachricht an deine Freunde ein.",
      manual:"Kopiere diesen Link und schick ihn deinen Freunden:", title:"SportsGroup",
      msg:{velo:"Komm mit mir radeln! Bei SportsGroup sagst du, wann du fahren willst, und die Seite bildet eine Gruppe in deiner Nähe, in deinem Tempo. Melde dich mit meinem Link an:",
           padel:"Komm mit mir Padel spielen! Bei SportsGroup sagst du, wann du Zeit hast, und die Seite bildet ein Match zu viert auf ähnlichem Niveau. Melde dich mit meinem Link an:"}}
};
function SG_INV_TX(k){ var t = SG_INV_T[LANG] || SG_INV_T.fr; return t[k]; }
/* Lien personnel : en mode test, celui du membre (?ref=code) ; dans la démo, l'adresse du site sans code */
function SG_INV_URL(){
  var live = typeof SG_LIVE_ON !== "undefined" && SG_LIVE_ON;
  if (live && typeof REFLINK === "string" && /\?ref=[A-Za-z0-9]{6,12}$/.test(REFLINK)) return "https://" + REFLINK;
  return location.origin + location.pathname.replace(/index\.html$/, "");
}
function SG_INV_MSG(){ var m = SG_INV_TX("msg"); return typeof SPORT_KEY !== "undefined" && SPORT_KEY === "padel" ? m.padel : m.velo; }
function SG_INV_ON(){ return typeof SG_LOGGED === "function" && SG_LOGGED(); }
function SG_INV_CARD(where){
  if (!SG_INV_ON()) return "";
  return '<section class="card stack sg-inv" data-inv-where="' + where + '"><div><h2>👋 ' + esc(SG_INV_TX("t")) + '</h2><p class="muted" style="font-size:13.5px">' + esc(SG_INV_TX("sub")) + "</p></div>" +
    '<div class="row sg-inv-row"><button type="button" class="btn btn-main" data-invite-friends>' + esc(SG_INV_TX("btn")) + '</button></div>' +
    '<p class="hint sg-inv-priv">🔒 ' + esc(SG_INV_TX("priv")) + '</p><div class="sg-inv-manual" hidden><label for="sg-inv-url-' + where + '">' + esc(SG_INV_TX("manual")) + '</label>' +
    '<input id="sg-inv-url-' + where + '" class="sg-inv-url" type="text" readonly></div></section>';
}
function SG_INV_SHOW(btn, url){
  var c = btn.closest(".sg-inv"), m = c && c.querySelector(".sg-inv-manual"); if (!m) return;
  var i = m.querySelector("input"); i.value = url; m.hidden = false; i.focus(); i.select();
}
function SG_INV_COPY(btn, url){
  var txt = SG_INV_MSG() + " " + url;
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(txt).then(function(){ toast(SG_INV_TX("copied")); }, function(){ SG_INV_SHOW(btn, url); });
  else SG_INV_SHOW(btn, url);
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-invite-friends]"); if (!b) return;
  var url = SG_INV_URL(), data = {title:SG_INV_TX("title"), text:SG_INV_MSG(), url:url};
  if (navigator.share && (!navigator.canShare || navigator.canShare(data)))
    navigator.share(data).catch(function(err){ if (!err || err.name !== "AbortError") SG_INV_COPY(b, url); });
  else SG_INV_COPY(b, url);
});
/* Accueil (nouvel accueil du test) : avant les liens « Ma semaine / RDV habituels » */
if (typeof vAccueil === "function") {
  var _vAccueilInv = vAccueil;
  vAccueil = function(){
    var h = _vAccueilInv.apply(this, arguments), c = SG_INV_CARD("home"); if (!c) return h;
    var at = h.lastIndexOf('<nav class="sg-hq-alt"');
    return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h + c;
  };
}
/* « Mes amis » : juste après la recherche d'un membre */
if (typeof vCyclos === "function") {
  var _vCyclosInv = vCyclos;
  vCyclos = function(){
    var h = _vCyclosInv.apply(this, arguments), c = SG_INV_CARD("friends"); if (!c) return h;
    var m = h.indexOf('id="sg-mb"'), end = m >= 0 ? h.indexOf("</section>", m) : -1;
    return end >= 0 ? h.slice(0, end + 10) + c + h.slice(end + 10) : c + h;
  };
}
