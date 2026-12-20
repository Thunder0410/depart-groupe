// Mode test (vraie base, faux Supabase) : photo d'étiquette d'un groupe (sports/etiquette.js) et discussion reprise
// d'une sortie à l'autre avec « Refaire ma dernière sortie » (sports/discussion-reprise.js), 20/12/2026.
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py ; base remise à zéro ; node server.js ../.. 8787 ; node e2e-etiquette-live.js
//   (reconstruire ensuite sans SG_LIVE_URL : ne jamais committer cette construction)
const { chromium } = require("playwright");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const SHOTS = process.env.SHOTS || "";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function person(browser, prenom, nom, email) {
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  p.on("dialog", d => d.accept());
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p); return p;
}
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await sleep(900); };
async function image(p, color) {
  const b64 = await p.evaluate(c => { const cv = document.createElement("canvas"); cv.width = 400; cv.height = 300; const x = cv.getContext("2d");
    x.fillStyle = c; x.fillRect(0, 0, 400, 300); return cv.toDataURL("image/png").split(",")[1]; }, color);
  return { name: "logo.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}
(async () => {
  const browser = await chromium.launch();
  const a = await person(browser, "Martin", "Martens", "martin@test.be");
  const b = await person(browser, "Sophie", "Leroy", "sophie@test.be");
  const c = await person(browser, "Karim", "Benali", "karim@test.be");
  const ids = Object.fromEntries((await db.query("select prenom, id from profiles")).rows.map(r => [r.prenom, r.id]));
  // 1. Publier avec une photo d'étiquette
  await go(a, "publier");
  await a.click(".lv-more summary"); await sleep(200);
  ok(await a.evaluate(() => !!document.querySelector(".lv-more .sg-tag-box [data-tag-pick]")), "photo d'étiquette dans « Plus de détails », à côté du nom");
  const [fc] = await Promise.all([a.waitForEvent("filechooser"), a.click("[data-tag-pick]")]);
  await fc.setFiles(await image(a, "#e67e22")); await sleep(400); await a.check("#ph-ok"); await a.click("[data-ph-use]"); await sleep(200);
  await a.fill("#ride-name", "Les Lève-tôt"); await a.fill("#lv-rdv", "Place du marché"); await a.evaluate(() => { SG_PINS.ride = {lat:50.4669, lng:4.8675}; });
  await a.click("#f button[type=submit]"); await sleep(3000);
  let row = (await db.query("select * from rides where leader=$1", [ids.Martin])).rows[0];
  ok(row && new RegExp("^" + ids.Martin + "/tag-[a-z0-9]+\\.jpg$").test(row.tag_path || ""), "photo envoyée dans le dossier du chef de file : " + (row && row.tag_path));
  ok((await db.query("select 1 from storage.objects where bucket_id='tags' and name=$1", [row.tag_path])).rowCount === 1, "fichier rangé dans le bucket privé « tags »");
  await db.query("update rides set jour = current_date + 1, fav_first = false where id=$1", [row.id]);   // dans la semaine affichée, ouverte à tous
  // 2. Vue par un autre membre connecté, pas par un visiteur
  await b.evaluate(() => SG_LV.reload()); await sleep(1500); await go(b, "groupe-" + row.id); await sleep(800);
  ok(await b.evaluate(() => { const i = document.querySelector(".view h1 > img.sg-tag"); return !!i && /\/object\/sign\/tags\//.test(i.src); }), "Sophie voit la vignette (lien signé)");
  ok(await b.evaluate(() => !document.querySelector(".sg-tag-own")), "Sophie ne peut pas changer la photo d'un autre");
  const anon = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" })).newPage();
  const anonReq = []; anon.on("request", r => { if (/storage\/v1\/object\/sign\/tags/.test(r.url())) anonReq.push(r.url()); });
  await anon.goto(BASE); await sleep(2200); await hideIntro(anon); await sleep(500);
  ok(await anon.evaluate(() => !document.querySelector("img.sg-tag")) && anonReq.length === 0, "visiteur sans compte : aucune photo d'étiquette");
  // 3. Sophie rejoint et écrit ; puis la sortie est passée ; Martin la refait
  await go(b, "groupe-" + row.id);
  await b.evaluate(() => { const bt = [...document.querySelectorAll("#main button")].find(x => /Je viens|Rejoindre|Je participe/.test(x.textContent)); if (bt) bt.click(); }); await sleep(1500);
  ok((await db.query("select 1 from ride_members where ride_id=$1 and user_id=$2", [row.id, ids.Sophie])).rowCount === 1, "Sophie a rejoint le groupe");
  await b.evaluate(() => SG_LV.reload()); await sleep(1200); await go(b, "accueil"); await sleep(600);
  ok(await b.evaluate(() => document.querySelectorAll(".card img.sg-tag").length >= 1), "vignette dans la liste de l'accueil de Sophie");
  if (SHOTS) { await b.$eval(".card img.sg-tag", e => e.closest(".card").scrollIntoView({ block: "center" })); await b.screenshot({ path: SHOTS + "/live-liste.png" }); }
  await db.query("insert into messages (ride_id, user_id, body) values ($1,$2,'On se retrouve au café après ?'), ($1,$3,'Oui, comme d''habitude')", [row.id, ids.Sophie, ids.Martin]);
  await db.query("update rides set jour = current_date - 3 where id=$1", [row.id]);
  await a.evaluate(() => SG_LV.reload()); await sleep(2000);
  await go(a, "publier"); await a.click(".lv-redo"); await sleep(3500);
  const rows = (await db.query("select * from rides where leader=$1 order by jour", [ids.Martin])).rows;
  const nr = rows[rows.length - 1];
  ok(rows.length === 2 && nr.prev_ride === row.id, "« Refaire ma dernière sortie » relie la nouvelle sortie à l'ancienne");
  ok(nr.tag_path === row.tag_path, "la même photo d'étiquette est reprise");
  // 4. Sophie rejoint la nouvelle sortie : la discussion précédente apparaît ; Karim (pas à l'ancienne) ne la voit pas
  await b.evaluate(() => SG_LV.reload()); await sleep(1500); await go(b, "groupe-" + nr.id);
  await b.evaluate(() => { const bt = [...document.querySelectorAll("#main button")].find(x => /Je viens|Rejoindre|Je participe/.test(x.textContent)); if (bt) bt.click(); }); await sleep(2000);
  await go(b, "accueil"); await go(b, "groupe-" + nr.id); await sleep(4000);
  const txt = await b.evaluate(() => (document.querySelector("#main .sg-dr") || {}).textContent || "");
  ok(/Discussion reprise de la sortie du/.test(txt) && /café après/.test(txt) && /comme d'habitude/.test(txt), "Sophie voit la discussion de la sortie précédente");
  if (SHOTS) { await b.$eval("#main .chat", e => e.scrollIntoView({ block: "center" })); await b.screenshot({ path: SHOTS + "/live-discussion-reprise.png" }); }
  await c.evaluate(() => SG_LV.reload()); await sleep(1500); await go(c, "groupe-" + nr.id);
  await c.evaluate(() => { const bt = [...document.querySelectorAll("#main button")].find(x => /Je viens|Rejoindre|Je participe/.test(x.textContent)); if (bt) bt.click(); }); await sleep(2000);
  await go(c, "accueil"); await go(c, "groupe-" + nr.id); await sleep(1500);
  ok(await c.evaluate(() => !document.querySelector("#main .sg-dr")), "Karim, nouveau venu, ne lit pas ce qui s'est dit avant lui");
  // 5. Changer puis retirer la photo depuis la page du groupe
  await go(a, "groupe-" + nr.id); await sleep(800);
  ok(await a.evaluate(() => !!document.querySelector(".sg-tag-own [data-tag-own-del]")), "Martin peut retirer la photo de son groupe");
  await a.click("[data-tag-own-del]"); await sleep(2500);
  const left = (await db.query("select count(*)::int n from rides where tag_path is not null and leader=$1", [ids.Martin])).rows[0].n;
  ok(left === 0, "photo retirée de tous ses groupes");
  ok((await db.query("select 1 from storage.objects where bucket_id='tags' and name=$1", [row.tag_path])).rowCount === 0, "fichier effacé du stockage");
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})();



