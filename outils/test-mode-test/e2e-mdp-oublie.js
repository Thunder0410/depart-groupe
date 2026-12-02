// « Mot de passe oublié » : le lien reçu par e-mail ouvre « Choisis un nouveau mot de passe ».
// Avec la double authentification active, Supabase refuse le changement tant que le code à 6 chiffres n'est pas donné (session AAL2) :
// le panneau demande le code, sinon l'erreur restait « Une erreur est survenue » (incident du 02/12).
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/", EMAIL = "martin.mdp@test.be", PWD = "motdepasse123", NEW = "nouveau-mdp-456";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const code = async () => (await (await fetch(BASE + "__totp?email=" + encodeURIComponent(EMAIL))).json()).code;
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
// Le lien de récupération (code PKCE échangé par supabase-js) se termine par l'événement PASSWORD_RECOVERY : on le simule sur la session courante.
const recovery = p => p.evaluate(async () => { const s = (await SG_LV.sb.auth.getSession()).data.session; await SG_LV.sb.auth._notifyAllSubscribers("PASSWORD_RECOVERY", s); });
const login = async (p, pwd) => { await p.evaluate(() => SG_LOGIN()); await sleep(200); await p.fill("#l-email", EMAIL); await p.fill("#l-pwd", pwd); await p.click("#sglegal [data-go-login]"); await sleep(1500); };
const err = p => p.evaluate(() => { const e = document.querySelector("#sglegal .sga-err"); return e && !e.hidden ? e.textContent : ""; });
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Martin"); await p.fill("#a-email", EMAIL); await p.fill("#a-pwd", PWD); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p); await p.evaluate(() => { const l = document.getElementById("sglegal"); if (l) l.hidden = true; location.hash = "accueil"; }); await sleep(800);

  // 1) Sans double authentification : le nouveau mot de passe passe directement
  await recovery(p); await sleep(500);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && !!l.querySelector("#np-pwd") && l.querySelector(".np-mfa").hidden; }), "sans 2FA : « Choisis un nouveau mot de passe », pas de champ code");
  await p.fill("#np-pwd", PWD + "x"); await p.click("#sglegal [data-np]"); await sleep(800);
  ok(await p.evaluate(() => document.getElementById("sglegal").hidden), "sans 2FA : mot de passe enregistré");

  // 2) Activer la 2FA, se déconnecter, revenir par le lien « mot de passe oublié » (session AAL1)
  await p.evaluate(() => SG_PROFILE()); await sleep(800);
  await p.click("#sglegal .mf-sec [data-mf-on]"); await sleep(800);
  await p.fill("#mf-new", await code()); await p.click("#sglegal [data-mf-ok]"); await sleep(1000);
  ok(await p.evaluate(() => !!(SG_LV.S.mfa && SG_LV.S.mfa.id)), "2FA activée");
  await p.evaluate(() => SG_PROFILE()); await sleep(500); await p.click("#sglegal [data-logout]"); await sleep(1200);
  await login(p, PWD + "x");
  ok(await p.evaluate(() => document.getElementById("sglegal").classList.contains("mf-ask")), "session sans code (comme après le lien) : le code est demandé");
  await recovery(p); await sleep(600);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && !!l.querySelector("#np-pwd") && !l.querySelector(".np-mfa").hidden && !l.classList.contains("mf-ask"); }),
    "avec 2FA : le panneau du nouveau mot de passe demande aussi le code à 6 chiffres");
  await p.evaluate(async () => { const s = (await SG_LV.sb.auth.getSession()).data.session; await SG_LV.sb.auth._notifyAllSubscribers("SIGNED_IN", s); }); await sleep(600);
  ok(await p.evaluate(() => !!document.querySelector("#sglegal #np-pwd")), "le panneau « code de connexion » ne recouvre plus celui du mot de passe");
  // Sans code : refus clair, rien n'est envoyé ; mauvais code : refus clair
  await p.fill("#np-pwd", NEW); await p.click("#sglegal [data-np]"); await sleep(500);
  ok(/incorrect|6/i.test(await err(p)), "sans code : message clair (« Code incorrect ou expiré »)");
  await p.fill("#np-code", "000000"); await p.click("#sglegal [data-np]"); await sleep(800);
  ok(/incorrect/i.test(await err(p)) && !(await p.evaluate(() => document.getElementById("sglegal").hidden)), "mauvais code : refusé, le panneau reste ouvert");
  // Ancien comportement (champ code caché) : le refus AAL2 de Supabase fait apparaître le champ au lieu de l'erreur générique
  await p.evaluate(() => { document.querySelector("#sglegal .np-mfa").hidden = true; }); await p.click("#sglegal [data-np]"); await sleep(800);
  ok(await p.evaluate(() => !document.querySelector("#sglegal .np-mfa").hidden && /double authentification/i.test(document.querySelector("#sglegal .sga-err").textContent)),
    "refus « AAL2 required » de Supabase : le champ code apparaît avec une explication (plus « Une erreur est survenue »)");
  await p.fill("#np-code", await code()); await p.click("#sglegal [data-np]"); await sleep(1500);
  ok(await p.evaluate(() => document.getElementById("sglegal").hidden && !!SG_LV.S.uid), "bon code : mot de passe changé et membre connecté");
  await p.evaluate(() => SG_PROFILE()); await sleep(500); await p.click("#sglegal [data-logout]"); await sleep(1200);
  await login(p, NEW);
  ok(await p.evaluate(() => document.getElementById("sglegal").classList.contains("mf-ask")), "connexion avec le nouveau mot de passe acceptée (puis code 2FA)");

  // 3) Erreur inconnue : le vrai message de Supabase est montré entre parenthèses
  await p.route("**/sb/auth/v1/user", r => r.request().method() === "PUT" ? r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: 500, error_code: "unexpected_failure", msg: "Database error updating user" }) }) : r.continue());
  await p.fill("#mf-login", await code()); await sleep(1800);
  await recovery(p); await sleep(500); await p.fill("#np-pwd", NEW + "y"); await p.click("#sglegal [data-np]"); await sleep(800);
  ok(/Database error updating user/.test(await err(p)), "erreur inconnue : le message réel de Supabase est affiché (" + (await err(p)) + ")");

  // 4) Parcours réel : « Mot de passe oublié » dans le panneau de connexion, lien de l'e-mail, 2FA active
  await p.unroute("**/sb/auth/v1/user");
  await p.evaluate(() => { document.getElementById("sglegal").hidden = true; SG_PROFILE(); }); await sleep(500); await p.click("#sglegal [data-logout]"); await sleep(1200);
  await p.evaluate(() => SG_LOGIN()); await sleep(200); await p.fill("#l-email", EMAIL); await p.click("#sglegal [data-forgot]"); await sleep(800);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && /navigateur/.test(l.textContent) && /1 heure/.test(l.textContent); }),
    "« Mot de passe oublié » : panneau qui dit d'ouvrir l'e-mail sur cet appareil, dans ce navigateur, valable 1 heure");
  const link = (await (await fetch(BASE + "__recover?email=" + encodeURIComponent(EMAIL))).json()).link;
  ok(/\?reset=1&code=/.test(link || ""), "le lien de l'e-mail revient sur le site avec ?reset=1");
  await p.goto(link); await sleep(2500);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && !!l.querySelector("#np-pwd") && !l.querySelector(".np-mfa").hidden; }),
    "lien ouvert : « Choisis un nouveau mot de passe » avec le champ du code 2FA (pas le seul panneau « Code de connexion »)");
  await p.fill("#np-pwd", "troisieme-mdp-789"); await p.fill("#np-code", await code()); await p.click("#sglegal [data-np]"); await sleep(1500);
  ok(await p.evaluate(() => document.getElementById("sglegal").hidden && !!SG_LV.S.uid && !/code=|reset=/.test(location.search)), "nouveau mot de passe + code : enregistré, connecté, adresse nettoyée");
  await p.evaluate(() => SG_PROFILE()); await sleep(500); await p.click("#sglegal [data-logout]"); await sleep(1200);
  await login(p, "troisieme-mdp-789");
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return l.classList.contains("mf-ask") && /Mot de passe accepté/.test(l.textContent); }),
    "connexion avec le nouveau mot de passe : « Mot de passe accepté ✓. Dernière étape : … code à 6 chiffres »");
  // Ordre inverse : le panneau « Code de connexion » passe d'abord ; une fois le code donné, le panneau du nouveau mot de passe revient
  await p.evaluate(async () => { SG_LV.S.recovery = true; }); await p.fill("#mf-login", await code()); await sleep(1800);
  ok(await p.evaluate(() => { const l = document.getElementById("sglegal"); return !l.hidden && !!l.querySelector("#np-pwd"); }), "lien de récupération + code donné d'abord : le panneau du nouveau mot de passe revient");
  await p.evaluate(() => { document.getElementById("sglegal").hidden = true; });
  // Lien ouvert dans un autre navigateur (PKCE) : message clair au lieu de « Adresse confirmée »
  await p.evaluate(() => SG_PROFILE()); await sleep(500); await p.click("#sglegal [data-logout]"); await sleep(1200);
  await p.evaluate(() => SG_LOGIN()); await sleep(200); await p.fill("#l-email", EMAIL); await p.click("#sglegal [data-forgot]"); await sleep(800);
  const link2 = (await (await fetch(BASE + "__recover?email=" + encodeURIComponent(EMAIL))).json()).link;
  const ctx2 = await browser.newContext({ serviceWorkers: "block" }), p2 = await ctx2.newPage();
  await p2.route("**/sb/auth/v1/token?grant_type=pkce", r => r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error_code: "bad_code_verifier", msg: "code challenge does not match previously saved code verifier" }) }));
  await p2.goto(link2); await sleep(3000);
  ok(await p2.evaluate(() => { const l = document.getElementById("sglegal"); return !!l && !l.hidden && !!l.querySelector("#l-email") && /autre navigateur/.test(l.querySelector(".sga-err").textContent); }),
    "lien ouvert dans un autre navigateur : le panneau de connexion explique de redemander le lien sur cet appareil");
  await ctx2.close();
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
