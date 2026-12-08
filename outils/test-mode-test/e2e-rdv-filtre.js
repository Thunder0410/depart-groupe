// RDV habituels classés selon la recherche (sports/rdv-filtre.js) sur la démo autonome (dist/, aucune base de données) :
// le filtre de l'accueil revient sur la page des RDV, les RDV qui collent passent en premier, chaque carte dit ses écarts,
// rien n'est masqué, les boutons des cartes restent intacts, l'ordre de RDVS est rendu après l'affichage.
//   python3 sports/build.py && node outils/test-mode-test/e2e-rdv-filtre.js
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 420, height: 900 }, { width: 1280, height: 900 }]) {
    const p = await browser.newPage({ viewport: vp }), W = vp.width > 900 ? "ordinateur" : "mobile";
    const errors = []; p.on("pageerror", e => errors.push(e.message));
    await p.route(/^https?:\/\//, r => r.abort());
    await p.goto(FILE); await sleep(800);
    await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.remove(); joined.clear(); rdvResp.clear(); });
    const n0 = await p.evaluate(() => RDVS.length), order0 = await p.evaluate(() => RDVS.map(r => r.id).join());
    // Recherche sur l'accueil : dimanche 08:30 depuis Tournai, 28 km/h
    await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(150);
    await p.selectOption("#hq-day", "dim6"); await p.fill("#hq-time", "08:30"); await p.selectOption("#hq-from", "tournai");
    await p.$eval("#hq-pace", e => { e.value = "28"; e.dispatchEvent(new Event("input")); });
    await p.$eval("#sg-hq", f => f.requestSubmit()); await sleep(250);
    await p.evaluate(() => { location.hash = "#rdv"; }); await sleep(200);
    const acc = await p.$("#rdv-accept"); if (acc) { await acc.click(); await sleep(200); }
    const read = () => p.evaluate(() => ({
      form: !!document.querySelector("#sg-rv"), day: (document.querySelector("#rv-f-day") || {}).value, from: (document.querySelector("#rv-f-from") || {}).value,
      cards: [...document.querySelectorAll("article.card.rdv")].map(a => ({ city: a.querySelector("h3").innerText, score: SG_RV.sc[a.querySelector("[data-rsvp]").dataset.rsvp.split("|")[0]].score,
        why: (a.querySelector(".sg-rv-match") || {}).innerText || "", rsvp: a.querySelectorAll("[data-rsvp]").length })),
      secs: [...document.querySelectorAll(".sg-rv-sec")].map(e => e.innerText), order: RDVS.map(r => r.id).join() }));
    let r = await read();
    ok(r.form && r.day === "dim6" && r.from === "tournai", W + " : le filtre revient, prérempli avec la recherche de l'accueil");
    ok(r.cards.length === n0, W + " : aucun RDV masqué (" + r.cards.length + "/" + n0 + ")");
    ok(r.cards.every((c, i) => !i || c.score <= r.cards[i - 1].score), W + " : du plus adapté au moins adapté (" + r.cards.map(c => c.score).join(" ≥ ") + ")");
    ok(r.cards[0].city === "Antoing" && /Colle à ta recherche|km/.test(r.cards[0].why), W + " : Antoing (dimanche 08:30, près de Tournai) en premier, avec ses écarts");
    ok(r.cards.every(c => c.why.length > 0), W + " : chaque carte dit ce qui colle ou s'écarte");
    ok(r.secs.some(s => /colle/.test(s)) && r.secs.some(s => /Les autres RDV/.test(s)), W + " : sections « collent à ta recherche » puis « les autres RDV »");
    ok(r.cards.every(c => c.rsvp === 3), W + " : les boutons Je participe / Peut-être / Je ne viens pas restent sur chaque carte");
    ok(r.order === order0, W + " : l'ordre d'origine des RDV est rendu après l'affichage");
    // Changer la recherche sur la page : samedi 13:00, 26 km/h
    await p.selectOption("#rv-f-day", "sam5"); await p.fill("#rv-f-time", "13:00");
    await p.$eval("#rv-f-pace", e => { e.value = "26"; e.dispatchEvent(new Event("input", { bubbles: true })); });
    const out = await p.$eval("#rv-f-o", e => e.textContent);
    await p.$eval("#sg-rv", f => f.requestSubmit()); await sleep(250);
    r = await read();
    ok(/26/.test(out) && r.cards[0].city === "Taintignies", W + " : samedi 13:00 → Taintignies en premier (" + r.cards.map(c => c.city).join(", ") + ")");
    ok(r.cards.some(c => /Autre jour/.test(c.why)), W + " : un RDV d'un autre jour le dit (« Autre jour »)");
    ok(r.cards.some(c => /Hors saison/.test(c.why)), W + " : un RDV de belle saison en décembre est signalé « Hors saison »");
    // Tous les jours : plus d'écart de jour
    await p.selectOption("#rv-f-day", ""); await p.$eval("#sg-rv", f => f.requestSubmit()); await sleep(250);
    r = await read();
    ok(!r.cards.some(c => /Autre jour/.test(c.why)), W + " : « Tous les jours » ne pénalise plus le jour");
    // Un bouton de carte marche toujours (Peut-être)
    await p.click("article.card.rdv [data-rsvp$='|maybe']"); await sleep(200);
    ok(await p.$("article.card.rdv [data-rsvp$='|maybe'][aria-pressed='true']") !== null && await p.$("#sg-rv") !== null, W + " : « Peut-être » marche et le filtre reste");
    // Texte piégé dans un RDV : affiché comme du texte
    await p.evaluate(() => { RDVS.push({ id: "rx", ville: "<img src=x onerror=window.__x=1>", spot: "<b>x</b>", wd: 0, h: "08:30", saison: "all", allure: 28, rep: 3, last: 2, going: 1, lat: 50.6, lng: 3.4 }); rerender(); }); await sleep(200);
    ok(await p.evaluate(() => !window.__x && !document.querySelector("article.card.rdv img")), W + " : un nom de RDV piégé reste du texte");
    if (W === "mobile") ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "mobile : pas de défilement horizontal");
    ok(await p.evaluate(() => ["fr", "nl", "en", "de"].every(l => SG_RV_T[l] && Object.keys(SG_RV_T.fr).every(k => SG_RV_T[l][k]))), W + " : textes en FR, NL, EN, DE");
    ok(errors.length === 0, W + " : aucune erreur JS " + (errors.join(" | ") || ""));
    await p.close();
  }
  await browser.close();
})();
