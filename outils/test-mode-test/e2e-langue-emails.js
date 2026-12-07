// Langue des e-mails de sécurité : les modèles Supabase (supabase/emails/) lisent user_metadata.lang.
// Le site l'envoie à l'inscription, puis la garde égale à la langue choisie (bouton de langue, profil, changement d'e-mail).
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/", EMAIL = "lien.taal@test.be", PWD = "motdepasse123";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
const serverLang = p => p.evaluate(async () => ((await SG_LV.sb.auth.getUser()).data.user.user_metadata || {}).lang);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  await p.addInitScript(() => { try { if (!sessionStorage.getItem("t")) { localStorage.setItem("dg-lang", "nl"); sessionStorage.setItem("t", "1"); } } catch(e) {} });
  await p.goto(BASE); await sleep(1800); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Lien"); await p.fill("#a-email", EMAIL); await p.fill("#a-pwd", PWD); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hideIntro(p); await p.evaluate(() => { const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
  ok(await serverLang(p) === "nl", "inscription en néerlandais : user_metadata.lang = nl (e-mail de confirmation en NL)");

  await p.evaluate(() => { LANG = "de"; document.body.insertAdjacentHTML("beforeend", '<button data-lang="de" id="tl">de</button>'); document.getElementById("tl").click(); }); await sleep(1200);
  ok(await serverLang(p) === "de", "bouton de langue → allemand : user_metadata.lang = de");

  const a = await p.evaluate(() => JSON.parse(JSON.stringify(SG_LV.S.acc)));
  await p.evaluate(acc => { acc.lang = "en"; SG_STORE(acc); LANG = "en"; }, a); await sleep(1500);
  ok(await serverLang(p) === "en", "profil → anglais : user_metadata.lang = en");

  // Reconnexion depuis un navigateur en français : la langue du compte suit
  await p.evaluate(() => SG_LV.sb.auth.signOut()); await sleep(800);
  await p.evaluate(() => { LANG = "fr"; try { localStorage.setItem("dg-lang", "fr"); } catch(e) {} });
  await p.evaluate(async ([e, w]) => SG_LV.sb.auth.signInWithPassword({ email: e, password: w }), [EMAIL, PWD]); await sleep(1800);
  ok(await serverLang(p) === "fr", "connexion avec le site en français : user_metadata.lang = fr (mot de passe oublié en FR)");
  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close();
})();
