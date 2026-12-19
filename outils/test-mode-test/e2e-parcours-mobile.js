// Parcours complet d'un nouveau venu sur téléphone, en français, mode test (docs/strategie-test.md, point 8).
// Vélo : découverte, inscription, « Quand veux-tu rouler ? », lancer son groupe, Ma semaine, RDV, groupe, avis.
// Padel : inscription, « Quand veux-tu jouer ? », Ma semaine et partie de 4.
// Captures dans SHOTS (par défaut ./captures-parcours). Pour chaque écran : pas de défilement horizontal, pas d'erreur JS,
// pas de mot anglais oublié, boutons d'au moins 40 px de haut.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const fs = require("fs");
const ROOT = "http://localhost:8787/", OUT = process.env.SHOTS || __dirname + "/captures-parcours";
fs.mkdirSync(OUT, { recursive: true });
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = [], notes = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const EN = /\b(Loading|Submit|Cancel|undefined|NaN|null|Error)\b/;
async function screen(p, name) {
  await sleep(500);
  const r = await p.evaluate(EN => {
    const main = document.getElementById("main") || document.body, t = main.innerText;
    const small = [...document.querySelectorAll("#main button, #main .btn, #main a.btn")].filter(b => b.checkVisibility() && b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 40 && !b.closest(".chipsel,.sg-fr-sc,.seg,.ib,.stars") && !b.classList.contains("ib")).map(b => b.textContent.trim().slice(0, 25));
    return { hs: document.documentElement.scrollWidth > window.innerWidth + 1, en: (t.match(EN) || [])[0] || "", small: [...new Set(small)].slice(0, 4) };
  }, EN.source ? new RegExp(EN.source) : EN).catch(() => ({}));
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  if (r.hs) notes.push(`${name} : défilement horizontal`);
  if (r.en) notes.push(`${name} : mot à traduire « ${r.en} »`);
  if (r.small && r.small.length) notes.push(`${name} : boutons de moins de 40 px (${r.small.join(", ")})`);
  return r;
}
async function newcomer(browser, sub, first, email) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE", timezoneId: "Europe/Brussels" });
  const p = await ctx.newPage(); p.on("pageerror", e => errors.push(sub + " : " + e.message));
  await p.goto(ROOT + sub); await sleep(1800);
  return p;
}
async function signup(p, first, email, look, prefix) {
  await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(300);
  await p.fill("#a-first", first); await p.fill("#a-last", "Testeur"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms"); await screen(p, prefix + "-02-inscription-1");
  await p.click("#sglegal [data-next]"); await sleep(400); await screen(p, prefix + "-03-inscription-2");
  await p.click("#sglegal [data-next]"); await sleep(400);
  if (look) await p.fill("#a-look", look);
  await screen(p, prefix + "-04-inscription-3");
  await p.click("#sglegal [data-next]"); await sleep(2800);
  const intro = await p.evaluate(() => { const i = document.getElementById("intro"); return !!i && !i.hidden; });
  if (intro) { await screen(p, prefix + "-05-presentation"); await p.evaluate(() => { document.getElementById("intro").hidden = true; }); }
}
(async () => {
  const browser = await chromium.launch();
  // ---------- Vélo ----------
  const t0 = Date.now();
  const v = await newcomer(browser, "", "Camille", "camille.parcours@test.be");
  await screen(v, "velo-01-accueil-visiteur");
  ok(await v.evaluate(() => !document.getElementById("sg-gate") && /Regarde ce qui se prépare/.test((document.querySelector("#main .sgv-banner") || {}).innerText || "")), "vélo, visiteur : accueil visible avec le bandeau « Regarde ce qui se prépare » (19/12/2026)");
  await signup(v, "Camille", "camille.parcours@test.be", "Maillot vert, vélo noir", "velo");
  ok(await v.evaluate(() => SG_LOGGED() && ME.prenom === "Camille"), "vélo : inscription en 3 étapes");
  const look = (await db.query("select settings->>'look' l from private_profiles p join auth.users u on u.id = p.id where u.email = 'camille.parcours@test.be'")).rows[0];
  ok(look && look.l === "Maillot vert, vélo noir", "vélo : « Comment me reconnaître » enregistré dès l'inscription");
  await v.evaluate(() => { location.hash = "accueil"; }); await sleep(700);
  await screen(v, "velo-06-accueil-membre");
  const day = await v.evaluate(() => WEEK.find(k => new Date(k + "T12:00:00Z").getUTCDay() === 6) || WEEK[3]);
  await v.selectOption("#hq-day", day); await v.fill("#hq-time", "09:00");
  await v.click("#sg-hq button[type=submit]"); await sleep(1000);
  await screen(v, "velo-07-propositions");
  ok(await v.evaluate(() => !!document.querySelector(".sg-hq-res")), "vélo : une liste de propositions (ou « Lance ton propre groupe »)");
  // Rien ne colle (site vide) : lancer son groupe en dernier recours
  const lead = await v.$(".sg-hq-lead [data-go=publier]");
  ok(!!lead, "vélo, site vide : « Lance ton propre groupe » proposé en dernier recours");
  const tp = Date.now(); await lead.click(); await sleep(800);
  await screen(v, "velo-08-publier");
  ok(await v.evaluate(() => { const w = document.querySelector('input[name="where"]'); return !w || !w.checkVisibility(); }), "vélo : formulaire court, sans « En virtuel » ni invitation");
  await v.fill("#lv-rdv", "Grand-Place de Tournai, devant le beffroi"); await v.evaluate(() => { SG_PINS.ride = {lat:50.606414, lng:3.388203}; });
  await v.click("#f button[type=submit]"); await sleep(2500);
  const pubS = Math.round((Date.now() - tp) / 1000);
  const ride = (await db.query("select id, rdv from rides where sport = 'velo' order by created_at desc limit 1")).rows[0];
  ok(ride && /beffroi/.test(ride.rdv), `vélo : groupe publié (robot : ${pubS} s depuis « Lance ton groupe » ; à chronométrer avec 5 testeurs)`);
  await screen(v, "velo-09-mon-groupe");
  ok(await v.evaluate(() => /^#groupe-/.test(location.hash)), "vélo : arrive sur la page de son groupe");
  await sleep(9000); const fr = await v.$("#sg-fr");
  if (fr) { await screen(v, "velo-10-avis-decouverte"); await v.click("#sg-fr [data-fr-later]"); }
  for (const [h, n] of [["semaine", "11-ma-semaine"], ["rdv", "12-rdv-habituels"], ["mes-sorties", "13-mes-sorties"]]) {
    await v.evaluate(h => { location.hash = h; }, h); await sleep(900); await screen(v, "velo-" + n);
  }
  await v.click("#sgm-btn").catch(() => {}); await sleep(500); await screen(v, "velo-14-menu");
  ok(await v.evaluate(() => { const s = document.getElementById("sgm-sheet"); return !!s && !/Plus|Défis|Parrain/.test(s.innerText); }), "vélo : menu sans Plus, défis ni parrainage");
  await v.keyboard.press("Escape").catch(() => {});
  await v.evaluate(() => SG_PROFILE()); await sleep(600); await screen(v, "velo-15-mon-profil");
  ok(await v.evaluate(() => !!document.querySelector("#p-look") && document.querySelector("#p-look").value === "Maillot vert, vélo noir"), "vélo : « Comment me reconnaître » modifiable dans Mon profil");
  await v.evaluate(() => { document.getElementById("sglegal").hidden = true; });
  // ---------- Padel ----------
  const p = await newcomer(browser, "padel/", "Noah", "noah.parcours@test.be");
  await screen(p, "padel-01-accueil-visiteur");
  ok(await p.evaluate(() => !document.getElementById("sg-gate") && !!document.querySelector("#main .sgv-banner") && SPORT_KEY === "padel"), "padel, visiteur : accueil du site padel visible avec le bandeau visiteur");
  await signup(p, "Noah", "noah.parcours@test.be", "", "padel");
  await p.evaluate(() => { location.hash = "accueil"; }); await sleep(700);
  await p.click("#sg-hq button[type=submit]"); await sleep(1000); await screen(p, "padel-06-propositions");
  await p.evaluate(() => { location.hash = "semaine"; }); await sleep(1200); await screen(p, "padel-07-ma-semaine");
  ok(await p.evaluate(() => /parties de 4/.test((document.querySelector(".sg-pd-how") || {}).textContent || "")), "padel : Ma semaine explique la partie de 4 sans réservation");
  ok(await p.evaluate(() => !/réserv(er|ation) (un|le|du) terrain sur/i.test(document.body.innerText)), "padel : aucune promesse de réservation de terrain");
  ok(!errors.length, "aucune erreur JavaScript pendant les deux parcours" + (errors.length ? " : " + errors.join(" | ") : ""));
  console.log("DURÉE TOTALE (robot) :", Math.round((Date.now() - t0) / 1000), "s");
  console.log("REMARQUES :", notes.length ? "\n- " + [...new Set(notes)].join("\n- ") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
