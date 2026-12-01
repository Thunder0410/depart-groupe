// Agenda des disponibilités : « Personne » par défaut, partage avec les seuls amis (favoris réciproques), page « Mes amis » facile à trouver,
// comptes anonymes (rien sous 3 personnes) et tableau des dispos pour l'équipe.
const { chromium, devices } = require("playwright");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
async function member(browser, prenom, email, mobile) {
  const ctx = await browser.newContext(Object.assign({ serviceWorkers: "block" }, mobile ? devices["Pixel 7"] : {})); const p = await ctx.newPage();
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
const fav = (p, id) => p.evaluate(id => SG_LV.sb.from("lists").insert({ target: id, kind: "fav" }), id);
const go = async (p, h) => { await p.evaluate(h => { location.hash = "accueil"; }, h); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
(async () => {
  const browser = await chromium.launch();
  const day = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  const a = await member(browser, "Anne", "anne.amis@test.be", true);
  // Profil : « Personne » par défaut, explication et lien « Gérer mes amis »
  await a.evaluate(() => SG_PROFILE()); await sleep(500);
  ok(await a.evaluate(() => document.querySelector("#p-agenda").value === "1" && /favoris réciproques/.test(document.querySelector("#p-agenda").textContent)), "profil : agenda sur « Personne » par défaut, « Mes amis (favoris réciproques) » proposé");
  ok(await a.evaluate(() => /jamais affiché sous 3 personnes/.test(document.querySelector("#sglegal .sga-friends").parentNode.textContent)), "profil : explication (qui voit quoi, comptage anonyme, seuil de 3)");
  await a.click("#sglegal .sga-friends"); await sleep(900);
  ok(await a.evaluate(() => location.hash === "#cyclos" && document.getElementById("sglegal").hidden && !!document.querySelector("#main .af-card")), "« Gérer mes amis » ferme le profil et ouvre la page des amis");
  ok(await a.evaluate(() => document.querySelector('#main input[name="af-vis"][value="1"]').checked), "page amis : « 🔒 Personne » coché");
  // Menu (téléphone) : « Mes amis » sous mon profil
  await a.click("#sgm-btn"); await sleep(300);
  ok(await a.evaluate(() => { const l = document.querySelector("#sgm-sheet .sgm-friends"); return !!l && l.checkVisibility() && /Mes amis/.test(l.textContent); }), "menu : lien « ★ Mes amis »");
  await a.click("#sgm-sheet .sgm-friends"); await sleep(600);
  // Anne partage avec ses amis
  await a.evaluate(d => SG_LV.sb.from("dispos").insert({ sport: "velo", jour: d, slot: 0, lieu: "namur", lat: 50.4669, lng: 4.8675 }), day);
  await a.click('#main label:has(input[name="af-vis"][value="0"])'); await sleep(1200);
  const st = (await db.query("select settings from public.private_profiles where id = $1", [a.uid])).rows[0].settings;
  ok(st.agendaFriends === true && st.agenda === 0 && st.accept && st.accept.adult === true, "« ★ Mes amis » enregistré, et la preuve d'acceptation est conservée");
  // Bob : ami réciproque ; Chloé : a mis Anne en favori, mais pas l'inverse
  const b = await member(browser, "Bob", "bob.amis@test.be", false), c = await member(browser, "Chloe", "chloe.amis@test.be", false);
  await fav(a, b.uid); await fav(b, a.uid); await fav(c, a.uid);
  await go(b, "cyclos"); await sleep(800);
  ok(await b.evaluate(() => { const l = document.querySelector("#main .af-list"); return !!l && /Anne/.test(l.textContent) && /Namur/.test(l.textContent) && l.querySelectorAll("li").length === 1; }), "Bob (ami réciproque) voit la dispo d'Anne : jour, créneau, commune");
  await go(c, "cyclos"); await sleep(800);
  ok(await c.evaluate(() => !document.querySelector("#main .af-list") && /Aucun ami/.test(document.querySelector("#main .af-card").textContent)), "Chloé (favori à sens unique) ne voit rien");
  // Ma semaine : sous 3 personnes, pas de nombre exact
  await c.evaluate(d => SG_LV.sb.from("dispos").insert({ sport: "velo", jour: d, slot: 0, lieu: "namur", lat: 50.4669, lng: 4.8675 }), day);
  ok(await c.evaluate(async d => { const r = await SG_LV.sb.rpc("sg_slot_counts", { p_sport: "velo", p_lat: 50.4669, p_lng: 4.8675, p_from: d, p_to: d }); return !r.error && r.data.length === 0; }, day), "2 personnes sur le créneau : le comptage ne renvoie rien (on ne pourrait pas deviner qui)");
  await b.evaluate(d => SG_LV.sb.from("dispos").insert({ sport: "velo", jour: d, slot: 0, lieu: "namur", lat: 50.4669, lng: 4.8675 }), day);
  ok(await c.evaluate(async d => { const r = await SG_LV.sb.rpc("sg_slot_counts", { p_sport: "velo", p_lat: 50.4669, p_lng: 4.8675, p_from: d, p_to: d }); return r.data.length === 1 && r.data[0].n === 3; }, day), "3 personnes : le créneau est compté (3)");
  ok(await c.evaluate(() => /Pas encore assez de monde/.test(I18N.fr.waitingSlot(2)) && !/\d/.test(I18N.fr.waitingSlot(2).replace("3", ""))), "« Ma semaine » : message sans nombre exact sous 3 personnes");
  // Anne repasse sur « Personne » : Bob ne voit plus rien
  await go(a, "cyclos"); await a.click('#main label:has(input[name="af-vis"][value="1"])'); await sleep(1200);
  await b.reload(); await sleep(2500); await hide(b); await go(b, "cyclos"); await sleep(800);
  ok(await b.evaluate(() => !document.querySelector("#main .af-list")), "Anne choisit « Personne » : Bob ne voit plus ses dispos");
  // Équipe : tableau des dispos (nombres seulement)
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = $1; commit;".replace("$1", "'" + a.uid + "'"));
  await a.reload(); await sleep(2500); await hide(a); await go(a, "admin"); await sleep(1500);
  ok(await a.evaluate(() => { const t = document.querySelector("#main .adm-dispos table"); if (!t) return false; const r = t.querySelector("tbody tr"); const c = [...r.cells].map(x => x.textContent);
    return /Namur/.test(c[3]) && c[4] === "3" && c[5] === "3" && c[7] === "1" && !/Anne|Bob|Chloe/.test(t.textContent); }), "équipe : 3 dispos, 3 sans groupe, 1 groupe créable, aucun nom");
  ok(await b.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_admin_dispos", { p_days: 7 }); return !!r.error; }), "le tableau est refusé à un membre");
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
