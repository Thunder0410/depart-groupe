# Prompts ComfyUI : photos d'accueil et pistes de logo

Les trois sites affichent déjà une illustration provisoire et un logo vectoriel (`sports/brand/emblem-*.svg`).
Ces prompts servent à remplacer l'illustration par une vraie photo, et à explorer d'autres pistes de logo.

## Réglages conseillés

- **Modèle** : FLUX.1 [dev] pour le photoréalisme, ou SDXL (Juggernaut XL, RealVisXL) si tu n'as que ça.
- **Format** : paysage 16:9. FLUX : 1536 × 864. SDXL : 1344 × 768 (format natif), puis agrandissement ×1,5.
- **FLUX** : 25 à 30 étapes, guidance 3 à 3,5, sampler euler, scheduler simple. FLUX ignore le prompt négatif : garde-le pour SDXL.
- **SDXL** : 30 à 40 étapes, CFG 5 à 6, dpmpp_2m karras.
- **Cadrage** : le sujet à droite ou au centre droit, ciel ou fond calme à gauche. Sur ordinateur le texte s'affiche à gauche, sur téléphone la photo est en haut de la carte et le texte en dessous.
- **Export** : JPEG qualité 80, 1600 px de large, moins de 400 Ko.
- **Où les mettre** : dans le dépôt, `assets/hero-velo.jpg`, `assets/hero-course.jpg`, `assets/hero-rando.jpg`, `assets/hero-natation.jpg`, `assets/hero-muscu.jpg`. Le site les prend automatiquement à la place de l'illustration (rien à recoder).

## Prompt négatif commun (SDXL)

```
text, watermark, logo, brand name, letters, numbers on jersey, race bib numbers, signature, frame, border, cartoon, illustration, 3d render, cgi, painting, oversaturated, hdr, plastic skin, deformed hands, extra fingers, extra limbs, malformed bicycle, broken bicycle frame, missing pedals, wheels of different sizes, warped spokes, duplicate person, crowd, blurry face, low quality, jpeg artifacts
```

## Vélo : `assets/hero-velo.jpg`

```
Editorial sports photography, a small group of four road cyclists riding in a tight paceline on a quiet country road in the Belgian Ardennes at sunrise, athletic riders at the peak of their form, aerodynamic position, carbon road bikes, plain navy and white cycling kits without logos, helmets and sunglasses, golden low sun backlighting, warm rim light on the riders, light morning mist in the valley, rolling green hills, subject placed on the right third, calm sky on the left, shallow depth of field, slight motion blur on the wheels, shot on Canon EOS R5, 85mm lens, f/2.8, high-end cycling magazine cover, premium, cinematic color grading, deep blue and warm gold tones
```

Variante pavés de Flandre :
```
Editorial sports photography, three road cyclists climbing a wet cobbled hill in Flanders, early morning, athletic riders standing on the pedals, plain kits without logos, red brick houses blurred in the background, low golden sun, spray from the cobbles, subject on the right, empty grey-blue sky on the left, 70-200mm lens, f/2.8, high-end cycling magazine, cinematic, deep blue and gold tones
```

## Course à pied : `assets/hero-course.jpg`

```
Editorial sports photography, a group of four runners jogging together along the river Meuse quay at sunrise, athletic men and women at the peak of their form, natural running stride, plain technical running clothes without logos in red, black and white, a stone bridge and an old citadel softly blurred in the background, warm orange sunrise light, backlit breath vapour in the cold air, reflections on the water, subject placed on the right third, calm sky on the left, shallow depth of field, 85mm lens, f/2, premium running magazine, cinematic color grading, deep red and warm orange tones with a touch of lime
```

Variante trail :
```
Editorial sports photography, three trail runners running down a muddy forest singletrack in the Belgian Ardennes, autumn leaves, low sun rays through the trees, dynamic stride, mud splashes, plain trail running gear without logos, subject on the right, soft blurred forest on the left, 70-200mm lens, f/2.8, premium trail magazine, cinematic, warm red and orange tones
```

## Randonnée : `assets/hero-rando.jpg`

```
Editorial outdoor photography, a small group of five hikers walking along a ridge trail above a wooded valley in the Belgian Ardennes, golden hour, backpacks and trekking poles, plain outdoor clothing without logos in green, sand and orange, the river Semois winding below, morning mist in the valley, warm low sun, people seen from behind and in three-quarter view, subject placed on the right third, calm sky on the left, wide angle 35mm lens, f/5.6, premium outdoor magazine, cinematic color grading, deep forest green and warm amber tones
```

Variante Hautes Fagnes :
```
Editorial outdoor photography, four hikers walking on a wooden boardwalk across the Hautes Fagnes moorland in Belgium, golden autumn grasses, low morning fog, soft sunrise light, backpacks and poles, plain outdoor clothing without logos, subject on the right, wide open sky on the left, 35mm lens, f/5.6, premium outdoor magazine, cinematic, green and amber tones
```

## Natation : `assets/hero-natation.jpg`, `assets/hero-muscu.jpg`

```
Editorial sports photography, overhead drone view of an indoor 50 m swimming pool, three swimmers doing front crawl side by side in neighbouring lanes, athletic swimmers at the peak of their form, plain dark swimsuits and bright turquoise swim caps without logos, crisp lane ropes, sunlight caustics rippling on the pool floor, splashes and wake behind the swimmers, swimmers placed on the right half, calm water on the left, turquoise and deep teal tones, premium swimming magazine, high detail, cinematic
```

Variante eau libre :
```
Editorial sports photography, a small group of open water swimmers in wetsuits and bright orange tow floats swimming together across a calm lake at sunrise in the Belgian Ardennes, mist on the water, forest on the shore, low golden light, swimmers on the right third, calm water and sky on the left, 70-200mm lens, premium triathlon magazine, cinematic, teal and gold tones
```

Prompt négatif à ajouter pour la natation (SDXL) : `extra arms, merged swimmers, distorted face under water, goggles missing, text on caps`.

Natation (logo) :
```
Minimal flat vector logo icon, a swimmer doing front crawl drawn with a few bold strokes above two wavy water lines, light aqua line on a deep teal rounded square, geometric, plenty of negative space, app icon, Swiss design, centered, no text
```

## Muscu : `assets/hero-muscu.jpg`

```
Editorial fitness photography, two training partners in a modern premium gym, one performing a heavy barbell squat in a power rack while the other spots from behind, athletic people at the peak of their form, plain dark training clothes without logos, dramatic overhead spotlight, warm amber rim light, chalk dust in the air, dark purple and charcoal background, subjects placed on the right third, dark calm space on the left, 50mm lens, f/2, premium fitness magazine, cinematic, deep violet and amber tones
```

Prompt négatif à ajouter pour la muscu (SDXL) : `bent barbell, extra plates floating, distorted hands on the bar, mirror selfie, phone, text on walls`.

Muscu (logo) :
```
Minimal flat vector logo icon, a bold geometric dumbbell, amber orange on a deep violet rounded square, plenty of negative space, app icon, Swiss design, centered, no text
```

## Padel : `assets/hero-padel.jpg`

```
Editorial sports photography, four padel players in a doubles match on a blue indoor padel court with glass walls, one player hitting an overhead smash at the net, athletic men and women at the peak of their form, plain white and magenta sportswear without logos, bright yellow ball in the air, dramatic warm spotlights, slight motion blur, subject placed on the right third, calm dark background on the left, 70-200mm lens, f/2.8, premium racket sports magazine, cinematic, magenta and deep blue tones with yellow accents
```

Prompt négatif à ajouter pour le padel (SDXL) : `tennis court, tennis racket with strings, extra rackets, deformed racket, text on glass, crowd`.

Padel (logo) :
```
Minimal flat vector logo icon, a solid padel racket with holes and a small ball, bright yellow on a deep magenta rounded square, plenty of negative space, app icon, Swiss design, centered, no text
```

## Pistes de logo (exploration)

Le logo actuel est vectoriel et net à toutes les tailles : c'est lui qu'il faut garder pour le site.
Les IA d'images dessinent mal le texte et les vélos à petite taille, donc génère seulement le **pictogramme**, sans texte, puis on le redessine en vectoriel si une piste te plaît.
Format : carré 1024 × 1024. FLUX conseillé.

Prompt négatif commun pour les logos (SDXL) :
```
text, letters, words, watermark, photo, realistic, 3d, gradient mess, shadows, many colors, busy details, thin lines, broken bicycle, extra wheels, mockup, paper texture
```

Vélo :
```
Minimal flat vector logo icon, a stylized road bicycle drawn with one continuous bold line, the two wheels formed by two overlapping circles that suggest a group of people riding together, golden yellow line on a deep navy blue rounded square, geometric, balanced, plenty of negative space, app icon, Swiss design, centered, no text
```

Course à pied :
```
Minimal flat vector logo icon, a dynamic running figure in mid-stride made of a few bold geometric strokes, with two smaller runners echoed behind it to suggest a group, bright lime green on a deep red rounded square, geometric, plenty of negative space, app icon, Swiss design, centered, no text
```

Randonnée :
```
Minimal flat vector logo icon, two mountain peaks with a dotted trail winding up to a small flag on the summit, amber orange line on a deep forest green rounded square, small sun circle, geometric, plenty of negative space, app icon, Swiss design, centered, no text
```

Marque commune (les trois sports réunis) :
```
Minimal flat vector logo icon, small circles forming a loop, like a group meeting point and a round trip, four circles in a loop, each in a different color (navy blue, deep red, forest green, teal), bold geometric, app icon, centered, no text, white background
```
