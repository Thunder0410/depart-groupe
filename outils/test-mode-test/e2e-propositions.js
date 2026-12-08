// Propositions permissives (sports/accueil.js, SG_PROPOSE) sur la démo autonome (dist/, aucune base de données) :
// toujours au moins une proposition, idéalement trois, jusqu'à dix quand cinq ou plus collent au filtre ;
// tolérance ±2 km/h ; chaque écart dit ; autre type de vélo en rouge avec « ça te va ? » ; RDV habituels proches de l'heure.
//   python3 sports/build.py && node outils/test-mode-test/e2e-propositions.js
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 420, height: 900 } });
  const errors = []; p.on("pageerror", e => errors.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto(FILE); await sleep(800);
  // Sans sortie prévue : la question « Quand veux-tu rouler ? » reste sur l'accueil (avec une sortie prévue, seul le « + » reste)
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.remove(); joined.clear(); rdvResp.clear(); });
  const ask = async (day, time, from, pace, bike) => {
    await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(150);
    await p.selectOption("#hq-day", day); await p.fill("#hq-time", time); await p.selectOption("#hq-from", from);
    await p.$eval("#hq-pace", (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, String(pace));
    await p.selectOption("#hq-bike", bike);
    await p.$eval("#sg-hq", f => f.requestSubmit()); await sleep(250);
    return p.evaluate(() => ({ n: document.querySelectorAll("#sg-hq-res .sg-hq-item, #sg-hq-res .sg-hq-rdv").length,
      diffs: document.querySelectorAll("#sg-hq-res .sg-pr-why").length, wider: !!document.querySelector("#sg-hq-res .sg-pr-wider"),
      text: document.querySelector("#sg-hq-res").innerText }));
  };

  let r = await ask("dim6", "08:30", "namur", 27, "route");
  ok(r.n >= 1 && r.diffs === r.n, "dimanche à Namur : " + r.n + " propositions, chacune avec ses écarts");
  r = await ask("mer2", "10:00", "tournai", 30, "route");
  ok(r.n >= 1 && r.wider && /Autre jour/.test(r.text), "mercredi à Tournai, rien ce jour-là : on élargit (autre jour) et on le dit (" + r.n + ")");
  r = await ask("dim6", "09:00", "namur", 22, "gravel");
  const bike = await p.$$eval("#sg-hq-res .sg-pr-bike", els => els.map(e => ({ t: e.innerText, red: getComputedStyle(e).color })));
  ok(bike.length >= 1 && /Ça te va/.test(bike[0].t) && bike[0].red === "rgb(179, 38, 30)", "autre type de vélo : en rouge, avec « Ça te va ? »");
  const before = r.n, gone = await p.$eval("[data-pr-no]", b => b.getAttribute("data-pr-no"));
  await p.click("[data-pr-no]"); await sleep(250);
  ok(!(await p.$('#sg-hq-res [data-go="groupe-' + gone + '"]')), "« Non, merci » retire la proposition (" + before + " → reste au moins une)");

  // Beaucoup de sorties pile dans le filtre : jusqu'à dix, toutes « dans le filtre » (tolérance ±2 km/h)
  await p.evaluate(() => { for (let i = 0; i < 12; i++) GROUPES.push({ id: "t" + i, nom: "Test " + i, lieu: "namur", jour: "sam5", heure: "10:00", duree: 2, allure: 30 + (i % 3), max: 10, velo: "route", deniv: 300, temp: "", nerv: 2, membres: [["Zoé", "T.", 30, 5]], msgs: [] }); });
  r = await ask("sam5", "10:00", "namur", 31, "route");
  ok(r.n === 10 && !r.wider, "12 sorties dans le filtre : 10 proposées, sans élargir (" + r.n + ")");
  const tol = await p.$$eval("#sg-hq-res .sg-pr-why li.tol", els => els.map(e => e.innerText));
  ok(tol.some(t => /Allure 30|Allure 32/.test(t)) && !/Allure 3[02] km\/h \(toi 31\)[^]*≠/.test(r.text), "±1 km/h : compté dans le filtre, mais l'écart est dit (≈)");

  // RDV habituel du même jour à moins d'une heure : toujours ajouté, avec ses écarts
  const added = await p.evaluate(() => { const wd = new Date(JOURS.sam5 + "T12:00:00").getDay(); RDVS.push({ id: "rt", ville: "Namur test", spot: "Pont de Jambes", wd: wd, h: "10:45", allure: 28, lat: LIEUX.namur.lat, lng: LIEUX.namur.lng, saison: 0 }); return true; });
  r = await ask("sam5", "10:00", "namur", 31, "route");
  ok(added && /Namur test/.test(r.text) && /45 min/.test(r.text), "RDV habituel à 45 min de l'heure cherchée : proposé, écart d'heure indiqué");

  // Textes dans les quatre langues
  const langs = await p.evaluate(() => ["fr", "nl", "en", "de"].every(l => SG_PR_T[l] && Object.keys(SG_PR_T.fr).every(k => SG_PR_T[l][k])));
  ok(langs, "textes des propositions en FR, NL, EN, DE");
  ok(errors.length === 0, "aucune erreur JS " + (errors.join(" | ") || ""));
  await browser.close();
})();
