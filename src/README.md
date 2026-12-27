# Développer le HUD de combat

Le lanceur Forumactif appelle le [filtre](core/filtre.js) dans `hud.js`. Sur les pages candidates, il charge [le pilote](core/pilote.js) et ses lecteurs dans `moteur.js`. Le simulateur, les galeries, le suivi et les outils du staff utilisent directement `moteur.js` avec `data-simulateur`. Consulter les [guides d’utilisation](../docs/README.md), les [bilans par version](../docs/versions/README.md) ou les [tests par domaine](../tests/README.md#choisir-un-domaine).

## Préparer une modification

Lire le [suivi sur la branche coordination](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md). Travailler sur une copie de `develop` avec Node.js 24 à jour. Depuis la racine du dépôt, vérifier le point de départ avant toute modification.

```sh
npm ci --ignore-scripts
npm run check
```

1. Reproduire le défaut sur un exemple réduit et ajouter un témoin qui doit conserver son comportement. Pour un cas d’archive, déplacer le même contenu sur un autre message et sur un autre sujet.
2. Modifier les sources dans `src/`. Pour retrouver la ligne 4040 de `moteur.js`, utiliser `npm run source -- 4040` sur la révision exacte concernée.
3. Mettre à jour la révision de cache dans `config.json` si le moteur ou ses outils changent. Exécuter `npm run build` et examiner `git diff`. La commande assemble `hud.js` et `moteur.js`, puis [synchronise la version du moteur](../scripts/versions.mjs) dans l’installateur et les adresses des dépendances des pages concernées. Le suffixe d’une publication de portraits seule reste dans la configuration publiée. Garder les retouches de portraits et le mode de diffusion.
4. Lancer `npm run check`. Le contrôle compare les octets sans réécrire le fichier puis lance les [tests](../tests/README.md). Inclure dans le même commit les sources, le fichier reconstruit, les tests et la configuration éventuelle.
5. Avant de valider la révision, exécuter `npm run validate` avec le [corpus privé](../tests/README.md#corpus-privé). Conserver le résultat associé à la révision exacte.
6. Pour vérifier visuellement la branche, servir le dépôt en local et ouvrir son simulateur. Le simulateur public utilise la version publiée. Consigner ce qui a été réellement vérifié et le commit dans le suivi.

## Où intervenir

La [feuille du HUD](../styles/README.md) est assemblée depuis `styles/` et `assets/`. Modifier les sources puis reconstruire, comme pour le JavaScript. Pour les deux outils du staff, consulter le [guide des gabarits et des données](../outils/README.md).

| Dossier | Responsabilité |
| --- | --- |
| [core](core) | Démarrage, registre, parcours des messages, conversion et restauration |
| [detection](detection) | Sections autorisées, annuaire des fiches, contexte, indices de combat et exclusions |
| [parser](parser) | Lecture des nœuds, champs et limites d’un combattant |
| [fighters](fighters) | Constitution des groupes, en-têtes, fiches atypiques, invocations, vitalité seule et protections |
| [stats](stats) | Valeurs, états et reconnaissance du K.O. |
| [teams](teams) | Bandeaux, périmètre et vitesse de chaque équipe |
| [abilities](abilities) | Lecture des capacités, marqueurs et états combinés |
| [portraits](portraits) | Identités, homonymes, illustration et réglages |
| [render](render) | Fiches, titres, butins, séparateurs et légende |
| [formats](formats) | Modèles réutilisables, sans inclusion ni référence directe à un fragment de `legacy/` |
| [legacy](legacy) | Compatibilité des anciens formats et cas ciblés |
| [diagnostics](diagnostics) | Validation des conversions, anomalies de lecture et explications du simulateur et du diagnostic sur le forum |

Un bouton ou un libellé de l’atelier appartient à la page de l’atelier. L’apparence reste dans `hud.css`. Le registre et les fiches sont dans `data/`. Ces ressources ne sont pas régénérées par l’assemblage.

## Comment fonctionne le découpage

La commande `npm run source -- --uses legacy/couleurs.js` énumère les dépendances directes. L’option `--used-by` permet de remonter aux utilisateurs d’un fragment. Voir le [guide des dépendances](../docs/dependances.md) pour le graphe complet, ses limites et le contrôle des cycles.

Le [pilote](core/pilote.js) construit une instance du [moteur](core/moteur.js) par registre. Il fixe le mode forum ou aperçu à la création. Le simulateur, les galeries et le suivi peuvent ainsi réutiliser les lecteurs sans activer le HUD du forum. Les fragments partagent des noms dans une portée privée.

### Parcours d’un message

1. La [lecture](core/lecture.js) garde le contexte du sujet pendant un seul appel. La [voie principale](core/message.js) écarte les zones protégées et les fiches déjà converties. Les formats qui exigent un message intact passent avant les réparations.
2. La [préparation des archives](legacy/preparation.js) applique les corrections réversibles nécessaires à la [détection](detection/rencontre.js). Les fiches de personnage suivent leur propre voie.
3. La [conversion](core/conversion.js) enchaîne la [normalisation des listes et séparateurs](legacy/normalisation.js), le [rendu](render/combat.js) et la [validation du résultat](diagnostics/validation.js). Une cause de refus déclenche la [restauration](core/restauration.js) des mêmes nœuds. Les marqueurs d’effet et la légende du combat standard viennent après validation.
4. Si la voie principale échoue sur un combat, la [reprise](legacy/reprise.js) peut essayer les fiches indépendantes après un refus explicite, puis les autres lecteurs dans leur ordre de priorité. Le [duel autonome](formats/tours-structures.js) reste le dernier recours. La première lecture réussie arrête la recherche.
5. Pour un collage, le [diagnostic](diagnostics/apercu.js) expose le lecteur retenu ou la cause du refus. Utiliser les [tests de conversion](../tests/rendu/conversion.test.mjs) pour contrôler les refus et les nouvelles tentatives sur un même élément.
6. Pour le diagnostic sur le forum, le [pilote](core/pilote.js) confie une seule lecture à la [collecte](diagnostics/forum.js). Elle conserve les causes du lecteur et les positions visibles. Le [panneau](diagnostics/panneau.js) affiche le bilan en dehors des messages. Les [conseils](diagnostics/conseils.js) sont communs au simulateur et au panneau. Vérifier les [tests d’activation](../tests/activation/diagnostic.test.mjs) lors d’une modification.

### Assemblage des sources

Le [point d’entrée du moteur](core/moteur.js) regroupe les inclusions par domaine. L’[index des archives](legacy/index.js) réunit les fragments de compatibilité. Pour ajouter un lecteur, distinguer son inclusion dans le script de sa place dans l’ordre des tentatives. Une simple déclaration de fonction ne provoque aucune lecture.

L’[assembleur](../scripts/assembler.mjs) remplace chaque commentaire isolé `// @include dossier/fichier.js` par son fichier. Les lignes de commentaires de développement isolées (`//`) sont omises du fichier livré. Acorn les identifie avant le découpage. Les commentaires de bloc, les notices de licence, les directives spéciales, les textes des chaînes et chaque ligne de code restent intacts. La commande `npm run source -- 4040` retrouve le fichier et la ligne de départ après cette réduction.

Chaque fragment contient du JavaScript syntaxiquement complet et se termine par un retour LF. Un fragment apparaît au plus une fois par arbre. Seul le point d’entrée du filtre peut être absent de l’arbre du moteur. Les chemins sont relatifs à `src/`. La liste d’inclusions reste visible dans les deux points d’entrée. Le filtre ajoute une requête de script sur les pages candidates. Les fragments restent assemblés à la construction.

Les vérifications refusent une inclusion absente, répétée, circulaire, un fichier oublié, une syntaxe invalide et des déclarations de fonctions homonymes dans le même bloc. La correspondance des lignes est calculée en mémoire. Pour annuler une modification, suivre la [procédure de reprise](../tests/README.md#référence-et-reprise).

### Règles d’archives

Pour la [maintenance à partir de 2024](../docs/versions/PHASE531.md), classer les tours selon la date du message. Toute conversion complète reste disponible. Avant le 1er janvier 2024, une conversion partielle est annulée, sans modifier la source ni les autres messages du sujet. Le [lecteur de date](detection/publication.js) utilise exclusivement le bandeau de publication. Les lectures sans date certaine et les fiches conservent les règles habituelles.

Une correction propre à une adresse passe par le registre. Sa position dans [la préparation](legacy/preparation.js) doit préserver l’ordre des opérations. Une fonction capable de traiter un format général doit rester accessible hors registre. Ajouter un témoin positif et un contre-exemple pour tout nouvel indice de combat.

La [revue des 113 exceptions](../docs/versions/ARCHIVES.md) détaille les décisions et les vérifications restantes. Les couples encore nécessaires sont regroupés dans [le registre des adresses](legacy/adresses.js).

L’[inventaire initial](../tests/fixtures/exceptions-4.20.json) identifie les couples sujet/message de référence. Il sert aux tests. Le moteur ne consulte pas ce fichier sur le forum. Une généralisation doit reposer sur la structure du message et laisser les zones exclues intactes. Préserver la possibilité de restaurer le message original. Ne retirer une exception qu’après avoir reproduit son cas et vérifié les messages voisins.
