// Sorties prévues (sports/accueil.js, Ma semaine dans src/demo.html) sur la démo autonome (dist/, aucune base de données) :
// l'accueil commence par les groupes rejoints et les RDV habituels « Je participe » / « Peut-être », la réponse à un RDV
// est datée (prochaine date), et Ma semaine montre ces sorties en tête du jour avec 📌 sur le créneau.
//   python3 sports/build.py && node outils/test-mode-test/e2e-sorties-prevues.js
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
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.remove(); location.hash = "#accueil"; }); await sleep(200);
  let t = await p.$eval("#main", m => m.innerText);
  ok(/Tes sorties prévues/.test(t) && await p.$("#sg-hq-plan .card.ride"), "accueil : un groupe rejoint → « Tes sorties prévues » en cartes");
  ok(!/Ajouter une sortie/.test(t) && !(await p.$("#sg-hq")), "plus de « Ajouter une sortie » ni de formulaire : le bouton + suffit (Martin, 08/12)");
  const top = await p.evaluate(() => document.getElementById("sg-hq-plan").getBoundingClientRect().top > document.getElementById("sg-cal").getBoundingClientRect().top);
  ok(top, "le petit calendrier vient juste sous le titre, avant les sorties prévues (Martin, 17/12)");

  await p.evaluate(() => { rdvAccepted = true; location.hash = "#rdv"; }); await sleep(250);
  t = await p.$eval("#main", m => m.innerText);
  ok(/Ta réponse vaut pour dimanche \d+ décembre à 08:30/.test(t), "RDV : la date de la réponse est écrite (« Ta réponse vaut pour dimanche … à 08:30 »)");
  await p.click('[data-rsvp="r2|yes"]'); await sleep(200);
  t = await p.$eval("#main", m => m.innerText);
  ok(/Tu participes dimanche \d+ décembre à 08:30/.test(t), "« Je participe » → « Tu participes dimanche … à 08:30 »");
  await p.click('[data-rsvp="r1|maybe"]'); await sleep(200);
  await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(250);
  t = await p.$eval("#sg-hq-plan", m => m.innerText);
  ok(/Antoing/.test(t) && /tu participes/i.test(t) && /Taintignies/.test(t) && /peut-être/i.test(t), "accueil : les deux RDV s'ajoutent aux sorties prévues (participe et peut-être), datés");
  const order = await p.$$eval("#sg-hq-plan .time b", b => b.map(x => x.textContent));
  ok(order.length >= 3, "trois cartes prévues (" + order.join(", ") + ")");

  await p.evaluate(() => { location.hash = "#semaine"; }); await sleep(250);
  const wk = await p.evaluate(() => [...document.querySelectorAll(".week .day")].map(d => ({ h: d.querySelector("h3").textContent, plan: !!d.querySelector(".day-plan"), pin: d.querySelectorAll(".slot-plan").length, txt: (d.querySelector(".day-plan") || {}).innerText || "" })));
  const sun = wk.find(d => /dim/i.test(d.h)), sat = wk.find(d => /sam/i.test(d.h));
  ok(sun && sun.plan && sun.pin >= 1 && /Antoing/.test(sun.txt), "Ma semaine, dimanche : « Prévu » avec le RDV d'Antoing et 📌 sur le créneau");
  ok(sat && sat.plan && /Taintignies/.test(sat.txt) && /peut-être/i.test(sat.txt), "Ma semaine, samedi : le RDV « peut-être » de Taintignies");
  const g6 = await p.evaluate(() => { const g = GROUPES.find(x => x.id === "g6"); return !!document.querySelector('.week .day-plan [data-go="groupe-g6"]'); });
  ok(g6, "Ma semaine : le groupe rejoint apparaît dans « Prévu » de son jour");

  await p.evaluate(() => { joined.clear(); rdvResp.clear(); location.hash = "#semaine"; location.hash = "#accueil"; }); await sleep(250);
  t = await p.$eval("#main", m => m.innerText);
  ok(/Quand veux-tu rouler/.test(t) && !(await p.$("#sg-hq-plan")), "sans engagement : l'accueil reste « Quand veux-tu rouler ? »");
  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close();
})();
