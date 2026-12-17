"""Photos des trois identités : design/photography/<identité>/hero-<discipline>.(webp|png) (originaux 4K, gardés tels quels)
→ assets/identites/<identité>/hero-<sport>.webp (1600 px, ordinateur) et hero-<sport>-900.webp (900 px, téléphone et tablette).

Les noms anglais des originaux sont ramenés aux clés du projet (strength = muscu…). Certaines photos sont retournées
horizontalement (MIROIR) pour que le sportif se trouve du côté droit, là où aucun texte ne le recouvre ; le cadrage fin se règle
ensuite dans PH_FRAME (sports/build.py). À relancer seulement si une photo change :  python3 sports/make_photos.py
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "design" / "photography", ROOT / "assets" / "identites"
KEYS = {"cycling": "velo", "running": "course", "hiking": "rando", "swimming": "natation", "strength": "muscu", "padel": "padel"}
# (identité, sport) retournées : le sujet principal était à gauche, sous le titre et le dégradé
MIROIR = {("deep-teal", "rando"), ("deep-teal", "padel"), ("deep-teal", "muscu"),
          ("neon-pulse", "rando"), ("neon-pulse", "padel"), ("neon-pulse", "muscu"),
          ("natural-harmony", "course"), ("natural-harmony", "padel"), ("natural-harmony", "muscu")}
SKIP = {"velo"}  # photos vélo déjà converties le 17/12 (première livraison), inchangées

for d in sorted(p for p in SRC.iterdir() if p.is_dir()):
    for f in sorted(d.glob("hero-*")):
        sport = KEYS.get(f.stem[5:])
        if not sport or sport in SKIP:
            continue
        im = Image.open(f).convert("RGB")
        if (d.name, sport) in MIROIR:
            im = ImageOps.mirror(im)
        (OUT / d.name).mkdir(parents=True, exist_ok=True)
        for w, suffix, q in ((1600, "", 68), (900, "-900", 64)):
            out = OUT / d.name / f"hero-{sport}{suffix}.webp"
            im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(out, "WEBP", quality=q, method=6)
            print(out.relative_to(ROOT), out.stat().st_size // 1024, "Ko")
