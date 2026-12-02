// Regrouper sans chef de file et appel aux chefs de file volontaires (02/12/2026).
// Site construit en mode test (valeur par défaut). Les deux leviers sont éteints par défaut : le test les allume dans la base.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const BASE = "http://localhost:8787/";
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const asUser = async (id, sql) => { const c = await db.connect(); try { await c.query("begin"); await c.query(`select set_config('request.jwt.claim.sub','${id}',true), set_config('request.jwt.claims','{"aal":"aal1"}',true)`);
  await c.query("set local role authenticated"); const r = await c.query(sql); await c.query("commit"); return r.rows; } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); } };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  const noIntro = () => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.goto(BASE); await sleep(1500); await noIntro();
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Vera"); await p.fill("#a-last", "Test"); await p.fill("#a-email", "vera.velo@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await noIntro();
  const vera = (await db.query("select id from auth.users where email = 'vera.velo@test.be'")).rows[0].id;
  const W = await p.evaluate(() => WEEK);
  const off = (await db.query("select value from app_settings where key = 'matching'")).rows[0].value;
  ok(off.auto_groups === false && off.leader_calls === false, "les deux leviers sont éteints par défaut");
  await db.query(`update app_settings set value = value || '{"auto_groups":true,"leader_calls":true}'::jsonb where key = 'matching'`);
  await db.query(`insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
    (gen_random_uuid(),'rv1@t.be','{"prenom":"Rémi"}',now()),(gen_random_uuid(),'rv2@t.be','{"prenom":"Sarah"}',now()),
    (gen_random_uuid(),'rv3@t.be','{"prenom":"Tom"}',now()),(gen_random_uuid(),'rv4@t.be','{"prenom":"Ugo"}',now())`);
  const id = async e => (await db.query("select id from auth.users where email = $1", [e])).rows[0].id;
  const [r1, r2, r3, r4] = [await id("rv1@t.be"), await id("rv2@t.be"), await id("rv3@t.be"), await id("rv4@t.be")];
  // 1) Vera et 2 autres dispos jeudi matin : « Je roule avec eux » forme un groupe sans chef de file
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values ($1,'velo',$4,0,'tournai',50.6056,3.3889,27),($2,'velo',$4,0,'tournai',50.61,3.39,28),($3,'velo',$4,0,'tournai',50.60,3.40,26)", [vera, r1, r2, W[4]]);
  await p.reload(); await sleep(2500); await noIntro(); await p.evaluate(() => { location.hash = "semaine"; }); await sleep(1500);
  const btn = `[data-form="${W[4]}|0"]`;
  ok(!!(await p.$(btn)), "Ma semaine : « Je roule avec eux » sur le créneau où 3 cyclos sont dispos");
  await p.click(btn); await sleep(3000);
  const g1 = (await db.query("select r.*, (select count(*)::int from ride_members m where m.ride_id = r.id) n from rides r where r.jour = $1 and r.sport = 'velo'", [W[4]])).rows;
  ok(g1.length === 1 && g1[0].open_start && g1[0].orphan_since && g1[0].n === 1, "groupe formé sans chef de file, Vera seule inscrite (les autres décident eux-mêmes)");
  ok(await p.evaluate(i => location.hash === "#groupe-" + i, g1[0] && g1[0].id), "Vera arrive sur la page du groupe");
  const txt = await p.evaluate(() => document.querySelector("#main").innerText);
  ok(/Groupe formé par le site, sans chef de file/.test(txt) && /Je veux être chef de file et proposer le parcours/.test(txt), "la page montre « Je veux être chef de file et proposer le parcours »");
  if (process.env.SHOTS) { await p.evaluate(() => document.querySelector("#main .ge-orphan").scrollIntoView({block:"center"})); await sleep(300); await p.screenshot({ path: process.env.SHOTS + "/regroupement-1-groupe-sans-chef.png" }); }
  // 2) Vera se propose
  await p.click("#main [data-ge-take]"); await sleep(2500);
  const g1b = (await db.query("select leader, orphan_since from rides where id = $1", [g1[0].id])).rows[0];
  ok(g1b.leader === vera && !g1b.orphan_since, "Vera devient chef de file");
  // 3) Un groupe se forme vendredi après-midi sans Vera : elle est prévenue et peut rejoindre en menant le groupe
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values ($1,'velo',$5,2,'tournai',50.6056,3.3889,27),($2,'velo',$5,2,'tournai',50.61,3.39,28),($3,'velo',$5,2,'tournai',50.60,3.40,26),($4,'velo',$5,2,'tournai',50.60,3.38,27)", [vera, r1, r2, r3, W[5]]);
  const v2 = (await asUser(r1, `select public.sg_form_open('velo','${W[5]}'::date,2::smallint) v`))[0].v;
  ok(v2.status === "opened", "Rémi forme un groupe vendredi après-midi");
  await p.reload(); await sleep(3000); await noIntro();
  const bell = await p.evaluate(() => SG_NITEMS().map(x => x.html).join(" | "));
  ok(/Un groupe se forme/.test(bell), "Vera reçoit la notification « Un groupe se forme… Tu roules avec eux ? »");
  await p.evaluate(i => { location.hash = "groupe-" + i; }, v2.ride); await sleep(1500);
  ok(await p.evaluate(() => /chef de file recherché|Je veux être chef de file/.test(document.querySelector("#main").innerText)), "la fiche montre qu'un chef de file est recherché");
  await p.click("#main [data-rg-joinlead]"); await sleep(3000);
  const g2 = (await db.query("select leader, orphan_since, (select count(*)::int from ride_members m where m.ride_id = r.id) n from rides r where id = $1", [v2.ride])).rows[0];
  ok(g2.leader === vera && !g2.orphan_since && g2.n === 2, "Vera rejoint le groupe et en devient chef de file en un clic");
  // 4) Appel aux chefs de file : Vera a déjà mené une sortie ; samedi soir, 3 cyclos dispos et aucun groupe
  await db.query("set session_replication_role = replica; insert into rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',$1,'tournai',current_date - 3,'09:00',2,27,8); set session_replication_role = origin;".replace("$1", `'${vera}'`));
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values ($1,'velo',$4,3,'tournai',50.6056,3.3889,27),($2,'velo',$4,3,'tournai',50.61,3.39,28),($3,'velo',$4,3,'tournai',50.60,3.40,26)", [vera, r3, r4, W[3]]);
  await p.evaluate(() => { location.hash = "semaine"; }); await p.reload(); await sleep(3500); await noIntro(); await sleep(500);
  if (process.env.SHOTS) { await p.evaluate(() => document.querySelector("#main .rg-call").scrollIntoView()); await p.screenshot({ path: process.env.SHOTS + "/regroupement-2-appel-chef-de-file.png" }); }
  ok(await p.evaluate(() => { const c = document.querySelector("#main .rg-call"); return !!c && /3 cyclos dispos sans groupe/.test(c.textContent); }), "Ma semaine : « Des cyclos attendent un chef de file » avec le nombre (3)");
  ok(await p.evaluate(() => /sans groupe\. Tu lances le groupe/.test(SG_NITEMS().map(x => x.html).join(" "))), "notification « N cyclos dispos… Tu lances le groupe ? »");
  await p.click("#main [data-rg-stop]"); await sleep(2000);
  const st = (await db.query("select settings->>'leadCall' v from private_profiles where id = $1", [vera])).rows[0].v;
  ok(st === "false" && !(await p.$("#main .rg-call")), "« Ne plus me proposer » : réglage enregistré, la carte disparaît");
  await p.evaluate(() => SG_PROFILE ? SG_PROFILE() : null).catch(() => {}); await sleep(500);
  const cb = await p.$("#p-leadcall");
  ok(!!cb && !(await cb.isChecked()), "Mon profil : la case « Me proposer de lancer un groupe » est décochée (remettable)");
  // 5) Espace admin : les leviers et le rapport par créneau
  await db.query(`set session_replication_role = replica; update profiles set is_admin = true where id = '${vera}'; set session_replication_role = origin;`);
  await p.reload(); await sleep(3000); await noIntro(); await p.evaluate(() => { location.hash = "admin"; }); await sleep(3000);
  ok(await p.evaluate(() => !!document.querySelector("#main .rg-adm [data-rg-on='auto_groups']") && /Sans groupe ÷ groupes/.test(document.querySelector("#main").innerText)), "Admin : leviers, seuils et rapport « sans groupe ÷ groupes »");
  await p.uncheck("#main [data-rg-on='auto_groups']"); await p.click("#main [data-rg-save]"); await sleep(1500);
  const mt = (await db.query("select value from app_settings where key = 'matching'")).rows[0].value;
  ok(mt.auto_groups === false && mt.leader_calls === true, "Admin : le levier se coupe sans remettre le site en ligne");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
