#!/usr/bin/env python3
"""Génère les trois sites jumeaux (vélo, course à pied, randonnée) à partir de la démo vélo.

La démo vélo (src/demo.html, copie de /mnt/project-files/demo/index.html) n'est jamais modifiée :
ce script y ajoute le logo, les couleurs, la photo d'accueil et la couche sport.

    python3 sports/build.py                 # source par défaut : src/demo.html
    python3 sports/build.py chemin/demo.html

Sorties (racine du dépôt, servies par GitHub Pages) :
    index.html          site vélo
    course/index.html   site course à pied
    rando/index.html    site randonnée
    dist/sportsgroup-multisports.html  fichier autonome avec les trois sports (bascule par le sélecteur)

Photos : déposer assets/hero-velo.jpg, assets/hero-course.jpg, assets/hero-rando.jpg ;
tant qu'elles manquent, l'illustration provisoire (sports/art/*.svg) s'affiche.
"""
import base64, json, os, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import seo  # référencement : balises, sitemap.xml, robots.txt

BRAND = "SportsGroup"          # nom de marque commun : à changer ici si Martin en choisit un autre
SPORTS = ["velo", "course", "natation", "rando", "muscu", "padel"]  # ajouter un sport : ici, dans layer.js (SPORTS, SPORT_TXT, SPORT_LEX, SPORT_DATA), layer.css, brand/ et art/
TAGS = {"velo": "Bike", "course": "Run", "rando": "Hike", "natation": "Swim", "muscu": "Gym", "padel": "Padel"}
# Couleurs de la fenêtre de l'appli installée (barre de titre, écran de lancement) : mêmes valeurs que layer.css
THEME = {"velo": ("#1f4e79", "#eef1f4"), "course": ("#9e2c15", "#f6f1ef"), "rando": ("#24532f", "#eef2ec"),
         "natation": ("#075264", "#edf4f5"), "muscu": ("#3a2585", "#f1eff7"), "padel": ("#8e1046", "#f8eff3")}
# Identités visuelles (sports/identities.css, refonte de décembre 2026 : voir design/LISEZMOI.md) :
#   "teal" (Deep Teal), "neon" (Neon Pulse), "nature" (Natural Harmony), "orig" (identité d'avant, pour comparer).
#   Anciennes valeurs gardées dans les navigateurs : "indigo" se lit "neon", "mineral" se lit "nature" (rien n'est réécrit).
# Phase de test : DA_SWITCH = True
# Réglage des fonctions (sports/flags.js, docs/feature-flags.md) : "test" = périmètre réduit du test entre amis
# (vélo et padel, fonctions secondaires éteintes), "complet" = tout allumé. L'admin rallume ensuite fonction par fonction.
MODE = os.environ.get("SG_MODE", "test")
FROZEN = ["course", "rando", "natation", "muscu"]   # sports gelés en mode test (même liste que sports/flags.js) affiche le sélecteur. Version officielle : DA_SWITCH = False et DA_DEFAULT = l'identité retenue.
DA_SWITCH = True
DA_DEFAULT = "teal"
# Icônes de l'appli et favicon : dossier versionné. Changer le logo = nouveau dossier (v3…), sinon Windows, Android et
# les navigateurs gardent l'ancienne image en cache sous la même adresse (cas vécu le 20/12/2026 sur Windows).
ICONS = "assets/icons/v2"
# Couleur des barres du téléphone (barre d'état, barre de navigation Android de l'appli installée) : fond sombre de
# chaque univers (--bg de @TLD, @NPD, @NHD dans identities.css). Le manifeste ne peut pas suivre le mode clair/sombre ;
# sur la page, identities.js recopie ensuite le vrai fond affiché (univers + mode) dans <meta name="theme-color">.
DA_BAR = {"teal": "#081a1e", "neon": "#05071a", "nature": "#161b14"}
DA_FONTS = ("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&family=Manrope:wght@400..800"
            "&family=Sora:wght@400..800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600"
            "&family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,700..900&family=DM+Sans:opsz,wght@9..40,400..700"
            "&family=Barlow+Condensed:wght@600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400..800;1,9..144,400..700&display=swap")
# Photos propres à chaque identité (design/photography/…, optimisées en WebP dans assets/identites/<dossier>/hero-<sport>.webp).
# Une photo absente : la photo du sport (assets/hero-<sport>.jpg) puis l'illustration provisoire prennent le relais.
DA_DIRS = {"teal": "deep-teal", "neon": "neon-pulse", "nature": "natural-harmony"}
# Cadrage de chaque photo (identité, sport) : position sur ordinateur, position sur téléphone, agrandissement (cover = aucun).
# Réglé à l'œil pour que les visages restent hors des textes et boutons (captures : design/LISEZMOI.md).
PH_FRAME_DEFAULT = ("72% 40%", "76% 0", "cover")
PH_FRAME = {("teal", "rando"): ("72% 12%", "76% 0", "cover")}
# Mode « premier test » (sports/live.js) : vrais comptes et vraies données dans Supabase (voir supabase/LISEZMOI.md).
# Laisser vide = démo avec données fictives. La clé est la clé PUBLIQUE (anon / publishable) : elle peut être publiée,
# ce sont les règles de la base (supabase/schema.sql) qui protègent les données. Ne jamais mettre ici la clé « service_role » / « secret ».
LIVE = {"url": "https://pakolkhmykjyonmcgweg.supabase.co", "key": "sb_publishable_dl5qyqyNsdx3W3XFC7QQeQ_dsCK0FnC"}
if os.environ.get("SG_LIVE_URL"):  # essais locaux uniquement (outils de test), jamais pour la mise en ligne
    LIVE = {"url": os.environ["SG_LIVE_URL"], "key": os.environ.get("SG_LIVE_KEY", "test")}
SUPABASE_JS = "assets/vendor/supabase-2.119.0.js"
NAMES = {"velo": "vélo", "course": "course à pied", "rando": "randonnée", "natation": "natation", "muscu": "muscu", "padel": "padel"}

ROOT = pathlib.Path(__file__).resolve().parent.parent
HERE = ROOT / "sports"
warnings = []


def patch(html, old, new, label, count=1, required=False):
    if old not in html:
        msg = f"[{label}] ancre introuvable"
        if required:
            sys.exit("ERREUR " + msg)
        warnings.append(msg)
        return html
    return html.replace(old, new) if count == 0 else html.replace(old, new, count)


DA_ROOTS = {"X": 'html:is([data-da="teal"],[data-da="neon"],[data-da="nature"])',
            "TL": 'html[data-da="teal"]', "NP": 'html[data-da="neon"]', "NH": 'html[data-da="nature"]'}


def identities_css():
    """Développe les raccourcis de sports/identities.css (@X, @TL…, blocs /*@dark*/ … /*@end*/)."""
    src = (HERE / "identities.css").read_text()
    def dark(m):
        body = m.group(1)
        sys_ = re.sub(r"@(X|TL|NP|NH)D\b", lambda k: DA_ROOTS[k.group(1)] + ':not([data-theme="light"])', body)
        forced = re.sub(r"@(X|TL|NP|NH)D\b", lambda k: DA_ROOTS[k.group(1)] + '[data-theme="dark"]', body)
        return "@media (prefers-color-scheme: dark){" + sys_ + "}\n" + forced
    src = re.sub(r"/\*@dark\*/(.*?)/\*@end\*/", dark, src, flags=re.S)
    return re.sub(r"@(X|TL|NP|NH)\b", lambda k: DA_ROOTS[k.group(1)], src)


def data_uri(path):
    return "data:image/svg+xml;base64," + base64.b64encode(path.read_bytes()).decode()


def build(src, sport, mode, depth):
    up = "../" * depth
    links = {s: (up or "./") if s == "velo" else up + s + "/" for s in SPORTS}
    emblems = {s: (HERE / "brand" / f"emblem-{s}.svg").read_text().strip() for s in SPORTS}
    html = src

    # 1. Titre et logo
    html = re.sub(r"<title>.*?</title>", f"<title>{BRAND} {TAGS[sport]}</title>", html, count=1)
    html = re.sub(r'<html lang="fr">', f'<html lang="fr" data-sport="{sport}" data-da="{DA_DEFAULT}">', html, count=1)
    mark = (HERE / "brand" / "symbole.svg").read_text().strip()  # symbole commun aux trois identités (sports/make_logo.py)
    logo = (f'<div class="logo" data-nofix><span class="sg-brandmark">{mark}</span><span class="emb">{emblems[sport]}</span>'
            f'<span class="wm">{BRAND}<span class="stag">{TAGS[sport]}</span></span></div>')
    html, n = re.subn(r'<div class="logo">.*?</div>', logo, html, count=1, flags=re.S)
    if not n:
        warnings.append("[logo] bloc introuvable")
    # Icônes, couleur de fenêtre et manifeste de l'appli installable
    theme, bg = THEME[sport]
    if DA_DEFAULT in DA_BAR:
        theme = bg = DA_BAR[DA_DEFAULT]
    head = f'<meta name="theme-color" content="{theme}">\n<meta name="application-name" content="{BRAND} {TAGS[sport]}">\n'
    if mode == "pages":
        head += (f'<link rel="manifest" href="manifest.webmanifest">\n'
                 f'<link rel="icon" type="image/svg+xml" href="{up}{ICONS}/sportsgroup.svg">\n'
                 f'<link rel="icon" type="image/png" sizes="32x32" href="{up}{ICONS}/{sport}-32.png">\n'
                 f'<link rel="icon" type="image/png" sizes="192x192" href="{up}{ICONS}/{sport}-192.png">\n'
                 f'<link rel="apple-touch-icon" href="{up}{ICONS}/{sport}-apple-180.png">\n'
                 f'<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
                 f'<meta name="apple-mobile-web-app-title" content="{BRAND} {TAGS[sport]}">\n'
                 f'<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n')
    else:
        head += f'<link rel="icon" href="{data_uri(HERE.parent / ICONS / "sportsgroup.svg")}">\n'  # logo validé le 17/12/2026
    # Identité visuelle : fixée avant le premier affichage (pas de clignotement)
    if DA_SWITCH:
        head += ('<script>(function(){var d="' + DA_DEFAULT + '",k=["teal","neon","nature","orig"],o={indigo:"neon",mineral:"nature"};try{var q=new URLSearchParams(location.search).get("da");q=o[q]||q;'
                 'if(k.indexOf(q)>=0)localStorage.setItem("sg-da",q);var s=localStorage.getItem("sg-da");s=o[s]||s;if(k.indexOf(s)>=0)d=s;'
                 'var t=localStorage.getItem("sg-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}'
                 'document.documentElement.setAttribute("data-da",d)})()</script>\n')
    # Polices : servies depuis notre domaine en ligne (sports/fonts.py), aucune adresse IP transmise à Google
    if mode == "pages":
        html = html.replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n', "")
        html = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">\n?', "", html)
        head += f'<link rel="stylesheet" href="{up}assets/fonts/fonts.css">\n'
    elif DA_SWITCH or DA_DEFAULT != "orig":
        head += f'<link rel="stylesheet" href="{DA_FONTS}">\n'
    if mode == "pages" and LIVE["url"]:
        head += f'<script src="{up}{SUPABASE_JS}"></script>\n'
    if mode == "pages":  # référencement (Google, Bing, aperçus de partage) : voir sports/seo.py
        head += seo.head(sport, BRAND, TAGS[sport], SPORTS)
    html = patch(html, "</title>", "</title>\n" + head, "en-tête", required=True)
    html = patch(html, '<div class="demorow">', '<nav class="sports" id="sports" data-nofix></nav>\n  <div class="demorow">', "sélecteur")

    # 2. Allures affichées dans l'unité du sport (les valeurs restent sur l'échelle vélo)
    html = patch(html, "<b>${g.allure}</b>", "<b>${SPORT_NUM(g.allure)}</b>", "allure fiche")
    html = patch(html, '<span class="chip num">~${Math.round(g.allure*g.duree)} km</span>', "${SPORT_DIST(g)}", "distance tuile")
    html = patch(html, ">${v}</text>`:\"\"}", ">${SPORT_NUM(v)}</text>`:\"\"}", "graduations courbe")
    html = patch(html, '<small class="num">${v}</small></button>', '<small class="num">${SPORT_KEY==="velo"?v:SPORT_NUM(v)}</small></button>', "allure du jour")
    html = patch(html, '<br><small class="num">${T("ridesAt")(m[2],m[3]).replace("km/h",T("kmh"))}</small>', '<br><small class="num">${T("ridesAt")(m[2],m[3]).replace("km/h",T("kmh"))}</small>${SG_REF_MEMBER(m)}', "référence membre")
    html = patch(html, '${T("groupTargets")(a,b,m).replace(/km\\/h/g,T("kmh"))}</p>`', '${T("groupTargets")(a,b,m).replace(/km\\/h/g,T("kmh"))}</p>${SG_REF_GROUP(v)}`', "références groupe")
    html = patch(html, '${T("youLab")} · ${c}', '${T("youLab")} · ${SPORT_NUM(c)}', "repère courbe")
    # Profil public d'un membre (sports/profile.js) : route #membre-<nom> et mise en page sur ordinateur
    html = patch(html, 'else if(h==="mes-sorties"){html=vMes();tab="mes-sorties"}',
                 'else if(h.startsWith("membre-")){html=SG_MEMBER_VIEW(h.slice(7));tab=""}\n  else if(h==="mes-sorties"){html=vMes();tab="mes-sorties"}', "route profil membre", required=True)
    html = patch(html, 'const key=h.startsWith("groupe-")?"groupe":(h||"accueil");',
                 'const key=h.startsWith("groupe-")?"groupe":h.startsWith("membre-")?"membre":(h||"accueil");', "colonnes profil membre")

    # Propositions permissives (sports/accueil.js, SG_PROPOSE) : « Trouver mon groupe » garde au moins une proposition et dit chaque écart
    html = patch(html, "const all=GROUPES.map(g=>compat(g,d)).filter(Boolean);", "const all=GROUPES.map(g=>compat(g,d)).filter(Boolean), PR=SG_PROPOSE(d);", "propositions : liste", required=True)
    html = patch(html, "const res=all.filter(r=>!r.hidden&&!r.profHidden).sort((a,b)=>b.score-a.score);", "const res=PR.list;", "propositions : tri", required=True)
    html = patch(html, '<ul class="why">${r.why.map(w=>`<li class="${w.ok?"":"off"}" ${w.fav?\'style="color:var(--warn);font-weight:600"\':""}>${esc(w.t)}</li>`).join("")}</ul>', "${SG_PR_DIFF(r,true)}", "propositions : écarts", required=True)
    html = patch(html, '${res.length>1?`<p class="muted" style="font-size:14px">${T("sortNote")}</p>`:""}</div>', '${res.length>1?`<p class="muted" style="font-size:14px">${T("sortNote")}</p>`:""}${PR.widened?`<p class="sg-pr-wider">${SG_PR_TX("wider")}</p>`:""}</div>', "propositions : élargi", required=True)

    # Mode test (sports/live.js) : petits points d'accroche, sans effet sur la démo
    html = patch(html, "const nbMembres = g => g.membres.length + (joined.has(g.id)?1:0);",
                 "const nbMembres = g => (g.nAnon||0) + g.membres.length + (joined.has(g.id)?1:0);", "test : inscrits visiteurs", required=True)
    html = patch(html, 'g.addEventListener("click",()=>{TRUST.guide=true;TRUST.score+=3;toast(T("tGuide"));rerender()})', 'g.addEventListener("click",()=>SG_GUIDE(()=>{TRUST.guide=true;TRUST.score+=3;toast(T("tGuide"));rerender()}))', "guide du peloton", required=True)
    # Vélo : allures jusqu'à 45 km/h (les autres sports gardent leur échelle)
    html = patch(html, 'id="allure" type="range" min="14" max="35"', 'id="allure" type="range" min="14" max="${SG_PACE_MAX}"', "allure max", required=True)
    html = patch(html, 'id="cible" type="range" min="14" max="36"', 'id="cible" type="range" min="14" max="${Math.max(36,SG_PACE_MAX)}"', "allure cible max", required=True)
    html = patch(html, '<select id="rv-pace">${[20,23,25,27,29,31].map(', '<select id="rv-pace">${[20,23,25,27,29,31,33,35,37,40,43,45].filter(a=>a<=SG_PACE_MAX).map(', "RDV : allures jusqu'à 45", required=True)
    html = patch(html, 'for(let v=12;v<=38;v++)bins.push', 'for(let v=12;v<=SG_PACE_HI;v++)bins.push', "courbe des allures", required=True)
    html = patch(html, 'left=8,lo=12,hi=38,', 'left=8,lo=12,hi=SG_PACE_HI,', "graphe des allures", required=True)
    html = patch(html, '<div class="intro-ill" aria-hidden="true">${["DG","1","2","3"][i]}</div>', '<div class="intro-ill" aria-hidden="true">${SG_INTRO_ILL(i)}</div>', "intro : pictogrammes", required=True)
    html = patch(html, '$("#main").innerHTML=`<div class="view">${html}</div>`;', '$("#main").innerHTML=`<div class="view${keepScroll?" still":""}">${html}</div>`;', "rendu sans secousse", required=True)
    html = patch(html, 'const invCands=()=>[...new Set([...favs.keys(),', 'const invCands=()=>SG_INVCANDS?SG_INVCANDS():[...new Set([...favs.keys(),', "test : vrais invités", required=True)
    html = patch(html, '<b class="inv i${Math.min(i,3)}">${T("invSt")[Math.min(i,3)]}</b>', '<b class="inv i${SG_INVST(g,i)}">${T("invSt")[SG_INVST(g,i)]}</b>', "test : statut des invités", required=True)
    html = patch(html, '(gMaybe.has(g.id)||g.membres.length>4?" · "+T("maybeCount")((g.membres.length>4?2:0)+', '(gMaybe.has(g.id)||SG_MAYBE(g)?" · "+T("maybeCount")(SG_MAYBE(g)+', "test : vrais peut-être", required=True)
    html = patch(html, 'cnt=Math.floor((n-1)/2)+(x===0?(n-1)%2:0)+(sp===x?1:0)', 'cnt=(r.splitN?r.splitN[x]:Math.floor((n-1)/2)+(x===0?(n-1)%2:0))+(sp===x?1:0)', "test : vrais groupes A/B", required=True)
    html = patch(html, "const slotCount=(k,i)=>{", 'const slotCount=(k,i)=>{const v=SG_SLOTS(k,i);if(v!=null)return v;', "test : créneaux réels", required=True)
    html = patch(html, '${n>=6?` · <b style="color:var(--warn)">${T("formedFav")("Sophie L.")}', '${n>=6&&!SG_LIVE_ON?` · <b style="color:var(--warn)">${T("formedFav")("Sophie L.")}', "test : favori fictif")
    # Revue du 02/12/2026 : l'avatar « moi » d'un groupe montrait « M » (Martin, démo) au lieu de l'initiale du membre
    html = patch(html, '<span class="av me">M</span>', '<span class="av me">${esc((ME.prenom||"?").charAt(0).toUpperCase())}</span>', "avatar moi", required=True)
    # Météo : en mode test (vrais membres), jamais de prévision inventée ; sans vraie prévision, rien n'est affiché
    html = patch(html, "const b=WXDEMO[i];if(!b)return null;", "if(SG_LIVE_ON)return null;const b=WXDEMO[i];if(!b)return null;", "météo réelle seulement", required=True)
    html = patch(html, 'const wxSrc=lk=>WX[lk]&&WX[lk].src==="api"?T("wxApi"):T("wxDemo");', 'const wxSrc=lk=>WX[lk]&&WX[lk].src==="api"?T("wxApi"):SG_LIVE_ON?"":T("wxDemo");', "météo : pas de « démo »", required=True)
    html = patch(html, "${T(\"mySlotsCount\")(dispos.size)} · ${wxSrc(lk)}</span>", "${T(\"mySlotsCount\")(dispos.size)}${wxSrc(lk)?\" · \"+wxSrc(lk):\"\"}</span>", "météo : séparateur", required=True)
    html = patch(html, '<span class="chip num">${gWx(g)}</span>', '${gWx(g)?`<span class="chip num">${gWx(g)}</span>`:""}', "météo : pas de puce vide", required=True)
    html = patch(html, " · ${gWx(g)}`}", '${gWx(g)?" · "+gWx(g):""}`}', "météo : pas de séparateur vide", required=True)
    html = patch(html, "start_date=${JOURS.lun30}&end_date=${JOURS.dim6}", "start_date=${JOURS[WEEK[0]]}&end_date=${JOURS[WEEK[WEEK.length-1]]}", "test : météo de la semaine", required=True)
    html = patch(html, 'const jour = (k,part) => { const d=new Date(JOURS[k]+"T12:00:00");', 'const jour = (k,part) => { const d=new Date((JOURS[k]||k)+"T12:00:00");', "test : dates", required=True)
    html = patch(html, "const L=LIEUX[g.lieu], n=nbMembres(g)", "const L=SG_LIEU(g), n=nbMembres(g)", "test : lieu fiche", required=True)
    html = patch(html, "function mapSvg(g){\n  const L=LIEUX[g.lieu];", "function mapSvg(g){\n  const L=SG_LIEU(g);", "test : lieu carte", required=True)
    html = patch(html, "${esc(LIEUX[g.lieu].rdv)}", "${esc(SG_LIEU(g).rdv)}", "test : lieu liste", required=True)
    html = patch(html, 'new Date("2026-11-29")-new Date(rd+"T00:00:00")', '(SG_LIVE_ON?new Date():new Date("2026-11-29"))-new Date(rd+"T00:00:00")', "test : âge du signalement")
    html = patch(html, 'T("rallyTitle")(fmtDate("2026-11-15",{month:"long"}))', 'T("rallyTitle")(fmtDate(SG_LIVE_ON?new Date().toISOString().slice(0,10):"2026-11-15",{month:"long"}))', "test : mois des défis")
    html = patch(html, 'const REFLINK="sportsgroup.be/i/martin-7k2q"', 'let REFLINK="sportsgroup.be/i/martin-7k2q"', "test : lien de parrainage", required=True)
    html = patch(html, "const lvlOfScore = (sc,n=12) => sc<60?1", "const lvlOfScore = (sc,n=(SG_LIVE_ON?(TRUST.n||0):12)) => SG_LIVE_ON&&n<3?0:sc<60?1", "test : niveau de confiance réel", required=True)
    html = patch(html, 'T("ridesAt")(ME.cible,12)', 'T("ridesAt")(ME.cible,SG_LIVE_ON?(TRUST.n||0):12)', "test : mes sorties de groupe")
    html = patch(html, "esc(RDVS[0].spot)", 'esc((RDVS[0]||{spot:""}).spot)', "test : aucun RDV")

    # Réglage des fonctions (sports/flags.js) : effets cachés de la confiance détaillée coupés quand elle est éteinte
    html = patch(html, '`${isEv(g)?"":`<p class="hint">${T("joinTrust")', '`${isEv(g)||!SG_ON("confiance")?"":`<p class="hint">${T("joinTrust")', "drapeau : confiance à l'inscription", required=True)
    html = patch(html, "if(g.membres.some(m=>SENS[key(m)]===TRUST.lowCrit))", 'if(SG_ON("confiance")&&g.membres.some(m=>SENS[key(m)]===TRUST.lowCrit))', "drapeau : tri par sensibilités", required=True)
    html = patch(html, "const low=profLow(d);", 'const low=SG_ON("confiance")?profLow(d):0;', "drapeau : profil de roulage", required=True)
    html = patch(html, "const dd=Math.abs(g.duree-d.duree); s-=dd*14;\n  why.push(", "const dd=d.anyDur?0:Math.abs(g.duree-d.duree); s-=dd*14;\n  if(!d.anyDur)why.push(", "accueil à une question : durée libre", required=True)
    html = patch(html, "if(!!d.virt!==isVirt(g)) return null;", 'if(!!d.virt!==isVirt(g)) return null;\n  if(isVirt(g)&&!SG_ON("virtuel")) return null;', "drapeau : virtuel dans la recherche", required=True)

    # 3. Styles : couleurs par sport + photo d'accueil (photo si présente, sinon illustration)
    css = (HERE / "layer.css").read_text() + "\n" + (HERE / "profile.css").read_text() + "\n" + (HERE / "live.css").read_text() + "\n" + (HERE / "carte-rdv.css").read_text() + "\n" + (HERE / "padel-parties.css").read_text() + "\n" + identities_css()
    if not DA_SWITCH:  # version officielle : pas de styles du sélecteur
        css = css.split("/* ---------- 5. Sélecteur d'identité")[0]
    for s in SPORTS if mode == "single" else [sport]:
        layers = []
        if mode == "pages":
            layers.append(f'url("{up}assets/hero-{s}.jpg")')
        layers.append(f'url("{data_uri(HERE / "art" / f"hero-{s}.svg")}")')
        css += f'html[data-sport="{s}"] .hero{{background-image:{",".join(layers)}}}\n'
    # Photos de chaque sport pour les mises en page des identités (photo si présente, sinon illustration provisoire)
    ph = []
    for s in SPORTS:
        ph.append(f'--art-{s}:url("{data_uri(HERE / "art" / f"hero-{s}.svg")}")')
        art = f"var(--art-{s})"
        hero_l = (f'url("{up}assets/hero-{s}.jpg"),' if mode == "pages" else "") + art
        grp_l = (f'url("{up}assets/groupe-{s}.jpg"),url("{up}assets/hero-{s}.jpg"),' if mode == "pages" else "") + art
        ph.append(f"--ph-{s}:{hero_l};--phg-{s}:{grp_l}")
    css += ":root{" + ";".join(ph) + "}\n"
    css += "".join(f'html[data-sport="{s}"]{{--ph-hero:var(--ph-{s});--ph-group:var(--phg-{s})}}\n' for s in SPORTS)
    # Photos des identités : la photo de l'identité remplace celle du sport. Une seule photo est téléchargée : celle de
    # l'identité et du sport affichés (les autres règles ne s'appliquent pas), sans la photo du sport en dessous ;
    # l'illustration (intégrée, sans téléchargement) reste en secours. Téléphone et tablette : version de 900 px.
    # Cadrage propre à chaque photo (PH_FRAME) : position sur ordinateur, position sur téléphone, agrandissement.
    for da, d in DA_DIRS.items():
        for s in SPORTS:
            big = ROOT / "assets" / "identites" / d / f"hero-{s}.webp"
            if not big.exists():
                continue
            small = big.with_name(f"hero-{s}-900.webp")
            if mode == "pages":
                u, us = f'url("{up}assets/identites/{d}/hero-{s}.webp")', f'url("{up}assets/identites/{d}/{small.name}")' if small.exists() else None
            else:  # fichier autonome : version légère intégrée
                u, us = 'url("data:image/webp;base64,' + base64.b64encode((small if small.exists() else big).read_bytes()).decode() + '")', None
            pos, pos_m, zoom = PH_FRAME.get((da, s), PH_FRAME_DEFAULT)
            sel = f'html[data-da="{da}"][data-sport="{s}"]'
            css += f'{sel}{{--ph-hero:{u},var(--art-{s});--ph-group:{u},var(--art-{s});--ph-own:1;--ph-pos:{pos};--ph-pos-m:{pos_m};--ph-zoom:{zoom}}}\n'
            if us:
                css += f'@media (max-width:959px){{{sel}{{--ph-hero:{us},var(--art-{s});--ph-group:{us},var(--art-{s})}}}}\n'
    # Décor végétal de Natural Harmony (dessin vectoriel du site, aucun fichier externe)
    css += f':root{{--nh-leaves:url("{data_uri(HERE / "art" / "feuillage.svg")}");--nh-sprig:url("{data_uri(HERE / "art" / "brin.svg")}")}}\n'
    html, n = re.subn(r'</style>(\s*<div class="app">)', "</style>\n<style>\n" + css + "</style>\\1", html, count=1)
    if not n:
        sys.exit("ERREUR [styles] ancre </style><div class=\"app\"> introuvable")

    if mode == "pages":
        html = patch(html, '<div class="app">', seo.noscript(sport, BRAND, TAGS[sport], SPORTS, up) + '<div class="app">', "texte sans JavaScript", required=True)
        # Langue choisie par l'adresse (?lang=nl…) : utile aux liens de Google dans chaque langue
        html = patch(html, 'try { const l = localStorage.getItem("dg-lang"); if (l && LANGS[l]) LANG = l; } catch(e) {}',
                     'try { const l = localStorage.getItem("dg-lang"); if (l && LANGS[l]) LANG = l; } catch(e) {}\n'
                     'try { const q = new URLSearchParams(location.search).get("lang"); if (q && LANGS[q]) { LANG = q; localStorage.setItem("dg-lang", q); } } catch(e) {}',
                     "langue par l'adresse", required=True)
        html = patch(html, "document.documentElement.lang = LANG;",
                     'document.documentElement.lang = LANG; if (typeof SG_SEO_APPLY === "function") SG_SEO_APPLY();', "titre selon la langue")

    # 4. Couche sport, juste avant le premier affichage
    cfg = {"mode": mode, "sport": sport, "brand": BRAND, "links": links}
    live_cfg = ("var SG_SUPABASE = " + json.dumps(LIVE) + ";\n") if (mode == "pages" and LIVE["url"]) else ""
    layer = ("var SG_MODE_BUILD = " + json.dumps(MODE) + ";\n" + (HERE / "flags.js").read_text() + "\n"
             "var SPORT_BUILD = " + json.dumps(cfg, ensure_ascii=False) + ";\n"
             "var SPORT_EMBLEM = " + json.dumps(emblems, ensure_ascii=False) + ";\n"
             "var SG_BRANDMARK = " + json.dumps(mark, ensure_ascii=False) + ";\n"
             + (HERE / "layer.js").read_text().replace(
                 "/* ---------- Application des données et textes ---------- */",
                 (HERE / "padel.js").read_text().replace("SPORT_VOCAB.padel", "var SPORT_VOCAB_PADEL") + "\n" + (HERE / "vocab.js").read_text() + "\n/* ---------- Application des données et textes ---------- */", 1)
             + "\nvar LEGAL_DOCS = " + json.dumps({f.stem: f.read_text() for f in sorted((HERE / "legal").glob("*.html"))}, ensure_ascii=False).replace("</", "<\\/") + ";\n"
             + (HERE / "legal.js").read_text() + "\n" + (HERE / "account.js").read_text() + "\n" + (HERE / "refs.js").read_text() + "\n" + (HERE / "finance.js").read_text() + "\n" + (HERE / "design.js").read_text()
             + "\n" + (HERE / "profile.js").read_text() + "\n" + (HERE / "photo.js").read_text()
             + "\n" + live_cfg + (HERE / "live.js").read_text()
             + "\n" + (HERE / "carte-rdv.js").read_text()
             + "\n" + (HERE / "accueil.js").read_text()
             + "\n" + (HERE / "rdv-filtre.js").read_text()
             + "\n" + (HERE / "choix.js").read_text()
             + "\n" + (HERE / "guide.js").read_text()
             + "\n" + (HERE / "membres.js").read_text()
             + "\n" + (HERE / "padel-clubs.js").read_text()
             + "\n" + (HERE / "padel-parties.js").read_text()
             + "\n" + (HERE / "push.js").read_text()
             + "\n" + (HERE / "inviter.js").read_text()
             + "\n" + (HERE / "lien-groupe.js").read_text()
             + "\n" + (HERE / "visiteur.js").read_text()
             + "\n" + (HERE / "etiquette.js").read_text()
             + "\n" + (HERE / "discussion-reprise.js").read_text()
             + "\nSG_FLAGS_INSTALL();\n")
    html = patch(html, 'window.addEventListener("hashchange",render);',
                 layer + '\nwindow.addEventListener("hashchange",render);', "injection", required=True)
    if DA_SWITCH:
        html = html.rstrip() + "\n<script>\n" + (HERE / "identities.js").read_text() + "</script>\n"
    return html


def manifest(sport, depth):
    up = "../" * depth
    theme, bg = THEME[sport]
    if DA_DEFAULT in DA_BAR:  # sinon la barre de navigation Android reste à la couleur du sport (bande bleue du vélo)
        theme = bg = DA_BAR[DA_DEFAULT]
    icon = lambda f, size, purpose: {"src": f"{up}{ICONS}/{sport}-{f}.png", "sizes": f"{size}x{size}", "type": "image/png", "purpose": purpose}
    return json.dumps({
        "id": "./", "name": f"{BRAND} {TAGS[sport]}", "short_name": f"{BRAND} {TAGS[sport]}",
        "description": f"Trouve des partenaires de {NAMES[sport]} près de chez toi, au bon moment et au bon niveau.",
        "lang": "fr", "dir": "ltr", "start_url": "./", "scope": "./",
        "display": "standalone", "display_override": ["window-controls-overlay", "standalone", "minimal-ui"],
        "theme_color": theme, "background_color": bg, "categories": ["sports", "health", "social"],
        "icons": [icon("192", 192, "any"), icon("512", 512, "any"), icon("maskable-512", 512, "maskable")],
    }, ensure_ascii=False, indent=2)


def service_worker(sport, depth=0):
    # Garde une copie de la page pour l'ouvrir hors connexion ; le réseau reste prioritaire.
    # Notifications (sports/push.js, supabase/functions/push-send) : affiche ce qui arrive et ouvre la bonne page au toucher.
    # Le bouton « Plus de relances » rouvre le site avec ?push=nonudge (réglage enregistré par sports/push.js).
    up = "../" * depth
    return f"""const CACHE = "sg-{sport}-v2";
self.addEventListener("install", e => {{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add("./"))); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sg-{sport}-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener("fetch", e => {{
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {{ const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }})
    .catch(() => caches.match(e.request).then(r => r || caches.match("./"))));
}});
self.addEventListener("push", e => {{
  let d = {{}};
  try {{ d = e.data ? e.data.json() : {{}}; }} catch (_) {{ d = {{}}; }}
  const o = {{ body: String(d.b || ""), tag: String(d.tag || "sg"), icon: "{up}{ICONS}/{sport}-192.png", data: {{ u: String(d.u || "./") }} }};
  if (d.stop) o.actions = [{{ action: "stop", title: String(d.stop) }}];
  e.waitUntil(self.registration.showNotification(String(d.t || "SportsGroup"), o));
}});
self.addEventListener("notificationclick", e => {{
  e.notification.close();
  let url;
  try {{ url = new URL((e.notification.data && e.notification.data.u) || "./", self.registration.scope); }} catch (_) {{ url = new URL("./", self.registration.scope); }}
  if (url.origin !== self.location.origin) url = new URL("./", self.registration.scope);
  if (e.action === "stop") url.searchParams.set("push", "nonudge");
  e.waitUntil(self.clients.matchAll({{ type: "window", includeUncontrolled: true }}).then(ws => {{
    const w = ws.find(c => new URL(c.url).pathname === url.pathname);
    if (w && w.navigate) return w.focus().then(() => w.navigate(url.href)).catch(() => self.clients.openWindow(url.href));
    return self.clients.openWindow(url.href);
  }}));
}});
"""


def main():
    src_path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "src" / "demo.html"
    src = src_path.read_text()
    outs = {ROOT / "index.html": ("velo", "pages", 0),
            ROOT / "course" / "index.html": ("course", "pages", 1),
            ROOT / "rando" / "index.html": ("rando", "pages", 1),
            ROOT / "natation" / "index.html": ("natation", "pages", 1),
            ROOT / "muscu" / "index.html": ("muscu", "pages", 1),
            ROOT / "padel" / "index.html": ("padel", "pages", 1),
            ROOT / "dist" / "sportsgroup-multisports.html": ("velo", "single", 0)}
    for path, (sport, mode, depth) in outs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(build(src, sport, mode, depth))
        print("écrit", path.relative_to(ROOT))
        if mode == "pages":
            (path.parent / "manifest.webmanifest").write_text(manifest(sport, depth))
            (path.parent / "sw.js").write_text(service_worker(sport, depth))
    (ROOT / "sitemap.xml").write_text(seo.sitemap([s for s in SPORTS if MODE != "test" or s not in FROZEN]))
    (ROOT / "robots.txt").write_text(seo.robots())
    print("écrit sitemap.xml, robots.txt")
    for w in sorted(set(warnings)):
        print("ATTENTION", w, "(la démo a changé : vérifier sports/build.py)")


if __name__ == "__main__":
    main()
