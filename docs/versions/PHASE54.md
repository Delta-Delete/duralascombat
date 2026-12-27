# Phase 5.4 · Fiches, exceptions et lisibilité

Révision `5.0.0-dev.5.4`, après la [reprise des 140 messages](PHASE53.md). Le lanceur du forum et le registre des portraits restent inchangés.

## Les quinze messages examinés

Sur les 82 messages de fiches du corpus, les cinq lectures partielles ont une explication. Les [règles de fiche](../../src/parser/fiches.js) utilisent le bloc de code comme limite de lecture. Les valeurs proposées à la copie ne remplacent jamais les valeurs publiées.

| Fiche | Résultat |
| --- | --- |
| Milena | Quatre capacités. L'invocation Tapis Volant, prise dans la dernière puce, retrouve sa propre carte avec 700 PV, 700 en vitesse et 700 en dégâts. |
| Zev | Dix lignes dans une seule balise italique. |
| Asmodeum et Oralia | Une note et un effet chacun. Le livre de partitions reste accessible. |
| Sérina Cendrelame | Le tiret suivi d’une barre oblique indique une rubrique vide. Le nom dans le code à copier est ignoré. |

Les douze capacités sans indication d’état demeurent signalées comme telles. Les [tests de fiche](../../tests/activation/fiches.test.mjs) couvrent aussi les contre-exemples.

Dix messages de l’échantillon combat restent au format du forum. Cinq contiennent une citation HTML, un autre une citation BBCode non refermée. Deux masquent un nom. Les deux derniers sont un récit sans triplet et une carte personnalisée. Les transformer exposerait une information masquée, reprendrait un exemple cité ou modifierait une présentation volontaire.

## Entretien du lecteur

- [Revue des exceptions](REVUE54.md) avec suppression de la règle de fin de rubrique sur trois tours. Il reste 27 règles pour 99 adresses distinctes, sans ajout de sujet. Les essais sur les HTML originaux couvrent 98 des 113 adresses historiques. Pour les 15 autres, seuls les essais synthétiques sont disponibles.
- [Zones réservées](../../src/detection/exclusions.js) partagées entre les lecteurs. Une [fiche autonome](../../src/detection/autonomie.js) peut jouxter un fragment ignoré. Les lecteurs qui reconstituent un combat entier refusent ce cas. Le moteur reconnaît les cartes qu’il vient de produire par leur identité.
- Les [anciens séparateurs](../../src/core/message.js) déclenchent la vérification des triplets complets seulement si leur forme est présente.

## Vérification

Sur les 1 465 originaux AUD-003, seules les cinq fiches visées changent. La comparaison porte sur les cartes, leur ordre, les statistiques, les états, les portraits, les butins, les équipes et les alertes. Le [rejeu](../../tests/README.md) relève 4 967 cartes, 12 271 lignes et 576 bandeaux. Les 22 duels complémentaires sont contrôlés séparément.

Les 24 dépassements d’encarts de juge à 728 px disparaissent. Les 72 encarts ont été ouverts au pointeur à 320 et 728 px. Quinze illustrations de fiche se réduisent à la largeur disponible. À 320 px, huit signatures et un extrait de code dépassent déjà dans l’original. Le HUD laisse ces neuf zones intactes.

- Empreinte du moteur — `07fc0cd9732625d797155cc26c81761cce2fd020bd8092b120fcdf96bb33045b`
- Empreinte du rejeu — `e828237153e5c350d264d1ca9275769f7d510856444497c8d46a2fe557708195`
