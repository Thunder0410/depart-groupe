// Formulaire « Lancer mon groupe » : « En virtuel » seulement pour le vélo et la course, options adaptées au sport,
// covoiturage au départ de la commune choisie (tous sports), avec le rappel « sans bénéfice ».
const { chromium, next } = require("./aide.js");
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push("console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", "Hugo"); await p.fill("#a-email", "hugo.options@test.be"); await p.fill("#a-pwd", "motdepasse123");
  for (let i = 0; i < 3; i++) { await next(p); await sleep(400); }
  await sleep(2500); await hide(p);
  const want = { "": [true, ["balai", "ravito", "meca", "covoit"]], "course/": [true, ["ravito", "covoit"]], "rando/": [false, ["covoit"]], "natation/": [false, ["covoit"]], "muscu/": [false, ["covoit"]], "padel/": [false, ["covoit"]] };
  for (const [path, [virt, sup]] of Object.entries(want)) {
    await p.goto(BASE + path + "#publier"); await sleep(2200); await hide(p); await p.evaluate(() => { location.hash = "accueil"; }); await sleep(200); await p.evaluate(() => { location.hash = "publier"; }); await sleep(900);
    await p.evaluate(() => { const d = document.querySelector("#f details.lv-more"); if (d) d.open = true; });   // « Plus d'options »
    const r = await p.evaluate(() => { const w = document.querySelector('#f input[name="where"]'), fs = w && w.closest("fieldset");
      return { virt: !!fs && fs.checkVisibility(), sup: [...document.querySelectorAll("#f [data-sup]")].map(x => x.dataset.sup) }; });
    ok(r.virt === virt && JSON.stringify(r.sup) === JSON.stringify(sup), (path || "velo/") + " : « En virtuel » " + (virt ? "proposé" : "masqué") + ", options " + sup.join(", "));
  }
  // Padel : covoiturage au départ de la commune choisie, rappel « sans bénéfice »
  ok(await p.evaluate(() => { const l = document.querySelector('#f [data-sup-l="covoit"]'), sel = document.querySelector("#f #lieu");
    return /Covoiturage au départ de/.test(l.textContent) && l.textContent.indexOf(LIEUX[sel.value].nom.fr) > 0 && document.querySelector("#f .sup-cov").hidden; }), "padel : « Covoiturage au départ de <commune choisie> », rappel caché tant que ce n'est pas coché");
  await p.click('#f label:has([data-sup="covoit"])'); await sleep(200);
  ok(await p.evaluate(() => { const h = document.querySelector("#f .sup-cov"); return !h.hidden && /Pas de bénéfice/.test(h.textContent) && /jamais au domicile/.test(h.textContent); }), "coché : rappel (lieu public, jamais au domicile, pas de bénéfice)");
  // au padel, la commune vient du club choisi
  const other = await p.evaluate(() => { const cur = document.querySelector("#f #lieu").value, c = PADEL_CLUBS.find(c => c.town !== cur && document.querySelector(`#f [data-pp-club="${c.id}"]`)), x = document.querySelector('#f [data-pp-club="' + c.id + '"]'); x.checked = true; x.dispatchEvent(new Event("change", { bubbles: true })); return LIEUX[c.town].nom.fr; });
  await sleep(400);
  ok(await p.evaluate(n => document.querySelector('#f [data-sup-l="covoit"]').textContent.indexOf(n) > 0, other), "changer de commune met à jour « Covoiturage au départ de " + other + " »");
  // Base : 'covoit' accepté, valeur inconnue refusée ; fiche du groupe
  const res = await p.evaluate(async () => { const d = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    const a = await SG_LV.sb.from("rides").insert({ sport: "padel", lieu: "namur", jour: d, heure: "18:00", duree: 1.5, allure: 25, max: 4, support: ["covoit"] }).select("id");
    const b = await SG_LV.sb.from("rides").insert({ sport: "padel", lieu: "namur", jour: d, heure: "19:00", duree: 1.5, allure: 25, max: 4, support: ["taxi"] }).select("id");
    return { ok: !a.error && a.data[0].id, bad: !!b.error }; });
  ok(!!res.ok && res.bad, "base : covoiturage accepté, option inconnue refusée");
  await p.reload(); await sleep(2500); await hide(p); await p.evaluate(id => { location.hash = "groupe-" + id; }, res.ok); await sleep(1200);
  ok(await p.evaluate(() => /Covoiturage au départ de Namur/.test(document.getElementById("main").textContent) && !!document.querySelector("#main .sup-cov")), "fiche du groupe : « 🚗 Covoiturage au départ de Namur » et le rappel");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
