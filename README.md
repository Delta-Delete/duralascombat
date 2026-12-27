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

Pour comprendre pourquoi une fiche reste dans le texte, ouvrir le [diagnostic du sujet](docs/combats.md#diagnostic-sur-le-forum) depuis le simulateur ou ajouter `?hud=diagnostic` avant le numéro du message.

Pour voir le message d’origine sur un sujet, ajouter `?hud=off` à son adresse, ou `&hud=off` si elle comporte déjà un paramètre.

## Développer et vérifier

Le travail en cours est sur `develop`. Comparer la [configuration de cette branche](config.json) à la [configuration servie au forum](https://delta-delete.github.io/duralascombat/config.json). Les liens publics ouvrent la version publiée depuis `gh-pages`.

Avec Node.js 24, depuis la racine du dépôt, vérifier le clone avant de modifier les [sources du moteur](src/README.md).

```sh
npm ci --ignore-scripts
npm run check
```

### Où intervenir

| Pour modifier | Sources | Résultat de la construction |
| --- | --- | --- |
| Détection, lecture des tours et rendu | [Moteur](src/README.md) et [dépendances](docs/dependances.md) | `hud.js` et `moteur.js` |
| Fiches, effets et bandeaux | [Styles](styles/README.md) et [ressources](assets/) | `hud.css` |
| Éditeur et maintenance | [Gabarits des outils](outils/README.md) | `editeur/index.html` et `maintenance/index.html` |
| Portraits et aperçus | [Registres distincts](data/) et [guide des portraits](docs/portraits.md) | Données conservées lors de la construction |

Après modification, lancer `npm run build` puis `node scripts/cache.mjs` avec une référence locale `origin/main` à jour. Exécuter les [tests par domaine](tests/README.md#choisir-un-domaine), la suite complète et le [rejeu des corpus privés](tests/README.md#corpus-privé). Le [guide des scripts](scripts/README.md) détaille les commandes et les fichiers produits.

### Versions et publication

[Diagnostic de la 5.48](docs/versions/PHASE548.md) · [Structure et mesures de la 5.47](docs/versions/PHASE547.md) · [Historique des versions](docs/versions/README.md)

[Aperçu en session membre](docs/installation.md#vérifier-la-candidate-en-session-membre) · [Suivi avec I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) · [Procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md) · [Crédits](docs/portraits.md#crédits)
