// Premier jour d'un nouveau venu (audit du 16/12/2026) : pas de calendrier vide, et le meilleur créneau de la semaine
// autour de sa région (3 personnes au moins, jamais qui). Site construit en mode test avec SG_LIVE_URL.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const BASE = "http://localhost:8787/";
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  const noIntro = () => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.goto(BASE); await sleep(1500); await noIntro();
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Nina"); await p.fill("#a-last", "Test"); await p.fill("#a-email", "nina.neuve@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await noIntro();
  const W = await p.evaluate(() => WEEK);
  // 1) Nouveau venu sans favori ni sortie : une ligne utile au lieu d'un calendrier vide, et aucun chiffre (personne n'est dispo)
  ok(!!(await p.$("#sg-cal.sg-cal-empty")) && !(await p.$("#sg-cal [data-cal-day]")), "calendrier vide remplacé par une seule ligne");
  ok(/favoris/.test(await p.$eval("#sg-cal", e => e.innerText)) && !!(await p.$('#sg-cal a[href="#cyclos"]')), "la ligne envoie vers « Chercher des membres »");
  ok(!(await p.$("#sg-hq-crowd")), "personne n'est dispo : pas de ligne de comptage");
  // 2) Deux personnes dispos samedi matin : toujours rien (seuil de 3)
  await db.query(`insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
    (gen_random_uuid(),'pj1@t.be','{"prenom":"Rémi"}',now()),(gen_random_uuid(),'pj2@t.be','{"prenom":"Sarah"}',now()),(gen_random_uuid(),'pj3@t.be','{"prenom":"Tom"}',now())`);
  const id = async e => (await db.query("select id from auth.users where email = $1", [e])).rows[0].id;
  const [a, b, c] = [await id("pj1@t.be"), await id("pj2@t.be"), await id("pj3@t.be")];
  const sat = W[5];
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values ($1,'velo',$3,0,'tournai',50.6056,3.3889,27),($2,'velo',$3,0,'tournai',50.61,3.39,28)", [a, b, sat]);
  await p.reload(); await sleep(2500); await noIntro();
  ok(!(await p.$("#sg-hq-crowd")), "2 personnes : pas de ligne (seuil de 3)");
  // 3) Trois personnes : la ligne apparaît, sans nom, et le bouton remplit la question
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values ($1,'velo',$2,0,'tournai',50.60,3.40,26)", [c, sat]);
  await p.reload(); await sleep(2500); await noIntro();
  const t = (await p.$("#sg-hq-crowd")) ? await p.$eval("#sg-hq-crowd", e => e.innerText) : "";
  ok(/3 cyclos ont donné leurs dispos pour [a-z]+ matin autour de Tournai/.test(t), "ligne affichée : " + t.replace(/\n/g, " "));
  ok(!/Rémi|Sarah|Tom/.test(t), "aucun nom dans la ligne");
  await p.click("[data-hq-crowd]"); await sleep(300);
  ok(await p.$eval("#hq-day", e => e.value) === sat && await p.$eval("#hq-time", e => e.value) === "09:00", "« Choisir ce moment » remplit le jour et l'heure de la question");
  // 4) Traduit
  for (const [l, re] of [["nl", /3 fietsers gaven/], ["en", /3 riders are free/], ["de", /3 Radfahrer haben/]]) {
    await p.evaluate(x => { if (typeof setLang === "function") setLang(x); else { LANG = x; rerender(); } }, l); await sleep(600);
    ok(re.test(await p.$eval("#sg-hq-crowd", e => e.innerText)), "ligne traduite (" + l + ")");
  }
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
