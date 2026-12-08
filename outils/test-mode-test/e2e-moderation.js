// Modération (08/12/2026) : signalement précis depuis la fiche d'un membre, file « À modérer », fiche de modération,
// effacement + verrou, décision motivée sur l'accueil du membre (texte échappé), contestation, réponse de l'équipe,
// témoin informé sans détail, 2FA obligatoire pour l'admin (avec SG_ADMIN_2FA=1 : base réglée sg.admin_2fa = 'on').
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function signup(browser, prenom, email) {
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
const go = async (p, h) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(1200); };
const panel = p => p.evaluate(() => { const l = document.getElementById("sglegal"); return l && !l.hidden ? l.innerHTML : ""; });
(async () => {
  const browser = await chromium.launch();
  const a = await signup(browser, "Martin", "martin.mod@test.be");
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = '" + a.uid + "'; commit;");
  const d = await signup(browser, "Dylan", "dylan.mod@test.be");
  const t = await signup(browser, "Temoin", "temoin.mod@test.be");
  // Dylan écrit un texte obscène dans « Comment me reconnaître » (avec un piège HTML)
  const look = "j'ai un gros zizi <img src=x onerror=alert(1)>";
  await d.evaluate(async look => { const s = Object.assign({}, SG_LV.S.priv.settings || {}, { look }); const r = await SG_LV.sb.from("private_profiles").update({ settings: s }).eq("id", SG_LV.S.uid); if (r.error) throw r.error; }, look);
  // 1. Le témoin signale depuis la fiche du membre : élément + motif obligatoires
  await t.reload(); await sleep(2500); await hide(t);
  await go(t, "membre-dylan-t"); await sleep(1500); await go(t, "membre-dylan-t");
  const hasBtn = await t.evaluate(() => !!document.querySelector("#main [data-mp-report]"));
  ok(hasBtn, "fiche du membre : bouton « Signaler »");
  await t.click("#main [data-mp-report]"); await sleep(400);
  const pn = await panel(t);
  ok(/Quel élément/.test(pn) && /Comment me reconnaître/.test(pn) && /Propos ou contenu obscène/.test(pn), "signalement : choix de l'élément et du motif (DSA art. 16)");
  await t.click("#sglegal [data-mod-send]"); await sleep(300);
  ok(/Choisis l'élément et le motif/.test(await panel(t)), "signalement incomplet refusé avec un message clair");
  await t.check('#sglegal input[name="mod-item"][value="look"]'); await t.selectOption("#mod-motif", "obscene"); await t.fill("#mod-txt", "Texte obscène sur son profil");
  await t.click("#sglegal [data-mod-send]"); await sleep(1500);
  const rep = (await db.query("select item, motif, reason, status from public.reports where target = $1", [d.uid])).rows;
  ok(rep.length === 1 && rep[0].item === "look" && rep[0].motif === "obscene" && rep[0].status === "open", "signalement enregistré avec l'élément et le motif");
  // 2. L'admin voit la file « À modérer » et ouvre la fiche
  await a.reload(); await sleep(3000); await hide(a); await go(a, "admin"); await sleep(2000); await go(a, "admin");
  const q = await a.evaluate(() => { const s = document.querySelector("#main .mod-q"); return s ? s.textContent : ""; });
  ok(/À modérer/.test(q) && /Dylan T\./.test(q) && /Comment me reconnaître/.test(q) && /obscène/.test(q), "admin : file « À modérer » (membre, élément, motif)");
  await a.click('#main .mod-q [data-mod-open]'); await sleep(2000);
  let sh = await panel(a);
  ok(/Fiche de modération/.test(sh) && /gros zizi &lt;img/.test(sh) && !/<img src="x"/.test(sh) && /Texte obscène sur son profil/.test(sh), "fiche : le texte signalé est affiché comme du texte, avec le signalement");
  ok(/Effacer/.test(sh) && /Avertir/.test(sh) && /Verrouiller/.test(sh) && /Suspendre/.test(sh) && /Classer les signalements/.test(sh), "fiche : effacer, avertir, verrouiller, suspendre, classer");
  // 3. Effacer « Comment me reconnaître » puis verrouiller le champ 30 jours
  a.on("dialog", dl => dl.accept());
  await a.fill("#mod-n", "Propos obscène : ce texte n'a pas sa place sur SportsGroup.");
  await a.click('#sglegal [data-mod-do^="erase|look"]'); await sleep(2500);
  const lk = (await db.query("select settings->>'look' as look from public.private_profiles where id = $1", [d.uid])).rows[0].look;
  ok(lk === null, "effacement : « Comment me reconnaître » vidé");
  await a.fill("#mod-n", "Champ bloqué 30 jours après un propos obscène.");
  await a.selectOption("#mod-lf", "look"); await a.selectOption("#mod-ld", "30");
  await a.click('#sglegal [data-mod-do="lock"]'); await sleep(2500);
  sh = await panel(a);
  ok(/Verrous/.test(sh) && /Effacé/.test(sh) && /retiré : « j'ai un gros zizi/.test(sh), "fiche : verrou affiché, historique avec la copie du texte retiré (équipe seulement)");
  const st = (await db.query("select status from public.reports where target = $1", [d.uid])).rows[0].status;
  const lg = (await db.query("select count(*)::int as n from public.moderation_log where target = $1", [d.uid])).rows[0].n;
  ok(st === "done" && lg === 2, "signalement clos et deux gestes au journal");
  // 4. Dylan : décision motivée sur l'accueil, champ verrouillé, contestation
  await d.reload(); await sleep(3000); await hide(d); await go(d, "accueil"); await sleep(1500);
  const cards = await d.evaluate(() => [...document.querySelectorAll("#main .mod-dec")].map(c => c.textContent));
  ok(cards.length === 2 && cards.some(c => /a retiré ton texte « Comment me reconnaître »/.test(c) && /Propos ou contenu obscène/.test(c) && /articles 7 \(charte/.test(c) && /personne de l'équipe/.test(c)) && !cards.join(" ").includes("zizi"),
     "membre : décisions motivées (contenu, motif, règle, décision humaine), sans recopier le texte");
  const lockErr = await d.evaluate(async () => { const s = Object.assign({}, SG_LV.S.priv.settings || {}, { look: "encore" }); const r = await SG_LV.sb.from("private_profiles").update({ settings: s }).eq("id", SG_LV.S.uid); return r.error ? SG_LV.errText(r.error) : ""; });
  ok(/bloqué cette modification jusqu'au/.test(lockErr), "membre : champ verrouillé refusé par la base, message clair (" + lockErr.slice(0, 50) + "…)");
  await d.evaluate(() => { const c = [...document.querySelectorAll("#main .mod-dec")].find(x => /a retiré/.test(x.textContent)); c.querySelector("[data-mod-contest]").click(); }); await sleep(400);
  await d.fill("#mod-app", "C'était une blague entre amis, je ne recommencerai pas.");
  await d.click("#sglegal [data-mod-send]"); await sleep(2000);
  ok(await d.evaluate(() => /Contestation envoyée le/.test(document.querySelector("#main").textContent)), "membre : contestation envoyée, statut visible");
  // 5. Le témoin apprend que son signalement a été examiné, sans détail
  await t.reload(); await sleep(3000); await hide(t); await go(t, "accueil"); await sleep(1500);
  const tn = await t.evaluate(() => { const c = document.querySelector("#main .mod-rep"); return c ? c.textContent : ""; });
  ok(/a été examiné : l'équipe a pris une mesure/.test(tn) && !/Dylan|obsc|verrou/i.test(tn), "témoin : informé du traitement, sans le détail de la sanction");
  await t.evaluate(() => document.querySelector("#main [data-mod-seen]").click()); await sleep(1500);
  ok(await t.evaluate(() => !document.querySelector("#main .mod-rep")), "témoin : « J'ai compris » retire l'avis");
  // 6. L'admin répond à la contestation (maintien motivé)
  await go(a, "admin"); await sleep(1500); a.removeAllListeners("dialog");
  a.on("dialog", dl => dl.type() === "prompt" ? dl.accept("Maintenu : le texte était obscène, quel que soit le ton.") : dl.accept());
  await a.evaluate(() => { const S = SG_LV.S; S.modQAt = 0; }); await go(a, "admin"); await sleep(2000);
  const hasApp = await a.evaluate(() => !!document.querySelector('#main [data-mod-appeal$="|0"]'));
  ok(hasApp, "admin : contestation dans la file");
  await a.evaluate(() => document.querySelector('#main [data-mod-appeal$="|0"]').click()); await sleep(2000);
  const ap = (await db.query("select appeal_status, appeal_reply from public.moderation_decisions where user_id = $1 and action = 'erase'", [d.uid])).rows[0];
  ok(ap.appeal_status === "upheld" && /Maintenu/.test(ap.appeal_reply), "admin : décision maintenue avec une réponse motivée");
  await d.evaluate(() => { SG_LV.S.modAt = 0; }); await go(d, "semaine"); await go(d, "accueil"); await sleep(2500); await go(d, "accueil");
  ok(await d.evaluate(() => /contestation a été examinée : la décision est maintenue/.test(document.querySelector("#main").textContent) && /Maintenu : le texte/.test(document.querySelector("#main").textContent)), "membre : réponse à sa contestation visible");
  // 7. Un membre n'ouvre pas la fiche de modération, même en appelant la base
  const forb = await t.evaluate(async uid => { const r = await SG_LV.sb.rpc("sg_mod_member", { p_user: uid }); return r.error ? r.error.message : "ouvert"; }, d.uid);
  ok(/Réservé/.test(forb), "membre : fiche de modération refusée par la base");
  // 8. 2FA obligatoire (si la base est réglée comme en production)
  if (process.env.SG_ADMIN_2FA) {
    await db.query("alter database postgres set sg.admin_2fa = 'on'");
    await d.context().close(); await t.context().close(); await a.goto("about:blank");
    await sleep(12000);   // le faux serveur ferme ses connexions inactives après 10 s : les suivantes lisent le nouveau réglage
    await a.goto(BASE); await sleep(1500);
    await a.reload(); await sleep(4000); await hide(a); await go(a, "admin"); await sleep(1500);
    ok(await a.evaluate(() => /Active la double authentification/.test(document.querySelector("#main").textContent)), "admin sans 2FA : Espace admin fermé, invitation à activer le code");
    await db.query("alter database postgres set sg.admin_2fa = 'off'");
  }
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 3).join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
