// Photo d'étiquette d'un groupe (sports/etiquette.js, 20/12/2026) sur la démo autonome (dist/, aucune base de données) :
// champ facultatif du formulaire, recadrage carré avec case obligatoire, vignette dans les listes et sur la page du groupe,
// reprise de la photo d'un groupe précédent, changement et retrait par le chef de file, quatre langues.
//   python3 sports/build.py && node outils/test-mode-test/e2e-etiquette.js      (SHOTS=<dossier> pour les captures)
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
const SHOTS = process.env.SHOTS || "";
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function image(p, color) {
  const b64 = await p.evaluate(c => { const cv = document.createElement("canvas"); cv.width = 400; cv.height = 300; const x = cv.getContext("2d");
    x.fillStyle = c; x.fillRect(0, 0, 400, 300); x.fillStyle = "#fff"; x.font = "bold 90px sans-serif"; x.fillText("GRP", 90, 180); return cv.toDataURL("image/png").split(",")[1]; }, color);
  return { name: "logo.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}
async function pick(p, btn, color, consent = true) {
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click(btn)]);
  await fc.setFiles(await image(p, color)); await sleep(400);
  if (consent) await p.check("#ph-ok");
  await p.click("[data-ph-use]"); await sleep(250);
}
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 400, height: 860 }, { width: 1280, height: 900 }]) {
    const W = vp.width > 900 ? "ordinateur" : "mobile";
    const p = await browser.newPage({ viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1 });
    const errors = []; p.on("pageerror", e => errors.push(e.message));
    await p.route(/^https?:\/\//, r => r.abort());
    await p.goto(FILE); await sleep(800);
    await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "#publier"; }); await sleep(300);
    // 1. Champ facultatif, vide par défaut
    ok(!!(await p.$("#f .sg-tag-box [data-tag-pick]")), W + " : le formulaire propose une photo d'étiquette");
    ok(!(await p.$("#f .sg-tag-box .sg-tag-prev img")), W + " : aucune photo par défaut");
    // 2. Case obligatoire
    const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click("[data-tag-pick]")]);
    await fc.setFiles(await image(p, "#c0392b")); await sleep(400);
    ok(!!(await p.$(".ph-ov.ph-sq")) && /aucune personne reconnaissable/.test(await p.$eval(".ph-consent", e => e.textContent)), W + " : recadrage carré avec la case « aucune personne reconnaissable »");
    ok(!(await p.$eval("#ph-ok", e => e.checked)), W + " : la case n'est pas cochée d'avance");
    await p.click("[data-ph-use]"); await sleep(150);
    ok(await p.$eval(".ph-err", e => !e.hidden), W + " : sans la case, la photo n'est pas prise");
    await p.check("#ph-ok"); await p.click("[data-ph-use]"); await sleep(250);
    const src = await p.$eval("#f .sg-tag-box .sg-tag-prev img", e => e.src).catch(() => "");
    ok(/^data:image\/jpeg/.test(src), W + " : aperçu dans le formulaire (JPEG réencodé)");
    const dim = await p.evaluate(s => new Promise(r => { const i = new Image(); i.onload = () => r(i.width + "x" + i.height); i.src = s; }), src);
    ok(dim === "256x256", W + " : photo carrée de 256 px (" + dim + ")");
    if (SHOTS) { await p.$eval("#f .sg-tag-box", e => e.scrollIntoView({ block: "center" })); await p.screenshot({ path: SHOTS + "/etiquette-formulaire-" + W + ".png" }); }
    // 3. Publier : vignette sur la page du groupe et dans les listes
    await p.fill("#ride-name", "Les Lève-tôt du dimanche");
    await p.click("#f button[type=submit]"); await sleep(500);
    ok(/^#groupe-/.test(await p.evaluate(() => location.hash)), W + " : groupe publié");
    ok(!!(await p.$(".view h1 > img.sg-tag")), W + " : vignette devant le titre de la page du groupe");
    ok(!!(await p.$(".sg-tag-own [data-tag-own-del]")), W + " : le chef de file peut changer ou retirer la photo");
    if (SHOTS) await p.screenshot({ path: SHOTS + "/etiquette-page-groupe-" + W + ".png" });
    await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(400);
    const tiles = await p.$$eval(".card img.sg-tag", e => e.length);
    ok(tiles >= 1, W + " : vignette dans la liste de l'accueil (" + tiles + ")");
    const others = await p.$$eval(".card h3:not(.sg-tag-h)", e => e.length);
    ok(others >= 1, W + " : les autres groupes, sans photo, gardent leur titre simple");
    if (SHOTS) { await p.$eval(".card img.sg-tag", e => e.closest(".card").scrollIntoView({ block: "center" })); await p.screenshot({ path: SHOTS + "/etiquette-liste-" + W + ".png" }); }
    // 4. Groupe habituel : reprendre la même photo
    await p.evaluate(() => { location.hash = "#publier"; }); await sleep(300);
    ok(!(await p.$("#f .sg-tag-box .sg-tag-prev img")), W + " : nouveau groupe : pas de photo d'office");
    ok(!!(await p.$("[data-tag-reuse]")), W + " : « Reprendre la photo d'un de tes groupes » proposé");
    await p.click("[data-tag-reuse]"); await sleep(150);
    ok(await p.$eval("#f .sg-tag-box .sg-tag-prev img", e => e.src) === src, W + " : la même photo est reprise");
    await p.click("[data-tag-none]"); await sleep(100);
    ok(!(await p.$("#f .sg-tag-box .sg-tag-prev img")), W + " : « Sans photo » la retire du formulaire");
    // 5. Changer puis retirer depuis la page du groupe
    await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(300);
    await p.$eval(".card img.sg-tag", e => e.closest(".card").click()); await sleep(400);
    await pick(p, "[data-tag-own-pick]", "#2c7be5");
    ok(await p.$eval(".view h1 > img.sg-tag", e => e.src) !== src, W + " : photo changée depuis la page du groupe");
    p.once("dialog", d => d.accept());
    await p.click("[data-tag-own-del]"); await sleep(300);
    ok(!(await p.$(".view h1 > img.sg-tag")) && !!(await p.$(".sg-tag-own [data-tag-own-pick]")), W + " : photo retirée en un clic");
    ok(errors.length === 0, W + " : aucune erreur JavaScript" + (errors.length ? " (" + errors.join(" | ") + ")" : ""));
    await p.close();
  }
  // 6. Quatre langues
  const p = await browser.newPage({ viewport: { width: 400, height: 860 } });
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto(FILE); await sleep(700);
  for (const [lg, word] of [["nl", "Groepsfoto"], ["en", "Group label photo"], ["de", "Gruppenfoto"], ["fr", "Photo d'étiquette"]]) {
    await p.evaluate(l => { const i = document.getElementById("intro"); if (i) i.hidden = true; if (typeof setLang === "function") setLang(l); else { LANG = l; } location.hash = "#accueil"; }, lg); await sleep(200);
    await p.evaluate(() => { location.hash = "#publier"; }); await sleep(300);
    const t = await p.$eval(".sg-tag-box .sg-tag-lab", e => e.textContent).catch(() => "");
    ok(t.indexOf(word) === 0, lg + " : « " + t + " »");
  }
  await browser.close();
})();
