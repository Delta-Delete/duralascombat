# 5.39 · Mesurer la couverture du HUD et conserver les cas corrigés

Cette phase ajoute des outils sur `develop`. Sur le forum, le [moteur 5.38](PHASE538.md), les images, les styles, le lanceur et [la configuration](../../config.json) restent inchangés.

## Combats publics au 27 décembre 2026

Les index de 204 rubriques RP, arène et événements représentent 243 pages. Deux lectures indépendantes des index ont retrouvé les mêmes 1 430 sujets ordinaires et les mêmes 1 755 pages. Chaque sujet a au moins un message depuis 2024. Les annonces, criées, sujets importants, sections privées et Stàralas sont hors du périmètre principal.

Les 1 755 pages vérifiées contiennent 22 004 messages distincts, dont 20 051 publiés depuis le 1er janvier 2024 inclus. Le HUD exclut 15 pages de la zone d’initiation, soit 143 messages récents. Il reste 19 908 messages récents dans le périmètre d’activation. Dans les autres rubriques, la mesure porte sur 21 861 messages uniques, après regroupement de 186 identifiants répétés par la pagination. Les 1 953 messages antérieurs à 2024 de ces pages sont écartés du calcul.

**2 193 tours sur 2 335 affichent au moins une fiche.** Parmi les 2 335 tours repérés, 2 046 n’ont ni alerte de lecture ni marqueur de vitalité isolé. Le premier taux mesure la présence du HUD. Le second fournit un indicateur plus strict pour choisir les relectures. Il reste nécessaire de contrôler les effets et les valeurs sur le texte original.

| Année | Tours | Sujets | Sans alerte | Alerte | PV à vérifier | Natifs | Avec fiche (%) | Sans alerte (%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2024 | 703 | 278 | 566 | 36 | 9 | 92 | 86,9 % | 80,5 % |
| 2025 | 846 | 314 | 754 | 64 | 3 | 25 | 97,0 % | 89,1 % |
| 2026 | 786 | 250 | 726 | 26 | 9 | 25 | 96,8 % | 92,4 % |
| Ensemble | 2 335 | 803 | 2 046 | 126 | 21 | 142 | 93,9 % | 87,6 % |

Un sujet peut apparaître plusieurs années. Un tour désigne ici un message distinct. Une alerte de lecture couvre une conversion partielle ou une balise invalide. Les PV à vérifier sont des marqueurs de vitalité restés hors des fiches, des bandeaux et du butin, sans autre alerte. Les messages natifs conservent leur présentation initiale. Un état non renseigné est suivi séparément sur 400 tours et peut coexister avec n’importe quelle catégorie de lecture.

## Un format commun à 74 tours

Dans le Tournoi des Petits Peuples de 2024, 74 tours de 27 sujets utilisent deux fiches, un séparateur « VERSUS » et un libellé « Dé utilisé » pour chaque adversaire. Les 74 sont natifs. Ils représentent 52,1 % des tours structurés sans HUD. Avant de créer une règle, confirmer que le HUD est souhaité sur ce tournoi. Tester ensemble le nom du dé, le début de tour et les deux fiches. Préserver les états intermédiaires placés sous spoiler.

## Limites du comptage

Le [repérage](../../scripts/cartographie.mjs) précède le lancement du HUD. Il recherche plusieurs valeurs de vitalité avec vitesse et dégâts, ou un titre ou séparateur de combat accompagné de statistiques. Les citations, codes, signatures, spoilers et mises en page personnalisées sont écartés. Le contrôle utilise la date du bandeau de publication de chaque message. Tout rappel contradictoire est isolé.

La file de 672 indices faibles contient aussi des fins de combat et des fiches isolées. La relecture a identifié au moins 67 autres publications de combat hors format, dont 11 dans cette file. Elles restent séparées du taux. Des récits sans balisage ou des contenus repliés peuvent encore échapper à la détection. Les cas protégés doivent garder leur présentation.

La relecture a écarté les faux positifs suivants, qui restent visibles dans les totaux bruts.

| Sujet | Message | Date | Motif |
| ---: | ---: | --- | --- |
| 6615 | 154788 | 2025-10-19 | Formulaire et consignes de création d’une créature. |
| 6615 | 154904 | 2025-10-23 | Proposition de créature pour Halloween. |
| 6689 | 156869 | 2025-12-26 | Proposition de créature pour le calendrier de Noël. |

Le contrôle dans Chromium a conservé le chemin, les titres et le corps de chaque page anonyme. Les scripts du forum et le réseau étaient désactivés. Une première simulation sans titre perdait les six tours du Cerf royal. Les titres ont été rétablis avant de reprendre la mesure complète. Les 51 références de la 5.38 donnent les mêmes nombres de fiches et de lignes que lors du contrôle de publication. Les trois tours de la Fée présentent une balise invalide connue, avec valeurs et effets préservés en session membre.

## Reproduire sur des captures locales

Après `npm ci --ignore-scripts`, conserver les deux dossiers hors du dépôt. Les [numéros des rubriques](../../tests/fixtures/rubriques.json) délimitent l’inventaire. Les index anonymes portent des noms comme `3.html` ou `229p50.html`. Les pages de sujets portent des noms comme `5912.html` ou `6118p25.html`. Ne pas remplacer un fichier manquant par une page de connexion.

```sh
node scripts/build.mjs --check
node scripts/perimetre.mjs ../rubriques > ../index.json
node scripts/cartographie.mjs ../captures ../index.json > ../mesure-brute.json
node scripts/cartographie.mjs ../captures ../index.json ../relecture.json > ../mesure-relue.json
```

Le [lecteur d’index](../../scripts/perimetre.mjs) contrôle la rubrique, la pagination, les dates et le nombre de réponses. La commande de cartographie rejoue le moteur dans jsdom hors ligne. Pour un petit lot de pages, omettre l’index. Avec un index, consulter `inventory.missing` et les conflits avant de tirer une conclusion. Sans relecture, le fichier contient les détections brutes. Le dernier argument facultatif est un tableau JSON de décisions motivées, une par ligne du tableau ci-dessus, avec `topic` et `post` numériques, `date` au format AAAA-MM-JJ et `note` en texte. Toute décision doit correspondre à un message daté de la mesure. Aucun corps de message n’est exporté.

## Priorités de maintenance

Le [classement des exceptions](FAMILLES.md) couvre 135 règles et 452 adresses, toutes années confondues. L’inventaire public retrouve 176 de ces adresses depuis 2024, dans 57 sujets. Les 115 retraits expérimentaux sur les trois lots historiques ont changé 102 rendus. Les 13 autres essais concernent des règles qui protègent encore des variantes. Aucune règle n’a été retirée. Les capacités après une barre oblique, les jauges d’apprivoisement et les listes ouvertes sont les premières formes à étudier.

Le [suivi des régressions](REGRESSIONS.md) démarre avec 51 témoins publics vérifiés. Au premier contrôle après clôture des six dossiers de la 5.38, sept autres dossiers publics fournissaient 20 tours sur neuf pages, dont dix sans HUD. Le dossier réservé restait à part. Le relevé [suivant](https://github.com/Delta-Delete/duralascombat/blob/ef84c848f8fc4af61e510400b5e9045f99e9267d/SUIVI.md) ajoute trois tours des Strygettes. Le collecteur retrouve ces 23 tours sans modifier les références des six dossiers déjà validés. Les résultats actuels restent des observations à examiner.
