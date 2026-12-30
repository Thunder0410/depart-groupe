// Pages légales, polices locales, inscription (18 ans, conditions) et injection de code (XSS) via les données des membres.
const { chromium, next, town } = require("./aide.js");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const X = n => `<img src=x onerror="window.__x=(window.__x||'')+'${n}'">`;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const hosts = new Set(); p.on("request", r => hosts.add(new URL(r.url()).host));
  p.on("dialog", d => d.dismiss());
  await p.goto(BASE); await sleep(1200);
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  // 1. Pages légales
  for (const lang of ["fr", "nl"]) {
    await p.evaluate(l => { LANG = l; }, lang);
    for (const k of ["legal", "terms", "sales", "privacy", "cookies", "a11y", "contact"]) {
      await p.evaluate(k => SG_LEGAL(k), k); await sleep(150);
      const t = await p.evaluate(() => document.querySelector("#sglegal .sgl-body").innerText);
      ok(t.length > 400 && !/\{\{|undefined|null\b/.test(t), `${lang} page ${k} complète (${t.length} car.)`);
    }
  }
  await p.evaluate(() => { LANG = "fr"; SG_LEGAL("terms"); }); await sleep(150);
  await p.click('#sglegal .sgl-body a[data-legal="privacy"]'); await sleep(150);
  ok((await p.evaluate(() => document.getElementById("sgl-t").textContent)).includes("confidentialité"), "lien interne CGU → confidentialité");
  ok((await p.evaluate(() => document.querySelectorAll("#sgfoot [data-legal]").length)) === 8, "8 liens dans le pied de page");
  ok((await p.evaluate(() => I18N.fr.verified)).includes("identifié"), "badge « Club identifié »");
  // 2. Polices et ressources : aucune requête vers Google
  ok(![...hosts].some(h => /google|gstatic/.test(h)), "aucune requête vers Google (" + [...hosts].join(", ") + ")");
  ok(await p.evaluate(() => document.fonts.check("16px 'Space Grotesk'") || [...document.fonts].some(f => f.status === "loaded")), "polices locales chargées");
  // 3. Inscription : 18 ans et conditions obligatoires, même avec Strava
  await p.evaluate(() => { document.getElementById("sglegal").hidden = true; SG_SIGNUP(1); }); await sleep(200);
  ok(await p.evaluate(() => { const e = document.querySelector("#sglegal"); return !e.querySelector("input[type=checkbox]") && !!e.querySelector('[data-legal="terms"]') && !!e.querySelector('[data-legal="privacy"]'); }), "première étape : aucune case, liens vers les conditions et la politique");
  await p.fill("#a-first", "Alice");
  if (await p.$("#sglegal [data-strava]")) { // bouton absent en mode test (Strava arrive plus tard)
    await p.click("#sglegal [data-strava]"); await sleep(200);
    ok(await p.evaluate(() => SG_STEP === 1 && !document.querySelector("#sglegal .sga-err").hidden), "Strava refusé sans adresse ni mot de passe");
  }
  await next(p); await sleep(200);
  ok(await p.evaluate(() => SG_STEP === 1 && !document.querySelector("#sglegal .sga-err").hidden), "inscription refusée sans adresse ni mot de passe");
  await p.fill("#a-last", "Durand"); await p.fill("#a-email", "alice@test.be"); await p.fill("#a-pwd", "motdepasse123");

  await next(p); await sleep(200);
  await town(p, "a-region", "tournai");
  await next(p); await sleep(200);
  await p.click("#sglegal [data-next]", { force: true }); await sleep(600);
  ok(await p.evaluate(() => { const a = document.querySelector("#a-age"); return !!a && !a.checked && /18 ans ou plus/.test(a.closest("label").textContent) && /Coche la case ci-dessus pour continuer/.test(document.querySelector("#sglegal").textContent); }) && (await db.query("select count(*)::int n from auth.users where email = 'alice@test.be'")).rows[0].n === 0, "sans la case « 18 ans ou plus » : aucun compte créé");
  await next(p); await sleep(2500);
  const acc = (await db.query("select f.settings->'accept' as a from private_profiles f")).rows[0];
  ok(acc && acc.a && acc.a.adult === true && acc.a.terms, "preuve d'acceptation enregistrée " + JSON.stringify(acc && acc.a));
  // 4. XSS : données piégées insérées directement (comme le ferait un attaquant via l'API)
  const alice = (await db.query("select id from auth.users where email='alice@test.be'")).rows[0].id;
  const carol = "33333333-3333-3333-3333-333333333333";
  await db.query("insert into auth.users (id,email,raw_user_meta_data) values ($1,'c@t.be',$2)", [carol, { prenom: "Carol", nom: "Zed", sports: ["velo"], region: "tournai" }]);
  await db.query("update profiles set prenom=$2 where id=$1", [carol, `<img src=x onerror=__x+='P'>`]);
  const c = await db.connect(); await c.query("begin"); await c.query("select set_config('request.jwt.claim.sub',$1,true)", [carol]);
  const r = (await c.query(`insert into rides (sport,leader,nom,lieu,rdv,adr,jour,heure,duree,allure,max,org) values ('velo',$1,$2,'tournai',$3,$4,current_date+1,'09:00',2,25,10,$5) returning id`,
    [carol, X("N").slice(0, 80), X("R"), X("A"), { name: X("O"), verified: false }])).rows[0].id;
  await c.query("commit"); c.release();
  await db.query("insert into ride_members (ride_id,user_id) values ($1,$2) on conflict do nothing", [r, alice]);
  await db.query("insert into messages (ride_id,user_id,body) values ($1,$2,$3)", [r, carol, X("M")]);
  await db.query("insert into rdv_spots (sport,ville,spot,wd,h,approved,author) values ('velo',$1,$2,0,'09:00',true,$3)", [X("V").slice(0, 60), X("S"), carol]);
  await p.reload(); await sleep(2500);
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  for (const h of ["accueil", "groupes", "groupe-" + r, "mes-sorties", "rdv", "defis", "cyclos", "semaine", "confiance"]) { await p.evaluate(h => { location.hash = h; }, h); await sleep(800); }
  await p.evaluate(h => { location.hash = h; }, "groupe-" + r); await sleep(800);
  const links = await p.$$eval("a[href^='#membre-']", as => as.map(a => a.getAttribute("href")));
  for (const l of links.slice(0, 4)) { await p.evaluate(h => { location.hash = h; }, l); await sleep(600); }
  ok((await p.evaluate(() => document.body.innerText)).includes("onerror"), "données piégées affichées comme du texte");
  ok(!(await p.evaluate(() => window.__x)), "aucun code injecté exécuté (" + (await p.evaluate(() => window.__x || "rien")) + ")");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
