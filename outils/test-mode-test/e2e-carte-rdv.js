/* Point exact du RDV sur une carte + notification « Infos pratiques » (02/12/2026)
   Base remise à zéro, construction en mode test (SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py), server.js lancé.
   Les tuiles OpenStreetMap sont bloquées ici (aucune requête ne sort) : on vérifie seulement qu'elles ne partent qu'après le clic. */
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = [], tiles = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
async function newPage(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" });
  await ctx.route(/tile\.openstreetmap\.org/, r => { tiles.push(name); r.fulfill({ status: 204, body: "" }); });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(name + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(name + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1200); await hideIntro(p); return p;
}
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function go(p, h) { await p.evaluate(h => { if (h === "rdv") rdvAccepted = true; if (location.hash === "#" + h) rerender(); else location.hash = h; }, h); await sleep(600); }
const text = p => p.evaluate(() => document.querySelector("#main").innerText);
const toastTxt = p => p.evaluate(() => { const t = document.getElementById("toast"); return t && !t.hidden ? t.textContent : ""; });
async function signup(p, prenom, nom, email) {
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms"); await p.click("#sglegal [data-next]"); await sleep(200);
  await p.selectOption("#a-region", "tournai"); await p.click("#sglegal [data-next]"); await sleep(200);
  await p.click("#sglegal [data-next]"); await sleep(3300); await hideIntro(p);
}
(async () => {
  const browser = await chromium.launch();
  // Reconnaissance d'une adresse précise
  const a = await newPage(browser, "A"); await signup(a, "Martin", "Martens", "martin@test.be");
  const adr = await a.evaluate(() => [SG_ADR_OK("Rue de la Gare 12, Tournai"), SG_ADR_OK("Kerkstraat 5"), SG_ADR_OK("12 avenue Louise"), SG_ADR_OK("3 Market Street"),
    SG_ADR_OK("Parking de l'église"), SG_ADR_OK("Grand-Place, devant le beffroi"), SG_ADR_OK("Rond-point N50"), SG_ADR_OK("Place, 7500 Tournai")]);
  ok(JSON.stringify(adr) === "[true,true,true,true,false,false,false,false]", "adresse précise reconnue (rue + numéro), descriptions vagues refusées " + JSON.stringify(adr));

  // 1. Publier avec un lieu vague : bloqué tant que le point n'est pas posé
  await go(a, "publier"); await a.evaluate(() => { const d = document.querySelector(".lv-more"); if (d) d.open = true; });
  ok(await a.evaluate(() => !!document.querySelector('[data-pin-box="ride"]')), "encart « Point exact du rendez-vous » sous le point de RDV");
  ok(tiles.length === 0, "aucune tuile OpenStreetMap chargée avant le clic");
  await a.fill("#ride-name", "Boucle de la carte"); await a.fill("#lv-rdv", "Parking de l'église de Rumes");
  ok(await a.evaluate(() => document.querySelector('[data-pin-box="ride"]').classList.contains("pin-need")), "lieu vague : l'encart demande de pointer");
  await a.click("#f button[type=submit]"); await sleep(600);
  ok((await toastTxt(a)).includes("Pointe sur la carte"), "publication bloquée avec un message clair");
  ok(await a.evaluate(() => !!document.querySelector('[data-pin-box="ride"] .pin-map')), "la carte s'ouvre d'elle-même");
  ok(tiles.length > 0, "tuiles demandées seulement après l'ouverture de la carte");
  let r = await db.query("select count(*)::int n from rides"); ok(r.rows[0].n === 0, "rien en base");
  // Clic sur la carte : point posé
  const box = await a.locator('[data-pin-box="ride"] .pin-map').boundingBox();
  await a.mouse.click(box.x + box.width / 2 + 40, box.y + box.height / 2 - 30); await sleep(300);
  const pin = await a.evaluate(() => SG_PINS.ride), ctr = await a.evaluate(() => sgPinCenter(demande.place || demande.lieu));
  ok(pin && pin.lat > ctr.lat && pin.lng > ctr.lng && Math.abs(pin.lat - ctr.lat) < 0.01 && Math.abs(pin.lng - ctr.lng) < 0.01, "point posé là où on clique (au nord-est du centre de la commune) " + JSON.stringify([pin, ctr]));
  ok((await a.locator('[data-pin-box="ride"]').innerText()).includes("Point placé"), "« ✓ Point placé » affiché");
  // Glisser ne pose pas de point
  await a.mouse.move(box.x + 60, box.y + 60); await a.mouse.down(); await a.mouse.move(box.x + 160, box.y + 120, { steps: 6 }); await a.mouse.up(); await sleep(200);
  ok(JSON.stringify(await a.evaluate(() => SG_PINS.ride)) === JSON.stringify(pin), "glisser la carte ne déplace pas le point");
  // Clavier : Entrée pose le point au centre
  await a.focus('[data-pin-box="ride"] .pin-map'); await a.keyboard.press("ArrowLeft"); await a.keyboard.press("Enter"); await sleep(200);
  const pin2 = await a.evaluate(() => SG_PINS.ride);
  ok(pin2 && JSON.stringify(pin2) !== JSON.stringify(pin), "au clavier, Entrée place le point");
  await a.click("#f button[type=submit]"); await sleep(2500);
  r = await db.query("select id, lat, lng, rdv from rides");
  ok(r.rows.length === 1 && Math.abs(r.rows[0].lat - pin2.lat) < 1e-6 && Math.abs(r.rows[0].lng - pin2.lng) < 1e-6, "sortie en base avec le point exact");
  const rideId = r.rows[0].id;
  ok(await a.evaluate(() => SG_PINS.ride === null), "point remis à zéro après la publication");
  await go(a, "groupe-" + rideId); await sleep(400);
  const href = await a.evaluate(() => { const l = document.querySelector('#main a[href*="google.com/maps"]'); return l ? l.href : ""; });
  ok(href.includes(String(pin2.lat)) && href.includes(String(pin2.lng)), "« Itinéraire » mène au point exact");
  ok((await text(a)).includes("Point exact placé sur la carte"), "la fiche dit que le point est exact");

  // 2. Adresse précise : publiée sans carte
  await go(a, "publier"); await a.evaluate(() => { const d = document.querySelector(".lv-more"); if (d) d.open = true; });
  await a.fill("#ride-name", "Boucle de l'adresse"); await a.fill("#lv-rdv", "Devant la boulangerie"); await a.fill("#lv-adr", "Rue de la Gare 12, Rumes");
  ok(!(await a.evaluate(() => document.querySelector('[data-pin-box="ride"]').classList.contains("pin-need"))), "adresse précise : le point devient facultatif");
  await a.click("#f button[type=submit]"); await sleep(2500);
  r = await db.query("select count(*)::int n from rides"); ok(r.rows[0].n === 2, "sortie avec adresse précise publiée sans point");

  // 3. RDV habituel : même règle
  await go(a, "rdv"); await sleep(300);
  ok(await a.evaluate(() => !!document.querySelector('[data-pin-box="spot"]')), "encart carte dans « Proposer un RDV habituel »");
  await a.fill("#rv-ville", "Rumes"); await a.fill("#rv-spot", "Parking du terrain de foot"); await a.check("#rv-ack");
  await a.click("#rdv-form button[type=submit]"); await sleep(500);
  r = await db.query("select count(*)::int n from rdv_spots"); ok(r.rows[0].n === 0 && (await toastTxt(a)).includes("Pointe sur la carte"), "RDV habituel vague bloqué sans point");
  const b2 = await a.locator('[data-pin-box="spot"] .pin-map').boundingBox();
  await a.mouse.click(b2.x + b2.width / 2, b2.y + b2.height / 2); await sleep(200);
  await a.click("#rdv-form button[type=submit]"); await sleep(2000);
  r = await db.query("select lat, lng from rdv_spots"); ok(r.rows.length === 1 && r.rows[0].lat != null, "RDV habituel en base avec le point exact");

  // 4. Notification « Infos pratiques »
  const b = await newPage(browser, "B"); await signup(b, "Sophie", "Leroy", "sophie@test.be");
  await go(b, "groupe-" + rideId); await b.click("#join"); await sleep(2500); await go(b, "accueil");
  await go(a, "groupe-" + rideId); await a.fill("#chat-txt", "Je prends des chambres à air"); await a.click("#chat button"); await sleep(2000);
  await b.reload(); await sleep(2800); await hideIntro(b);
  const items = await b.evaluate(() => SG_NITEMS().filter(i => i.ic === "msg").map(i => i.html));
  ok(items.length === 1 && items[0].includes("Infos pratiques") && items[0].includes("chambres"), "B notifié du message dans Infos pratiques");
  ok(await b.evaluate(() => !!document.querySelector("#sgnotif .sgn-n")), "pastille sur la cloche");
  // Réglage dans Mon profil
  await b.evaluate(() => SG_PROFILE()); await sleep(300);
  ok(await b.evaluate(() => document.getElementById("p-msg") && document.getElementById("p-msg").checked), "réglage « Infos pratiques » coché par défaut");
  await b.uncheck("#p-msg"); await b.click("#sglegal [data-save]"); await sleep(1500);
  r = await db.query("select settings->>'notifMsg' v from private_profiles p join profiles q using(id) where q.prenom='Sophie'");
  ok(r.rows[0].v === "false", "réglage enregistré en base");
  ok(await b.evaluate(() => SG_NITEMS().filter(i => i.ic === "msg").length === 0), "plus de notification une fois désactivé");
  // L'auteur n'est pas notifié de son propre message
  ok(await a.evaluate(() => SG_NITEMS().filter(i => i.ic === "msg").length === 0), "l'auteur n'est pas notifié de son message");

  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
