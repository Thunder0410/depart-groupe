// Lien d'invitation à un groupe précis (16/12/2026), en mode test (vrais comptes, faux Supabase) :
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py (copie du site), base remise à zéro, node server.js <site> 8787,
//   puis node e2e-lien-groupe.js   (SHOTS=<dossier> : captures sur téléphone)
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/", SHOTS = process.env.SHOTS || "";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
const watch = (p, who) => {
  p.on("pageerror", e => errors.push(who + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(who + " console: " + m.text()); });
};
const SHARE_STUB = () => { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; navigator.canShare = () => true; };
async function fill(p, prenom, email) {
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
}
async function member(browser, prenom, email) {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" }); await ctx.addInitScript(SHARE_STUB);
  const p = await ctx.newPage(); watch(p, prenom);
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(250); await fill(p, prenom, email);
  await sleep(2500); await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
const iso = d => new Date(Date.now() + d * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
(async () => {
  await db.query(`update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot'`);
  const browser = await chromium.launch();
  const a = await member(browser, "Anne", "anne.lien@test.be");
  const c = await member(browser, "Chloe", "chloe.lien@test.be");
  // la sortie d'Anne (demain 9 h, Tournai), point de RDV « Grand-Place »
  await db.query("set session_replication_role = replica");
  const r = await db.query("insert into public.rides(sport,leader,nom,lieu,rdv,jour,heure,duree,allure,max) values ('velo',$1,'Boucle du samedi','tournai','Grand-Place',$2,'09:00',2,26,8) returning id", [a.uid, iso(1)]);
  const rid = r.rows[0].id;
  await db.query("insert into public.ride_members(ride_id,user_id) values ($1,$2)", [rid, a.uid]);
  await db.query("set session_replication_role = origin");
  await a.reload(); await sleep(3000); await hide(a);

  // 1. Anne, sur la page du groupe : « Inviter dans ce groupe » ouvre le menu de partage avec le récapitulatif et le lien
  await a.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  ok(await a.isVisible(".sg-gl-card [data-gl-share]"), "page du groupe : carte « Invite quelqu'un dans ce groupe »");
  if (SHOTS) { await a.evaluate(() => document.querySelector(".sg-gl-card").scrollIntoView({ block: "center" })); await sleep(300); await a.screenshot({ path: SHOTS + "/lien-groupe-1-bouton.png" }); }
  await a.click(".sg-gl-card [data-gl-share]"); await sleep(1200);
  const sh = (await a.evaluate(() => window.__shared))[0] || {};
  const url = sh.url || "";
  ok(/\?groupe=[0-9a-f]{32}$/.test(url) && /Boucle du samedi/.test(sh.text) && /sortir en un clic/.test(sh.text), "menu de partage : « " + (sh.text || "").slice(0, 90) + "… » + lien ?groupe=");

  // 2. Bruno, sans compte, ouvre le lien : il arrive sur la page du groupe (19/12/2026), avec en tête qui y va et l'invite,
  //    le groupe, le jour, les places et la présentation du site, sans participants ni point de RDV
  const ctxB = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" });
  const b = await ctxB.newPage(); watch(b, "Bruno");
  await b.goto(url); await sleep(3000);
  const gate = await b.evaluate(() => { const g = document.querySelector("#main .sg-gl-gate"); return g ? g.textContent : ""; });
  ok(b.url().endsWith("#groupe-" + rid) && /Anne T\. y va et t'invite dans son groupe/.test(gate) && /Boucle du samedi/.test(gate) && /1 inscrit sur 8/.test(gate), "lien ouvert sans compte : page du groupe, « Anne T. y va et t'invite », le groupe, le jour, les places");
  ok(/SportsGroup, c'est quoi/.test(gate) && /pas un site de rencontre/.test(gate) && /tu seras ajouté au groupe/.test(gate) && /Je viens/.test(gate), "présentation du site en 3 phrases + « Je viens ! » + « tu seras ajouté au groupe »");
  const pg = await b.evaluate(() => document.getElementById("main").innerText);
  ok(!/Grand-Place|Chloe/.test(pg) && !/groupe=/.test(b.url()), "aucun participant ni point de RDV avant inscription ; adresse nettoyée");
  if (SHOTS) await b.screenshot({ path: SHOTS + "/lien-groupe-2-apercu.png" });
  await b.click("#main .sg-gl-gate [data-gl-want]"); await sleep(400);
  ok(!!(await b.$("#sglegal #a-email")) && !(await b.$("#sglegal #a-first")), "« Je viens ! » : inscription courte (e-mail et mot de passe)");
  await b.fill("#a-email", "bruno.lien@test.be"); await b.fill("#a-pwd", "motdepasse123"); await b.check("#a-age"); await b.check("#a-terms");
  await b.click("#sglegal [data-q-go]"); await sleep(3000);
  ok(await b.evaluate(() => joined.size === 0) && !!(await b.$("#sglegal #g-first")), "connecté : prénom demandé avant l'ajout au groupe");
  await b.fill("#g-first", "Bruno"); await b.fill("#g-last", "Test"); await b.click("#sglegal [data-g-done]"); await sleep(4000);
  const ub = await b.evaluate(() => SG_LV.S.uid);
  const mem = await db.query("select added_by from public.ride_members where ride_id = $1 and user_id = $2", [rid, ub]);
  ok(mem.rowCount === 1 && mem.rows[0].added_by === a.uid, "après inscription : Bruno ajouté au groupe, « ajouté par » Anne");
  ok((await db.query("select referred_by from public.private_profiles where id = $1", [ub])).rows[0].referred_by === a.uid, "Anne compte comme marraine de Bruno");
  // 3. Récapitulatif : type, groupe, quand, rendez-vous, participants, « Sortez-moi du groupe »
  await b.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  const rc = await b.evaluate(() => { const l = document.getElementById("sglegal"); return l && !l.hidden ? l.innerText : ""; });
  ok(/Tu es dans le groupe/.test(rc) && /Anne T\. t'a ajouté/.test(rc) && /Sortie vélo/.test(rc) && /Boucle du samedi/.test(rc) && /09:00/.test(rc) && /Grand-Place/.test(rc) && /Anne/.test(rc) && /toi/.test(rc),
    "récapitulatif : type, groupe, jour et heure, rendez-vous, participants");
  ok(/Sortez-moi du groupe/.test(rc) && b.url().endsWith("#groupe-" + rid), "bouton « Sortez-moi du groupe » ; la page du groupe est ouverte derrière");
  if (SHOTS) await b.screenshot({ path: SHOTS + "/lien-groupe-3-recap.png" });
  ok(!(await b.evaluate(() => localStorage.getItem("sg-join"))), "code du lien effacé de l'appareil après l'ajout");
  await b.click("#sglegal [data-gl-out]"); await sleep(1800);
  ok((await db.query("select 1 from public.ride_members where ride_id = $1 and user_id = $2", [rid, ub])).rowCount === 0, "« Sortez-moi du groupe » : Bruno n'est plus dans le groupe");

  // 4. Chloé, déjà membre et connectée, ouvre le lien : ajoutée tout de suite, récapitulatif
  await c.goto(url); await sleep(4000);
  ok((await db.query("select 1 from public.ride_members where ride_id = $1 and user_id = $2", [rid, c.uid])).rowCount === 1, "membre connecté : ajoutée en ouvrant le lien");
  ok(await c.evaluate(() => /Tu es dans le groupe/.test((document.getElementById("sglegal") || {}).innerText || "")), "membre connecté : récapitulatif affiché");
  await c.goto(url); await sleep(4000);
  ok(await c.evaluate(() => /Tu étais déjà dans ce groupe/.test((document.getElementById("sglegal") || {}).innerText || "")), "deuxième ouverture : « Tu étais déjà dans ce groupe »");

  // 5. Faux lien
  await c.goto(BASE + "?groupe=" + "0".repeat(32)); await sleep(2200);
  ok(await c.evaluate(() => /pas \(ou plus\) valable/.test(document.getElementById("toast").textContent)), "faux lien : « Ce lien d'invitation n'est pas (ou plus) valable »");

  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 5).join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
