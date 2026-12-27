# Phase 5.10 · Lecture des anciens combats

La révision `5.0.0-dev.5.10` reste sur `develop` pour relecture. Le forum garde la V4.20. Le lanceur, le thème et le registre de portraits n’ont pas changé.

## Bilan des 128 messages examinés

| Problème en 5.9 | Résultat en 5.10 |
| --- | --- |
| 2 duels sans la carte de Rabclaw | Les deux duels affichent les deux adversaires. Rabclaw a 100 puis 33 PV. Lonann a 109 puis 90 PV. |
| 92 messages avec lecture partielle | 91 alertes résolues. Une reste visible sur le duel Azriel contre Zayn. |
| 34 messages entièrement au format du forum à examiner | 30 passent au HUD. Quatre conservent leur mise en page initiale. |

Les 123 messages modifiés apportent 141 cartes, 428 lignes et trois bandeaux supplémentaires. Ces nombres comptent les occurrences. Un personnage qui intervient dans plusieurs tours peut apparaître plusieurs fois.

## Règles de lecture

- Pour un [duel avec nom sans classe](../../src/legacy/acteurs.js) et anciens libellés soulignés, le lecteur vérifie les deux noms et leur ordre dans le titre, le séparateur et la fiche adverse complète. Le butin reste en dehors des statistiques.
- Dans les [archives en couleur](../../src/legacy/couleurs.js), une faute telle que « Vitese » ou « Dégats » exige une valeur de la couleur ou de la classe attendue. Un modèle de code présent dans le message empêche cette tolérance. Les deux orthographes sont également prévues dans la [détection du forum](../../src/detection/candidat.js).
- Les [anciens duels](../../src/legacy/duels-alternatifs.js) peuvent inverser vitesse et dégâts. Quand la classe vitesse a été recopiée sur les dégâts, les libellés, les deux adversaires et leur ordre dans le titre doivent tous concorder. Seule la vitesse contribue à la somme. La restauration rend les classes du message à l’identique.
- Les [puces anciennes](../../src/abilities/anciennes.js) gardent les effets, les pictogrammes et les volets du forum. Une correction barrée à l’intérieur d’une phrase ne suffit pas à déclarer la capacité utilisée. Un état non documenté reste signalé. Les balises littérales `[break]` ne créent aucun état.
- La [reprise des tours](../../src/formats/tours.js) vérifie les limites des listes, les retraits, les auras et les invocations. Une image rémanente liée à une capacité de Mirage garde ses propres PV sans recevoir de vitesse fictive.

Ces règles ne dépendent d’aucun nouveau numéro de sujet ou de message. Les identifiants de contrôle figurent uniquement dans le [rejeu des tests](../../scripts/corpus.mjs).

## Ce qui reste au format d’origine

Dans le [duel Azriel contre Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), le navigateur rattache des invocations et le changement de camp à la puce du deck. Les cinq cartes sont présentes. Les effets dont le propriétaire est incertain restent dans le message avec l’alerte « Lecture partielle ».

Quatre messages restent entièrement natifs. [Un tour](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#143060) mêle des PV négatifs, trois volets de calcul et un K.O. en prose. [Deux messages](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88601) regroupent plusieurs tours et invocations dans des listes de decks mal refermées. [Le quatrième](https://www.lemondededuralas.org/t3493-pnj-thauthaudarmafur-vs-eldarian#99081) présente onze valeurs de vitalité, une séparation mal orthographiée et un total écrit « trop ». Le HUD ne déduit ni les équipes ni le total de ces indices.

Les 28 autres messages sans carte gardent le comportement antérieur. Ils incluent les [20 exclusions du lot principal](PHASE56.md), les sept cas du premier complément et une proposition de correction dans un spoiler. Une absence de carte ne signifie donc pas toujours un combat manqué.

## Contrôles sur copies

| Lot | Messages | Avec au moins une carte | Cartes | Lignes | Bandeaux | Lectures partielles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 1 445 | 4 969 | 12 487 | 576 | 0 |
| AUD-006 | 221 | 214 | 737 | 1 488 | 32 | 0 |
| AUD-008 | 201 | 196 | 573 | 1 268 | 54 | 1 |
| **Total** | **1 887** | **1 855** | **6 279** | **15 243** | **662** | **1** |

Le [rejeu privé](../../tests/README.md#corpus-privé) contrôle chaque ancienne carte à sa position après insertion des nouvelles. Les empreintes couvrent le résultat complet, y compris les ajouts. La comparaison porte aussi sur le pilote avec navigation, la conservation des liens, images et zones protégées, le deuxième passage et le retour aux nœuds initiaux. Les originaux ne sont pas déposés sur GitHub.

Les 662 bandeaux gardent leur valeur publiée. En remplaçant les valeurs simples par `auto` sur des copies, 382 sommes peuvent être affichées. 276 restent en attente quand les modificateurs, la composition de l’équipe, les retraits ou la vitalité ne permettent pas de trancher. Les trois bandeaux de fiches ne demandent aucun calcul et une correction barrée garde son contenu riche.

Par exemple, au [troisième tour du duel Azriel contre Dilon](https://www.lemondededuralas.org/t3338-duel-azriel-dilon#95153), le juge a saisi 1 280. La carte affiche toujours 1 280. Sur la copie en mode automatique, Azriel apporte 920 et les six sous-fifres apportent chacun 120. Le Valet des Lames est mort. La somme calculée est donc 1 640. Cet écart ne permet pas de déduire la décision du juge.

Le contrôle visuel automatisé examine les cartes, noms et statistiques à neuf largeurs de 320 à 810 px sous Chromium. Sur les copies testées, aucun de ces éléments ne déborde de la carte. Cet essai ne reproduit pas tout le thème du forum. Le comptage des lectures partielles est distinct des indications « État non renseigné » et des alertes sur les valeurs des juges.

## Suite

Revoir l’activation sur « Hors combat », le portrait de tournoi quand les deux images échouent et la version par défaut à l’installation. Les cinq audits et une vérification privée du thème restent prévus avant la décision de diffusion. Le suivi reste en pause.
