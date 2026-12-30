/* Aide commune des scénarios Playwright (28/12/2026) :
   - le site choisit maintenant sa langue et son heure d'après l'appareil : les scénarios se placent par défaut en français de Belgique, à l'heure de Bruxelles ;
   - la case « 18 ans ou plus » est au-dessus du dernier bouton de l'inscription ;
   - les villes et les adresses se choisissent dans une recherche. */
const { chromium: base, devices } = require("playwright");
const FR = { locale: "fr-BE", timezoneId: "Europe/Brussels" };
const chromium = { launch: async o => { const b = await base.launch(o), ctx = b.newContext.bind(b), page = b.newPage.bind(b);
  b.newContext = c => ctx({ ...FR, ...c }); b.newPage = c => page({ ...FR, ...c }); return b; } };
/* « Continuer » ; à la dernière étape, coche d'abord « J'ai 18 ans ou plus » */
async function next(p) { if (await p.$("#sglegal .sga-gate #a-age:not(:checked)")) await p.check("#a-age"); await p.click("#sglegal [data-next]"); }
/* Choisit une ville déjà connue du site dans un champ de recherche */
const town = (p, id, key) => p.evaluate(([id, key]) => { const h = document.getElementById(id), q = document.getElementById(id + "-q"), b = h.closest("[data-place]"); h.value = key; q.value = lieu(key); b.dataset.ok = "1";
  h.dispatchEvent(new Event("input", { bubbles: true })); h.dispatchEvent(new Event("change", { bubbles: true })); }, [id, key]);
/* Point de rendez-vous de « Lancer mon groupe » : comme un lieu choisi dans la recherche, sans position exacte (le point se place ensuite sur la carte) */
const rdv = (p, name, adr) => p.evaluate(([name, adr]) => { const q = document.querySelector("#f #lieu-q"); q.value = name; q.closest("[data-place]").dataset.ok = "1"; SG_LEAD_PICK(document.querySelector("#f #lieu").value, { name, adr }); }, [name, adr || ""]);
module.exports = { chromium, devices, next, town, rdv };
