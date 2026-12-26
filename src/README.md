# Développer le HUD de combat

La référence de départ est [la V4.20](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9). Les deux premiers lots de la V5 reproduisent le même fichier `hud.js`, octet pour octet. La [phase 3](ARCHIVES.md) introduit les premiers changements du moteur sur `develop`. La [phase 4](PHASE4.md) traite les exclusions, les fiches, les capacités et les vitesses. La [phase 5](PHASE5.md) améliore la présentation et la lecture au clavier. La [phase 5.1](PHASE51.md) corrige les reprises d’archives et ajoute le rejeu privé des messages originaux. La [phase 5.2](PHASE52.md) sécurise les valeurs masquées, les totaux automatiques et les rattachements de capacités. La [phase 5.3](PHASE53.md) complète les 118 tours partiels et reprend 22 anciens duels. La [phase 5.4](PHASE54.md) révise les exceptions et les fiches de personnages. La [phase 5.5](PHASE55.md) éprouve les combats de grande taille et les balises irrégulières. La [phase 5.6](PHASE56.md) vérifie les attributions et les zones protégées sur les originaux. La [phase 5.7](PHASE57.md) rétablit les galeries et unifie la lecture des états entre le forum et les aperçus. La [phase 5.8](PHASE58.md) traite les K.O. annotés, les sommes automatiques et la visibilité des valeurs avant déplacement. La [phase 5.9](PHASE59.md) protège les suppressions locales, la lecture de l’annuaire et les liens entre les outils du staff. La [phase 5.10](PHASE510.md) reprend les duels et les capacités des anciens tours. La [phase 5.11](PHASE511.md) traite les titres hors combat, le lien des portraits de tournoi et la version de l’installateur. La [phase 5.12](PHASE512.md) présente les dix audits, les corrections de lecture et les essais privés du thème et des outils. Le lanceur Forumactif reste en place.

## Préparer une modification

Lire le [suivi sur la branche coordination](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md). Travailler sur une copie de `develop` avec Node.js 24 à jour. Depuis la racine du dépôt, vérifier le point de départ avant toute modification.

```sh
npm ci --ignore-scripts
npm run check
```

1. Reproduire le défaut sur un exemple réduit et ajouter un témoin qui doit conserver son comportement. Pour un cas d’archive, déplacer le même contenu sur un autre message et sur un autre sujet.
2. Modifier les sources dans `src/`. Pour retrouver la ligne 4040 du script assemblé, utiliser `npm run source -- 4040` sur la révision exacte concernée.
3. Mettre à jour la révision de cache dans `config.json` si le moteur ou ses outils changent. Exécuter `npm run build` et examiner `git diff`. La commande assemble `hud.js` et [synchronise la version du moteur](../scripts/versions.mjs) dans l’installateur et les adresses des dépendances de six pages. Le suffixe d’une publication de portraits seule reste dans la configuration publiée. Garder les retouches de portraits et le mode de diffusion.
4. Lancer `npm run check`. Le contrôle compare les octets sans réécrire le fichier puis lance les [tests](../tests/README.md). Inclure dans le même commit les sources, le fichier reconstruit, les tests et la configuration éventuelle.
5. Avant de valider la révision, exécuter `npm run validate` avec le [corpus privé](../tests/README.md#corpus-privé). Conserver le résultat associé à la révision exacte.
6. Pour vérifier visuellement la branche, servir le dépôt en local et ouvrir son simulateur. Le simulateur public utilise la version publiée. Consigner ce qui a été réellement vérifié et le commit dans le suivi.

## Où intervenir

| Dossier | Responsabilité |
| --- | --- |
| [core](core/) | Démarrage, registre, parcours des messages, conversion et restauration |
| [detection](detection/) | Sections autorisées, annuaire des fiches, candidats et exclusions |
| [parser](parser/) | Lecture des nœuds, champs et limites d’un combattant |
| [fighters](fighters/) | En-têtes, fiches atypiques, vitalité seule et protections |
| [stats](stats/) | Valeurs, états et reconnaissance du K.O. |
| [teams](teams/) | Bandeaux, périmètre et vitesse de chaque équipe |
| [abilities](abilities/) | Lecture des capacités, marqueurs et états combinés |
| [portraits](portraits/) | Identités, homonymes, illustration et réglages |
| [render](render/) | Fiches, titres, butins, séparateurs et légende |
| [legacy](legacy/) | Compatibilité des anciens formats et cas ciblés |
| [diagnostics](diagnostics/) | Détection des anomalies de lecture |

Un bouton ou un libellé de l’atelier appartient à la page de l’atelier. L’apparence reste dans `hud.css`. Le registre et les fiches sont dans `data/`. Ces ressources ne sont pas régénérées par l’assemblage.

## Comment fonctionne le découpage

Le [pilote](core/pilote.js) regroupe les fonctions de démarrage et construit le [moteur](core/moteur.js). Celui-ci crée une portée privée par instance. Le forum et le simulateur utilisent la même logique. Les fichiers d’une même portée peuvent encore utiliser les fonctions et variables partagées. Les dépendances entre fonctions ne sont donc pas toutes explicites. Ce découpage permet de les isoler progressivement en conservant l’ordre d’origine.

L’[assembleur](../scripts/assembler.mjs) remplace chaque commentaire isolé `// @include dossier/fichier.js` par son fichier. Chaque fragment contient du JavaScript syntaxiquement complet et se termine par un retour LF. Un ajout doit figurer une seule fois dans l’arbre. Les chemins sont relatifs à `src/`. La liste d’inclusions reste visible dans les deux points d’entrée. Aucun chargement de fragment, outil de développement ou accès réseau supplémentaire dans le navigateur.

Les vérifications refusent une inclusion absente, répétée, circulaire, un fichier oublié, une syntaxe invalide et des déclarations de fonctions homonymes dans le même bloc. La correspondance des lignes est calculée en mémoire. Pour annuler une modification, suivre la [procédure de reprise](../tests/README.md#référence-et-reprise).

### Règles d’archives

La [revue des 113 exceptions](ARCHIVES.md) détaille les décisions et les vérifications restantes. Les couples encore nécessaires sont regroupés dans [le registre des adresses](legacy/adresses.js).

L’[inventaire initial](../tests/fixtures/exceptions-4.20.json) identifie les couples sujet/message de référence. Il sert aux tests. Le moteur ne consulte pas ce fichier sur le forum. Une généralisation doit reposer sur la structure du message et laisser les zones exclues intactes. Préserver la possibilité de restaurer le message original. Ne retirer une exception qu’après avoir reproduit son cas et vérifié les messages voisins.
