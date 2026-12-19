// Parrainage : le lien ?ref= ouvre l'inscription « X t'invite », le code survit à la navigation, et le parrain est relié en base
// (inscription par e-mail et par Google simulée).
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function page(browser, name, url) {
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" })).newPage();
  p.on("pageerror", e => errors.push(name + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(name + " console: " + m.text()); });
  await p.goto(url || BASE); await sleep(1800); return p;
}
async function fillSignup(p, prenom, nom, email) {
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p);
}
(async () => {
  const browser = await chromium.launch();
  const a = await page(browser, "parrain"); await hideIntro(a);
  await a.evaluate(() => SG_SIGNUP(1)); await sleep(200); await fillSignup(a, "Martin", "Martens", "martin@test.be");
  const code = (await db.query("select ref_code from profiles where prenom='Martin'")).rows[0].ref_code;
  ok(!!code, "code de parrainage du parrain : " + code);
  // Filleule par e-mail : le lien ouvre l'inscription avec le prénom du parrain
  const b = await page(browser, "filleule", BASE + "?ref=" + code + "#accueil");
  ok(await b.evaluate(() => !document.getElementById("sglegal").hidden && !!document.querySelector("#sglegal .sgq #a-email") && document.getElementById("intro").hidden), "le lien ouvre directement l'inscription courte (pas l'intro, 19/12/2026)");
  ok(/Martin M\. t'invite/.test(await b.textContent("#sglegal")), "« Martin M. t'invite… » affiché");
  ok(!b.url().includes("ref="), "code retiré de l'adresse");
  // Elle ferme, navigue, revient plus tard : le code est toujours là
  await b.click("#sglegal .sgl-x"); await b.evaluate(() => { location.hash = "groupes"; }); await sleep(400);
  await b.reload(); await sleep(1800); await hideIntro(b);
  await b.evaluate(() => SG_SIGNUP(1)); await sleep(300);
  ok(/Martin M\. t'invite/.test(await b.textContent("#sglegal")), "après navigation et rechargement, le parrain est toujours reconnu");
  await fillSignup(b, "Sophie", "Leroy", "sophie@test.be");
  let r = await db.query("select p.prenom from private_profiles f join profiles p on p.id = f.referred_by join profiles me on me.id = f.id where me.prenom = 'Sophie'");
  ok(r.rows.length === 1 && r.rows[0].prenom === "Martin", "Sophie reliée à son parrain Martin en base");
  ok(await b.evaluate(() => { try { return !localStorage.getItem("sg-ref"); } catch (e) { return false; } }), "code effacé de l'appareil après l'inscription");
  // Filleule par Google
  const c = await page(browser, "google", BASE + "?ref=" + code);
  await c.click("#sglegal .sgl-x"); await sleep(200);
  await c.evaluate(() => { SG_DRAFT = {}; SG_SIGNUP(1); }); await sleep(300);
  await c.check("#a-age"); await c.check("#a-terms"); await c.click("#sglegal [data-google]"); await sleep(3500);
  await c.click("#sglegal [data-g-done]"); await sleep(2500);
  r = await db.query("select p.prenom from private_profiles f join profiles p on p.id = f.referred_by join profiles me on me.id = f.id where me.prenom = 'Jeanne'");
  ok(r.rows.length === 1 && r.rows[0].prenom === "Martin", "inscription Google reliée au parrain");
  // Personne ne peut changer son parrain ensuite
  const again = await c.evaluate(async () => (await SG_LV.sb.rpc("sg_set_referrer", { p_code: "zzzzzz" })).data);
  r = await db.query("select count(*)::int n from private_profiles where referred_by is not null");
  ok(again === false && r.rows[0].n === 2, "le parrain ne peut plus être changé");
  // Le parrain voit ses filleuls
  await a.reload(); await sleep(2500); await hideIntro(a);
  ok(await a.evaluate(() => FILLEULS.length === 2), "Martin voit ses 2 filleuls");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
