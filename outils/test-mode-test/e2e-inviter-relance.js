// « Inviter des amis » (menu de partage du téléphone, lien ?ref=) et relance par e-mail des comptes endormis (16/12/2026),
// en mode test (vrais comptes, faux Supabase) :
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py (copie du site), base remise à zéro, node server.js <site> 8787,
//   puis node e2e-inviter-relance.js   (SHOTS=<dossier> : captures sur téléphone)
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/", SHOTS = process.env.SHOTS || "";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
const watch = (p, who) => {
  p.on("pageerror", e => errors.push(who + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(who + " console: " + m.text()); });
};
/* Menu de partage simulé : le test lit ce que le site lui passe (le vrai menu est celui du téléphone) */
const SHARE_STUB = () => { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; navigator.canShare = () => true; };
async function signup(p, prenom, email, keepMailBack) {
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(250);
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  if (keepMailBack === false) await p.uncheck("#a-mailback");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  return p.evaluate(() => SG_LV.S.uid);
}
const go = async (p, h) => { await p.evaluate(() => { location.hash = "semaine"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
(async () => {
  await db.query(`update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot'`);
  const browser = await chromium.launch();
  const ctxA = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" });
  await ctxA.addInitScript(SHARE_STUB);
  const a = await ctxA.newPage(); watch(a, "Anne");
  await a.goto(BASE); await sleep(1500); await hide(a);

  // Inscription : la case « M'écrire si je ne passe plus » est cochée par défaut, et dit combien d'e-mails au plus
  await a.evaluate(() => SG_SIGNUP(1)); await sleep(250);
  ok(await a.evaluate(() => { const c = document.querySelector("#a-mailback"); return c && c.checked && /3 semaines.*2 e-mails au plus/.test(c.closest("label").textContent); }),
    "inscription : case « M'écrire si je ne passe plus pendant 3 semaines (2 e-mails au plus…) » cochée, décochable");
  await hide(a);
  const ua = await signup(a, "Anne", "anne.invite@test.be");
  let st = (await db.query("select settings from public.private_profiles where id = $1", [ua])).rows[0].settings;
  ok(st.mailBack === true, "réglage mailBack enregistré à l'inscription");
  const act = (await db.query("select last_visit::text, mail1_at from public.member_activity where user_id = $1", [ua])).rows[0];
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
  ok(act && act.last_visit === today && act.mail1_at === null, "visite du jour notée (sg_seen) : " + (act && act.last_visit));

  // « Inviter des amis » sur l'accueil : menu de partage du téléphone avec le lien personnel
  await go(a, "accueil");
  ok(await a.isVisible('.sg-inv[data-inv-where="home"] [data-invite-friends]'), "accueil : carte « Fais venir tes amis » et bouton « Inviter des amis »");
  ok(await a.evaluate(() => /On ne lit pas tes contacts/.test(document.querySelector(".sg-inv").textContent)), "la carte dit qu'on ne lit pas les contacts");
  if (SHOTS) { await a.evaluate(() => document.querySelector(".sg-inv").scrollIntoView({ block: "center" })); await sleep(300); await a.screenshot({ path: SHOTS + "/inviter-accueil.png" }); }
  await a.click('.sg-inv[data-inv-where="home"] [data-invite-friends]'); await sleep(400);
  const code = (await db.query("select ref_code from public.profiles where id = $1", [ua])).rows[0].ref_code;
  const shared = await a.evaluate(() => window.__shared);
  ok(shared.length === 1 && shared[0].url === "https://localhost:8787/?ref=" + code,
    "menu de partage ouvert avec le lien personnel : " + (shared[0] && shared[0].url));
  ok(/Viens rouler avec moi/.test(shared[0].text) && !/anne\.invite@test\.be/.test(JSON.stringify(shared)), "message prêt à envoyer, sans adresse e-mail");

  // Mes amis : la même carte, juste après la recherche d'un membre
  await go(a, "cyclos");
  ok(await a.evaluate(() => { const s = document.getElementById("sg-mb"), c = document.querySelector('.sg-inv[data-inv-where="friends"]'); return !!(s && c && s.nextElementSibling === c); }),
    "Mes amis : carte « Inviter des amis » sous « Chercher un membre »");

  // Ordinateur sans menu de partage : le lien est copié ; copie refusée : le lien s'affiche, prêt à copier
  const ctxD = await browser.newContext({ serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] });
  const d = await ctxD.newPage(); watch(d, "Denis");
  await d.goto(BASE); await sleep(1500); await hide(d);
  await signup(d, "Denis", "denis.invite@test.be");
  await go(d, "accueil");
  await d.evaluate(() => { delete Navigator.prototype.share; navigator.share = undefined; });
  await d.click('.sg-inv[data-inv-where="home"] [data-invite-friends]'); await sleep(500);
  const clip = await d.evaluate(() => navigator.clipboard.readText());
  ok(/Viens rouler avec moi.*\?ref=[a-z0-9]{8}$/.test(clip) && /Lien copié/.test(await d.$eval("#toast", t => t.textContent)), "sans menu de partage : message + lien copiés (« Lien copié »)");
  await d.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("refus")); });
  await d.click('.sg-inv[data-inv-where="home"] [data-invite-friends]'); await sleep(400);
  ok(await d.evaluate(() => { const i = document.querySelector('.sg-inv[data-inv-where="home"] .sg-inv-url'); return !!i && i.offsetParent !== null && /\?ref=[a-z0-9]{8}$/.test(i.value) && document.activeElement === i; }),
    "copie refusée : le lien s'affiche, sélectionné, prêt à copier");

  // Un ami ouvre le lien : « Anne T. t'invite », s'inscrit, le lien parrain-filleul est noté
  const ctxB = await browser.newContext({ serviceWorkers: "block" });
  const b = await ctxB.newPage(); watch(b, "Bruno");
  await b.goto(shared[0].url.replace("https://localhost", "http://localhost")); await sleep(2500);   // en ligne : https://sportsgroup.be/?ref=…
  ok(await b.evaluate(() => !/ref=/.test(location.href) && /Anne T\. t'invite/.test((document.querySelector(".sg-refby") || {}).textContent || "")), "l'ami arrive sur l'inscription : « Anne T. t'invite… », adresse nettoyée");
  const ub = await signup(b, "Bruno", "bruno.invite@test.be", false);
  ok((await db.query("select referred_by from public.private_profiles where id = $1", [ub])).rows[0].referred_by === ua, "inscription par le lien : parrain = Anne");
  ok((await db.query("select settings->>'mailBack' as m from public.private_profiles where id = $1", [ub])).rows[0].m === "false", "case décochée à l'inscription : mailBack = false");

  // Mon profil : la case est là, cochée pour Anne ; la décocher coupe les relances
  await a.evaluate(() => SG_PROFILE()); await sleep(500);
  ok(await a.evaluate(() => document.querySelector("#p-mailback") && document.querySelector("#p-mailback").checked), "Mon profil : « M'écrire si je ne passe plus » cochée");
  await a.uncheck("#p-mailback"); await a.click("#sglegal [data-save]"); await sleep(1500);
  ok((await db.query("select settings->>'mailBack' as m from public.private_profiles where id = $1", [ua])).rows[0].m === "false", "décochée dans Mon profil : mailBack = false");
  // un membre inscrit avant la case ne la voit pas cochée (pas de relance sans son choix)
  await db.query("update public.private_profiles set settings = settings - 'mailBack' where id = $1", [ua]);
  await a.reload(); await sleep(3000); await hide(a);
  await a.evaluate(() => SG_PROFILE()); await sleep(500);
  ok(await a.evaluate(() => !document.querySelector("#p-mailback").checked), "membre inscrit avant la case : case décochée dans Mon profil");
  await hide(a);

  // Lien « Ne plus recevoir ces e-mails » ouvert sans être connecté
  await db.query("update public.private_profiles set settings = settings || '{\"mailBack\":true}' where id = $1", [ua]);
  const tok = (await db.query("select stop_token from public.member_activity where user_id = $1", [ua])).rows[0].stop_token;
  const ctxS = await browser.newContext({ serviceWorkers: "block" });
  const s = await ctxS.newPage(); watch(s, "Désinscription");
  await s.goto(BASE + "?stop=" + tok); await sleep(2000);
  ok(await s.evaluate(() => !/stop=/.test(location.href) && /ne recevras plus d'e-mail de relance/.test(document.getElementById("toast").textContent)), "lien de l'e-mail sans connexion : « C'est noté… », adresse nettoyée");
  ok((await db.query("select settings->>'mailBack' as m from public.private_profiles where id = $1", [ua])).rows[0].m === "false", "relances coupées par le lien (mailBack = false)");
  await s.goto(BASE + "?stop=" + "0".repeat(64)); await sleep(2000);
  ok(await s.evaluate(() => /pas valable/.test(document.getElementById("toast").textContent)), "faux lien : « Ce lien de désinscription n'est pas valable »");
  if (SHOTS) { await a.evaluate(() => SG_PROFILE()); await sleep(400); await a.evaluate(() => document.querySelector("#p-mailback").scrollIntoView({ block: "center" })); await a.screenshot({ path: SHOTS + "/relance-profil.png" }); }

  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 5).join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
