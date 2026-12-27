# Dépendances du moteur

Sur le forum, le [filtre](../src/core/filtre.js) distribué dans `hud.js` charge `moteur.js` uniquement sur les pages candidates. Le simulateur et les outils du staff chargent le [moteur](../src/core/pilote.js) directement. Chaque script classique a sa propre portée privée. Les commentaires `// @include` y placent les fragments, qui peuvent donc lire des fonctions et des constantes déclarées dans d’autres fichiers.

## Retrouver la source d’un nom

Depuis la racine du dépôt, ces commandes consultent les sources sans écrire dans `hud.js` ou `moteur.js`. La recherche par numéro de ligne porte sur `moteur.js`.

```sh
npm run source -- --uses legacy/couleurs.js
npm run source -- --used-by src/stats/statut.js
npm run --silent source -- --graphe
npm run source -- 4040
```

- `--uses` indique où sont déclarés les noms utilisés par le fragment.
- `--used-by` indique quels autres fichiers utilisent les déclarations du fragment. Consulter cette liste avant de déplacer une fonction ou de changer ses paramètres.
- `--graphe` produit le graphe complet en JSON. Chaque fichier contient ses fournisseurs directs et, pour chacun, la liste des noms utilisés. Un fichier sans dépendance apparaît avec un objet vide. L’option `--silent` de npm supprime le préambule de la commande.
- Un numéro de ligne retrouve le fichier et la ligne de départ dans la révision exacte du moteur assemblé.

Un lien représente un couple orienté de fichiers, quel que soit le nombre d’identifiants partagés ou d’appels. Un paramètre local portant le nom d’une fonction extérieure ne crée aucun lien avec elle.

## Règles à partager

| Besoin | Source de référence | Utilisateurs |
| --- | --- | --- |
| Reconnaître « hors combat » et ses variantes | [Libellés du combat](../src/core/libelles.js) | Le préfiltre et le rendu écartent la mention narrative. Dans les PV, le lecteur de statut reconnaît une défaite lorsque le champ l’établit. |
| Reconnaître les couleurs, le titre d’un duel en texte ou les indices de capture | [Repères des anciens tours](../src/detection/reperes.js) | Le préfiltre et les lecteurs des archives consultent les mêmes repères. Chaque lecteur vérifie ensuite le contenu du message. |
| Décider si une page mérite d’être examinée | [Préfiltre](../src/detection/candidat.js) | Seul le pilote dépend directement de ce fichier. |

Pour ajouter une graphie utilisée par plusieurs lecteurs, modifier la règle partagée et tester les contextes qui l’emploient. Conserver les cas où la lecture doit rester native.

## Séparer les formats communs des exceptions

L’assemblage applique les mêmes règles aux sources existantes et aux nouveaux lecteurs.

- Un fichier de [formats/](../src/formats) ne peut ni inclure un fragment de [legacy/](../src/legacy), ni utiliser directement un de ses identifiants. Si un modèle se retrouve sur plusieurs sujets, placer ses règles communes dans leur domaine et laisser le lecteur historique vérifier les cas particuliers.
- En dehors de `legacy/`, toute lecture directe du [registre des adresses](../src/legacy/adresses.js) ou du [ciblage](../src/legacy/ciblage.js) est interdite par défaut. Les accès conservés sont définis par fournisseur, identifiant et fichier appelant dans le [contrôle de portée](../scripts/portee.mjs). Un test du graphe complet signale toute dérogation à retirer dès que le dernier usage disparaît.
- Ainsi, [core/lecture.js](../src/core/lecture.js) peut appeler `withArchiveRules` pour encadrer la lecture d’un message. Il ne peut pas appeler `archiveHas` pour choisir un traitement. Une directive d’inclusion dans le moteur sert à mettre les fragments en place et ne dispense pas de ce contrôle.

Le diagnostic « Dépendance interdite » indique le fichier et la ligne de l’appelant, le fournisseur et le nom concerné ou la directive `@include`. Le contrôle vise les liens directs. Les tests de comportement restent nécessaires pour vérifier qu’un message déplacé ne déclenche pas une exception du sujet d’origine.

## Quand la construction s’arrête

L’[assembleur](../scripts/assembler.mjs) transmet l’arbre Acorn de chaque script au [contrôle de portée](../scripts/portee.mjs). La bibliothèque de développement `eslint-scope` résout les identifiants dans leurs portées lexicales. Cette étape s’exécute avant le remplacement des fichiers distribués et lors de `npm run check`. Le navigateur ne charge aucune de ces bibliothèques.

Une référence inconnue ou une réaffectation d’un nom global autorisé produit un diagnostic avec le nom, le chemin du fragment et la ligne. Vérifier d’abord l’orthographe, la déclaration et son emplacement dans les inclusions. Une nouvelle API standard du navigateur nécessite un ajout explicite à la liste des noms globaux.

Une dépendance circulaire entre fragments arrête aussi l’assemblage, même si les inclusions sont valides. Le diagnostic suit la boucle d’un fichier à l’autre et indique les noms concernés à chaque étape. Les deux scripts précédemment assemblés restent en place. Déplacer une règle commune vers son domaine ou laisser l’appelant coordonner les étapes. La récursion à l’intérieur d’un seul fichier reste permise.

Cette analyse vérifie les identifiants et leurs déclarations. Elle ne déduit ni les propriétés d’un objet, ni l’ordre réel des appels, ni la validité des règles de combat. Compléter les [tests de portée](../tests/assemblage/dependances.test.mjs) par les [tests du HUD](../tests/README.md) et le rejeu privé des archives.
