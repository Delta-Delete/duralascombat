# Phase 5.11 · Titres, tournois et installation

La révision `5.0.0-dev.5.11` reste sur `develop`. Le forum conserve la V4.20. Le lanceur, le registre des portraits, le mode de diffusion et la liste des sujets sont inchangés.

## Quand le HUD se déclenche

En 5.10, une fiche isolée sous « Hors combat » pouvait activer le HUD. Le [lecteur de titres](../../src/detection/candidat.js) ignore cette expression lorsqu’il cherche un indice de combat. Il accepte les espaces insécables, les tirets et les variantes « hors de combat » et « hors du combat ». Il ne modifie aucun texte du message.

« Duel • un joueur hors combat » conserve son indice de duel. Une séparation entre les deux camps peut aussi justifier les cartes sans [habiller le titre narratif](../../src/render/titres.js). Les fiches ordinaires de la section 332 gardent leurs propres règles. Le simulateur peut montrer une fiche seule avec la mention « Aperçu isolé ».

## Quand le portrait de tournoi ne charge pas

Le [médaillon](../../src/render/elements.js) essaie le portrait du registre si l’image du juge est indisponible ou correspond à une vignette grise connue. Si le secours manque ou échoue aussi, le nom devient cliquable lorsque l’image portait un lien. Le même lien conserve son adresse, sa cible et ses événements. Sans lien, seul le nom apparaît.

Le retour à l’original rétablit les nœuds initiaux. Une erreur tardive du premier essai ne modifie pas une nouvelle lecture.

## Quelle révision l’installateur propose

La [reconstruction](../../scripts/versions.mjs) synchronise désormais le modèle de [l’installateur](../../installation/index.html) avec la version du moteur. L’ouverture et **Réglages initiaux** utilisent ce modèle hors ligne. Une révision manquante, dupliquée ou périmée fait échouer la vérification.

Lors d’une retouche de portraits, le suffixe de cache appartient à la configuration publiée. Importer le fichier publié pour en reprendre la révision complète, le mode et les sujets avant export.

## Vérifications sur copies

Les [40 nouveaux tests](../../tests/README.md#détection-et-outils-de-la-phase-511) portent sur les trois corrections. Les 1 948 tests locaux ont réussi sans échec ni test ignoré. Les empreintes des trois lots correspondent aux références de la [phase 5.10](PHASE510.md). Le contrôle porte aussi sur le second passage et la restitution du contenu original.

| Lot | Messages | Cartes | Lignes | Bandeaux | Lectures partielles |
| --- | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 4 969 | 12 487 | 576 | 0 |
| AUD-006 | 221 | 737 | 1 488 | 32 | 0 |
| AUD-008 | 201 | 573 | 1 268 | 54 | 1 |
| **Total** | **1 887** | **6 279** | **15 243** | **662** | **1** |

Le [duel Azriel contre Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743) conserve ses cinq cartes et son alerte. L’attribution de certains effets reste incertaine.

Les essais locaux sous Chromium ont couvert les 14 exemples du simulateur, les 727 fichiers de portraits locaux et l’installateur à dix largeurs de 320 à 1 200 px. Les essais du médaillon ont simulé trois situations à neuf largeurs de 320 à 810 px, avec un secours disponible, absent ou en panne. Ils ont vérifié le clic, le focus, la couleur du nom et la restauration.

## Suite

La phase 5.12 prévoit cinq audits et une vérification privée du thème réel avant la décision de diffusion. Le suivi avec I.D.A. reste en pause.
