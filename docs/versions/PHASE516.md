# HUD 5.13 à 5.16 · Architecture et dix audits

La [5.12](https://github.com/Delta-Delete/duralascombat/commit/8d1bfe2081bce33f35e13a187af91616e8a37217) sert de référence. La candidate `5.0.0-dev.5.16` conserve le lanceur, les adresses publiques, les données, les cadrages et la liste des sujets. La branche de travail est `develop`. La diffusion du forum reste en 4.20 au moment du bilan.

## Où modifier quoi

| Lot | Sources | Résultat |
| --- | --- | --- |
| [5.13](https://github.com/Delta-Delete/duralascombat/commit/2a1a26b5d2a1cc02ecf10f29e783cc980a46e566) | [Styles](../../styles/README.md) et [ressources](../../assets/) | 11 feuilles par composant, petits pictogrammes intégrés et décor de Vahresh chargé uniquement sur ses cartes. |
| [5.14](https://github.com/Delta-Delete/duralascombat/commit/0cff9ef2231bec92a3d86710e1e9e83b4ffab27b) | [Guides par usage](../README.md) et [index des tests](../../tests/README.md#choisir-un-domaine) | Les 16 anciens bilans passent dans ce dossier. Neuf domaines de tests permettent de cibler une modification sans renommer les fichiers historiques. |
| [5.15](https://github.com/Delta-Delete/duralascombat/commit/9e9a349519970a091016954e7a140ec28f132513) | [Éditeur et maintenance](../../outils/README.md) | Deux gabarits, deux feuilles de style, 24 fragments JavaScript et huit jeux de données. Le navigateur conserve les pages et les replis locaux précédents. |
| 5.16 | [Moteur](../../src/README.md) et [dépendances](../dependances.md) | 82 sources assemblées. Les règles communes de titres, de vitalité et d’archives ont des fichiers dédiés. Seul le pilote dépend directement du préfiltre, contre 14 fichiers auparavant. |

Les fichiers `hud.js`, `hud.css`, `editeur/index.html` et `maintenance/index.html` restent versionnés. Ils sont générés par `npm run build`. Une divergence entre les sources et ces fichiers est signalée par `npm run check`. Le nouveau contrôle de portée s’exécute pendant la construction. Le navigateur n’a aucune bibliothèque de plus à charger.

## Poids mesuré

Les chiffres ci-dessous correspondent aux octets obtenus avec `gzipSync` de Node.js 24, appliqué séparément à chaque fichier. Ils simulent un premier chargement sans cache. La compression du serveur, les portraits des combattants, la configuration, les en-têtes HTTP et les délais réseau ne sont pas inclus.

| Ressource | 5.12 | 5.16 |
| --- | ---: | ---: |
| Moteur JavaScript | 143 323 | 143 756 |
| Feuille de style | 378 468 | 68 150 |
| Registre des portraits | 32 736 | 32 736 |
| **Total sans Vahresh** | **554 527** | **244 642** |

Le gain estimé sur ces trois ressources est de **309 885 octets, soit 55,9 %**. La feuille brute passe de 549 086 à 124 253 octets. Sur un combat avec Vahresh, son décor fait l’objet d’une requête supplémentaire. La référence du fichier change avec son contenu. Conserver le dossier `assets/` dans une copie locale du site.

## Les dix audits de la candidate

| N° | Vérification | Résultat |
| ---: | --- | --- |
| 1 | Construction et navigation | Réinstallation des dépendances de développement, reconstruction, contrôle des liens locaux, des neuf domaines de tests et des commandes de consultation par ligne et par source. Les références inconnues et les écritures sur les noms globaux sont refusées. |
| 2 | Décor et chargement | Comparaison des captures de la 5.12 et de la 5.16 avec Vahresh puis Holith à huit largeurs, de 320 à 920 px. Les 16 paires sont identiques. Une requête de décor avec Vahresh, zéro sans lui. Une panne du décor laisse les cartes lisibles. Vérification du chemin sur le forum, en sous-dossier et hors ligne. |
| 3 | Archives et restauration | Les trois empreintes de rendu de la 5.12 sont inchangées. Les contrôles portent aussi sur les zones protégées, les identités des nœuds, le deuxième passage et le retour à l’original. |
| 4 | Capacités et lecture | 1 908 contrôles sur 108 messages synthétiques sans écart. Dix-neuf cas de marqueurs en navigateur, y compris les éléments masqués et les liens imbriqués. |
| 5 | Vitalité et vitesses | 456 contrôles sans écart. Les 662 bandeaux conservent les valeurs des juges. Les copies en automatique conservent les mêmes résultats. |
| 6 | Thème du forum | Sur une copie publique du duel d’Holith et une page de quinze messages réinsérés dans le thème, 29 cartes et 13 portraits à dix largeurs de 320 à 3 440 px. Aucune largeur de page supplémentaire. Les 26 scénarios sur neuf largeurs de colonne passent aussi. |
| 7 | Galeries | 69 pages, 958 identités, 727 images décodées, 260 alias et 62 filtres. Les 231 entrées sans illustration restent distinctes des pannes. Les 21 cas de ressources indisponibles passent. |
| 8 | Simulateur et portraits | 14 exemples, 59 cartes, 280 combinaisons de largeur et de mode. Collage, annulation et six reprises après panne vérifiés. Les 27 contrôles du médaillon de tournoi passent. |
| 9 | Éditeur | Cadrage, opacité, stockage de secours, quota, deux onglets, import et export JSON et ZIP, 16 combinaisons de lots et 28 plans de publication simulés. Aucune écriture externe. |
| 10 | Maintenance et installation | Pagination sans doublon, interruptions, expiration, reprise et liens vers l’atelier. Les 24 combinaisons de modes, de sujets et de paramètres du lanceur passent. Les deux pages générées du staff sont identiques à la 5.12 après neutralisation des seules révisions de cache. |

La suite du dépôt compte **1 991 tests**, dont les cas de régression des quatre lots. Les sondes complémentaires et les parcours du navigateur recoupent certains tests. Leurs volumes ne s’additionnent pas.

| Lot privé | Messages | Avec cartes | Cartes | Lignes | Bandeaux |
| --- | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 1 445 | 4 969 | 12 487 | 576 |
| AUD-006 | 221 | 214 | 737 | 1 488 | 32 |
| AUD-008 | 201 | 196 | 573 | 1 268 | 54 |
| **Total** | **1 887** | **1 855** | **6 279** | **15 243** | **662** |

## Reproduire et décider

Depuis un clone avec Node.js 24, exécuter `npm ci --ignore-scripts`, puis `npm run build`, `git diff --exit-code` et `npm run check`. Pour examiner les dépendances, utiliser `npm run source -- --uses legacy/couleurs.js`. Pour une sélection rapide, lancer `npm run test:domaine -- assemblage staff`. Les [trois lots privés](../../tests/README.md#corpus-privé) et les copies du thème restent hors du dépôt.

Empreinte SHA-256 du moteur testé `6e3746533100e3a23903b4a2d7aa077932a95993f2eb5abd5cdc4533036a71da`. Empreinte de la feuille `0da892abc10a1f4c4f5b3cc41aa4cc4a1cc95f0435f980ef0de5c2dbdadfac99`.

Les [limites de la 5.12](PHASE512.md#points-conservés-et-reprise) restent visibles. Le duel Azriel contre Zayn conserve une alerte de lecture partielle et quatre tours ambigus restent dans leur présentation d’origine. Les essais privés utilisent Chromium 158, sans scripts tiers du forum ni session de membre. Une vérification connectée avec les autres scripts reste à faire. La [diffusion](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md) reste une décision distincte du propriétaire.
