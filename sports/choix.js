/* ---------- Bouton « + » et « Je participe » sur un RDV très chargé (Martin, 03/12/2026) ----------
   1. Le « + » de la barre du bas (et son équivalent sur ordinateur) ouvre une fenêtre avec deux choix clairs :
      rejoindre un groupe (#trouver) ou créer un groupe (#publier). Au padel : une partie.
   2. RDV habituel à plus de 30 « Je participe » : avant, le bouton était grisé (« Complet »). Maintenant on peut
      quand même dire « Je participe », mais une grande fenêtre d'avertissement s'ouvre d'abord (sécurité sur la
      route, groupes séparés, Code de la route, SportsGroup n'organise pas le RDV : CGU, règle 7 de CLAUDE.md).
      Rien n'est enregistré tant que la personne n'a pas confirmé. La base n'a jamais eu de plafond à 30 : seul
      l'affichage change. Aucune nouvelle donnée, aucun stockage dans le navigateur.
   Injecté par sports/build.py après sports/rdv-filtre.js. */
var SG_CH_T = {
  fr:{q:"Que veux-tu faire ?", join:"Rejoindre un groupe", create:"Créer un groupe", joinP:"Rejoindre une partie", createP:"Créer une partie",
      joinSub:"Trouver un groupe qui part déjà, au bon moment et à ton allure", createSub:"Proposer ta sortie : les autres te rejoignent",
      joinSubP:"Trouver une partie qui se forme, au bon moment et à ton niveau", createSubP:"Proposer ta partie : les autres te rejoignent", close:"Fermer",
      wT:"Attention : ce RDV dépasse 30 participants", wN:function(n){ return n + " personnes ont déjà répondu « Je participe » pour cette date."; },
      wRoad:["Au-delà de 30, un seul peloton sur route ouverte gêne les autres usagers et devient dangereux.",
             "Si tu viens quand même : roulez en plusieurs groupes séparés (15 au plus chacun), avec des départs décalés de quelques minutes.",
             "Respectez le Code de la route : au plus à deux de front, et en file dès qu'un véhicule veut dépasser."],
      wOther:["Au-delà de 30, il risque de manquer de place sur place et le RDV devient difficile à suivre.",
              "Si tu viens quand même : prévois de te répartir en plusieurs groupes sur place."],
      wResp:"SportsGroup n'organise pas ce RDV : chacun y va sous sa propre responsabilité.",
      wAlt:"Voir les groupes proches", wGo:"Je participe quand même", wBtn:"⚠ Je participe"},
  nl:{q:"Wat wil je doen?", join:"Aansluiten bij een groep", create:"Een groep maken", joinP:"Meedoen aan een match", createP:"Een match maken",
      joinSub:"Een groep vinden die al vertrekt, op het juiste moment en aan jouw tempo", createSub:"Je rit voorstellen: de anderen sluiten aan",
      joinSubP:"Een match vinden die zich vormt, op het juiste moment en op jouw niveau", createSubP:"Je match voorstellen: de anderen doen mee", close:"Sluiten",
      wT:"Let op: deze afspraak telt meer dan 30 deelnemers", wN:function(n){ return n + " personen hebben al « Ik doe mee » geantwoord voor deze datum."; },
      wRoad:["Boven 30 hindert één peloton op de open weg de andere weggebruikers en wordt het gevaarlijk.",
             "Kom je toch: rijd in meerdere aparte groepen (elk hoogstens 15), met enkele minuten tussen de vertrekken.",
             "Respecteer de wegcode: hoogstens met twee naast elkaar, en achter elkaar zodra een voertuig wil inhalen."],
      wOther:["Boven 30 is er ter plaatse misschien te weinig plaats en wordt de afspraak moeilijk te volgen.",
              "Kom je toch: verdeel jullie ter plaatse in meerdere groepen."],
      wResp:"SportsGroup organiseert deze afspraak niet: iedereen gaat op eigen verantwoordelijkheid.",
      wAlt:"Groepen in de buurt bekijken", wGo:"Ik doe toch mee", wBtn:"⚠ Ik doe mee"},
  en:{q:"What do you want to do?", join:"Join a group", create:"Create a group", joinP:"Join a match", createP:"Create a match",
      joinSub:"Find a group that's already going, at the right time and your pace", createSub:"Propose your ride: others join you",
      joinSubP:"Find a match that's forming, at the right time and your level", createSubP:"Propose your match: others join you", close:"Close",
      wT:"Warning: this meetup has more than 30 riders", wN:function(n){ return n + " people have already answered “I'm in” for this date."; },
      wRoad:["Above 30, a single bunch on open roads bothers other road users and becomes dangerous.",
             "If you still come: ride in several separate groups (15 at most each), starting a few minutes apart.",
             "Follow the highway code: no more than two abreast, and single file as soon as a vehicle wants to overtake."],
      wOther:["Above 30, there may not be enough room on site and the meetup becomes hard to follow.",
              "If you still come: plan to split into several groups on site."],
      wResp:"SportsGroup does not organise this meetup: everyone goes at their own responsibility.",
      wAlt:"See nearby groups", wGo:"I'm in anyway", wBtn:"⚠ I'm in"},
  de:{q:"Was möchtest du tun?", join:"Einer Gruppe beitreten", create:"Eine Gruppe erstellen", joinP:"Einem Spiel beitreten", createP:"Ein Spiel erstellen",
      joinSub:"Eine Gruppe finden, die schon startet, zur richtigen Zeit und in deinem Tempo", createSub:"Deine Ausfahrt vorschlagen: die anderen kommen dazu",
      joinSubP:"Ein Spiel finden, das sich bildet, zur richtigen Zeit und auf deinem Niveau", createSubP:"Dein Spiel vorschlagen: die anderen kommen dazu", close:"Schließen",
      wT:"Achtung: Dieser Treff hat mehr als 30 Teilnehmende", wN:function(n){ return n + " Personen haben für diesen Termin schon „Ich bin dabei“ geantwortet."; },
      wRoad:["Über 30 stört ein einziges Feld auf offener Straße die anderen Verkehrsteilnehmer und wird gefährlich.",
             "Wenn du trotzdem kommst: Fahrt in mehreren getrennten Gruppen (jeweils höchstens 15), mit ein paar Minuten Abstand beim Start.",
             "Haltet euch an die Straßenverkehrsordnung: höchstens zu zweit nebeneinander, und hintereinander, sobald ein Fahrzeug überholen will."],
      wOther:["Über 30 fehlt vor Ort vielleicht der Platz und der Treff wird unübersichtlich.",
              "Wenn du trotzdem kommst: Teilt euch vor Ort in mehrere Gruppen auf."],
      wResp:"SportsGroup organisiert diesen Treff nicht: Jede Person kommt auf eigene Verantwortung.",
      wAlt:"Gruppen in der Nähe ansehen", wGo:"Ich bin trotzdem dabei", wBtn:"⚠ Ich bin dabei"}};
function SG_CH_TX(k){ var t = SG_CH_T[LANG] || SG_CH_T.fr; return t[k]; }
var SG_RDV_MAX = 30;            /* même seuil que la jauge des RDV (src/demo.html, rdvCard) */
var SG_CH_OK = null;            /* bouton dont l'avertissement vient d'être confirmé (laisse passer ce clic-là) */

/* Fenêtre commune : contenu HTML, retourne l'élément ; Échap, clic à côté ou × ferment, le focus revient au bouton d'origine */
function SG_CH_OPEN(cls, html, from){
  var old = document.querySelector(".sg-ch-ov"); if (old) old.remove();
  var ov = document.createElement("div"); ov.className = "sg-ch-ov " + cls; ov.setAttribute("data-nofix", "");
  ov.innerHTML = '<div class="sg-ch-dlg" role="dialog" aria-modal="true" aria-labelledby="sg-ch-t">' +
    '<button type="button" class="sg-ch-x" data-ch-close aria-label="' + SG_CH_TX("close") + '">×</button>' + html + "</div>";
  document.body.appendChild(ov);
  var close = function(){ ov.remove(); document.removeEventListener("keydown", key, true); if (from && from.isConnected) from.focus(); };
  var key = function(e){ if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") { var f = ov.querySelectorAll("button,a[href]"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
  document.addEventListener("keydown", key, true);
  ov.addEventListener("click", function(e){ if (e.target === ov || e.target.closest("[data-ch-close]")) close(); });
  ov.close = close;
  var first = ov.querySelector("[data-ch-first]") || ov.querySelector("button"); if (first) first.focus();
  return ov;
}

/* 1. Le « + » : deux choix */
function SG_CH_PLUS(from){
  var P = SPORT_KEY === "padel", s = P ? "P" : "";
  var opt = function(h, ico, k, sub, cl){ return '<a href="#' + h + '" class="sg-ch-opt ' + cl + '"' + (cl === "j" ? " data-ch-first" : "") + '><span class="sg-ch-ico" aria-hidden="true">' + ico + "</span>" +
    "<span><b>" + SG_CH_TX(k + s) + "</b><small>" + SG_CH_TX(sub + s) + "</small></span></a>"; };
  var ov = SG_CH_OPEN("sg-ch-plus", '<h2 id="sg-ch-t">' + SG_CH_TX("q") + "</h2>" +
    opt("trouver", "🔎", "join", "joinSub", "j") + opt("publier", "＋", "create", "createSub", "c"), from);
  ov.querySelectorAll(".sg-ch-opt").forEach(function(a){ a.addEventListener("click", function(){ ov.remove(); }); });
}
document.addEventListener("click", function(e){
  var a = e.target.closest && e.target.closest("#tabs a.pub, #topnav a.pub");
  if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); SG_CH_PLUS(a);
}, true);

/* 2. RDV très chargé : « Je participe » reste possible, derrière un avertissement */
(function(){
  if (typeof rdvCard !== "function") return;
  var baseCard = rdvCard;
  rdvCard = function(r){
    var html = baseCard(r);
    return html.replace(/<button type="button" data-rsvp="([^"|]+)\|yes" aria-pressed="false" disabled>[^<]*<\/button>/, function(m, id){
      return '<button type="button" class="sg-rsvp-full" data-rsvp="' + id + '|yes" aria-pressed="false">' + SG_CH_TX("wBtn") + "</button>"; });
  };
})();
window.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("button.sg-rsvp-full[data-rsvp]");
  if (!b) return;
  if (SG_CH_OK === b) { SG_CH_OK = null; return; }
  e.preventDefault(); e.stopImmediatePropagation();
  var id = b.dataset.rsvp.split("|")[0], r = RDVS.filter(function(x){ return String(x.id) === id; })[0] || {};
  var n = (r.going || 0), road = ["velo", "course", "rando"].indexOf(SPORT_KEY) >= 0;
  var ov = SG_CH_OPEN("sg-ch-warn", '<div class="sg-ch-big" aria-hidden="true">⚠</div><h2 id="sg-ch-t">' + SG_CH_TX("wT") + "</h2>" +
    '<p class="sg-ch-n num">' + esc(SG_CH_TX("wN")(n)) + "</p>" +
    '<ul class="sg-ch-list">' + SG_CH_TX(road ? "wRoad" : "wOther").map(function(t){ return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
    '<p class="sg-ch-resp">' + esc(SG_CH_TX("wResp")) + "</p>" +
    '<div class="sg-ch-acts"><a class="btn btn-main" href="#trouver" data-ch-first>' + SG_CH_TX("wAlt") + '</a><button type="button" class="btn sg-ch-go" data-ch-go>' + SG_CH_TX("wGo") + "</button></div>", b);
  ov.querySelector("a.btn-main").addEventListener("click", function(){ ov.remove(); });
  ov.querySelector("[data-ch-go]").addEventListener("click", function(){ ov.close(); SG_CH_OK = b; b.click(); });
}, true);
