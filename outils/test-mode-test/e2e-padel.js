// Padel : série (MD/WD/MX), niveau officiel 100 à 1000, points (Elo), fiche officielle facultative, niveau réellement joué (sert à la recherche).
const { chromium } = require("playwright");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/padel/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function person(browser, prenom, nom, email) {
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" })).newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p); return p;
}
(async () => {
  const browser = await chromium.launch();
  const a = await person(browser, "Piet", "Dydy", "piet@test.be");
  ok(await a.evaluate(() => !!document.querySelector("#main .pd-ask")), "accueil padel : « Indique ton classement padel »");
  await a.click("#main [data-pd-open]"); await sleep(400);
  ok(await a.evaluate(() => !!document.querySelector("#sglegal .pd-form") && document.querySelector(".pd-pts").hidden && !document.querySelector(".pd-url").hidden), "profil : formulaire de classement (pas classé : pas de points ; lien facultatif)");
  await a.selectOption('[data-pd="serie"]', "MD"); await a.selectOption('[data-pd="cat"]', "100"); await sleep(100);
  ok(await a.evaluate(() => !document.querySelector(".pd-pts").hidden && document.querySelector('[data-pd="play"]').value === "100"), "classé 100 : les points apparaissent, niveau joué prérempli");
  await a.fill('[data-pd="pts"]', "412"); await a.selectOption('[data-pd="play"]', "300");
  await a.fill('[data-pd="url"]', "https://www.facebook.com/piet"); await a.click("[data-pd-save]"); await sleep(400);
  ok(/pas une fiche officielle/.test(await a.textContent(".pd-err")), "lien qui n'est pas une fiche officielle : refusé");
  await a.fill('[data-pd="url"]', "https://app-padel.tppwb.be/Players/Detail/6076558"); await a.click("[data-pd-save]"); await sleep(1500);
  const r = (await db.query("select padel, cibles from profiles where prenom='Piet'")).rows[0];
  ok(r.padel && r.padel.serie === "MD" && r.padel.cat === "100" && r.padel.pts === "412" && r.padel.play === "300" && /6076558/.test(r.padel.url), "enregistré : MD 100 officiel, 412 points, fiche, joue en 300");
  ok(r.cibles && +r.cibles.padel === 25, "la recherche utilise le niveau joué (300)");
  ok(await a.evaluate(() => !document.querySelector("#main .pd-ask")), "la carte « Indique ton classement » disparaît");
  await a.evaluate(() => { location.hash = "publier"; }); await sleep(900);
  ok(await a.evaluate(() => /^300$/.test(document.querySelector("#o-allure").textContent.trim())), "Publier : le niveau s'affiche en 300 (pas P300)");
  // Niveau 1000 (au-dessus de 700, rare ; Martin, 09/12/2026) : en haut du curseur, 700 juste en dessous
  const top = await a.evaluate(async () => { const r = document.querySelector("#allure"), o = document.querySelector("#o-allure"),
    v = async x => { r.value = String(x); r.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(z => setTimeout(z, 150)); return o.textContent.trim(); };
    return [await v(r.max), await v(+r.max - 1)]; });
  ok(top[0] === "1000" && top[1] === "700", "curseur du niveau : 1000 tout en haut, puis 700 (" + top.join(", ") + ")");
  const k1000 = await a.evaluate(async () => (await SG_LV.sb.from("profiles").update({ padel: { serie: "MD", cat: "1000", play: "1000" } }).eq("id", SG_LV.S.uid)).error ? "refusé" : "accepté");
  ok(k1000 === "accepté", "la base accepte le niveau 1000");
  await a.evaluate(async () => SG_LV.sb.from("profiles").update({ padel: { serie: "MD", cat: "100", pts: "412", play: "300", url: "https://app-padel.tppwb.be/Players/Detail/6076558" } }).eq("id", SG_LV.S.uid));
  const bad = await a.evaluate(async () => (await SG_LV.sb.from("profiles").update({ padel: { cat: "200", play: "200", url: "javascript:alert(1)" } }).eq("id", SG_LV.S.uid)).error ? "refusé" : "accepté");
  ok(bad === "refusé", "la base refuse un lien de fiche invalide");
  // Une autre joueuse voit la catégorie jouée et la fiche officielle
  const b = await person(browser, "Sophie", "Leroy", "sophie.padel@test.be");
  await b.evaluate(() => { location.hash = "publier"; }); await sleep(600);
  const pid = (await db.query("select id from profiles where prenom='Piet'")).rows[0].id;
  await db.query("set session_replication_role = replica");
  const rid = (await db.query("insert into rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('padel',$1,'tournai',(now() at time zone 'Europe/Brussels')::date + 1,'18:00',1.5,25,4) returning id", [pid])).rows[0].id;
  await db.query("insert into ride_members(ride_id,user_id) values ($1,$2)", [rid, pid]);
  await db.query("set session_replication_role = origin");
  await b.reload(); await sleep(2500); await hideIntro(b);
  await b.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(900);
  ok(await b.evaluate(() => [...document.querySelectorAll("#main .pd-tag")].some(t => t.textContent === "MD 300")), "page de la partie : « MD 300 » à côté de Piet");
  ok(await b.evaluate(() => [...document.querySelectorAll("#main a.pd-sheet")].some(a => /tppwb/.test(a.href) && a.rel.includes("noopener"))), "page de la partie : lien vers la fiche officielle de Piet");
  const slug = await b.evaluate(() => Object.keys(MP_SEEN).find(k => /^piet/i.test(k)));
  await b.evaluate(s => { location.hash = "membre-" + s; }, slug); await sleep(900);
  const line = await b.evaluate(() => { const l = document.querySelector("#main .pd-member"); return l ? l.textContent + " | " + (l.querySelector("a") || {}).href : ""; });
  ok(/joue en 300/.test(line) && /MD 100 officiel/.test(line) && /412 pts/.test(line) && /app-padel\.tppwb\.be/.test(line), "profil de Piet : joue en 300 · MD 100 officiel · 412 pts · fiche officielle");
  const old = await b.evaluate(async () => (await SG_LV.sb.from("profiles").update({ padel: { cat: "P200", play: "P200" } }).eq("id", SG_LV.S.uid)).error ? "refusé" : "accepté");
  ok(old === "refusé", "la base refuse l'ancienne notation P200");
  const free = await b.evaluate(async () => (await SG_LV.sb.from("profiles").update({ padel: { cat: "200", play: "200" } }).eq("id", SG_LV.S.uid)).error ? "refusé" : "accepté");
  ok(free === "accepté", "classée sans lien vers la fiche : accepté (lien facultatif)");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
