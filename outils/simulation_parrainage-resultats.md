# Parrainage récompensé par Plus : simulation (30/11/2026)

**Question** : offrir 1 mois de Plus au parrain et 1 semaine au filleul fait-il gagner des abonnés ?

**Réponse** : oui, très probablement. Variante retenue : la proposition de Martin, avec un plafond de 6 mois offerts par parrain et par an.

## Méthode

`outils/simulation_parrainage.py` simule les membres un par un, mois par mois, pendant 24 mois (départ : 2 000 inscrits, 400 nouveaux par mois sans parrainage). Le calcul est refait 400 fois en tirant au hasard chaque hypothèse dans une fourchette réaliste, et chaque tirage est rejoué pour chaque variante. Repères utilisés : 2 à 5 % des inscrits d'une appli freemium finissent abonnés (Kumar, HBR 2014) ; les clients parrainés partent environ 18 % moins souvent (Schmitt, Skiera et Van den Bulte, Journal of Marketing 2011) ; une récompense augmente l'envie de parrainer (Ryu et Feick, Journal of Marketing 2007 ; Dropbox : +60 % d'inscriptions). Ce sont des repères d'autres services, pas des mesures de SportsGroup.

## Résultats (médiane sur 400 essais, fourchette 10 %–90 % entre crochets)

| Variante | Abonnés Plus après 24 mois | Recette cumulée | Mois offerts | Gagne dans |
|---|---|---|---|---|
| Actuel (+3 de confiance) | 550 | 32 981 € | 0 | – |
| Proposé, sans plafond | +24 % [+9 ; +47] | +15 % [+5 ; +28] | 1 045 | 98 % des essais |
| **Proposé, plafond 6 mois/an** | **+24 % [+9 ; +47]** | **+15 % [+5 ; +28]** | 1 029 | 98 % des essais |
| Mois offert seulement si le filleul s'abonne | +5 % [−4 ; +13] | +3 % [−3 ; +9] | 116 | 76 % des essais |

Scénario pessimiste (la récompense ne fait envoyer aucune invitation de plus) : la proposition reste gagnante, +7 % d'abonnés et +4 % de recette, car le mois offert à un parrain gratuit lui fait essayer Plus, et certains restent.

## Ce qu'il faut retenir

- Le mois offert ne coûte presque rien : c'est un service numérique, le seul coût est le mois non facturé à un parrain déjà abonné (environ 540 € sur 24 mois dans le modèle, contre environ 5 500 € de recette en plus).
- Il marche surtout parce qu'il fait parrainer davantage, et qu'un parrain gratuit découvre Plus grâce à son mois.
- Récompenser seulement quand le filleul s'abonne est trop incertain pour motiver.
- La semaine du filleul pèse peu, puisque tout le monde a déjà 1 mois d'essai. Elle reste utile pour le message « ton ami y gagne aussi » : on l'affiche comme « 5 semaines d'essai au lieu de 4 ».
- Le plafond de 6 mois par an ne change rien pour les parrains honnêtes, mais empêche qu'un gros parrain (ou un réseau de faux comptes) ait Plus gratuit à vie.

## Lancer la simulation

```
python3 outils/simulation_parrainage.py
python3 outils/simulation_parrainage.py --pessimiste
```
