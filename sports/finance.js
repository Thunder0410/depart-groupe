/* ---------- Espace Admin : projection financière 2027-2035 ----------
   Chiffres ARRONDIS (choix de Martin, 30/11/2026) : le dépôt est public, le détail reste dans le plan privé.
   Données générées par projection-2035.py (dossier analyses du projet, hors dépôt) : python3 projection-2035.py --json
   Ligne : [année, membres inscrits fin d'année, abonnés Plus (moyenne), recettes k€, coûts k€, résultat k€]. */
var FIN_DATA = {"prudent":[[2027,1000,0,0.1,5.3,-5.3],[2028,3000,30,1.1,5.2,-4.1],[2029,6000,90,3.8,7.4,-3.6],[2030,10000,200,7.8,9.0,-1.2],[2031,14000,300,12,9.5,2.0],[2032,18000,400,15,14,1.1],[2033,22000,500,19,16,2.8],[2034,26000,600,23,23,-0.1],[2035,30000,700,26,24,2.0]],"central":[[2027,2500,10,0.4,5.3,-4.9],[2028,8000,130,4.9,7.2,-2.3],[2029,18000,390,16,17,-1.5],[2030,32000,880,29,29,0],[2031,50000,1600,53,41,12],[2032,68000,2400,76,61,15],[2033,85000,3100,97,73,25],[2034,100000,3700,117,71,47],[2035,115000,4300,136,93,43]],"optimiste":[[2027,4000,30,1.0,5.3,-4.3],[2028,15000,280,11,10,0.5],[2029,35000,1000,34,31,2.7],[2030,65000,2200,74,68,6.4],[2031,100000,4100,133,82,51],[2032,140000,6000,192,105,88],[2033,180000,8000,256,148,108],[2034,215000,9900,314,145,169],[2035,250000,11600,369,148,221]]};
var FIN_SC = "central";
var FIN_L = {
fr:{title:"Projection financière 2027-2035", sub:"Estimation, pas une promesse : montants arrondis en k€ (milliers d'euros), hors TVA, prix constants, avant impôt.",
  sc:{prudent:"Prudent",central:"Central",optimiste:"Optimiste"}, cols:["Année","Membres","Abonnés Plus","Recettes","Coûts","Résultat"],
  be:function(y){return "Équilibre atteint en "+y;}, noBe:"Pas d'équilibre avant 2036", need:function(v){return "Besoin de financement au plus bas : "+v;}, cum:function(v){return "Cumul 2027-2035 : "+v;},
  hypT:"Hypothèses", hyp:["Lancement en 2027 sur une région test, puis toute la Belgique, puis le Nord de la France et le sud des Pays-Bas à partir de 2031 (4 langues).",
   "Membres inscrits en 2035 : 30 000 (prudent), 115 000 (central), 250 000 (optimiste), tous sports confondus.",
   "Plus activé à l'automne 2027. Part d'abonnés : 2,5 %, 4 % ou 5 % des inscrits, parrainage compris (+24 % d'abonnés selon la simulation).",
   "Recette nette d'environ 27 € par abonné et par an : TVA de 21 % déduite, frais de paiement et mois offerts aux parrains compris. Environ 32 € tant que la franchise de TVA s'applique (chiffre d'affaires sous 25 000 €).",
   "Autres recettes dès 2028-2029 : événements de clubs mis en avant (30 €) et partenaires locaux.",
   "Coûts techniques faibles (site, base de données en UE, photos, e-mails, météo, cartes, Strava) : 1 à 7 k€ par an.",
   "Lancement 2027 (environ 5 k€) : dossiers préparés par l'équipe, puis relecture du juriste et de l'analyse RGPD, audit de sécurité de 2 jours, relecture NL et DE, assurance, comptable. Société (SRL) en 2030.",
   "Personnes payées seulement quand le volume l'exige : modération, maintenance, puis community manager. Martin n'est pas rémunéré dans ce tableau."]},
nl:{title:"Financiële projectie 2027-2035", sub:"Een schatting, geen belofte: afgeronde bedragen in k€ (duizend euro), excl. btw, constante prijzen, vóór belastingen.",
  sc:{prudent:"Voorzichtig",central:"Centraal",optimiste:"Optimistisch"}, cols:["Jaar","Leden","Plus-abonnees","Inkomsten","Kosten","Resultaat"],
  be:function(y){return "Break-even in "+y;}, noBe:"Geen break-even vóór 2036", need:function(v){return "Grootste financieringsbehoefte: "+v;}, cum:function(v){return "Totaal 2027-2035: "+v;},
  hypT:"Aannames", hyp:["Start in 2027 in één testregio, dan heel België, vanaf 2031 ook Noord-Frankrijk en het zuiden van Nederland (4 talen).",
   "Ingeschreven leden in 2035: 30 000 (voorzichtig), 115 000 (centraal), 250 000 (optimistisch), alle sporten samen.",
   "Plus actief vanaf het najaar van 2027. Aandeel abonnees: 2,5 %, 4 % of 5 % van de leden, inclusief peterschap (+24 % abonnees volgens de simulatie).",
   "Netto-inkomsten van ongeveer € 27 per abonnee per jaar: 21 % btw afgetrokken, betaalkosten en gratis maanden voor peters inbegrepen. Ongeveer € 32 zolang de btw-vrijstellingsregeling geldt (omzet onder € 25 000).",
   "Andere inkomsten vanaf 2028-2029: uitgelichte clubevenementen (€ 30) en lokale partners.",
   "Lage technische kosten (site, database in de EU, foto's, e-mails, weer, kaarten, Strava): 1 tot 7 k€ per jaar.",
   "Start 2027 (ongeveer 5 k€): dossiers door het team voorbereid, daarna nalezing door een jurist en van de AVG-analyse, beveiligingsaudit van 2 dagen, nalezing NL en DE, verzekering, boekhouder. Vennootschap (BV) in 2030.",
   "Betaalde mensen pas wanneer het volume het vraagt: moderatie, onderhoud, daarna een community manager. Martin wordt in deze tabel niet vergoed."]},
en:{title:"Financial projection 2027-2035", sub:"An estimate, not a promise: amounts rounded in k€ (thousands of euros), excl. VAT, constant prices, before tax.",
  sc:{prudent:"Cautious",central:"Central",optimiste:"Optimistic"}, cols:["Year","Members","Plus subscribers","Revenue","Costs","Result"],
  be:function(y){return "Break-even in "+y;}, noBe:"No break-even before 2036", need:function(v){return "Peak funding need: "+v;}, cum:function(v){return "Total 2027-2035: "+v;},
  hypT:"Assumptions", hyp:["Launch in 2027 in one test region, then all of Belgium, then northern France and the southern Netherlands from 2031 (4 languages).",
   "Registered members in 2035: 30,000 (cautious), 115,000 (central), 250,000 (optimistic), all sports combined.",
   "Plus switched on in autumn 2027. Share of subscribers: 2.5%, 4% or 5% of members, referrals included (+24% subscribers in the simulation).",
   "Net revenue of about €27 per subscriber per year: 21% VAT removed, payment fees and free months for referrers included. About €32 while the VAT exemption for small businesses applies (turnover under €25,000).",
   "Other revenue from 2028-2029: featured club events (€30) and local partners.",
   "Low technical costs (site, EU database, photos, e-mails, weather, maps, Strava): €1k to €7k a year.",
   "2027 launch (about €5k): files prepared by the team, then review by a lawyer of the terms and GDPR assessment, 2-day security audit, native NL and DE review, insurance, accountant. Company (SRL) in 2030.",
   "Paid staff only when volume requires it: moderation, maintenance, then a community manager. Martin is not paid in this table."]},
de:{title:"Finanzprognose 2027-2035", sub:"Eine Schätzung, kein Versprechen: gerundete Beträge in T€ (Tausend Euro), ohne MwSt., konstante Preise, vor Steuern.",
  sc:{prudent:"Vorsichtig",central:"Mittel",optimiste:"Optimistisch"}, cols:["Jahr","Mitglieder","Plus-Abos","Einnahmen","Kosten","Ergebnis"],
  be:function(y){return "Gewinnschwelle "+y;}, noBe:"Keine Gewinnschwelle vor 2036", need:function(v){return "Höchster Finanzierungsbedarf: "+v;}, cum:function(v){return "Summe 2027-2035: "+v;},
  hypT:"Annahmen", hyp:["Start 2027 in einer Testregion, dann ganz Belgien, ab 2031 auch Nordfrankreich und der Süden der Niederlande (4 Sprachen).",
   "Registrierte Mitglieder 2035: 30 000 (vorsichtig), 115 000 (mittel), 250 000 (optimistisch), alle Sportarten zusammen.",
   "Plus ab Herbst 2027. Anteil der Abonnenten: 2,5 %, 4 % oder 5 % der Mitglieder, Empfehlungen eingerechnet (+24 % Abos laut Simulation).",
   "Nettoeinnahmen von etwa 27 € pro Abo und Jahr: 21 % MwSt. abgezogen, Zahlungsgebühren und Gratismonate für Werber eingerechnet. Etwa 32 €, solange die Kleinunternehmerregelung gilt (Umsatz unter 25 000 €).",
   "Weitere Einnahmen ab 2028-2029: hervorgehobene Vereinsevents (30 €) und lokale Partner.",
   "Niedrige Technikkosten (Website, Datenbank in der EU, Fotos, E-Mails, Wetter, Karten, Strava): 1 bis 7 T€ pro Jahr.",
   "Start 2027 (etwa 5 T€): vom Team vorbereitete Unterlagen, dann Prüfung durch einen Juristen und der DSGVO-Folgenabschätzung, 2-tägiges Sicherheitsaudit, muttersprachliche Prüfung NL und DE, Versicherung, Buchhalter. Gesellschaft (GmbH) ab 2030.",
   "Bezahlte Mitarbeit erst, wenn das Volumen es verlangt: Moderation, Wartung, dann Community-Manager. Martin wird in dieser Tabelle nicht bezahlt."]}
};
function FIN_U(){ return LANG === "de" ? "T€" : "k€"; }
function FIN_N(v){ return (v < 0 ? "−" : "") + fmtN(Math.abs(v), Math.abs(v) < 10 && v % 1 ? 1 : 0); }
function FIN_K(v){ return FIN_N(v) + " " + FIN_U(); }
function FIN_C(v){ return FIN_N(v) + '<span class="fin-u"> ' + FIN_U() + "</span>"; }
function FIN_HTML(){
  var L = FIN_L[LANG] || FIN_L.fr, rows = FIN_DATA[FIN_SC], cum = 0, low = 0, be = null;
  rows.forEach(function(r){ cum += r[5]; if (cum < low) low = cum; if (be === null && r[5] >= 0) be = r[0]; });
  var tb = rows.map(function(r){
    return "<tr><th scope=\"row\">" + r[0] + "</th><td><span class=\"fin-u\">" + fmtN(r[1]) + "</span><span class=\"fin-u2\">" + fmtN(r[1] / 1000, r[1] < 10000 && r[1] % 1000 ? 1 : 0) + "\u00a0k</span></td><td>" + fmtN(r[2]) + "</td><td>" + FIN_C(r[3]) + "</td><td>" + FIN_C(r[4]) +
      "</td><td class=\"" + (r[5] < 0 ? "neg" : "pos") + "\"><b>" + FIN_C(r[5]) + "</b></td></tr>"; }).join("");
  return '<section class="card stack fin" id="fin">' +
    '<div class="fin-h"><div><h2>' + L.title + '</h2><p class="muted" style="font-size:13.5px">' + L.sub + '</p></div>' +
    '<div class="toggle2" role="group" aria-label="' + L.title + '">' + ["prudent","central","optimiste"].map(function(k){ return '<button type="button" data-fin="' + k + '" aria-pressed="' + (k === FIN_SC) + '">' + L.sc[k] + "</button>"; }).join("") + "</div></div>" +
    '<div class="fin-sum"><span>' + (be ? L.be(be) : L.noBe) + "</span><span>" + L.need(FIN_K(Math.round(low))) + "</span><span>" + L.cum(FIN_K(Math.round(cum))) + "</span></div>" +
    '<div class="fin-wrap"><table class="fin-t num"><thead><tr>' + L.cols.map(function(c, i){ return '<th scope="col">' + c + (i > 2 ? '<small class="fin-u2"> (' + FIN_U() + ")</small>" : "") + "</th>"; }).join("") + "</tr></thead><tbody>" + tb + "</tbody></table></div>" +
    '<details class="fin-hyp"><summary>' + L.hypT + "</summary><ul>" + L.hyp.map(function(h){ return "<li>" + h + "</li>"; }).join("") + "</ul></details></section>";
}
(function(){
  var css = ".fin-h{display:flex;gap:12px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}" +
    ".fin-sum{display:flex;flex-wrap:wrap;gap:6px}.fin-sum span{font-size:13px;font-weight:600;padding:5px 10px;border-radius:999px;background:var(--bg);border:1px solid var(--line)}" +
    ".fin-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -4px}" +
    ".fin-t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}" +
    ".fin-t th,.fin-t td{padding:7px 8px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line)}" +
    ".fin-t thead th{font-size:12px;color:var(--muted);font-weight:700;vertical-align:bottom;white-space:normal}" +
    ".fin-t th[scope=row],.fin-t thead th:first-child{text-align:left}.fin-t tbody tr:last-child>*{border-bottom:0}" +
    ".fin-t td.neg{color:var(--warn,#b3261e)}.fin-t td.pos{color:var(--fg)}" +
    ".fin-hyp summary{cursor:pointer;font-weight:700;font-size:14px}.fin-hyp ul{margin:8px 0 0;padding-left:18px;display:grid;gap:5px;font-size:13.5px;color:var(--muted)}" +
    ".fin-u2{display:none;font-weight:600}" +
    "@media (max-width:520px){.fin-t{font-size:12.5px}.fin-t th,.fin-t td{padding:6px 4px}.fin-u{display:none}.fin-u2{display:inline}.fin-t thead th{font-size:11px}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-fin]"); if (!b) return;
    FIN_SC = b.getAttribute("data-fin"); var box = document.getElementById("fin");
    if (box) box.outerHTML = FIN_HTML();
  });
})();
var _admChartsFin = admCharts;
admCharts = function(){ return FIN_HTML() + _admChartsFin.apply(this, arguments); };
