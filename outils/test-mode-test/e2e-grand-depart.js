// Parcours GPX, « Accompagné de », publication simplifiée (4 champs + « Plus de détails »), « Refaire ma dernière sortie », Grand Départ mensuel.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
// Boucle de ~60 km autour de Namur avec une bosse de 120 m
const GPX = path.join(os.tmpdir(), "boucle-test.gpx"); let pts = "";
for (let i = 0; i <= 600; i++) { const t = i / 600 * 2 * Math.PI, lat = 50.46 + 0.085 * Math.sin(t), lon = 4.86 + 0.135 * (1 - Math.cos(t)), ele = 100 + 120 * Math.max(0, Math.sin(t * 2));
  pts += `<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"><ele>${ele.toFixed(1)}</ele></trkpt>`; }
fs.writeFileSync(GPX, `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Boucle de la Meuse</name><trkseg>${pts}</trkseg></trk></gpx>`);
async function person(browser, prenom, nom, email) {
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block", acceptDownloads: true })).newPage();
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
(async () => {
  const browser = await chromium.launch();
  const a = await person(browser, "Martin", "Martens", "martin@test.be");
  const b = await person(browser, "Sophie", "Leroy", "sophie@test.be");
  const ids = Object.fromEntries((await db.query("select prenom, id from profiles")).rows.map(r => [r.prenom, r.id]));
  // 1. Formulaire simplifié
  await go(a, "publier");
  const vis = await a.evaluate(() => ({ more: !!document.querySelector(".lv-more:not([open])"), name: document.querySelector("#ride-name").checkVisibility(), jour: document.querySelector("#jour").checkVisibility(),
    heure: document.querySelector("#heure").checkVisibility(), allure: document.querySelector("#allure").checkVisibility(), duree: document.querySelector("#duree").checkVisibility(), max: document.querySelector("#max").checkVisibility(), redo: !!document.querySelector(".lv-redo") }));
  ok(vis.more && vis.jour && vis.heure && vis.allure && vis.duree && !vis.name && !vis.max, "Publier : quand, où, allure, durée visibles ; le reste replié sous « Plus de détails »");
  ok(vis.redo, "bouton « Refaire ma dernière sortie »");
  await a.click(".lv-redo"); await sleep(400);
  ok(/Pas encore de sortie/.test(await a.textContent("body")), "sans sortie passée : « Pas encore de sortie à refaire »");
  // 2. Parcours GPX, raccourci, accompagnement
  await a.click(".lv-more summary"); await sleep(200);
  await a.fill("[data-rt-link]", "https://evil.example.com/x"); await a.dispatchEvent("[data-rt-link]", "change"); await sleep(200);
  ok(await a.evaluate(() => document.querySelector("[data-rt-link]").value === "" && !SG_LV.S.form.route), "lien d'un autre site refusé");
  await a.setInputFiles("[data-rt-gpx]", GPX); await sleep(800);
  const r = await a.evaluate(() => SG_LV.S.form.route);
  ok(r && r.name === "Boucle de la Meuse" && r.km > 55 && r.km < 70 && r.dplus > 200 && r.dplus < 280 && r.pts.length <= 300 && r.diff >= 2, "GPX lu : " + (r && r.km) + " km, " + (r && r.dplus) + " m D+, difficulté " + (r && r.diff) + ", " + (r && r.pts.length) + " points");
  const d0 = await a.evaluate(() => { const p = SG_LV.S.form.route.pts[0], q = SG_LV.S.form.route.pts[SG_LV.S.form.route.pts.length - 1], h = (x, y) => 6371 * 2 * Math.asin(Math.sqrt(Math.sin((y[0] - x[0]) * Math.PI / 360) ** 2 + Math.cos(x[0] * Math.PI / 180) * Math.cos(y[0] * Math.PI / 180) * Math.sin((y[1] - x[1]) * Math.PI / 360) ** 2));
    return [h(p, [50.46, 4.86]), h(q, [50.46, 4.86])]; });
  ok(d0[0] > 0.4 && d0[1] > 0.4, "zone de confidentialité : début et fin du tracé retirés (" + d0.map(x => Math.round(x * 1000) + " m").join(" / ") + ")");
  ok(await a.evaluate(() => /jamais de chez toi/.test(document.querySelector(".rt-priv").textContent)), "avertissement « jamais de chez toi » sous le parcours");
  const box = await a.$(".rt-click"); const bb = await box.boundingBox(); await box.click({ position: { x: bb.width * 0.93, y: bb.height * 0.5 } }); await sleep(300);
  ok(await a.evaluate(() => SG_LV.S.form.route.cut > 0 && /Raccourci possible au km/.test(document.querySelector(".rt-box").textContent)), "raccourci marqué en touchant le tracé");
  await a.fill("[data-rt-link]", "https://www.komoot.com/tour/123456"); await a.dispatchEvent("[data-rt-link]", "change");
  await a.click("label:has([data-sup='balai'])"); await a.click("label:has([data-sup='ravito'])"); await sleep(200);
  await a.fill("#ride-name", "Boucle de la Meuse"); await a.fill("#lv-rdv", "Pont de Jambes"); await a.evaluate(() => { SG_PINS.ride = {lat:50.461937, lng:4.869713}; });
  await a.click("#f button[type=submit]"); await sleep(2500);
  let row = (await db.query("select * from rides where leader=$1", [ids.Martin])).rows[0];
  ok(row && row.route && row.route.km === r.km && row.route.url === "https://www.komoot.com/tour/123456" && row.route.cut > 0 && row.deniv === r.dplus, "sortie enregistrée avec parcours, lien Komoot, raccourci et dénivelé");
  ok(row && row.support.join() === "balai,ravito", "accompagnement enregistré : voiture balai et ravitaillement");
  // 3. Page du groupe vue par Sophie
  await b.reload(); await sleep(2500); await hideIntro(b); await go(b, "groupe-" + row.id); await sleep(400);
  const gp = await b.evaluate(() => ({ t: document.querySelector("#main").textContent, map: !!document.querySelector("#main .rt-card .rt-map"), prof: !!document.querySelector("#main .rt-card .rt-prof") }));
  ok(gp.map && gp.prof && /Boucle de la Meuse/.test(gp.t) && /m D\+/.test(gp.t), "page du groupe : tracé, profil, distance et D+");
  ok(/Voiture balai/.test(gp.t) && /Ravitaillement/.test(gp.t), "page du groupe : « Voiture balai » et « Ravitaillement »");
  ok(/Passages estimés/.test(gp.t) && /Raccourci \(km \d+\)/.test(gp.t), "heures de passage estimées (raccourci et arrivée)");
  const [dl] = await Promise.all([b.waitForEvent("download", { timeout: 5000 }).catch(() => null), b.click("[data-rt-dl]")]);
  ok(dl && /\.gpx$/.test(dl.suggestedFilename()), "le .gpx se télécharge (" + (dl ? dl.suggestedFilename() : "rien") + ")");
  await go(b, "accueil"); await sleep(300);
  ok(await b.evaluate(() => /🗺/.test(document.querySelector("#main").textContent) && /🚐/.test(document.querySelector("#main").textContent)), "carte de la sortie : parcours et icônes d'accompagnement");
  // 4. Refaire ma dernière sortie (sortie de la semaine passée)
  await db.query("set session_replication_role = replica");
  await db.query("update rides set jour = jour - 7 where id=$1", [row.id]);
  await db.query("set session_replication_role = origin");
  await a.reload(); await sleep(2500); await hideIntro(a); await go(a, "publier"); await a.click(".lv-redo"); await sleep(3000);
  const rows = (await db.query("select * from rides where leader=$1 order by created_at", [ids.Martin])).rows;
  ok(rows.length === 2 && rows[1].nom === "Boucle de la Meuse" && rows[1].rdv === "Pont de Jambes" && rows[1].route && rows[1].route.km === r.km && rows[1].support.join() === "balai,ravito"
     && (new Date(rows[1].jour) - new Date(rows[0].jour)) === 7 * 864e5, "« Refaire ma dernière sortie » : même sortie publiée 7 jours plus tard, en un geste");
  // 5. Sécurité de la base
  let e1 = await b.evaluate(async () => (await SG_LV.sb.from("rides").insert({ sport: "velo", leader: SG_LV.S.uid, lieu: "namur", jour: new Date(Date.now() + 864e5).toISOString().slice(0, 10), heure: "09:00", duree: 2, allure: 27, max: 8,
    route: { src: "link", url: "javascript:alert(1)" } })).error ? "refusé" : "accepté");
  ok(e1 === "refusé", "un lien de parcours malveillant est refusé par la base");
  // 6. Grand Départ
  await db.query("update profiles set is_admin = true where id=$1", [ids.Martin]);
  await a.reload(); await sleep(2500); await hideIntro(a); await go(a, "admin"); await sleep(600);
  ok(await a.evaluate(() => !!document.querySelector(".gd-adm [data-gd-create]")), "Admin : formulaire « Grand Départ du mois »");
  await a.setInputFiles(".gd-adm [data-rt-gpx]", GPX); await sleep(800);
  await a.fill('[data-gd="rdv"]', "Citadelle, parking du Château"); await a.selectOption('[data-gd="jour"]', { index: 5 });
  await a.click(".gd-adm label:has([data-sup='balai'])");
  await a.click("[data-gd-create]"); await sleep(2500);
  const ev = (await db.query("select * from events")).rows, waves = (await db.query("select * from rides where event_id is not null order by heure")).rows;
  ok(ev.length === 1 && waves.length === 3, "Grand Départ créé avec 3 vagues");
  ok(waves.map(w => +w.allure).join() === "25,28,31" && waves.map(w => w.heure.slice(0, 5)).join() === "09:00,09:10,09:20" && waves.every(w => w.max === 49 && w.route && w.route.km === r.km && w.support.join() === "balai"),
     "vagues 25/28/31 km/h, départs 9 h 00 / 9 h 10 / 9 h 20, 49 places, parcours et voiture balai");
  await b.reload(); await sleep(3000); await hideIntro(b); await go(b, "accueil"); await sleep(500);
  ok(await b.evaluate(() => { const c = document.querySelector(".gd-card"); return !!c && c.querySelectorAll(".gd-wave").length === 3 && !!c.querySelector(".rt-map"); }), "accueil : carte du Grand Départ avec ses 3 vagues et le parcours");
  await b.click(".gd-card [data-gd-join] >> nth=1"); await sleep(2500);
  ok((await db.query("select count(*)::int n from ride_members where ride_id=$1 and user_id=$2", [waves[1].id, ids.Sophie])).rows[0].n === 1, "Sophie s'inscrit dans la vague 28 km/h");
  const cheat = await b.evaluate(async id => (await SG_LV.sb.from("rides").update({ max: 200 }).eq("id", id)).error ? "refusé" : "ok", waves[1].id);
  ok((await db.query("select max from rides where id=$1", [waves[1].id])).rows[0].max === 49, "une vague ne dépasse jamais 49 places");
  const e2 = await b.evaluate(async evid => (await SG_LV.sb.from("rides").insert({ sport: "velo", leader: SG_LV.S.uid, event_id: evid, lieu: "namur", jour: new Date(Date.now() + 864e5).toISOString().slice(0, 10), heure: "09:00", duree: 2, allure: 27, max: 8 })).error ? "refusé" : "accepté", ev[0].id);
  ok(e2 === "refusé", "seule l'équipe crée des vagues de Grand Départ");
  await go(a, "accueil"); await go(a, "admin"); await sleep(1500); await go(a, "accueil"); await go(a, "admin"); await sleep(500);
  await a.selectOption(`[data-gd-lead-sel="${waves[1].id}"]`, ids.Sophie); await a.click(`[data-gd-lead="${waves[1].id}"]`); await sleep(1500);
  ok((await db.query("select leader from rides where id=$1", [waves[1].id])).rows[0].leader === ids.Sophie, "Sophie nommée chef de file de la vague 28 km/h");
  const steal = await b.evaluate(async id => (await SG_LV.sb.rpc("sg_wave_leader", { p_ride: id, p_user: SG_LV.S.uid })).error ? "refusé" : "ok", waves[0].id);
  ok(steal === "refusé", "un membre ne peut pas se nommer chef de file lui-même");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
