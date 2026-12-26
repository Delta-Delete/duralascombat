# HUD 5.17 · Stabilisation avant diffusion

La révision `5.0.0-dev.5.17` succède à la [5.16](PHASE516.md) sur `develop`. Le lanceur, le mode `forum`, la liste des dix sujets, les portraits publiés et la feuille de style du HUD restent inchangés.

## Corrections

- **Atelier.** La [sélection des copies](../portraits.md#choisir-une-copie-après-une-panne) montre les deux registres locaux lorsqu’ils divergent. La copie inactive est conservée. Les tests couvrent les révisions indépendantes, une écriture dans un autre onglet et la récupération d’une copie illisible.
- **Navigation.** Le [pilote](../../src/detection/activation.js) compare l’identifiant du sujet à celui de la navigation du document ou, à défaut, au lien canonique du forum. Il abandonne le rendu si un script a changé de sujet durant le démarrage. Le même identifiant reste valide après normalisation du titre. Si le navigateur ne fournit aucune de ces deux références, un changement antérieur au démarrage du moteur ne peut pas être détecté. Le contrôle final de l’adresse reste actif.
- **Pages.** Les en-têtes de l’accueil et de la maintenance ne contiennent plus de numéro de version figé.
- **Assemblage.** Les notes de développement restent dans les [sources](../../src/README.md). La correspondance avec chaque ligne distribuée et le registre unique des exceptions sont vérifiés après assemblage.

## Poids au premier chargement

Octets compressés séparément avec `gzipSync` de Node.js 24. Les totaux comprennent le moteur, les styles, le registre des portraits et, le cas échéant, le décor. Les portraits individuels, la configuration, les en-têtes, le cache et le temps réseau sont exclus.

| Ressources | 4.20 | 5.16 | 5.17 |
| --- | ---: | ---: | ---: |
| Moteur JavaScript seul | 76 706 | 143 756 | 118 701 |
| Combat sans Vahresh | 486 213 | 244 642 | 219 587 |
| Combat avec le décor de Vahresh | 486 213 | 548 533 | 523 478 |

Le moteur diminue de 17,4 % par rapport à la 5.16. Par rapport à la 4.20, le chargement d’un combat sans Vahresh baisse de 54,8 %. Avec son décor, le total augmente de 7,7 %. Le JavaScript seul reste plus lourd que celui de la 4.20.

## Contrôles de la candidate

Sur une copie propre avec Node.js 24, la reconstruction est identique. Les 2 015 tests passent, dont 24 nouveaux. Chromium 158 vérifie 26 scénarios sur neuf largeurs de colonne ainsi que le chargement des 727 portraits. Les parcours complémentaires ci-dessous recoupent certains tests.

L’assemblage des 82 sources avec puis sans notes de développement donne le même arbre syntaxique, hors positions dans le fichier. L’empreinte SHA-256 du moteur distribué est `3b3d79a9f83aeaf88754e487ac6eb57c499142b6be93e1e57952be6441c3d7c4`.

Les trois empreintes des archives correspondent à la [référence 5.16](PHASE516.md#les-dix-audits-de-la-candidate) sur 1 887 messages, 6 279 cartes, 15 243 lignes et 662 bandeaux. Le tour partiel et les exclusions connues sont inchangés.

Sur une copie du duel public avec son lanceur et quinze scripts externes, les six parcours à dix largeurs conservent le résultat attendu. Le mode normal affiche six cartes, quatre portraits et deux bandeaux. Les trois changements de sujet qui laissaient démarrer le moteur en mode restreint sont désormais écartés. Les tests de migration entre la 4.20 et la 5.17 conservent les 958 fiches et les deux cadrages indépendants. Les deux exports JSON ont été relus et le choix a été vérifié sur 14 largeurs. Les 48 plans de publication de portraits et les 24 imports de configuration ont été simulés sans écriture sur le site.

L’[aperçu en session membre](../installation.md#vérifier-la-candidate-en-session-membre) permet d’essayer la version du clone dans un onglet isolé. Son routage a été vérifié sur la copie du forum. Le contrôle dans une véritable session membre et la décision de publication restent distincts.
