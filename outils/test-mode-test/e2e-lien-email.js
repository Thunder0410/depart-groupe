// Liens des e-mails de sécurité sur notre domaine (21/12/2026) : https://sportsgroup.be/…#sg_th=<jeton>&sg_tt=<type>
// au lieu de https://xxxx.supabase.co/auth/v1/verify… (Hotmail/Outlook se méfiait des liens vers un autre domaine et ses robots
// consommaient le lien à usage unique). Le site vérifie le jeton (verifyOtp), dans n'importe quel navigateur.
// Lancer : CONFIRM=1 node server.js <site> 8787, puis node e2e-lien-email.js (base remise à zéro).
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/", EMAIL = "bryan.hotmail@test.be", PWD = "motdepasse123";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const th = async () => (await (await fetch(BASE + "__th?email=" + encodeURIComponent(EMAIL))).json()).th;
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
const err = p => p.evaluate(() => { const e = document.querySelector("#sglegal .sga-err"); const l = document.getElementById("sglegal"); return l && !l.hidden && e && !e.hidden ? e.textContent : ""; });
const watch = p => { p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); }); };
const fresh = async browser => { const c = await browser.newContext({ serviceWorkers: "block" }); const p = await c.newPage(); watch(p); return p; };
const uid = p => p.evaluate(async () => { const s = (await SG_LV.sb.auth.getSession()).data.session; return s ? s.user.id : null; });
(async () => {
  const browser = await chromium.launch();
  // Inscription dans un premier navigateur (confirmation demandée)
  const a = await fresh(browser);
  await a.goto(BASE); await sleep(1800); await hideIntro(a);
  await a.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await a.fill("#a-first", "Bryan"); await a.fill("#a-email", EMAIL); await a.fill("#a-pwd", PWD); await a.check("#a-age"); await a.check("#a-terms");
  for (let i = 0; i < 3; i++) { await a.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2000);
  ok(!(await uid(a)), "après l'inscription : pas encore connecté (adresse à confirmer)");
  const t = await th(); ok(/^pkce_[0-9a-f]{56}$/.test(t.email || ""), "jeton de confirmation émis");

  // Un robot qui ouvre le lien sans JavaScript ne consomme rien
  const bot = await fetch(BASE + "#sg_th=" + t.email + "&sg_tt=email"); ok(bot.ok && (await th()).email === t.email, "page ouverte sans JavaScript : le jeton reste valable");

  // Lien ouvert dans un AUTRE navigateur (téléphone) : confirmé et connecté, jeton retiré de l'adresse
  const b = await fresh(browser);
  await b.goto(BASE + "padel/#sg_th=" + t.email + "&sg_tt=email").catch(() => b.goto(BASE + "#sg_th=" + t.email + "&sg_tt=email"));
  await sleep(2500);
  ok(!!(await uid(b)), "autre navigateur : connecté après le clic");
  ok(!/sg_th/.test(await b.evaluate(() => location.href)), "le jeton a quitté la barre d'adresse");
  ok(await b.evaluate(() => /confirm|bevestigd|bestätigt/i.test(document.body.innerText)), "message « Adresse confirmée : tu es connecté·e »");

  // Le même lien une deuxième fois, dans un troisième navigateur : « Ce lien n'est plus valable »
  const c = await fresh(browser);
  await c.goto(BASE + "#sg_th=" + t.email + "&sg_tt=email"); await sleep(2500);
  ok(!(await uid(c)) && /plus valable|niet meer geldig|no longer valid|nicht mehr gültig/.test(await err(c)), "lien déjà servi : « Ce lien n'est plus valable », pas de connexion");

  // Lien abîmé ou type inconnu : refusé sans appel au serveur
  const d = await fresh(browser); let calls = 0; d.on("request", r => { if (/\/verify/.test(r.url())) calls++; });
  await d.goto(BASE + "#sg_th=<script>&sg_tt=email"); await sleep(1200);
  ok(calls === 0 && /plus valable|no longer valid|niet meer|nicht mehr/.test(await err(d)), "jeton mal formé : refusé sans appel au serveur");
  await d.goto(BASE + "?x=1#sg_th=abcdef0123456789&sg_tt=admin"); await d.reload(); await sleep(1200);
  ok(calls === 0, "type inconnu : refusé sans appel au serveur");

  // Mot de passe oublié : demandé dans un navigateur, ouvert dans un autre → « Choisis un nouveau mot de passe »
  await b.evaluate(() => SG_LV.sb.auth.signOut()); await sleep(600);
  await fetch(BASE + "sb/auth/v1/recover?redirect_to=" + encodeURIComponent(BASE + "?reset=1"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: EMAIL }) });
  const r = (await th()).recovery; ok(/^[0-9a-f]{56}$/.test(r || ""), "jeton de mot de passe oublié émis");
  const e = await fresh(browser);
  await e.goto(BASE + "?reset=1#sg_th=" + r + "&sg_tt=recovery"); await sleep(2500);
  ok(await e.evaluate(() => { const l = document.getElementById("sglegal"); return !!(l && !l.hidden && l.querySelector("#np-pwd")); }), "autre navigateur : « Choisis un nouveau mot de passe » s'ouvre");
  ok(!/sg_th|reset=1/.test(await e.evaluate(() => location.href)), "adresse nettoyée (ni jeton ni reset=1)");
  ok(!(await err(e)), "pas de faux message « ouvert dans un autre navigateur »");
  await e.fill("#np-pwd", "nouveau-mdp-789"); await e.click("#sglegal [data-np]"); await sleep(900);
  ok(await e.evaluate(() => document.getElementById("sglegal").hidden), "nouveau mot de passe enregistré");

  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 3).join(" | ") : ""));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
