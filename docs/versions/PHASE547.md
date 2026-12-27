# 5.47 · Structure du moteur et fluidité des grands combats

La 5.47 conserve les adresses publiques et le lanceur du forum. Les corrections de contenu et les règles de ciblage conservent le périmètre de la [5.46](PHASE546.md). La [configuration en ligne](https://delta-delete.github.io/duralascombat/config.json) indique la version diffusée.

## Où intervenir

- Pour un modèle réutilisable, suivre le [parcours du message](../../src/README.md#parcours-dun-message). Le lecteur des [duels de capitaines](../../src/formats/capitaines.js) rejoint les autres formats communs. Les homonymes des Nagas sont gérés avec les identités des portraits.
- Pour une exception, consulter le [registre](../../src/legacy/adresses.js), les [préparatifs](../../src/legacy/preparation.js) et les [reprises](../../src/legacy/reprise.js). L’[index des archives](../../src/legacy/index.js) classe les fragments par famille. Modifier l'ordre des inclusions ne change pas la priorité des appels de lecture.
- Pour une erreur de conversion, examiner la [normalisation des listes et séparateurs](../../src/legacy/normalisation.js), puis la [validation du rendu](../../src/diagnostics/validation.js). Le [pilote de conversion](../../src/core/conversion.js) reçoit la cause du refus et déclenche la restauration. Les [tests de conversion](../../tests/rendu/conversion.test.mjs) vérifient la conservation des nœuds, y compris si un second essai corrige le tour refusé.

## Dépendances

Les chiffres proviennent de `npm run --silent source -- --graphe` sur les deux versions. Un lien compte un couple de fichiers distincts. Plusieurs appels entre les deux mêmes fichiers ne comptent qu’une fois. Ces mesures décrivent les références directes entre fragments assemblés.

| Mesure | 5.46 | 5.47 |
| --- | ---: | ---: |
| Liens directs de `core/` vers `legacy/` | 25 | 5 |
| Liens directs de tous les autres dossiers vers `legacy/`, cœur compris | 75 | 49 |
| Fichiers extérieurs qui référencent directement `legacy/` | 23 | 22 |
| Fichiers de `formats/` | 7 | 8 |
| Liens directs de `formats/` vers `legacy/` | 0 | 0 |

L’assemblage refuse désormais les inclusions et références directes des formats communs vers les archives. Hors archives, les 14 accès nécessaires au registre et au ciblage sont limités à leurs identifiants et à leurs 13 fichiers appelants. Les [tests de dépendances](../../tests/assemblage/dependances.test.mjs) vérifient que chaque dérogation est toujours utilisée. Le [guide des dépendances](../dependances.md) explique les limites de l’analyse.

## Revue et publication

Les cinq fichiers entièrement produits par la construction sont désignés comme générés dans [les attributs Git](../../.gitattributes). Les sources restent dans les dossiers indiqués sur la [page d’accueil du dépôt](../../README.md#où-intervenir). Lors de la vérification de `develop` ou d’une demande de fusion, le [contrôle de cache](../../scripts/cache.mjs) compare le filtre, le moteur et la feuille de style à ceux de `main`. Il refuse toute modification de ces fichiers à révision de moteur inchangée. Le suffixe d’une retouche de portraits est ignoré lors de cette comparaison.

## Icônes et défilement

Les [icônes de statistiques](../../styles/statistiques.css) sont déclarées une fois par ressource et appliquées directement aux pseudo-éléments des fiches, protections, équipes et légendes. Les longues URL des images incorporées ne se propagent plus aux descendants sous forme de variables CSS. Les règles générales de légende sont réunies dans [leur feuille](../../styles/legende.css). La feuille compilée passe de 106 715 à 107 367 octets. Les captures comparatives d’une scène comprenant bandeau, fiches, protections et légende sont identiques à 320, 440, 810 et 980 pixels, de même que les propriétés de présentation vérifiées sur 31 éléments par largeur.

La mesure reprend le [protocole de la 5.46](PHASE546.md) avec les deux moteurs relancés en alternance, trois fois chacun sur huit pages publiques. Les temps sont exprimés en millisecondes. La pause correspond au plus grand intervalle entre deux rappels d’animation pendant un défilement simulé. Chaque cellule donne la médiane des trois passages. Sur les 48 rendus, les corps de messages conservent par page une empreinte unique après neutralisation du paramètre de révision.

| Page | Fiches | Durée 5.46 | Durée 5.47 | Pause 5.46 | Pause 5.47 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 6081 | 89 | 2 524 | 1 664 | 706 | 420 |
| 5811 | 80 | 2 994 | 1 414 | 2 774 | 1 263 |
| 5995 | 78 | 1 658 | 817 | 835 | 456 |
| 7234 | 74 | 2 155 | 1 095 | 812 | 505 |
| 6142 | 72 | 1 334 | 654 | 689 | 343 |
| 6799 | 72 | 2 135 | 846 | 791 | 448 |
| 7234, page suivante | 72 | 1 530 | 733 | 1 061 | 460 |
| 7408 | 72 | 1 465 | 1 438 | 404 | 548 |

Sur ces huit pages, la médiane des durées passe de 1 897 à 971 ms et celle des pauses de 802 à 458 ms. Le temps de recalcul des styles diminue sur les huit pages. Un long message peut encore bloquer le défilement pendant plus d’une seconde. Les mesures sont locales, sans téléchargement des portraits distants, et dépendent de la machine.

## Contrôles de la candidate

Le contrôle local valide 3 025 tests sans omission, 30 scénarios réversibles et le chargement des 727 portraits locaux. Les contrôles de largeur vont de 320 à 810 pixels. Les [154 tours de référence](REGRESSIONS.md) conservent leurs 648 fiches. Le rejeu du lanceur sur les 77 pages publiques du contrôle précédent donne des résultats identiques à la 5.46 pour les 1 314 occurrences de messages. Les comparaisons portent sur des captures locales, sans connexion au forum.

## Cinq audits de la 5.47

1. **Assemblage.** Un échec du remplacement du filtre pouvait laisser le nouveau moteur à côté de l’ancien filtre. Les deux destinations sont désormais vérifiées avant écriture. Le [script de construction](../../scripts/build.mjs) revient à l’état précédent si la seconde opération échoue. Quatre [tests de panne](../../tests/assemblage/moteur.test.mjs) couvrent aussi la première installation et la conservation d’une sauvegarde si le retour échoue. En cas d’arrêt brutal, suivre la [procédure de vérification](../../scripts/README.md#construction).
2. **Arborescence.** Après retrait et reconstruction des cinq fichiers générés dans une copie, les 1 595 fichiers suivis restent identiques. Les deux paires d’images de contenu identique ont des chemins encore utilisés.
3. **Mémoire et chargement.** Sur 93 cycles de remplacement, affichage, réapplication et restitution de sept messages, les 4 557 fiches ont été restaurées. Les 19 mesures après collecte comptent chacune 7 404 nœuds et deux écouteurs. Entre les cycles 8 et 93, le tas JavaScript passe de 5,39 à 6,22 Mo. Le code compilé par V8 explique environ 95 % de cette hausse. Aucun cumul de nœuds observé sur cet échantillon. Les six pages ordinaires testées ne chargent pas le moteur.
4. **Rendu et outils.** Les 14 exemples du simulateur conservent leurs 59 fiches à 360 et 1 280 pixels. Les erreurs 404 simulées sur les portraits laissent les valeurs lisibles. Un [scénario permanent](../../tests/controles-dom.mjs) vérifie à 320 pixels les pictogrammes des trois protections, leur légende et les libellés de soin et d’absorption. Les 18 portraits externes restent hors du contrôle local.
5. **Messages du forum.** Un second échantillon de 59 pages contient 1 089 occurrences de messages. Les 1 010 fiches, dont 38 partielles déjà présentes en 5.46, et les 2 030 lignes individuelles sont conservées. Les 1 088 zones protégées restent intactes. La réapplication ne modifie aucune fiche et la restauration restitue les nœuds d’origine. Ces chiffres mesurent la stabilité du rendu. Ils ne valident pas chaque interprétation du texte par le moteur.
