/* Apparence : choix de l'univers graphique et du mode clair/sombre. Injecté par sports/build.py quand DA_SWITCH = True.
   Trois univers (refonte de décembre 2026) : Deep Teal, Neon Pulse, Natural Harmony, plus « Avant » pour comparer.
   Le choix est gardé dans le navigateur (sg-da, sg-theme : déjà déclarées dans sports/legal/cookies.html) et vaut pour
   tous les sites des sports. Il ne touche à aucune autre préférence. Anciennes valeurs : « indigo » se lit « neon »,
   « mineral » se lit « nature » (lecture seulement : rien n'est réécrit tant que le membre ne choisit pas).
   Où le trouver : sur ordinateur, bouton « Apparence » en bas de la barre latérale ; sur téléphone, dans le menu ☰.
   Lien direct : ?da=teal, ?da=neon, ?da=nature ou ?da=orig. */
(function(){
  var IDS = [
    {k:"teal", n:"Deep Teal", c:"#0f3a41"},
    {k:"neon", n:"Neon Pulse", c:"#080b24"},
    {k:"nature", n:"Natural Harmony", c:"#4f6b38"},
    {k:"orig", n:"Avant", c:null}
  ];
  var TX = {
    fr:{title:"Apparence", style:"Univers graphique", theme:"Mode", auto:"Auto", light:"Clair", dark:"Sombre", close:"Fermer", orig:"Avant"},
    nl:{title:"Weergave", style:"Grafische stijl", theme:"Modus", auto:"Auto", light:"Licht", dark:"Donker", close:"Sluiten", orig:"Vroeger"},
    en:{title:"Appearance", style:"Visual style", theme:"Mode", auto:"Auto", light:"Light", dark:"Dark", close:"Close", orig:"Before"},
    de:{title:"Darstellung", style:"Grafikstil", theme:"Modus", auto:"Auto", light:"Hell", dark:"Dunkel", close:"Schließen", orig:"Vorher"}
  };
  var ALIAS = {indigo:"neon", mineral:"nature"};
  var root = document.documentElement;
  function L(){ return TX[(typeof LANG !== "undefined" && TX[LANG]) ? LANG : "fr"]; }
  function get(k){ try { return localStorage.getItem(k); } catch(e) { return null; } }
  function set(k, v){ try { localStorage.setItem(k, v); } catch(e) {} }
  function byKey(k){ k = ALIAS[k] || k; for (var i = 0; i < IDS.length; i++) if (IDS[i].k === k) return IDS[i]; return IDS[0]; }
  function name(o){ return o.k === "orig" ? L().orig : o.n; }

  function applyTheme(t){ if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme"); bar(); }
  function applyDa(k){
    k = byKey(k).k;
    root.setAttribute("data-da", k);
    bar();
  }
  /* Barres du téléphone (barre d'état, barre de navigation Android) : même couleur que le fond affiché,
     selon l'univers et le mode clair/sombre. « Avant » garde la couleur du sport. */
  var SPORT_C = {velo:"#1f4e79", course:"#9e2c15", rando:"#24532f", natation:"#075264", muscu:"#3a2585", padel:"#8e1046"};
  function bar(){
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    var o = byKey(root.getAttribute("data-da")), c = "";
    if (o.k === "orig") c = SPORT_C[root.getAttribute("data-sport")] || "";
    else { try { c = getComputedStyle(root).getPropertyValue("--bg").trim(); } catch(e) {} c = c || o.c; }
    if (c && m.content !== c) m.content = c;
  }
  try { var mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", bar); else if (mq.addListener) mq.addListener(bar); } catch(e) {}
  applyTheme(get("sg-theme"));
  applyDa(root.getAttribute("data-da") || "teal");

  /* Le panneau (même contenu sur ordinateur et dans le menu du téléphone) */
  function panel(){
    var cur = byKey(root.getAttribute("data-da")).k, th = get("sg-theme") || "auto", t = L();
    return '<div class="sgap" role="group" aria-label="' + t.title + '">' +
      '<p class="sgap-h">' + t.style + "</p>" +
      '<div class="sgap-list">' + IDS.filter(function(o){ return o.k !== "orig"; }).concat([byKey("orig")]).map(function(o){
        return '<button type="button" class="sgap-opt" data-da="' + o.k + '" aria-pressed="' + (o.k === cur) + '"><span class="sgap-mini" aria-hidden="true"><i></i><b></b></span><span>' + name(o) + "</span></button>";
      }).join("") + "</div>" +
      '<p class="sgap-h">' + t.theme + '</p><div class="sgap-th">' +
      [["auto", t.auto], ["light", t.light], ["dark", t.dark]].map(function(x){ return '<button type="button" data-th="' + x[0] + '" aria-pressed="' + (x[0] === th) + '">' + x[1] + "</button>"; }).join("") +
      "</div></div>";
  }
  function wire(box, after){
    box.querySelectorAll(".sgap-opt").forEach(function(b){ b.onclick = function(){
      set("sg-da", b.dataset.da); applyDa(b.dataset.da); if (typeof rerender === "function") rerender(); after('.sgap-opt[data-da="' + b.dataset.da + '"]'); }; });
    box.querySelectorAll("[data-th]").forEach(function(b){ b.onclick = function(){
      set("sg-theme", b.dataset.th); applyTheme(b.dataset.th); after('[data-th="' + b.dataset.th + '"]'); }; });
  }
  /* Grille de 4 miniatures sur ordinateur, 2 × 2 dans le menu du téléphone */
  var IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2s-1-1.6-1-2.6 1-1.4 2-1.4h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>';
  var pop = null, opener = null;
  function closePop(focus){ if (pop && !pop.hidden) { pop.hidden = true; if (focus && opener) opener.focus(); if (opener) opener.setAttribute("aria-expanded", "false"); } }
  function drawPop(sel){
    if (!pop) return;
    pop.innerHTML = '<div class="sgap-pop-h"><b>' + L().title + '</b><button type="button" class="sgap-x" aria-label="' + L().close + '">×</button></div>' + panel();
    pop.setAttribute("aria-label", L().title);
    pop.querySelector(".sgap-x").onclick = function(){ closePop(true); };
    wire(pop, function(s){ drawPop(s); });
    if (sel) { var f = pop.querySelector(sel); if (f) f.focus(); }
  }
  function mount(){
    pop = document.createElement("div"); pop.className = "sgap-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("data-nofix", "");
    document.body.appendChild(pop);
    document.addEventListener("keydown", function(e){ if (e.key === "Escape") closePop(true); });
    document.addEventListener("click", function(e){ if (pop && !pop.hidden && e.target.isConnected && !pop.contains(e.target) && !(opener && opener.contains(e.target))) closePop(false); });
    place();
  }
  /* Après chaque affichage : bouton de la barre latérale et rubrique du menu du téléphone */
  function place(){
    var top = document.querySelector(".top");
    if (top) {
      opener = top.querySelector(".sgap-side");
      if (!opener) {
        opener = document.createElement("button"); opener.type = "button"; opener.className = "sgap-side"; opener.setAttribute("data-nofix", "");
        opener.setAttribute("aria-haspopup", "dialog"); opener.setAttribute("aria-expanded", "false");
        opener.onclick = function(){ if (pop.hidden) { pop.hidden = false; opener.setAttribute("aria-expanded", "true"); drawPop(".sgap-opt[aria-pressed=true]"); } else closePop(true); };
        top.appendChild(opener);
      }
      opener.innerHTML = IC + "<span>" + L().title + "</span>";
    }
    var card = document.querySelector("#sgm-sheet .sgm-card");
    if (card) {
      var sec = card.querySelector(".sgap-menu");
      if (!sec) { sec = document.createElement("div"); sec.className = "sgap-menu"; sec.setAttribute("data-nofix", ""); card.appendChild(sec); }
      var redraw = function(s){ sec.innerHTML = panel(); wire(sec, redraw); if (s) { var f = sec.querySelector(s); if (f) f.focus(); } };
      redraw();
    }
    if (pop && !pop.hidden) drawPop();
  }
  if (typeof render === "function") { var _renderDa = render; render = function(){ _renderDa.apply(this, arguments); place(); }; }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
