// Anti-robots et faux profils (02/12/2026) : champ piège à l'inscription, plafonds d'un compte neuf,
// e-mail non confirmé, pause par l'équipe (encart visible du membre, levée), « valider chaque nouveau compte ».
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function signup(browser, prenom, email, trap) {
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  if (trap) await p.evaluate(() => { document.getElementById("a-site").value = "http://spam.example"; });
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500);
  p.panel = await p.evaluate(() => (document.getElementById("sglegal") || {}).textContent || "");
  await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
const ride = (p, d) => p.evaluate(async d => { const r = await SG_LV.sb.from("rides").insert({ sport: "velo", leader: SG_LV.S.uid, lieu: "tournai", jour: d, heure: "09:00", duree: 2, allure: 28, max: 10 }).select("id");
  return r.error ? { code: (r.error.message || "").slice(0, 20), txt: SG_LV.errText(r.error) } : { id: r.data[0].id }; }, d);
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const go = async (p, h) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
(async () => {
  const browser = await chromium.launch();
  // 1. Champ piège : rempli, aucun compte n'est créé, mais le robot voit le même écran
  const bot = await signup(browser, "Robot", "robot.piege@test.be", true);
  const n = (await db.query("select count(*)::int as n from auth.users where email = 'robot.piege@test.be'")).rows[0].n;
  ok(n === 0 && /robot\.piege@test\.be/.test(bot.panel), "champ piège rempli : aucun compte créé, écran « vérifie ta boîte » quand même");
  const a = await signup(browser, "Admin", "admin.robots@test.be");
  await db.query("update public.profiles set is_admin = true where id = $1", [a.uid]);
  const z = await signup(browser, "Neuf", "neuf.robots@test.be");
  ok(!!z.uid, "inscription normale : le champ piège n'empêche rien");
  ok(await z.evaluate(() => { SG_SIGNUP(1); const t = document.getElementById("a-site"), w = t && t.closest(".sg-trap"); const r = !!t && t.tabIndex === -1 && w.getAttribute("aria-hidden") === "true" && t.getBoundingClientRect().right < 0; document.getElementById("sglegal").hidden = true; return r; }),
     "champ piège : hors écran, hors tabulation, ignoré des lecteurs d'écran");
  // 2. Compte neuf : 2 groupes à venir au plus, message clair
  const r1 = await ride(z, day(2)), r2 = await ride(z, day(3)), r3 = await ride(z, day(4));
  ok(r1.id && r2.id && r3.code && r3.code.startsWith("SG_LIMIT_NEW") && /Nouveau compte/.test(r3.txt), "compte neuf : 3e groupe refusé avec un message clair (" + (r3.txt || "").slice(0, 60) + "…)");
  // 3. E-mail non confirmé
  await db.query("update auth.users set email_confirmed_at = null where id = $1", [z.uid]);
  await db.query("delete from public.rides where leader = $1", [z.uid]);
  const r4 = await ride(z, day(2));
  ok(r4.code && r4.code.startsWith("SG_MAIL") && /Confirme d'abord ton adresse/.test(r4.txt), "e-mail non confirmé : publication refusée, message clair");
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [z.uid]);
  const r5 = await ride(z, day(2));
  // 4. L'équipe suspend Neuf depuis la liste des membres (message, annulation de ses groupes)
  await a.reload(); await sleep(2500); await hide(a); await go(a, "admin"); await sleep(1200);
  await a.click("#main [data-adm-mem-open] > summary"); await sleep(2000);
  ok(await a.evaluate(() => !!document.querySelector("#main [data-ab-review]") && /inscriptions en une heure/.test(document.querySelector("#main .ab-set").textContent)), "admin : réglages anti-robots dans la liste des membres");
  const cell = await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /neuf\.robots/.test(t.textContent)); return tr ? tr.cells[tr.cells.length - 1].textContent : ""; });
  ok(/confirmé/.test(cell) && /Suspendre/.test(cell), "admin : colonne « Compte » (e-mail confirmé, bouton Suspendre)");
  const answers = ["Faux profil <b>test</b>", true];
  a.on("dialog", d => { const v = answers.shift(); d.type() === "prompt" ? d.accept(v) : d.accept(); });
  await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /neuf\.robots/.test(t.textContent)); tr.querySelector("[data-ab-hold]").click(); });
  await sleep(2000);
  const h = (await db.query("select reason, note from public.account_holds where user_id = $1", [z.uid])).rows[0];
  const open = (await db.query("select count(*)::int as n from public.rides where leader = $1 and not cancelled", [z.uid])).rows[0].n;
  ok(r5.id && h && h.reason === "admin" && h.note === "Faux profil <b>test</b>" && open === 0, "admin : compte suspendu avec un message, ses groupes à venir retirés");
  ok(await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /neuf\.robots/.test(t.textContent)); return /suspendu par l'équipe/.test(tr.textContent) && !!tr.querySelector("[data-ab-free]"); }), "admin : la liste montre la pause et « Lever la pause »");
  // 5. Le membre voit la raison sur son accueil (texte échappé) et ne peut plus publier
  await z.reload(); await sleep(2500); await hide(z); await go(z, "accueil"); await sleep(1500);
  const card = await z.evaluate(() => { const c = document.querySelector("#main .sg-hold"); return c ? c.innerHTML : ""; });
  ok(/Ton compte est en pause/.test(card) && /Faux profil &lt;b&gt;test&lt;\/b&gt;/.test(card) && /contact@sportsgroup\.be/.test(card), "membre : encart « compte en pause » avec la raison (échappée) et l'adresse de recours");
  const r6 = await ride(z, day(5));
  ok(r6.code && r6.code.startsWith("SG_HOLD") && /en pause/.test(r6.txt), "membre en pause : publication refusée, message clair");
  ok(await a.evaluate(async uid => { const r = await SG_LV.sb.from("account_holds").select("user_id").eq("user_id", uid); return !r.error && r.data.length === 1; }, z.uid)
     && await (await signup(browser, "Curieux", "curieux.robots@test.be")).evaluate(async uid => { const r = await SG_LV.sb.from("account_holds").select("user_id").eq("user_id", uid); return !r.error && r.data.length === 0; }, z.uid),
     "la pause est lisible du membre et de l'équipe, pas des autres");
  // 6. L'équipe lève la pause
  await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /neuf\.robots/.test(t.textContent)); tr.querySelector("[data-ab-free]").click(); });
  await sleep(1500);
  ok((await db.query("select count(*)::int as n from public.account_holds where user_id = $1", [z.uid])).rows[0].n === 0, "admin : pause levée en un clic");
  // 7. « Valider moi-même chaque nouveau compte »
  await a.evaluate(() => { const c = document.querySelector("#main [data-ab-review]"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
  await sleep(1200);
  ok((await db.query("select value->>'review_all' as v from public.app_settings where key = 'anti_bot'")).rows[0].v === "true", "admin : « valider chaque nouveau compte » enregistré");
  const v = await signup(browser, "Valide", "valide.robots@test.be");
  await v.reload(); await sleep(2500); await hide(v); await go(v, "accueil"); await sleep(1500);
  ok(await v.evaluate(() => /vérifie chaque nouveau compte/.test((document.querySelector("#main .sg-hold") || {}).textContent || "")), "nouveau compte en attente de validation : il le voit sur son accueil");
  ok(await v.evaluate(() => !JSON.stringify(Object.assign({}, localStorage, sessionStorage)).includes("review")), "rien de la pause n'est gardé dans le navigateur");
  ok(!errors.length, "aucune erreur JS" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})();
