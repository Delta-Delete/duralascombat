# Vérifier le HUD

Les tests s’exécutent sous Node.js 24. Utiliser un clone de travail du dépôt. Les versions des outils de test sont verrouillées dans le fichier package-lock.json. Elles ne sont jamais chargées par Forumactif.

```sh
npm ci --ignore-scripts
npm run check
```

Après une modification des [sources](../src/README.md), reconstruire le moteur avec `npm run build` avant la vérification. Pour isoler les anciennes mises en page et les exceptions, lancer `npm run test:archives`. Un contrôle local avant envoi est également disponible via `npm run hooks:install` dans un clone sans autre configuration de hooks. Aucun de ces contrôles ne déploie le site.

L’[aperçu du forum en session membre](../docs/installation.md#vérifier-la-candidate-en-session-membre) est une vérification manuelle distincte. La suite automatique vérifie le périmètre des substitutions sans contacter le forum.

## Vérifier les signalements récents

Le [registre de référence](fixtures/regressions.json) contient les compteurs et les empreintes des tours publics vérifiés. Les [tests du registre](archives/regressions.test.mjs) protègent ses 51 entrées initiales. Le [suivi des dossiers](../docs/versions/REGRESSIONS.md) automatise la collecte et l’ajout après validation, sans accepter le résultat observé comme référence. Une capture anonyme se conserve hors du dépôt.

Les [tests de cartographie](archives/cartographie.test.mjs) couvrent le seuil de janvier 2024, les rappels, les dates ambiguës, les exclusions et la pagination. Les [tests des familles](archives/familles-archives.test.mjs) vérifient la correspondance avec le registre du moteur, toutes années confondues.

## Choisir un domaine

Les suites sont classées par fonction. Le [lanceur](../scripts/test-domaine.mjs) utilise le même inventaire pour `npm test`, les sélections par domaine et `npm run test:archives`. Cette dernière commande équivaut à `npm run test:domaine -- archives`. Quand plusieurs domaines incluent une même suite, celle-ci ne s’exécute qu’une fois.

| Domaine | Questions à vérifier |
| --- | --- |
| [`assemblage`](assemblage/) | Le code distribué est-il cohérent avec les sources et les pages ? |
| [`activation`](activation/) | Le HUD s’active-t-il au bon endroit, sans toucher aux zones protégées ? |
| [`archives`](archives/) | Les anciens tours et leurs exceptions sont-ils toujours reconnus ? |
| [`capacites`](capacites/) | Les effets et leurs états restent-ils attachés au bon combattant ? |
| [`stats`](stats/) | Les PV, les K.O. et les vitesses d’équipe respectent-ils la décision du juge ? |
| [`rendu`](rendu/) | La légende, les icônes et les textes restent-ils accessibles ? |
| [`portraits`](portraits/) | Les noms, alias, images et galeries correspondent-ils au registre ? |
| [`simulateur`](simulateur/) | Le collage, les exemples et les modes d’affichage fonctionnent-ils ? |
| [`staff`](staff/) | L’éditeur, les lots, l’annuaire et l’installateur fonctionnent-ils ? |

Pour afficher la liste des fichiers puis tester ensemble les portraits et le simulateur, lancer les deux commandes suivantes.

```sh
npm run test:domaine -- --liste
npm run test:domaine -- portraits simulateur
```

Pour voir les fichiers exacts sans lancer les tests, utiliser `npm test -- --liste` ou `npm run test:archives -- --liste`. Pour valider le lot complet, exécuter `npm run check` puis le [rejeu des archives privées](#corpus-privé).

### Ajouter une suite

1. Créer un fichier `*.test.mjs` dans le dossier du domaine principal. Choisir un nom qui décrit le cas vérifié. Le lanceur inclut automatiquement les sous-dossiers. Les utilitaires partagés restent à la racine de `tests/` et les données de référence dans [fixtures](fixtures/).
2. Si la suite concerne un autre domaine, ajouter son chemin relatif à `tests/` dans les `renvois` de cet autre domaine, dans le [lanceur](../scripts/test-domaine.mjs). Les [tests de sélection](assemblage/selection.test.mjs) vérifient les commandes. Les [tests de navigation](assemblage/navigation.test.mjs) contrôlent les liens des guides et repèrent les adresses de sujets Forumactif privées de leur titre. Les [tests du site](assemblage/site.test.mjs) vérifient les liens et les versions des ressources locales des pages HTML. Un chemin périmé, un dossier de domaine vide ou une suite sans domaine reconnu interrompt la sélection.
3. Vérifier la suite seule, puis son domaine. Pour la [lecture des états](capacites/etats.test.mjs), lancer par exemple `node --test tests/capacites/etats.test.mjs`, puis `npm run test:domaine -- capacites`.

Les [bilans par version](../docs/versions/README.md) et `git log --follow -- tests/capacites/etats.test.mjs` permettent de retrouver les cas d’origine.

## Contrôle dans Chrome

Sur GitHub Actions, `npm run check` lance également Chrome en mode sans interface sur une page temporaire. Elle charge le moteur assemblé et sa feuille de style, avec un registre vide. Aucun accès au forum ni au profil du navigateur habituel. Le test échoue si Chrome manque sur le serveur de vérification.

En local, la commande standard signale une absence de Chrome et se limite dans ce cas aux tests Node.js. Pour exiger le contrôle dans le navigateur et exécuter le domaine `rendu`, lancer `npm run test:chrome`. La variable `CHROME_BIN` permet d’indiquer un autre emplacement de Chrome ou de Chromium.

Les [30 scénarios communs](controles-dom.mjs) vérifient le rendu, la réapplication et la restitution des éléments, y compris les séparateurs en texte après un Mirage et leur visibilité. À 320 px, Chrome compare les trois pictogrammes protégés à leur légende et vérifie que les libellés de soin et d’absorption restent sans icône de dégâts. Chrome vérifie aussi l’accès aux lignes utilisées, la légende ouverte et fermée, les liens de butin longs, la conservation de la couleur du nom et la largeur de l’en-tête à 320, 375, 420, 421, 550, 595, 596, 730 et 810 px. Cette vérification utilise une feuille de thème minimale. Elle ne reproduit pas toutes les règles de Forumactif.

Les [mesures de la phase 5.1](rendu/mesures.test.mjs) ajoutent 47 scénarios, dont 224 mesures de largeur et 224 vérifications de la couleur héritée du thème. Un écart fait échouer le contrôle Chrome.

Les [tests de la phase 5.2](../docs/versions/PHASE52.md) ajoutent les témoins de masquage, de calcul, de rattachement et de conservation des liens. Les scénarios communs mesurent aussi la visibilité des valeurs et les encarts du juge en colonne étroite.

Les [tests de la phase 5.3](../docs/versions/PHASE53.md) couvrent les effets anciens, les listes qui débordent sur le camp suivant, les combattants barrés, les protections et les valeurs manquantes. Les 22 duels complémentaires ont été vérifiés à part sur leurs messages publics. Les tests de GitHub utilisent des exemples synthétiques.

La [phase 5.4](../docs/versions/PHASE54.md) couvre les fiches, les zones réservées et les exceptions historiques. La [phase 5.5](../docs/versions/PHASE55.md) vérifie les grands groupes, les images et les auras barrées.

La [phase 5.6](../docs/versions/PHASE56.md) vérifie les [reprises](capacites/reprises.test.mjs), les [puces](capacites/puces.test.mjs), les [détails par tour](archives/suites-par-tour.test.mjs), les [retraits](capacites/retraits.test.mjs), les [lignes vides](capacites/remplissage.test.mjs) et les [conteneurs séparés](capacites/conteneurs.test.mjs).

La [phase 5.7](../docs/versions/PHASE57.md) contrôle toutes les pages des [galeries](portraits/galeries.test.mjs), les [états](capacites/etats.test.mjs), les [collages dans l’éditeur](staff/editeur.test.mjs) et les [aperçus du simulateur](simulateur/classes-et-masquage.test.mjs). [Chrome](../scripts/portraits-chrome.mjs) charge et dessine chaque fichier local du registre. Ce contrôle exige les images du dépôt dans GitHub Actions et avec `npm run test:chrome`. Les URL distantes et les entrées sans illustration restent hors de ce test de fichiers.

La [phase 5.8](../docs/versions/PHASE58.md) vérifie les [statuts et totaux](stats/hors-combat.test.mjs), les [collages](simulateur/collage.test.mjs) et le [masquage par le thème](rendu/visibilite.test.mjs). Dans Chrome, un observateur de mutations vérifie qu’une valeur masquée par son contexte n’a pas été déplacée puis remise en place.

La [phase 5.9](../docs/versions/PHASE59.md) vérifie les [lots de l’atelier](staff/lots.test.mjs), les [pages de l’annuaire](staff/annuaire.test.mjs) et les [liens vers l’atelier](staff/liens.test.mjs). Le [chargement local des deux outils](outils-staff.mjs) utilise des réponses simulées. Lancer `npm run test:domaine -- staff` pour couvrir ces cas avec les autres outils du staff.

## Anciens combats de la phase 5.10

Après assemblage, lancer `npm run test:domaine -- archives capacites`. Les quatre séries vérifient les [duels et libellés](archives/duels-sans-classe.test.mjs), les [anciennes capacités](capacites/puces-et-equipements.test.mjs), les [présentations natives](archives/valeurs-natives.test.mjs) et les [tours avec listes ou effets imbriqués](archives/variantes-par-tour.test.mjs). Elles sont aussi exécutées par `npm run check`.

Le [bilan de la phase 5.10](../docs/versions/PHASE510.md) indique les limites de lecture. Dans le rejeu privé des deux compléments, la table `inserted` fixe les positions des nouvelles cartes par rapport aux références initiales. Le contrôle vérifie le nombre de cartes et chaque occurrence déjà présente en conservant son ordre. L’empreinte du rendu couvre toutes les positions. Aucun cas de test ne modifie les règles du forum.

## Détection et outils de la phase 5.11

- [Activation](activation/pilote.test.mjs) et [simulateur](simulateur/exemples.test.mjs) vérifient les titres narratifs, les indices indépendants, les archives en couleur et la distinction entre activation et aperçu isolé.
- Les [tests de tournoi](portraits/tournoi.test.mjs) déclenchent les événements de chargement et d’erreur sur les images. Les contrôles incluent le lien sur le nom, les écouteurs, les erreurs tardives et le retour aux nœuds initiaux.
- [Installation](staff/installation.test.mjs) vérifie la reconstruction sur une copie temporaire. [Les essais des outils du staff](staff/publication.test.mjs) contrôlent le modèle, le lanceur, l’import et la réinitialisation.

Après assemblage, `npm run test:domaine -- activation simulateur portraits staff` couvre ces quatre domaines.

## Régressions de la phase 5.12

- [Équipes des anciens duels](portraits/equipes.test.mjs) et [états des capacités](capacites/marqueurs.test.mjs) couvrent les identités exactes, les liens, les fragments invisibles et le collage.
- [Vitalité](stats/hors-combat.test.mjs) distingue le statut « Hors combat », une phrase conditionnelle et des PV négatifs. [Les mesures dans Chrome](controles-dom.mjs) comparent les marqueurs totalement transparents aux marqueurs encore visibles.
- [Galeries](portraits/galeries.test.mjs), [simulateur](simulateur/exemples.test.mjs) et [annuaire](staff/annuaire.test.mjs) vérifient la réindexation des classes, le secours du médaillon et les relevés interrompus.

Après assemblage, `npm run test:domaine -- portraits capacites stats staff simulateur` couvre ces fichiers. La suite `npm run check` inclut les mesures dans Chrome. Les [essais complémentaires](../docs/versions/PHASE512.md) sur le thème et les trois lots d’archives ont lieu hors de la CI publique.

## Corpus privé

Les trois lots restent hors du dépôt. Décompresser chacun dans son propre dossier, sans exécuter les scripts archivés. Conserver les noms `Duralas-Corpus-Public-1465-AUD003`, `Duralas-Corpus-Public-221-AUD005-AUD006` et `Duralas-Corpus-Public-201-AUD008`. Avec Node.js 24 et les dépendances installées, donner le dossier parent à la commande suivante. Ici, les trois dossiers se trouvent à côté du clone.

```sh
npm run validate:tous -- ..
```

La commande exécute `npm run check` une fois. Le [lanceur](../scripts/lots-corpus.mjs) vérifie les trois manifestes avant le premier rejeu, traite les lots dans l’ordre et s’arrête au premier échec. La variable `DURALAS_CORPUS` reste disponible pour valider un seul lot.

```sh
export DURALAS_CORPUS="../Duralas-Corpus-Public-1465-AUD003"
npm run validate
```

- `npm run check` vérifie l’assemblage, les exemples synthétiques et les contrôles du navigateur. Sur GitHub Actions, Chrome est obligatoire. Les trois ZIP privés restent hors de la CI publique.
- `npm run test:corpus` vérifie le moteur assemblé puis rejoue le lot indiqué par `DURALAS_CORPUS`. Le manifeste identifie le lot et sa référence attendue. `npm run validate` enchaîne les deux suites. Sans corpus, avec un fichier altéré ou une restitution incorrecte, la validation échoue.
- Pour isoler un des deux compléments, utiliser les commandes ci-dessous. Les empreintes des trois jeux couvrent les lignes imbriquées et leurs libellés accessibles. Les relevés d’AUD-006 et d’AUD-008 contrôlent séparément le nombre, l’ordre, les noms, statistiques, K.O. et portraits de leurs combattants.

```sh
DURALAS_CORPUS="../Duralas-Corpus-Public-221-AUD005-AUD006" npm run test:corpus
DURALAS_CORPUS="../Duralas-Corpus-Public-201-AUD008" npm run test:corpus
```

- [Le rejeu](../scripts/rejeu.mjs) utilise le lecteur du simulateur puis le pilote avec les fils d’Ariane archivés. Les ressources et la réponse de l’annuaire sont locales. Chaque lien et chaque image source doivent conserver leur nœud et leur adresse pendant le rendu. Le contenu des zones protégées est vérifié avant la restauration. Aucun script des messages n’est exécuté. Chaque passage contrôle aussi la stabilité et la restauration des nœuds. Une page ignorée par le pilote doit rester intacte.
- [Le bilan](../scripts/corpus.mjs) compare les combattants, leurs occurrences, leurs lignes, statistiques, portraits et totaux publiés aux références 4.20 et 5.0.0-dev.5 pour AUD-003. Les corrections historiques de Kli-Cti et du KO de Sournoiserie A restent contrôlées. Quatre fiches ont des compléments de statistiques récupérés en phase 5.3. Les valeurs d’origine et les suffixes attendus sont vérifiés séparément. L’empreinte des rendus couvre également les états, alertes et calculs. Elle ne contient aucun HTML.
- [L’essai automatique](../scripts/equipes-auto.mjs) intervient après restitution du message avec ses valeurs publiées. Il remplace les valeurs simples des bandeaux par `auto` sur la copie en mémoire. Le résultat doit correspondre au comparateur du message initial. Un champ avec une correction barrée garde son contenu riche. Les fiches hors combat ne déclenchent pas de calcul.
- Si l’empreinte change, analyser les résultats par message et ajouter les témoins nécessaires avant de mettre à jour la référence. Vérifier les gains et les pertes séparément. Ne jamais déposer les fragments, les résultats nominatifs ou le ZIP dans Git.

## Comment lire les résultats

| Fichier | Ce qui doit rester vrai |
| --- | --- |
| [assemblage/moteur](assemblage/moteur.test.mjs) | Fichiers inclus, déclarations, reconstruction sans perte et correspondance des lignes |
| [activation/pilote](activation/pilote.test.mjs) | Modes, annuaire, exclusions, double démarrage, échecs de ressources et restauration |
| [stats/calcul](stats/calcul.test.mjs) | Conservation des valeurs manuelles, limites d’équipe, K.O., cas ambigus et 50 groupes |
| [rendu/cartes-et-legende](rendu/cartes-et-legende.test.mjs) | Capacités, butins, immunités, citations, mises en forme et zones réservées |
| [Lames](archives/lames.test.mjs) et [protections](archives/protections.test.mjs) | Même lecture pour une image, un symbole seul ou fusionné au texte. Les Mirages autonomes de fin de duel restent distincts des mentions dans une capacité. |
| [Expéditions](archives/expeditions.test.mjs), [livre enchanté](archives/livre.test.mjs), [anciens rôles](archives/roles-anciens.test.mjs) | Contrôler les camps, les rôles, les notes, les effets sans titre, les répétitions de noms et le retour aux nœuds d’origine |
| [Ritournelle](archives/ritournelle.test.mjs), [contrat et temple](archives/contrat-temple.test.mjs), [Isonades](archives/isonade.test.mjs), [partitions](archives/partitions.test.mjs) | Vérifier les triplets, les invocations et les effets imbriqués. Laisser les sections ambiguës dans leur présentation d’origine |
| [Vaincus](stats/vaincus.test.mjs) et [variations](stats/variations.test.mjs) | Conserver les états conditionnels et les notes par tour, y compris dans les enveloppes barrées |
| [Capacités anciennes](capacites/rubriques-anciennes.test.mjs) et [identités](portraits/identites-historiques.test.mjs) | Respecter les états publiés et les rôles des invocations, conserver le portrait vide en cas de doute |
| [archives/exceptions](archives/exceptions.test.mjs) | Inventaire des couples sujet/message et témoins synthétiques de compatibilité |
| [Archives](archives/) et [notes](archives/notes.test.mjs) | Formes réduites des 113 tours, témoins voisins, deuxième lecture et restauration des nœuds |
| [Acteurs](archives/audit-acteurs.test.mjs), [capacités](archives/audit-capacites.test.mjs) et [limites](archives/audit-limites.test.mjs) | Fiches manquantes, capacités, listes séparées, captures, variations par tour et témoins négatifs |
| [portraits/profils](portraits/profils.test.mjs) | Recherche de chaque nom et alias, registre, liens avec les relevés, réglages d’opacité |
| [simulateur/exemples](simulateur/exemples.test.mjs) | Les exemples du sélecteur public, les Lames et les bascules entre affichages |
| [staff/publication](staff/publication.test.mjs) | Lanceur, configuration, indisponibilité du registre et écriture GitHub simulée |
| [assemblage/site](assemblage/site.test.mjs) | Syntaxe du code distribué et conservation du moteur sous la révision 4.20 |

La phase 1 comptait 85 témoins signalant des écarts. La phase 3 a ajouté le cas de deux profils hors combat. Après la [phase 4](../docs/versions/PHASE4.md), trois témoins de zéro PV isolé conservent le comportement antérieur dans l’attente d’une décision des arbitres. La [phase 5.11](../docs/versions/PHASE511.md) remplace le témoin du décalage de version de l’installateur par une vérification de la révision du moteur.

Les 113 couples de [l’inventaire de référence](fixtures/exceptions-4.20.json) identifient les 43 sujets concernés, sans conserver le contenu des messages. La [revue des exceptions](../docs/versions/ARCHIVES.md) détaille les 14 reconnaissances par format et les 99 adresses conservées à cette étape. La 5.22 ajoute [trois tours de duels](archives/duels-colores.test.mjs) et [deux tours avec des capacités en italique](capacites/italiques-archives.test.mjs). La [5.25](../docs/versions/PHASE525.md) ajoute 61 adresses contrôlées dans 17 sujets. La [5.26](../docs/versions/PHASE526.md) ajoute 127 adresses dans 51 sujets. La [5.27](../docs/versions/PHASE527.md) ajoute 98 messages sur 42 sujets. La [5.30](../docs/versions/PHASE530.md) ajoute les trois tours de la Pierre carnivore et la capture de Corbeau. La [5.32](../docs/versions/PHASE532.md) ajoute [un tour de Ma’ui et deux duels contre Pitiponk](archives/groupes-nord.test.mjs). La 5.34 associe [trois tours de l’Est](archives/mirages-534.test.mjs) à la règle du double de Dame Ara. L’association des cinq portraits de Nagas reste indépendante de cette règle. La [5.37](../docs/versions/PHASE537.md) ajoute [trois tours de Gealbhan face aux Zombies](archives/groupes-nord.test.mjs). La [5.38](../docs/versions/PHASE538.md) ajoute 49 messages et cinq règles. Le registre couvre 452 messages et 135 règles. Les contrôles des [combats du Nord](archives/nord.test.mjs), du [Clan](archives/clan.test.mjs) et des [formats réservés](archives/reserves.test.mjs) vérifient aussi la restauration des nœuds originaux après une deuxième lecture. Les tests injectent en particulier un triplet sans preuve de combat et un combat valide. Ils ne certifient pas l’affichage du HTML historique de chaque message. Pour ajouter une nouvelle exception, consigner le motif, un cas positif et au moins un sujet et un message voisins. Actualiser le contrôle d’inventaire avec le changement de règles, sans effacer l’historique.

Les essais de lecture utilisent LinkeDOM ou jsdom et des requêtes simulées. Les images, le rendu des polices, les tailles physiques et les accès connectés sont à contrôler en navigateur. Ne pas mettre de jeton ou de message privé dans une donnée de test.

## Référence et reprise

La base publiée de départ est [6458d135](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9), également accessible dans la branche archive/hud-4.20. Le numéro complet du commit est le repère immuable. Le lanceur, le mode de diffusion et les données de l’éditeur ne sont pas modifiés par les tests.

1. Lire [SUIVI.md](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) puis actualiser les références. Si main et gh-pages divergent, résoudre la publication en cours avant une nouvelle livraison.
2. Préparer la reprise sur une branche de travail issue de l’état publié actuel. Annuler uniquement le changement fautif avec `git revert --no-commit <commit>` ou récupérer les seules sources concernées depuis le dernier état validé. Inclure les sources correspondantes au fichier distribué.
3. Vérifier le diff. Garder les retouches de portraits et la configuration en vigueur. Si le code servi change, attribuer une nouvelle révision afin d’éviter la réutilisation d’une clé de cache.
4. Rejouer les tests et les cas concernés en navigateur. Faire valider le lot. Suivre la [procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md), sans envoi forcé. Contrôler le commit des deux branches et les pages servies.

Pour désactiver le HUD uniquement sur une page, utiliser `?hud=off` ou `&hud=off` selon son URL. Dans l’outil d’installation, charger la configuration publiée avant tout export pour conserver les choix du staff.
