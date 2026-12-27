# 5.40 · Tournoi des Petits Peuples

La [cartographie 5.39](PHASE539.md) repérait 142 tours structurés sans HUD. Parmi eux, 74 tours de 27 sujets suivaient le même format de tournoi en 2024. Cela représente 52,1 % des tours sans HUD et 3,2 % des 2 335 tours structurés du périmètre.

## Lecture du duel

Le [lecteur](../../src/formats/tournoi.js) vérifie le titre de la manche, la consigne de début du tour et deux fiches complètes séparées par « VERSUS ». Chaque fiche contient une illustration centrée, un nom, les trois statistiques et le dé. Le lecteur valide les deux côtés avant de modifier l’affichage. Il ne contient aucun numéro de sujet ou de message.

Le nom provient de la fiche. Dans 11 tours, le titre emploie une autre forme. Le HUD conserve le titre, les mentions du juge et les passages narratifs. Il reprend chaque image d’origine en médaillon, sans chercher de personnage actuel par pseudonyme. Le dé reste visible sous les statistiques de son propriétaire, hors des pouvoirs. Le HUD affiche les calculs, les arrondis, les valeurs barrées et les pertes séparées tels que le juge les a écrits.

## Contrôles sur captures anonymes

- Le [registre de régression](REGRESSIONS.md) passe de 51 à 125 tours. Les 51 empreintes de rendu précédentes restent identiques. Les 74 nouveaux témoins produisent 148 fiches, sans capacité, retrait, K.O. ou alerte ajoutés.
- Sur 39 pages complètes, le rejeu comparatif couvre 632 messages distincts. Seuls les 74 tours changent. Parmi les 558 voisins inchangés, 128 contiennent aussi « Dé utilisé » dans 97 bilans sous spoiler, 28 inscriptions et trois autres messages.
- Dans Chromium, les 30 pages de référence et les quatre pages supplémentaires de pagination contiennent 81 occurrences des 74 tours. Les sept rappels ne comptent qu’une fois. Le contrôle vérifie la seconde lecture et la restauration des nœuds d’origine.
- Les [tests du format](../../tests/archives/tournoi.test.mjs) couvrent aussi les duels incomplets, les libellés ambigus, les valeurs masquées, les zones protégées et la limite du 1er janvier 2024.

## Effet sur le périmètre public du 27 décembre 2026

Les 1 755 pages de la cartographie ont été filtrées par titre, séparateur et libellé de dé. La projection ci-dessous réutilise les mesures initiales hors des 37 pages candidates rejouées avec le nouveau moteur. Elle porte sur les mêmes captures et les mêmes exclusions que la 5.39.

| Mesure | Avant | Avec la 5.40 |
| --- | ---: | ---: |
| Tours avec au moins une fiche | 2 193 (93,9 %) | 2 267 (97,1 %) |
| Dont tours sans alerte de lecture ni PV isolés | 2 046 (87,6 %) | 2 120 (90,8 %) |
| Tours avec une alerte de lecture | 126 | 126 |
| Tours avec des PV à relire sans autre alerte | 21 | 21 |
| Tours sans HUD | 142 | 68 |

Les 68 tours sans HUD concernent 29 sujets, avec 18 tours en 2024, 25 en 2025 et 25 en 2026. Un tour laissé dans sa présentation d’origine peut correspondre à un choix de l’arbitre ou à un message incomplet. Ce total ne mesure donc pas le nombre de défauts du moteur.
