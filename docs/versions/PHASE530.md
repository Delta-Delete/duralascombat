# HUD 5.30 · Rapports 040 et 041

Les [deux audits d’I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/AUD-040-041.md) regroupent treize dossiers. Le comparatif prend la [5.29](PHASE529.md) comme référence. Elle inclut déjà la correction des bonus d’Urua. Les mesures proviennent de copies publiques rejouées localement.

## Ce qui change

- La [Pierre carnivore et le Soldat spectral](../../src/legacy/durees.js) affichent les tours restants dans une jauge de durée. Le HUD conserve « Avalée », les pourcentages et les statistiques absentes sans en déduire un K.O.
- Les listes de Zev et Rowtag retrouvent leurs effets et leurs états explicites. Le spoiler de Rowtag reste accessible. Les mentions dans Rapidité ne divisent plus les fiches de [Koross](../../src/legacy/koross.js). Le calcul de vitesse s’abstient si un séparateur empêche d’établir la composition d’un camp.
- Les Mirages de Corbeau et d’Holith conservent leurs seuls PV et leurs annotations. Le portrait du joueur Corbeau est réservé à sa carte sur le message vérifié. Le double n’en hérite pas.
- À [Kanaan](../../src/legacy/kanaan.js), le lecteur vérifie les quatre triplets de statistiques avant de rattacher les noms sur une ligne isolée. Les butins restent hors des cartes. Les [Hybrides](../../src/legacy/hybrides.js) exigent les deux joueurs et le groupe adverse complet, y compris les vaincus barrés par le thème.
- Les alias « Archer Rabclaw » et « Éclaireur Rabclaw » utilisent les portraits existants. L’atelier les propose une seule fois et respecte les retouches puis les suppressions locales.
- Un autre message du lot 040, le 116364 du sujet 4368, retrouve la carte de l’Avatar de Lagmarù et ses cinq effets. Les trois annotations « +150/tour » et le « −280 » restent visibles sans modifier les chiffres publiés.
- En [autogestion](../../src/legacy/autogestion.js), les quinze tours de Thalwë affichent l’animiste et ses deux invocations. La quantité, la description et les statistiques de base d’une espèce ne suffisent pas à établir les PV actuels de chaque adversaire. Le texte du bestiaire reste visible avec un avertissement de lecture partielle.

## Contrôle des 82 pages

Sur 974 occurrences, 11 sont des rappels de messages. Les chiffres ci-dessous comptent chaque message une fois, sans thème, dans Chromium.

| Mesure sur 963 messages | 5.29 | 5.30 |
|---|---:|---:|
| Messages avec HUD | 90 | 117 |
| Cartes | 438 | 571 |
| Lignes de capacités | 634 | 851 |
| Portraits | 255 | 381 |
| K.O. | 51 | 91 |
| Bandeaux de vitesse | 44 | 44 |
| Jauges de durée | 0 | 9 |
| Messages avec lecture partielle | 23 | 15 |

Les quinze alertes concernent les tours autogérés de Thalwë. Une capacité sans état explicite conserve la mention d’état inconnu. Cette indication est distincte d’une conversion partielle.

## Reproduire les contrôles

Lancer `npm run check` dans le dépôt. Les [tests d’archives](../../tests/archives/) emploient des exemples réduits, vérifient la seconde lecture et contrôlent l’identité des nœuds restaurés. Les [tests de l’atelier](../../tests/staff/lots.test.mjs) vérifient la migration des alias. Les fichiers HTML du forum restent hors du dépôt.
