#!/usr/bin/env python3
"""Logo SportsGroup en vecteur (refonte graphique de décembre 2026).

Le symbole reprend la géométrie de design/brand/logo-reference.png : deux montagnes entrelacées.
  - à gauche, un chevron (la petite montagne) dont le versant droit vient buter sur la grande ;
  - la grande montagne (pointe blanche) dont le versant gauche descend jusqu'au socle en passant au vert ;
  - le socle et son crochet intérieur, qui dessinent un « G » couché.
La géométrie est calculée ici (épaisseur constante T) et ne change jamais d'une identité à l'autre :
seules les couleurs changent.

    python3 sports/make_logo.py        (pip install fonttools brotli pour le mot « SportsGroup » en tracés)

Écrit :
  design/brand/sportsgroup-symbole.svg            symbole seul, pour fond sombre
  design/brand/sportsgroup-symbole-clair.svg      symbole seul, pour fond clair
  design/brand/sportsgroup-monochrome.svg         une seule couleur (currentColor)
  design/brand/sportsgroup-favicon.svg            symbole sur pastille, pour l'onglet du navigateur
  design/brand/sportsgroup-horizontal.svg         symbole + nom
  design/brand/sportsgroup-compact.svg            symbole au-dessus du nom
  design/brand/identites/<identité>-horizontal.svg  déclinaison par identité (Deep Teal, Neon Pulse, Natural Harmony)
  sports/brand/symbole.svg                        symbole à couleurs variables, intégré au site (sports/build.py)
"""
import math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
T = 9.0  # épaisseur des traits (unités du symbole, boîte 96 × 67)


def _off(p, q, d):
    dx, dy = q[0] - p[0], q[1] - p[1]
    n = math.hypot(dx, dy)
    return ((p[0] - dy / n * d, p[1] + dx / n * d), (q[0] - dy / n * d, q[1] + dx / n * d))


def _x(l1, l2):
    (x1, y1), (x2, y2) = l1
    (x3, y3), (x4, y4) = l2
    d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
    a, b = x1 * y2 - y1 * x2, x3 * y4 - y3 * x4
    return ((a * (x3 - x4) - (x1 - x2) * b) / d, (a * (y3 - y4) - (y1 - y2) * b) / d)


def geometry():
    hy = lambda y: ((0, y), (100, y))
    vx = lambda x: ((x, 0), (x, 100))
    cl = ((6, 63), (39, 19))              # versant gauche du chevron
    cr = ((39, 19), (57.6, 49))           # versant droit du chevron
    bo = ((32, 54), (64, 7))              # grand versant gauche (devient vert en bas)
    wr = ((64, 7), (91, 54))              # versant droit de la grande montagne
    cli, cri, boi, wri = (_off(*l, T) for l in (cl, cr, bo, wr))
    stub = ((69, 54), (58, 37))
    chev = [_x(cl, hy(63)), _x(cl, cr), _x(cr, bo), _x(cri, bo), _x(cli, cri), _x(cli, hy(63))]
    big = [_x(bo, hy(54)), _x(bo, wr), _x(wr, hy(54)), _x(wri, hy(54)), _x(boi, wri), _x(boi, hy(54))]
    base = [_x(bo, hy(54)), (69, 54), _x(stub, vx(58)), (58, 47), _x(boi, hy(47))]
    d = lambda pts: "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"
    return d(chev), d(big), d(base)


CHEV, BIG, BASE = geometry()
VIEW = "0 0 96 67"


def symbol(a, b, gid="sgl", x=0, y=0, h=None):
    """Symbole : a = couleur des montagnes vertes, b = couleur de la pointe ; le versant gauche passe de a à b."""
    grad = (f'<linearGradient id="{gid}" x1="38" y1="50" x2="50" y2="32" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>')
    body = f'<path fill="{a}" d="{BASE}"/><path fill="url(#{gid})" d="{BIG}"/><path fill="{a}" d="{CHEV}"/>'
    if h is None:
        return grad, body
    s = h / 67
    return grad, f'<g transform="translate({x} {y}) scale({s:.4f})">{body}</g>'


def wordmark_paths():
    """Mot « SportsGroup » en tracés (Manrope ExtraBold incliné de 12°), pour les fichiers du logo."""
    try:
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        from fontTools.pens.svgPathPen import SVGPathPen
        from fontTools.pens.transformPen import TransformPen
    except ImportError:
        return None
    f = TTFont(ROOT / "assets/fonts/manrope-latin-58ee1998.woff2")
    if "fvar" in f:
        f = instantiateVariableFont(f, {"wght": 800})
    gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
    sk = math.tan(math.radians(12))
    out, x = [], 0
    for ch in "SportsGroup":
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        # repère SVG (y vers le bas), hauteur des capitales ramenée à 1 000 unités, inclinaison
        gs[g].draw(TransformPen(pen, (1, 0, sk, -1, x, 0)))
        out.append(pen.getCommands())
        x += gs[g].width - 18  # approche légèrement resserrée, comme sur la référence
    from fontTools.pens.boundsPen import BoundsPen
    bp = BoundsPen(gs)
    x = 0
    for ch in "SportsGroup":
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(bp, (1, 0, sk, -1, x, 0)))
        x += gs[g].width - 18
    return " ".join(out), bp.bounds, f["OS/2"].sCapHeight


def write(path, svg):
    p = ROOT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(svg + "\n")
    print("écrit", path)


def lockup(a, b, ink, bg=None, stacked=False, gid="sgl"):
    wm = wordmark_paths()
    if not wm:
        raise SystemExit("pip install fonttools brotli")
    d, (bx0, by0, bx1, by1), cap = wm
    adv = bx1 - bx0
    if stacked:
        H, W = 120, 0
        s = 22 / cap
        tw = adv * s
        W = max(96, tw) + 16
        g, sym = symbol(a, b, gid, (W - 96) / 2, 8, 67)
        txt = f'<path fill="{ink}" transform="translate({(W - tw) / 2 - bx0 * s:.2f} {8 + 67 + 14 + 22:.2f}) scale({s:.5f})" d="{d}"/>'
    else:
        H = 67
        s = 30 / cap
        tw = adv * s
        W = 102 + tw + 4
        g, sym = symbol(a, b, gid, 0, 0, 67)
        txt = f'<path fill="{ink}" transform="translate({102 - bx0 * s:.2f} {(67 - 30) / 2 + 30 + 4:.2f}) scale({s:.5f})" d="{d}"/>'
    rect = f'<rect x="-12" y="-10" width="{W + 24:.0f}" height="{H + 20}" rx="12" fill="{bg}"/>' if bg else ""
    vb = f"-12 -10 {W + 24:.0f} {H + 20}" if bg else f"0 0 {W:.0f} {H}"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="SportsGroup">'
            f'<title>SportsGroup</title><defs>{g}</defs>{rect}{sym}{txt}</svg>')


def main():
    g, body = symbol("#3fe0b6", "#ffffff")
    write("design/brand/sportsgroup-symbole.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW}" role="img" aria-label="SportsGroup"><defs>{g}</defs>{body}</svg>')
    g, body = symbol("#1fae8a", "#123b43", "sgk")
    write("design/brand/sportsgroup-symbole-clair.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW}" role="img" aria-label="SportsGroup"><defs>{g}</defs>{body}</svg>')
    write("design/brand/sportsgroup-monochrome.svg",
          f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW}" role="img" aria-label="SportsGroup" fill="currentColor">'
          f'<path d="{BASE}"/><path d="{BIG}"/><path d="{CHEV}"/></svg>')
    g, sym = symbol("#3fe0b6", "#ffffff", "sgf", 10, 20.5, 59)
    write("design/brand/sportsgroup-favicon.svg",
          f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>{g}</defs><rect width="100" height="100" rx="22" fill="#0e2c33"/>'
          f'<g transform="translate(-2 0)">{sym}</g></svg>')
    write("design/brand/sportsgroup-horizontal.svg", lockup("#1fae8a", "#123b43", "#123b43", gid="sgh"))
    write("design/brand/sportsgroup-compact.svg", lockup("#1fae8a", "#123b43", "#123b43", stacked=True, gid="sgc"))
    for name, a, b, ink, bg in [("deep-teal", "#3fe0b6", "#ffffff", "#ffffff", "#0e2c33"),
                                ("neon-pulse", "#36e3ff", "#f4f1ff", "#ffffff", "#0b0f2a"),
                                ("natural-harmony", "#7f9a4a", "#2f4a2c", "#2f4a2c", "#f4efe3")]:
        write(f"design/brand/identites/{name}-horizontal.svg", lockup(a, b, ink, bg, gid="sg-" + name))
    # Version intégrée au site : couleurs reprises des variables CSS de l'identité (--logo-a, --logo-b)
    g, body = symbol("var(--logo-a,#3fe0b6)", "var(--logo-b,#fff)", "sgl")
    g = g.replace('stop-color="var(--logo-a,#3fe0b6)"', 'style="stop-color:var(--logo-a,#3fe0b6)"').replace('stop-color="var(--logo-b,#fff)"', 'style="stop-color:var(--logo-b,#fff)"')
    body = body.replace('fill="var(--logo-a,#3fe0b6)"', 'style="fill:var(--logo-a,#3fe0b6)"')
    write("sports/brand/symbole.svg", f'<svg class="sg-mark" viewBox="{VIEW}" aria-hidden="true" focusable="false"><defs>{g}</defs>{body}</svg>')


if __name__ == "__main__":
    main()
