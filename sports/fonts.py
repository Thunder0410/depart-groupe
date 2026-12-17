"""Polices hébergées sur le site (et non plus chargées depuis Google Fonts).

Pourquoi : charger une police depuis fonts.googleapis.com transmet l'adresse IP de chaque visiteur
à Google (États-Unis) sans base légale ni information préalable (voir LG München I, 20.01.2022,
3 O 17493/20). En les servant depuis notre propre domaine, aucune donnée ne part chez un tiers.

À lancer une seule fois (ou quand on change de police) : python3 sports/fonts.py
Le script télécharge les fichiers .woff2 (alphabets latin et latin étendu seulement) dans assets/fonts/
et écrit assets/fonts/fonts.css, que build.py relie à chaque page.
Licence des polices : SIL Open Font License 1.1 (redistribution autorisée), voir assets/fonts/LICENCES.txt.
"""
import re, urllib.request, hashlib, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "fonts"
FAMILIES = ("family=Space+Grotesk:wght@400..700&family=Manrope:wght@400..800"
            "&family=Sora:wght@400..800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600"
            "&family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,700..900&family=DM+Sans:opsz,wght@9..40,400..700"
            "&family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600"
            "&family=Fraunces:ital,opsz,wght@0,9..144,400..800;1,9..144,400..700&display=swap")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
KEEP = ("latin", "latin-ext")


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    css = get("https://fonts.googleapis.com/css2?" + FAMILIES).decode()
    out, n = [], 0
    for subset, block in re.findall(r"/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})", css, flags=re.S):
        if subset not in KEEP:
            continue
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        fam = re.search(r"font-family: '([^']+)'", block).group(1)
        name = re.sub(r"[^a-z0-9]+", "-", fam.lower()) + "-" + subset + "-" + hashlib.sha1(url.encode()).hexdigest()[:8] + ".woff2"
        f = OUT / name
        if not f.exists():
            f.write_bytes(get(url))
        n += 1
        out.append(f"/* {subset} */\n" + block.replace(url, name))
    (OUT / "fonts.css").write_text("/* Polices auto-hébergées (sports/fonts.py). Licence : SIL OFL 1.1. */\n" + "\n".join(out) + "\n")
    print(f"{n} fichiers de police dans {OUT}")


if __name__ == "__main__":
    main()
