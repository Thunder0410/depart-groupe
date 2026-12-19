const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
async function newPage(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(name + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(name + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1200); await hideIntro(p); return p;
}
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function reload(p) { await p.reload(); await sleep(2500); await hideIntro(p); }
async function go(p, h) { await p.evaluate(h => { if (h === "rdv") rdvAccepted = true; if (location.hash === "#" + h) rerender(); else location.hash = h; }, h); await sleep(600); }
const text = p => p.evaluate(() => document.querySelector("#main").innerText);
async function signup(p, prenom, nom, email) {
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms"); await p.click("#sglegal [data-next]"); await sleep(200);
  await p.selectOption("#a-region", "tournai"); await p.click("#sglegal [data-next]"); await sleep(200);
  await p.click("#sglegal [data-next]"); await sleep(2500);
  await sleep(800); global.INTRO = await p.evaluate(() => !document.getElementById("intro").hidden); await p.evaluate(() => { document.getElementById("intro").hidden = true; });
}
(async () => {
  const browser = await chromium.launch();
  await db.query("insert into rdv_spots (sport, ville, spot, wd, h, approved) values ('velo','Tournai','Grand-Place',0,'08:30',true)"); await db.query("update rdv_spots set approved=true");
  const a = await newPage(browser, "A"); await signup(a, "Martin", "Martens", "martin@test.be");
  const b = await newPage(browser, "B"); await signup(b, "Sophie", "Leroy", "sophie@test.be");
  const c = await newPage(browser, "C"); await signup(c, "Jules", "Durand", "jules@test.be");
  // B publie une sortie publique, A la rejoint (A et B se sont « croisés »)
  await go(b, "publier"); await b.evaluate(() => { const d = document.querySelector(".lv-more"); if (d) d.open = true; }); await b.fill("#ride-name", "Sortie publique de Sophie"); await b.fill("#lv-rdv", "Gare de Tournai"); await b.evaluate(() => { SG_PINS.ride = {lat:50.613244, lng:3.396876}; });
  await b.click("#f button[type=submit]"); await sleep(2500);
  let r = await db.query("select id, vis from rides"); ok(r.rows.length === 1 && r.rows[0].vis === 0, "sortie publique (vis 0)");
  const pub = r.rows[0].id;
  await reload(a); await go(a, "groupe-" + pub); await a.click("#join"); await sleep(2500);
  // C dit « peut-être » sur la sortie publique
  await reload(c); await go(c, "groupe-" + pub); await c.click("#maybe"); await sleep(2000);
  r = await db.query("select count(*)::int n from ride_maybe where ride_id=$1", [pub]); ok(r.rows[0].n === 1, "peut-être de C en base");
  await reload(b); await go(b, "groupe-" + pub);
  ok(/1 peut-être/.test(await text(b)), "B (chef) voit « 1 peut-être »");
  // C rejoint finalement : le peut-être disparaît
  await go(c, "groupe-" + pub); await c.click("#join"); await sleep(2500);
  r = await db.query("select (select count(*)::int from ride_maybe) m, (select count(*)::int from ride_members where ride_id=$1) n", [pub]); ok(r.rows[0].m === 0 && r.rows[0].n === 3, "C inscrit, plus de peut-être");
  // A publie une sortie sur invitation pour B, avec un lieu précis choisi dans les suggestions
  await reload(a); await go(a, "publier"); await sleep(300);
  await a.evaluate(() => { const d = document.querySelector(".lv-more"); if (d) d.open = true; }); await a.fill("#ride-name", "Sortie privée"); await a.fill("#lv-rdv", "Église"); await a.evaluate(() => { SG_PINS.ride = {lat:50.553712, lng:3.304455}; });
  await a.click("#lieu-q"); await a.fill("#lieu-q", "Rum"); await sleep(200);
  const sug = await a.evaluate(() => [...document.querySelectorAll("#lieu-sug li")].map(l => l.innerText));
  ok(sug.some(s => s.includes("Rumes")), "suggestion « Rumes » proposée");
  await a.dispatchEvent("#lieu-sug li", "mousedown"); await sleep(200);
  const cands = await a.evaluate(() => invCands());
  ok(cands.includes("Sophie L.") && cands.includes("Jules D.") && !cands.some(k => /Céline|Thibault|Karim/.test(k)), "invités possibles = personnes croisées, sans fictifs");
  await a.click('input[name=vis][value="1"]', { force: true }); await sleep(200);
  await a.check('[data-inv="Sophie L."]', { force: true }); await sleep(200);
  await a.click("#f button[type=submit]"); await sleep(3000);
  r = await db.query("select id, vis, lat, adr from rides where nom='Sortie privée'");
  ok(r.rows.length === 1 && r.rows[0].vis === 1 && Math.abs(r.rows[0].lat - 50.553) < 0.001, "sortie sur invitation avec les coordonnées de Rumes");
  const priv = r.rows[0].id;
  r = await db.query("select count(*)::int n from ride_invites where ride_id=$1", [priv]); ok(r.rows[0].n === 1, "invitation de B en base");
  ok(/… en attente/.test(await text(a)), "A voit B « en attente »");
  // C ne voit pas la sortie privée, B la voit
  await reload(c); await go(c, "accueil"); ok(!(await text(c)).includes("Sortie privée"), "C (pas invité) ne voit pas la sortie privée");
  ok(await c.evaluate(() => !GROUPES.some(g => g.nom === "Sortie privée")), "C ne la reçoit même pas de la base");
  await reload(b); await go(b, "accueil"); ok((await text(b)).includes("Sortie privée"), "B (invitée) voit la sortie privée");
  await go(b, "groupe-" + priv); await b.click("#maybe"); await sleep(2000);
  await reload(a); await go(a, "groupe-" + priv); ok(/\? peut-être/.test(await text(a)), "A voit B « peut-être »");
  await go(b, "groupe-" + priv); await b.click("#join"); await sleep(2000);
  await reload(a); await go(a, "groupe-" + priv); ok(/✓ participe/.test(await text(a)), "A voit B « participe »");
  await reload(b); await go(b, "groupe-" + priv); await b.click("#leave"); await sleep(2000);
  await reload(a); await go(a, "groupe-" + priv); ok(/✗ ne vient pas/.test(await text(a)), "A voit B « ne vient pas » après « Je ne viens plus »");
  // C ne peut pas forcer l'inscription
  r = await c.evaluate(async id => { const x = await SG_LV.sb.from("ride_members").insert({ ride_id: id, user_id: SG_LV.S.uid }); return x.error ? x.error.message : "ok"; }, priv);
  ok(/invitation|violates|row-level/i.test(r), "C ne peut pas rejoindre la sortie privée (" + r + ")");
  // RDV habituel : réponse et jauge
  await go(b, "rdv"); await b.click('[data-rsvp$="|yes"]'); await sleep(2000);
  r = await db.query("select resp, jour from rdv_responses"); ok(r.rows.length === 1 && r.rows[0].resp === "yes", "réponse au RDV en base pour la date " + (r.rows[0] && r.rows[0].jour.toISOString().slice(0, 10)));
  await reload(c); await go(c, "rdv"); ok(/1 participe/.test(await text(c)), "C voit la jauge à 1");
  await c.click('[data-rsvp$="|maybe"]'); await sleep(2000);
  await reload(b); await go(b, "rdv"); const tb = await text(b);
  ok(/1 participe · 1 peut-être/.test(tb) && await b.evaluate(() => rdvResp.size === 1), "B voit sa réponse gardée et le peut-être de C");
  await b.click('[data-rsvp$="|yes"]'); await sleep(2000);
  r = await db.query("select count(*)::int n from rdv_responses"); ok(r.rows[0].n === 1, "B retire sa réponse");
  // Visiteur (19/12/2026) : il voit les RDV, mais répondre demande l'inscription courte ; rien n'est gardé
  const v = await newPage(browser, "visiteur"); await go(v, "rdv"); await v.click('[data-rsvp$="|yes"]', { timeout: 1500 }).catch(() => {}); await sleep(500);
  ok(await v.evaluate(() => { const l = document.getElementById("sglegal"); return !!l && !l.hidden && !!l.querySelector(".sgq") && rdvResp.size === 0; }), "visiteur : RSVP → inscription courte, rien d'enregistré");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
