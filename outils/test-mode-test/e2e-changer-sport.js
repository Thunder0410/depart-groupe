// Changer de sport (vélo ↔ padel) sur ordinateur et sur téléphone, en mode test (sports gelés retirés de la page),
// sur la démo autonome (dist/, aucune base de données). Bug du 09/12/2026 : sur ordinateur, plus aucun moyen de passer au padel.
//   python3 sports/build.py && node outils/test-mode-test/e2e-changer-sport.js
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
const visible = (p, sel) => p.$$eval(sel, els => els.filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden"; }).map(e => e.dataset.sportGo));
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 1280, height: 900 }, { width: 420, height: 900 }]) {
    const W = vp.width > 900 ? "ordinateur" : "mobile";
    const p = await browser.newPage({ viewport: vp });
    const errors = []; p.on("pageerror", e => errors.push(e.message));
    await p.route(/^https?:\/\//, r => r.abort());
    await p.goto(FILE); await sleep(800); await hideIntro(p);
    ok(await p.evaluate(() => SG_MODE) === "test", W + " : construction en mode test");
    for (const [from, to] of [["velo", "padel"], ["padel", "velo"]]) {
      ok(await p.evaluate(() => SPORT_KEY) === from, W + " : on part du sport " + from);
      for (const h of ["#accueil", "#trouver", "#semaine"]) {
        await p.evaluate(h => location.hash = h, h); await sleep(250);
        if (W === "ordinateur") {
          const chips = await visible(p, "#sports [data-sport-go]");
          ok(chips.join(",") === "velo,padel", W + " " + h + " : puces Vélo et Padel visibles (" + chips.join(",") + ")");
        } else {
          ok((await visible(p, "#sgb-sport")).length === 1, W + " " + h + " : bouton du sport visible dans le bandeau");
        }
      }
      await p.evaluate(() => location.hash = "#accueil"); await sleep(250);
      if (W === "ordinateur") await p.click(`#sports [data-sport-go="${to}"]`);
      else { await p.click("#sgb-sport"); await sleep(200); await p.click(`.sgm-sports [data-sport-go="${to}"]`); }
      await sleep(1200); await hideIntro(p);
      ok(await p.evaluate(() => SPORT_KEY) === to, W + " : un clic passe au sport " + to);
    }
    ok(!(await p.$$eval("[data-sport-go]", e => e.map(x => x.dataset.sportGo))).some(k => ["course", "rando", "natation", "muscu"].includes(k)), W + " : aucun lien vers un sport gelé");
    ok(errors.length === 0, W + " : aucune erreur JavaScript" + (errors.length ? " (" + errors[0] + ")" : ""));
    await p.close();
  }
  await browser.close();
})();
