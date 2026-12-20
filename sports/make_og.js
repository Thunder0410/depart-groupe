// Génère les images d'aperçu de partage (WhatsApp, Facebook, Google) : assets/og/v2/<sport>.jpg, 1200 x 630.
// Photo d'accueil du sport (Deep Teal si elle existe, sinon assets/hero-<sport>.jpg) + logo validé le 17/12/2026 + nom.
// Nouveau dossier (v3…) à chaque changement : WhatsApp et Facebook gardent l'image en cache sous la même adresse. À relancer si une photo ou un logo change :
//   node sports/make_og.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), out = path.join(root, "assets", "og", "v2");
fs.mkdirSync(out, { recursive: true });
const S = {
  velo: ["Bike", "Sorties vélo en groupe"], course: ["Run", "Courir en groupe"], natation: ["Swim", "Nager en groupe"],
  rando: ["Hike", "Randonnées en groupe"], muscu: ["Gym", "Partenaires de muscu"], padel: ["Padel", "Joueurs de padel"],
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [s, [tag, line]] of Object.entries(S)) {
    const svg = fs.readFileSync(path.join(root, "design", "brand", "sportsgroup-favicon.svg"), "utf8").trim();
    const teal = path.join(root, "assets", "identites", "deep-teal", `hero-${s}.webp`);
    const hero = path.join(root, "assets", `hero-${s}.jpg`);
    const bg = fs.existsSync(teal) ? `url(data:image/webp;base64,${fs.readFileSync(teal).toString("base64")})`
      : fs.existsSync(hero) ? `url(data:image/jpeg;base64,${fs.readFileSync(hero).toString("base64")})`
      : `url(data:image/svg+xml;base64,${fs.readFileSync(path.join(root, "sports", "art", `hero-${s}.svg`)).toString("base64")})`;
    await p.setContent(`<html><body style="margin:0;width:1200px;height:630px;font-family:system-ui,sans-serif;color:#fff;
      background:linear-gradient(90deg,rgba(6,16,22,.86) 0%,rgba(6,16,22,.55) 48%,rgba(6,16,22,.05) 100%),${bg} center/cover">
      <div style="position:absolute;left:72px;bottom:80px;right:380px">
        <div style="display:flex;align-items:center;gap:22px">${svg.replace("<svg ", '<svg width="104" height="104" ')}
          <div style="font-size:64px;font-weight:800;letter-spacing:-1px">SportsGroup <span style="font-weight:500;opacity:.85">${tag}</span></div></div>
        <div style="font-size:46px;font-weight:700;margin-top:34px;line-height:1.1">${line}</div>
        <div style="font-size:28px;margin-top:14px;opacity:.85">Belgique · FR · NL · EN · DE &nbsp;—&nbsp; sportsgroup.be</div>
      </div></body></html>`);
    await p.screenshot({ path: path.join(out, `${s}.jpg`), type: "jpeg", quality: 82 });
    console.log("aperçu", s);
  }
  await b.close();
})();
