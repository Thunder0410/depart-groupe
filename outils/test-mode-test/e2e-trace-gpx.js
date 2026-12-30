// Tracé GPX d'une sortie : repères sur le tracé, profil chiffré, durée estimée, survol, carte des listes, parcours ajouté ou retiré après publication.
const { chromium, next, rdv } = require("./aide.js");
const fs = require("fs"), path = require("path"), os = require("os");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const SHOTS = path.join(__dirname, "captures-trace"); fs.mkdirSync(SHOTS, { recursive: true });
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
// Boucle de ~60 km autour de Namur avec deux bosses de 120 m
const GPX = path.join(os.tmpdir(), "boucle-trace.gpx"); let pts = "";
for (let i = 0; i <= 600; i++) { const t = i / 600 * 2 * Math.PI, lat = 50.46 + 0.085 * Math.sin(t), lon = 4.86 + 0.135 * (1 - Math.cos(t)), ele = 100 + 120 * Math.max(0, Math.sin(t * 2));
  pts += `<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"><ele>${ele.toFixed(1)}</ele></trkpt>`; }
fs.writeFileSync(GPX, `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Boucle de la Meuse</name><trkseg>${pts}</trkseg></trk></gpx>`);
async function person(browser, prenom, nom, email) {
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 2, serviceWorkers: "block" })).newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  p.on("dialog", d => d.accept());
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");

  for (let i = 0; i < 3; i++) { await next(p); await sleep(400); }
  await sleep(2500); await hideIntro(p); return p;
}
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await sleep(900); };
(async () => {
  const browser = await chromium.launch();
  const a = await person(browser, "Martin", "Martens", "martin@test.be");
  const b = await person(browser, "Sophie", "Leroy", "sophie@test.be");
  const ids = Object.fromEntries((await db.query("select prenom, id from profiles")).rows.map(r => [r.prenom, r.id]));
  // 1. Publier avec un .gpx : aperçu avec profil chiffré
  await go(a, "publier"); await a.click(".lv-more summary"); await sleep(200);
  await a.setInputFiles("[data-rt-gpx]", GPX); await sleep(800);
  ok(await a.evaluate(() => !!document.querySelector(".rt-box .rt-viz .rt-map.rt-click") && !!document.querySelector(".rt-box .rt-prof")), "aperçu du tracé et du profil dans le formulaire");
  await a.fill("#ride-name", "Boucle de la Meuse"); await rdv(a, "Pont de Jambes"); await a.evaluate(() => { SG_PINS.ride = { lat: 50.458, lng: 4.867 }; });
  await a.click("#f button[type=submit]"); await sleep(2500);
  const row = (await db.query("select * from rides where leader=$1", [ids.Martin])).rows[0];
  ok(row && row.route && row.route.pts.length > 50, "sortie enregistrée avec son tracé (" + (row && row.route ? row.route.pts.length : 0) + " points)");
  // 2. Page du groupe vue par Sophie
  await b.reload(); await sleep(2500); await hideIntro(b); await go(b, "groupe-" + row.id); await sleep(400);
  const g = await b.evaluate(() => { const c = document.querySelector("#main .rt-card"); return c && { t: c.textContent, km: c.querySelectorAll(".rt-km").length, start: !!c.querySelector(".rt-start"), end: !!c.querySelector(".rt-end"),
    arrows: c.querySelectorAll(".rt-map path[transform]").length, scale: !!c.querySelector(".rt-scale"), north: !!c.querySelector(".rt-north"), label: c.querySelector(".rt-map").getAttribute("aria-label") }; });
  ok(g && g.km >= 4 && g.start && !g.end && g.arrows === 3, "tracé : départ, bornes kilométriques (" + (g && g.km) + "), sens du parcours, boucle sans drapeau d'arrivée");
  ok(g && g.scale && g.north && /en boucle/.test(g.label), "échelle, nord et description du tracé pour les lecteurs d'écran");
  ok(g && /distance/.test(g.t) && /dénivelé \+/.test(g.t) && /point culminant/.test(g.t) && /\b220\b m/.test(g.t.replace(/\s/g, " ")), "résumé : distance, dénivelé +, point culminant 220 m");
  ok(g && /estimé à \d+ km\/h/.test(g.t) && /Plus longue montée : [5-9],\d km à [12],\d % de moyenne \(\+1[12]\d m\)/.test(g.t), "durée estimée à l'allure du groupe et plus longue montée (" + (g && (g.t.match(/Plus longue montée[^.]*/) || [""])[0]) + ")");
  ok(g && /Estimation selon l'allure du groupe et le dénivelé/.test(g.t), "heures de passage expliquées");
  const prof = await b.$("#main .rt-card .rt-prof"); await prof.evaluate(e => e.scrollIntoView({ block: "center" })); await sleep(200); const pb = await prof.boundingBox();
  await b.mouse.move(pb.x + pb.width * 0.5, pb.y + pb.height * 0.4); await sleep(200);
  const tip = await b.evaluate(() => ({ t: document.querySelector("#main .rt-tip").textContent, cx: +document.querySelector("#main .rt-hl").getAttribute("cx") }));
  ok(/^km [\d,]+ · \d+ m$/.test(tip.t) && tip.cx > 0, "survol du profil : km et altitude, le point suit sur le tracé (" + tip.t + ")");
  await (await b.$("#main .rt-card")).screenshot({ path: path.join(SHOTS, "1-fiche-parcours.png") });
  await b.mouse.move(5, 5); await sleep(150);
  ok(await b.evaluate(() => document.querySelector("#main .rt-tip").textContent === ""), "le repère disparaît quand on quitte le profil");
  // 3. Carte de la sortie dans les listes : mini-tracé, km et D+
  await go(b, "accueil"); await sleep(300);
  const chip = await b.evaluate(() => { const c = document.querySelector("#main .rt-chip"); return c && { t: c.textContent, mini: !!c.querySelector(".rt-mini") }; });
  ok(chip && chip.mini && /^\d+ km · \d+ m D\+$/.test(chip.t.trim()), "carte de la sortie : mini-tracé et « " + (chip && chip.t.trim()) + " »");
  const card = await b.$("#main .card.ride:has(.rt-chip)"); if (card) await card.screenshot({ path: path.join(SHOTS, "2-carte-liste.png") });
  // 4. Sortie sans parcours : le chef de file est invité à en ajouter un, après publication
  await go(a, "publier"); await a.evaluate(() => { document.querySelector(".lv-more").open = true; }); await sleep(200);
  await a.evaluate(() => { const j = document.querySelector("#jour"); const o = [...j.options || []]; if (o.length > 2) { j.value = o[2].value; j.dispatchEvent(new Event("change", { bubbles: true })); } });
  await a.fill("#ride-name", "Sortie sans tracé"); await rdv(a, "Gare de Namur"); await a.evaluate(() => { SG_PINS.ride = { lat: 50.469, lng: 4.862 }; });
  await a.click("#f button[type=submit]"); await sleep(2500);
  const r2 = (await db.query("select * from rides where leader=$1 and nom='Sortie sans tracé'", [ids.Martin])).rows[0];
  ok(r2 && !r2.route, "deuxième sortie publiée sans parcours");
  await go(a, "groupe-" + r2.id); await sleep(300);
  ok(await a.evaluate(() => !!document.querySelector("#main .rt-ask")), "chef de file : encart « Ajouter un parcours » sur sa sortie");
  await go(b, "groupe-" + r2.id); await sleep(300);
  ok(await b.evaluate(() => !document.querySelector("#main .rt-ask") && !document.querySelector("#main .rt-card")), "un autre membre ne voit pas l'encart");
  await a.click("[data-rt-ask]"); await sleep(300);
  ok(await a.evaluate(() => document.querySelector("[data-ge-box]").open && !!document.querySelector("[data-ge-box] .rt-box")), "le bouton ouvre « Modifier le groupe » sur le parcours");
  await a.setInputFiles("[data-ge-box] [data-rt-gpx]", GPX); await sleep(800);
  ok(await a.evaluate(() => !!document.querySelector("[data-ge-box] .rt-viz")), "aperçu du .gpx dans « Modifier le groupe »");
  await (await a.$("[data-ge-box]")).screenshot({ path: path.join(SHOTS, "3-modifier-parcours.png") });
  await a.click("[data-ge-save]"); await sleep(2500);
  let r3 = (await db.query("select route, deniv from rides where id=$1", [r2.id])).rows[0];
  ok(r3.route && r3.route.km > 50 && r3.deniv === r3.route.dplus, "parcours ajouté après publication (" + (r3.route && r3.route.km) + " km, D+ repris)");
  ok(await a.evaluate(() => !!document.querySelector("#main .rt-card .rt-viz") && !document.querySelector("#main .rt-ask")), "la fiche parcours remplace l'encart");
  ok(await a.evaluate(() => SG_LV.S.form.route == null), "le brouillon de « Publier » n'est pas touché");
  // 5. Retirer le parcours
  await a.evaluate(() => { document.querySelector("[data-ge-box]").open = true; }); await a.click("[data-ge-box] [data-rt-none]"); await sleep(200);
  await a.click("[data-ge-save]"); await sleep(2500);
  r3 = (await db.query("select route from rides where id=$1", [r2.id])).rows[0];
  ok(!r3.route, "parcours retiré");
  // 6. La base refuse toujours un tracé trop détaillé
  const e = await a.evaluate(async id => (await SG_LV.sb.from("rides").update({ route: { src: "gpx", km: 10, pts: Array.from({ length: 301 }, (_, i) => [50 + i / 1e4, 4, 100]) } }).eq("id", id)).error, r2.id);
  ok(!!e, "la base refuse un tracé de plus de 300 points");
  console.log(errors.length ? "ERREURS JS :\n" + errors.join("\n") : "ERREURS JS : aucune"); if (errors.length) process.exitCode = 1;
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
