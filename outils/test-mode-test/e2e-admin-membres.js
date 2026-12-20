// Espace admin : liste des membres avec nom complet, e-mail et historique (02/12/2026).
// Réservée à l'équipe : un membre ne peut pas l'appeler ; chargée seulement à l'ouverture du volet ; textes échappés.
const { chromium } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function member(browser, prenom, nom, email) {
  const ctx = await browser.newContext({ serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
const go = async (p, h) => { await p.evaluate(() => { location.hash = "accueil"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
(async () => {
  const browser = await chromium.launch();
  const a = await member(browser, "Admin", "Equipe", "admin.membres@test.be");
  const b = await member(browser, "Bea", "<img src=x onerror=window.PWN=1>", "bea.membres@test.be");
  // Bea : une sortie terminée hier, et une semaine de Plus
  const day = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = '" + a.uid + "'; commit;");
  await db.query("begin; set local session_replication_role = replica; insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values ('d0000000-0000-0000-0000-0000000000a1','velo','" + b.uid + "','tournai','" + day + "','09:00',2,28,10); insert into public.ride_members(ride_id,user_id) values ('d0000000-0000-0000-0000-0000000000a1','" + b.uid + "'); insert into public.plus_credits(user_id,weeks,reason) values ('" + b.uid + "',1,'admin'); commit;");

  // Un membre : refusé
  ok(await b.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_admin_members"); return !!r.error && !r.data; }), "la liste des membres est refusée à un membre");

  // L'admin : volet fermé, rien chargé
  await a.reload(); await sleep(2500); await hide(a); await go(a, "admin"); await sleep(1500);
  ok(await a.evaluate(() => { const d = document.querySelector("#main [data-adm-mem-open]"); return !!d && !d.open && !document.querySelector("#main .adm-mem"); }), "admin : volet « Membres inscrits » présent et fermé, rien affiché");
  ok(await a.evaluate(() => SG_LV.S.admMem === null), "admin : rien n'est chargé tant que le volet est fermé");
  await a.click("#main [data-adm-mem-open] > summary"); await sleep(2000);
  const txt = await a.evaluate(() => (document.querySelector("#main .adm-mem") || {}).textContent || "");
  ok(/bea\.membres@test\.be/.test(txt) && /admin\.membres@test\.be/.test(txt), "admin : e-mails affichés");
  ok(txt.includes("<img src=x onerror=window.PWN=1>") && !(await a.evaluate(() => window.PWN)), "admin : un nom piégé est affiché comme du texte");
  const row = await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /bea\.membres/.test(t.textContent)); return tr ? [...tr.cells].map(c => c.textContent.trim()) : null; });
  ok(row && /^1/.test(row[6]) && row[8] === "1", "admin : Bea, 1 sortie terminée et 1 semaine de Plus");
  await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /bea\.membres/.test(t.textContent)); tr.querySelector("details").open = true; }); await sleep(200);
  ok(await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /bea\.membres/.test(t.textContent)); return /10 dernières sorties/.test(tr.textContent) && /chef de file/.test(tr.textContent) && /équipe/.test(tr.textContent); }), "admin : historique (sorties, semaines de Plus et motif)");
  await a.fill("#main [data-adm-mem-q]", "bea"); await sleep(300);
  ok(await a.evaluate(() => [...document.querySelectorAll("#main [data-adm-mem]")].filter(t => !t.hidden).length === 1), "admin : la recherche filtre la liste");
  await a.click("#main [data-adm-mem-open] > summary"); await sleep(500);
  ok(await a.evaluate(() => SG_LV.S.admMem === null && !document.querySelector("#main .adm-mem")), "admin : refermer le volet oublie la liste");
  ok(await a.evaluate(() => !JSON.stringify(Object.assign({}, localStorage, sessionStorage)).includes("bea.membres@test.be")), "la liste n'est pas gardée dans le navigateur");
  // Supprimer un compte (20/12/2026) : e-mail retapé, mauvaise adresse = rien, bonne adresse = compte et données effacés
  const c = await member(browser, "Cleo", "Perdue", "cleo.perdue@test.be");
  ok(await c.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_admin_delete", {p_user: SG_LV.S.uid, p_email: "bea.membres@test.be"}); return !!r.error; }), "un membre ne peut pas supprimer un compte");
  await a.fill("#main [data-adm-mem-q]", "").catch(() => {});
  await a.click("#main [data-adm-mem-open] > summary"); await sleep(2000);
  const delBtn = () => a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /cleo\.perdue/.test(t.textContent)); return tr ? !!tr.querySelector("[data-adm-del]") : null; });
  ok(await delBtn() === true, "admin : bouton « Supprimer… » sur la ligne du membre");
  ok(await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /admin\.membres/.test(t.textContent)); return tr && !tr.querySelector("[data-adm-del]"); }), "admin : pas de bouton « Supprimer » sur son propre compte");
  const clickDel = async answer => { a.once("dialog", d => d.accept(answer)); await a.evaluate(() => { const tr = [...document.querySelectorAll("#main [data-adm-mem]")].find(t => /cleo\.perdue/.test(t.textContent)); tr.querySelector("[data-adm-del]").click(); }); await sleep(2000); };
  await clickDel("pas.la.bonne@test.be");
  ok((await db.query("select count(*)::int n from auth.users where email = 'cleo.perdue@test.be'")).rows[0].n === 1 && await delBtn() === true, "admin : une adresse mal retapée ne supprime rien");
  await clickDel("CLEO.perdue@test.be ");
  const left = (await db.query("select (select count(*) from auth.users where id = $1) + (select count(*) from public.profiles where id = $1) + (select count(*) from public.private_profiles where id = $1) n", [c.uid])).rows[0].n;
  ok(+left === 0, "admin : compte, profil et données privées effacés");
  ok(await delBtn() === null, "admin : le membre supprimé disparaît de la liste");
  ok(!errors.length, "aucune erreur JS" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})();
