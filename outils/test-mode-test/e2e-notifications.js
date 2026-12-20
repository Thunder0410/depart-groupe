// Notifications sur le téléphone (09/12/2026) : clés d'envoi créées par l'admin, activation par le membre
// (« Mon profil » et carte de l'accueil), réglages rappels / relance, essai, « Plus de relances », coupure,
// déconnexion ; puis le service worker généré (affichage, toucher, bouton « Plus de relances »).
// Base remise à zéro, construction en mode test (SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py), server.js relancé.
// Chromium sans Google ne peut pas créer de vrai abonnement : le navigateur est simulé (PushManager, permission),
// tout le reste (site, base, RLS) est réel. Le chiffrement et l'envoi sont vérifiés par test-webpush.mjs.
const { chromium } = require("playwright");
const { Pool } = require("pg");
const fs = require("fs"), path = require("path"), vm = require("vm");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hide = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l) l.hidden = true; });
// Navigateur simulé : permission, abonnement et notification locale
const FAKE = () => {
  // comme un vrai navigateur, permission et abonnement survivent au rechargement de la page (sessionStorage du test)
  const keep = JSON.parse(sessionStorage.getItem("__fake") || "{}");
  let perm = keep.perm || "default", sub = null;
  window.__push = JSON.parse(sessionStorage.getItem("__fakeN") || '{"asked":0,"shown":[],"unsub":0}');
  addEventListener("beforeunload", () => { sessionStorage.setItem("__fakeN", JSON.stringify(window.__push)); });
  const save = () => sessionStorage.setItem("__fake", JSON.stringify({ perm, ep: sub && sub.endpoint, key: sub && Array.from(new Uint8Array(sub.options.applicationServerKey)) }));
  const mk = (key, ep) => ({ endpoint: ep || "https://fcm.googleapis.com/fcm/send/e2e-" + Math.random().toString(36).slice(2), options: { applicationServerKey: new Uint8Array(key).buffer },
    toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }; },
    unsubscribe() { window.__push.unsub++; sub = null; save(); return Promise.resolve(true); } });
  if (keep.ep) sub = mk(keep.key, keep.ep);
  const reg = { pushManager: { getSubscription: () => Promise.resolve(sub), subscribe: o => { if (perm !== "granted") return Promise.reject(new Error("denied")); sub = mk(o.applicationServerKey); save(); return Promise.resolve(sub); } },
    showNotification: (t, o) => { window.__push.shown.push(t); return Promise.resolve(); } };
  Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve(reg), register: () => Promise.resolve(reg), addEventListener() {} }, configurable: true });
  window.PushManager = function(){};
  window.Notification = function(){};
  Object.defineProperty(window.Notification, "permission", { get: () => perm });
  window.Notification.requestPermission = () => { window.__push.asked++; perm = window.__answer || "granted"; save(); return Promise.resolve(perm); };
};
async function member(browser, prenom, email) {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } }); await ctx.addInitScript(FAKE); const p = await ctx.newPage();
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
const go = async (p, h) => { await p.evaluate(() => { location.hash = "groupes"; }); await sleep(300); await p.evaluate(h => { location.hash = h; }, h); await sleep(900); };
const toastTxt = p => p.evaluate(() => { const t = document.getElementById("toast"); return t && !t.hidden ? t.textContent : ""; });
const profile = async p => { await p.evaluate(() => SG_PROFILE()); await sleep(1200); };
const boxTxt = p => p.evaluate(() => (document.querySelector("#sglegal [data-push-box]") || {}).innerText || "");

(async () => {
  const browser = await chromium.launch();
  const a = await member(browser, "Admin", "admin.push@test.be");
  const b = await member(browser, "Bea", "bea.push@test.be");

  // 1. Sans clé d'envoi : rien à activer, pas de carte sur l'accueil
  await profile(b);
  ok((await boxTxt(b)).includes("arrivent très bientôt") && !(await b.$("#sglegal [data-push-on]")), "sans clé d'envoi : « bientôt », aucun bouton");
  ok(await b.evaluate(() => !!document.querySelector("#sglegal #p-remind") && !!document.querySelector("#sglegal #p-nudge") && document.querySelector("#sglegal #p-nudge").value === "1"),
    "réglages « rappels » et « relance » (chaque semaine par défaut) dans Mon profil");
  ok(await b.evaluate(() => document.querySelector("#sglegal #p-match").checked && document.querySelector("#sglegal #p-lead").checked
       && /arrivent toujours/.test(document.getElementById("sglegal").innerText)),
    "réglages « un groupe se forme » et « chef de file » cochés par défaut ; changements et annulations annoncés toujours");
  await hide(b); await go(b, "accueil");
  ok(!(await b.$("#main .sg-push-card")), "sans clé : pas de carte sur l'accueil");

  // 2. L'admin crée les clés : publique enregistrée, privée montrée une seule fois
  await db.query("begin; set local session_replication_role = replica; update public.profiles set is_admin = true where id = '" + a.uid + "'; commit;");
  ok(await b.evaluate(async () => { const r = await SG_LV.sb.rpc("sg_push_admin"); return !!r.error; }), "chiffres des notifications refusés à un membre");
  await a.reload(); await sleep(2500); await hide(a); await go(a, "admin"); await sleep(1200);
  ok((await a.evaluate(() => (document.querySelector("#main .sg-push-adm") || {}).innerText || "")).includes("Pas encore de clé"), "admin : section « Notifications sur téléphone », pas encore de clé");
  await a.click("#main [data-push-keys]"); await sleep(1500);
  const priv = await a.evaluate(() => (document.querySelector("#main [data-push-priv]") || {}).value || "");
  const row = (await db.query("select value from app_settings where key = 'push'")).rows[0].value;
  ok(/^[A-Za-z0-9_-]{43}$/.test(priv) && /^[A-Za-z0-9_-]{87}$/.test(row.vapid || ""), "clé publique (65 octets) enregistrée, clé privée (32 octets) affichée");
  ok(!JSON.stringify(row).includes(priv), "la clé privée n'est jamais enregistrée dans la base");
  ok((await a.evaluate(() => document.querySelector("#main [data-push-stats]").textContent)).includes("0 appareil"), "chiffres de l'équipe affichés");

  // 3. Le membre active depuis la carte de l'accueil
  await b.reload(); await sleep(2800); await hide(b); await go(b, "accueil"); await sleep(600);
  ok((await b.evaluate(() => (document.querySelector("#main .sg-push-card") || {}).innerText || "")).includes("Ne rate plus tes sorties"), "carte « Ne rate plus tes sorties » sur l'accueil");
  ok(await b.evaluate(() => window.__push.asked === 0), "le navigateur ne pose pas la question sans geste du membre");
  await b.click("#main [data-push-ask]"); await sleep(1500);
  let subs = (await db.query("select user_id, sport, endpoint from push_subs")).rows;
  ok(subs.length === 1 && subs[0].user_id === b.uid && subs[0].sport === "velo" && subs[0].endpoint.startsWith("https://fcm.googleapis.com/"), "appareil enregistré pour Bea, site vélo");
  ok(await b.evaluate(() => window.__push.asked === 1 && window.__push.shown.length === 1), "permission demandée une fois, notification locale de confirmation");
  ok((await toastTxt(b)).includes("activées"), "message « Notifications activées »");
  ok(!(await b.$("#main .sg-push-card")), "la carte disparaît une fois activé");
  ok(await b.evaluate(() => JSON.parse(localStorage.getItem("sg-push")).u === SG_LV.S.uid), "clé locale sg-push : membre qui a activé cet appareil");

  // 4. Mon profil : état, réglages enregistrés, essai
  await profile(b);
  ok((await boxTxt(b)).includes("Activées sur cet appareil"), "Mon profil : « ✓ Activées sur cet appareil »");
  await b.uncheck("#sglegal #p-remind"); await b.uncheck("#sglegal #p-match"); await b.selectOption("#sglegal #p-nudge", "2"); await b.click("#sglegal [data-save]"); await sleep(1500);
  let st = (await db.query("select settings from private_profiles where id = $1", [b.uid])).rows[0].settings;
  ok(st.notifRemind === false && st.notifNudge === 2 && st.notifMatch === false && st.notifLead === true, "rappels et « un groupe se forme » coupés, relance « toutes les deux semaines » enregistrés");
  await profile(b);
  ok(await b.evaluate(() => !document.querySelector("#sglegal #p-remind").checked && !document.querySelector("#sglegal #p-match").checked && document.querySelector("#sglegal #p-nudge").value === "2"), "réglages relus à la réouverture");
  await b.click("#sglegal [data-push-test]"); await sleep(1200);
  ok((await db.query("select count(*)::int n from push_subs where test_at is not null")).rows[0].n === 1, "« M'envoyer un essai » : essai demandé à la base");
  await hide(b);

  // 5. Bouton « Plus de relances » d'une notification
  await b.goto(BASE + "?push=nonudge#semaine"); await sleep(3000);
  st = (await db.query("select settings from private_profiles where id = $1", [b.uid])).rows[0].settings;
  ok(st.notifNudge === 0, "« Plus de relances » : relance coupée");
  ok(await b.evaluate(() => location.search === "" && location.hash === "#semaine"), "adresse nettoyée, page Ma semaine");
  ok((await db.query("select count(*)::int n from push_subs")).rows[0].n === 1, "rechargement : l'appareil reste activé (rafraîchi, pas doublé)");

  // 6. Couper sur cet appareil
  await profile(b); await b.click("#sglegal [data-push-off]"); await sleep(1200);
  ok((await db.query("select count(*)::int n from push_subs")).rows[0].n === 0 && await b.evaluate(() => window.__push.unsub === 1), "« Couper » : appareil retiré de la base et du navigateur");
  ok((await boxTxt(b)).includes("Pas encore activées"), "état « pas encore activées » après coupure");
  await hide(b);

  // 7. Réactiver puis se déconnecter : plus rien n'arrive sur cet appareil ; reconnexion : réactivé sans question
  await profile(b); await b.click("#sglegal [data-push-on]"); await sleep(1500);
  ok((await db.query("select count(*)::int n from push_subs")).rows[0].n === 1, "réactivé depuis Mon profil");
  await b.evaluate(() => SG_LV.sb.auth.signOut()); await sleep(2000);
  ok(await b.evaluate(() => window.__push.unsub === 2), "déconnexion : abonnement du navigateur supprimé");
  await b.evaluate(() => SG_LV.sb.auth.signInWithPassword({ email: "bea.push@test.be", password: "motdepasse123" })); await sleep(3500);
  ok(await b.evaluate(() => window.__push.asked === 2 && !!JSON.parse(localStorage.getItem("sg-push")).u), "reconnexion du même membre : réactivé sans nouvelle question");
  ok((await db.query("select count(*)::int n from push_subs where user_id = $1", [b.uid])).rows[0].n >= 1, "nouvel appareil enregistré à la reconnexion");

  // 8. Refus du navigateur : message clair
  const c = await member(browser, "Chloe", "chloe.push@test.be");
  await c.evaluate(() => { window.__answer = "denied"; }); await profile(c); await c.click("#sglegal [data-push-on]"); await sleep(1200);
  ok((await toastTxt(c)).includes("bloquées") && (await boxTxt(c)).includes("bloquées"), "permission refusée : explication pour la débloquer");
  ok((await db.query("select count(*)::int n from push_subs where user_id = $1", [c.uid])).rows[0].n === 0, "rien enregistré sans permission");

  // 9. « Plus tard » sur la carte : plus proposée pendant 30 jours
  const d = await member(browser, "Dan", "dan.push@test.be");
  await go(d, "accueil"); await sleep(400);
  await d.click("#main [data-push-later]"); await sleep(300); await go(d, "accueil");
  ok(!(await d.$("#main .sg-push-card")) && await d.evaluate(() => !!JSON.parse(localStorage.getItem("sg-push")).later), "« Plus tard » : carte retirée, plus proposée");

  // 10. iPhone sans installation : explication
  const ictx = await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", viewport: { width: 390, height: 844 } });
  const ip = await ictx.newPage(); await ip.goto(BASE); await sleep(1500); await hide(ip);
  await ip.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await ip.fill("#a-first", "Ivy"); await ip.fill("#a-last", "Test"); await ip.fill("#a-email", "ivy.push@test.be"); await ip.fill("#a-pwd", "motdepasse123"); await ip.check("#a-age"); await ip.check("#a-terms");
  for (let i = 0; i < 3; i++) { await ip.click("#sglegal [data-next]"); await sleep(400); }
  await sleep(2500); await hide(ip); await profile(ip);
  ok((await boxTxt(ip)).includes("écran d'accueil") && !!(await ip.$("#sglegal [data-push-ios]")), "iPhone non installé : comment installer pour recevoir les notifications");

  // 11. Le service worker généré : affichage, toucher, bouton « Plus de relances »
  const swSrc = fs.readFileSync(path.join(__dirname, "../../padel/sw.js"), "utf8");
  const L = {}, shown = [], opened = [];
  const self = { addEventListener: (t, f) => { L[t] = f; }, registration: { scope: "https://sportsgroup.be/padel/", showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); } },
    location: { origin: "https://sportsgroup.be" }, clients: { matchAll: () => Promise.resolve([]), openWindow: u => { opened.push(u); return Promise.resolve(); }, claim() {} }, skipWaiting() {} };
  vm.runInNewContext(swSrc, { self, caches: {}, location: self.location, URL, fetch: () => {} });
  const wait = []; const ev = o => Object.assign({ waitUntil: p => wait.push(p) }, o);
  L.push(ev({ data: { json: () => ({ t: "🎾 Diese Woche eine Runde Padel?", b: "Lust auf ein Match?", tag: "n", u: "/padel/#semaine", stop: "Keine Anstupser mehr" }) } }));
  L.push(ev({ data: { json: () => { throw new Error("vide"); } } }));
  await Promise.all(wait);
  ok(shown[0][0] === "🎾 Diese Woche eine Runde Padel?" && shown[0][1].icon === "../assets/icons/v2/padel-192.png" && shown[0][1].actions[0].title === "Keine Anstupser mehr" && shown[0][1].tag === "n",
    "service worker : notification affichée (titre, icône du sport, bouton « Plus de relances »)");
  ok(shown[1][0] === "SportsGroup" && !shown[1][1].actions, "service worker : contenu illisible = notification neutre, sans planter");
  const click = (u, action) => L.notificationclick(ev({ action: action || "", notification: { close() {}, data: { u } } }));
  click("/padel/#semaine", "stop"); click("/padel/#groupe-x"); click("https://pirate.example/x");
  await Promise.all(wait);
  ok(opened[0] === "https://sportsgroup.be/padel/?push=nonudge#semaine", "toucher « Plus de relances » : ouvre ?push=nonudge " + opened[0]);
  ok(opened[1] === "https://sportsgroup.be/padel/#groupe-x", "toucher la notification : ouvre le groupe");
  ok(opened[2] === "https://sportsgroup.be/padel/", "adresse d'un autre site jamais ouverte");

  // « Me prévenir » (16/12/2026) : le créneau cherché est aussi coché dans Ma semaine, pour l'annonce « un groupe se forme »
  {
    const w = await member(browser, "Wanda", "wanda.notif@test.be");
    await go(w, "groupes");
    const btn = await w.$("#main #wait-on");
    ok(!!btn && /groupe compatible se forme/.test(await w.evaluate(() => document.getElementById("main").innerText)), "« Reste en attente » parle d'un groupe compatible, pas seulement des favoris");
    if (btn) { await btn.click(); await sleep(2000); }
    const d = (await db.query("select d.jour, d.slot from dispos d join auth.users u on u.id = d.user_id where u.email = 'wanda.notif@test.be'")).rows;
    ok(d.length === 1, "« Me prévenir » : le créneau est enregistré dans Ma semaine " + JSON.stringify(d));
  }
  ok(errors.length === 0, "aucune erreur JavaScript " + JSON.stringify(errors.slice(0, 5)));
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
