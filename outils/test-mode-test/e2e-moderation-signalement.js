// Modération depuis le signalement (09/12/2026), le cas réel : le « Comment me reconnaître » obscène d'un chef de file
// apparaît dans « Le groupe » d'une sortie, pas sur sa fiche. Vérifie :
//  1. le témoin signale depuis la sortie ; l'admin voit dans « À modérer » le texte lui-même, échappé, et la sortie où il apparaît ;
//  2. « Effacer + bloquer 30 j » depuis le signalement : texte vidé, champ bloqué, signalement clos AVEC la décision ;
//  3. le témoin lit « l'équipe a pris une mesure » seulement parce qu'une mesure a été prise ;
//  4. plus de bouton « Traité » ; un ancien signalement clos sans décision se retrouve dans l'historique et se rouvre ;
//  5. « Clore : contenu déjà retiré » quand le texte n'est plus en ligne ; « Aucune action » demande confirmation ;
//  6. sur la page de la sortie, l'admin efface le texte sur place (« 🛡 Effacer ce texte »).
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
const SHOTS = process.env.SHOTS;
async function signup(browser, prenom, email) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1200, height: 900 } }); const p = await ctx.newPage();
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
const go = async (p, h) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(1200); };
const panel = p => p.evaluate(() => { const l = document.getElementById("sglegal"); return l && !l.hidden ? l.innerHTML : ""; });
const modq = p => p.evaluate(() => { const s = document.querySelector("#main .mod-q"); return s ? s.innerHTML : ""; });
const fresh = async a => { await a.evaluate(() => { SG_LV.S.modQAt = 0; }); await go(a, "admin"); await sleep(2000); await go(a, "admin"); await sleep(800); };
(async () => {
  const browser = await chromium.launch();
  const a = await signup(browser, "Martin", "martin.sig@test.be");
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = '" + a.uid + "'; commit;");
  const d = await signup(browser, "Dylan", "dylan.sig@test.be");
  const t = await signup(browser, "Temoin", "temoin.sig@test.be");
  // Dylan publie une sortie ; Martin et le témoin la rejoignent ; Dylan écrit un texte obscène (avec un piège HTML)
  const look = "J'ai un gros zizi <b>x</b>";
  const rid = await d.evaluate(async look => {
    const s = Object.assign({}, SG_LV.S.priv.settings || {}, { look }); let r = await SG_LV.sb.from("private_profiles").update({ settings: s }).eq("id", SG_LV.S.uid); if (r.error) throw r.error;
    const j = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    r = await SG_LV.sb.from("rides").insert({ sport: "velo", lieu: "namur", nom: "Sortie de Dylan", jour: j, heure: "08:30", duree: 1.5, allure: 35, max: 8 }).select("id").single(); if (r.error) throw r.error;
    return r.data.id; }, look);
  for (const p of [a, t]) { const e = await p.evaluate(async rid => { const r = await SG_LV.sb.from("ride_members").insert({ ride_id: rid, user_id: SG_LV.S.uid }); return r.error ? r.error.message : ""; }, rid); if (e) throw new Error(e); }
  // 1. Le témoin voit le texte dans « Le groupe » de la sortie et le signale depuis là
  await t.reload(); await sleep(3000); await hide(t); await go(t, "groupe-" + rid); await sleep(2000);
  ok(await t.evaluate(() => /gros zizi/.test((document.querySelector("#main .sg-look") || {}).textContent || "")), "sortie : le texte obscène apparaît dans « Le groupe »");
  const repErr = await t.evaluate(async ([uid, rid]) => { const r = await SG_LV.sb.from("reports").insert({ target: uid, item: "look", motif: "obscene", reason: "Vu dans le groupe de la sortie", ref: rid, status: "done", outcome: "action" }); return r.error ? r.error.message : ""; }, [d.uid, rid]);
  const r0 = (await db.query("select status, outcome, ref from public.reports where target = $1", [d.uid])).rows;
  ok(!repErr && r0.length === 1 && r0[0].status === "open" && r0[0].outcome === null && r0[0].ref === rid, "signalement enregistré ouvert, avec la sortie (le membre ne choisit pas la suite)");
  // 2. L'admin : le texte lui-même, échappé, la sortie où il apparaît, et les boutons d'action ; pas de « Traité »
  await a.reload(); await sleep(3000); await hide(a); await fresh(a);
  let q = await modq(a);
  ok(/gros zizi &lt;b&gt;x&lt;\/b&gt;/.test(q) && !/<b>x<\/b>/.test(q), "file : le texte signalé est affiché, comme du texte");
  ok(/Vu dans la sortie « Sortie de Dylan »/.test(q) && q.includes('href="#groupe-' + rid + '"'), "file : la sortie où il apparaît, avec un lien");
  ok(/Effacer \+ bloquer 30 j/.test(q) && /Aucune action/.test(q) && /Fiche complète/.test(q), "file : effacer (et bloquer), aucune action, fiche complète");
  ok(!(await a.evaluate(() => /Traité/.test(document.querySelector("#main").textContent.replace(/ancien bouton « Traité »/g, "")))), "plus aucun bouton « Traité »");
  if (SHOTS) await a.screenshot({ path: SHOTS + "/1-file-a-moderer.png", fullPage: false });
  // « Aucune action » demande une confirmation : refusée, rien ne change
  a.once("dialog", dl => dl.dismiss());
  await a.click('#main [data-mq-do$="|dismiss"]'); await sleep(800);
  ok((await db.query("select status from public.reports where target = $1", [d.uid])).rows[0].status === "open", "« Aucune action » sans confirmation : le signalement reste ouvert");
  // Effacer + bloquer 30 j, en un geste
  a.once("dialog", dl => dl.accept());
  await a.click('#main [data-mq-do*="|erase|look|"][data-mq-do$="|30"]'); await sleep(2500);
  const lk = (await db.query("select settings->>'look' as look from public.private_profiles where id = $1", [d.uid])).rows[0].look;
  const lock = (await db.query("select count(*)::int n from public.field_locks where user_id = $1 and field = 'look' and until > now() + interval '29 days'", [d.uid])).rows[0].n;
  const r1 = (await db.query("select status, outcome, decision_id, decided_by from public.reports where target = $1", [d.uid])).rows[0];
  ok(lk === null && lock === 1, "effacé et bloqué 30 jours depuis le signalement");
  ok(r1.status === "done" && r1.outcome === "action" && r1.decision_id && r1.decided_by === a.uid, "signalement clos avec la décision liée et l'admin qui l'a prise");
  q = await modq(a);
  ok(/Aucun signalement ouvert/.test(q), "file vidée");
  // 3. Le témoin : mesure prise (vrai cette fois)
  await t.reload(); await sleep(3000); await hide(t); await go(t, "accueil"); await sleep(1500);
  const tn = await t.evaluate(() => { const c = document.querySelector("#main .mod-rep"); return c ? c.textContent : ""; });
  ok(/l'équipe a pris une mesure/.test(tn) && !/Dylan|zizi/.test(tn), "témoin : « l'équipe a pris une mesure », sans détail");
  // Dylan voit les deux décisions (retrait + champ bloqué)
  await d.reload(); await sleep(3000); await hide(d); await go(d, "accueil"); await sleep(1500);
  const cards = await d.evaluate(() => [...document.querySelectorAll("#main .mod-dec")].map(c => c.textContent));
  ok(cards.length === 2 && cards.some(c => /a retiré ton texte/.test(c)) && cards.some(c => /ne peux plus modifier ton texte/.test(c)), "membre : retrait et champ bloqué annoncés, contestables");
  // 4. Ancien signalement clos par l'ancien bouton « Traité » (sans rien changer) : historique et réouverture
  { const c = await db.connect(); await c.query("begin"); await c.query("set local session_replication_role = replica");
    await c.query("insert into public.reports (reporter, target, item, motif, reason, status, decided_at, outcome) values ($1, $2, 'look', 'obscene', 'ancien signalement', 'done', now(), 'legacy')", [t.uid, d.uid]);
    await c.query("commit"); c.release(); }
  await fresh(a);
  await a.click("#main [data-mq-hist]"); await sleep(2000);
  q = await modq(a);
  ok(/Historique des signalements/.test(q) && /clos sans décision \(ancien bouton « Traité »\)/.test(q) && /mesure prise : Effacé/.test(q) && /par Martin T\./.test(q), "historique : chaque signalement avec sa suite et qui l'a décidée");
  if (SHOTS) await a.screenshot({ path: SHOTS + "/2-historique.png", fullPage: false });
  const leg = (await db.query("select id from public.reports where outcome = 'legacy'")).rows[0].id;
  a.once("dialog", dl => dl.accept());
  await a.click('#main [data-mq-reopen="' + leg + '"]'); await sleep(2500);
  ok((await db.query("select status from public.reports where id = $1", [leg])).rows[0].status === "open", "ancien signalement rouvert : il revient dans la file");
  // 5. Le texte n'est plus en ligne : « Clore : contenu déjà retiré »
  await fresh(a);
  q = await modq(a);
  ok(/Déjà retiré ou modifié par le membre/.test(q) && /contenu déjà retiré/.test(q), "file : contenu déjà retiré signalé, bouton pour clore");
  a.once("dialog", dl => dl.accept());
  await a.click('#main [data-mq-do$="|gone"]'); await sleep(2500);
  ok((await db.query("select outcome from public.reports where id = $1", [leg])).rows[0].outcome === "gone", "clos comme « contenu déjà retiré »");
  // 6. Sur la page de la sortie : effacer sur place (Dylan a réécrit un texte après la levée du verrou)
  await db.query("delete from public.field_locks where user_id = $1", [d.uid]);
  await db.query("update public.private_profiles set settings = settings || '{\"look\":\"encore un truc obscène\"}' where id = $1", [d.uid]);
  await a.evaluate(() => { SG_LV.S.faces = {}; }); await go(a, "groupe-" + rid); await sleep(2500);
  ok(await a.evaluate(() => !!document.querySelector("#main [data-mq-quick]") && !!document.querySelector("#main .sg-modbar [data-mod-open]")), "sortie : boutons de l'équipe « Effacer ce texte » et « Fiche »");
  await a.click("#main [data-mq-quick]"); await sleep(1500);
  const qp = await panel(a);
  ok(/encore un truc obscène/.test(qp) && /Bloquer aussi ce champ 30 jours/.test(qp), "panneau : le texte, le motif, « bloquer aussi 30 jours »");
  if (SHOTS) await a.screenshot({ path: SHOTS + "/3-effacer-sur-la-sortie.png", fullPage: false });
  await a.click("#sglegal [data-mq-go]"); await sleep(2500);
  const lk2 = (await db.query("select settings->>'look' as look from public.private_profiles where id = $1", [d.uid])).rows[0].look;
  ok(lk2 === null, "sortie : texte effacé sur place");
  await sleep(1500);
  ok(await a.evaluate(() => !/encore un truc/.test(document.querySelector("#main").textContent)), "sortie : le texte a disparu de « Le groupe »");
  // Un membre n'a ni la file ni la réouverture
  const forb = await t.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_mod_reports", { p_scope: "all" }); return r.error ? r.error.message : "ouvert"; });
  ok(/Réservé/.test(forb), "membre : file et historique refusés par la base");
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 3).join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
