// Textes des relances par e-mail (supabase/functions/mail-nudge/textes.js) : 4 langues, lien de désinscription,
// aucun texte d'un membre, mots à éviter. node test-relance-email.mjs → « OK … » ; une erreur arrête le script.
import { mailText } from "../../supabase/functions/mail-nudge/textes.js";
const fail = (m) => { console.error("ERREUR " + m); process.exit(1); };
const stop = "https://sportsgroup.be/?stop=" + "a".repeat(64), home = "https://sportsgroup.be/";
const seen = new Set();
for (const lang of ["fr", "nl", "en", "de"]) for (const step of [1, 2]) for (const sport of ["velo", "padel"]) {
  const m = mailText(lang, step, sport, 3, 2, home, stop);
  if (!m.subject || seen.has(lang + m.subject + step)) fail(`sujet ${lang}/${step}/${sport}`);
  seen.add(lang + m.subject + step);
  if (!m.text.includes(stop) || !m.html.includes(stop.replace(/&/g, "&amp;"))) fail(`lien de désinscription absent ${lang}/${step}`);
  if (!m.text.includes(home) || !m.html.includes(`href="${home}"`)) fail(`lien du site absent ${lang}`);
  if (!m.html.includes(`lang="${lang}"`)) fail(`langue du HTML ${lang}`);
  if (!/\b3\b/.test(m.text)) fail(`nombre de groupes absent ${lang}`);
  if (/16 ans|club vérifié|100 % sécurisé|sans risque|encadré/i.test(m.text)) fail(`mot à éviter ${lang}`);
}
const fr = mailText("fr", 1, "velo", 0, 0, home, stop);
if (/groupe(s)? se prépare/.test(fr.text)) fail("phrase « 0 groupe » affichée");
const x = mailText("xx", 1, "velo", "<b>", "1", 'https://x/"><script>', stop);
if (x.html.includes("<script>") || x.html.includes("<b>")) fail("HTML non échappé");
if (!x.text.startsWith("Bonjour")) fail("langue inconnue : français attendu");
console.log("OK : 4 langues × 2 relances × vélo/padel, lien de désinscription et lien du site dans chaque e-mail, aucun texte de membre, HTML échappé");
