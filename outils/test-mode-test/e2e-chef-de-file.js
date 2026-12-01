// Bonus chef de file : le formulaire « Publier » dit si le créneau manque de groupes (robinet offre/demande),
// l'admin règle les seuils, la tâche de nuit accorde la semaine de Plus et le membre la voit dans Plus.
const { chromium } = require("playwright");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
(async () => {
  const browser = await chromium.launch();
  const p = await (await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" })).newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Martin"); await p.fill("#a-last", "Martens"); await p.fill("#a-email", "martin@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p);
  const me = (await db.query("select id from profiles where prenom='Martin'")).rows[0].id;
  await db.query("update profiles set is_admin = true where id = $1", [me]);
  // Le formulaire, demain 9 h, avec 16 personnes dispo autour du lieu choisi
  await p.evaluate(() => { location.hash = "publier"; }); await sleep(800);
  const ctx = await p.evaluate(() => { const f = document.querySelector("#f"); const j = f.querySelector("#jour"); j.value = j.options[1].value; j.dispatchEvent(new Event("change", { bubbles: true }));
    const L = LIEUX[f.querySelector("#lieu").value]; return { jour: j.value, lieu: f.querySelector("#lieu").value, lat: L.lat, lng: L.lng, allure: +f.querySelector("#allure").value }; });
  await db.query("insert into auth.users(id,email) select gen_random_uuid(), 'd'||g||'@t.be' from generate_series(1,20) g");
  await db.query("insert into profiles(id,prenom) select id,'D' from auth.users where email like 'd%@t.be' on conflict do nothing");
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) select id,'velo',$1,0,$2,$3,$4,$5 from (select id from auth.users where email like 'd%@t.be' limit 16) u", [ctx.jour, ctx.lieu, ctx.lat + 0.01, ctx.lng, ctx.allure]);
  await p.fill("#f #heure", "09:00"); await p.dispatchEvent("#f #heure", "change"); await sleep(1500);
  let box = await p.evaluate(() => { const b = document.querySelector("#lv-lb"); return b && !b.hidden ? b.className + " | " + b.textContent : ""; });
  ok(/lv-lb-ok/.test(box) && /16 personnes dispo pour 1 groupe/.test(box), "16 dispo, aucun groupe : bonus annoncé (" + box.slice(0, 110) + "…)");
  // Trois groupes existent déjà : 16/4 = 4 => pas de bonus
  await db.query("set session_replication_role = replica");
  await db.query("insert into rides(sport,leader,lieu,lat,lng,jour,heure,duree,allure,max) select 'velo',id,$1,$2,$3,$4,'09:30',2,$5,10 from (select id from auth.users where email like 'd%@t.be' offset 16 limit 3) u", [ctx.lieu, ctx.lat, ctx.lng, ctx.jour, ctx.allure]);
  await db.query("set session_replication_role = origin");
  await p.fill("#f #heure", "09:15"); await p.dispatchEvent("#f #heure", "change"); await sleep(1500);
  box = await p.evaluate(() => document.querySelector("#lv-lb").className + " | " + document.querySelector("#lv-lb").textContent);
  ok(/lv-lb-no/.test(box), "16 dispo pour 4 groupes : pas de bonus (" + box.slice(0, 90) + "…)");
  // La moitié des dispos s'en vont : 6 pour 4 groupes => proposer de rejoindre un groupe existant
  await db.query("delete from dispos where user_id in (select user_id from dispos limit 10)");
  await p.fill("#f #heure", "09:05"); await p.dispatchEvent("#f #heure", "change"); await sleep(1500);
  box = await p.evaluate(() => document.querySelector("#lv-lb").className + " | " + document.querySelector("#lv-lb").innerHTML);
  ok(/lv-lb-join/.test(box) && /href="#groupes"/.test(box), "6 dispo pour 4 groupes : proposition de rejoindre un groupe existant");
  // Admin : le robinet se règle (bonus dès 1,5 par groupe)
  await p.reload(); await sleep(2500); await hideIntro(p);
  await p.evaluate(() => { location.hash = "admin"; }); await sleep(1000);
  ok(await p.evaluate(() => !!document.querySelector("[data-lb='ratio_bonus']") && document.querySelector("[data-lb='ratio_bonus']").value === "8"), "Admin : seuils affichés (bonus dès 8)");
  await p.fill("[data-lb='ratio_bonus']", "1.5"); await p.fill("[data-lb='ratio_join']", "1"); await p.click("[data-lb-save]"); await sleep(1000);
  let v = (await db.query("select value from app_settings where key='leader_bonus'")).rows[0].value;
  ok(v.ratio_bonus === 1.5 && v.ratio_join === 1 && v.cap_year === 12, "Admin : réglages enregistrés en base");
  await p.fill("[data-lb='ratio_join']", "9"); await p.click("[data-lb-save]"); await sleep(600);
  v = (await db.query("select value from app_settings where key='leader_bonus'")).rows[0].value;
  ok(v.ratio_join === 1, "Admin : un seuil incohérent est refusé");
  await p.evaluate(() => { location.hash = "publier"; }); await sleep(800);
  await p.evaluate(j => { const s = document.querySelector("#f #jour"); s.value = j; s.dispatchEvent(new Event("change", { bubbles: true })); }, ctx.jour);
  await p.fill("#f #heure", "09:00"); await p.dispatchEvent("#f #heure", "change"); await sleep(1500);
  box = await p.evaluate(() => document.querySelector("#lv-lb").className);
  ok(/lv-lb-ok/.test(box), "avec le nouveau seuil, 6 pour 4 groupes donne le bonus");
  // Un membre ordinaire ne peut pas toucher aux réglages
  await db.query("update profiles set is_admin = false where id = $1", [me]);
  const upd = await p.evaluate(async () => { const res = await SG_LV.sb.from("app_settings").update({ value: { ratio_bonus: 0 } }).eq("key", "leader_bonus"); return res.error ? "err" : "ok"; });
  v = (await db.query("select value from app_settings where key='leader_bonus'")).rows[0].value;
  ok(v.ratio_bonus === 1.5, "un membre non admin ne peut pas modifier le robinet (" + upd + ")");
  ok(await p.evaluate(async () => { const res = await SG_LV.sb.rpc("sg_award_leaders"); return !!res.error; }), "la remise des bonus ne peut pas être lancée depuis le site");
  // La semaine gagnée apparaît dans Plus
  await db.query("insert into plus_credits(user_id, weeks, reason) values ($1, 1, 'leader')", [me]);
  await p.reload(); await sleep(2500); await hideIntro(p);
  await p.evaluate(() => { location.hash = "plus"; }); await sleep(800);
  ok(/1 semaine de Plus gagnée/.test(await p.textContent("#main")), "Plus : « 1 semaine de Plus gagnée comme chef de file »");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
