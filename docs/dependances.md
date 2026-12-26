# Dépendances du moteur

Le HUD du forum reste un script classique unique. Les commentaires `// @include` déterminent l’emplacement des fragments dans les portées privées du pilote. Un fichier peut donc lire une fonction ou une constante déclarée dans un autre fragment.

## Retrouver la source d’un nom

Depuis la racine du dépôt, ces commandes consultent les sources sans écrire dans `hud.js`.

```sh
npm run source -- --uses legacy/couleurs.js
npm run source -- --uses src/stats/statut.js
npm run source -- 4040
```

L’option `--uses` liste les fichiers qui déclarent les noms lus ou modifiés directement dans le fragment demandé. Chaque nom apparaît une fois par fichier. Les paramètres et variables locaux ne créent aucun lien vers un homonyme extérieur. La troisième commande retrouve le fichier et la ligne qui correspondent à la ligne 4040 du moteur assemblé. Utiliser la révision exacte concernée.

## Règles à partager

| Besoin | Source de référence | Utilisateurs |
| --- | --- | --- |
| Reconnaître « hors combat » et ses variantes | [Libellés du combat](../src/core/libelles.js) | Le préfiltre et le rendu écartent la mention narrative. Dans les PV, le lecteur de statut reconnaît une défaite lorsque le champ l’établit. |
| Reconnaître les couleurs, le titre d’un duel en texte ou les indices de capture | [Repères des anciens tours](../src/legacy/reperes.js) | Le préfiltre et les lecteurs des archives consultent les mêmes repères. Chaque lecteur vérifie ensuite le contenu du message. |
| Décider si une page mérite d’être examinée | [Préfiltre](../src/detection/candidat.js) | Seul le pilote dépend directement de ce fichier. |

Pour ajouter une graphie utilisée par plusieurs lecteurs, modifier la règle partagée et tester les contextes qui l’emploient. Conserver les cas où la lecture doit rester native.

## Quand la construction s’arrête

L’[assembleur](../scripts/assembler.mjs) transmet l’arbre Acorn du moteur complet au [contrôle de portée](../scripts/portee.mjs). La bibliothèque de développement `eslint-scope` résout les identifiants dans leurs portées lexicales. Cette étape s’exécute avant le remplacement du fichier distribué et lors de `npm run check`. Le navigateur ne charge aucune de ces bibliothèques.

Une référence inconnue ou une réaffectation d’un nom global autorisé produit un diagnostic avec le nom, le chemin du fragment et la ligne. Vérifier d’abord l’orthographe, la déclaration et son emplacement dans les inclusions. Une nouvelle API standard du navigateur nécessite un ajout explicite à la liste des noms globaux.

Cette analyse vérifie les identifiants et leurs déclarations. Elle ne déduit ni les propriétés d’un objet, ni l’ordre réel des appels, ni la validité des règles de combat. Compléter les [tests de portée](../tests/assemblage/dependances.test.mjs) par les [tests du HUD](../tests/README.md) et le rejeu privé des archives.
