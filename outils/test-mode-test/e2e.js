const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const FAKE = ["Sophie L.", "Pieter V.", "Jean-Luc", "Karim", "Antoine J.", "Céline", "Rapide_74", "Lucie", "Taintignies", "martin-7k2q", "2 418"];
const errors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
async function newPage(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(name + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(name + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1200);
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  return p;
}
async function go(p, h) { await p.evaluate(h => { location.hash = h; }, h); await sleep(500); }
async function text(p) { return p.evaluate(() => document.querySelector("#main").innerText); }
async function signup(p, prenom, nom, email) {
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  await p.click("#sglegal [data-next]"); await sleep(200);
  await p.selectOption("#a-region", "tournai");
  await p.click("#sglegal [data-next]"); await sleep(200);
  await p.click("#sglegal [data-next]"); await sleep(2500);
  await sleep(800); global.INTRO = await p.evaluate(() => !document.getElementById("intro").hidden); await p.evaluate(() => { document.getElementById("intro").hidden = true; });
}
(async () => {
  const browser = await chromium.launch();
  // 1. Visiteur
  const v = await newPage(browser, "visiteur");
  for (const h of ["accueil", "mes-sorties", "defis", "rdv", "semaine", "groupes", "cyclos", "confiance"]) {
    await go(v, h); const t = await text(v); const bad = FAKE.filter(f => t.includes(f));
    ok(!bad.length, `visiteur #${h} sans personne fictive ${bad.join(", ")}`);
  }
  ok((await v.evaluate(() => document.querySelector("#demo").textContent)).includes("test"), "bandeau « Phase de test »");
  // visiteur : écran « Connecte-toi » par-dessus tout (connexion obligatoire, e2e-connexion-obligatoire.js), rien ne peut être coché
  await go(v, "semaine"); await v.click("[data-slot]", { timeout: 1500 }).catch(() => {}); await sleep(300);
  ok(await v.evaluate(() => !!document.getElementById("sg-gate") && document.querySelector(".app").inert && dispos.size === 0), "visiteur : écran de connexion, aucun geste possible");
  // 2. Inscription A
  const a = await newPage(browser, "A");
  await signup(a, "Martin", "Martens", "martin@test.be");
  ok(await a.evaluate(() => SG_LOGGED() && ME.prenom === "Martin" && ME.init === "M."), "A inscrit et connecté");
  ok(global.INTRO, "présentation du site affichée juste après l'inscription");
  let r = await db.query("select p.prenom, p.initiale, p.region, f.nom from profiles p join private_profiles f using(id)");
  ok(r.rows.length === 1 && r.rows[0].nom === "Martens" && r.rows[0].region === "tournai", "profil A en base (nom privé séparé)");
  // 3. Publier
  await go(a, "publier"); await sleep(300);
  await a.evaluate(() => { const d = document.querySelector(".lv-more"); if (d) d.open = true; }); await a.fill("#ride-name", "Boucle test du dimanche");
  await a.click("#f button[type=submit]"); await sleep(400);
  ok(await a.evaluate(() => location.hash === "#publier"), "publication bloquée sans point de rendez-vous");
  await a.fill("#lv-rdv", "Parking de l'église de Rumes"); await a.evaluate(() => { SG_PINS.ride = {lat:50.553712, lng:3.304455}; });
  await a.click("#f button[type=submit]"); await sleep(2500);
  r = await db.query("select id, nom, rdv, leader from rides");
  ok(r.rows.length === 1 && r.rows[0].rdv.includes("Rumes"), "sortie en base avec le point de RDV");
  const rideId = r.rows[0].id;
  ok(await a.evaluate(id => location.hash === "#groupe-" + id, rideId), "fiche ouverte sur l'identifiant réel");
  ok((await text(a)).includes("Rumes"), "point de RDV affiché sur la fiche");
  // 4. Message
  await a.fill("#chat-txt", "Bonjour à tous"); await a.click("#chat button"); await sleep(2000);
  r = await db.query("select body from messages"); ok(r.rows.length === 1, "message de A en base");
  ok(((await text(a)).match(/Bonjour à tous/g) || []).length === 1, "message affiché une seule fois");
  // 5. B s'inscrit et rejoint
  const b = await newPage(browser, "B");
  await signup(b, "Sophie", "Leroy", "sophie@test.be");
  await go(b, "accueil"); await sleep(1500);
  ok((await text(b)).includes("Boucle test du dimanche"), "B voit la sortie de A sur l'accueil");
  await go(b, "groupe-" + rideId); await sleep(500);
  ok(!(await text(b)).includes("Bonjour à tous"), "B ne voit pas les messages avant de rejoindre");
  await b.click("#join"); await sleep(2500);
  r = await db.query("select count(*)::int n from ride_members where ride_id=$1", [rideId]); ok(r.rows[0].n === 2, "B inscrit à la sortie");
  ok((await text(b)).includes("Bonjour à tous"), "B voit les messages après avoir rejoint");
  await b.fill("#chat-txt", "Je serai là"); await b.click("#chat button"); await sleep(1500);
  // B met A en favori
  await b.click('[data-fav="Martin M."]'); await sleep(1500);
  r = await db.query("select kind from lists"); ok(r.rows.length === 1 && r.rows[0].kind === "fav", "favori de B en base");
  // A voit B
  await a.evaluate(() => SG_LV && 0); await a.reload(); await sleep(2500); await a.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await go(a, "groupe-" + rideId); await sleep(500);
  const ta = await text(a);
  ok(ta.includes("Sophie L.") && ta.includes("Je serai là"), "A voit Sophie L. et son message");
  // profil public de B vu par A
  await go(a, "membre-sophie-l"); await sleep(400);
  ok((await text(a)).includes("Sophie L."), "profil public de B");
  // 6. Ma semaine
  await go(a, "semaine"); await a.click('[data-slot$="|0"]'); await sleep(1500);
  r = await db.query("select count(*)::int n from dispos"); ok(r.rows[0].n === 1, "dispo de A en base");
  // 7. Sortie terminée -> avis
  await db.query("update rides set jour = current_date - 1");
  await b.reload(); await sleep(2500); await b.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  ok(await b.evaluate(() => !rated && PAST.membres.length === 1), "B doit évaluer la sortie passée");
  await go(b, "avis"); await sleep(300);
  await b.click('[data-rep="Martin M."]'); await sleep(200); await b.click('[data-crit="Martin M.|0"]'); await sleep(200);
  await b.click("#send-rates"); await sleep(2000);
  r = await db.query("select crits from reviews"); ok(r.rows.length === 1 && r.rows[0].crits.includes(0), "avis anonyme de B en base");
  await go(b, "mes-sorties"); const tm = await text(b);
  ok(!FAKE.some(f => tm.includes(f)), "mes sorties de B sans données fictives");
  // 8. Admin
  await db.query("update profiles set is_admin = true where prenom = 'Martin'");
  await a.reload(); await sleep(2500); await a.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await go(a, "admin"); await sleep(500);
  const tadm = await text(a); ok(tadm.includes("Tableau de bord") && /Membres/.test(tadm), "espace admin avec vrais chiffres");
  // 9. Photo de profil
  const okPhoto = await a.evaluate(async () => { const c = document.createElement("canvas"); c.width = c.height = 320; c.getContext("2d").fillRect(0, 0, 320, 320);
    const acc = SG_LOAD(); acc.photo = { src: c.toDataURL("image/jpeg", .8), vis: 0, consent: true }; SG_STORE(acc); await new Promise(r => setTimeout(r, 2000)); return true; });
  r = await db.query("select photo_path from profiles where prenom='Martin'"); ok(okPhoto && r.rows[0].photo_path, "photo envoyée dans le stockage privé");
  await b.reload(); await sleep(3000); await b.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  ok(await b.evaluate(() => Object.keys(SG_LV.S.photoUrl).length >= 1), "B reçoit l'adresse signée de la photo de A");
  // A change de photo : nouveau fichier, affiché tout de suite chez A, nouvelle adresse chez B
  const oldPath = (await db.query("select photo_path from profiles where prenom='Martin'")).rows[0].photo_path;
  const shown = await a.evaluate(async () => { const c = document.createElement("canvas"); c.width = c.height = 320; const g = c.getContext("2d"); g.fillStyle = "#f00"; g.fillRect(0, 0, 320, 320);
    const src = c.toDataURL("image/jpeg", .8), acc = SG_LOAD(); acc.photo = { src, vis: 0, consent: true }; SG_STORE(acc); await new Promise(r => setTimeout(r, 2500)); return SG_LV.S.photoUrl[SG_LV.S.uid] === src; });
  const newPath = (await db.query("select photo_path from profiles where prenom='Martin'")).rows[0].photo_path;
  ok(shown && newPath && newPath !== oldPath, "nouvelle photo enregistrée sous un nouveau nom et affichée tout de suite");
  await b.reload(); await sleep(3000); await b.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  ok(await b.evaluate(p => Object.values(SG_LV.S.photoPath).includes(p), newPath), "B reçoit la nouvelle photo de A");
  // 10. Paramètres et suppression de compte
  await b.evaluate(() => SG_PROFILE()); await sleep(300);
  await b.click("#sglegal [data-del]"); await b.click("#sglegal [data-del-yes]"); await sleep(2500);
  r = await db.query("select count(*)::int n from profiles"); ok(r.rows[0].n === 1, "compte de B supprimé avec ses données");
  ok(await b.evaluate(() => !SG_LOGGED()), "B déconnecté");
  // 11. Déconnexion / reconnexion A
  await a.evaluate(() => SG_PROFILE()); await sleep(300); await a.click("#sglegal [data-logout]"); await sleep(1500);
  ok(await a.evaluate(() => !SG_LOGGED()), "A déconnecté");
  await a.evaluate(() => SG_LOGIN()); await sleep(200); await a.fill("#l-email", "martin@test.be"); await a.fill("#l-pwd", "mauvais"); await a.click("#sglegal [data-go-login]"); await sleep(1000);
  ok((await a.evaluate(() => document.querySelector("#sglegal .sga-err").textContent)).includes("incorrect"), "mauvais mot de passe refusé");
  await a.fill("#l-pwd", "motdepasse123"); await a.click("#sglegal [data-go-login]"); await sleep(2500);
  ok(await a.evaluate(() => SG_LOGGED() && role === "admin"), "A reconnecté (admin)");
  await a.screenshot({ path: "a-final.png" });
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
