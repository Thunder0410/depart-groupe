// Liste noire de mots (09/12/2026) : l'admin importe et modifie la liste dans l'Espace admin (volet replié), teste une phrase,
// la base refuse un mot bloqué (message clair, mot non cité), accepte un mot surveillé avec un signalement automatique,
// « Chercher dans l'existant » retrouve un profil, un membre ne lit pas la liste.
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function signup(browser, prenom, email) {
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
const go = async (p, h) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(1200); };
const panel = p => p.evaluate(() => { const l = document.getElementById("sglegal"); return l && !l.hidden ? l.innerHTML : ""; });
(async () => {
  const browser = await chromium.launch();
  const a = await signup(browser, "Martin", "martin.mots@test.be");
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = '" + a.uid + "'; commit;");
  const m = await signup(browser, "Paul", "paul.mots@test.be");
  // Un profil existant contient déjà un terme (avant la liste)
  await m.evaluate(async () => { const s = Object.assign({}, SG_LV.S.priv.settings || {}, { look: "casque vert, gros zizi" }); const r = await SG_LV.sb.from("private_profiles").update({ settings: s }).eq("id", SG_LV.S.uid); if (r.error) throw r.error; });
  // 1. Volet replié, import, liste affichée
  await a.reload(); await sleep(3000); await hide(a); await go(a, "admin"); await sleep(1500);
  ok(await a.evaluate(() => { const d = document.querySelector("#main [data-w-open]"); return !!d && !d.open && !document.querySelector("#main [data-w-term]"); }), "admin : volet « Mots interdits » replié par défaut");
  await a.click("#main [data-w-open] > summary"); await sleep(1500);
  await a.evaluate(() => { document.querySelector("#main [data-w-import]").closest("details").open = true; });
  await a.fill("#main [data-w-import]", "# départ\n[bloquer]\nzizi\nconnard\n[surveiller]\nbite\n");
  await a.click("#main [data-w-doimport]"); await sleep(2000);
  const rows = await a.evaluate(() => [...document.querySelectorAll("#main .mod-words tbody tr")].map(r => r.textContent));
  ok(rows.length === 3 && rows.some(r => /connard.*bloquer/.test(r)) && rows.some(r => /bite.*surveiller/.test(r)), "admin : import (3 termes, deux niveaux)");
  // 2. Ajouter un terme, tester une phrase
  await a.fill("#main [data-w-term]", "nazi"); await a.selectOption("#main [data-w-level]", "watch"); await a.check("#main [data-w-inside]");
  await a.click("#main [data-w-add]"); await sleep(1800);
  ok(await a.evaluate(() => /nazi.*surveiller.*oui/.test(document.querySelector("#main .mod-words tbody").textContent)), "admin : terme ajouté (surveiller, aussi dans un mot)");
  await a.fill("#main [data-w-test]", "Contre-la-montre, je dispute la côte"); await a.click("#main [data-w-dotest]"); await sleep(1200);
  const t1 = await a.evaluate(() => document.querySelector("#main .mod-words").textContent);
  await a.fill("#main [data-w-test]", "C0NNNARD"); await a.click("#main [data-w-dotest]"); await sleep(1200);
  const t2 = await a.evaluate(() => document.querySelector("#main .mod-words").textContent);
  ok(/Rien trouvé/.test(t1) && /Bloqué par « connard »/.test(t2), "admin : test d'une phrase (pas de faux positif, contournement reconnu)");
  // 3. Membre : mot bloqué refusé, message clair sans le mot
  const e1 = await m.evaluate(async () => { const s = Object.assign({}, SG_LV.S.priv.settings || {}, { look: "j'ai un gros z.i.z.i" }); const r = await SG_LV.sb.from("private_profiles").update({ settings: s }).eq("id", SG_LV.S.uid); return r.error ? SG_LV.errText(r.error) : ""; });
  ok(/n'est pas accepté sur SportsGroup/.test(e1) && !/zizi/i.test(e1), "membre : mot bloqué refusé par la base, message clair sans citer le mot");
  // 4. Mot surveillé : accepté, signalement automatique dans la file, invisible du membre
  const e2 = await m.evaluate(async () => { const r = await SG_LV.sb.from("rdv_spots").insert({ sport: "velo", ville: "Namur", spot: "Café de la bite à Jules", wd: 1, h: "09:00" }); return r.error ? r.error.message : ""; });
  const seen = await m.evaluate(async () => { const r = await SG_LV.sb.from("reports").select("id"); return r.data ? r.data.length : -1; });
  ok(e2 === "" && seen === 0, "membre : mot surveillé accepté, le signalement automatique ne lui est pas visible");
  await a.evaluate(() => { SG_LV.S.modQAt = 0; }); await go(a, "accueil"); await go(a, "admin"); await sleep(2000);
  ok(await a.evaluate(() => /Paul T\./.test((document.querySelector("#main .mod-q") || {}).textContent || "")), "admin : signalement automatique dans « À modérer »");
  // 5. Chercher dans l'existant
  if (!(await a.evaluate(() => !!document.querySelector("#main [data-w-scan]")))) await a.click("#main [data-w-open] > summary");
  await sleep(800); await a.click("#main [data-w-scan]"); await sleep(2000);
  ok(await a.evaluate(() => /Paul T\..*Comment me reconnaître.*zizi/s.test(document.querySelector("#main .mod-words").textContent)), "admin : « Chercher dans l'existant » retrouve l'ancien profil");
  // 6. Retirer un terme
  a.on("dialog", d => d.accept());
  await a.evaluate(() => { const tr = [...document.querySelectorAll("#main .mod-words tbody tr")].find(r => /^bite/.test(r.textContent)); tr.querySelector("[data-w-del]").click(); }); await sleep(2000);
  ok(await a.evaluate(() => ![...document.querySelectorAll("#main .mod-words tbody tr")].some(r => /^bite/.test(r.textContent))), "admin : terme retiré");
  // 7. Un membre ne lit pas la liste
  const forb = await m.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_words"); const t = await SG_LV.sb.from("banned_words").select("*"); return [r.error ? "refus" : "ouvert", t.error ? "refus" : "ouvert"].join(","); });
  ok(forb === "refus,refus", "membre : liste noire illisible (fonction et table)");
  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.slice(0, 3).join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
