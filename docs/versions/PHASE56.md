# Bilan des phases 5.4 à 5.6

La version `5.0.0-dev.5.6` reste sur `develop` pour relecture. Le forum reste en V4.20. Le lanceur Forumactif et les données de portraits sont inchangés.

## Ce qui change depuis la phase 5.3

- La [phase 5.4](PHASE54.md) récupère une carte d’invocation et 18 lignes sur cinq fiches. Elle corrige les débordements des encarts au survol et des illustrations. La [revue des exceptions](REVUE54.md) retire une règle devenue inutile. Il reste 27 règles pour 99 adresses distinctes, sans nouveau sujet ciblé.
- La [phase 5.5](PHASE55.md) traite les auras barrées et les grandes images BBCode. Elle réduit le temps de lecture des grands combats. Sur l’essai à 300 acteurs, la médiane locale passe de 449 à 227 ms. Les très grands tours peuvent encore occuper le navigateur plusieurs dixièmes de seconde.
- La phase 5.6 réintègre dans les cartes 166 capacités et 50 notes associées auparavant hors des listes du HUD. Sur 11 autres messages, les lignes vides ne portent plus de faux pictogramme d’activation ou de protection. Au total, les trois phases modifient 84 messages, ajoutent une carte et regroupent 234 lignes de plus. Aucune carte antérieure n’a disparu.

## Lecture des capacités en 5.6

| Structure retrouvée | Messages | Lignes reprises |
| --- | ---: | ---: |
| [Italiques et listes interrompues](../../src/abilities/reprises.js), variantes d’action et suites | 28 | 54 |
| [Puces mal fermées](../../src/abilities/puces.js) pour Oracle naturel et Organisme hors du commun | 15 | 28 |
| [Anciennes listes étoilées](../../src/abilities/tours.js), choix, sorts et détails par tour | 17 | 116 |
| [Capacités barrées](../../src/abilities/retraits.js) détachées du reste de la liste | 2 | 6 |
| [Conteneurs séparés](../../tests/capacites/conteneurs.test.mjs) sur quatre fiches de Glima et deux tours de Castielle | 6 | 12 |
| **Total** | **68** | **216** |

Pour 102 des 166 capacités réintégrées, le message ne détermine pas l’état. Le lecteur conserve l’indication d’état inconnu. Les notes ne reçoivent aucun état. Les [marqueurs vides](../../tests/capacites/remplissage.test.mjs) conservent leur texte. Pour un [nom numéroté du bestiaire](../../src/portraits/homonymes.js) suivi de deux-points, une correspondance exacte et sans ambiguïté avec une image disponible est nécessaire. Aucun portrait n’est inventé.

## Rejeu des originaux hors ligne

Les 1 465 messages du corpus AUD-003 et les 22 duels complémentaires AUD-005 sont vérifiés séparément. La colonne « Avec cartes » compte les messages contenant au moins une carte. Les lignes incluent les notes et 11 marqueurs vides.

| Lot | Messages | Avec cartes | Cartes | Lignes |
| --- | ---: | ---: | ---: | ---: |
| Combats AUD-003 | 1 383 | 1 373 | 4 833 | 12 006 |
| Fiches AUD-003 | 82 | 72 | 134 | 481 |
| Duels AUD-005 | 22 | 22 | 72 | 132 |
| **Total** | **1 487** | **1 467** | **5 039** | **12 619** |

Les 20 messages sans carte ont été examinés. Dix en contexte de combat contiennent des citations, des zones masquées, un récit sans triplet ou une présentation personnalisée. Les dix autres sont en section de fiches et comprennent notamment des inventaires, des listes et des consignes. Aucune alerte de conversion partielle ne subsiste. Les [140 messages repris en phase 5.3](PHASE53.md) conservent leurs 852 cartes, 1 962 lignes et 65 bandeaux.

Le [rejeu privé](../../scripts/rejeu.mjs) contrôle désormais l’identité des liens et images, leur adresse et le HTML des zones protégées pendant l’affichage. Il contrôle ensuite la réapplication et la restitution du contenu initial. Le [contrôle de référence](../../scripts/corpus.mjs) distingue les conversions partielles sur les fiches et dans les combats. Les [instructions de test](../../tests/README.md) séparent les témoins publics et les originaux conservés hors du dépôt.

### Contrôles complémentaires hors de la CI publique

- Le lanceur rejoué sur 649 pages reconstituées d’AUD-003 active 643 pages en un seul passage chacune. Les 3 242 zones protégées restent intactes et les 649 pages sont restaurées.
- Sur les deux lots, la position des 12 608 lignes non vides a été vérifiée par rapport aux limites des 5 039 combattants dans le texte source. Ce contrôle vérifie l’ordre et le rattachement au bloc source. Il ne permet pas de déduire une intention que l’arbitre n’a pas précisée.
- Les 585 vitesses publiées sont conservées. Pour 18 comparaisons internes dont le périmètre change, sept restent sans total calculable, cinq donnent le total publié et six diffèrent. Les règles particulières des équipes complexes ne sont pas déduites d’une addition brute.
- Dans Chromium, aucun débordement interne de carte relevé à 320 et 728 px. Sur 87 liens testés, les 87 répondent au clic pendant le rendu et après restauration.

## Limites à connaître avant diffusion

- Le corpus compte 537 avertissements « État non renseigné » et six avertissements de doublon. Le lecteur laisse le [total de 600](https://www.lemondededuralas.org/t5228-rencontre-fortuite-dans-les-bois-pw-melhyndiltermine#131212) écrit par l’arbitre malgré une somme de 603. Il laisse [cinq capacités sans attribution explicite](https://www.lemondededuralas.org/t5578-auto-duel-carmina-von-darken-vs-cyrus#135401) groupées à leur emplacement.
- À 320 px, huit signatures et un extrait de code dépassent déjà dans les originaux. Ces zones restent intactes.
- Sur 113 adresses historiques, 98 sont couvertes par des originaux et 15 uniquement par des exemples synthétiques. Le rejeu hors ligne ne couvre ni les sujets privés ni toutes les interactions du thème en ligne.

## Empreintes SHA-256

- Moteur assemblé — `60c20f76758db3b8d0e4670898159e3f5b5cb3f3135c72a1d8aeea861c7cffb1`
- Rendus AUD-003 — `580af1e045478c175cf74cc59433ef00af4cd66282b1cd203d66adc961ec0202`
