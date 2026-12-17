// Textes des e-mails de relance (FR, NL, EN, DE), utilisés par index.ts et vérifiés par outils/test-mode-test/test-relance-email.mjs.
// Rien d'autre que des textes fixes, deux nombres et deux liens construits par la fonction : aucun prénom, aucun texte d'un membre.
const T = {
  fr: {
    s1: { velo: "On roule ensemble cette semaine ?", padel: "Une partie de padel cette semaine ?" },
    s2: { velo: "Ton groupe t'attend toujours", padel: "Ta partie de padel t'attend toujours" },
    hi: "Bonjour,",
    p1: "Ça fait trois semaines que tu n'as plus ouvert SportsGroup. À plusieurs, la motivation vient toute seule : dis-nous quand tu es libre, le site te trouve un groupe à ton allure.",
    p1p: "Ça fait trois semaines que tu n'as plus ouvert SportsGroup. Dis-nous quand tu es libre : le site te trouve trois partenaires de ton niveau.",
    p2: "Ça fait deux mois que tu n'as plus ouvert SportsGroup. Si tu as envie de reprendre, il suffit d'indiquer quand tu es libre. C'est notre dernier e-mail : on ne t'écrira plus tant que tu ne reviens pas.",
    g: (n) => n === 1 ? "1 groupe se prépare dans les 7 prochains jours." : n + " groupes se préparent dans les 7 prochains jours.",
    r: (n) => n === 1 ? "1 RDV habituel est ouvert à tous." : n + " RDV habituels sont ouverts à tous.",
    go: "Voir ce qui se prépare",
    why: "Tu reçois cet e-mail parce que tu as un compte SportsGroup et que la case « M'écrire si je ne passe plus » est cochée dans ton profil. Deux e-mails au plus, puis plus rien.",
    stop: "Ne plus recevoir ces e-mails",
    stopTxt: "Ne plus recevoir ces e-mails (un clic, sans te connecter) :",
  },
  nl: {
    s1: { velo: "Fietsen we deze week samen?", padel: "Een partijtje padel deze week?" },
    s2: { velo: "Je groep wacht nog altijd op je", padel: "Je padelmatch wacht nog altijd op je" },
    hi: "Hallo,",
    p1: "We hebben je al drie weken niet meer gezien op SportsGroup. Samen komt de motivatie vanzelf: laat weten wanneer je vrij bent, de site vindt een groep op jouw tempo.",
    p1p: "We hebben je al drie weken niet meer gezien op SportsGroup. Laat weten wanneer je vrij bent: de site vindt drie partners van jouw niveau.",
    p2: "Je bent al twee maanden niet meer langsgekomen. Zin om opnieuw te beginnen? Geef gewoon aan wanneer je vrij bent. Dit is onze laatste e-mail: we schrijven je niet meer zolang je niet terugkomt.",
    g: (n) => n === 1 ? "1 groep wordt de komende 7 dagen gevormd." : n + " groepen worden de komende 7 dagen gevormd.",
    r: (n) => n === 1 ? "1 vaste afspraak staat open voor iedereen." : n + " vaste afspraken staan open voor iedereen.",
    go: "Bekijk wat er gepland is",
    why: "Je krijgt deze e-mail omdat je een SportsGroup-account hebt en het vakje « Mij mailen als ik niet meer langskom » in je profiel aangevinkt is. Hoogstens twee e-mails, daarna niets meer.",
    stop: "Deze e-mails niet meer ontvangen",
    stopTxt: "Deze e-mails niet meer ontvangen (één klik, zonder in te loggen):",
  },
  en: {
    s1: { velo: "Ride together this week?", padel: "A game of padel this week?" },
    s2: { velo: "Your group is still waiting for you", padel: "Your padel match is still waiting for you" },
    hi: "Hello,",
    p1: "We haven't seen you on SportsGroup for three weeks. Motivation comes easier in a group: tell us when you're free and the site finds you a group at your pace.",
    p1p: "We haven't seen you on SportsGroup for three weeks. Tell us when you're free and the site finds you three partners at your level.",
    p2: "You haven't stopped by for two months. If you feel like getting back into it, just say when you're free. This is our last email: we won't write again unless you come back.",
    g: (n) => n === 1 ? "1 group is forming over the next 7 days." : n + " groups are forming over the next 7 days.",
    r: (n) => n === 1 ? "1 regular meet-up is open to everyone." : n + " regular meet-ups are open to everyone.",
    go: "See what's coming up",
    why: "You're receiving this email because you have a SportsGroup account and the box \"Email me if I stop coming\" is ticked in your profile. Two emails at most, then nothing.",
    stop: "Stop these emails",
    stopTxt: "Stop these emails (one click, no login needed):",
  },
  de: {
    s1: { velo: "Fahren wir diese Woche zusammen?", padel: "Diese Woche eine Runde Padel?" },
    s2: { velo: "Deine Gruppe wartet noch auf dich", padel: "Dein Padel-Match wartet noch auf dich" },
    hi: "Hallo,",
    p1: "Wir haben dich seit drei Wochen nicht mehr bei SportsGroup gesehen. Zusammen kommt die Motivation von selbst: Sag uns, wann du Zeit hast, und die Seite findet eine Gruppe in deinem Tempo.",
    p1p: "Wir haben dich seit drei Wochen nicht mehr bei SportsGroup gesehen. Sag uns, wann du Zeit hast, und die Seite findet drei Partner auf deinem Niveau.",
    p2: "Du warst seit zwei Monaten nicht mehr da. Wenn du wieder einsteigen möchtest, gib einfach an, wann du Zeit hast. Das ist unsere letzte E-Mail: Wir schreiben dir erst wieder, wenn du zurückkommst.",
    g: (n) => n === 1 ? "1 Gruppe bildet sich in den nächsten 7 Tagen." : n + " Gruppen bilden sich in den nächsten 7 Tagen.",
    r: (n) => n === 1 ? "1 fester Treff ist offen für alle." : n + " feste Treffs sind offen für alle.",
    go: "Ansehen, was geplant ist",
    why: "Du erhältst diese E-Mail, weil du ein SportsGroup-Konto hast und das Kästchen „Mir schreiben, wenn ich nicht mehr vorbeikomme“ in deinem Profil angekreuzt ist. Höchstens zwei E-Mails, danach nichts mehr.",
    stop: "Diese E-Mails nicht mehr erhalten",
    stopTxt: "Diese E-Mails nicht mehr erhalten (ein Klick, ohne Anmeldung):",
  },
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function mailText(lang, step, sport, nGroups, nRdv, home, stopUrl) {
  const t = T[lang] || T.fr, sp = sport === "padel" ? "padel" : "velo";
  const subject = (step === 2 ? t.s2 : t.s1)[sp];
  const lead = step === 2 ? t.p2 : sp === "padel" ? t.p1p : t.p1;
  const facts = [];
  const g = Math.max(0, Math.floor(Number(nGroups) || 0)), r = Math.max(0, Math.floor(Number(nRdv) || 0));
  if (g > 0) facts.push(t.g(g));
  if (r > 0 && sp !== "padel") facts.push(t.r(r));
  const text = [t.hi, "", lead, ...(facts.length ? ["", ...facts] : []), "", t.go + " : " + home, "", "—", t.why, t.stopTxt + " " + stopUrl, "SportsGroup · sportsgroup.be"].join("\n");
  const p = (s, st) => `<p style="margin:0 0 14px;${st || ""}">${s}</p>`;
  const html = `<!DOCTYPE html><html lang="${esc(lang in T ? lang : "fr")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>` +
    `<body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1d2430;line-height:1.5">` +
    `<div style="max-width:560px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:12px;padding:24px">` +
    `<p style="margin:0 0 18px;font-weight:bold;font-size:18px">SportsGroup</p>` + p(esc(t.hi)) + p(esc(lead)) +
    facts.map((f) => p(esc(f), "font-weight:bold")).join("") +
    `<p style="margin:22px 0"><a href="${esc(home)}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${esc(t.go)}</a></p>` +
    `</div><p style="font-size:12px;color:#5b6472;margin:16px 4px">${esc(t.why)}<br><a href="${esc(stopUrl)}" style="color:#5b6472">${esc(t.stop)}</a><br>SportsGroup · sportsgroup.be</p></div></body></html>`;
  return { subject, text, html };
}
