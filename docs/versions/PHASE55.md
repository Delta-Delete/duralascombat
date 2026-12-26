# Phase 5.5 · Résistance et temps de lecture

Révision `5.0.0-dev.5.5` après la [phase 5.4](PHASE54.md). Ces mesures concernent des messages synthétiques lus hors ligne. Elles ne prédisent ni le délai réseau ni le temps de rendu sur le téléphone d’un membre.

## Contrôles conservés dans le dépôt

- [Aura barrée](../../src/parser/aura.js) avant, entre et après les valeurs principales. Les trois balises `s`, `strike` et `del` peuvent entourer la ligne, la valeur ou les chiffres. La vitesse d’équipe et le statut du combattant restent indépendants de cette barre. On laisse les enveloppes qui contiennent autre chose intactes.
- [Résistance](../../tests/phase55-resistance.test.mjs) avec 50 camps successifs, 150 acteurs, K.O., invocations, alternance de totaux imposés et automatiques sans séparateur. Un second cas vérifie une liste de 500 capacités et le passage au camp suivant.
- [Contrôles de présentation](../../tests/controles-dom.mjs) avec images BBCode dans les titres, noms, valeurs, capacités et butins. Les portraits et les Lames gardent leurs propres règles.
- L’essai qui compte les recherches sur le message entier permet de repérer une nouvelle relecture globale par combattant, indépendamment de la puissance de la machine.

## Essais complémentaires

Sous Chromium 158, 578 variantes ont été rejouées à 320 et 728 px. Le lot comporte des suppressions de balises ou de texte, des insertions de balises non fermées, des citations, des signatures, des zones ignorées et des doublons protégés. Aucun plantage, écart à la deuxième lecture, défaut de restitution du HTML ou de l’identité des nœuds. Les sept exemples entièrement protégés restent natifs. Chacun rend deux cartes lorsque le duel est répété hors de la zone protégée.

Une matrice indépendante de 198 messages à deux largeurs avec la légende ouverte puis fermée contrôle les textes longs, les images et les notes. Aucun dépassement interne ni chevauchement détecté. Des valeurs volontairement hors format, par exemple une vitesse de plus de 48 caractères, restent dans le message et peuvent encore dépasser.

## Mesures locales

Médiane de cinq passages sur le même navigateur, en millisecondes pour un appel à `enhancePost`. Les valeurs ci-dessous sont des observations, sans seuil de validation en millisecondes. Le moteur vérifie désormais la présence d’une barre ou d’un texte candidat avant de rechercher des indices dans tout le message.

| Message | 5.3 | 5.5 |
| --- | ---: | ---: |
| 20 camps, 60 acteurs | 64,8 | 39,1 |
| 50 camps, 150 acteurs | 165,3 | 109,5 |
| 100 camps, 300 acteurs | 449,4 | 226,8 |
| 50 camps, 150 acteurs et 250 capacités | 558,4 | 404,0 |
| 1 camp, 3 acteurs et 500 capacités | 54,8 | 56,8 |

Des tours extrêmes peuvent encore occuper le navigateur plusieurs dixièmes de seconde. La lecture de la visibilité des éléments est conservée pour respecter le thème du forum.

Le rejeu des 1 465 originaux donne exactement la même empreinte qu’en 5.4. Empreinte du moteur `89a396d7a81fa830ad87421f69c1afbad5a454e8858d67ee0e2117638ed8727f`.
