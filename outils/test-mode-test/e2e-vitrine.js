// « Mon profil » ouvre d'abord ma vitrine (ce que voient les autres, selon mes réglages), puis « Modifier mon profil » ouvre les réglages.
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/", EMAIL = "lucie.vitrine@test.be";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Lucie"); await p.fill("#a-last", "Vandenberghe"); await p.fill("#a-email", EMAIL); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
  await p.click("[data-acc='profile']"); await sleep(900);
  ok(await p.evaluate(() => location.hash === "#membre-moi" && document.getElementById("sglegal").hidden), "« Mon profil » ouvre ma vitrine, pas directement les réglages");
  ok(await p.evaluate(() => /Lucie V\./.test(document.querySelector("#main h1").textContent) && !/Vandenberghe/.test(document.getElementById("main").textContent) && !/vitrine@test/.test(document.getElementById("main").textContent)),
    "vitrine : prénom et initiale seulement (ni nom complet, ni e-mail)");
  ok(await p.evaluate(() => { const v = document.querySelector("#main .mp-vis"); if (!v) return false; const t = v.textContent; return /Pas de photo/.test(t) && /Personne/.test(t) && /Une valeur arrondie|Rien/.test(t) && /Non \(silhouette grise\)/.test(t); }),
    "« Ce que les autres voient de toi » : photo, agenda (Personne), références, stories (Non)");
  ok(await p.evaluate(() => { const b = document.querySelector("#main .mp-edit-top"); const r = b && b.getBoundingClientRect(); return !!b && r.top < innerHeight; }), "bouton « Modifier mon profil » visible en haut");
  await p.click("#main .mp-edit-top"); await sleep(500);
  ok(await p.evaluate(() => !document.getElementById("sglegal").hidden && !!document.querySelector("#sglegal #p-agenda")), "« Modifier mon profil » ouvre les réglages");
  await p.selectOption("#p-agenda", "0"); await p.click("#sglegal [data-save]"); await sleep(1500);
  await p.evaluate(() => { const l = document.getElementById("sglegal"); if (l) l.hidden = true; location.hash = "accueil"; }); await sleep(300);
  await p.click("[data-acc='profile']"); await sleep(900);
  ok(await p.evaluate(() => /Mes amis/.test(document.querySelector("#main .mp-vis").textContent)), "après modification, la vitrine montre le nouveau réglage (agenda : Mes amis)");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
