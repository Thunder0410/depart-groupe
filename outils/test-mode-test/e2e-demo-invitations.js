// Volet « Inviter des amis » (formulaire et fiche du groupe) + 20 membres fictifs (supabase/demo-fictifs.sql),
// visibles du seul compte admin, puis supprimés (demo-fictifs-supprimer.sql).
const fs = require("fs");
const { chromium } = require("playwright");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const SQL = process.env.SG_SITE || __dirname + "/site";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function user(browser, prenom, email){
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" }); const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age"); await p.check("#a-terms");
  for (let i = 0; i < 3; i++) { await p.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(p);
  return p;
}
const fresh = async p => { await p.reload(); await sleep(2800); await hide(p); };
const main = p => p.evaluate(() => document.getElementById("main").textContent);
(async () => {
  const browser = await chromium.launch();
  const martin = await user(browser, "Martin", "martin.demo@test.be"), reel = await user(browser, "Réel", "reel.demo@test.be");
  await db.query("update profiles set is_admin = true where id = (select id from auth.users where email = 'martin.demo@test.be')");
  await db.query(fs.readFileSync(SQL + "/supabase/demo-fictifs.sql", "utf8"));
  ok((await db.query("select count(*)::int n from demo_users")).rows[0].n === 20, "script : 20 membres fictifs créés");
  await db.query(fs.readFileSync(SQL + "/supabase/demo-fictifs.sql", "utf8"));
  ok((await db.query("select count(*)::int n from demo_users")).rows[0].n === 20, "relancé : toujours 20 (il repart de zéro)");
  await fresh(martin);
  const nt = await martin.evaluate(() => SG_NITEMS().map(n => n.html).join(" | "));
  ok(/t'invite à/.test(nt) && /s'est retiré/.test(nt) && /a été modifié/.test(nt) && /10 min de retard/.test(nt), "admin : notifications illustrées (invitation, chef parti, groupe modifié, retard)");
  ok(await martin.evaluate(() => GROUPES.filter(g => /\(démo/.test(typeof g.nom === "string" ? g.nom : "")).length >= 8 && GROUPES.filter(g => /personne évitée/.test(typeof g.nom === "string" ? g.nom : "")).every(hasBlocked)),
    "admin : groupes fictifs visibles, sauf celui d'une personne évitée");
  // Formulaire : « Sur invitation » → volet des amis
  await martin.evaluate(() => { location.hash = "publier"; }); await sleep(900);
  await martin.evaluate(() => { const d = document.querySelector("#f details.lv-more"); if (d) d.open = true; }); await sleep(200);
  await martin.click('#f label:has(input[name="vis"][value="1"])'); await sleep(500);
  await martin.evaluate(() => { const d = document.querySelector("#f details.lv-more"); if (d) d.open = true; }); await sleep(200);
  const box = await martin.evaluate(() => { const b = document.querySelector("#inv-box"); return b ? { vis: !b.hidden, txt: b.textContent, n: b.querySelectorAll("[data-inv]").length } : null; });
  ok(box && box.vis && /Mes amis \(favoris réciproques\)/.test(box.txt) && /Sophie L\./.test(box.txt) && /Mes favoris/.test(box.txt) && /Thibault R\./.test(box.txt) && !/Jean-Luc/.test(box.txt) && !/Jens/.test(box.txt),
    "formulaire « Sur invitation » : amis, favoris, déjà croisés (" + (box && box.n) + " personnes) ; jamais les évités");
  ok(await martin.evaluate(() => !!document.querySelector("#inv-box .iv-q")), "plus de 8 personnes : champ de recherche");
  await martin.fill("#inv-box .iv-q", "soph"); await sleep(200);
  ok(await martin.evaluate(() => [...document.querySelectorAll("#inv-box .iv-row")].filter(r => !r.hidden).length === 1), "la recherche filtre la liste");
  // Fiche de mon groupe : inviter après coup
  const u1 = (await db.query("select id from rides where nom = 'Sortie du dimanche (démo)'")).rows[0].id;
  await martin.evaluate(id => { location.hash = "groupe-" + id; }, u1); await sleep(900);
  await martin.evaluate(() => { document.querySelector("#main [data-iv-box]").open = true; });
  const card = await martin.evaluate(() => document.querySelector("#main [data-iv-box]").textContent);
  ok(/Elke V\./.test(card) && !/Sophie L\./.test(card), "fiche de mon groupe : « Inviter des amis », sans ceux qui sont déjà dedans");
  await martin.click('#main [data-iv-box] label:has-text("Elke V.")'); await martin.click("#main [data-iv-send]"); await sleep(1800);
  ok((await db.query("select count(*)::int n from ride_invites i join profiles p on p.id = i.user_id where i.ride_id = $1 and p.prenom = 'Elke'", [u1])).rows[0].n === 1, "invitation envoyée à Elke (enregistrée)");
  // Vue admin
  await martin.evaluate(() => { location.hash = "admin"; }); await sleep(1200);
  const adm = await main(martin);
  ok(/FICTIF/.test(adm) && /Wépion/.test(adm) && /Cyclo-club fictif/.test(adm), "vue admin : signalement, RDV à valider, club à identifier");
  // Mes amis : agenda partagé
  await martin.evaluate(() => { location.hash = "cyclos"; }); await sleep(1800);
  ok(/Sophie/.test(await main(martin)), "« Mes amis » : agenda partagé par les amis fictifs");
  // Un vrai membre ne voit rien
  await fresh(reel);
  const seen = await reel.evaluate(async () => { const a = await SG_LV.sb.from("profiles").select("prenom"); const b = await SG_LV.sb.from("rides").select("nom");
    return { p: (a.data || []).map(x => x.prenom), r: (b.data || []).map(x => x.nom), g: GROUPES.length }; });
  ok(!seen.p.includes("Sophie") && !seen.r.some(n => /démo/.test(n)),
    "vrai membre : aucun profil fictif ni groupe créé par un fictif (" + seen.p.join(", ") + ")");
  // Suppression (un vrai groupe de Martin doit rester)
  await martin.evaluate(async () => { const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10); await SG_LV.sb.from("rides").insert({ sport: "velo", lieu: "namur", nom: "Mon vrai groupe", jour: d, heure: "10:00", duree: 2, allure: 27, max: 8 }); });
  await db.query(fs.readFileSync(SQL + "/supabase/demo-fictifs-supprimer.sql", "utf8"));
  const left = (await db.query("select (select count(*) from demo_users)::int d, (select count(*) from rdv_spots)::int rdv, (select count(*) from rides where nom like '%(démo%')::int demo, (select count(*) from rides where nom = 'Mon vrai groupe')::int mine")).rows[0];
  ok(left.d === 0 && left.rdv === 0 && left.demo === 0 && left.mine === 1, "suppression : plus aucun fictif, groupe ni RDV de démo ; mon vrai groupe reste");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
