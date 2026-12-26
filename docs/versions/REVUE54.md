# Phase 5.4 · Revue des exceptions

La [référence 4.20](../../tests/fixtures/exceptions-4.20.json) reste inchangée. Sur 113 messages dans 43 sujets, 14 sont reconnus par leur structure et 99 conservent au moins une règle liée à leur adresse. Le [registre](../../src/legacy/adresses.js) passe de **116 à 113 associations** et de **28 à 27 règles**.

## Une règle retirée

Sur les trois tours de renforts du sujet 4212, la règle `diablotins` dégage les fiches imbriquées. Le [lecteur des capacités](../../src/abilities/lecture.js) peut ensuite reconnaître une rubrique vide devant le [triplet complet](../../src/legacy/captures.js) de la fiche suivante. L’ancienne dérogation `finAvantFiche` acceptait un nom et des PV seuls. Elle a été retirée. Si les statistiques suivantes sont incomplètes, le passage ambigu reste dans le message et une alerte signale la fiche non convertie.

Les [témoins des renforts](../../tests/archives/renforts.test.mjs) conservent les essais des puces imbriquées et ajoutent le cas complet et le cas incomplet sur les trois adresses, un autre message et un autre sujet. Le [test d’inventaire](../../tests/archives/exceptions.test.mjs) vérifie chaque association restante, leur somme et l’absence de la règle retirée.

## Contrôle des originaux

Le corpus AUD-003 fournit **98 originaux dans 35 sujets**, dont 86 à adresse ciblée et 12 reconnus par leur forme. Les 15 autres messages, dont 13 ciblés, restent couverts par des témoins synthétiques. Les rapports complémentaires ne contiennent pas le HTML de ces 15 messages.

En partant du [moteur 5.3](PHASE53.md), chaque association disponible a été désactivée séparément en mémoire. Les 16 adresses cumulant des règles ont aussi été rejouées sans aucune de leurs règles. Le tableau classe les 103 essais individuels selon la première différence constatée.

| Effet du retrait | Associations |
| --- | ---: |
| Nombre de fiches différent | 64 |
| Même nombre, alertes différentes | 18 |
| Autre différence de rendu HTML | 7 |
| HTML et résultats des comparaisons de vitesse identiques | 14 |

Sur les 14 retraits sans effet apparent, trois correspondent à la règle supprimée. Les onze autres font échouer onze tests de variantes prises en charge. Ces associations sont donc conservées pour les [bonus Dartiques](../../tests/archives/bonus-colores.test.mjs) (3), le [dernier lecteur](../../tests/archives/dernier-lecteur.test.mjs) (7) et les [Rejetons répartis sur quatre puces](../../tests/archives/renforts.test.mjs) (1).

À révision et portraits constants, le retrait de la seule règle obsolète conserve le HTML des 98 originaux, leurs 509 fiches et les résultats des 29 comparaisons de vitesse. Les 196 essais avec un autre sujet ou un autre identifiant de message reproduisent chacun le résultat sans les règles ciblées. Chaque rejeu contrôle aussi le second passage et la restauration des nœuds. Ces mesures locales portent sur le DOM, sans comparaison graphique.
