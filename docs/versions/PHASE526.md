# HUD 5.26 · Revue des 36 rapports d’I.D.A.

La révision `5.0.0-dev.5.26` prolonge la [5.25](PHASE525.md) sur `develop`. La diffusion du forum reste en 5.22. Le mode, les dix sujets d’essai, le lanceur et les styles sont inchangés.

Le [suivi des rapports](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/AUD-001-036.md) couvre AUD-001 à AUD-036, y compris les deux annexes d’AUD-005. Sur [164 dossiers](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/DOSSIERS-001-036.md), 44 sont corrigés, 78 vérifiés et 9 protégés. Il reste 30 dossiers partiels et 3 exemples à vérifier sur le forum en session membre. Chaque décision porte sur le point signalé. Une même page peut aussi contenir une anomalie différente.

## Comparaison des messages publics

Les 161 dossiers publics renvoient à 832 messages distincts. Chaque corps de message est rejoué dans Chromium avec les deux moteurs, le registre de la version examinée et les styles du HUD.

| Mesure | 5.25 | 5.26 |
| --- | ---: | ---: |
| Messages avec au moins une carte | 716 | 801 |
| Cartes | 3 648 | 3 993 |
| Lignes de premier niveau, notes comprises | 7 653 | 8 274 |
| K.O. | 315 | 330 |
| Bandeaux de vitesse | 324 | 329 |
| Messages avec lecture partielle ou fiche signalée non convertie | 117 | 70 |

Les deux lectures consécutives doivent donner le même résultat. Après retrait, le contenu et l’identité des nœuds doivent être identiques à ceux d’origine. Aucune carte ne doit apparaître dans les citations, signatures, spoilers, zones masquées ou cartes tierces protégées. Les listes imbriquées ne comptent pas comme de nouveaux effets. Les 31 messages sans carte comprennent des témoins protégés et des cas qui restent ouverts.

## Changements à vérifier

| Famille | Comportement contrôlé |
| --- | --- |
| [Terrain maritime](../../tests/archives/terrain-marin.test.mjs) | Les cinq tours affichent 10, 12, 12, 6 et 7 cartes. Les effets de terrain suivent leur propriétaire. La rayure du thème ne transforme pas un chiffre corrigé en K.O. |
| [Renforts](../../tests/capacites/renforts-decrits.test.mjs) | Le Général perrack retrouve sa fiche sur les deux tours. Les triplets à l’intérieur des descriptions restent du texte. |
| [Captures](../../tests/archives/chasses.test.mjs) et [jauges](../../tests/archives/jauges.test.mjs) | Le Dard venimeux reste sur la Manticore, y compris quand Forumactif enlève le saut de ligne. Les conditions de victoire, l’apprivoisement et la vitalité restent distincts. |
| [Invocations et annotations](../../tests/archives/annotations.test.mjs) | Le blocage de Sponk reste sur le lanceur. Le Mirage intercalé ne retire aucune vitalité au porteur. Les images rémanentes isolées ne gagnent aucune vitesse. |
| [Anciens duels](../../tests/archives/classes-duel.test.mjs) et [oppositions](../../tests/archives/oppositions.test.mjs) | Une classe générique ne détermine pas une race. La dernière capacité reste dans son camp quand le séparateur est dans une puce. Giscard conserve ses 1 000 PV et son retrait du combat. |
| [Premières fiches](../../tests/archives/valeurs-anciennes.test.mjs) et [notes de partitions](../../tests/archives/notes-partitions.test.mjs) | Les choix du volet du Barde restent dans leur capacité. Les consignes de dé et de délai restent des notes. |
| [Identités](../../tests/portraits/identites-526.test.mjs) | Le registre passe à 997 identités, dont 727 illustrées, et 390 alias. Les 39 fiches ajoutées restent sans portrait. |
| [Réserves](../../tests/archives/reserves.test.mjs) | Les manœuvres des capitaines, le ralliement en texte libre et les vies du totem passent sur les exemples anonymisés. La vérification des vrais messages reste ouverte. |

## Contrôles de régression

- Les [règles historiques](ARCHIVES.md) couvrent 292 messages de 109 sujets. Les 127 nouvelles adresses sont vérifiées avec un témoin positif et des contrôles de contexte. L’adresse seule ne suffit pas à reconnaître un combat.
- Le contrôle avec le thème et les scripts du forum utilise 75 pages publiques de 72 sujets, soit 1 084 messages distincts. Les 153 messages dont les mesures changent sont tous présents. Les cartes et leurs en-têtes sont mesurés à sept largeurs de 320 à 1 920 px. Le forum garde sa largeur minimale. Les notifications sont simulées.
- Les [trois lots historiques](../../scripts/lots-corpus.mjs) ont leurs propres manifestes et un registre figé. Ils se recoupent avec les contrôles ci-dessus. Il ne faut pas additionner les effectifs. Les [comparaisons individuelles](../../scripts/corpus.mjs) conservent les anciennes références et vérifient en plus les valeurs de Sponk, le blocage de son invocation et le retrait de Giscard.
- Pour refaire le contrôle local, installer les dépendances avec `npm ci`, lancer `npm run build` puis `npm run validate:tous -- <dossier-parent-des-trois-lots>` avec Chromium. Les corps de messages et les archives ne font pas partie du dépôt.

## Résultats de la validation

Les 2 455 tests passent. Les contrôles Chromium portent aussi sur 26 scénarios à neuf largeurs et le décodage des 727 fichiers de portraits. Les [témoins publics](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/temoins-526.json) des deux versions sont vérifiés séparément dans Chromium.

| Lot | Messages | Cartes | Lignes | Bandeaux | Messages partiels |
| --- | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 4 975 | 12 487 | 582 | 0 |
| AUD-006 | 221 | 737 | 1 488 | 37 | 0 |
| AUD-008 | 201 | 585 | 1 304 | 57 | 1 |
| Total | 1 887 | 6 297 | 15 279 | 676 | 1 |

Sept messages expliquent la différence des empreintes de rendu avec la 5.25. Sponk reprend sa propre carte sur trois tours d’AUD-003. Dans AUD-008, le tour 99081 retrouve onze cartes et 35 lignes. Les trois rubriques de Songe Syrzyal contenant uniquement `///` cessent chacune de produire une capacité active. Les lignes des adversaires restent contrôlées. L’unique lecture partielle des lots historiques reste le [duel d’Azriel et Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743).

## Avant diffusion

Reprendre d’abord les combats incomplets des sujets 4496 et 4493, les K.O. des sujets 5220 et 5486 et le groupe de Ma’ui en 6870. Vérifier les trois réserves dans une session membre autorisée. Garder les [contrôles de publication](PHASE524.md#avant-publication) et traiter les nouveaux rapports séparément.
