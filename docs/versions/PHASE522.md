# HUD 5.22 · Le thème du forum et les fiches historiques

Branche `develop` à partir de la [5.21](PHASE521.md). Le lanceur, le mode de diffusion, les sujets et les registres de données restent inchangés.

## Lecture des combats

Le thème barre le bloc de certains vaincus et certaines capacités dont le contenu peut inclure une invocation. La [détection](../../src/detection/visibilite.js) reconnaît ces deux formes. Une correction sur une statistique individuelle, un champ invisible ou un passage cité restent protégés.

Les 38 tours concernés retrouvent 143 cartes. Les sept cartes dont le vaincu a encore des PV positifs gardent leur valeur et portent l’indication de retrait. Les sommes publiées sont conservées. Les [tests dans Chrome](../../tests/rendu/visibilite.test.mjs) couvrent aussi la lecture répétée et la restitution des noms colorés.

## Cinq tours du contrôle AUD-012

Les règles exigent à la fois [l’adresse du message](../../src/legacy/adresses.js) et les marqueurs attendus. Les [tests des duels](../../tests/archives/duels-colores.test.mjs) et les [tests des capacités](../../tests/capacites/italiques-archives.test.mjs) incluent des variantes ambiguës.

| Sujet | Messages | Résultat |
| --- | --- | --- |
| 2242 | 66562 et 66577 | Deux cartes par tour. Chaque ligne du duel est dans sa propre balise. |
| 2249 | 66734 | Deux tourelles apparaissent avec la mention HORS-SERVICE. Aucun PV ajouté. La vitesse publiée reste à 565. |
| 5258 | 131146 et 132321 | Les capacités de Lariela et du Jeune Ent sont rattachées à leur fiche. La mention « État non renseigné » reste visible si la source ne précise rien. |

## Suivi et galeries

Le [lecteur](../../sources-fiches.js) exige un tableau unique pour les statistiques et contrôle les noms déclarés. Le [suivi](../../suivi-joueurs/suivi.js) retire les champs en conflit du relevé. Un échec de la nouvelle lecture efface les anciennes valeurs.

Le [module commun](../../galeries.js) conserve les fonctions de la 5.17. Les nouvelles pages chargent les [commandes de navigation](../../navigation-galeries.js) séparément. Lors d’un déploiement, rendre ce fichier disponible avec les nouvelles pages. En cas de retour en 5.17, le conserver tant que des pages 5.22 peuvent rester en cache.

## Vérifications avant publication

Depuis le clone avec les trois dossiers décompressés à côté, lancer `npm run validate:tous -- ..`. Le [guide des tests](../../tests/README.md#corpus-privé) détaille les noms et la validation d’un seul lot.

| Contrôle | Constat sur la candidate |
| --- | --- |
| Trois lots privés | 1 887 messages, 6 279 cartes, 15 243 lignes de capacités, 662 bandeaux |
| Rendu dans Chromium | Les 1 887 messages donnent le même HTML avec et sans la feuille principale du forum. Le HTML et les nœuds initiaux sont restaurés. |
| Pages publiques rejouées avec le lanceur | 26 pages, 414 messages distincts et 303 cartes après dédoublonnage des rappels. Les 196 portraits chargés, rappels compris, se décodent. Aucun débordement des cartes aux six largeurs testées, de 320 à 1 440 px. Deux témoins supplémentaires avec `?hud=off` restent natifs. |
| Suivi | 15 profils publics lus avec la race et la classe attendues. Les 15 essais avec une autre identité sont refusés sans conserver leurs champs. |
| Galeries | 69 pages, 958 identités et 727 portraits décodés. Les 12 combinaisons de pages et de moteur 5.17 et 5.22 fonctionnent avec le module de navigation disponible. |
| Décor et pictogrammes | La recompression des PNG économise 2 022 octets sur la feuille de style et 48 100 octets supplémentaires lorsque le décor de Vahresh est chargé, en mesure locale gzip. Les 20 captures comparées sur dix largeurs sont identiques. |

Les empreintes de rendu AUD-003 et AUD-006 restent inchangées. Sur AUD-008, la comparaison champ par champ avec la 5.21 isole uniquement le retrait de la Dame des Lames dans le message 90976 et de trois Sournoiseries dans chacun des messages 96128 et 97171. Les [contrôles du corpus](../../scripts/corpus.mjs) imposent les valeurs exactes et l’absence de K.O. sur ces sept cartes. L’empreinte passe de `8ca9c304…` à `7d616597…` sans modification des fichiers de référence privés.

### Limites du contrôle

Sur le [duel d’Azriel et Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth), les quatre tours affichent les statistiques d’Azriel et laissent les capacités complexes dans le message d’origine avec l’alerte « Lecture partielle ». Trois de ces tours étaient entièrement écartés avec le thème en 5.17. Les états absents de la source ne sont pas déduits.

Les pages proviennent de captures publiques, avec les scripts et les styles du forum. Les notifications ont reçu une réponse vide simulée. La largeur minimale du thème de bureau demeure sur petit écran. Effectuer un [essai en session membre](../installation.md#vérifier-la-candidate-en-session-membre) avant toute mise en production.
