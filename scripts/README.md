# Construire et vérifier le HUD

[Accueil](../README.md) · [Sources du moteur](../src/README.md) · [Tests par domaine](../tests/README.md#choisir-un-domaine)

Les commandes se lancent à la racine avec Node.js 24 après `npm ci --ignore-scripts`. Le [fichier npm](../package.json) définit leur ordre d’exécution.

## Construction

`npm run build` exécute les quatre étapes du tableau. Pour retrouver le fragment d’origine d’une ligne du moteur, utiliser `npm run source -- 120` avec le numéro de ligne voulu.

| Étape | Source à modifier | Résultat |
| --- | --- | --- |
| [Moteur](build.mjs) | [Fragments JavaScript](../src/README.md), ordonnés par [l’assembleur](assembler.mjs) avec [contrôle de portée](portee.mjs) | [Filtre hud.js](../hud.js) et [moteur.js](../moteur.js) |
| [Styles](styles.mjs) | [Feuilles CSS](../styles/README.md) et [ressources](../assets/) | [hud.css](../hud.css) |
| [Outils](outils.mjs) | [Modèles et fragments](../outils/README.md) | [Éditeur](../editeur/index.html) et [maintenance](../maintenance/index.html) |
| [Révisions](versions.mjs) | [Manifeste](../config.json) et liste des pages dépendantes | Clés de cache du site et modèle de l’installateur |

Le moteur et le filtre sont préparés ensemble. Si le remplacement de `hud.js` échoue, le script rétablit le moteur précédent ou retire le moteur qu’il vient de créer. Si la restauration échoue aussi, le message d’erreur indique où récupérer la copie de l’ancien moteur. Git ignore les répertoires temporaires `.hud-build-*` à la racine.

Un arrêt brutal peut interrompre les deux remplacements. Après une interruption, vérifier la paire avec `node scripts/build.mjs --check`. En cas d’écart, vérifier les sources, relancer `npm run build` puis `npm run check` avant toute publication.

Pour ajouter une page, conserver des liens relatifs au dossier du site. Si elle charge un script ou une feuille de style locale, la déclarer dans [versions.mjs](versions.mjs) et contrôler la clé de cache après construction. Les [tests du site](../tests/assemblage/site.test.mjs) parcourent aussi les sous-dossiers.

## Contrôles

| Commande | Portée |
| --- | --- |
| `node scripts/cache.mjs` | [Comparer les clés de cache](cache.mjs) de la candidate reconstruite avec la référence locale `origin/main` |
| `npm run test:domaine -- stats capacites` | [Sélection des suites](test-domaine.mjs) avec leurs dépendances communes |
| `npm run check` | Cohérence des fichiers livrés, tests Node et [scénarios Chrome](test-chrome.mjs) avec [décodage des portraits](portraits-chrome.mjs) |
| `npm run validate:tous -- ..` | Contrôles précédents et [trois lots privés](lots-corpus.mjs) dans le dossier parent. Le [lecteur](corpus.mjs) vérifie les fichiers avant le [rejeu](rejeu.mjs) et le [contrôle des vitesses automatiques](equipes-auto.mjs). |
| `npm run apercu:forum` | [Aperçu local](apercu-forum.mjs) pour la [vérification en session membre](../docs/installation.md#vérifier-la-candidate-en-session-membre) |
| `npm run ida:verifier` | [Dossiers d’I.D.A.](suivi-ida.mjs) et comparaison locale des attentes si elles sont fournies |
| `npm run ida:integrer` | Ajout des seuls [témoins publics validés](../docs/versions/REGRESSIONS.md) après rejeu du registre |
| `node scripts/perimetre.mjs ../rubriques` | [Inventaire](perimetre.mjs) des sujets ordinaires à partir des index publics locaux |
| `node scripts/cartographie.mjs ../captures ../index.json` | [Rejeu du HUD](cartographie.mjs) et [mesure par année](../docs/versions/PHASE539.md) |
| `node scripts/familles-archives.mjs` | [Répartition des règles ciblées](../docs/versions/FAMILLES.md) et recoupement optionnel avec les anciens lots |

Avant une publication, actualiser la référence locale avec `git fetch origin main`, reconstruire le site et lancer `node scripts/cache.mjs`. Si le contenu de `hud.js`, `moteur.js`, `hud.css`, `styles/diagnostic.css` ou `simulateur/simulateur.js` change, modifier la révision du moteur dans `config.json` et relancer `npm run build`. Le suffixe d’une retouche de portraits conserve la clé de cache des outils.

Sur `develop` et lors d’une demande de fusion, GitHub lit uniquement ces cinq ressources et le manifeste de `main` dans un dossier séparé. Pour utiliser une copie de ces six fichiers sans Git, passer son dossier en argument, par exemple `node scripts/cache.mjs ../production`.

Garder les [archives privées](../tests/README.md#corpus-privé) hors du dépôt. Si un résultat diffère, identifier le message concerné et reproduire son cas dans les tests avant de modifier une référence.
