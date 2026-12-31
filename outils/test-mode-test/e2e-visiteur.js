// Visiteur sans compte et inscription au dernier moment (Martin, 19/12/2026), en mode test (vrais comptes, faux Supabase) :
//   remplace la connexion obligatoire du 02/12/2026 (ancien e2e-connexion-obligatoire.js).
//   SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py, base remise à zéro, node server.js <site> 8787,
//   puis node e2e-visiteur.js   (SHOTS=<dossier> : captures)
const { chromium, devices, next } = require("./aide.js");
const { Pool } = require("pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/", SHOTS = process.env.SHOTS || "";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const noIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; });
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
const watch = (p, who) => {
  p.on("pageerror", e => errors.push(who + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(who + " console: " + m.text()); });
};
const iso = d => new Date(Date.now() + d * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
const panel = p => p.evaluate(() => { const l = document.getElementById("sglegal"); return l && !l.hidden ? l.innerText : ""; });
const topIs = (p, sel) => p.evaluate(s => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!(e && e.closest(s)); }, sel);
async function member(browser, prenom, email) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
  const p = await ctx.newPage(); watch(p, prenom);
  await p.goto(BASE); await sleep(1500); await hide(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(250);
  await p.fill("#a-first", prenom); await p.fill("#a-last", "Test"); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");
  for (let i = 0; i < 3; i++) { await next(p); await sleep(400); }
  await sleep(2500); await hide(p);
  p.uid = await p.evaluate(() => SG_LV.S.uid);
  return p;
}
async function visitor(browser, who, opt) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" }, opt || {}));
  const p = await ctx.newPage(); watch(p, who);
  p.rides = []; p.on("response", async r => { if (/\/rest\/v1\/rides/.test(r.url()) && r.request().method() === "GET") { try { p.rides.push({ url: r.url(), body: await r.text() }); } catch (e) {} } });
  return p;
}
async function quickSignup(p, email) {
  await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123"); await p.check("#a-age");
  await p.click("#sglegal [data-q-go]"); await sleep(2500);
}
async function lastStep(p, prenom) {
  await p.fill("#g-first", prenom); await p.fill("#g-last", "Visiteur");
  await p.click("#sglegal [data-g-done]"); await sleep(3000);
}
(async () => {
  await db.query(`update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot'`);
  const browser = await chromium.launch();
  const a = await member(browser, "Anne", "anne.visiteur@test.be");
  await db.query("set session_replication_role = replica");
  const r = await db.query("insert into public.rides(sport,leader,nom,lieu,rdv,adr,lat,lng,jour,heure,duree,allure,max) values ('velo',$1,'Boucle du samedi','tournai','Grand-Place','Rue Royale 1',50.6063,3.3889,$2,'09:00',2,26,8) returning id", [a.uid, iso(1)]);
  const rid = r.rows[0].id;
  await db.query("insert into public.ride_members(ride_id,user_id) values ($1,$2)", [rid, a.uid]);
  await db.query("set session_replication_role = origin");

  // 1. Visiteur : plus d'écran « Connecte-toi », le site est utilisable, bandeau d'accueil
  const v = await visitor(browser, "Victor");
  await v.goto(BASE); await sleep(2500);
  ok(await v.evaluate(() => !document.getElementById("sg-gate") && !document.querySelector(".app").inert && !document.getElementById("tabs").inert), "visiteur : pas d'écran « Connecte-toi », site utilisable");
  await noIntro(v);
  const ban = await v.evaluate(() => { const b = document.querySelector("#main .sgv-banner"); return b ? b.innerText : ""; });
  ok(/Regarde ce qui se prépare/.test(ban) && /Pas besoin de compte/.test(ban) && /18 ans/.test(ban) && /Créer mon compte/.test(ban) && /Me connecter/.test(ban), "accueil : bandeau visiteur (sans compte pour regarder, 18 ans, créer mon compte, me connecter)");
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-1-accueil.png" });

  // 2. La sortie d'Anne est visible, sans prénom, sans point de RDV exact, adresse ni coordonnées (la base ne les donne pas)
  await v.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  const page = await v.evaluate(() => document.getElementById("main").innerText);
  ok(/Tournai/.test(page) && /09:00/.test(page), "page du groupe visible sans compte (commune, heure)");
  ok(!/Anne|Grand-Place|Rue Royale/.test(page), "ni prénom du chef de file, ni point de RDV, ni adresse");
  ok(!/Hall des sports|Rue de la Lys/.test(page) && /Lieu exact visible une fois inscrit/.test(page) && !(await v.$('#main a[href*="google.com/maps"]')), "commune seule : pas de lieu par défaut de la ville présenté comme le RDV, pas d'itinéraire");
  ok(/visibles une fois inscrit/.test(page), "phrase : prénoms, RDV exact et messages visibles une fois inscrit");
  const raw = v.rides.map(x => x.body).join(" ");
  if (process.env.DEBUG) console.log(v.rides.map(x => decodeURIComponent(x.url) + " => " + x.body.slice(0, 200)).join("\n"));
  const HIDDEN = ["leader", "rdv", "adr", "lat", "lng", "route", "*"];
  const asked = v.rides.flatMap(x => (new URL(x.url).searchParams.get("select") || "*").split(","));
  const got = v.rides.flatMap(x => { try { return JSON.parse(x.body).flatMap(o => Object.keys(o)); } catch (e) { return ["?"]; } });
  ok(v.rides.length > 0 && !/Grand-Place|Rue Royale|50\.606/.test(raw) && !asked.some(c => HIDDEN.includes(c)) && !got.some(c => HIDDEN.includes(c) || c === "?"), "requêtes du visiteur : aucune colonne cachée demandée ni reçue");
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-2-groupe.png" });

  // 3. Pages réservées aux membres
  for (const h of ["semaine", "mes-sorties", "publier", "cyclos", "membre-anne"]) {
    await v.evaluate(x => { location.hash = x; }, h); await sleep(500);
    const t = await v.evaluate(() => { const l = document.querySelector("#main .sgv-lock"); return l ? l.innerText : ""; });
    ok(/Réservé aux membres/.test(t) && /Créer mon compte/.test(t), `#${h} : « Réservé aux membres »`);
  }
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-3-reserve.png" });
  await v.evaluate(() => { location.hash = "trouver"; }); await sleep(500);
  ok(await v.evaluate(() => !document.querySelector("#main .sgv-lock")), "« Trouver mon groupe » reste ouvert");

  // 4. « Je viens ! » : inscription courte, choix gardé, rien de rejoint en attendant
  await v.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(800);
  await v.click("#main #join"); await sleep(500);
  let t = await panel(v);
  ok(/Ton choix est gardé/.test(t) && /Boucle du samedi/.test(t) && !!(await v.$("#sglegal #a-email")) && !(await v.$("#sglegal #a-first")) && !(await v.$("#sglegal #a-region")), "« Je viens ! » : inscription courte (e-mail, mot de passe), choix rappelé");
  ok(await v.evaluate(id => JSON.parse(localStorage.getItem("sg-want") || "{}").r === id && joined.size === 0, rid), "choix gardé sur l'appareil (sg-want), pas encore rejoint");
  ok(/18 ans/.test(t) && /conditions/i.test(t) && /confirmer ton adresse/.test(t), "cases 18 ans et conditions, e-mail de confirmation annoncé");
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-4-inscription.png" });
  await v.click("#sglegal [data-q-go]", { force: true }); await sleep(200);
  ok(/e-mail/i.test(await v.evaluate(() => document.querySelector("#sglegal .sga-err").textContent)), "formulaire vide : erreur");
  await v.fill("#a-email", "victor@test.be"); await v.fill("#a-pwd", "motdepasse123"); await v.click("#sglegal [data-q-go]", { force: true }); await sleep(200);
  ok(await v.evaluate(() => /Coche la case ci-dessus pour continuer/.test(document.querySelector("#sglegal .sga-gate, #sglegal").parentNode.textContent) && !!document.querySelector("#sglegal #a-age") && !SG_LV.S.uid), "sans la case 18 ans : refusé, « Coche la case ci-dessus pour continuer »");
  await v.check("#a-age"); await v.click("#sglegal [data-q-go]"); await sleep(3000);

  // 5. Dernière étape (prénom, sports, commune), sans redemander les cases, puis ajout au groupe gardé
  t = await panel(v);
  ok(/Dernière étape/.test(t) && !!(await v.$("#sglegal #g-first")) && !(await v.$("#sglegal #a-age")), "connecté : dernière étape (prénom…), cases déjà acceptées pas redemandées");
  ok(await v.evaluate(() => joined.size === 0), "pas d'ajout au groupe avant d'avoir donné son prénom");
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-5-derniere-etape.png" });
  await lastStep(v, "Victor");
  const vid = await v.evaluate(() => SG_LV.S.uid);
  const m1 = await db.query("select 1 from public.ride_members where ride_id=$1 and user_id=$2", [rid, vid]);
  ok(m1.rowCount === 1 && await v.evaluate(id => location.hash === "#groupe-" + id && joined.has(id), rid), "ajouté au groupe choisi, page du groupe ouverte");
  const pv = await db.query("select p.prenom, pp.nom, pp.settings from public.profiles p join public.private_profiles pp using (id) where p.id=$1", [vid]);
  const st = pv.rows[0].settings;
  ok(pv.rows[0].prenom === "Victor" && st.onboarded && !("quick" in st) && !("want" in st) && st.accept && st.accept.adult && st.accept.via === "quick" && st.accept.terms, "profil : prénom, preuve d'acceptation (18 ans, version), rien de temporaire gardé");
  ok(await v.evaluate(() => !localStorage.getItem("sg-want")), "choix effacé de l'appareil");
  const page2 = await v.evaluate(() => document.getElementById("main").innerText);
  ok(/Anne/.test(page2) && /Grand-Place/.test(page2), "membre : voit maintenant le prénom d'Anne et le point de RDV");
  ok(!await v.evaluate(() => !!document.querySelector("#main .sgv-banner, #main .sgv-lock")), "membre : plus de bandeau visiteur");
  if (SHOTS) await v.screenshot({ path: SHOTS + "/visiteur-6-dans-le-groupe.png" });

  // 6. Choix gardé avec le compte (lien de confirmation ouvert sur un autre appareil) ; « Plus tard » sur la dernière étape
  const w = await visitor(browser, "Wanda", { ...devices["Pixel 7"] });
  await w.goto(BASE); await sleep(2500); await noIntro(w);
  await w.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(800);
  await w.click("#main #join"); await sleep(400);
  await w.fill("#a-email", "wanda@test.be"); await w.fill("#a-pwd", "motdepasse123"); await w.check("#a-age");
  await w.evaluate(() => { const go = document.querySelector("#sglegal [data-q-go]"); go.addEventListener("click", () => setTimeout(() => localStorage.removeItem("sg-want"), 50)); });
  await w.click("#sglegal [data-q-go]"); await sleep(3000);
  const wid = await w.evaluate(() => SG_LV.S.uid);
  const ws = (await db.query("select settings from public.private_profiles where id=$1", [wid])).rows[0].settings;
  ok(ws.want === rid && ws.quick === true, "groupe choisi gardé avec le compte jusqu'à la première connexion");
  await w.click("#sglegal .sgl-x"); await sleep(600);
  ok(await w.evaluate(() => !!SG_LV.S.uid && joined.size === 0) && /prochaine visite/.test(await w.evaluate(() => document.getElementById("toast").textContent)), "dernière étape fermée : toujours connecté, rien rejoint, redemandé à la prochaine visite");
  await w.reload(); await sleep(3500); await noIntro(w);
  ok(/Dernière étape/.test(await panel(w)), "prochaine visite : dernière étape redemandée");
  await lastStep(w, "Wanda");
  const m2 = await db.query("select 1 from public.ride_members where ride_id=$1 and user_id=$2", [rid, wid]);
  const ws2 = (await db.query("select settings from public.private_profiles where id=$1", [wid])).rows[0].settings;
  ok(m2.rowCount === 1 && !("want" in ws2), "ajoutée au groupe depuis le choix gardé avec le compte, puis choix effacé");

  // 7. Groupe plus disponible entre-temps : message clair, rien d'autre
  const y = await visitor(browser, "Yann");
  await y.goto(BASE); await sleep(2500); await noIntro(y);
  await y.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(800);
  await y.click("#main #join"); await sleep(400);
  await db.query("update public.rides set cancelled = true where id=$1", [rid]);
  await quickSignup(y, "yann@test.be"); await lastStep(y, "Yann");
  ok(/plus disponible/.test(await y.evaluate(() => document.getElementById("toast").textContent)) && (await db.query("select 1 from public.ride_members where user_id=$1", [await y.evaluate(() => SG_LV.S.uid)])).rowCount === 0, "groupe annulé entre-temps : « plus disponible », aucun ajout");
  await db.query("update public.rides set cancelled = false where id=$1", [rid]);

  // 8. Langues, signalement sans compte, téléphone
  const z = await visitor(browser, "Zoé", { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await z.goto(BASE); await sleep(2500); await noIntro(z);
  for (const [l, re] of [["nl", /Kijk wat er/], ["en", /See what's coming/], ["de", /Sieh dir an/], ["fr", /Regarde ce qui/]]) {
    await z.evaluate(x => { LANG = x; rerender(); }, l); await sleep(250);
    ok(re.test(await z.evaluate(() => (document.querySelector("#main .sgv-banner") || {}).innerText || "")), `bandeau en ${l.toUpperCase()}`);
  }
  ok(await z.evaluate(() => { const b = document.querySelector("#main .sgv-banner"); return !!b && document.documentElement.scrollWidth <= innerWidth + 1 && b.getBoundingClientRect().right <= innerWidth + 1; }), "téléphone 360 px : bandeau sans débordement");
  await z.click("#main .sgv-banner [data-v-signup]"); await sleep(400);
  ok(!!(await z.$("#sglegal .sgq #a-email")) && await topIs(z, "#sglegal"), "« Créer mon compte » : inscription courte au-dessus");
  if (SHOTS) await z.screenshot({ path: SHOTS + "/visiteur-7-mobile-inscription.png" });
  await z.click("#sglegal [data-swap]"); await sleep(300);
  ok(!!(await z.$("#sglegal #l-email")), "« Me connecter » depuis l'inscription courte");
  await z.click("#sglegal .sgl-x"); await sleep(200);
  await z.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(800);
  const rep = await z.$("#main [data-mod-rep], #main .sg-rep, #main [data-report]");
  if (rep) { await rep.click(); await sleep(300); ok(/Signaler un contenu/.test(await panel(z)), "signaler sans compte : page Contact (point de contact ouvert à tous)"); }
  await z.evaluate(() => { location.hash = "legal-privacy"; SG_LEGAL("privacy"); }); await sleep(300);
  ok(/Visiteurs non connectés/.test(await panel(z)) && !/point de rendez-vous, date/.test(await panel(z)), "politique : ce que voit un visiteur, sans le point de rendez-vous");

  ok(errors.length === 0, "aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
