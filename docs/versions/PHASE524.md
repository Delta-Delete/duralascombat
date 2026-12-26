# HUD 5.24 · Navigation, calcul des vitesses et import des fiches

Révision `5.0.0-dev.5.24` sur `develop`, à partir de la [5.23](PHASE523.md). Le lanceur, le mode de diffusion, les sujets autorisés, les styles, les registres et les illustrations restent identiques. La production est en 5.22 au moment de ce bilan.

## Corrections

- **Navigation sur le forum** — Le [pilote](../../src/core/pilote.js) conserve la lecture quand Forumactif réécrit le titre du sujet pendant le chargement. Il vérifie le numéro du sujet, la pagination et l’activation lors du retour des ressources. Dans [l’annuaire des fiches](../../src/detection/annuaire.js), une navigation ou `?hud=off` interrompt les lectures suivantes.
- **Vitesse d’équipe** — Dans le [calcul du statut](../../src/stats/statut.js), une mention comme « KO [si touché] » garde le combattant dans le total. La mention « 0 vie / ? » suspend le calcul. Un zéro avec un maximum positif écarte le combattant. Les chiffres publiés par le juge restent intacts.
- **Capacités** — Le [lecteur des états](../../src/abilities/etats.js) distingue la mise en forme d’une coupure par une image ou un contrôle. Les morceaux d’un mot séparés par un pictogramme ne forment plus un faux état.
- **Import** — Le [lecteur de fiches](../../sources-fiches.js) refuse les doubles fiches, les colonnes numériques fusionnées, les identités contradictoires et les valeurs barrées. Il garde les séparateurs de milliers, les sigles des capacités et les détails dépliables du bestiaire.
- **Reprise après erreur** — Dans [l’atelier](../../outils/editeur/atelier/fiches.js), une nouvelle sélection peut relancer une lecture en échec. Le [suivi des joueurs](../../suivi-joueurs/suivi.js) distingue une liste de PNJ valide d’une réponse sans ligne reconnue.
- **Dépôt** — Le [guide des scripts](../../scripts/README.md) indique où modifier chaque source. Le [même inventaire](../../tests/assemblage/inventaire.mjs) sert aux guides et aux pages du site. Les tests contrôlent les liens locaux, les ancres et les révisions des ressources. La compilation repère une feuille CSS oubliée dans un sous-dossier. La commande `npm run test:domaine -- capacites` inclut les [Lames](../../tests/archives/lames.test.mjs).

## Dix contrôles

| Périmètre | Résultat |
| --- | --- |
| 1. Navigation | 34 scénarios. Quatre pertes de rendu reproduites puis corrigées. Six changements de contexte arrêtent la suite des requêtes. |
| 2. Répertoire f332 | Les deux pages publiques rejouées avec une fiche témoin admettent 70 sujets, dont 21 en deuxième page. Trois annonces restent exclues. |
| 3. Forum public | 77 pages de 72 sujets après dédoublonnage. 1 122 messages identifiés, 862 cartes sur ces messages et une carte partielle. Les 1 202 blocs affichés sont restitués avec leurs nœuds. Les 521 images chargées sont décodées. Aucun débordement interne sur sept largeurs. |
| 4. Statuts et capacités | 21 situations, trois modes de lecture et deux modes de vitesse, soit 126 essais dans Chromium. Sur ces cas ciblés, les 76 écarts de statut ou de calcul de la 5.23 disparaissent. Les huit marqueurs vérifiés dans chaque essai donnent le résultat attendu. |
| 5. Fiches des joueurs | 126 adresses publiques relues. Les 369 valeurs, classes et races des 123 fiches actives concordent. Les trois feuilles inactives sont signalées. |
| 6. Atelier et bestiaire | Les 15 copies de profils en texte restituent 93 capacités, contre 92 avant. Les 221 cartes du bestiaire gardent le même résultat. Les 212 modèles rapprochés du registre conservent 395 capacités. |
| 7. Galeries | Sur 69 pages de résultats, 958 entrées, 727 images décodées et 231 fiches sans illustration. Vérification de 260 alias et 62 cas de filtrage. |
| 8. Site et simulateur | 12 pages sur 20 largeurs, 107 liens locaux. Les 14 exemples du simulateur passent 280 vérifications. Quatre pannes simulées sur l’accueil préservent le message d’origine. |
| 9. Sources et guides | [Suite du dépôt](../../tests/README.md) de 2 123 tests, dont 27 supplémentaires. Les 11 liens courts cassés des anciens bilans sont remplacés par les chemins complets de neuf sujets. Les dix messages ciblés sont présents. |
| 10. Archives | [Trois lots](../../scripts/lots-corpus.mjs) de 1 887 messages. Les 6 283 cartes, 15 243 lignes de capacités et 662 bandeaux gardent les références de la 5.23. |

Les pages de forum sont des copies publiques rejouées avec les scripts du forum et le moteur local. Les notifications sont simulées. Les compteurs de cartes par message excluent les répétitions d’un même identifiant. Les mesures de rendu incluent toutes les occurrences affichées. Le forum impose encore sa largeur minimale selon le thème. Les lots d’archives recoupent certains sujets du contrôle public.

## Avant publication

- Sur le [tour 89743](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), deux invocations et le changement de camp sont imbriqués dans une seule puce. Le HUD conserve cinq cartes et prévient que l’attribution de certains effets est incertaine.
- Le [tour 143060](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#143060) conserve la présentation du forum. Les PV négatifs, trois volets de calcul et le K.O. en prose ne permettent pas une conversion fiable.
- Le contrôle public ne couvre pas les éléments réservés aux membres. Vérifier [l’aperçu en session membre](../installation.md#vérifier-la-candidate-en-session-membre) avant publication.
