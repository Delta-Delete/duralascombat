# Dùralas · HUD de combat

Le HUD lit les fiches dans les messages de combat. Les arbitres gardent le HTML habituel. Le navigateur associe chaque nom à son portrait et applique la présentation à la lecture. Aucun CSS supplémentaire à mettre dans les messages.

[Démo](https://delta-delete.github.io/duralascombat/) · [Simulateur](https://delta-delete.github.io/duralascombat/simulateur/) · [Tous les outils](docs/README.md#les-adresses-à-distinguer)

## Utiliser le HUD

| Besoin | Guide | Outil en ligne |
| --- | --- | --- |
| Préparer un combat ou vérifier une vitesse | [Messages, capacités et équipes](docs/combats.md) | [Simulateur](https://delta-delete.github.io/duralascombat/simulateur/) |
| Ajouter un portrait ou ajuster le cadrage | [Atelier et publication](docs/portraits.md) | [Éditeur](https://delta-delete.github.io/duralascombat/editeur/) |
| Repérer les changements de fiches | [Vérifier le registre](docs/portraits.md#vérifier-le-registre) | [Maintenance](https://delta-delete.github.io/duralascombat/maintenance/) |
| Installer le lanceur ou suspendre le HUD | [Administration du forum](docs/installation.md) | [Installation](https://delta-delete.github.io/duralascombat/installation/) |

Pour voir le message d’origine sur un sujet, ajouter `?hud=off` à son adresse, ou `&hud=off` si elle comporte déjà un paramètre.

## Développer et vérifier

Le travail en cours est sur `develop`. Comparer la [configuration de cette branche](config.json) à la [configuration servie au forum](https://delta-delete.github.io/duralascombat/config.json). Les liens publics ouvrent la version publiée depuis `gh-pages`.

Avec Node.js 24, depuis la racine du dépôt, vérifier le clone avant de modifier les [sources du moteur](src/README.md).

```sh
npm ci --ignore-scripts
npm run check
```

Le [guide des scripts](scripts/README.md) relie chaque commande à ses sources et aux fichiers produits. Après modification, lancer `npm run build` puis vérifier les [tests par domaine](tests/README.md#choisir-un-domaine), la suite complète et le [corpus privé](tests/README.md#corpus-privé). Les fichiers `hud.js`, `moteur.js` et `hud.css` sont générés depuis les [sources du moteur](src/README.md) et les [styles](styles/README.md). Les pages de [l’éditeur et de la maintenance](outils/README.md) sont également générées. Les portraits et les aperçus ont des registres distincts dans [data/](data/).

[Grands combats en 5.46](docs/versions/PHASE546.md) · [Diagnostic et chargement en 5.45](docs/versions/PHASE545.md) · [Tournoi des Petits Peuples en 5.40](docs/versions/PHASE540.md) · [Cartographie en 5.39](docs/versions/PHASE539.md) · [Six reprises de combats en 5.38](docs/versions/PHASE538.md) · [Gealbhan, Korbal et code copiable en 5.37](docs/versions/PHASE537.md) · [Contrôles en arène en 5.36](docs/versions/PHASE536.md) · [Listes imbriquées et récits en 5.35](docs/versions/PHASE535.md) · [Arène, Mirages et capture en 5.34](docs/versions/PHASE534.md) · [Sept corrections en 5.33](docs/versions/PHASE533.md) · [Combats récents en 5.32](docs/versions/PHASE532.md) · [Archives et suivi en 5.31](docs/versions/PHASE531.md) · [Rapports 040 et 041 en 5.30](docs/versions/PHASE530.md) · [Terrain et duels de capitaines en 5.29](docs/versions/PHASE529.md) · [Combat de Doppel, vitesses et bestiaires régionaux en 5.28](docs/versions/PHASE528.md) · [Suivi des 48 dossiers en 5.27](docs/versions/PHASE527.md) · [Revue des 36 rapports I.D.A. en 5.26](docs/versions/PHASE526.md) · [Correctifs de la 5.25](docs/versions/PHASE525.md) · [Contrôles de la 5.24](docs/versions/PHASE524.md) · [Correctifs de la 5.23](docs/versions/PHASE523.md) · [Bilan de la 5.22](docs/versions/PHASE522.md) · [Organisation du code en 5.18 à 5.21](docs/versions/PHASE521.md) · [Aperçu en session membre](docs/installation.md#vérifier-la-candidate-en-session-membre) · [Historique](docs/versions/README.md) · [Suivi avec I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) · [Procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md) · [Crédits](docs/portraits.md#crédits)
