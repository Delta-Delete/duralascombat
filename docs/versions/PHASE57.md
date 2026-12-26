# Phase 5.7 · Galeries et capacités

La révision `5.0.0-dev.5.7` reste sur `develop` pour relecture. Le forum reste en V4.20. Le lanceur, le registre, les fichiers de portraits et les cadrages existants sont inchangés.

## Pourquoi les portraits disparaissaient

Les galeries appelaient le pilote du forum sur une grille encore cachée. Joueurs et Bestiaire utilisaient aussi un titre invisible pour simuler un combat. Le filtre de la V5 excluait ces éléments, comme il doit le faire dans les messages. Les illustrations étaient disponibles mais les cartes n’étaient jamais construites.

[Le module des galeries](../../galeries.js) charge la révision, le moteur, la feuille de style et les données. Il construit chaque aperçu hors de la grille, puis insère les cartes terminées. Une recherche sans résultat, un changement de page ou de mode suivent le même chemin. Une fiche absente du relevé conserve son entrée. Une entrée sans illustration garde son nom et son accès à l’éditeur.

| Galerie | Cartes | Avec portrait | Sans portrait | Pages |
| --- | ---: | ---: | ---: | ---: |
| Joueurs | 485 | 397 | 88 | 41 |
| Bestiaire | 314 | 282 | 32 | 14 |
| Renforts | 159 | 48 | 111 | 14 |
| Total | 958 | 727 | 231 | 69 |

Le parcours local sous Chromium à 320 et 1 366 px a retrouvé chaque carte, sans adresse erronée ni débordement horizontal constaté. Le réseau était simulé. Le [contrôle Chrome sur le dépôt complet](../../scripts/portraits-chrome.mjs) charge et dessine les images locales réelles. Il vérifie qu’elles sont lisibles, sans juger les cadrages.

## Une seule lecture des états

[Le vocabulaire commun](../../src/abilities/statuts.js) répond à deux questions. Quel est l’état du tour et la capacité est-elle imblocable ? Les [règles du DOM](../../src/abilities/etats.js) vérifient à quelle ligne appartient le marqueur. L’icône, le texte accessible et la légende utilisent le même état.

- Une classe d’action explicite est prioritaire. `annulée` et `bloquée` donnent « Bloqué ». `inactif` et `inactive` donnent « Inactif ». Sans indication, une capacité ordinaire reste active.
- Un marqueur final isolé peut compléter la ligne. Le bouclier se combine avec « Utilisé » ou « Inactif ». Un blocage ou un vol garde son propre picto.
- Une barre seule ne signifie pas un blocage. Une mention en pleine phrase, un lien, du texte caché ou une sous-liste ne doivent pas fournir l’état de la ligne parente. Les lignes réservées au thème gardent leur traitement.
- L’[éditeur](../../editeur/apercu.js) utilise le moteur assemblé avec la feuille commune. Il partage [le lecteur de collage](../../simulateur/lecture.js) avec le simulateur et [la lecture des fiches](../../sources-fiches.js) avec Joueurs et Bestiaire. Si un lien devient du texte simple dans une fiche, l’état reconnu avant conversion peut être conservé dans l’aperçu. Le forum n’expose pas cette commande.
- L’import d’un combattant isole ses mesures, son aura et ses capacités. Un bandeau d’équipe ne remplace plus sa vitesse. En cas de plusieurs combattants ou de nom incompatible, l’éditeur demande une fiche unique plutôt que de mélanger les données.

## Résultats sur les archives

| Lot | Messages | Cartes | Lignes directes | Bandeaux | Messages signalés partiels |
| --- | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 1 465 | 4 967 | 12 487 | 576 | 0 |
| AUD-006 | 221 | 692 | 1 275 | 31 | 58 |
| AUD-008 | 201 | 479 | 1 053 | 52 | 34 |
| Total | 1 887 | 6 138 | 14 815 | 659 | 92 |

Le [rejeu privé](../../tests/README.md#corpus-privé) vérifie séparément le moteur et le pilote avec navigation, la stabilité au deuxième passage et la restitution des éléments sources. Il vérifie trois manifestes distincts et inclut désormais les états imbriqués dans les empreintes.

La comparaison sous Chromium avec la 5.6 trouve 24 changements d’état au premier niveau. Dix lignes passent à « Bloqué », cinq à « Imblocable » et neuf à « Imblocable utilisé ». Un contrôle séparé de 63 messages avec listes imbriquées retrouve aussi deux « Protecteur » désormais inactifs. Aucun changement de texte, de combattant, de statistiques, de portrait ou de bandeau relevé dans la comparaison.

## Limites avant publication

Les 92 signalements partiels restent présents. Ce compteur exclut les omissions silencieuses. Les autres points des audits, notamment les K.O. annotés, les calculs de vitesse, les masquages dépendant du CSS des parents et les cas d’archives non reconnus, restent à traiter séparément. La suppression de la dernière fiche d’un lot dans l’éditeur doit aussi être vérifiée après rechargement. Le suivi reste en pause.
