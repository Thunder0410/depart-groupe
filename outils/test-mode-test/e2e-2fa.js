// Double authentification (2FA) facultative : annoncée à l'inscription, ligne discrète sur l'accueil, activation par QR code,
// code demandé à la connexion (la base ne montre rien sans lui), désactivation en un clic.
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/", EMAIL = "martin.2fa@test.be", PWD = "motdepasse123";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const code = async () => (await (await fetch(BASE + "__totp?email=" + encodeURIComponent(EMAIL))).json()).code;
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  ok(await p.evaluate(() => { const h = document.querySelector("#sglegal .mf-hint"); return !!h && h.checkVisibility() && /double authentification/i.test(h.textContent); }), "inscription : une ligne discrète annonce la double authentification sous le mot de passe");
  await p.fill("#a-first", "Martin"); await p.fill("#a-email", EMAIL); await p.fill("#a-pwd", PWD); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p); await p.evaluate(() => { const l = document.getElementById("sglegal"); if (l) l.hidden = true; location.hash = "accueil"; }); await sleep(800);
  ok(await p.evaluate(() => { const n = document.querySelector("#main .mf-nudge"); return !!n && n.checkVisibility() && !!n.querySelector("[data-mf-on]"); }), "accueil : ligne « Protège ton compte… Activer (2 min) · Plus tard »");
  await p.click("#main [data-mf-later]"); await sleep(200);
  await p.evaluate(() => { location.hash = "groupes"; }); await sleep(300); await p.evaluate(() => { location.hash = "accueil"; }); await sleep(500);
  ok(await p.evaluate(() => !document.querySelector("#main .mf-nudge")), "« Plus tard » : la ligne ne revient pas tout de suite");
  await p.evaluate(() => { localStorage.removeItem("sg-2fa"); location.hash = "groupes"; }); await sleep(300); await p.evaluate(() => { location.hash = "accueil"; }); await sleep(500);
  // Activer, puis annuler : l'essai est effacé
  await p.click("#main .mf-nudge [data-mf-on]"); await sleep(800);
  ok(await p.evaluate(() => { const i = document.querySelector("#sglegal .mf-qr img"); return !!i && /^data:image\/svg\+xml/.test(i.src) && /[A-Z2-7]{4} [A-Z2-7]{4}/.test(document.querySelector("#sglegal .mf-key").textContent); }), "activation : QR code (image locale) et clé à taper à la main");
  await p.click("#sglegal [data-mf-cancel]"); await sleep(600);
  ok(await p.evaluate(async () => { const r = await SG_LV.sb.auth.mfa.listFactors(); return r.data.all.length === 0; }), "« Annuler » efface l'activation commencée");
  await p.click("#main .mf-nudge [data-mf-on]"); await sleep(800);
  await p.fill("#mf-new", "000000"); await p.click("#sglegal [data-mf-ok]"); await sleep(500);
  ok(await p.evaluate(() => { const e = document.querySelector("#sglegal .sga-err"); return !e.hidden && /incorrect/i.test(e.textContent) && SG_LV.S.mfa === false; }), "mauvais code : message clair, rien n'est activé");
  await p.fill("#mf-new", await code()); await p.click("#sglegal [data-mf-ok]"); await sleep(1000);
  ok(await p.evaluate(() => document.getElementById("sglegal").hidden && SG_LV.S.mfa && !!SG_LV.S.mfa.id && !document.querySelector("#main .mf-nudge")), "bon code : double authentification activée, la ligne de l'accueil disparaît");
  await p.evaluate(() => SG_PROFILE()); await sleep(600);
  ok(await p.evaluate(() => { const s = document.querySelector("#sglegal .mf-sec"); return !!s && /Active/.test(s.textContent) && !!s.querySelector("[data-mf-off]"); }), "profil : « ✓ Active » et bouton « Désactiver » sous le mot de passe");
  await p.click("#sglegal [data-logout]"); await sleep(1200);
  // Connexion : le mot de passe seul ne suffit plus
  await p.evaluate(() => SG_LOGIN()); await sleep(200); await p.fill("#l-email", EMAIL); await p.fill("#l-pwd", PWD); await p.click("#sglegal [data-go-login]"); await sleep(1500);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && l.classList.contains("mf-ask") && !!l.querySelector("#mf-login") && !SG_LV.S.uid; }), "connexion : le code à 6 chiffres est demandé, on reste comme déconnecté");
  ok(await p.evaluate(async () => { const s = (await SG_LV.sb.auth.getSession()).data.session, a = await SG_LV.sb.from("profiles").select("id"), b = await SG_LV.sb.from("private_profiles").select("id");
    return !!s && !a.error && a.data.length === 0 && b.data.length === 0; }), "sans le code, la base ne renvoie rien (même son propre profil)");
  await p.fill("#mf-login", "123456"); await p.click("#sglegal [data-mf-go]"); await sleep(600);
  ok(await p.evaluate(() => { const e = document.querySelector("#sglegal .sga-err"); return !e.hidden && !SG_LV.S.uid; }), "mauvais code à la connexion : refusé");
  await p.fill("#mf-login", await code()); await sleep(1800);
  ok(await p.evaluate(() => document.getElementById("sglegal").hidden && !!SG_LV.S.uid && !!SG_LV.S.prof), "bon code (envoyé tout seul au 6e chiffre) : connecté, profil chargé");
  await p.reload(); await sleep(2500); await hideIntro(p);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return (!l || !l.classList.contains("mf-ask") || l.hidden) && !!SG_LV.S.uid; }), "page rechargée : la session reste validée, pas de nouveau code");
  // Désactiver en un clic
  await p.evaluate(() => SG_PROFILE()); await sleep(800);
  await p.click("#sglegal [data-mf-off]"); await sleep(1200);
  ok(await p.evaluate(() => SG_LV.S.mfa === false && !!document.querySelector("#sglegal .mf-sec [data-mf-on]")), "« Désactiver » : retirée en un clic");
  await p.click("#sglegal [data-logout]"); await sleep(1200);
  await p.evaluate(() => SG_LOGIN()); await sleep(200); await p.fill("#l-email", EMAIL); await p.fill("#l-pwd", PWD); await p.click("#sglegal [data-go-login]"); await sleep(2000);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.classList.contains("mf-ask") && !!SG_LV.S.uid; }), "après désactivation : connexion avec le seul mot de passe");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
