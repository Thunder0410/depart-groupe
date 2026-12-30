// Ouverture au monde (28/12/2026) : connexion Google sans case avant le bouton, création en 5 champs en moins d'une minute,
// sorties à Lille, Luxembourg et Aix-la-Chapelle retrouvées dans un rayon de 50 km autour de chacune, heures locales, langue du navigateur, miles.
// Les services d'adresses (Photon, Open-Meteo) sont simulés : leurs réponses ont la forme de leur documentation.
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py (copie du site), base remise à zéro, node server.js <site> 8787, node e2e-monde.js
const { chromium, devices } = require("./aide.js");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/", SHOTS = process.env.SHOTS || "";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t) => { console.log((c ? "OK   " : "ÉCHEC ") + t); if (!c) bad++; };
const errors = [];
const TOWNS = {
  lille: { name: "Lille", latitude: 50.63297, longitude: 3.05858, country_code: "FR", timezone: "Europe/Paris", admin1: "Hauts-de-France" },
  luxembourg: { name: "Luxembourg", latitude: 49.60982, longitude: 6.13268, country_code: "LU", timezone: "Europe/Luxembourg", admin1: "Luxembourg" },
  aachen: { name: "Aachen", latitude: 50.77664, longitude: 6.08342, country_code: "DE", timezone: "Europe/Berlin", admin1: "Nordrhein-Westfalen" },
  "aix-la-chapelle": { name: "Aix-la-Chapelle", latitude: 50.77664, longitude: 6.08342, country_code: "DE", timezone: "Europe/Berlin", admin1: "Rhénanie-du-Nord-Westphalie" },
  roubaix: { name: "Roubaix", latitude: 50.69421, longitude: 3.17456, country_code: "FR", timezone: "Europe/Paris", admin1: "Hauts-de-France" },
  london: { name: "London", latitude: 51.50853, longitude: -0.12574, country_code: "GB", timezone: "Europe/London", admin1: "England" }
};
const F = (name, street, nr, city, cc, lat, lng, o) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: { name, street, housenumber: nr, city, countrycode: cc, country: cc, postcode: "0000", type: "house", osm_key: "railway", osm_value: "station", ...o } });
const ADDR = {
  "gare lille": F("Gare Lille-Flandres", "Place des Buisses", "", "Lille", "FR", 50.6362, 3.0705),
  "gare de luxembourg": F("Gare de Luxembourg", "Place de la Gare", "11", "Luxembourg", "LU", 49.5999, 6.1342),
  "aachen hbf": F("Aachen Hauptbahnhof", "Bahnhofplatz", "2a", "Aachen", "DE", 50.7678, 6.0913),
  "hyde park corner": F("Hyde Park Corner", "Knightsbridge", "", "London", "GB", 51.5027, -0.1527)
};
let geoDown = false;
async function mock(ctx) {
  const cors = { "access-control-allow-origin": "*" }, asked = ctx.asked = [];
  await ctx.route("https://geocoding-api.open-meteo.com/**", r => { asked.push(r.request().url()); if (geoDown) return r.abort(); const q = new URL(r.request().url()).searchParams.get("name").toLowerCase();
    r.fulfill({ json: { results: Object.keys(TOWNS).filter(k => k.startsWith(q) || q === k).map(k => TOWNS[k]) }, headers: cors }); });
  await ctx.route("https://photon.komoot.io/**", r => { asked.push(r.request().url()); if (geoDown) return r.abort(); const q = (new URL(r.request().url()).searchParams.get("q") || "").toLowerCase();
    r.fulfill({ json: { features: Object.keys(ADDR).filter(k => k.startsWith(q)).map(k => ADDR[k]) }, headers: cors }); });
  await ctx.route("https://api.open-meteo.com/**", r => r.fulfill({ json: {}, headers: cors }));
}
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
async function open(b, o, path) { const ctx = await b.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", ...o }); await mock(ctx); const p = await ctx.newPage(); p.ctx = ctx; p.setDefaultTimeout(8000);
  p.on("pageerror", e => errors.push(e.message)); p.on("dialog", d => d.accept()); await p.goto(BASE + (path || "")); await sleep(1500); await hide(p); return p; }
async function signup(p, prenom, email) { await p.evaluate(() => SG_QUICK()); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.click("[data-q-go]"); await p.waitForSelector("#g-first");
  await p.fill("#g-first", prenom); await p.click("[data-g-done]"); await sleep(2200); await hide(p); }
async function choose(p, id, text) { await p.click("#" + id + "-q"); await p.fill("#" + id + "-q", text); await p.waitForSelector("#" + id + "-sug li[data-i='0'] b"); await sleep(450); await p.locator("#" + id + "-sug li[data-i='0']").tap(); await sleep(250); }
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(700); };
const visible = p => p.evaluate(() => [...document.querySelectorAll("#f input, #f select, #f textarea")].filter(e => e.type !== "hidden" && e.checkVisibility({ contentVisibilityAuto: true })).map(e => e.id || e.name));
(async () => {
  await db.query(`update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot'`);
  const b = await chromium.launch();

  /* ---------- 1. Connexion ---------- */
  const g = await open(b); await g.evaluate(() => SG_LOGIN()); await sleep(300);
  ok(await g.evaluate(() => { const e = document.getElementById("sglegal"); return !!e.querySelector("[data-google]") && !e.querySelector("[data-google]").disabled && !e.querySelector("input[type=checkbox]") && /En continuant, tu acceptes les conditions d'utilisation/.test(e.querySelector(".sga-gbox").textContent) && e.querySelectorAll(".sga-gbox a[data-legal]").length === 2; }),
    "connexion : aucune case, bouton Google actif, phrase avec les deux liens dessous");
  await g.click(".sga-gbox a[data-legal=terms]"); await sleep(200); const doc = await g.evaluate(() => (document.getElementById("sgldoc") || {}).textContent || ""); await g.keyboard.press("Escape");
  ok(doc.length > 2000 && await g.evaluate(() => !document.getElementById("sgldoc") && !document.getElementById("sglegal").hidden), "les conditions s'ouvrent par-dessus et la page de connexion reste en place");
  await g.evaluate(() => SG_QUICK()); await sleep(300);
  await g.fill("#a-email", "x@test.be"); await g.fill("#a-pwd", "motdepasse123");
  g.setDefaultTimeout(8000);
  ok(await g.evaluate(() => { const c = document.querySelectorAll("#sglegal input[type=checkbox]"), a = document.querySelector("#a-age"), q = document.querySelector("[data-q-go]"); return c.length === 1 && q.getAttribute("aria-disabled") === "true" && a.getBoundingClientRect().bottom < q.getBoundingClientRect().top; }), "inscription par e-mail : une seule case (18 ans), au-dessus du bouton grisé");
  await g.click("[data-q-go]", { force: true }); await sleep(200);
  ok(await g.evaluate(() => /Coche la case ci-dessus pour continuer/.test(document.querySelector(".sga-gate-msg").textContent) && getComputedStyle(document.querySelector(".sga-gate")).borderTopColor === "rgb(198, 40, 40)" && document.activeElement.id === "a-age"), "bouton cliqué sans la case : message, contour rouge, case en vue");
  if (SHOTS) await g.screenshot({ path: SHOTS + "/case-oubliee-mobile.png" });
  await g.click("[data-google]"); await g.waitForSelector("#g-first", { timeout: 9000 }); await hide(g);
  ok(await g.evaluate(() => !document.querySelector("#a-age").checked && !document.querySelector("#a-news").checked && !document.querySelector("#a-mailback").checked), "retour de Google : case 18 ans demandée une fois, e-mails facultatifs décochés");
  await g.click("[data-g-done]", { force: true }); await sleep(400);
  ok(await g.evaluate(() => !!document.querySelector("#g-first") && !!document.querySelector(".sga-gate.bad")), "sans la case 18 ans, le compte Google n'est pas terminé");
  await g.check("#a-age"); await g.click("[data-g-done]"); await sleep(2000);
  const pr = (await db.query("select settings from private_profiles")).rows[0].settings;
  ok(pr.accept && pr.accept.adult === true && pr.accept.terms === await g.evaluate(() => SG_TERMS_VERSION) && Date.now() - new Date(pr.accept.at) < 60000 && pr.accept.via === "google" && pr.news === false && pr.mailBack === false, "date et version des conditions enregistrées ; aucun e-mail facultatif accepté d'office");

  /* ---------- 2. Création en 5 champs ---------- */
  const a = await open(b); await signup(a, "Alix", "alix@test.be");
  const RIDES = [["Lille", "gare lille", "lille"], ["Luxembourg", "gare de luxembourg", "luxembourg"], ["Aix-la-Chapelle", "aachen hbf", "aix"]], ids = {}; let day = "";
  for (const [ville, adr] of RIDES) {
    const t0 = Date.now(); await go(a, "accueil"); await a.evaluate(() => { SG_HQ.asked = false; }); await go(a, "publier");
    if (ville === "Lille") { const v = await visible(a); ok(v.join() === "jour,heure,lieu-q,allure,max", "champs visibles : " + v.join(", ")); if (SHOTS) await a.screenshot({ path: SHOTS + "/creation-5-champs-mobile.png", fullPage: true }); }
    if (ville === "Luxembourg") ok(await a.evaluate(() => document.querySelector("#lieu-q").value === "Gare Lille-Flandres" && !document.querySelector("#f .lv-more").open), "dernier lieu utilisé proposé d'office");
    day = await a.evaluate(() => { const j = document.querySelector("#jour"); j.value = j.options[2].value; document.querySelector("#heure").value = "10:00"; j.dispatchEvent(new Event("input", { bubbles: true })); return j.value; });
    await choose(a, "lieu", adr);
    ok(await a.evaluate(() => !!SG_PINS.ride && document.querySelector('[data-pin-box="ride"]').checkVisibility()), ville + " : adresse choisie, point exact placé tout seul");
    if (SHOTS && ville === "Lille") await a.screenshot({ path: SHOTS + "/creation-lieu-choisi-mobile.png", fullPage: true });
    await a.click("#f button[type=submit]"); await sleep(1800); ids[ville] = await a.evaluate(() => location.hash.slice(8));
    ok(/^[0-9a-f-]{36}$/.test(ids[ville]) && Date.now() - t0 < 60000, ville + " : sortie créée en " + Math.round((Date.now() - t0) / 1000) + " s (robot)");
  }
  const rows = (await db.query("select ville, pays, tz, lat, lng, rdv, to_char(jour,'YYYY-MM-DD') j, to_char(heure,'HH24:MI') h, starts_at from rides order by created_at")).rows;
  ok(rows.map(r => r.ville + "/" + r.pays + "/" + r.tz).join() === "Lille/FR/Europe/Paris,Luxembourg/LU/Europe/Luxembourg,Aachen/DE/Europe/Berlin", "base : ville, pays et fuseau, " + rows.map(r => r.ville + " " + r.pays).join(", "));
  ok(rows.every(r => r.j === day && r.h === "10:00" && Math.abs(r.starts_at - new Date(day + "T10:00:00+01:00")) < 3600001) && Math.abs(rows[0].lat - 50.6362) < 1e-4, "base : heure locale, instant UTC et coordonnées exactes");

  /* ---------- 3. Recherche à 50 km autour de chaque ville ---------- */
  const s = await open(b);
  for (const [ville, , q] of RIDES) {
    await go(s, "accueil"); await s.selectOption("#hq-day", day); await s.fill("#hq-time", "10:00"); await choose(s, "hq-from", q); await s.selectOption("#hq-rayon", "50"); await s.click("#sg-hq button[type=submit]"); await sleep(400);
    const r = await s.evaluate(id => { const L = SG_HQ_LIST().list.filter(x => x.g), me = L.find(x => x.g.id === id), strict = L.filter(x => !x.wide).map(x => x.g.id), c = document.querySelector('#sg-hq-res a[href="#groupe-' + id + '"], #sg-hq-res [data-go="groupe-' + id + '"]'), t = document.getElementById("sg-hq-res").innerText; return { me: !!me && me.g.id === L[0].g.id, strict, seen: !!c, h: me && me.g.heure, t }; }, ids[ville]);
    ok(r.me && r.strict.length === 1 && r.strict[0] === ids[ville] && r.h === "10:00" && /10:00/.test(r.t), "50 km autour de " + ville + " : sa sortie en premier, seule dans le rayon, à 10:00");
    if (SHOTS) await s.screenshot({ path: SHOTS + "/recherche-" + q + "-mobile.png", fullPage: true });
  }
  await go(s, "accueil"); await choose(s, "hq-from", "roubaix");
  const cnt = async km => { await s.selectOption("#hq-rayon", String(km)); await s.click("#sg-hq button[type=submit]"); await sleep(300); return s.evaluate(id => SG_HQ_LIST().list.filter(x => x.g && x.g.id === id && !x.wide).length, ids.Lille); };
  ok(await cnt(5) === 0 && await cnt(10) === 0 && await cnt(25) === 1, "Roubaix (11 km de Lille) : pas dans 5 ni 10 km, trouvée à 25 km");
  ok(s.ctx.asked.every(u => !/alix|test\.be|uid|token/i.test(u)), "les services d'adresses ne reçoivent que le texte tapé");
  await s.fill("#hq-from-q", "zzzz"); await sleep(600); await s.keyboard.press("Tab"); await s.click("#sg-hq button[type=submit]"); await sleep(300);
  ok(await s.evaluate(() => document.querySelector('[data-place="hq-from"]').dataset.bad === "1"), "ville tapée mais pas choisie : l'envoi est bloqué et la liste rouverte");
  geoDown = true; await s.evaluate(() => { SG_GEO.mem = {}; }); await s.fill("#hq-from-q", "Mons"); await sleep(700);
  ok(await s.evaluate(() => [...document.querySelectorAll("#hq-from-sug li b")].some(x => x.textContent === "Mons")), "services d'adresses en panne : les villes connues restent proposées"); geoDown = false;

  /* ---------- 4. Heures : Londres vue de Bruxelles, Lille vue de New York ---------- */
  await go(a, "accueil"); await go(a, "publier"); await a.evaluate(d => { document.querySelector("#jour").value = d; document.querySelector("#heure").value = "10:00"; }, day); await choose(a, "lieu", "hyde park corner");
  ok(/Heure de London \(11:00 chez toi\)/.test(await a.textContent("#tz-line")), "création à Londres : « " + (await a.textContent("#tz-line")).trim() + " »");
  await a.click("#f button[type=submit]"); await sleep(2500); const lon = await a.evaluate(() => location.hash.slice(8)); await a.reload(); await sleep(2500); await hide(a);
  let t = await a.evaluate(() => document.getElementById("main").innerText); ok(/11:00/.test(t) && /10:00 sur place/.test(t), "Bruxelles voit 11:00, et « 10:00 sur place »");
  ok((await db.query("select to_char(starts_at at time zone 'UTC','HH24:MI') u, tz from rides where id=$1", [lon])).rows[0].u === "10:00", "Londres : 10:00 locales = 10:00 UTC en base");
  await a.evaluate(() => { const d = document.querySelector("#main details [data-ge=heure]"); if (d) d.closest("details").open = true; });
  ok(await a.evaluate(() => (document.querySelector("#main [data-ge=heure]") || {}).value === "10:00"), "modifier la sortie : l'heure reste celle du lieu");
  const ny = await open(b, { timezoneId: "America/New_York", locale: "en-US" }, "#groupe-" + ids.Lille); await sleep(800); t = await ny.evaluate(() => document.getElementById("main").innerText);
  ok(/04:00/.test(t) && /10:00 local time/.test(t), "New York voit 04:00, « 10:00 local time »");

  /* ---------- 5. Langue du navigateur, textes ---------- */
  const words = "les des une avec pour dans sortie sorties groupe heure ville rejoindre créer ton tes lieu départ niveau voir modifier annuler retour aucun aucune est pas sur cette qui vous votre choisir prochain semaine";
  const same = { nl: ["niveau"], de: ["des", "niveau"], en: [] };   /* mots identiques dans l'autre langue */
  for (const [loc, l, w] of [["nl-NL", "nl", /Wanneer/], ["de-DE", "de", /Wann/], ["en-GB", "en", /When/], ["es-ES", "fr", /Quand/]]) {
    const p = await open(b, { locale: loc }); const got = await p.evaluate(() => [LANG, document.documentElement.lang, document.getElementById("main").innerText]);
    ok(got[0] === l && w.test(got[2]), "navigateur en " + loc + " : site en " + got[0]);
    if (l === "fr") { await p.click('#sgfoot [data-foot-lang="de"]'); await sleep(300); ok(await p.evaluate(() => LANG === "de" && /Wann/.test(document.getElementById("main").innerText)), "langue changée au pied de page"); continue; }
    await signup(p, "Kim", l + "@test.be"); const left = [], FRW = new RegExp("(?:^|[\\s(«'’])(?:" + words.split(" ").filter(w => !same[l].includes(w)).join("|") + ")(?=$|[\\s.,:;!?)»])", "i");
    const scan = async (n, sel) => { const x = await p.evaluate(sel => { const e = document.querySelector(sel), o = []; if (!e) return ["absent"]; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const q = n.parentElement; if (q.closest("script,style,[data-own],.sgf-lang,option[value],#sgl-doc")) continue; o.push(n.textContent.trim()); }
        e.querySelectorAll("[placeholder],[aria-label],[title]").forEach(x => ["placeholder", "aria-label", "title"].forEach(a => x.getAttribute(a) && o.push(x.getAttribute(a)))); return o.filter(Boolean); }, sel); x.filter(s => !/Place des Buisses|Gare Lille/.test(s) && FRW.test(s) || s === "absent").forEach(s => left.push(n + " : " + s.slice(0, 90))); };
    for (const h of ["accueil", "semaine", "mes-sorties", "trouver", "publier", "rdv", "cyclos", "groupe-" + ids.Lille]) { await go(p, h); await p.evaluate(() => document.querySelectorAll("#main details").forEach(d => { d.open = true; })); await scan(h, "#main"); }
    await p.evaluate(() => SG_PROFILE()); await sleep(300); await scan("profil", "#sglegal .sgl-body"); await p.evaluate(() => { document.getElementById("sglegal").hidden = true; }); await scan("pied", "#sgfoot");
    ok(!left.length, l + " : aucun texte français resté" + (left.length ? "\n        " + [...new Set(left)].slice(0, 25).join("\n        ") : ""));
    if (SHOTS) { await go(p, "publier"); await p.screenshot({ path: SHOTS + "/creation-" + l + "-mobile.png", fullPage: true }); }
  }

  /* ---------- 6. Miles ---------- */
  await a.evaluate(() => SG_PROFILE()); await sleep(300); await a.selectOption("#p-units", "mi"); await a.click("#sglegal [data-save]"); await sleep(1500); await go(a, "publier");
  ok(/mph/.test(await a.textContent("#o-allure")) && (await db.query("select settings->>'units' u from private_profiles f join profiles p using(id) where p.prenom='Alix'")).rows[0].u === "mi", "profil en miles : « " + await a.textContent("#o-allure") + " »");
  ok((await a.evaluate(() => document.querySelector("#allure").value)) === "27", "la valeur enregistrée reste en km/h");
  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " : " + [...new Set(errors)].join(" | ") : ""));
  await b.close(); await db.end(); console.log(bad ? bad + " échec(s)" : "Tout est bon"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("ÉCHEC", e); process.exit(1); });
