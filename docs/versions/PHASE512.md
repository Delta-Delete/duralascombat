# Phase 5.12 · Dix audits du HUD de Dùralas

**Avis favorable à une mise en ligne après accord du propriétaire.** La révision `5.0.0-dev.5.12` reste sur `develop`. La diffusion du forum reste en V4.20. Le lanceur, le registre, les fichiers de portraits, le mode de diffusion et la liste des sujets sont inchangés.

Le point de départ est la [5.11](https://github.com/Delta-Delete/duralascombat/commit/6ab3a9074a82e6af60ab93a31f0746170a1c42fc). Les deux écarts encore signalés à la fin de [l’audit d’I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/b2324db711dee1973b2f97a7fdf542f3680d65df/audits/AUD-009-cinq-passes-v510.md) sont corrigés. Les tests de la [phase précédente](PHASE511.md) contrôlent toujours les titres narratifs, le lien du médaillon et la version de l’installateur.

## Résultats des dix audits

| N° | Domaine | Résultat après correction |
| ---: | --- | --- |
| 1 | Archives et restauration | 1 887 messages comparés à la 5.11. Les six variations attendues sont détaillées ci-dessous. Aucune carte ni ligne perdue. |
| 2 | Portraits des anciens duels | Cinq portraits rétablis dans quatre tours. Le camp A ou B laisse apparaître le portrait du joueur si le nom correspond exactement au registre et si le titre confirme le duel. |
| 3 | Capacités et attribution | 1 908 contrôles sur 108 messages synthétiques. Un marqueur complet après un lien reste lisible. Le lecteur ne recolle pas deux fragments séparés par un élément protégé. Accents décomposés, opacité et collage vérifiés. |
| 4 | Vitalité et vitesse | 456 contrôles. « Hors combat » dans les PV exclut le combattant du total. La somme témoin passe de 495 à 305. Un nombre négatif seul suspend le calcul sans prononcer de K.O. |
| 5 | Thème du forum | 29 cartes et 13 portraits sur deux pages de test à dix largeurs. Aucun débordement supplémentaire, aucune erreur de restauration. Essais complémentaires en colonne étroite. |
| 6 | Galeries | 69 pages, 958 identités, 727 images décodées, 260 alias et 62 filtres. Un changement de classe actualise aussi la recherche. 21 scénarios de données ou d’images indisponibles. |
| 7 | Simulateur | 14 exemples, 59 cartes et 280 combinaisons de largeur et de mode. Le médaillon peut essayer le portrait de secours. Si les deux images échouent, le lien reste utilisable et le compteur suit le résultat. |
| 8 | Éditeur | Cadrage, opacité, annulation et rétablissement, conflits entre onglets, quota, stockage de secours, import et export JSON et ZIP. 16 combinaisons de lots et 28 simulations de publication. |
| 9 | Annuaire et installation | Si une page expire, les écarts déjà observés restent disponibles. Un relevé incomplet ne déclare pas les absents disparus. Arrêt volontaire et reprise vérifiés. 24 configurations du lanceur testées. |
| 10 | Assemblage et régression | 1 966 tests locaux réussis, aucun ignoré, soit 18 tests de plus qu’en 5.11. Contrôle du fichier généré, des révisions des outils et des 727 fichiers de portraits sous Chromium. |

Les sondes complémentaires du navigateur et les cas synthétiques recouvrent en partie la suite automatisée. Ces chiffres ne s’additionnent pas.

## Comparaison des archives

| Lot | Messages | Avec cartes | Cartes | Lignes | Bandeaux | Messages modifiés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 1 445 | 4 969 | 12 487 | 576 | 2 |
| AUD-006 | 221 | 214 | 737 | 1 488 | 32 | 0 |
| AUD-008 | 201 | 196 | 573 | 1 268 | 54 | 4 |
| **Total** | **1 887** | **1 855** | **6 279** | **15 243** | **662** | **6** |

- Sur les messages publics 84705, 86828, 86897 et 87285, Songe Syrzyal retrouve son portrait. Zayn Awarth retrouve le sien sur le dernier. Aucun portrait n’est inventé pour Lexshia ou Mélaskholés.
- Sur les messages 164811 et 165101, le statut de Fungulvérisateur devient K.O. Le calcul donne 0 et le bandeau garde la valeur 1 publiée par le juge. Les 662 valeurs publiées sont conservées.
- Sur les copies en mode automatique, 384 sommes sont disponibles et 274 restent en attente. Trois bandeaux de fiches ne demandent aucun calcul. Une valeur barrée suivie d’une correction garde son contenu riche.

Le [rejeu](../../scripts/corpus.mjs) vérifie explicitement les six messages avant la comparaison des empreintes. Les numéros de messages ne figurent dans aucune nouvelle règle du moteur. La comparaison porte sur les données du rendu, les deux modes de lecture, les zones protégées, le deuxième passage et le retour aux nœuds initiaux. Un résultat inchangé n’atteste pas à lui seul que le sens de chaque texte est certain.

## Thème réel et limites

Le test privé sous Chromium 158 utilise une copie publique du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan), ses dix feuilles de style et leurs imports. Une seconde copie accueille quinze messages d’archives dans la même structure. Le lanceur et les ressources du HUD sont ceux de la candidate. Les scripts tiers sont désactivés et les appels de l’administration sont simulés.

Les fenêtres vont de 320 à 3 440 px. La page du duel conserve sa largeur minimale de 1 000 px avec ou sans le HUD. Pour éprouver les petits espaces, les 26 scénarios de [contrôle du DOM](../../tests/controles-dom.mjs) ont aussi été exécutés dans le thème, avec neuf largeurs de colonne de 320 à 810 px. La couleur est comparée à celle du nom avant conversion et la taille de l’image à la largeur utile après le retrait des marges internes. La légende, les états au clavier, les noms longs et les détails du juge restent lisibles.

Ces essais ne couvrent ni les sujets réservés, ni tous les navigateurs, ni la pile de scripts d’une session connectée. Le collage détaché ne dispose pas des feuilles de style externes du forum.

## Points conservés et reprise

Le [tour Azriel contre Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743) conserve cinq cartes et une alerte de lecture partielle. L’auteur de certains effets reste incertain. Parmi les 32 messages sans carte, les [quatre tours ambigus déjà étudiés](PHASE510.md) gardent leur présentation d’origine. Aucune attribution n’a été forcée.

La [procédure de test](../../tests/README.md#corpus-privé) utilise Node.js 24 et les trois lots conservés hors du dépôt public. L’empreinte SHA-256 de `hud.js` testée est `1ac25dff5e3af09a7df5c3af36c557aa309ada405696d70c34cbcd5abaf30d58`. Avant la diffusion, contrôler les branches et suivre la [procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md) une fois l’accord du propriétaire obtenu.
