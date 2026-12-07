// Revue de stabilité avant le test entre amis (mode test) : plusieurs membres qui utilisent le site en même temps,
// puis un « robot curieux » qui appuie sur chaque bouton de chaque écran, dans les 4 langues.
// Relève : erreurs JavaScript, requêtes refusées par la base (4xx/5xx), messages d'erreur affichés,
// textes non traduits (undefined, NaN, [object…]), et vérifie que chaque geste laisse une trace en base.
// Site construit avec SG_LIVE_URL=http://localhost:8787/sb (mode test), base vide, server.js relancé.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const BASE = "http://localhost:8787/";
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const errors = [], bad = [], notes = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const one = async (q, v) => (await db.query(q, v)).rows[0] || {};
const RAW = /\bundefined\b|\bNaN\b|\[object |\bnull\b(?! ?%)/;
async function page(browser, who, sub) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE", timezoneId: "Europe/Brussels" });
  const p = await ctx.newPage(); p.who = who;
  p.on("pageerror", e => errors.push(who + " : " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(who + " (console) : " + m.text().slice(0, 160)); });
  p.on("response", r => { if (r.status() >= 400 && /\/sb\//.test(r.url())) bad.push(who + " : " + r.status() + " " + r.request().method() + " " + r.url().replace(/.*\/sb\//, "").slice(0, 90)); });
  await p.goto(BASE + (sub || "")); await sleep(1600); await noIntro(p);
  return p;
}
const noIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; }).catch(() => {});
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(700); };
const main = p => p.evaluate(() => document.getElementById("main").innerText);
async function signup(p, first, email) {
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(250);
  await p.fill("#a-first", first); await p.fill("#a-last", "Testeur"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await noIntro(p);
}
async function ask(p, day, time) {
  await go(p, "accueil"); await p.selectOption("#hq-day", day); await p.fill("#hq-time", time);
  await p.click("#sg-hq button[type=submit]"); await sleep(1000);
}
// Robot curieux : appuie sur chaque bouton visible de l'écran (sauf effacer le compte / se déconnecter), revient, recommence.
const SKIP = "[data-del],[data-del-yes],[data-logout],[data-sport-go],a[href^='http'],a[href$='/'],a[download],[data-lang],.dasw *,[data-mfa-off],[data-leave-yes]";
async function monkey(p, h) {
  await go(p, h);
  const n = await p.evaluate(sk => [...document.querySelectorAll("#main button, #main a[href^='#'], #main [role=button], #main summary")].filter(b => b.checkVisibility() && !b.matches(sk)).length, SKIP);
  let clicked = 0;
  for (let i = 0; i < Math.min(n, 40); i++) {
    if ((await p.evaluate(() => location.hash)) !== "#" + h) await go(p, h);
    const label = await p.evaluate(([i, sk]) => { const all = [...document.querySelectorAll("#main button, #main a[href^='#'], #main [role=button], #main summary")].filter(b => b.checkVisibility() && !b.matches(sk));
      const b = all[i]; if (!b) return null; b.setAttribute("data-monkey", "1"); return (b.textContent || b.getAttribute("aria-label") || "").trim().slice(0, 30); }, [i, SKIP]);
    if (label === null) continue;
    const before = errors.length;
    await p.click("[data-monkey]", { timeout: 2000 }).catch(() => {}); clicked++;
    await sleep(350);
    await p.evaluate(() => { const m = document.querySelector("[data-monkey]"); if (m) m.removeAttribute("data-monkey"); });
    const raw = await p.evaluate(src => { const t = (document.getElementById("main").innerText + " " + ((document.getElementById("sglegal") || {}).innerText || "")); const m = t.match(new RegExp(src)); return m ? t.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, " ") : ""; }, RAW.source);
    if (raw) notes.push(`${p.who} #${h} après « ${label} » : texte brut « ${raw} »`);
    if (errors.length > before) notes.push(`${p.who} #${h} après « ${label} » : ${errors.slice(before).join(" | ")}`);
    // fermer ce qui a pu s'ouvrir
    await p.evaluate(() => { ["sglegal", "intro"].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; }); document.querySelectorAll("dialog[open]").forEach(d => d.close()); }).catch(() => {});
    await p.keyboard.press("Escape").catch(() => {});
  }
  return clicked;
}
(async () => {
  const browser = await chromium.launch();
  const day = await (async () => { const p = await page(browser, "visiteur"); const d = await p.evaluate(() => WEEK.find(k => new Date(k + "T12:00:00Z").getUTCDay() === 6) || WEEK[3]); await p.context().close(); return d; })();

  // ---------- 1. Trois cyclistes du même cercle ----------
  const A = await page(browser, "Camille"); await signup(A, "Camille", "camille.revue@test.be");
  ok(await A.evaluate(() => SG_LOGGED()), "Camille inscrite et connectée");
  await db.query("update profiles set is_admin = true where id = (select id from auth.users where email = 'camille.revue@test.be')").catch(() => {});
  await ask(A, day, "09:00");
  await A.click(".sg-hq-lead [data-go=publier]"); await sleep(800);
  await A.fill("#lv-rdv", "Grand-Place de Tournai, devant le beffroi"); await A.evaluate(() => { SG_PINS.ride = {lat:50.606414, lng:3.388203}; });
  await A.click("#f button[type=submit]"); await sleep(2500);
  const ride = await one("select id, leader from rides order by created_at desc limit 1");
  ok(!!ride.id, "Camille lance son groupe depuis « Rien ne colle »");
  await A.fill("#chat-txt", "Salut, rendez-vous au beffroi !"); await A.click("#chat button"); await sleep(1500);
  ok((await one("select count(*)::int n from messages")).n === 1, "message de Camille enregistré");

  const B = await page(browser, "Lucas"); await signup(B, "Lucas", "lucas.revue@test.be");
  await ask(B, day, "09:30");
  const seen = await B.evaluate(id => !!document.querySelector(`#sg-hq-res a[href="#groupe-${id}"], #sg-hq-res [data-id="${id}"]`) || /Camille/.test(document.getElementById("sg-hq-res").innerText), ride.id);
  ok(seen, "Lucas voit le groupe de Camille dans ses propositions (30 min d'écart)");
  await go(B, "groupe-" + ride.id);
  ok(/beffroi/.test(await main(B)), "Lucas ouvre la fiche du groupe");
  await B.click("#join"); await sleep(2500);
  ok((await one("select count(*)::int n from ride_members where ride_id = $1", [ride.id])).n >= 1, "Lucas rejoint le groupe (enregistré en base)");
  ok(await B.evaluate(() => !!document.getElementById("chat-txt")), "Lucas voit la discussion du groupe après l'avoir rejoint");
  await B.fill("#chat-txt", "J'y serai"); await B.click("#chat button"); await sleep(1500);

  const C = await page(browser, "Inès"); await signup(C, "Inès", "ines.revue@test.be");
  await go(C, "groupe-" + ride.id); await C.click("#join"); await sleep(2500);
  const n3 = (await one("select count(*)::int n from ride_members where ride_id = $1", [ride.id])).n;
  ok(n3 >= 2, `Inès rejoint aussi (${n3} inscrits en plus du chef de file)`);

  // Camille recharge : elle voit ses coéquipiers et les messages
  await A.reload(); await sleep(2800); await noIntro(A); await go(A, "groupe-" + ride.id);
  const tA = await main(A);
  ok(/Lucas/.test(tA) && /Inès/.test(tA), "Camille voit Lucas et Inès dans son groupe après rechargement");
  ok(/J'y serai/.test(tA), "Camille voit le message de Lucas");

  // Inès se retire puis revient
  await C.reload(); await sleep(2500); await noIntro(C); await go(C, "groupe-" + ride.id);
  const leave = await C.$("#leave, [data-lv-leave]");
  if (leave) { await leave.click(); await sleep(600); const y = await C.$("[data-leave-yes]"); if (y) await y.click(); await sleep(2000); }
  ok(!!leave, "Inès trouve le bouton pour se retirer");
  ok((await one("select count(*)::int n from ride_members r join auth.users u on u.id = r.user_id where ride_id = $1 and u.email = 'ines.revue@test.be'", [ride.id])).n === 0, "Inès retirée du groupe en base");

  // Ma semaine : Lucas coche deux créneaux, ça reste après rechargement
  await go(B, "semaine");
  for (const i of [0, 3]) { await B.locator("[data-slot]").nth(i).click(); await sleep(1200); }
  const nd = (await one("select count(*)::int n from dispos d join auth.users u on u.id = d.user_id where u.email = 'lucas.revue@test.be'")).n;
  ok(nd === 2, `Ma semaine : 2 créneaux de Lucas enregistrés (${nd})`);
  await B.reload(); await sleep(2500); await noIntro(B);
  ok(await B.evaluate(() => dispos.size === 2), "Ma semaine : les créneaux restent cochés après rechargement");

  ok(!/démo/i.test(await main(B)), "Ma semaine : aucune prévision « démo » inventée chez de vrais membres");
  ok(await B.evaluate(() => /1 créneau coché|2 créneaux cochés/.test(document.getElementById("main").innerText)), "Ma semaine : « créneau » accordé au nombre");

  // Finitions de la revue : initiale, bouton du bas, sélecteur d'identité, mode d'emploi
  await go(B, "groupe-" + ride.id);
  ok(await B.evaluate(() => (document.querySelector(".av.me") || {}).textContent === "L"), "fiche du groupe : l'avatar de Lucas montre « L » (et non « M »)");
  ok(await B.evaluate(() => { const r = document.querySelector(".sgb-rec"); return !!r && r.getAttribute("href") === "#semaine"; }), "barre du bas : le 5e bouton mène à Ma semaine");
  ok(await B.evaluate(() => { const d = document.querySelector(".dasw"); return !d || d.hidden; }), "sélecteur d'identité caché aux testeurs");
  await go(B, "accueil"); await B.click(".sg-hq-guide"); await sleep(400);
  ok(await B.evaluate(() => { const g = document.getElementById("sg-guide"); return !!g && !g.hidden && g.querySelectorAll("details").length >= 9; }), "mode d'emploi ouvert depuis l'accueil (9 écrans expliqués)");
  await B.keyboard.press("Escape"); await sleep(300);
  ok(await B.evaluate(() => document.getElementById("sg-guide").hidden), "mode d'emploi fermé avec Échap");

  // Favori et évité depuis la fiche du groupe
  await go(B, "groupe-" + ride.id);
  const fav = await B.$("[data-fav]");
  if (fav) { await fav.click(); await sleep(1500); }
  ok(!!fav && (await one("select count(*)::int n from lists")).n >= 1, "Lucas met Camille en favori (enregistré)");

  // ---------- 2. Padel : 4 joueurs, même créneau ----------
  const P = [];
  for (const [i, nm] of ["Noah", "Léa", "Hugo", "Zoé"].entries()) {
    const p = await page(browser, nm, "padel/"); await signup(p, nm, `padel${i}.revue@test.be`); P.push(p);
    await go(p, "semaine"); await p.locator("[data-slot]").first().click(); await sleep(1200);
  }
  ok((await one("select count(*)::int n from dispos where sport = 'padel'")).n >= 4, "padel : 4 joueurs ont donné le même créneau");
  await P[0].reload(); await sleep(2800); await noIntro(P[0]); await go(P[0], "semaine");
  notes.push("padel, Ma semaine vue par Noah : " + (await main(P[0])).replace(/\s+/g, " ").slice(0, 300));

  // ---------- 3. Robot curieux sur chaque écran, dans les 4 langues ----------
  for (const lang of ["fr", "nl", "en", "de"]) {
    await B.evaluate(l => { localStorage.setItem("sg-lang", l); }, lang); await B.reload(); await sleep(2500); await noIntro(B);
    for (const h of ["accueil", "mes-sorties", "publier", "semaine", "rdv", "cyclos", "groupe-" + ride.id]) {
      await go(B, h);
      const raw = await B.evaluate(src => { const t = document.getElementById("main").innerText; const m = t.match(new RegExp(src)); return m ? t.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, " ") : ""; }, RAW.source);
      if (raw) notes.push(`${lang} #${h} : texte brut « ${raw} »`);
    }
  }
  await B.evaluate(() => localStorage.setItem("sg-lang", "fr")); await B.reload(); await sleep(2500); await noIntro(B);
  let total = 0;
  for (const h of ["accueil", "mes-sorties", "publier", "semaine", "rdv", "cyclos", "groupe-" + ride.id]) total += await monkey(B, h);
  for (const h of ["accueil", "groupe-" + ride.id, "admin"]) total += await monkey(A, h);
  total += await monkey(P[1], "accueil") + await monkey(P[1], "semaine");
  ok(total > 50, `robot curieux : ${total} boutons essayés`);

  ok(!errors.length, "aucune erreur JavaScript" + (errors.length ? " :\n   " + [...new Set(errors)].slice(0, 15).join("\n   ") : ""));
  ok(!bad.length, "aucune requête refusée par la base" + (bad.length ? " :\n   " + [...new Set(bad)].slice(0, 15).join("\n   ") : ""));
  console.log("REMARQUES :", notes.length ? "\n- " + [...new Set(notes)].join("\n- ") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
