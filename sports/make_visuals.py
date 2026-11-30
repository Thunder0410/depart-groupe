#!/usr/bin/env python3
"""Visuels d'ambiance par sport (paysages et lieux de pratique, rendu photographique), en attendant les vraies photos.

    python3 sports/make_visuals.py        # écrit assets/hero-<sport>.jpg (1600 x 900)

Ils sont entièrement calculés ici (aucune image extérieure). Une vraie photo déposée sous le même nom les remplace.
"""
import pathlib
import numpy as np
from PIL import Image, ImageFilter

W, H = 1600, 900
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets"
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
U, V = X / W, Y / H


def col(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None] if np.ndim(t) else t
    return a * (1 - t) + b * t


def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def fbm1(n, octaves=6, seed=0, rough=.5):
    r = np.random.default_rng(seed); out = np.zeros(n, np.float32); amp, f = 1.0, 2
    for _ in range(octaves):
        pts = r.random(f + 1).astype(np.float32)
        out += amp * np.interp(np.linspace(0, f, n), np.arange(f + 1), pts)
        amp *= rough; f *= 2
    return out / out.max()


def noise2(scale, seed=0, octaves=5):
    r = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); amp = 1.0
    for o in range(octaves):
        s = max(2, int(scale * 2 ** o))
        g = r.random((s * H // W + 2, s + 2)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        out += amp * np.asarray(img, np.float32) / 255; amp *= .5
    return out / out.max()


def sky(top, mid, horizon, hy, sun=None, glow=(1, .78, .45)):
    t = V / hy
    img = mix(mix(col(top), col(mid), smooth(t * 1.4)), col(horizon), smooth((t - .45) * 1.8))
    if sun:
        sx, sy, r = sun
        d = np.sqrt(((U - sx) * W / H) ** 2 + (V - sy) ** 2)
        img = img + np.array(glow, np.float32) * (np.exp(-(d / (r * 6)) ** 2) * .55 + np.exp(-(d / r) ** 2) * .9)[..., None]
    return img


def ridge(img, base, amp, color, seed, fog=0., fogcol=None, rough=.55, octaves=7):
    prof = base - amp * fbm1(W, octaves, seed, rough)
    mask = V >= prof[None, :]
    c = col(color)
    shade = np.clip((V - prof[None, :]) * 3, 0, 1)
    layer = mix(c * 1.12, c * .78, shade)
    if fog:
        layer = mix(layer, col(fogcol), np.full((H, W), fog, np.float32))
    img[mask] = layer[mask]
    return img, prof


def finish(img, grain=.035, vignette=.35, blur=0.6, warm=None):
    img = np.clip(img, 0, 1)
    if warm is not None: img = img * np.array(warm, np.float32)
    d = np.sqrt((U - .5) ** 2 * 1.2 + (V - .5) ** 2)
    img = img * (1 - vignette * smooth((d - .3) * 2.2))[..., None]
    img = img + rng.normal(0, grain, (H, W, 1)).astype(np.float32)
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return im


def save(im, name):
    OUT.mkdir(exist_ok=True)
    im.save(OUT / f"hero-{name}.jpg", quality=84, optimize=True, progressive=True)
    print("écrit", (OUT / f"hero-{name}.jpg").relative_to(OUT.parent))


def velo():
    """Col alpin à l'heure dorée, route en lacets éclairée."""
    img = sky("#1d3550", "#6c86a3", "#f2c58a", .58, sun=(.72, .44, .035))
    img, _ = ridge(img, .52, .30, "#6f83a0", 11, fog=.55, fogcol="#c9b8a6")
    img, _ = ridge(img, .60, .26, "#4a5d78", 12, fog=.35, fogcol="#a99a8e")
    img, p3 = ridge(img, .70, .22, "#2f3f4e", 13, fog=.12, fogcol="#80766e")
    img, p4 = ridge(img, .86, .16, "#1f2a2c", 14, rough=.45)
    # versant herbeux au premier plan
    tex = noise2(40, 3)
    fg = V > p4[None, :]
    img[fg] = mix(img[fg], col("#3c4a2a") * (.7 + .5 * tex[fg])[:, None], .55)
    # route en lacets
    for k, (y0, a, ph, w) in enumerate([(.80, .05, 0, 9), (.885, .035, 1.2, 15), (.96, .02, 2.1, 24)]):
        yy = y0 + a * np.sin(U * 6.0 + ph) + .02 * (U - .5)
        d = np.abs(V - yy) * H
        road = np.exp(-(d / w) ** 4) * (V > p4[None, :] - .01)
        img = mix(img, col("#3b3a39"), road * .95)
        line = np.exp(-(d / 1.3) ** 2) * (np.sin(U * 220 + k) > .2) * road
        img = mix(img, col("#efe3c8"), line * .8)
    light = np.exp(-(((U - .72) * 1.6) ** 2 + ((V - .5) * 1.2) ** 2) * 3)
    img = img + np.array([.25, .16, .06], np.float32) * light[..., None]
    save(finish(img, warm=(1.04, 1.0, .95)), "velo")


def course():
    """Sentier de crête dans la brume du matin."""
    img = sky("#2b3f57", "#9db0c2", "#f6d9b8", .56, sun=(.28, .5, .03), glow=(1, .85, .6))
    img, _ = ridge(img, .55, .12, "#8da0b4", 21, fog=.6, fogcol="#dccbb8", rough=.45)
    img, _ = ridge(img, .62, .14, "#6b7f90", 22, fog=.45, fogcol="#c5b6a8", rough=.5)
    img, _ = ridge(img, .72, .16, "#435462", 23, fog=.25, fogcol="#9b8f86", rough=.5)
    img, p = ridge(img, .80, .10, "#26302c", 24, rough=.4)
    tex = noise2(60, 5)
    fg = V > p[None, :]
    img[fg] = mix(img[fg], col("#59603a") * (.65 + .6 * tex[fg])[:, None], .7)
    # sentier qui file vers l'horizon
    cx = .5 + .18 * np.sin((1 - V) * 7) * (V - .7)
    wpath = .004 + (V - .78) * .22
    path = smooth(1 - np.abs(U - cx) / np.maximum(wpath, 1e-3)) * (V > .79)
    img = mix(img, col("#b9a07c") * (.8 + .4 * noise2(120, 8))[..., None], path * .9)
    haze = smooth((.82 - V) * 4) * smooth((V - .5) * 6)
    img = mix(img, col("#f3e1c8"), haze * .25)
    save(finish(img, warm=(1.03, 1.0, .96)), "course")


def natation():
    """Bassin vu d'en haut : eau, caustiques, lignes d'eau."""
    n = noise2(14, 31, 4)
    caust = np.zeros((H, W), np.float32)
    for i, (fx, fy, ph) in enumerate([(9, 13, 0), (14, 7, 1.7), (21, 17, 3.1), (6, 23, 4.2)]):
        caust += np.sin(U * fx * 6.28 + n * 6 + ph) * np.sin(V * fy * 6.28 + n * 5 - ph)
    caust = np.abs(caust) / 4
    caust = np.clip(1 - caust * 4, 0, 1) ** 3
    base = mix(col("#0b6f8c"), col("#1aa6bf"), smooth(U * .9 + V * .2))
    img = base + np.array([.35, .45, .42], np.float32) * caust[..., None] * .55
    # carrelage du fond (ligne noire au centre de chaque couloir)
    lanes = 5; lw = W / lanes
    for i in range(lanes):
        cx = (i + .5) * lw
        d = np.abs(X - cx - 6 * np.sin(V * 20 + n * 4))
        img = mix(img, col("#0b2e3b"), (np.exp(-(d / 10) ** 6) * .6 * smooth((V - .06) * 20) * smooth((.94 - V) * 20)))
    # lignes d'eau : bouées rouges, blanches et bleues
    for i in range(1, lanes):
        x0 = i * lw
        d = np.abs(X - x0)
        seg = (np.floor(V * 60) % 6)
        c = np.where(seg[..., None] < 2, col("#d73a2f"), np.where(seg[..., None] < 4, col("#f2f2ee"), col("#1d4fb0")))
        rope = np.exp(-(d / 9) ** 2)
        hl = np.exp(-((X - x0 + 4) / 3) ** 2) * .6
        img = mix(img, c * (1 + hl[..., None] * .4), rope * .95)
        img = mix(img, col("#063848"), np.exp(-((X - x0 - 14) / 8) ** 2) * .25)
    # reflets de lumière à la surface
    spec = np.clip(noise2(30, 33, 3) - .72, 0, 1) * 3
    img = img + spec[..., None] * .25
    save(finish(img, grain=.025, vignette=.3, blur=.8), "natation")


def rando():
    """Crêtes alpines et lac, lumière de fin d'après-midi."""
    img = sky("#2c4e73", "#8fb3cf", "#f4e2c4", .5, sun=(.82, .2, .022), glow=(1, .9, .7))
    img, p0 = ridge(img, .46, .24, "#7f8fa3", 41, fog=.2, fogcol="#c9d3dc", rough=.62, octaves=8)
    snow = (V > p0[None, :]) & (V < p0[None, :] + .035) & (V < .34)
    img[snow] = mix(img[snow], col("#eef2f6"), .75)
    img, _ = ridge(img, .55, .22, "#5f7383", 42, fog=.25, fogcol="#b8c2c8", rough=.6, octaves=8)
    img, p = ridge(img, .64, .14, "#33473f", 43, fog=.1, fogcol="#7e8a84", rough=.55)
    # lac avec reflet du ciel
    lake = (V > .66) & (V < .78)
    refl = img[np.clip((2 * .66 * H - Y).astype(int), 0, H - 1), X.astype(int)]
    ripple = .92 + .08 * np.sin(V * 900 + noise2(60, 44) * 8)
    img[lake] = mix(refl[lake] * ripple[lake][:, None], col("#2d5a6e"), .35)
    img, p2 = ridge(img, .82, .06, "#2e3b25", 45, rough=.4)
    tex = noise2(70, 46)
    fg = V > p2[None, :]
    img[fg] = mix(img[fg], col("#6b7440") * (.6 + .7 * tex[fg])[:, None], .7)
    save(finish(img, warm=(1.02, 1.0, .97)), "rando")


def muscu():
    """Salle de musculation dans la pénombre : mur de béton, lumière rasante, disques chromés."""
    n = noise2(25, 51, 6)
    img = mix(col("#141414"), col("#3a3a3d"), n * .6 + .1 * U)[..., :] * np.ones(3, np.float32)
    beam = np.exp(-(((U - .62) - (V - .1) * .35) / .09) ** 2) * smooth((1.1 - V) * 2)
    img = img + np.array([.55, .5, .45], np.float32) * beam[..., None] * .45
    # bokeh de spots au plafond
    for i in range(14):
        bx, by, br = rng.random(), rng.random() * .25, 12 + rng.random() * 30
        d = np.sqrt((X - bx * W) ** 2 + (Y - by * H) ** 2)
        img = img + np.array([1, .9, .75], np.float32) * (np.exp(-(d / br) ** 6) * .18)[..., None]
    # sol
    floor = V > .78
    img[floor] = mix(img[floor], col("#1b1b1c") * (.8 + .4 * noise2(90, 52)[floor])[:, None], .8)
    # barre et disques
    by = .70 * H
    bar = np.exp(-((Y - by) / 5) ** 2) * (X > .08 * W) * (X < .92 * W)
    img = mix(img, col("#c9cbd0") * (1 + .4 * np.exp(-((Y - by + 2) / 2) ** 2))[..., None], bar)
    for cx in (.2, .25, .75, .8):
        rx, ry = (34, 150) if cx in (.2, .8) else (26, 120)
        d = ((X - cx * W) / rx) ** 2 + ((Y - by) / ry) ** 2
        plate = d < 1
        shade = .35 + .65 * np.clip(1 - np.abs(X - cx * W + rx * .4) / rx, 0, 1)
        rim = (d > .82) & plate
        img[plate] = mix(img[plate], col("#2a2b2e") * shade[plate][:, None], .97)
        img[rim] = mix(img[rim], col("#d9dbe0"), .6)
    save(finish(img, grain=.045, vignette=.5, blur=.7), "muscu")


def padel():
    """Court de padel vu d'en haut : gazon bleu, lignes blanches, vitres et ombre du filet."""
    tex = noise2(160, 61, 3)
    base = mix(col("#1f5fae"), col("#2f78c9"), smooth(U * .6 + V * .4))
    img = base * (.9 + .2 * tex)[..., None]
    # contour vitré et lumière
    m = .07
    inside = (U > m) & (U < 1 - m) & (V > m * 1.6) & (V < 1 - m * 1.6)
    img[~inside] = mix(img[~inside], col("#123b6e"), .55)
    def line(mask):
        nonlocal img; img = mix(img, col("#f4f6f8"), mask.astype(np.float32) * .95)
    lw = 5
    line((np.abs(Y - H * m * 1.6) < lw) & inside | (np.abs(Y - H * (1 - m * 1.6)) < lw) & inside)
    line((np.abs(X - W * m) < lw) & inside | (np.abs(X - W * (1 - m)) < lw) & inside)
    for xs in (.30, .70):
        line((np.abs(X - W * xs) < lw) & inside)
    line((np.abs(Y - H * .5) < lw) & (U > .30) & (U < .70))
    # filet au centre (vertical) et son ombre
    net = np.abs(X - W * .5) < 3
    img = mix(img, col("#0c1a2b"), (np.exp(-((X - W * .5 - 18) / 14) ** 2) * .35))
    img = mix(img, col("#e8ecf0"), (net & inside).astype(np.float32) * .9)
    # balle
    d = np.sqrt((X - W * .62) ** 2 + (Y - H * .38) ** 2)
    img = mix(img, col("#d7f03a"), smooth((14 - d) / 2))
    img = mix(img, col("#0c1a2b"), np.exp(-(((X - W * .62 - 16) ** 2 + (Y - H * .38 - 10) ** 2) / 200)) * .35)
    # reflet des projecteurs
    glare = np.exp(-(((U - .2) / .25) ** 2 + ((V - .15) / .2) ** 2))
    img = img + glare[..., None] * .18
    save(finish(img, grain=.03, vignette=.35, blur=.6), "padel")


if __name__ == "__main__":
    for f in (velo, course, natation, rando, muscu, padel):
        f()
