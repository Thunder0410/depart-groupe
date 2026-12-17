// Textes de chaque sport (Martin, 17/12/2026 : « cohérence pour tous les sports avec soucis des textes ») :
// un robot ouvre chaque écran de course, rando, natation, muscu et padel en FR, NL, EN et DE et relève les mots du vélo restés.
// Les noms des sports (menu « Vélo · Course à pied · … », [data-sport-go]) ne comptent pas.
// Sur la démo autonome construite avec tous les sports :
//   SG_MODE=complet python3 sports/build.py && node outils/test-mode-test/e2e-lexique-sports.js     (puis reconstruire sans SG_MODE)
const { chromium } = require("playwright");
const path = require("path");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../..");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = "(?<![\\p{L}])(", E = ")(?![\\p{L}])";
const BAD = {
  fr: "vélos?|cyclos?|cyclistes?|peloton|maillots?|selle|crevaisons?|rouler|roule[sz]?|roulé|roulons|roulent|Cyclo-club|bidon",
  nl: "fiets\\p{L}*|wielren\\p{L}*|peloton|wielertrui|zadel|lekke band",
  en: "bikes?|cycl\\p{L}+|riders?|rides?|riding|rode|peloton|jersey|saddle|puncture",
  de: "Rad|Räder|Radfahr\\p{L}*|Fahrrad\\p{L}*|Ausfahrt\\p{L}*|Peloton|Trikot|Sattel|Platten" };
const SPEED = { course: 1, natation: 1, muscu: 1, padel: 1 };   // la rando garde les km/h
const CLIMB = { fr: "dénivelé", nl: "hoogtemeters?", de: "Höhenmeter" };   // la course et la rando gardent le dénivelé (parcours)
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch();
  for (const sp of ["course", "rando", "natation", "muscu", "padel"]) for (const l of ["fr", "nl", "en", "de"]) {
    const rx = new RegExp(W + BAD[l] + (SPEED[sp] ? "|km\\/[hu]" : "") + (/course|rando/.test(sp) || !CLIMB[l] ? "" : "|" + CLIMB[l]) + E, "giu");
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(/^https?:\/\//, r => r.abort());
    await p.addInitScript(x => { try { localStorage.setItem("sg-lang", x); } catch(_) {} }, l);
    await p.goto("file://" + ROOT + "/" + sp + "/index.html"); await sleep(700);
    await p.evaluate(x => { const i = document.getElementById("intro"); if (i) i.remove(); if (typeof LANG !== "undefined" && LANG !== x) { LANG = x; if (typeof rerender === "function") rerender(); } }, l);
    const hashes = await p.evaluate(() => { const s = new Set(["accueil", "trouver", "publier", "semaine", "groupes", "rdv", "mes-sorties", "cyclos", "avis", "confiance", "plus", "parrainer"]);
      document.querySelectorAll("a[href^='#']").forEach(a => { const h = a.getAttribute("href").slice(1); if (h && !/^groupe-|^sg-/.test(h)) s.add(h); });
      (typeof GROUPES !== "undefined" ? GROUPES.slice(0, 3) : []).forEach(g => s.add("groupe-" + g.id)); return [...s]; });
    const found = [];
    for (const h of hashes) {
      await p.evaluate(x => { location.hash = x; }, h); await sleep(150);
      const t = await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, o = "";
        while ((n = w.nextNode())) { const e = n.parentElement; if (!e || e.closest("[data-sport-go],script,style,[hidden]")) continue; o += n.nodeValue + " "; } return o; });
      for (const m of t.matchAll(rx)) found.push(h + " « …" + t.slice(Math.max(0, m.index - 50), m.index + 50).replace(/\s+/g, " ") + "… »");
    }
    ok(!found.length && !errs.length, sp + " " + l + " : " + hashes.length + " écrans sans mot du vélo" + (found.length ? "\n      " + [...new Set(found)].slice(0, 6).join("\n      ") : "") + (errs.length ? " · erreurs JS : " + errs.join(" | ") : ""));
    await p.close();
  }
  await b.close();
})();
