# HUD 5.31 · Préserver les anciens combats

## Limite de maintenance

La date de référence est celle de la publication de chaque message. Les nouveaux signalements portent en priorité sur les combats actifs et sur les messages du 1er janvier 2024 ou plus récents. Pour les formats plus anciens, conserver les conversions fiables et le texte du forum. Une perte de contenu reste à signaler, quelle que soit la date.

| Situation | Comportement |
| --- | --- |
| Combat correctement converti | Conserver ses cartes, même sur une archive ancienne. |
| Tour antérieur à 2024 avec lecture partielle, combattant non converti ou groupe d’effets non attribué | Annuler les transformations du tour et restituer ses nœuds originaux. |
| Ancien tour complet avec un état inconnu ou un écart de vitesse | Conserver les cartes et leurs avertissements. |
| Date absente, ambiguë ou non reconnue | Conserver la lecture habituelle. Ne pas deviner l’année. |
| Tour à partir de 2024, fiche statistique ou message sans combat | Conserver les règles existantes. |

Le [lecteur de date](../../src/detection/publication.js) lit uniquement le bandeau du message. Il ignore le profil, le texte du joueur, la dernière édition et les autres interventions du sujet. Le retour au texte d’origine est local au navigateur. Aucun message enregistré sur le forum n’est réécrit.

## Sélection des traitements

L’inventaire contient 74 fichiers dans le dossier des archives. Le registre conserve 127 règles sur 394 messages. Le retirer affecterait des combats encore lisibles. Le [lecteur](../../src/core/lecture.js) évite le traitement détaillé des messages sans indice et partage la recherche de l’adresse pendant une seule lecture. Le [registre](../../src/legacy/adresses.js) est réévalué au passage suivant, y compris si un même nœud a été réutilisé.

Sur les 42 appels possibles de [préparation](../../src/legacy/preparation.js), 26 correspondent à des traitements ciblés. Ils restent dans leur ordre d’origine et sont ignorés hors registre. Les 16 autres restent disponibles pour les formats généraux. Le nombre d’appels ne mesure pas directement le temps d’affichage.

## Vérifications

- Les [tests de date](../../tests/archives/publication.test.mjs) couvrent le changement d’année dans un sujet, la présence de dates étrangères au bandeau, les dates invalides et la relecture du même message.
- Les [tests du registre](../../tests/archives/indexation.test.mjs) couvrent la réutilisation d’une adresse pendant une lecture, son remplacement et la reprise après une interruption.
- Sur 32 pages publiques rejouées avec le thème à sept largeurs, 15 conversions incomplètes antérieures à 2024 retrouvent leur texte à l’identique. Les 550 autres messages, dont les 191 datés de 2024 ou plus récents, conservent leur rendu. Les 35 anciens combats correctement convertis gardent 248 cartes. Le contrôle porte sur ces copies publiques.
- Les 974 occurrences des rapports 040 et 041, rejouées sans leur bandeau de publication, conservent les mêmes résultats. Les 1 361 témoins publics antérieurs passent également. Les contrôles avec le thème et le bandeau sont nécessaires pour observer le changement lié à la date.

## Suivi

Consulter le [tableau actif](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) et les [consignes d’audit](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/IDA.md). Les [anciens rapports](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/HISTORIQUE.md) restent accessibles avec leurs preuves et leurs identifiants. Le suivi regroupe les nouveaux cas par cause.
