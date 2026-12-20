// Mode « test » (sports/flags.js) : les fonctions éteintes ne laissent aucune trace, la section « Bientôt » est là,
// l'admin rallume une fonction pour tout le monde. Site construit avec SG_MODE=test (valeur par défaut).
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const BASE = "http://localhost:8787/";
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const HIDDEN = ['a[href="#plus"]', 'a[href="#defis"]', 'a[href="#parrainer"]', 'a[href="#confiance"]', "a[data-member]", '[data-sport-go="course"]', '[data-sport-go="muscu"]', 'a[href$="rando/"]', ".refchip", ".plusb"];
async function signup(p, first, email) {
  await p.goto(BASE); await sleep(1500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", first); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
}
const traces = p => p.evaluate(sels => sels.filter(s => [...document.querySelectorAll(s)].some(e => e.checkVisibility())), HIDDEN);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  await signup(p, "Martin", "martin.flags@test.be");
  ok(await p.evaluate(() => SG_MODE === "test" && !SG_ON("plus") && !SG_ON("confiance") && SG_ON("inconnue")), "mode test : Plus et confiance éteints par défaut");
  for (const h of ["accueil", "mes-sorties", "publier", "semaine", "cyclos", "rdv"]) {
    await p.evaluate(h => { location.hash = h; }, h); await sleep(700);
    const t = await traces(p); ok(!t.length, `#${h} : aucune trace des fonctions éteintes ${t.join(" ")}`);
  }
  for (const h of ["plus", "defis", "parrainer", "confiance"]) {
    await p.evaluate(h => { location.hash = h; }, h); await sleep(600);
    ok(await p.evaluate(() => location.hash === "#accueil"), `#${h} renvoie à l'accueil`);
  }
  // Fiche membre ouverte à tous les membres connectés depuis le 08/12/2026 (drapeau « profil » allumé en mode test)
  await p.evaluate(() => { location.hash = "membre-moi"; }); await sleep(600);
  ok(await p.evaluate(() => location.hash === "#membre-moi" && !!document.querySelector("#main .mp-facts")), "#membre-moi : la fiche s'ouvre (chiffres sûrs)");
  await p.click("#sgm-btn"); await sleep(400);
  ok(await p.evaluate(() => { const s = document.getElementById("sgm-sheet"); return !!s && !s.querySelector('[data-sport-go="course"],[data-sport-go="natation"]') && !!s.querySelector('[data-sport-go="padel"]'); }), "menu : vélo et padel seulement");
  await p.click("#sgm-sheet .sgm-x, #sgm-btn").catch(() => {}); await sleep(200);
  await p.evaluate(() => { location.hash = "accueil"; }); await sleep(600);
  ok(await p.evaluate(() => { const s = document.querySelector("[data-sg-soon]"); return !!s && /Bientôt sur SportsGroup/.test(s.textContent) && !s.querySelector("a,button"); }), "accueil : section « Bientôt sur SportsGroup » sans bouton");
  await p.evaluate(() => { location.hash = "publier"; }); await sleep(700);
  ok(await p.evaluate(() => { const w = document.querySelector('input[name="where"]'), v = document.querySelector('input[name="vis"]'); return (!w || !w.checkVisibility()) && (!v || !v.checkVisibility()); }), "publier : ni « En virtuel » ni « Sur invitation »");
  // Sport gelé : la page ne montre qu'un message
  const q = await ctx.newPage(); await q.goto(BASE + "course/"); await sleep(1500);
  ok(await q.evaluate(() => !!document.querySelector(".sg-frozen") && !!document.querySelector('meta[name="robots"][content*="noindex"]')), "course à pied : page « bientôt », non indexée");
  await q.close();
  // L'admin rallume Plus pour tout le monde
  await db.query("update profiles set is_admin = true where id = (select id from auth.users where email = 'martin.flags@test.be')");
  await p.reload(); await sleep(2500); await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "admin"; }); await sleep(1000);
  ok(await p.evaluate(() => document.querySelectorAll("[data-sg-flag]").length >= 10), "admin : liste des fonctions du test");
  await p.click('[data-sg-flag="plus"]'); await sleep(1500);
  const v = (await db.query("select value from app_settings where key = 'features'")).rows[0].value;
  ok(v.plus && v.plus.on === true && /^\d{4}-\d\d-\d\d$/.test(v.plus.since), "admin : Plus rallumé et daté en base");
  // Avis des testeurs : en pause par défaut depuis le 20/12/2026, l'admin le rallume pour la suite du scénario
  ok(await p.evaluate(() => !SG_ON("avis") && !!document.querySelector('[data-sg-flag="avis"]:not(:checked)')), "admin : demande d'avis des testeurs en pause par défaut");
  await p.click('[data-sg-flag="avis"]'); await sleep(1500);
  ok((await db.query("select value from app_settings where key = 'features'")).rows[0].value.avis.on === true, "admin : demande d'avis rallumée en base");
  const p2 = await (await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block" })).newPage();
  await signup(p2, "Sophie", "sophie.flags@test.be");
  await p2.evaluate(() => { location.hash = "plus"; }); await sleep(800);
  ok(await p2.evaluate(() => location.hash === "#plus" && SG_ON("plus") && !SG_ON("competition")), "un autre membre voit Plus, la compétition reste éteinte");
  // Accueil à une seule question : un groupe de Martin le même jour, Sophie le trouve en une question
  const day = await p2.evaluate(() => WEEK[2]);
  { const c = await db.connect(); await c.query("set session_replication_role = replica");
    await c.query("insert into rides(sport,leader,lieu,nom,jour,heure,duree,allure,max) select 'velo',id,'tournai','Boucle du test',$1,'09:00',2,27,8 from auth.users where email = 'martin.flags@test.be'", [day]);
    await c.query("insert into ride_members(ride_id,user_id) select r.id, r.leader from rides r where r.nom = 'Boucle du test'");
    await c.query("set session_replication_role = origin"); c.release(); }
  await p2.reload(); await sleep(2500); await p2.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "accueil"; }); await sleep(800);
  ok(await p2.evaluate(() => !!document.querySelector("#sg-hq #hq-day") && !document.querySelector(".sg-hq-res")), "accueil : une seule question (jour, heure, lieu, allure), pas encore de liste");
  await p2.selectOption("#hq-day", day); await p2.fill("#hq-time", "09:00"); await p2.selectOption("#hq-from", "tournai");
  await p2.click("#sg-hq button[type=submit]"); await sleep(900);
  ok(await p2.evaluate(() => { const r = document.querySelector(".sg-hq-res"); return !!r && /Boucle du test/.test(r.textContent) && !r.querySelector(".sg-hq-lead"); }), "accueil : le groupe de Martin est proposé, sans « Lance ton groupe »");
  await sleep(9000);
  ok(await p2.evaluate(() => { const c = document.getElementById("sg-fr"); return !!c && /Première fois sur « Quand veux-tu rouler/.test(c.textContent) && c.querySelectorAll("[data-fr-s]").length === 5; }), "avis des testeurs : carte discrète à la découverte de l'accueil (1 à 5)");
  await p2.click('#sg-fr [data-fr-s="4"]'); await p2.fill("#sg-fr textarea", "Simple et rapide"); await p2.click("#sg-fr [data-fr-send]"); await sleep(1200);
  const fr = (await db.query("select feature, stage, score, comment from feature_ratings")).rows;
  ok(fr.length === 1 && fr[0].feature === "accueil" && fr[0].stage === "decouverte" && fr[0].score === 4 && fr[0].comment === "Simple et rapide" && !(await p2.$("#sg-fr")), "avis des testeurs : note enregistrée, carte fermée");
  await p2.selectOption("#hq-day", await p2.evaluate(() => WEEK[5])); await p2.click("#sg-hq button[type=submit]"); await sleep(900);
  ok(await p2.evaluate(() => !!document.querySelector(".sg-hq-res .sg-hq-lead [data-go=publier]")), "accueil : un autre jour, rien ne colle → « Lance ton propre groupe » en dernier recours");
  ok(await p2.evaluate(() => !!document.querySelector(".sg-hq-nudge [data-hq-prof]")), "accueil : rappel « pour qu'on te reconnaisse » (ni photo ni phrase)");
  // « Comment me reconnaître » : visible des seuls membres de la sortie
  await db.query("update private_profiles set settings = settings || '{\"look\":\"Maillot jaune, vélo bleu\"}' where id = (select id from auth.users where email = 'martin.flags@test.be')");
  const rid = (await db.query("select id from rides where nom = 'Boucle du test'")).rows[0].id;
  await p2.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  ok(await p2.evaluate(() => !document.querySelector(".sg-look")), "groupe : pas encore inscrite → « Comment me reconnaître » invisible");
  await db.query("insert into ride_members(ride_id,user_id) select $1, id from auth.users where email = 'sophie.flags@test.be'", [rid]);
  await p2.reload(); await sleep(2500); await p2.evaluate(id => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "groupe-" + id; }, rid); await sleep(1800);
  ok(await p2.evaluate(() => [...document.querySelectorAll(".sg-look")].some(e => /Maillot jaune/.test(e.textContent))), "groupe : inscrite → « Maillot jaune, vélo bleu » à côté de Martin");
  await p2.evaluate(() => SG_PROFILE()); await sleep(500);
  ok(await p2.evaluate(() => !!document.querySelector("#p-look") && document.querySelector("#p-look").maxLength === 80), "profil : champ « Comment me reconnaître » (80 caractères)");
  // Indicateurs du test : la demande de Sophie est enregistrée, sa présence au départ aussi, l'admin voit les chiffres par cercle
  const w = (await db.query("select count(*)::int n from ride_wishes where user_id = (select id from auth.users where email = 'sophie.flags@test.be')")).rows[0].n;
  ok(w >= 1, "accueil : la sortie voulue est enregistrée pour les indicateurs (" + w + ")");
  { const c = await db.connect(); await c.query("set session_replication_role = replica");
    await c.query("insert into rides(id,sport,leader,lieu,nom,jour,heure,duree,allure,max) select '9e000000-0000-0000-0000-000000000001','velo',id,'tournai','Sortie d''hier',current_date-1,'09:00',2,27,8 from auth.users where email = 'martin.flags@test.be'");
    await c.query("insert into ride_members(ride_id,user_id) select '9e000000-0000-0000-0000-000000000001', id from auth.users where email in ('martin.flags@test.be','sophie.flags@test.be')");
    await c.query("set session_replication_role = origin"); c.release(); }
  await p2.reload(); await sleep(2500); await p2.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "avis"; }); await sleep(1200);
  ok(await p2.evaluate(() => { const c = document.querySelector("#main .sg-pres input[data-pres]"); return !!c && c.checked && !!document.querySelector(".sg-pres-hint"); }), "avis : « Était là » coché par défaut, avec l'explication");
  await p2.click("#send-rates"); await sleep(2000);
  const pr = (await db.query("select present from ride_presence where ride_id = '9e000000-0000-0000-0000-000000000001'")).rows;
  ok(pr.length === 1 && pr[0].present === true, "avis : présence de Martin enregistrée");
  await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(() => { location.hash = "admin"; }); await sleep(2500);
  ok(await p.evaluate(() => { const k = document.querySelector(".adm-kpi"); return !!k && k.querySelectorAll("[data-kpi]").length === 2 && /48 h/.test(k.textContent) && k.querySelectorAll("tbody tr").length === 4; }), "admin : indicateurs du test par cercle (vélo / padel), 4 semaines");
  ok(await p.evaluate(() => /\(1\/2\)/.test(document.querySelector(".adm-kpi tbody tr:last-child").textContent)), "admin : 2 demandes de Sophie, 1 suivie d'un groupe le jour demandé en 48 h (1/2)");
  ok(await p.evaluate(() => { const f = document.querySelector(".adm-fr"); return !!f && /Quand veux-tu rouler/.test(f.textContent) && /4 \/ 5/.test(f.textContent) && /Simple et rapide/.test(f.textContent); }), "admin : avis des testeurs par cercle, sans nom");
  await p.click('.adm-kpi [data-kpi="padel"]'); await sleep(1500);
  ok(await p.evaluate(() => document.querySelector('.adm-kpi [data-kpi="padel"]').getAttribute("aria-selected") === "true"), "admin : onglet padel");
  await db.query("update app_settings set value = '{}' where key = 'features'");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
