// Bouton « + » (deux choix : rejoindre / créer) et « Je participe » sur un RDV à plus de 30 (avertissement), sports/choix.js,
// sur la démo autonome (dist/, aucune base de données), mobile et ordinateur, vélo et padel, quatre langues.
//   python3 sports/build.py && node outils/test-mode-test/e2e-choix.js
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
const SHOTS = process.env.SHOTS || "";
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 420, height: 900 }, { width: 1280, height: 900 }]) {
    const W = vp.width > 900 ? "ordinateur" : "mobile";
    const p = await browser.newPage({ viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1 });
    const errors = []; p.on("pageerror", e => { errors.push(e.message); if (process.env.DBG) console.log(e.stack); });
    await p.route(/^https?:\/\//, r => r.abort());
    await p.goto(FILE); await sleep(800);
    await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; location.hash = "#accueil"; }); await sleep(200);
    // 1. Le « + »
    const plusSel = W === "mobile" ? "#tabs a.pub" : "#topnav a.pub";
    await p.click(plusSel); await sleep(200);
    ok(await p.$(".sg-ch-plus [role=dialog]") !== null, W + " : le + ouvre la fenêtre");
    ok(await p.evaluate(() => location.hash) === "#accueil", W + " : le + ne change pas de page tout seul");
    const opts = await p.$$eval(".sg-ch-opt b", e => e.map(x => x.textContent));
    ok(opts.join("|") === "Rejoindre un groupe|Créer un groupe", W + " : deux choix clairs (" + opts.join(" / ") + ")");
    if (SHOTS) await p.screenshot({ path: SHOTS + "/plus-" + W + ".png" });
    await p.keyboard.press("Escape"); await sleep(100);
    ok(await p.$(".sg-ch-ov") === null, W + " : Échap ferme la fenêtre");
    await p.click(plusSel); await sleep(150); await p.click(".sg-ch-opt.c"); await sleep(250);
    ok(await p.evaluate(() => location.hash) === "#publier" && await p.$(".sg-ch-ov") === null, W + " : « Créer un groupe » mène à #publier");
    await p.click(plusSel); await sleep(150); await p.click(".sg-ch-opt.j"); await sleep(250);
    ok(await p.evaluate(() => location.hash) === "#trouver", W + " : « Rejoindre un groupe » mène à #trouver");
    // Une seule porte (Martin, 17/12/2026, choix A) : la question courte, l'ancien formulaire replié sous « Plus de critères »
    ok(!!(await p.$("#sg-hq")) && /Quand veux-tu/.test(await p.$eval(".sg-hq-find h1", e => e.innerText)), W + " : #trouver pose la question courte");
    ok(!!(await p.$("#sg-hq-more:not([open]) #f")), W + " : l'ancien formulaire est replié sous « Plus de critères »");
    await p.click("#sg-hq button[type=submit]"); await sleep(400);
    ok(!!(await p.$("#sg-hq-res")) && await p.evaluate(() => location.hash) === "#trouver", W + " : la question courte donne ses propositions sur place");
    await p.click("#sg-hq-more summary"); await sleep(150);
    ok(await p.$eval("#sg-hq-more", e => e.open) && await p.$eval("#f", e => e.offsetParent !== null), W + " : « Plus de critères » déplie l'ancien formulaire");
    // 2. RDV à plus de 30
    await p.evaluate(() => { RDVS[0].going = 34; rdvResp.delete(RDVS[0].id); location.hash = "#rdv"; }); await sleep(250);
    const acc = await p.$("#rdv-accept"); if (acc) { await acc.click(); await sleep(200); }
    const id = await p.evaluate(() => String(RDVS.filter(r => r.going > 30)[0].id));
    const btn = `[data-rsvp="${id}|yes"]`;
    ok(await p.$eval(btn, b => !b.disabled && b.classList.contains("sg-rsvp-full")), W + " : « Je participe » reste cliquable au-delà de 30");
    ok(await p.$$eval(`article.card.rdv:has(${btn.replace(/"/g, "'")}) [data-rsvp]`, e => e.length) === 3, W + " : les trois boutons de réponse restent");
    await p.click(btn); await sleep(200);
    ok(await p.$(".sg-ch-warn [role=dialog]") !== null, W + " : gros avertissement avant de participer");
    ok(await p.evaluate(id => !rdvResp.has(id), id), W + " : rien n'est enregistré avant confirmation");
    const txt = await p.$eval(".sg-ch-warn", e => e.innerText);
    ok(/34 personnes/.test(txt) && /n'organise pas/.test(txt) && /Code de la route/.test(txt), W + " : le texte dit le nombre, la sécurité et la responsabilité");
    if (SHOTS) await p.screenshot({ path: SHOTS + "/avertissement-" + W + ".png" });
    await p.click(".sg-ch-x"); await sleep(150);
    ok(await p.$(".sg-ch-ov") === null && await p.evaluate(id => !rdvResp.has(id), id), W + " : × ferme sans participer");
    await p.click(btn); await sleep(150); await p.click("[data-ch-go]"); await sleep(300);
    ok(await p.evaluate(id => rdvResp.get(id) === "yes", id), W + " : « Je participe quand même » enregistre la réponse");
    ok(await p.$eval(btn, b => b.getAttribute("aria-pressed") === "true"), W + " : le bouton est coché ensuite");
    await p.click(btn); await sleep(200);
    ok(await p.$(".sg-ch-ov") === null && await p.evaluate(id => !rdvResp.has(id), id), W + " : un 2e clic retire la réponse, sans fenêtre");
    ok(errors.length === 0, W + " : aucune erreur JavaScript" + (errors.length ? " (" + errors.join(" ; ") + ")" : ""));
    await p.close();
  }
  // Padel et langues
  const p = await browser.newPage({ viewport: { width: 420, height: 900 } });
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto(FILE); await sleep(300);
  await p.evaluate(() => { localStorage.setItem("sg-sport", "padel"); }); await p.reload(); await sleep(800);
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.click("#tabs a.pub"); await sleep(150);
  ok((await p.$$eval(".sg-ch-opt b", e => e.map(x => x.textContent))).join("|") === "Rejoindre une partie|Créer une partie", "padel : « partie » au lieu de « groupe »");
  for (const l of ["nl", "en", "de"]) {
    const t = await p.evaluate(l => { LANG = l; return [SG_CH_TX("q"), SG_CH_TX("wGo"), SG_CH_TX("wRoad").length, SG_CH_TX("wOther").length]; }, l);
    ok(t[0] && t[1] && t[2] === 3 && t[3] === 2, l.toUpperCase() + " : textes présents");
  }
  await browser.close();
})();
