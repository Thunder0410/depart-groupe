// Génère les icônes de l'appli (PNG) à partir des pictogrammes sports/brand/emblem-*.svg.
// À relancer seulement si un pictogramme change :  node sports/make_icons.js
// Sorties : assets/icons/<sport>-{192,512}.png (coins arrondis), <sport>-maskable-512.png (plein cadre, Android),
//           <sport>-apple-180.png (iPhone), <sport>-32.png (favicon)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), out = path.join(root, "assets", "icons");
fs.mkdirSync(out, { recursive: true });
const sports = ["velo", "course", "natation", "rando", "muscu", "padel"];
function fullBleed(svg, scale) {
  const fill = svg.match(/<rect[^>]*fill="([^"]+)"/)[1];
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<rect[^>]*\/>/, "");
  const o = (48 - 48 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${fill}"/><g transform="translate(${o} ${o}) scale(${scale})">${inner}</g></svg>`;
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of sports) {
    const svg = fs.readFileSync(path.join(root, "sports", "brand", `emblem-${s}.svg`), "utf8").trim();
    const jobs = [[`${s}-192.png`, svg, 192], [`${s}-512.png`, svg, 512], [`${s}-32.png`, svg, 32],
                  [`${s}-maskable-512.png`, fullBleed(svg, 0.72), 512], [`${s}-apple-180.png`, fullBleed(svg, 0.86), 180]];
    for (const [name, src, size] of jobs) {
      await p.setViewportSize({ width: size, height: size });
      await p.setContent(`<html><body style="margin:0;background:transparent">${src.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
      await p.locator("svg").screenshot({ path: path.join(out, name), omitBackground: true });
    }
    console.log("icônes", s);
  }
  await b.close();
})();
