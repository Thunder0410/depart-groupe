# Photos

Les `hero-<sport>.jpg` actuels sont des visuels d'ambiance calculés par `sports/make_visuals.py` (paysages et lieux de pratique, sans personnes). Une vraie photo déposée sous le même nom les remplace.

Dépose ici les photos (générées avec ComfyUI, voir `sports/PROMPTS-COMFYUI.md`, ou libres de droits) :

- `hero-<sport>.jpg` : grande photo d'accueil, un sportif en action (cycliste en ascension, coureur, nageur en piscine, randonneur, sportif en plein effort, partie de padel à quatre).
- `groupe-<sport>.jpg` : un groupe de pratiquants, pour les en-têtes des pages (groupes, défis, RDV…). Sans elle, la photo d'accueil est reprise.

`<sport>` = `velo`, `course`, `natation`, `rando`, `muscu`, `padel`. JPEG paysage 16:9, environ 1600 px de large, moins de 400 Ko. Tant qu'une photo manque, l'illustration provisoire s'affiche à sa place. Puis relancer `python3 sports/build.py` n'est pas nécessaire : les pages chargent les photos directement.
