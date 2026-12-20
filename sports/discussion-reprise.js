/* ---------- Discussion reprise d'une sortie à l'autre (sports/discussion-reprise.js, injecté par build.py) ----------
   Choix de Martin (20/12/2026) : pour qu'un groupe habituel garde sa discussion (comme un groupe WhatsApp ou Facebook),
   « Refaire ma dernière sortie » relie la nouvelle sortie à l'ancienne (rides.prev_ride). La page du groupe montre alors,
   au-dessus des messages de la sortie, ceux des sorties précédentes de la suite, mais seulement celles où l'on était
   (la base ne les donne qu'à leurs participants : sg_ride_chain, supabase/schema.sql). On n'écrit que dans la sortie du jour.
   Conservation : 30 jours après la dernière sortie de la suite, 12 mois au plus (sg_purge). Mode test seulement. */
var DR_L = {
fr:{from:function(d){ return "Discussion reprise de la sortie du " + d; }, now:"Cette sortie", someone:"Un membre"},
nl:{from:function(d){ return "Gesprek voortgezet van de rit van " + d; }, now:"Deze rit", someone:"Een lid"},
en:{from:function(d){ return "Conversation carried over from the ride on " + d; }, now:"This ride", someone:"A member"},
de:{from:function(d){ return "Gespräch fortgesetzt von der Ausfahrt am " + d; }, now:"Diese Ausfahrt", someone:"Ein Mitglied"}
};
function DR_T(){ return DR_L[LANG] || DR_L.fr; }
var DR = {c:{}, busy:{}};
function DR_DAY(iso){ var d = new Date(iso + "T12:00:00"); if (isNaN(d)) return iso;
  return d.toLocaleDateString({fr:"fr-BE", nl:"nl-BE", en:"en-GB", de:"de-BE"}[LANG] || "fr-BE", {weekday:"long", day:"numeric", month:"long"}); }

var _drCreate = createRide;
createRide = function(d){
  var id = _drCreate.apply(this, arguments), g = GROUPES.filter(function(x){ return x.id === id; })[0];
  if (g && leadForm.prev) g.prevRide = leadForm.prev;
  leadForm.prev = null;
  return id;
};

function DR_KEY(g){ return g.id + "|" + (typeof nbMembres === "function" ? nbMembres(g) : 0) + "|" + (joined.has(g.id) ? 1 : 0); }
function DR_LOAD(g){
  /* clé : sortie + nombre de membres (une sortie rejointe à l'instant est relue tout de suite) */
  var L = SG_LV, k = DR_KEY(g);
  if (DR.busy[k] || (DR.c[k] && Date.now() - DR.c[k].at < 60e3)) return;
  DR.busy[k] = 1;
  L.sb.rpc("sg_ride_chain", {p_ride:g.id}).then(function(r){
    var rides = (r && r.data) || [];
    if (!rides.length) return {rides:[], msgs:[]};
    return L.sb.from("messages").select("id,ride_id,user_id,body,created_at").in("ride_id", rides.map(function(x){ return x.id; }))
      .order("created_at").limit(300).then(function(m){ return {rides:rides, msgs:(m && m.data) || []}; });
  }).then(function(o){
    /* rien (par exemple : l'inscription au groupe n'est pas encore enregistrée) : nouvel essai dans 3 s, trois fois au plus */
    var n = (DR.c[k] && DR.c[k].n || 0) + 1, empty = !o.msgs.length;
    DR.c[k] = {at:empty && n < 4 ? Date.now() - 57e3 : Date.now(), rides:o.rides, msgs:o.msgs, n:n}; delete DR.busy[k];
    if (empty && n < 4) setTimeout(DR_SHOW, 3100); else DR_SHOW(); },
          function(){ delete DR.busy[k]; });
}
function DR_SHOW(){
  var hs = (location.hash || "").slice(1);
  if (hs.indexOf("groupe-") !== 0) return;
  var id = hs.slice(7), g = GROUPES.filter(function(x){ return String(x.id) === id; })[0];
  var chat = document.querySelector("#main .chat");
  if (!g || !g.prevRide || !chat || !SG_LV.S || !SG_LV.S.uid || !(g.leaderMe || joined.has(g.id))) return;   /* membres de la sortie seulement */
  var c = DR.c[DR_KEY(g)]; DR_LOAD(g);
  if (!c || !c.msgs.length || chat.querySelector(".sg-dr")) return;
  var T_ = DR_T(), uid = SG_LV.S.uid, box = document.createElement("div"); box.className = "sg-dr";
  var sep = function(t){ var p = document.createElement("p"); p.className = "sg-dr-sep"; p.textContent = t; return p; };
  c.rides.forEach(function(r){
    var ms = c.msgs.filter(function(m){ return m.ride_id === r.id; }); if (!ms.length) return;
    box.appendChild(sep(T_.from(DR_DAY(r.jour))));
    ms.forEach(function(m){
      var d = document.createElement("div"); d.className = "msg old" + (m.user_id === uid ? " mine" : "");
      var b = document.createElement("b"), nm = SG_LV.msgName ? SG_LV.msgName(m.user_id) : "";
      b.textContent = nm && nm !== "?" ? nm : T_.someone;
      d.appendChild(b); d.appendChild(document.createTextNode(m.body)); box.appendChild(d);
    });
  });
  if (!box.children.length) return;
  box.appendChild(sep(T_.now));
  chat.insertBefore(box, chat.firstChild);
}
var _drRender = render;
render = function(){ _drRender.apply(this, arguments); if (typeof SG_LIVE_ON !== "undefined" && SG_LIVE_ON) DR_SHOW(); };
