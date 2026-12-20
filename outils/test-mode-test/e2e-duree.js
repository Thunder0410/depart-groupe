// Durée dès 15 minutes (curseur « Durée souhaitée », pas de 15 min) et boutons « Ta vitesse du jour » lisibles une fois choisis,
// dans les trois univers, en clair et en sombre (20/12/2026). Démo autonome, sans base :
//   python3 sports/build.py && node outils/test-mode-test/e2e-duree.js
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
const SHOTS = process.env.SHOTS || "";
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto(FILE); await sleep(800);
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "#publier"; }); await sleep(400);
  const du = await p.$eval("#duree", e => ({ min: e.min, step: e.step, max: e.max }));
  ok(du.min === "0.25" && du.step === "0.25", "curseur de durée : minimum 15 min, pas de 15 min (" + JSON.stringify(du) + ")");
  const setDur = async v => { await p.$eval("#duree", (e, v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }, String(v)); await sleep(100); return p.$eval("#o-duree", e => e.textContent); };
  for (const [v, txt] of [[0.25, "15 min"], [0.5, "30 min"], [0.75, "45 min"], [1, "1h"], [1.25, "1h15"], [1.5, "1h30"]])
    ok(await setDur(v) === txt, "durée " + v + " h affichée « " + txt + " »");
  for (const da of ["teal", "neon", "nature"]) for (const th of ["light", "dark"]) {
    await p.evaluate(([da, th]) => { document.documentElement.dataset.da = da; document.documentElement.dataset.theme = th; }, [da, th]); await sleep(100);
    const btns = await p.$$("#publier .dayform button, .dayform button");
    for (let i = 0; i < 4 && i < btns.length; i++) {
      await btns[i].click(); await sleep(80);
      const c = await btns[i].evaluate(b => { const s = getComputedStyle(b); return { p: b.getAttribute("aria-pressed"), fg: s.color, bg: s.backgroundColor, t: b.innerText.trim() }; });
      ok(c.p === "true" && c.fg !== c.bg && c.t.length > 0, da + "/" + th + " : bouton « " + c.t.replace(/\s+/g, " ") + " » choisi reste lisible (" + c.fg + " sur " + c.bg + ")");
    }
    if (SHOTS) { await p.$eval(".dayform", e => e.scrollIntoView({ block: "center" })); await p.screenshot({ path: SHOTS + "/duree-" + da + "-" + th + ".png" }); }
  }
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close();
})();
