const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1200); await hideIntro(p);
  // Échec de l'e-mail de confirmation : message clair, réponses gardées
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Lou"); await p.fill("#a-email", "lou.mailfail@test.be"); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(800);
  const em = await p.textContent("#sglegal .sga-err");
  ok(/e-mail de confirmation n'est pas parti/.test(em) && !/Error sending/.test(em), "échec d'envoi de l'e-mail : message clair en français");
  ok(await p.evaluate(() => SG_STEP === 3 && SG_DRAFT.prenom === "Lou" && SG_DRAFT.email === "lou.mailfail@test.be"), "réponses de l'inscription gardées");
  await p.click("#sglegal .sgl-x"); await sleep(200);
  await p.evaluate(() => { SG_DRAFT = {}; SG_SIGNUP(1); }); await sleep(200);
  ok(await p.isVisible("#sglegal [data-google]") && !(await p.$("#sglegal [data-strava]")), "bouton Google à l'inscription (Strava masqué)");
  await p.click("#sglegal [data-google]"); await sleep(300);
  ok(/18|âge|ans/i.test(await p.textContent("#sglegal .sga-err")) && p.url() === BASE, "Google refusé sans la case 18 ans");
  await p.check("#a-age"); await p.check("#a-terms");
  await p.click("#sglegal [data-google]"); await sleep(3500); console.log("URL", p.url(), (await p.content()).slice(0,200)); await hideIntro(p);
  ok(await p.evaluate(() => !document.getElementById("sglegal").hidden && !!document.querySelector("#g-first")), "retour de Google : écran « Dernière étape »");
  ok(await p.evaluate(() => document.querySelector("#g-first").value === "Jeanne" && document.querySelector("#g-last").value === "Dupont" && document.querySelector("#a-age").checked && document.querySelector("#a-terms").checked), "prénom/nom repris de Google, cases déjà cochées gardées");
  ok(!p.url().includes("code="), "code retiré de l'adresse");
  await p.selectOption("#g-region", "tournai"); await p.click("#sglegal [data-g-done]"); await sleep(2500);
  let r = await db.query("select p.prenom, p.initiale, p.region, p.photo_path, f.nom, f.settings from profiles p join private_profiles f using(id)");
  const row = r.rows[0] || {};
  ok(row.prenom === "Jeanne" && row.initiale === "D." && row.region === "tournai" && row.nom === "Dupont" && !row.photo_path, "profil complété en base (sans photo Google)");
  ok(row.settings && row.settings.onboarded && row.settings.accept && row.settings.accept.adult && row.settings.accept.via === "google", "consentement 18 ans + conditions enregistré");
  ok(await p.evaluate(() => SG_LOGGED() && ME.prenom === "Jeanne" && document.getElementById("sglegal").hidden), "connectée comme Jeanne");
  await p.reload(); await sleep(2500);
  ok(await p.evaluate(() => !document.querySelector("#g-first")), "pas de nouvel écran au rechargement");
  // Connexion Google depuis l'écran de connexion (compte existant)
  const p2 = await (await browser.newContext({ serviceWorkers: "block" })).newPage(); p2.on("pageerror", e => errors.push("p2: " + e.message));
  await p2.goto(BASE); await sleep(1200); await hideIntro(p2);
  await p2.evaluate(() => SG_LOGIN()); await sleep(200);
  ok(await p2.isVisible("#sglegal [data-google]"), "bouton Google à la connexion");
  await p2.click("#sglegal [data-google]"); await sleep(3500);
  ok(await p2.evaluate(() => SG_LOGGED() && ME.prenom === "Jeanne" && !document.querySelector("#g-first")), "connexion Google sans écran supplémentaire");
  // Nouveau compte Google arrivé par l'écran de connexion : cases demandées ; fermer = déconnexion
  await db.query("update private_profiles set settings = '{}'::jsonb");
  await p2.reload(); await sleep(2500); await hideIntro(p2);
  ok(await p2.evaluate(() => !!document.querySelector("#g-first") && !document.querySelector("#a-age").checked), "compte sans consentement : cases à cocher demandées");
  await p2.click("#sglegal [data-g-done]"); await sleep(300);
  ok(/18|âge|ans/i.test(await p2.textContent("#sglegal .sga-err")), "impossible de finir sans la case 18 ans");
  await p2.click("#sglegal .sgl-x"); await sleep(1500);
  ok(await p2.evaluate(() => !SG_LOGGED()), "fermer l'écran = déconnexion");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
