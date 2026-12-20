"""Référencement (Google, Bing, partages) : balises d'en-tête, données structurées, sitemap.xml et robots.txt.

Utilisé par sports/build.py. Les textes sont ici, dans les 4 langues, un titre et une description par sport.
Les pages restent en français par défaut ; ?lang=nl, ?lang=en, ?lang=de ouvrent la même page dans la langue
demandée (titre, description et adresse canonique suivent), ce qui permet à Google d'indexer les 4 langues.
"""
import datetime, json

SITE = "https://sportsgroup.be"      # domaine principal (doit correspondre au fichier CNAME)
LANGS = ["fr", "nl", "en", "de"]
LOCALES = {"fr": "fr_BE", "nl": "nl_BE", "en": "en_GB", "de": "de_BE"}

TITLES = {
    "fr": {"velo": "Sorties vélo en groupe en Belgique", "course": "Courir en groupe en Belgique",
           "natation": "Nager en groupe en Belgique", "rando": "Randonnées en groupe en Belgique",
           "muscu": "Partenaires de muscu en Belgique", "padel": "Trouver des joueurs de padel en Belgique"},
    "nl": {"velo": "Groepsritten fietsen in België", "course": "Samen lopen in groep in België",
           "natation": "Samen zwemmen in België", "rando": "Groepswandelingen in België",
           "muscu": "Trainingspartners fitness in België", "padel": "Padelspelers vinden in België"},
    "en": {"velo": "Group bike rides in Belgium", "course": "Group runs in Belgium",
           "natation": "Group swims in Belgium", "rando": "Group hikes in Belgium",
           "muscu": "Gym training partners in Belgium", "padel": "Find padel players in Belgium"},
    "de": {"velo": "Gruppenausfahrten mit dem Rad in Belgien", "course": "Gemeinsam laufen in Belgien",
           "natation": "Gemeinsam schwimmen in Belgien", "rando": "Gruppenwanderungen in Belgien",
           "muscu": "Trainingspartner fürs Fitnessstudio in Belgien", "padel": "Padelspieler finden in Belgien"},
}
ACTS = {
    "fr": {"velo": "rouler", "course": "courir", "natation": "nager", "rando": "randonner",
           "muscu": "t'entraîner à la salle", "padel": "jouer au padel"},
    "nl": {"velo": "om te fietsen", "course": "om te lopen", "natation": "om te zwemmen", "rando": "om te wandelen",
           "muscu": "om te trainen in de fitness", "padel": "om padel te spelen"},
    "en": {"velo": "ride with", "course": "run with", "natation": "swim with", "rando": "hike with",
           "muscu": "train with at the gym", "padel": "play padel with"},
    "de": {"velo": "Radfahren", "course": "Laufen", "natation": "Schwimmen", "rando": "Wandern",
           "muscu": "Training im Fitnessstudio", "padel": "Padelspielen"},
}
DESC = {
    "fr": "Trouve un groupe pour {a} près de chez toi, au bon moment et à ton niveau. Publie ton intention de sortie : "
          "SportsGroup réunit les sportifs compatibles. Pas un site de rencontre.",
    "nl": "Vind een groep {a} in je buurt, op het juiste moment en op jouw niveau. Deel je plan: "
          "SportsGroup brengt sporters samen die bij elkaar passen. Geen datingsite.",
    "en": "Find people to {a} near you, at the right time and at your level. Share your plan: "
          "SportsGroup brings matching athletes together. Not a dating site.",
    "de": "Finde eine Gruppe zum {a} in deiner Nähe, zur richtigen Zeit und auf deinem Niveau. Teile deinen Plan: "
          "SportsGroup bringt passende Sportler zusammen. Keine Dating-Seite.",
}
NAMES = {
    "fr": {"velo": "Vélo", "course": "Course à pied", "natation": "Natation", "rando": "Randonnée", "muscu": "Muscu", "padel": "Padel"},
    "nl": {"velo": "Fietsen", "course": "Lopen", "natation": "Zwemmen", "rando": "Wandelen", "muscu": "Fitness", "padel": "Padel"},
    "en": {"velo": "Cycling", "course": "Running", "natation": "Swimming", "rando": "Hiking", "muscu": "Gym", "padel": "Padel"},
    "de": {"velo": "Radfahren", "course": "Laufen", "natation": "Schwimmen", "rando": "Wandern", "muscu": "Fitness", "padel": "Padel"},
}
INTRO = {  # texte lisible sans JavaScript (robots qui n'exécutent pas les scripts)
    "fr": "SportsGroup réunit les sportifs qui veulent partir ensemble : chacun publie son intention de sortie "
          "(heure, lieu, durée, niveau) et le service regroupe les intentions proches pour former un groupe. "
          "Pour la motivation, pas pour les rencontres. En Belgique, en français, néerlandais, anglais et allemand.",
}


def path_of(sport):
    return "/" if sport == "velo" else f"/{sport}/"


def title(sport, lang, brand, tag):
    return f"{brand} {tag} · {TITLES[lang][sport]}"


def desc(sport, lang):
    return DESC[lang].format(a=ACTS[lang][sport])


def url(sport, lang=None):
    return SITE + path_of(sport) + (f"?lang={lang}" if lang and lang != "fr" else "")


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")


def head(sport, brand, tag, sports):
    """Balises ajoutées à l'en-tête d'une page publiée (mode « pages »)."""
    t, d, u = title(sport, "fr", brand, tag), desc(sport, "fr"), url(sport)
    img = f"{SITE}/assets/og/v2/{sport}.jpg"  # dossier versionné : voir sports/make_og.js
    h = [f'<meta name="description" content="{esc(d)}">',
         '<meta name="robots" content="index,follow,max-image-preview:large">',
         f'<link rel="canonical" href="{u}">']
    h += [f'<link rel="alternate" hreflang="{l}" href="{url(sport, l)}">' for l in LANGS]
    h += [f'<link rel="alternate" hreflang="x-default" href="{u}">',
          '<meta property="og:type" content="website">',
          f'<meta property="og:site_name" content="{brand}">',
          f'<meta property="og:title" content="{esc(t)}">',
          f'<meta property="og:description" content="{esc(d)}">',
          f'<meta property="og:url" content="{u}">',
          f'<meta property="og:image" content="{img}">',
          '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
          f'<meta property="og:image:alt" content="{esc(brand + " " + tag)}">',
          '<meta property="og:locale" content="fr_BE">']
    h += [f'<meta property="og:locale:alternate" content="{LOCALES[l]}">' for l in LANGS if l != "fr"]
    h += ['<meta name="twitter:card" content="summary_large_image">',
          f'<meta name="twitter:title" content="{esc(t)}">',
          f'<meta name="twitter:description" content="{esc(d)}">',
          f'<meta name="twitter:image" content="{img}">']
    org = {"@type": "Organization", "@id": SITE + "/#org", "name": brand, "url": SITE + "/",
           "logo": f"{SITE}/assets/icons/v2/velo-512.png", "areaServed": {"@type": "Country", "name": "Belgium"}}
    site = {"@type": "WebSite", "@id": SITE + "/#site", "name": brand, "url": SITE + "/",
            "inLanguage": LANGS, "publisher": {"@id": SITE + "/#org"}}
    page = {"@type": "WebPage", "@id": u + "#page", "url": u, "name": t, "description": d, "inLanguage": "fr",
            "isPartOf": {"@id": SITE + "/#site"}, "about": {"@type": "Thing", "name": NAMES["en"][sport]},
            "primaryImageOfPage": img}
    app = {"@type": "WebApplication", "name": f"{brand} {tag}", "url": u, "applicationCategory": "SportsApplication",
           "operatingSystem": "Android, iOS, Web", "inLanguage": LANGS, "publisher": {"@id": SITE + "/#org"},
           "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}}
    ld = json.dumps({"@context": "https://schema.org", "@graph": [org, site, page, app]}, ensure_ascii=False)
    h.append(f'<script type="application/ld+json">{ld}</script>')
    # Langue demandée par l'adresse (?lang=nl…) : titre, description et canonique suivent la langue affichée
    data = {l: [title(sport, l, brand, tag), desc(sport, l)] for l in LANGS}
    h.append("<script>var SG_SEO=" + json.dumps({"base": u, "t": data, "loc": LOCALES}, ensure_ascii=False) + ";"
             "function SG_SEO_APPLY(){try{var l=typeof LANG==='string'&&SG_SEO.t[LANG]?LANG:'fr',x=SG_SEO.t[l];"
             "document.title=x[0];var q=function(s){return document.querySelector(s)};"
             "[['meta[name=description]',x[1]],['meta[property=\"og:title\"]',x[0]],['meta[property=\"og:description\"]',x[1]],"
             "['meta[name=\"twitter:title\"]',x[0]],['meta[name=\"twitter:description\"]',x[1]],['meta[property=\"og:locale\"]',SG_SEO.loc[l]]]"
             ".forEach(function(p){var e=q(p[0]);if(e)e.setAttribute('content',p[1])});"
             "var u=new URLSearchParams(location.search).get('lang'),c=q('link[rel=canonical]');"
             "if(c&&u&&SG_SEO.t[u])c.setAttribute('href',SG_SEO.base+(u==='fr'?'':'?lang='+u))}catch(e){}}</script>")
    return "\n".join(h) + "\n"


def noscript(sport, brand, tag, sports, up):
    """Contenu texte et liens entre les sports, visible seulement sans JavaScript."""
    links = " · ".join(f'<a href="{(up or "./") if s == "velo" else up + s + "/"}">{brand} {NAMES["fr"][s]}</a>' for s in sports)
    langs = " · ".join(f'<a href="?lang={l}" hreflang="{l}">{l.upper()}</a>' for l in LANGS)
    return (f'<noscript><div style="max-width:640px;margin:24px auto;padding:0 16px">'
            f'<h1>{esc(brand + " " + tag)} · {esc(TITLES["fr"][sport])}</h1>'
            f'<p>{esc(desc(sport, "fr"))}</p><p>{esc(INTRO["fr"])}</p>'
            f'<p>{links}</p><p>{langs}</p><p>Activez JavaScript pour utiliser l\'application.</p></div></noscript>\n')


def sitemap(sports):
    today = datetime.date.today().isoformat()
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    alts = lambda s: "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{esc(url(s, l))}"/>' for l in LANGS) + \
        f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url(s)}"/>'
    for s in sports:
        for l in LANGS:
            out.append(f"  <url>\n    <loc>{esc(url(s, l))}</loc>\n    <lastmod>{today}</lastmod>"
                       f"\n    <priority>{'1.0' if s == 'velo' and l == 'fr' else '0.8'}</priority>{alts(s)}\n  </url>")
    out.append("</urlset>")
    return "\n".join(out) + "\n"


def robots():
    return ("User-agent: *\nAllow: /\n"
            "# Copies techniques (fichier hors ligne, sources) : pas à indexer\n"
            "Disallow: /dist/\nDisallow: /src/\nDisallow: /sports/\n\n"
            f"Sitemap: {SITE}/sitemap.xml\n")
