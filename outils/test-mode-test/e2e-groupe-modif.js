// Modifier un groupe (libre tant que personne n'a rejoint, puis jusqu'à 24 h avant), chef de file qui se retire
// (reprise en un clic, « je maintiens », groupe proche proposé), retards annoncés et malus de confiance.
const { chromium } = require("playwright");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function user(browser, prenom, email){
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  p.on("dialog", d => d.accept());
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  return p;
}
const go = async (p, id) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(150); await p.evaluate(i => { location.hash = "groupe-" + i; }, id); await sleep(900); };
const main = p => p.evaluate(() => document.getElementById("main").textContent);
const fresh = async p => { await p.reload(); await sleep(2500); await hide(p); };
(async () => {
  const browser = await chromium.launch();
  const lea = await user(browser, "Léa", "lea.modif@test.be"), hugo = await user(browser, "Hugo", "hugo.modif@test.be");
  // A : dans 3 jours ; B : dans 2 h (moins de 24 h) ; C : un groupe proche le même jour que B (créé par Zoé)
  const ids = await lea.evaluate(async () => {
    const d3 = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    const f = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const s = f.format(new Date(Date.now() + 2 * 3600e3)); const jb = s.slice(0, 10), hb = s.slice(11, 16);
    const a = await SG_LV.sb.from("rides").insert({ sport: "velo", lieu: "namur", nom: "Boucle test", jour: d3, heure: "09:00", duree: 2, allure: 27, max: 6 }).select("id").single();
    const b = await SG_LV.sb.from("rides").insert({ sport: "velo", lieu: "namur", nom: "Sortie du jour", jour: jb, heure: hb, duree: 2, allure: 27, max: 6 }).select("id").single();
    return { a: a.data.id, b: b.data.id, jb, hb };
  });
  await fresh(lea); await go(lea, ids.a);
  ok(await lea.evaluate(() => { const b = document.querySelector("#main [data-ge-box]"); return !!b && /tout corriger/.test(b.textContent) && !b.querySelector('[data-ge="heure"]').disabled; }), "chef de file, personne n'a rejoint : « Modifier le groupe », tout est corrigeable");
  await lea.evaluate(() => { document.querySelector("#main [data-ge-box]").open = true; });
  await lea.fill('#main [data-ge="heure"]', "09:30"); await lea.click("#main [data-ge-save]"); await sleep(1500);
  let r = (await db.query("select heure::text, edited_at from rides where id = $1", [ids.a])).rows[0];
  ok(r.heure === "09:30:00" && !r.edited_at, "heure corrigée (09:30), sans marque « modifié » puisque personne n'avait rejoint");
  // Hugo rejoint A et B ; Zoé (base) rejoint B et crée C
  const hid = (await db.query("select id from profiles where prenom = 'Hugo'")).rows[0].id;
  await db.query("insert into ride_members(ride_id,user_id) values ($1,$3),($2,$3) on conflict do nothing", [ids.a, ids.b, hid]);
  await db.query("insert into auth.users(id,email) values (gen_random_uuid(),'zoe.modif@t.be')");
  await db.query("insert into profiles(id,prenom) select id,'Zoé' from auth.users where email='zoe.modif@t.be' on conflict do nothing");
  const zid = (await db.query("update profiles set prenom = 'Zoé' where id = (select id from auth.users where email='zoe.modif@t.be') returning id")).rows[0].id;
  await db.query("insert into ride_members(ride_id,user_id) values ($1,$2)", [ids.b, zid]);
  await db.query("set session_replication_role = replica");
  await db.query("insert into rides(sport,leader,lieu,nom,jour,heure,duree,allure,max) values ('velo',$1,'namur','Groupe proche',$2,$3::time + interval '30 minutes',2,27,8)", [zid, ids.jb, ids.hb]);
  await db.query("set session_replication_role = origin");
  await db.query("insert into ride_members(ride_id,user_id) select id,leader from rides where nom='Groupe proche'");
  await fresh(lea); await go(lea, ids.a);
  ok(await lea.evaluate(() => /ils verront ce qui a changé/.test(document.querySelector("#main [data-ge-box]").textContent)), "un membre a rejoint : corrections possibles jusqu'à 24 h avant, les membres seront prévenus");
  await lea.evaluate(() => { document.querySelector("#main [data-ge-box]").open = true; });
  await lea.fill('#main [data-ge="allure"]', "28"); await lea.click("#main [data-ge-save]"); await sleep(1800);
  r = (await db.query("select edited_at, edit_fields from rides where id = $1", [ids.a])).rows[0];
  const msg = (await db.query("select body from messages where ride_id = $1 order by id desc limit 1", [ids.a])).rows[0];
  ok(r.edited_at && r.edit_fields.join() === "allure" && msg && /Groupe modifié : allure/.test(msg.body), "allure corrigée : marquée « modifié » (allure) et message dans le chat du groupe");
  ok(await lea.evaluate(async id => { const x = await SG_LV.sb.from("rides").update({ cancelled: true }).eq("id", id); return !!x.error; }, ids.a), "base : un groupe rejoint ne s'annule pas (le chef de file doit se retirer)");
  await go(lea, ids.b);
  ok(await lea.evaluate(() => { const b = document.querySelector("#main [data-ge-box]"); return /Moins de 24 h/.test(b.textContent) && b.querySelector('[data-ge="heure"]').disabled && b.querySelector('[data-ge="jour"]').disabled && !b.querySelector('[data-ge="nom"]').disabled; }), "moins de 24 h : jour, heure, lieu, allure verrouillés (le nom reste corrigeable)");
  ok(await lea.evaluate(() => /Me retirer du groupe/.test(document.querySelector("#main [data-lv-cancel]").textContent)), "le bouton du chef de file devient « Me retirer du groupe »");
  // Retard annoncé
  ok(await lea.evaluate(() => document.querySelectorAll("#main [data-ge-late]").length === 4 && /2 premiers retards/.test(document.querySelector("#main .ge-late").textContent)), "dans les 3 h avant le départ : « Prévenir d'un retard » (+5, +10, +15, +30 min) et la règle");
  await lea.click('#main [data-ge-late="10"]'); await sleep(1800);
  r = (await db.query("select minutes from ride_late where ride_id = $1", [ids.b])).rows[0];
  const m2 = (await db.query("select body from messages where ride_id = $1 order by id desc limit 1", [ids.b])).rows[0];
  ok(r && r.minutes === 10 && /10 min de retard/.test(m2.body) && /arrives avec 10 min/.test(await main(lea)), "retard de 10 min enregistré, annoncé dans le chat, plus de boutons");
  // Le chef de file se retire à moins de 24 h
  await lea.click("#main [data-lv-cancel]"); await sleep(2200);
  r = (await db.query("select orphan_since, cancelled, leader from rides where id = $1", [ids.b])).rows[0];
  ok(r.orphan_since && !r.cancelled, "retrait du chef de file : le groupe reste ouvert, en attente d'un repreneur");
  let t = await lea.evaluate(async () => (await SG_LV.sb.rpc("sg_my_trust")).data);
  ok(t.lateLeave === 1 && t.score === 65, "moins de 24 h sans repreneur : -5 points (score " + t.score + ")");
  await lea.evaluate(() => { location.hash = "confiance"; }); await sleep(900);
  ok(/Ponctualité et engagements/.test(await main(lea)) && /sans repreneur : 1/.test(await main(lea)), "page Confiance : compteurs « retraits » et « retards » expliqués");
  // Côté Hugo
  await fresh(hugo);
  ok(await hugo.evaluate(() => SG_NITEMS().some(n => /s'est retiré/.test(n.html)) && SG_NITEMS().some(n => /a été modifié : allure/.test(n.html)) && SG_NITEMS().some(n => /arrive avec 10 min/.test(n.html))),
    "notifications de Hugo : chef de file parti, groupe modifié (allure), retard de Léa");
  await go(hugo, ids.a);
  ok(/Modifié par le chef de file .*: allure/.test(await main(hugo)), "fiche A : « Modifié par le chef de file … : allure »");
  await go(hugo, ids.b);
  ok(await hugo.evaluate(() => { const c = document.querySelector("#main .ge-orphan"); return !!c && !!c.querySelector("[data-ge-take]") && !!c.querySelector("[data-ge-keep]") && /Groupe proche/.test(c.textContent); }),
    "fiche B : « Je reprends le rôle », « Je maintiens / Je me retire » et le groupe proche proposé");
  await hugo.click("#main [data-ge-keep]"); await sleep(1800);
  ok((await db.query("select count(*)::int n from ride_keep where ride_id = $1", [ids.b])).rows[0].n === 1 && /1 maintient/.test(await main(hugo)), "« Je maintiens » enregistré (1 maintient)");
  await hugo.click("#main [data-ge-take]"); await sleep(2200);
  r = (await db.query("select leader, orphan_since from rides where id = $1", [ids.b])).rows[0];
  ok(r.leader === hid && !r.orphan_since && !!(await hugo.$("#main [data-ge-box]")), "Hugo reprend le rôle en un clic et peut gérer le groupe");
  t = await lea.evaluate(async () => (await SG_LV.sb.rpc("sg_my_trust")).data);
  ok(t.lateLeave === 0 && t.score === 70, "quelqu'un a repris : plus de malus pour Léa");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
