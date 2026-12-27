# 5.46 · Grands combats et défilement

Depuis la 5.38, le lot réunit la [cartographie](PHASE539.md), le [tournoi des Petits Peuples](PHASE540.md), le [diagnostic du simulateur, le chargement conditionnel et les corrections de lecture](PHASE545.md). La 5.46 réduit le travail de conversion sur les pages chargées. Le lanceur du forum, le mode de diffusion et la galerie de portraits restent inchangés.

## Calculs et visibilité

Les [bandeaux d’équipe](../../src/teams/calcul.js) ne demandent une somme immédiate que pour la mention « auto ». Pour une valeur numérique, le [diagnostic](../../src/diagnostics/anomalies.js) vérifie un éventuel écart sans remplacer le chiffre du juge. Le moteur ne mémorise aucune somme entre deux comparaisons. Les lecteurs vérifient la forme des lignes avant de parcourir le message entier.

Le [test Chrome de visibilité](../../tests/rendu/visibilite.test.mjs) compte les lectures du style d’une vitesse après son entrée dans la fiche. Pour une annonce automatique comme pour une annonce à 500, la première conversion lit cette vitesse une seule fois. La comparaison suivante doit passer de 495 à une somme indisponible quand le thème masque la donnée, puis revenir à 495 une fois la donnée visible. La restitution du message doit conserver le HTML d’origine.

## Huit pages de 72 à 89 fiches

Mesure locale dans Chromium sur des captures publiques. Les deux moteurs sont exécutés trois fois par page en alternance, avec la feuille de style et le registre des portraits servis localement. Les images distantes ne sont pas téléchargées. Le premier moteur est celui de [la 5.45](https://github.com/Delta-Delete/duralascombat/commit/144f3c436088c82af28ca9c73245bb04acf65d3d). Le chronomètre couvre le démarrage du moteur, hors réseau et filtre initial. Pendant la conversion, un défilement de 40 pixels est demandé à chaque rappel de `requestAnimationFrame`. La pause est le plus grand intervalle entre deux rappels, y compris le premier après conversion.

Chaque cellule de temps donne la médiane des trois passages, en millisecondes. Les 48 lectures donnent le même HTML par page dans les corps de messages, après neutralisation du seul paramètre de révision des ressources.

| Page | Fiches | Durée 5.45 | Durée 5.46 | Pause 5.45 | Pause 5.46 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 6081 | 89 | 3 196 | 2 233 | 792 | 450 |
| 5811 | 80 | 2 812 | 2 244 | 2 671 | 2 017 |
| 5995 | 78 | 2 140 | 2 253 | 998 | 946 |
| 7234 | 74 | 1 976 | 2 120 | 752 | 708 |
| 6142 | 72 | 1 647 | 1 878 | 964 | 903 |
| 6799 | 72 | 2 039 | 1 464 | 748 | 533 |
| 7234, page suivante | 72 | 1 857 | 1 681 | 1 169 | 1 119 |
| 7408 | 72 | 2 626 | 2 395 | 811 | 550 |

La pause médiane diminue sur huit pages sur huit. La médiane de ces pauses passe de 888 à 806 ms. Le cas le plus lourd dépasse encore deux secondes. Le navigateur peut reprendre la main entre les messages, mais un long bloc de fiches dans un seul message peut toujours retarder le défilement.

La somme des durées médianes passe de 18,29 à 16,27 s (−11,1 %). Cinq pages gagnent du temps et trois en perdent. La médiane des huit durées passe de 2,09 à 2,18 s. Ces mesures varient avec la charge de la machine. Elles ne prédisent ni le délai réseau ni la durée sur un appareil donné.

## Vérifications avant publication

Les 154 tours du [registre](REGRESSIONS.md) conservent leurs 648 fiches et leurs empreintes. Le rejeu du lanceur sur les 77 pages du contrôle 5.45 donne les mêmes résultats sur les 1 314 occurrences de messages. La [projection sur 2 335 tours](PHASE545.md) est donc inchangée par cette optimisation. Depuis la 5.38, 96 tours supplémentaires affichent un HUD, dont 74 dans le tournoi. Il reste 46 tours sans fiche. La projection exclut Stàralas et les messages antérieurs à 2024.

La vérification locale couvre 3 007 tests, 29 scénarios réversibles sur neuf largeurs et le chargement de 727 portraits. Le test ajouté pour la vitesse reproduit la double lecture sur le moteur précédent.
