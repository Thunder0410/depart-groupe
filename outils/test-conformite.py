#!/usr/bin/env python3
"""Test de garde « conformité » de SportsGroup.

À lancer avant chaque PR :  python3 outils/test-conformite.py
Sans dépendance, quelques secondes. Code de sortie 1 s'il trouve un écart.

Ce qu'il vérifie (voir docs/conformite/tests.md) :
  1. Toute clé de stockage du navigateur (localStorage, sessionStorage, Cache) citée dans le code
     figure dans le tableau de sports/legal/cookies.html.
  2. Tout domaine externe cité dans le code est dans docs/conformite/tiers-autorises.json ;
     un domaine contacté automatiquement doit être nommé dans la politique de confidentialité.
  3. Les pages générées n'appellent ni Google Fonts, ni outil de mesure d'audience, ni pixel publicitaire.
  4. Base de données : chaque table publique a la RLS activée, chaque fonction « security definer »
     fixe son search_path, sg_purge() existe et est programmée.
  5. Textes : âge minimum 18 ans partout, pas de mots interdits (« club vérifié », etc.),
     chaque document juridique existe et est relié au pied de page.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ERR = []
def err(msg): ERR.append(msg)
def rd(p): return (ROOT / p).read_text(encoding="utf-8")

CODE = sorted(list((ROOT / "sports").glob("*.js")) + [ROOT / "src/demo.html", ROOT / "sw.js"] + list((ROOT / "supabase/functions").rglob("*.[jt]s")))
LEGAL = sorted((ROOT / "sports/legal").glob("*.html"))
BUILT = sorted([ROOT / "index.html"] + list(ROOT.glob("*/index.html")))
BUILT = [p for p in BUILT if p.parent.name not in ("docs", "outils", "supabase", "sports", "src")]

# ---------- 1. clés de stockage ---------------------------------------------------------
cookies = rd("sports/legal/cookies.html")
declared = [c.replace("…", "*") for c in re.findall(r"<code>([^<]+)</code>", cookies)]
def declared_ok(key):
    for d in declared:
        rx = "^" + re.escape(d).replace(r"\*", ".*") + "$"
        if re.match(rx, key) or (key.endswith("*") and re.match(rx, key[:-1] + "x")):
            return True
    return False

found = {}
for f in CODE:
    s = f.read_text(encoding="utf-8")
    consts = dict(re.findall(r"\b([A-Za-z_]\w*)\s*=\s*[\"']([^\"']+)[\"']", s))
    for m in re.finditer(r"(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*([^,)]+)", s):
        arg = m.group(1).strip()
        lit = re.match(r"^[\"'`]([^\"'`]+)[\"'`]$", arg)
        if lit: key = lit.group(1)
        elif arg in consts: key = consts[arg]
        elif arg in ("k", "key"): continue           # enveloppes get(k)/set(k) : clés relevées plus bas
        else: err(f"{f.name}: clé de stockage non lisible « {arg} » (écrire la clé en clair)"); continue
        found.setdefault(key, f.name)
    # « var key = "sg-intro-" + uid »
    for m in re.finditer(r"\bkey\s*=\s*[\"']([a-z]{2}-[a-z0-9-]*-)[\"']\s*\+", s):
        found.setdefault(m.group(1) + "*", f.name)
    # enveloppes get("sg-…") / set("sg-…", v) d'identities.js
    for m in re.finditer(r"\b(?:get|set)\(\s*[\"']((?:sg|dg)-[a-z0-9-]+)[\"']", s):
        found.setdefault(m.group(1), f.name)
    for m in re.finditer(r"\bCACHE\s*=\s*[\"']([^\"']+)[\"']", s):
        found.setdefault(m.group(1), f.name)
for key, where in sorted(found.items()):
    if not declared_ok(key):
        err(f"{where}: clé de stockage « {key} » absente du tableau de sports/legal/cookies.html")
if len(found) < 10:
    err(f"relevé des clés de stockage anormalement court ({len(found)}) : le test ne voit plus le code")

if re.search(r"document\.cookie\s*=", "".join(f.read_text(encoding="utf-8") for f in CODE)):
    err("le code écrit un cookie (document.cookie) : interdit sans mise à jour de la politique cookies")

# ---------- 2. domaines externes -------------------------------------------------------
tiers = json.loads(rd("docs/conformite/tiers-autorises.json"))
privacy = rd("sports/legal/confidentialite.html")
allowed = set(tiers["requete"]) | set(tiers["lien"]) | set(tiers["reference"]) | set(tiers["source_seulement"])
for host, nom in tiers["requete"].items():
    if nom.lower() not in privacy.lower():
        err(f"tiers contacté automatiquement « {host} » : « {nom} » n'est pas nommé dans confidentialite.html")
for f in CODE + LEGAL + [ROOT / "sports/build.py", ROOT / "manifest.webmanifest"]:
    for host in set(re.findall(r"https?://([a-z0-9.-]+\.[a-z]{2,})", f.read_text(encoding="utf-8"), re.I)):
        if host.lower() not in allowed:
            err(f"{f.relative_to(ROOT)}: domaine externe « {host} » non répertorié dans docs/conformite/tiers-autorises.json")

# Fonctions Edge (serveur) : domaines appelés listés dans « envoi_serveur » et nommés dans la politique
serveur = {h: n for h, n in tiers.get("envoi_serveur", {}).items() if not h.startswith("_")}
def serveur_ok(host):
    return any(host == h or (h.startswith("*.") and (host.endswith(h[1:]) or host == h[2:])) for h in serveur)
for host, nom in serveur.items():
    if nom.split(" (")[0].lower() not in privacy.lower():
        err(f"service appelé par le serveur « {host} » : « {nom} » n'est pas nommé dans confidentialite.html")
for f in sorted((ROOT / "supabase/functions").rglob("*.[jt]s")):
    src = f.read_text(encoding="utf-8")
    hosts = set(re.findall(r"https?://([a-z0-9.-]+\.[a-z]{2,})", src, re.I)) | {h.replace("\\.", ".") for h in re.findall(r"([a-z0-9-]+(?:\\\.[a-z0-9-]+)+\\\.(?:com|net|org|be))", src, re.I)}
    for host in hosts:
        if host.lower() not in allowed and not serveur_ok(host.lower()):
            err(f"{f.relative_to(ROOT)}: domaine externe « {host} » non répertorié dans docs/conformite/tiers-autorises.json (envoi_serveur)")

# ---------- 3. pages générées ----------------------------------------------------------
INTERDIT = ["fonts.googleapis.com", "fonts.gstatic.com", "googletagmanager", "google-analytics", "gtag(",
            "connect.facebook.net", "fbq(", "hotjar", "clarity.ms", "plausible.io", "doubleclick"]
if not BUILT:
    err("aucune page générée trouvée (lancer python3 sports/build.py)")
for f in BUILT:
    s = f.read_text(encoding="utf-8")
    for w in INTERDIT:
        if w in s:
            err(f"{f.relative_to(ROOT)}: appel interdit à « {w} » (traceur ou transfert d'IP non déclaré)")
    if "LEGAL_DOCS" not in s:
        err(f"{f.relative_to(ROOT)}: textes juridiques absents de la page (LEGAL_DOCS)")
    if "localhost:8787" in s:
        err(f"{f.relative_to(ROOT)}: page construite pour les essais (SG_LIVE_URL) : relancer python3 sports/build.py")

# ---------- 4. base de données ---------------------------------------------------------
sql = rd("supabase/schema.sql")
tables = set(re.findall(r"create table (?:if not exists )?public\.(\w+)", sql))
rls = set(re.findall(r"alter table public\.(\w+) enable row level security", re.sub(r"[ \t]+", " ", sql)))
for t in sorted(tables - rls):
    err(f"schema.sql: la table public.{t} n'active pas la RLS")
for m in re.finditer(r"create or replace function public\.(\w+)\([^$]*?\$\$", sql, re.S):
    head = m.group(0)
    if "security definer" in head and "search_path" not in head:
        err(f"schema.sql: fonction security definer public.{m.group(1)} sans « set search_path »")
if "function public.sg_purge()" not in sql or "cron.schedule('sg-purge'" not in sql:
    err("schema.sql: purge nocturne sg_purge() absente ou non programmée")
for frag in ["public.messages", "public.reviews", "public.reports", "public.photo_contest", "public.account_holds", "auth.users", "public.push_subs", "public.push_sent"]:
    body = sql[sql.find("function public.sg_purge()"):sql.find("revoke all on function public.sg_purge()")]
    if frag not in body:
        err(f"schema.sql: sg_purge() ne purge plus {frag} (durée annoncée dans la politique de confidentialité)")

# ---------- 5. textes ------------------------------------------------------------------
texts = {f.relative_to(ROOT): f.read_text(encoding="utf-8") for f in CODE + LEGAL}
MOTS = [(r"club v[ée]rifi[ée]", "« Club identifié », pas « vérifié » (on ne vérifie pas les clubs)"),
        (r"verified club|geverifieerde club|verifizierter verein", "idem en NL/EN/DE"),
        (r"\b16 ans\b|\b16\+|\bdès 16\b", "l'âge minimum est 18 ans"),
        (r"j'accepte la politique de confidentialit", "on lit la politique de confidentialité, on ne l'accepte pas"),
        (r"sorties? encadr[ée]e?s?|encadrement professionnel", "SportsGroup n'encadre pas les sorties"),
        (r"100 ?% s[ée]curis|sans aucun risque|risque z[ée]ro", "promesse de sécurité impossible à tenir"),
        (r"assur[ée]e?s? par sportsgroup", "SportsGroup n'assure pas les membres")]
for p, s in texts.items():
    for rx, why in MOTS:
        for m in re.finditer(rx, s, re.I):
            line = s.count("\n", 0, m.start()) + 1
            err(f"{p}:{line}: « {m.group(0)} » à éviter : {why}")

legal_js = rd("sports/legal.js")
docs_map = dict(re.findall(r"(\w+)\s*:\s*\"(mentions|cgu|cgv|confidentialite|cookies|accessibilite|contact)\"", legal_js))
for stem in ["mentions", "cgu", "cgv", "confidentialite", "cookies", "accessibilite", "contact"]:
    if not (ROOT / f"sports/legal/{stem}.html").exists():
        err(f"document juridique manquant : sports/legal/{stem}.html")
    if stem not in docs_map.values():
        err(f"sports/legal.js : {stem}.html n'est pas relié (SG_DOCS)")
if "18" not in rd("sports/legal/cgu.html"):
    err("cgu.html ne mentionne plus l'âge minimum de 18 ans")
m = re.search(r'SG_TERMS_VERSION\s*=\s*"(\d{4}-\d{2}-\d{2})"', rd("sports/live.js") + legal_js + rd("sports/account.js"))
if not m:
    err("SG_TERMS_VERSION introuvable (preuve de la version des conditions acceptée)")

# ---------- bilan ----------------------------------------------------------------------
print(f"Clés de stockage relevées : {len(found)} ; tables : {len(tables)} ; pages générées : {len(BUILT)}")
if ERR:
    print(f"\n{len(ERR)} écart(s) de conformité :")
    for e in ERR: print("  ✗ " + e)
    sys.exit(1)
print("✓ Conformité : aucun écart détecté.")
