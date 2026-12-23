// Fiches ouvertes à tous, recherche d'amis, calendrier des favoris et chiffres sûrs (Martin, 08/12/2026),
// sur la démo autonome (dist/, aucune base de données) :
//   python3 sports/build.py && node outils/test-mode-test/e2e-fiches-accueil.js      (SHOTS=<dossier> pour les captures)
const { chromium } = require("playwright");
const path = require("path");
const FILE = "file://" + path.resolve(__dirname, "../../dist/sportsgroup-multisports.html");
const SHOTS = process.env.SHOTS || "";
let step = 0; const ok = (c, m) => { step++; console.log((c ? "OK  " : "FAIL") + " " + step + ". " + m); if (!c) process.exitCode = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 390, height: 860 }, { width: 1280, height: 900 }]) {
    const W = vp.width > 900 ? "ordinateur" : "mobile";
    const p = await browser.newPage({ viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1 });
    const errors = []; p.on("pageerror", e => errors.push(e.message));
    await p.route(/^https?:\/\//, r => r.abort());
    await p.goto(FILE); await sleep(800);
    await p.evaluate(() => { const i = document.getElementById("intro"); if (i) i.remove(); location.hash = "#accueil"; }); await sleep(250);

    // Accueil : sorties prévues, calendrier des favoris, plus de « Ajouter une sortie », liens gardés
    let t = await p.$eval("#main", m => m.innerText);
    ok(await p.$("#sg-hq-plan") && await p.$("#sg-cal"), W + " · accueil : sorties prévues puis calendrier des favoris");
    ok(!/Ajouter une sortie/.test(t) && !(await p.$("#sg-hq")), W + " · accueil : plus de « Ajouter une sortie » (le bouton + suffit)");
    const days = await p.$$eval("#sg-cal [data-cal-day]", b => b.map(x => x.dataset.calDay));
    ok(days.length === 14 && new Date(days[13]) - new Date(days[0]) === 13 * 864e5, W + " · calendrier sur deux semaines (" + days[0] + " → " + days[13] + ")");
    const favDay = await p.$$eval("#sg-cal [data-cal-day]", b => (b.find(x => x.querySelector(".sg-cal-dot.fav")) || {}).dataset?.calDay || "");
    ok(!!favDay, W + " · un jour porte le point d'un favori (" + favDay + ")");
    await p.click('#sg-cal [data-cal-day="' + favDay + '"]'); await sleep(150);
    t = await p.$eval("#sg-cal .sg-cal-sel", m => m.innerText);
    ok(/★ (Sophie L\.|Pieter V\.)/.test(t), W + " · jour choisi : le groupe avec le favori est listé (« " + t.split("\n").slice(1, 3).join(" ") + " »)");
    const alt = await p.$$eval("#main .sg-hq-alt > *", a => a.map(x => (x.getAttribute("href") || "") + (x.dataset.gdOpen !== undefined ? "guide" : "")));
    ok(alt.includes("#semaine") && alt.includes("#rdv") && alt.includes("guide"), W + " · liens gardés : Ma semaine, RDV habituels, Mode d'emploi (" + alt.join(", ") + ")");
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "accueil-calendrier-" + W + ".png"), fullPage: true });
    if (W === "mobile") {
      const bar = await p.$$eval("#tabs div > a", a => a.map(x => x.getAttribute("href")));
      ok(bar.length === 5 && bar[3] === "#cyclos", "mobile · barre du bas : « Amis » à la place de Défis (" + bar.join(", ") + ")");
    } else {
      // Menu latéral : « Amis » dans les trois univers et les quatre langues, une seule entrée allumée (Martin, 23/12/2026)
      await p.evaluate(() => { location.hash = "#cyclos"; }); await sleep(250);
      for (const da of ["teal", "neon", "nature"]) {
        const names = [];
        for (const l of ["nl", "en", "de", "fr"]) {
          await p.evaluate(([da, l]) => { document.documentElement.setAttribute("data-da", da); LANG = l; rerender(); }, [da, l]); await sleep(120);
          names.push(await p.$$eval('#topnav a[href="#cyclos"]', a => a.filter(x => x.offsetWidth).map(x => x.textContent.trim()).join("+")));
        }
        ok(names.join("|") === "Vrienden|Friends|Freunde|Amis", "ordinateur · menu latéral " + da + " : « Amis » en 4 langues (" + names.join(", ") + ")");
        const on = await p.$$eval('#topnav a[aria-current="page"]', a => a.map(x => x.getAttribute("href")));
        ok(on.join() === "#cyclos", "ordinateur · menu latéral " + da + " : seule « Amis » est allumée sur sa page (" + on.join(", ") + ")");
      }
      await p.evaluate(() => { document.documentElement.setAttribute("data-da", "teal"); location.hash = "#avis"; }); await sleep(250);
      const onAvis = await p.$$eval('#topnav a[aria-current="page"]', a => a.map(x => x.getAttribute("href")));
      ok(onAvis.join() === "#avis", "ordinateur · page Avis : « Mes sorties » n'est plus allumée en même temps (" + onAvis.join(", ") + ")");
      await p.evaluate(() => { location.hash = "#accueil"; }); await sleep(250);
      await p.click('#topnav a[href="#cyclos"]', { timeout: 2000 }).catch(() => {}); await sleep(250);
      ok(await p.evaluate(() => location.hash === "#cyclos" && !!document.getElementById("sg-mb-form")), "ordinateur · un clic sur « Amis » ouvre la page Mes amis");
    }

    // Mes sorties : trois chiffres sûrs, plus de km ni d'heures
    await p.evaluate(() => { location.hash = "#mes-sorties"; }); await sleep(250);
    t = await p.$eval("#main", m => m.innerText);
    const tiles = await p.$$eval("#main .tiles .tile small", s => s.map(x => x.textContent));
    ok(tiles.slice(0, 3).join("|") === "groupes rejoints|groupes créés|partenaires différents", W + " · Mes sorties : " + tiles.slice(0, 3).join(", "));
    ok(!/km en groupe|h en selle|km\/h de moyenne|Kilomètres en groupe/.test(t) && /Sorties de groupe par mois/.test(t), W + " · Mes sorties : plus de km ni d'heures estimés, graphique en sorties par mois");

    // Fiche d'un membre : ouverte, chiffres sûrs, pas de km ni de niveau de confiance pendant le test
    await p.evaluate(() => { location.hash = "#groupe-g6"; }); await sleep(250);
    const link = await p.$("#main .member a.mlink[data-member]");
    ok(!!link, W + " · fiche du groupe : les prénoms sont des liens vers la fiche");
    await link.click(); await sleep(250);
    t = await p.$eval("#main", m => m.innerText);
    ok(/groupes rejoints/i.test(t) && /groupes créés/i.test(t) && /partenaires différents/i.test(t), W + " · fiche : groupes rejoints, groupes créés, partenaires différents");
    ok(!/km ensemble|heures ensemble/.test(t), W + " · fiche : plus de km ni d'heures ensemble");
    ok(!(await p.$("#main .mp-head .tb")) && !(await p.$("#main .mp-trust")), W + " · fiche : pas de niveau de confiance pendant le test");
    ok(!!(await p.$("#main [data-mp-report]")), W + " · fiche : bouton « Signaler ce profil » (DSA)");
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "fiche-membre-" + W + ".png"), fullPage: true });

    // Recherche d'amis dans « Mes amis »
    await p.evaluate(() => { location.hash = "#cyclos"; }); await sleep(250);
    await p.fill("#sg-mb-q", "k"); await p.click("#sg-mb-form button"); await sleep(200);
    ok(/au moins 2 lettres/.test(await p.$eval("#sg-mb", m => m.innerText)), W + " · recherche : 1 lettre refusée");
    await p.fill("#sg-mb-q", "kar"); await p.click("#sg-mb-form button"); await sleep(200);
    const res = await p.$$eval("#sg-mb .sg-mb-row .mlink", a => a.map(x => x.textContent));
    ok(res.includes("Karim B."), W + " · recherche « kar » : " + res.join(", "));
    await p.click('#sg-mb [data-fav="Karim B."]'); await sleep(200);
    ok(await p.evaluate(() => favs.has("Karim B.")), W + " · ★ depuis la recherche : Karim B. ajouté aux favoris");
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "recherche-amis-" + W + ".png"), fullPage: false });
    await p.click('#sg-mb a.mlink[data-member="karim-b"]'); await sleep(250);
    ok(/Karim B\./.test(await p.$eval("#main h1", h => h.textContent)), W + " · la fiche s'ouvre depuis la recherche");
    await p.evaluate(() => { favs.delete("Karim B."); });

    // Autres langues
    for (const [l, re] of [["nl", /kalender van je favorieten/i], ["en", /favourites' calendar/i], ["de", /Kalender deiner Favoriten/i]]) {
      await p.evaluate(l => { LANG = l; location.hash = "#mes-sorties"; location.hash = "#accueil"; }, l); await sleep(250);
      ok(re.test(await p.$eval("#sg-cal", m => m.innerText)), W + " · calendrier traduit (" + l + ")");
    }
    await p.evaluate(() => { LANG = "fr"; });
    ok(!errors.length, W + " · aucune erreur JavaScript" + (errors.length ? " : " + errors.join(" | ") : ""));
    await p.close();
  }
  await browser.close();
})();
