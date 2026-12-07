// Connexion obligatoire (Martin, 02/12/2026) : un visiteur non connecté ne voit que l'écran « Connecte-toi » ;
// pages légales, présentation, langues, inscription et connexion restent accessibles ; le reste du site est inerte.
const { chromium } = require("playwright");
const BASE = "http://localhost:8787/";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const topIs = (p, sel) => p.evaluate(s => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!(e && e.closest(s)); }, sel);
const gated = p => p.evaluate(() => !!document.getElementById("sg-gate") && document.documentElement.classList.contains("sg-gated") && document.querySelector(".app").inert && document.getElementById("tabs").inert);
const noIntro = p => p.evaluate(() => { document.getElementById("intro").hidden = true; });
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(BASE); await sleep(1200);
  // Première visite : la présentation passe au-dessus de l'écran de connexion
  ok(await p.evaluate(() => !document.getElementById("intro").hidden) && await topIs(p, "#intro"), "première visite : présentation au-dessus de l'écran de connexion");
  await noIntro(p);
  ok(await gated(p), "visiteur : écran de connexion, reste du site inerte");
  ok(await topIs(p, "#sg-gate"), "l'écran couvre la page");
  const t = await p.evaluate(() => document.getElementById("sg-gate").innerText);
  ok(/Créer mon compte/.test(t) && /Me connecter/.test(t) && /18 ans/.test(t) && /rien de ce que tu choisis n'est enregistré/.test(t), "boutons, 18 ans et explication présents");
  ok(await p.evaluate(() => { const b = document.querySelector(".app button, .app a"); if (!b) return true; b.focus(); return document.activeElement !== b; }), "impossible d'atteindre un bouton du site au clavier");
  // Pages légales accessibles sans compte
  ok((await p.$$("#sg-gate [data-legal]")).length === 8, "8 pages légales proposées");
  for (const k of ["legal", "terms", "privacy", "cookies", "contact"]) {
    await p.click(`#sg-gate [data-legal="${k}"]`); await sleep(200);
    const len = await p.evaluate(() => document.querySelector("#sglegal .sgl-body").innerText.length);
    ok(len > 400 && await topIs(p, "#sglegal"), `page ${k} lisible au-dessus de l'écran (${len} car.)`);
    await p.click("#sglegal .sgl-x"); await sleep(150);
  }
  ok(await gated(p), "après fermeture : retour à l'écran de connexion");
  // Langues
  for (const [l, re] of [["nl", /Log in om/], ["en", /Log in to/], ["de", /Melde dich an/], ["fr", /Connecte-toi/]]) {
    await p.click(`#sg-gate [data-gate-lang="${l}"]`); await sleep(250);
    ok(re.test(await p.evaluate(() => document.getElementById("sg-gate-t").textContent)) && await p.evaluate(x => LANG === x, l), `langue ${l.toUpperCase()}`);
  }
  // Présentation
  await p.click('#sg-gate [data-gate="tour"]'); await sleep(200);
  ok(await topIs(p, "#intro"), "« Voir comment ça marche » ouvre la présentation au-dessus");
  await noIntro(p);
  // Connexion / inscription au-dessus de l'écran, fermeture = retour à l'écran
  await p.click('#sg-gate [data-gate="login"]'); await sleep(200);
  ok(!!(await p.$("#sglegal #l-email")) && await topIs(p, "#sglegal"), "« Me connecter » ouvre la connexion au-dessus");
  await p.click("#sglegal .sgl-x"); await sleep(150);
  await p.click('#sg-gate [data-gate="signup"]'); await sleep(200);
  ok(!!(await p.$("#sglegal #a-first")) && await topIs(p, "#sglegal"), "« Créer mon compte » ouvre l'inscription au-dessus");
  // Lien direct vers une page légale
  const q = await ctx.newPage(); await q.goto(BASE + "#legal-privacy"); await sleep(1200); await noIntro(q);
  ok(await topIs(q, "#sglegal") && /confidentialité/i.test(await q.evaluate(() => document.getElementById("sgl-t").textContent)), "lien direct #legal-privacy lisible sans compte");
  await q.close();
  // Inscription : l'écran disparaît
  await p.fill("#a-first", "Gaëlle"); await p.fill("#a-last", "Gate"); await p.fill("#a-email", "gate@test.be"); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  await p.click("#sglegal [data-next]"); await sleep(200); await p.selectOption("#a-region", "tournai");
  await p.click("#sglegal [data-next]"); await sleep(200); await p.click("#sglegal [data-next]"); await sleep(3000);
  await noIntro(p);
  ok(await p.evaluate(() => !document.getElementById("sg-gate") && !document.documentElement.classList.contains("sg-gated") && !document.querySelector(".app").inert && !document.getElementById("tabs").inert), "connecté : écran retiré, site utilisable");
  // Rechargement : pas de clignotement de l'écran pour un membre connecté
  await p.addInitScript(() => { window.__gateSeen = false; new MutationObserver(() => { if (document.getElementById("sg-gate")) window.__gateSeen = true; }).observe(document, { childList: true, subtree: true }); });
  await p.reload(); await sleep(2000);
  ok(await p.evaluate(() => !window.__gateSeen && !document.getElementById("sg-gate")), "rechargement connecté : l'écran n'apparaît jamais");
  // Déconnexion : l'écran revient
  await noIntro(p); await p.evaluate(() => SG_PROFILE()); await sleep(300); await p.click("#sglegal [data-logout]"); await sleep(1500);
  ok(await gated(p), "déconnexion : retour à l'écran de connexion");
  // Connexion depuis l'écran
  await p.click('#sg-gate [data-gate="login"]'); await sleep(200);
  await p.fill("#l-email", "gate@test.be"); await p.fill("#l-pwd", "motdepasse123"); await p.click("#sglegal [data-go-login]"); await sleep(2000);
  ok(await p.evaluate(() => !document.getElementById("sg-gate") && !document.querySelector(".app").inert), "connexion : écran retiré");
  // Téléphone : rien ne déborde
  const m = await (await browser.newContext({ viewport: { width: 360, height: 700 }, isMobile: true, serviceWorkers: "block" })).newPage();
  await m.goto(BASE); await sleep(1200); await noIntro(m);
  ok(await m.evaluate(() => { const g = document.getElementById("sg-gate"); return !!g && g.scrollWidth <= g.clientWidth + 1; }) && await m.isVisible('#sg-gate [data-gate="signup"]'), "téléphone 360 px : sans débordement, bouton visible");
  if (process.env.SHOTS) {
    await m.screenshot({ path: process.env.SHOTS + "/connexion-mobile.png" });
    const d = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" })).newPage();
    await d.goto(BASE); await sleep(1200); await noIntro(d); await d.screenshot({ path: process.env.SHOTS + "/connexion-ordinateur.png" });
  }
  ok(errs.length === 0, "aucune erreur JavaScript" + (errs.length ? " : " + errs.join(" | ") : ""));
  await browser.close();
})();
