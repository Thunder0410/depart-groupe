// Génère les icônes de l'appli (PNG) à partir du logo SportsGroup (design/brand/sportsgroup-favicon.svg, validé par Martin le 17/12/2026) :
// même symbole pour tous les sports, avec une bande de la couleur du sport en bas pour distinguer les applis installées.
// À relancer seulement si le logo change :  node sports/make_icons.js
// Sorties : assets/icons/v2/<sport>-{192,512}.png (coins arrondis), <sport>-maskable-512.png (plein cadre, Android),
//           <sport>-apple-180.png (iPhone), <sport>-32.png (favicon)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), out = path.join(root, "assets", "icons", "v2")  // nouveau dossier à chaque changement de logo (caches Windows/Android);
fs.mkdirSync(out, { recursive: true });
const sports = ["velo", "course", "natation", "rando", "muscu", "padel"];
const SPORT = { velo: "#2a6bb0", course: "#d0402a", natation: "#0f8ea6", rando: "#3a8a50", muscu: "#6d4fd6", padel: "#d12a6c" };  // couleurs des sports (sports/identities.css)
const fav = fs.readFileSync(path.join(root, "design", "brand", "sportsgroup-favicon.svg"), "utf8").trim();
// Tuile 48×48 : fond pétrole arrondi, symbole, bande du sport (sauf pour le favicon 32 px, trop petit)
function tile(s, band) {
  const inner = fav.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/id="sgf"/g, `id="sgf-${s}"`).replace(/url\(#sgf\)/g, `url(#sgf-${s})`);
  const clip = `<clipPath id="c-${s}"><rect width="100" height="100" rx="22"/></clipPath>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${clip}</defs><g clip-path="url(#c-${s})">${inner}${band ? `<rect y="88" width="100" height="12" fill="${SPORT[s]}"/>` : ""}</g></svg>`;
}
// Plein cadre (Android « maskable » sans bande, coupée par le masque ; iPhone avec la bande du sport en bas)
function fullBleed(svg, scale, band) {
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/rx="22"/g, "");
  const o = (100 - 100 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0e2c33"/><g transform="translate(${o} ${o}) scale(${scale})">${inner}</g>${band ? `<rect y="90" width="100" height="10" fill="${band}"/>` : ""}</svg>`;
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of sports) {
    const svg = tile(s, true), small = tile(s, false);
    const jobs = [[`${s}-192.png`, svg, 192], [`${s}-512.png`, svg, 512], [`${s}-32.png`, small, 32],
                  [`${s}-maskable-512.png`, fullBleed(small, 0.8), 512], [`${s}-apple-180.png`, fullBleed(small, 0.9, SPORT[s]), 180]];
    for (const [name, src, size] of jobs) {
      await p.setViewportSize({ width: size, height: size });
      await p.setContent(`<html><body style="margin:0;background:transparent">${src.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
      await p.locator("svg").screenshot({ path: path.join(out, name), omitBackground: true });
    }
    console.log("icônes", s);
  }
  await b.close();
})();
