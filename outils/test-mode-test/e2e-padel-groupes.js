// Padel : le site forme des parties de 4 de niveau proche depuis « Ma semaine » (docs/strategie-test.md, décision 3).
// Site construit en mode test (valeur par défaut). Pas de réservation de terrain.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const BASE = "http://localhost:8787/padel/";
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  await p.goto(BASE); await sleep(1500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Paula"); await p.fill("#a-last", "Test"); await p.fill("#a-email", "paula.padel@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  const day = await p.evaluate(() => WEEK[4]);
  // 3 autres joueurs de niveau proche dispos le même matin, à Tournai ; un 4e trop fort
  await db.query(`insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
    (gen_random_uuid(),'pj1@t.be','{"prenom":"Jules","levels":{"padel":2}}',now()),(gen_random_uuid(),'pj2@t.be','{"prenom":"Lina","levels":{"padel":3}}',now()),
    (gen_random_uuid(),'pj3@t.be','{"prenom":"Omar","levels":{"padel":1}}',now()),(gen_random_uuid(),'pj4@t.be','{"prenom":"Zoé","levels":{"padel":5}}',now())`);
  await db.query("insert into dispos(user_id,sport,jour,slot,lieu,lat,lng) select id,'padel',$1,0,'tournai',50.6056,3.3889 from auth.users where email in ('pj1@t.be','pj2@t.be','pj3@t.be','pj4@t.be','paula.padel@test.be')", [day]);
  await p.reload(); await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "semaine"; }); await sleep(1500);
  ok(await p.evaluate(() => { const h = document.querySelector(".sg-pd-how"); return !!h && /parties de 4/.test(h.textContent) && /réserve auprès du club/.test(h.textContent); }), "Ma semaine (padel) : explique la partie de 4, niveau proche, sans réservation");
  const btn = `[data-form="${day}|0"]`;
  ok(!!(await p.$(btn)), "Ma semaine : bouton pour former la partie sur le créneau du matin");
  await p.click(btn); await sleep(3000);
  const r = (await db.query("select r.id, r.max, r.sport, (select count(*)::int from ride_members m where m.ride_id = r.id) n from rides r where r.sport = 'padel' and r.jour = $1", [day])).rows;
  ok(r.length === 1 && r[0].max === 4 && r[0].n === 1, "partie de 4 ouverte, Paula seule inscrite (les autres rejoignent eux-mêmes)");
  ok(await p.evaluate(id => location.hash === "#groupe-" + id, r[0] && r[0].id), "Paula arrive sur la page de la partie");
  // Lina la voit en tête de ses propositions et la rejoint elle-même
  const lina = (await db.query("select id from auth.users where email = 'pj2@t.be'")).rows[0].id;
  await db.query("begin; select set_config('request.jwt.claim.sub',$1,true); select set_config('request.jwt.claims',$2,true); set local role authenticated; select public.sg_padel_match($3::date, 0::smallint); commit;".replace(/\$1/, `'${lina}'`).replace(/\$2/, `'{"aal":"aal1"}'`).replace(/\$3/, `'${day}'`));
  const n2 = (await db.query("select count(*)::int n from ride_members where ride_id = $1", [r[0].id])).rows[0].n;
  ok(n2 === 2, "Lina (niveau 3) rejoint la même partie");
  const zoe = (await db.query("select id from auth.users where email = 'pj4@t.be'")).rows[0].id;
  const z = (await db.query(`begin; select set_config('request.jwt.claim.sub','${zoe}',true); select set_config('request.jwt.claims','{"aal":"aal1"}',true); set local role authenticated; select public.sg_padel_match('${day}'::date, 0::smallint) v; commit;`));
  const zv = z.find(x => x.rows && x.rows[0] && x.rows[0].v).rows[0].v;
  ok(zv.status === "attente", "Zoé (niveau 5) n'est pas placée avec des niveaux 1 à 3");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
