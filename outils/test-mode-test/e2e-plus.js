// Attraits de Plus et partage : maillot personnalisé, carnet « Mon peloton », story de sortie, défi photo du mois.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
const IMG = path.join(os.tmpdir(), "sg-peloton.png");
fs.writeFileSync(IMG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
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
  await db.query("update profiles set is_admin = true where id = $1", [ids.Martin]);
  // Une sortie terminée il y a 2 h, Martin chef de file, Sophie présente
  await db.query("set session_replication_role = replica");
  const rid = (await db.query(`insert into rides(sport,leader,nom,lieu,lat,lng,jour,heure,duree,allure,max,deniv)
    values ('velo',$1,'Boucle du Condroz','namur',50.46,4.86,(now() at time zone 'Europe/Brussels' - interval '5 hours')::date,
            ((now() at time zone 'Europe/Brussels') - interval '5 hours')::time(0),3,27,10,850) returning id`, [ids.Martin])).rows[0].id;
  await db.query("insert into ride_members(ride_id,user_id) values ($1,$2),($1,$3)", [rid, ids.Martin, ids.Sophie]);
  await db.query("set session_replication_role = origin");
  // 1. Maillot
  await a.reload(); await sleep(2500); await hideIntro(a); await go(a, "plus");
  ok(await a.evaluate(() => !!document.querySelector(".sg-jer-ed") && document.querySelectorAll("[data-jer-m]").length === 6), "Plus : éditeur de maillot (6 motifs)");
  await a.evaluate(() => { const i = document.querySelector("[data-jer='a']"); i.value = "#c0392b"; i.dispatchEvent(new Event("input")); });
  await a.click("[data-jer-m='rayures']"); await a.click("[data-jer-save]"); await sleep(800);
  const j = (await db.query("select jersey from profiles where id=$1", [ids.Martin])).rows[0].jersey;
  ok(j && j.a === "#c0392b" && j.m === "rayures", "maillot enregistré : rouge à rayures");
  const bad = await a.evaluate(async () => (await SG_LV.sb.from("profiles").update({ jersey: { a: "red;<script>", b: "#fff", m: "x" } }).eq("id", SG_LV.S.uid)).error ? "refusé" : "accepté");
  ok(bad === "refusé", "un maillot mal formé est refusé par la base");
  await b.reload(); await sleep(2500); await hideIntro(b);
  await go(b, "membre-" + await b.evaluate(() => Object.keys(MP_SEEN).find(k => /^martin/i.test(k)) || "martin-m"));
  ok(await b.evaluate(() => { const s = document.querySelector("#main h1 .sg-jer svg"); return !!s && s.innerHTML.includes("#c0392b"); }), "Sophie voit le maillot rouge de Martin sur son profil");
  // 2. Carnet Mon peloton
  await go(a, "mes-sorties");
  const pel = await a.evaluate(() => (document.querySelector(".sg-peloton") || {}).textContent || "");
  ok(/Mon peloton/.test(pel) && /Sophie/.test(pel) && /1 sortie/.test(pel) && !/km/.test(pel), "carnet : Sophie, 1 sortie ensemble, plus de km estimés (08/12)");
  const sameMonth = (await db.query("select to_char(jour,'YYYY-MM') = to_char(now() at time zone 'Europe/Brussels','YYYY-MM') s from rides where id=$1", [rid])).rows[0].s;
  ok(/Namur/.test(pel) && (/Binôme du mois/.test(pel) === sameMonth), "carnet : commune de départ, binôme du mois " + (sameMonth ? "affiché" : "absent (sortie du mois passé)"));
  // 3. Story
  ok(await a.evaluate(() => !!document.querySelector("[data-story]")), "Mes sorties : « Ta story est prête » 1 h après la sortie");
  await a.click("[data-story]"); await sleep(1500);
  ok(await a.evaluate(() => { const c = document.querySelector(".sg-story-prev"); if (!c) return false; const d = c.getContext("2d").getImageData(135, 400, 1, 1).data; return d[3] === 255; }), "aperçu de la story dessiné (1080×1920 réduit)");
  ok(await a.evaluate(() => !document.querySelector("[data-story-ok]").checked), "apparaître sur les stories des autres : non par défaut");
  await a.check("[data-story-ok]"); await sleep(600);
  ok((await db.query("select story_ok from profiles where id=$1", [ids.Martin])).rows[0].story_ok === true, "choix « apparaître sur les stories » enregistré");
  await a.evaluate(() => { document.getElementById("sglegal").hidden = true; SG_PROFILE(); }); await sleep(500);
  ok(await a.evaluate(() => { const c = document.querySelector("[data-prof-story]"); return !!c && c.checked; }), "profil : la case « apparaître sur les stories » est là et cochée");
  await a.uncheck("[data-prof-story]"); await sleep(600);
  ok((await db.query("select story_ok from profiles where id=$1", [ids.Martin])).rows[0].story_ok === false, "consentement retiré depuis le profil en un clic");
  await a.evaluate(() => { document.getElementById("sglegal").hidden = true; location.hash = "mes-sorties"; }); await sleep(900);
  await a.click("[data-story]"); await sleep(1200);
  await a.setInputFiles("[data-story-photo]", IMG); await sleep(800);
  const [dl] = await Promise.all([a.waitForEvent("download", { timeout: 5000 }).catch(() => null), a.click("[data-story-save]")]);
  ok(dl && /story-sportsgroup\.jpg/.test(dl.suggestedFilename()), "image de la story enregistrée (" + (dl ? dl.suggestedFilename() : "rien") + ")");
  ok(await a.evaluate(async () => { const g = SG_LV.S.past[0]; return !!g; }), "la sortie est bien dans l'historique");
  await a.click("#sglegal .sgl-x");
  // Pas de story pour une sortie pas encore terminée depuis 1 h
  await db.query("update rides set heure = ((now() at time zone 'Europe/Brussels') - interval '3 hours 30 minutes')::time(0) where id=$1", [rid]).catch(() => {});
  // 4. Défi photo du mois
  await go(b, "defis"); await sleep(1500);
  ok(/Défi photo du mois/.test(await b.textContent("#main")), "Défis : section « Défi photo du mois »");
  await b.click(".sg-ct-form summary"); await b.setInputFiles("[data-ct-file]", IMG); await b.fill("[data-ct-cap]", "Sommet du Condroz");
  await b.click("[data-ct-send]"); await sleep(800);
  ok((await db.query("select count(*)::int n from photo_contest")).rows[0].n === 0, "sans l'accord des personnes photographiées, rien n'est envoyé");
  await b.check("[data-ct-consent]"); await b.click("[data-ct-send]"); await sleep(2000);
  let e = (await db.query("select * from photo_contest")).rows[0];
  ok(e && !e.approved && e.user_id === ids.Sophie && /^.{36}\/contest-/.test(e.path), "photo envoyée, en attente de vérification");
  const sneaky = await b.evaluate(async id => (await SG_LV.sb.from("photo_contest").update({ approved: true }).eq("id", id)).error ? "refusé" : "ok", e.id);
  ok(!(await db.query("select approved from photo_contest")).rows[0].approved, "Sophie ne peut pas valider sa propre photo (" + sneaky + ")");
  await go(a, "defis"); await sleep(1500);
  ok(!(await a.evaluate(() => !!document.querySelector(".sg-ct img"))), "photo invisible pour les autres avant vérification");
  await go(a, "admin"); await sleep(1800); await go(a, "accueil"); await go(a, "admin"); await sleep(600);
  ok(await a.evaluate(() => !!document.querySelector("[data-ct-ok]")), "Admin : photo à valider");
  await a.click("[data-ct-ok]"); await sleep(1500);
  ok((await db.query("select approved from photo_contest")).rows[0].approved, "photo validée");
  await go(a, "accueil"); await go(a, "defis"); await sleep(1800); await go(a, "accueil"); await go(a, "defis"); await sleep(400);
  ok(await a.evaluate(() => !!document.querySelector(".sg-ct img") && !!document.querySelector("[data-ct-vote]")), "Martin voit la photo et peut voter");
  await a.click("[data-ct-vote]"); await sleep(1500);
  ok((await db.query("select count(*)::int n from photo_votes")).rows[0].n === 1, "vote enregistré");
  const self = await b.evaluate(async id => (await SG_LV.sb.from("photo_votes").insert({ entry_id: id, user_id: SG_LV.S.uid, month: "2026-12" })).error ? "refusé" : "ok", e.id);
  ok(self === "refusé", "on ne vote pas pour sa propre photo");
  await go(a, "accueil"); await go(a, "admin"); await sleep(1800); await go(a, "accueil"); await go(a, "admin"); await sleep(400);
  await a.click("[data-ct-win]"); await sleep(1500);
  const cr = (await db.query("select weeks, reason from plus_credits where user_id=$1", [ids.Sophie])).rows;
  ok(cr.length === 1 && cr[0].weeks === 4 && cr[0].reason === "contest", "photo gagnante : 4 semaines de Plus pour Sophie");
  const again = await a.evaluate(async id => (await SG_LV.sb.rpc("sg_contest_win", { p_entry: id })).data, e.id);
  ok(again === false && (await db.query("select count(*)::int n from plus_credits")).rows[0].n === 1, "une seule gagnante par mois");
  const notAdmin = await b.evaluate(async id => (await SG_LV.sb.rpc("sg_contest_win", { p_entry: id })).error ? "refusé" : "ok", e.id);
  ok(notAdmin === "refusé", "seule l'équipe désigne la gagnante");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
