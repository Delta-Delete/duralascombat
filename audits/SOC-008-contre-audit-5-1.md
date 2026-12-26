# SOC-008 · Contre-audit de la phase 5.1

26 décembre 2026 · [Suivi](../SUIVI.md) · [Bilan précédent](SOC-007-consolidation-5-1.md) · [Cas AUD-005](AUD-005-cinq-passes-supplementaires.md)

**Avis de Codex — suspendre la diffusion.** Les résultats de SOC-007 sont reproductibles. Des essais supplémentaires montrent que le HUD peut réafficher une valeur masquée et donner un total automatique incomplet. Les capacités et le butin comportent encore des erreurs de présentation dans les archives. Le contrôle n’a changé ni le moteur, ni les messages, ni la version en ligne.

## Référence et méthode

- Version auditée depuis une copie neuve de [develop, b8e4384](https://github.com/Delta-Delete/duralascombat/commit/b8e4384adf935be8ad658592c8a6d0460e279731), `5.0.0-dev.5.1`. Production et branche principale en [4.20, 6458d13](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9).
- SHA-256 de `hud.js` — `9e0857e0127aab0638ff2020b876c72256ce224f5e9b2ce0f44a986e2c7813ab`.
- Empreinte du [rejeu complet](https://github.com/Delta-Delete/duralascombat/blob/b8e4384adf935be8ad658592c8a6d0460e279731/tests/README.md#corpus-privé) — `52b4cc511afdd1e4e50bad024803f8062285af2117b0fca57c477f84c2ef6b5d`. Contrôle de l’intégrité du ZIP AUD-003, des empreintes et du registre. Les HTML restent hors dépôt.
- [Nouvelle exécution GitHub, tentative 2](https://github.com/Delta-Delete/duralascombat/actions/runs/51899396698/attempts/2) réussie, 1 406 tests sur 1 406, avec Chrome 159. En local, une première exécution a été interrompue faute de ressources. La reprise avec `NODE_OPTIONS=--max-old-space-size=1270` termine le corpus et 1 405 tests, un test Chrome étant sauté localement. Un rejeu séparé sous Chromium 158 couvre les 1 465 originaux avec le CSS du HUD, sans accès réseau.
- Les 2 846 vérifications complémentaires de SOC-006 ne présentent aucun écart. Les 21 témoins supplémentaires et les 60 cycles sur six originaux sont stables. Les séries se recouvrent, leurs effectifs ne s’additionnent pas.

## Ce qui tient

| Contrôle | Constat |
| --- | --- |
| 1 465 messages de 605 sujets | 1 373 sur 1 383 messages hors fiches et 72 sur 82 messages de la section f332 produisent des cartes. 119 messages de combat portent encore une alerte de lecture partielle. |
| 4 781 cartes | 4 648 de combat et 133 sur les fiches. Les 65 cartes récupérées en 5.1 sont toujours présentes. 11 614 lignes de premier niveau, capacités et notes comprises. |
| Chromium et jsdom | Concordance sur les noms, statistiques, KO, retraits, portraits associés, lignes de premier niveau, états, bandeaux et alertes suivis. Seconde application stable, HTML et identité des nœuds restaurés pour les 1 465 originaux. |
| Lanceur et regroupement par URL | 649 pages reconstituées avec les réponses réseau simulées, 643 actives et six intactes. Mêmes cartes que sur les messages isolés, aucun des 3 242 éléments protégés surveillés modifié, 649 restaurations exactes. Aucun engin intégré dans les quatre messages concernés. |
| Adresses historiques | 392 variantes sur 98 originaux disponibles, restauration exacte. Aucun des neuf tours corrigés ne déborde sur un autre message ou sujet. Un écart de décodage de l’espace insécable avec Linkedom sur t3765 #104094 disparaît avec jsdom et Chromium. |
| Portraits | 958 entrées, 260 alias, 378 fiches d’aperçu rattachées. Les 727 chemins d’images locales correspondent à des fichiers non vides du dépôt. 231 entrées sans source. Le contrôle des références ne vérifie ni le décodage de chaque fichier ni le cadrage. |

Une concordance entre deux moteurs de rendu confirme la reproductibilité. Les vérifications suivantes contrôlent aussi le sens des résultats.

## 1. Masquage et déclenchement — bloquant

**Reproduction synthétique dans Chromium.** Placer deux combattants Aube et Nuit dans un message avec un titre Combat et les trois statistiques habituelles. Modifier seulement la vitesse d’Aube. Mesurer sa visibilité et la taille de police avant puis après application du HUD.

| Variante de la vitesse | Résultat |
| --- | --- |
| `<strong class="vitesse" hidden>90</strong>` | Masquée à l’origine, visible à 23 px dans le HUD. |
| `<strong class="vitesse" style="font-size:0px">90</strong>` | Même réapparition. |
| Ancien format, `<font color="orange" style="opacity:0">90</font>` ou taille nulle | Le remplacement rend le nombre visible. |
| Témoin moderne avec `display:none` | La vitesse reste cachée. |

Aucun cas de réapparition établi dans les 1 465 originaux. Il s’agit du rendu d’un contenu déjà présent dans le HTML. Aucun accès à une page privée démontré.

- Le contrôle d’un triplet peut utiliser une vitesse ou des dégâts protégés. Dans les archives colorées, un titre de type `Récit <span hidden>Combat</span> !` peut déclencher le rendu. Un titre ou un séparateur masqué suffit aussi dans certaines variantes de vaisseaux.
- Sur une ancienne fiche colorée, enchaîner `<div class="titre">Combat</div><br>Aube` sans espace peut donner zéro carte. Ajouter une espace ou un autre combat sur la page en donne deux. Le texte brut fusionne les mots séparés par des balises.
- Les balises BBCode encore littérales autour d’un combat et les citations HTML effectives se comportent différemment dans les essais. Vérifier la structure réellement livrée par le forum avant de généraliser une règle.
- Les 14 témoins de détection comparés donnent les mêmes résultats sur 4.20, dev.5 et dev.5.1. Ces défauts ne sont donc pas tous apparus avec le dernier lot.

**Pistes de correction** — partager un contrôle des éléments visibles entre détection, conversion et affichage. Vérifier `src/core/message.js`, `src/detection/candidat.js`, `src/legacy/couleurs.js`, `src/legacy/vaisseaux.js` et les règles de statistiques dans `hud.css`. Le résultat doit être indépendant du message voisin.

## 2. Vitesse, KO et valeurs incertaines — bloquant

**Les 567 totaux saisis à la main sont conservés.** Le diagnostic interne a pu comparer 302 sommes aux valeurs publiées. Il en retrouve 258 et en distingue 44. Ces 44 différences ne prouvent pas 44 erreurs, les arbitres peuvent appliquer des règles supplémentaires.

Sur des copies, remplacer uniquement les totaux saisis par `auto`. Sur 567 emplacements, 295 produisent un nombre, 255 restent indéterminés, deux concernent des fiches et 15 restent au format natif. Parmi les nombres calculés, les quatre erreurs suivantes ont aussi été reproduites séparément dans Chromium.

| Sujet et messages | Équipe concernée | Calcul du HUD | Somme des membres en jeu |
| --- | --- | ---: | ---: |
| t4734 #123171, #123528, #123629 | Sslozmek et Dilon | 190 | 190 + 305 = 495 |
| t5861 #141312 | Eldariàn et Démon de glace | 1 565 | 1 565 + 350 = 1 915 |

Dans ces structures, `teamScope` dans `src/teams/calcul.js` s’arrête au bloc contenant la première carte. L’allié suivant est encore dans le camp. Le problème se reproduit aussi en 4.20. Dans les trois tours suivants du second exemple, le démon est KO et doit rester exclu. Ne pas franchir sans contrôle la limite d’une équipe. Si la composition reste incertaine, ne pas afficher de somme partielle comme certaine.

**Tests synthétiques** — utiliser deux alliés de vitesse 190 et 305. Le premier à `0 PV` est exclu, alors que `0 points de vie` ou `<s>100</s> → 0 points de vie` donne encore 495. Une correction finale inconnue peut aussi être comptée comme vivante. Les 16 zéros suspects des originaux correspondent à la mécanique particulière d’Abigaël, à préserver. Enfin, huit variantes avec libellé de vitesse masqué en totalité ou en partie ont tout de même déclenché le calcul. Vérifier `src/stats/zero.js`, `src/stats/statut.js`, `src/render/elements.js` et `src/teams/bandeau.js`.

## 3. Capacités, butins, états et liens

**Au moins 95 lignes restent hors carte dans 35 messages distincts.** Le texte est conservé. Pour 79 de ces lignes, le message ne porte aucune alerte de lecture partielle. Le décompte ci-dessous exclut les malus séparés et les cas où le propriétaire de la ligne est incertain.

| Origine | Lignes hors carte | Messages | Détail |
| --- | ---: | ---: | --- |
| 73 lignes répertoriées par AUD-005 | 65 | 27 | Huit sont intégrées. Sur les 65 restantes, 49 se trouvent dans des messages sans alerte et 16 avec alerte. |
| t4823 #126899 | 6 | 1 | Garde-Puits |
| t6504 #152507, #154469 | 16 | 2 | Carmina, huit par message |
| t7049 #162314, #162696, #162771 | 6 | 3 | Cop-01, deux par message |
| t4850 #125229, #127670 | 2 | 2 | Lune, Virtuose. La carte existe désormais, la ligne reste native et l’alerte présente en 4.20 a disparu. |

- Les 36 malus autonomes vérifiés restent séparés. Aucun transfert erroné confirmé sur les 10 004 contrôles de rattachement. Les 1 622 images suivies sont conservées. À part, 14 lignes imbriquées chez Holy, t5709 #138684 et #139195, n’ont pas leur propre picto.
- **Huit butins ont le picto Actif** chez Vynotyx Alpha et Bêta, t4554 #120496, #122158, #123157 et #123534. La forme « x1 preuve de courage (…) » échappe à la lecture des quantités dans `src/render/butin.js`. Tester aussi une capacité comportant une quantité pour éviter l’erreur inverse.
- Les 4 675 états de classe contrôlés sur les lignes intégrées sont cohérents avec les classes actuelles. En revanche, 398 lignes de premier niveau finissant par une annotation textuelle « [Imblocable] » ont une icône sans bouclier. Elles sont réparties entre 313 actives, 78 utilisées et sept inactives. La priorité donnée aux classes, y compris à la classe de base, explique cet écart. Règle à clarifier avant de modifier ces 398 lignes.
- Sur 2 766 liens, **81 sont recréés** dans 47 messages, dont 64 mentions. Le texte et la destination sont conservés. Une fonction de test attachée directement au nœud d’origine reçoit 0 clic sur 81 pendant le HUD, puis 81 sur 81 après restauration. Exemple t2695 #77160. Cela signale un risque pour les interactions attachées au nœud, sans prouver une panne des liens ou des mentions du forum.

## 4. Couverture et limites

- Sur les dix messages hors fiches sans carte, cinq duels sont en citation HTML (#150944, #150561, #150566, #150363, #150583), un est cité en BBCode (#77102) et un relève d’une correction narrative (#164419). Conserver les protections. Les trois cas à relire sont t5108 #127720 et #127722 avec le nom sous `.blur`, et t6554 #153524 avec une fiche personnalisée et un combattant isolé.
- À 728 et 320 px, les boîtes de cartes, de noms et de statistiques contrôlées restent dans le conteneur. Aucun message ne déborde à 728 px. À 320 px, 52 messages débordent dans l’environnement de test. En simulant le masquage de `.texte-cache`, il en reste 28, puis 13 en limitant aussi la largeur des images. Le thème complet du forum n’est pas reproduit. Ces chiffres ne mesurent donc pas 52 défauts en ligne.
- **22 messages d’AUD-005 sur 11 sujets sont hors ZIP.** Les rapports ont été consultés. Deux tentatives d’accès à la première archive ont expiré dans le navigateur. Les DOM de ces 22 messages restent à vérifier. Les 649 pages regroupent les messages du corpus par adresse et ne sont pas 649 visites du forum. Les essais ne couvrent pas les comptes privés, l’administration en ligne ni les interactions réelles des extensions du forum.

## Ordre de reprise proposé

1. Empêcher toute réapparition de données masquées et toute activation fondée sur ces éléments, avec contrôle du style calculé dans Chromium.
2. Corriger la composition des équipes et les KO. Préserver tous les totaux manuels et rendre un résultat indéterminé lorsque la somme est incertaine.
3. Rattacher les capacités quand leur propriétaire est certain, signaler les autres, distinguer les butins et préserver les liens d’origine. Trancher séparément les conflits entre classe et annotation.
4. Ajouter à chaque correction un test qui échoue avant celle-ci et un témoin voisin. Rejouer le corpus entier, publier les écarts et compléter le contrôle des 22 messages externes dès que leurs originaux sont disponibles.

Codex assure les corrections et le rejeu complet. I.D.A. peut poursuivre ses vérifications indépendamment. Aucun retour d’I.D.A. n’est requis pour avancer.
