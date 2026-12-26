# HUD 5.18 à 5.21 · Lecteurs, galeries, tests et moteur

Point de départ de ces quatre lots sur `develop` · [5.17](PHASE517.md). Le lanceur du forum, le mode de diffusion, les sujets, les styles du HUD, les registres et les illustrations restent inchangés.

## Où modifier le code

| Lot | Point d’entrée | Ce qui change |
| --- | --- | --- |
| 5.18 | [Suivi des joueurs](../../suivi-joueurs/suivi.js) et [lecture des fiches](../../sources-fiches.js) | Le suivi utilise les mêmes règles que les aperçus pour les statistiques et les états des capacités. Il conserve son export JSON. On peut interrompre ou relancer une vérification. |
| 5.19 | [Galeries](../../galeries.js) | La recherche, la pagination, le changement de mode et la position de lecture sont communs. Les filtres propres à chaque galerie restent dans sa page. Le changement de mode conserve la fiche visée. |
| 5.20 | [Tests par domaine](../../tests/README.md#choisir-un-domaine) | Les suites sont réparties dans neuf dossiers. Le même inventaire alimente les deux commandes d’archives qui sélectionnaient auparavant 14 et 23 fichiers. |
| 5.21 | [Organisation du moteur](../../src/README.md#comment-fonctionne-le-découpage) | La préparation des archives, la détection, la constitution des groupes et la restauration ont chacune un point d’entrée. L’assemblage refuse les cycles de références entre fichiers. |

## Dépendances

Les valeurs ci-dessous comptent les liens directs entre fichiers JavaScript de `src/`. Le graphe suit les déclarations de noms, y compris dans les portées privées. Il ne décrit pas tous les appels à l’exécution. Voir le [guide des dépendances](../dependances.md).

| Mesure | 5.17 | 5.21 |
| --- | ---: | ---: |
| Fichiers sources du moteur | 82 | 88 |
| Liens entre fichiers | 700 | 647 |
| Dont liens entre dossiers différents | 552 | 512 |
| Paires de fichiers se référant directement l’un à l’autre | 19 | 0 |
| Fichiers participant à au moins un cycle direct ou indirect | 73 | 0 |
| Fichiers utilisés par [core/message.js](../../src/core/message.js) | 24 | 8 |
| Fichiers utilisés par [render/combat.js](../../src/render/combat.js) | 25 | 12 |

## Chargement

Tailles en octets, mesurées avec Node.js 24 et `gzipSync` séparément par ressource. Ces mesures excluent les données, le cache et le temps réseau.

| Ressources | 5.17 bruts | 5.21 bruts | 5.17 gzip | 5.21 gzip |
| --- | ---: | ---: | ---: | ---: |
| Moteur JavaScript | 477 736 | 479 493 | 118 701 | 119 059 |
| HTML et JavaScript propres au suivi des joueurs | 30 934 | 14 685 | 11 694 | 6 026 |

À la première vérification des fiches, le suivi charge à la demande le moteur et le lecteur partagé, soit 126 835 octets supplémentaires en gzip si les deux sont absents du cache. Le suivi peut parcourir l’annuaire sans ces deux scripts. Le moteur du forum reste distribué en un seul fichier.

Le total des trois pages de galeries et de leur script partagé baisse de 2 142 octets bruts. À la première ouverture d’une seule galerie, le HTML et ce script coûtent ensemble entre 724 et 937 octets gzip supplémentaires. Les pages suivantes réutilisent le même script versionné.

Les [originaux historiques](../portraits.md#les-portraits-en-combat) restent accessibles aux anciennes sauvegardes. Le [contrôle des originaux](../../tests/portraits/originaux.test.mjs) couvre les 368 correspondances avec les fichiers WebP et les 27 empreintes disponibles. Il vérifie les fichiers et leurs en-têtes. Chrome contrôle séparément le décodage des images du registre actif.

## Vérifications sur la révision 5.0.0-dev.5.21

- Les trois empreintes du [rejeu privé](../../tests/README.md#corpus-privé) correspondent à la 5.17 sur 1 887 messages, 6 279 cartes, 15 243 lignes de capacités et 662 bandeaux. L’alerte de lecture partielle du duel Azriel contre Zayn et les exclusions connues sont inchangées.
- Les commandes `npm run test:archives` et `npm run test:domaine -- archives` sélectionnent les mêmes 23 fichiers. Les 585 tests correspondants passent.
- Chromium a parcouru les 69 pages des galeries, 958 identités, 260 alias, 62 choix de filtres et 727 portraits. Le simulateur a été exercé sur 14 exemples et 280 contrôles des états.
- Dix pages ont été vérifiées sur onze largeurs de 320 à 1 440 pixels. Six scénarios sur des copies locales du forum avec ses scripts couvrent un duel, une fiche, un sujet ordinaire, le décor de Vahresh et la désactivation du HUD sur un duel et une fiche. La restauration restitue le contenu et les nœuds de statistiques d’origine.

Ces contrôles sont locaux. Une vérification connectée de cette révision sur le forum reste distincte de ces essais et de la [publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md).
