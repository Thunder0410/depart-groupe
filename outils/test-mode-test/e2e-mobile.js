// Téléphone : le menu se ferme quand on ouvre son profil, ma photo dans le bandeau du haut, bouton « Installer l'appli » visible puis caché.
const { chromium, devices } = require("playwright");
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1800); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  const pages = await p.evaluate(() => SPORT_BUILD.mode === "pages");
  ok(!pages || await p.evaluate(() => !!document.querySelector("#main .sg-ins-card")), "accueil : carte « Installe l'appli » bien visible");
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Martin"); await p.fill("#a-last", "Martens"); await p.fill("#a-email", "martin.mobile@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; }); await sleep(300);
  ok(await p.evaluate(() => { const b = document.getElementById("sg-me-top"); return !!b && b.checkVisibility() && b.textContent === "M"; }), "bandeau du haut : rond « M » (pas encore de photo)");
  await p.click("#sg-me-top"); await sleep(700);
  ok(await p.evaluate(() => location.hash === "#membre-moi" && !!document.querySelector("#main .mp-vis") && !!document.querySelector("#main .mp-edit-top")), "toucher le rond ouvre ma vitrine (ce que voient les autres) avec « Modifier mon profil »");
  await p.click("#main .mp-edit-top"); await sleep(400);
  ok(await p.evaluate(() => !document.getElementById("sglegal").hidden && !!document.querySelector("#sglegal [data-pwd]")), "« Modifier mon profil » ouvre les réglages");
  await p.click("#sglegal .sgl-x"); await sleep(200); await p.evaluate(() => { location.hash = "accueil"; }); await sleep(400);
  // Menu en haut à gauche → Profil : le menu se ferme tout seul
  await p.click("#sgm-btn"); await sleep(300);
  ok(await p.evaluate(() => !document.getElementById("sgm-sheet").hidden), "menu ouvert");
  ok(!pages || await p.evaluate(() => !!document.querySelector("#sgm-sheet .sgm-ins")), "menu : bouton « Installe l'appli » en haut");
  await p.click("#sgm-sheet [data-acc='profile']"); await sleep(500);
  ok(await p.evaluate(() => document.getElementById("sgm-sheet").hidden && location.hash === "#membre-moi" && !!document.querySelector("#main .mp-vis")), "choisir « Profil » dans le menu ferme le menu et montre ma vitrine");
  // Photo de profil : elle apparaît dans le bandeau
  await p.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 40; const x = c.getContext("2d"); x.fillStyle = "#c0392b"; x.fillRect(0, 0, 40, 40);
    SG_LV.S.photoUrl[SG_LV.S.uid] = c.toDataURL(); location.hash = "groupes"; }); await sleep(600);
  ok(await p.evaluate(() => { const b = document.getElementById("sg-me-top"); return /data:image/.test(b.style.backgroundImage) && b.textContent === ""; }), "ma photo s'affiche dans le bandeau du haut");
  // Plus tard, puis appli installée : plus de bouton
  if (pages) {
    await p.evaluate(() => { location.hash = "accueil"; }); await sleep(600);
    await p.click("#main [data-install-later]"); await sleep(200);
    await p.evaluate(() => { location.hash = "groupes"; }); await sleep(300); await p.evaluate(() => { location.hash = "accueil"; }); await sleep(500);
    ok(await p.evaluate(() => !document.querySelector("#main .sg-ins-card")), "« Plus tard » : la carte ne revient pas tout de suite");
    await p.evaluate(() => window.dispatchEvent(new Event("appinstalled"))); await sleep(300);
    await p.reload(); await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
    await p.click("#sgm-btn"); await sleep(300);
    ok(await p.evaluate(() => !document.querySelector(".sgm-ins") && !document.querySelector(".sgf-install") && !document.querySelector(".sg-ins-card")), "une fois l'appli installée, les boutons « Installer » disparaissent");
  }
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
