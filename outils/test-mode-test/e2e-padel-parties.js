// Padel : créneaux de 1 h 30 à choix multiple, clubs (« Club souhaité »), champs retirés, amis déjà partants,
// créer sa partie directement, fixer le créneau (idées de Piet, feu vert de Martin le 08/12/2026).
// Site construit en mode test (SG_LIVE_URL=http://localhost:8787/sb python3 sports/build.py), base remise à zéro, server.js relancé.
const { chromium, devices, next } = require("./aide.js");
const { Pool } = require(__dirname + "/node_modules/pg");
const db = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const BASE = "http://localhost:8787/padel/";
const SHOTS = process.env.SHOTS || "";
const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const hideIntro = p => p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.hidden = true; const l = document.getElementById("sglegal"); if (l && !l.querySelector(".pd-form")) l.hidden = true; });
async function person(browser, prenom, nom, email) {
  const p = await (await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", locale: "fr-BE" })).newPage();
  p.on("pageerror", e => errors.push(prenom + " pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/favicon|hero-|groupe-|og\/|Failed to load resource|open-meteo/.test(m.text())) errors.push(prenom + " console: " + m.text()); });
  await p.goto(BASE); await sleep(1500); await hideIntro(p);
  await p.evaluate(() => SG_SIGNUP(1)); await sleep(200);
  await p.fill("#a-first", prenom); await p.fill("#a-last", nom); await p.fill("#a-email", email); await p.fill("#a-pwd", "motdepasse123");

  for (let i = 0; i < 3; i++) { await next(p); await sleep(400); }
  await sleep(2500); await hideIntro(p); return p;
}
const uid = async email => (await db.query("select id from auth.users where email = $1", [email])).rows[0].id;
(async () => {
  const browser = await chromium.launch();
  const paula = await person(browser, "Paula", "Test", "paula@test.be");
  // Trois amis (favoris réciproques) et un membre qui n'est pas un ami
  await db.query(`insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
    (gen_random_uuid(),'jules@t.be','{"prenom":"Jules","levels":{"padel":3},"sports":["padel"]}',now()),
    (gen_random_uuid(),'lina@t.be','{"prenom":"Lina","levels":{"padel":3},"sports":["padel"]}',now()),
    (gen_random_uuid(),'theo@t.be','{"prenom":"Théo","levels":{"padel":3},"sports":["padel"]}',now()),
    (gen_random_uuid(),'zoe@t.be','{"prenom":"Zoé","levels":{"padel":3},"sports":["padel"]}',now()),
    (gen_random_uuid(),'lina2@t.be','{"prenom":"Lina","levels":{"padel":3},"sports":["padel"]}',now()+interval '1 second')`);
  const P = await uid("paula@test.be"), J = await uid("jules@t.be"), L = await uid("lina@t.be"), Th = await uid("theo@t.be"), Z = await uid("zoe@t.be");
  await db.query("insert into lists(owner,target,kind) values ($1,$2,'fav'),($2,$1,'fav'),($1,$3,'fav'),($3,$1,'fav'),($1,$4,'fav'),($4,$1,'fav'),($1,$5,'fav')", [P, J, L, Th, Z]);
  // Deux amies homonymes (« Lina ») : elles ne doivent pas apparaître deux fois sous le même nom (09/12/2026)
  const L2 = await uid("lina2@t.be"); await db.query("insert into lists(owner,target,kind) values ($1,$2,'fav'),($2,$1,'fav')", [P, L2]);
  await paula.reload(); await sleep(2500); await hideIntro(paula);

  // 1. Accueil : créneaux et clubs, plus d'horloge ; « Créer ma partie directement »
  const hq = await paula.evaluate(() => ({ time: document.querySelector("#hq-time").type, from: document.querySelector("#hq-from").type,
    slot: !!document.querySelector('#sg-hq [data-pp-dd="slot"]'), club: !!document.querySelector('#sg-hq [data-pp-dd="club"]'),
    nSlots: document.querySelectorAll('#sg-hq [data-pp-slot]').length, create: !!document.querySelector('#main .pp-create a[href="#publier"]') }));
  ok(hq.time === "hidden" && hq.from === "hidden" && hq.slot && hq.club, "accueil : menus des créneaux et des clubs à la place de l'horloge et de la ville");
  ok(hq.nSlots === 9, "accueil : 9 créneaux de 1 h 30 sans chevauchement (09h00 à 22h30)");
  ok(await paula.evaluate(() => document.querySelector('#sg-hq [data-pp-slot="09:00"]').closest("label").textContent.includes("09h00 – 10h30")), "premier créneau « 09h00 – 10h30 » (Martin, 09/12)");
  // Menu ouvert : les derniers créneaux (19h30, 21h00) et « OK » ne sont plus cachés sous la carte suivante (09/12)
  await paula.click('#sg-hq [data-pp-dd="slot"] .pp-btn'); await sleep(200);
  const cov = await paula.evaluate(() => ['[data-pp-slot="19:30"]', '[data-pp-slot="21:00"]', ".pp-done"].map(s => {
    const e = document.querySelector("#sg-hq " + s), l = e.closest("label") || e; l.scrollIntoView({ block: "center" }); const r = l.getBoundingClientRect();
    return l.contains(document.elementFromPoint(r.left + 20, r.top + r.height / 2)); }));
  ok(cov.every(Boolean), "menu des créneaux ouvert : 19h30 – 21h00, 21h00 – 22h30 et « OK » visibles (pas sous la carte suivante)");
  await paula.click('#sg-hq [data-pp-dd="slot"] .pp-done'); await sleep(150);
  ok(await paula.evaluate(() => document.querySelector('#sg-hq [data-pp-slot="10:30"]').closest("label").textContent.includes("10h30 – 12h00")), "créneau affiché « 10h30 – 12h00 »");
  ok(hq.create, "accueil : bouton « Créer ma partie directement »");
  if (SHOTS) await paula.screenshot({ path: SHOTS + "/padel-accueil.png", fullPage: true });

  // 2. Créer une partie : champs retirés, un club, deux créneaux, deux amis
  await paula.click('#main .pp-create a[href="#publier"]'); await sleep(1200);
  const pub = await paula.evaluate(() => {
    const vis = s => { const e = document.querySelector(s); return !!e && !!(e.offsetWidth || e.offsetHeight); };
    return { heure: document.querySelector("#heure").type, duree: vis("#duree"), max: vis("#max"), velo: vis('input[name="velo"]'), rdv: vis("#lv-rdv"), pin: vis('[data-pin-box="ride"]'),
      lieu: vis("#lieu-q"), clubMulti: document.querySelector('#f [data-pp-dd="club"]').dataset.multi, hash: location.hash };
  });
  ok(pub.hash === "#publier", "« Créer ma partie directement » ouvre le formulaire de création");
  ok(pub.heure === "hidden" && !pub.lieu, "créer : plus d'horloge ni de « lieu de départ »");
  ok(!pub.duree && !pub.max && !pub.velo, "créer : plus de durée, de taille max ni de type de partie");
  ok(!pub.rdv && !pub.pin, "créer : plus de point de RDV précis ni de carte");
  ok(pub.clubMulti === "0", "créer : un seul club (la partie a lieu dans un club)");
  // Créneau proposé d'office = le prochain ; le scénario se place demain à 10h30 pour ne pas dépendre de l'heure du test
  ok(await paula.evaluate(() => document.querySelectorAll('#f [data-pp-slot]:checked').length === 1), "créer : un créneau (le prochain) déjà proposé");
  await paula.evaluate(() => { const i = document.querySelector("#f #jour"), d = SG_WALL(new Date(Date.now() + 864e5), SG_TZ(demande.lieu)).jour; i.value = d; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelectorAll("#f [data-pp-slot]").forEach(x => { const on = x.dataset.ppSlot === "10:30"; if (x.checked !== on) { x.checked = on; x.dispatchEvent(new Event("change", { bubbles: true })); } }); });
  await paula.click('#f [data-pp-dd="slot"] .pp-btn'); await sleep(200);
  await paula.check('#f [data-pp-slot="18:00"]'); await sleep(100);
  await paula.click('#f [data-pp-dd="slot"] .pp-done'); await sleep(200);
  ok(await paula.evaluate(() => /10h30 – 12h00, 18h00 – 19h30/.test(document.querySelector('#f [data-pp-dd="slot"] .pp-sum').textContent)), "deux créneaux cochés : 10h30 et 18h00");
  await paula.click('#f [data-pp-dd="club"] .pp-btn'); await sleep(200);
  await paula.fill('#f [data-pp-dd="club"] .pp-search', "vaulx"); await sleep(200);
  const shown = await paula.evaluate(() => [...document.querySelectorAll('#f [data-pp-dd="club"] .pp-opt')].filter(o => !o.hidden).map(o => o.textContent));
  ok(shown.length === 1 && /Vautour/.test(shown[0]), "recherche « vaulx » : seul le Vautour Tennis & Padel Club reste");
  await paula.click('#f [data-pp-club="vautour"]:visible'); await sleep(300);
  ok(await paula.evaluate(() => document.querySelector("#lv-rdv").value === "Vautour Tennis & Padel Club" && /Trondeloire 18A, 7536/.test(document.querySelector("#lv-adr").value)), "l'adresse se remplit depuis le club");
  const fr = await paula.evaluate(() => [...document.querySelectorAll("#f [data-pp-friend]")].map(x => x.closest("label").textContent.trim()));
  ok(fr.length === 4 && fr.some(t => /Jules/.test(t)) && !fr.some(t => /Zoé/.test(t)), "amis proposés : favoris réciproques seulement (pas Zoé, favorite à sens unique)");
  ok(new Set(fr).size === fr.length, "deux amies homonymes ont des noms distincts (" + fr.join(", ") + ")");
  await paula.evaluate(() => { document.querySelector("#f .lv-more").open = true; });   // les amis sont sous « Plus d'options »
  const ids = await paula.evaluate(() => [...document.querySelectorAll("#f [data-pp-friend]")].map(x => x.dataset.ppFriend));
  for (const i of ids) await paula.click(`#f [data-pp-friend="${i}"]`);
  ok(await paula.evaluate(() => document.querySelectorAll("#f [data-pp-friend]:checked").length === 2 && !document.querySelector(".pp-fr-err").hidden), "au plus 2 amis : il reste au moins une place à trouver");
  ok(/On cherche 1 joueur/.test(await paula.textContent("#f .pp-look")), "« On cherche 1 joueur »");
  const chosen = await paula.evaluate(() => [...document.querySelectorAll("#f [data-pp-friend]:checked")].map(x => x.dataset.ppFriend));
  if (SHOTS) await paula.screenshot({ path: SHOTS + "/padel-creer.png", fullPage: true });
  await paula.click('#f button[type="submit"]'); await sleep(3500);
  const r = (await db.query("select id, rdv, adr, lat, lng, max, duree, heure::text, creneaux::text[] cr, edited_at from rides where sport = 'padel'")).rows;
  ok(r.length === 1 && r[0].rdv === "Vautour Tennis & Padel Club" && /Trondeloire/.test(r[0].adr) && Math.abs(r[0].lat - 50.5925) < .01, "partie enregistrée au Vautour, avec l'adresse et la position du club");
  ok(r[0] && r[0].max === 4 && +r[0].duree === 1.5, "partie de 4, 1 h 30");
  ok(r[0] && r[0].heure === "10:30:00" && JSON.stringify(r[0].cr) === '["18:00:00"]', "heure 10:30, 18:00 gardé comme créneau encore possible");
  const rid = r[0] && r[0].id;
  const mem = (await db.query("select user_id, added_by from ride_members where ride_id = $1", [rid])).rows;
  ok(mem.length === 3 && mem.filter(m => m.added_by === P).length === 2 && chosen.every(c => mem.some(m => m.user_id === c)), "les 2 amis sont inscrits, « ajoutés par Paula »");
  await paula.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  ok(await paula.evaluate(() => { const i = document.querySelector("#main .pp-info"); return !!i && /Vautour/.test(i.textContent) && /18h00 – 19h30/.test(i.textContent) && !!i.querySelector('a.pp-site[href="https://www.vautour.be/"][rel~="noopener"]'); }),
    "page de la partie : club, adresse, lien vers le site du club, créneaux encore possibles");
  ok(await paula.evaluate(() => document.querySelectorAll("#main [data-pp-fix]").length === 2), "chef de file : boutons « Fixer 10h30 » et « Fixer 18h00 »");

  // 3. Zoé cherche une partie au Vautour, 18h00 : elle la trouve, voit avec qui elle va jouer, et rejoint
  const omar = await person(browser, "Omar", "Test", "omar@test.be");
  // Coche/décoche dans les menus (comme au doigt : la case envoie « change »)
  const setBoxes = (pg, sel, want) => pg.evaluate(([sel, want]) => document.querySelectorAll(sel).forEach(x => {
    const on = want.includes(x.dataset.ppSlot || x.dataset.ppClub); if (x.checked !== on) { x.checked = on; x.dispatchEvent(new Event("change", { bubbles: true })); } }), [sel, want]);
  await setBoxes(omar, "#sg-hq [data-pp-slot]", ["18:00"]);
  await setBoxes(omar, "#sg-hq [data-pp-club]", ["vautour"]);
  ok(await omar.evaluate(() => JSON.stringify(demande.slots) === '["18:00"]' && JSON.stringify(demande.clubs) === '["vautour"]'), "Omar choisit 18h00 et le Vautour");
  const dayK = await omar.evaluate(d => WEEK.find(k => JOURS[k] === d) || "", (await db.query("select jour::text from rides where id = $1", [rid])).rows[0].jour);
  if (dayK) await omar.selectOption("#hq-day", dayK);
  await omar.click('#sg-hq button[type="submit"]'); await sleep(1200);
  const res = await omar.evaluate(id => { const a = [...document.querySelectorAll("#sg-hq-res .sg-hq-item")].find(x => x.querySelector(`a[href="#groupe-${id}"]`) || x.innerHTML.includes(id)); return a ? a.textContent : ""; }, rid);
  ok(/Vautour Tennis & Padel Club/.test(res) && /Colle à ton filtre/.test(res), "Omar (18h00, Vautour) : la partie est proposée et colle à son filtre");
  ok(/ou 18:00/.test(res) && !/Partie amicale/.test(res), "la carte montre le créneau 18:00 encore possible, sans type de partie");
  if (SHOTS) await omar.screenshot({ path: SHOTS + "/padel-propositions.png", fullPage: true });
  await omar.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  const names = await omar.evaluate(() => [...document.querySelectorAll("#main .member .who > b")].map(b => b.textContent.trim()));
  ok(names.length >= 3 && ["Paula", "Jules", "Lina", "Théo"].filter(n => names.some(x => x.startsWith(n))).length === 3, "Omar voit avec qui il va jouer (Paula et ses 2 amis)");
  if (SHOTS) await omar.screenshot({ path: SHOTS + "/padel-partie.png", fullPage: true });
  await omar.click("#join"); await sleep(2500);
  ok((await db.query("select count(*)::int n from ride_members where ride_id = $1", [rid])).rows[0].n === 4, "Omar rejoint : la partie est complète (4/4)");

  // 4. Paula fixe le créneau de 18h00
  await paula.reload(); await sleep(2500); await hideIntro(paula); await paula.evaluate(id => { location.hash = "groupe-" + id; }, rid); await sleep(1500);
  if (SHOTS) await paula.screenshot({ path: SHOTS + "/padel-fixer.png", fullPage: true });
  await paula.click('#main [data-pp-fix="18:00"]'); await sleep(2500);
  const f = (await db.query("select heure::text, creneaux, edited_at, edit_fields from rides where id = $1", [rid])).rows[0];
  ok(f.heure === "18:00:00" && f.creneaux === null && f.edited_at && f.edit_fields.includes("heure"), "créneau fixé à 18h00 : les joueurs voient « modifié : heure »");
  ok(await paula.evaluate(() => !document.querySelector("#main [data-pp-fix]")), "plus de créneau à fixer");

  // 5. Recherche : 4 langues sans texte manquant
  for (const l of ["nl", "en", "de"]) {
    const t = await paula.evaluate(l => { LANG = l; location.hash = "trouver"; rerender(); return new Promise(r => setTimeout(() => r(document.querySelector('#f [data-pp-dd="club"] .pp-lab').textContent + "|" + document.querySelector('#f [data-pp-dd="slot"] .pp-lab').textContent), 600)); }, l);
    ok(t && !/undefined/.test(t) && !/Club\(s\) souhaité/.test(t), "trouver une partie en " + l + " : " + t);
  }
  console.log("ERREURS JS :", errors.length ? "\n" + errors.join("\n") : "aucune");
  await browser.close(); await db.end();
})().catch(e => { console.error(e); process.exit(1); });
