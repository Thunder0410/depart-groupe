// Fiches ouvertes à tous, recherche d'amis, chiffres sûrs et calendrier des favoris en mode test (vrais comptes, faux Supabase) :
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py (copie du site), base remise à zéro, node server.js <site> 8787,
//   puis node e2e-fiches-live.js
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function member(browser, prenom, email) {
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
const go = async (p, h) => { await p.evaluate(() => { location.hash = "semaine"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
const iso = d => new Date(Date.now() + d * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
(async () => {
  await db.query(`update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot'`);
  const browser = await chromium.launch();
  const a = await member(browser, "Anne", "anne.fiche@test.be"), b = await member(browser, "Bruno", "bruno.fiche@test.be"), c = await member(browser, "Chloe", "chloe.fiche@test.be");

  // Recherche d'amis : Anne trouve Bruno, l'ajoute en favori, ouvre sa fiche
  await go(a, "cyclos");
  await a.fill("#sg-mb-q", "bru"); await a.click("#sg-mb-form button"); await sleep(1500);
  let names = await a.$$eval("#sg-mb .sg-mb-row .mlink", x => x.map(e => e.textContent));
  ok(names.length === 1 && /^Bruno/.test(names[0]), "Anne cherche « bru » : " + names.join(", "));
  await a.click("#sg-mb [data-fav]"); await sleep(1500);
  ok((await db.query("select 1 from public.lists where owner = $1 and target = $2 and kind = 'fav'", [a.uid, b.uid])).rowCount === 1, "★ depuis la recherche : favori enregistré dans la base");
  await a.click("#sg-mb a.mlink"); await sleep(1800);
  ok(await a.evaluate(() => /^#membre-bruno/.test(location.hash) && /Bruno/.test(document.querySelector("#main h1").textContent)), "la fiche de Bruno s'ouvre pour un membre qui n'est pas admin");
  const facts = await a.$$eval("#main .mp-facts b", x => x.map(e => e.textContent));
  ok(facts.length === 4 && facts.slice(1).every(v => v === "0"), "fiche : groupes rejoints, créés, partenaires = 0 pour un compte neuf (" + facts.join(", ") + ")");

  // Chloé refuse d'apparaître dans la recherche
  await c.evaluate(() => SG_PROFILE()); await sleep(500);
  ok(await c.evaluate(() => document.querySelector("#p-findable") && document.querySelector("#p-findable").checked), "profil : « Les membres peuvent me trouver » coché par défaut");
  await c.evaluate(() => { const a = SG_LOAD(); a.findable = false; SG_STORE(a); }); await sleep(1200);
  ok((await db.query("select settings->>'findable' as f from public.private_profiles where id = $1", [c.uid])).rows[0].f === "false", "réglage enregistré (findable = false)");
  await go(a, "cyclos"); await a.fill("#sg-mb-q", "chl"); await a.click("#sg-mb-form button"); await sleep(1500);
  ok(/Personne trouvé/.test(await a.$eval("#sg-mb", m => m.innerText)), "Anne ne trouve plus Chloé");

  // Chiffres sûrs : une sortie terminée, menée par Bruno, avec Anne
  await db.query("set session_replication_role = replica");
  const r = await db.query("insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,nom) values ('velo',$1,'tournai',$2,'09:00',2,26,10,'Sortie passée') returning id", [b.uid, iso(-2)]);
  await db.query("insert into public.ride_members(ride_id,user_id) values ($1,$2),($1,$3)", [r.rows[0].id, b.uid, a.uid]);
  await db.query("set session_replication_role = origin");
  await a.reload(); await sleep(3000); await hide(a);
  await go(a, "membre-bruno-t"); await sleep(1500);
  const f2 = await a.$$eval("#main .mp-facts b", x => x.map(e => e.textContent));
  ok(f2[1] === "0" && f2[2] === "1" && f2[3] === "1", "fiche de Bruno : 0 rejoint, 1 créé, 1 partenaire (" + f2.join(", ") + ")");
  ok(!/km ensemble|heures ensemble/.test(await a.$eval("#main", m => m.innerText)), "fiche : plus de km ni d'heures ensemble");
  await go(a, "mes-sorties");
  const tiles = await a.$$eval("#main .tiles .tile", x => x.slice(0, 3).map(e => e.innerText.replace(/\s+/g, " ")));
  ok(/^1 groupes rejoints/.test(tiles[0]) && /^0 groupes créés/.test(tiles[1]) && /^1 partenaires/.test(tiles[2]), "Mes sorties d'Anne : " + tiles.join(" · "));

  // Calendrier : Bruno lance un groupe dans 2 jours ; il devient ami d'Anne et partage une dispo dans 9 jours
  const day2 = iso(2), day9 = iso(9);
  await b.evaluate(d => SG_LV.sb.from("rides").insert({ sport: "velo", leader: SG_LV.S.uid, lieu: "tournai", jour: d, heure: "10:00", duree: 2, allure: 26, max: 8, nom: "Boucle de Bruno" }), day2);
  await b.evaluate(id => SG_LV.sb.from("lists").insert({ target: id, kind: "fav" }), a.uid);
  await b.evaluate(() => { const x = SG_LOAD(); x.agenda = 0; SG_STORE(x); }); await sleep(1000);
  await b.evaluate(d => SG_LV.sb.from("dispos").insert({ sport: "velo", jour: d, slot: 0, lieu: "tournai", lat: 50.6056, lng: 3.3878 }), day9);
  await a.reload(); await sleep(3500); await hide(a); await go(a, "accueil"); await sleep(1500);
  ok(await a.$("#sg-cal") !== null, "accueil d'Anne : calendrier des favoris");
  await a.click('#sg-cal [data-cal-day="' + day2 + '"]'); await sleep(200);
  ok(/Boucle de Bruno/.test(await a.$eval("#sg-cal .sg-cal-sel", m => m.innerText)) && /★ Bruno/.test(await a.$eval("#sg-cal .sg-cal-sel", m => m.innerText)), "jour + 2 : « Boucle de Bruno » avec ★ Bruno");
  await a.click('#sg-cal [data-cal-day="' + day9 + '"]'); await sleep(200);
  ok(/Bruno/.test(await a.$eval("#sg-cal .sg-cal-sel", m => m.innerText)) && /dispo/.test(await a.$eval("#sg-cal .sg-cal-sel", m => m.innerText)), "jour + 9 (2e semaine) : dispo partagée par Bruno (ami réciproque)");
  // Chloé (favori d'Anne, pas réciproque) partage aussi : Anne ne voit pas sa dispo
  await a.evaluate(id => SG_LV.sb.from("lists").insert({ target: id, kind: "fav" }), c.uid);
  await c.evaluate(() => { const x = SG_LOAD(); x.agenda = 0; SG_STORE(x); }); await sleep(800);
  await c.evaluate(d => SG_LV.sb.from("dispos").insert({ sport: "velo", jour: d, slot: 1, lieu: "tournai", lat: 50.6056, lng: 3.3878 }), day9);
  await a.reload(); await sleep(3500); await hide(a); await go(a, "accueil"); await sleep(1500);
  await a.click('#sg-cal [data-cal-day="' + day9 + '"]'); await sleep(200);
  ok(!/Chloe/.test(await a.$eval("#sg-cal .sg-cal-sel", m => m.innerText)), "favori à sens unique : la dispo de Chloé reste invisible");

  // Prénom sans initiale : il devient quand même un lien vers la fiche
  await db.query("update public.profiles set initiale = '' where id = $1", [c.uid]);
  await a.reload(); await sleep(3500); await hide(a);
  ok(await a.evaluate(() => MP_KEYOF("Chloe") === "Chloe "), "un membre sans initiale est reconnu (« Chloe » → sa fiche)");
  await go(a, "cyclos");
  ok(await a.evaluate(() => [...document.querySelectorAll("#main .member a.mlink")].some(x => x.textContent.trim() === "Chloe")), "page Mes amis : « Chloe » (sans initiale) est un lien");

  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})();
