/* Sélecteur d'identité visuelle (outil de test). Injecté par sports/build.py quand DA_SWITCH = True.
   Le choix est gardé dans le navigateur (sg-da) et vaut pour tous les sites des sports.
   Lien direct vers une identité : ?da=teal, ?da=indigo, ?da=mineral ou ?da=orig.
   Le bouton flottant n'est montré qu'à l'équipe (admin) : pour les testeurs invités, il cachait une partie de l'écran
   et ressemblait à une fonction du site. Le lien ?da=… marche pour tout le monde. */
(function(){
  var IDS = [
    {k:"teal", n:"Deep Teal", d:"Pétrole et menthe, sportif et équilibré", c:["#123b43","#72d6b0","#f4f5f0"]},
    {k:"indigo", n:"Electric Indigo", d:"Indigo et cyan, numérique et énergique", c:["#26265b","#43d9e8","#7779d9"]},
    {k:"mineral", n:"Mineral Performance", d:"Vert minéral et ivoire, naturel et éditorial", c:["#294a3b","#b6d957","#f3f0e7"]},
    {k:"orig", n:"Actuelle", d:"L'identité d'avant, pour comparer", c:["#1f4e79","#ffcc1f","#eef1f4"]}
  ];
  var THEMES = [["auto","Auto"],["light","Clair"],["dark","Sombre"]];
  var root = document.documentElement;
  function get(k){ try { return localStorage.getItem(k); } catch(e) { return null; } }
  function set(k, v){ try { localStorage.setItem(k, v); } catch(e) {} }
  function byKey(k){ for (var i = 0; i < IDS.length; i++) if (IDS[i].k === k) return IDS[i]; return IDS[0]; }
  function sw(c){ return '<span class="dasw-sw" aria-hidden="true">' + c.map(function(x){ return '<i style="background:' + x + '"></i>'; }).join("") + "</span>"; }

  function applyTheme(t){ if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme"); }
  function applyDa(k){
    root.setAttribute("data-da", k);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) {
      if (!m.dataset.sport) m.dataset.sport = m.content;
      m.content = k === "orig" ? m.dataset.sport : byKey(k).c[0];
    }
  }
  applyTheme(get("sg-theme"));
  applyDa(root.getAttribute("data-da") || "teal");

  function mount(){
    var box = document.createElement("div");
    box.className = "dasw"; box.setAttribute("data-nofix", "");
    document.body.appendChild(box);
    var open = false;
    function draw(){
      var cur = byKey(root.getAttribute("data-da")), th = get("sg-theme") || "auto";
      box.innerHTML =
        '<div class="dasw-panel" id="dasw-panel" role="dialog" aria-label="Identité visuelle"' + (open ? "" : " hidden") + ">" +
          '<p class="dasw-h">Identité visuelle (test)</p>' +
          IDS.map(function(o){ return '<button type="button" class="dasw-opt" data-da="' + o.k + '" aria-pressed="' + (o.k === cur.k) + '">' + sw(o.c) + "<span><b>" + o.n + "</b><small>" + o.d + "</small></span></button>"; }).join("") +
          '<p class="dasw-h">Thème</p><div class="dasw-th" role="group" aria-label="Thème">' +
          THEMES.map(function(t){ return '<button type="button" data-th="' + t[0] + '" aria-pressed="' + (t[0] === th) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
          '<p class="dasw-note">Outil de comparaison : il disparaîtra de la version officielle.</p>' +
        "</div>" +
        '<button type="button" class="dasw-btn" aria-expanded="' + open + '" aria-controls="dasw-panel">' + sw(cur.c) + "<span>" + cur.n + "</span></button>";
      box.querySelector(".dasw-btn").onclick = function(){ open = !open; draw(); if (open) box.querySelector('.dasw-opt[aria-pressed="true"]').focus(); };
      box.querySelectorAll("[data-da]").forEach(function(b){ b.onclick = function(){ set("sg-da", b.dataset.da); applyDa(b.dataset.da); if (typeof rerender === "function") rerender(); draw(); box.querySelector('[data-da="' + b.dataset.da + '"]').focus(); }; });
      box.querySelectorAll("[data-th]").forEach(function(b){ b.onclick = function(){ set("sg-theme", b.dataset.th); applyTheme(b.dataset.th); draw(); box.querySelector('[data-th="' + b.dataset.th + '"]').focus(); }; });
    }
    draw();
    var shown = function(){ var adm = typeof role !== "undefined" && role === "admin"; box.hidden = !adm; if (!adm && open) { open = false; draw(); } };
    shown();
    if (typeof render === "function") { var _renderDa = render; render = function(){ _renderDa.apply(this, arguments); shown(); }; }
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && open) { open = false; draw(); box.querySelector(".dasw-btn").focus(); } });
    document.addEventListener("click", function(e){ if (open && e.target.isConnected && !box.contains(e.target)) { open = false; draw(); } });
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
