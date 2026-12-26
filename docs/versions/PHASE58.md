# Phase 5.8 · K.O. et vitesses d’équipe

La version `5.0.0-dev.5.8` est préparée sur `develop`. La diffusion du forum reste en V4.20. Le lanceur, le registre de portraits et les données des arbitres sont inchangés.

## Décisions de lecture

Le juge garde la main sur tout bandeau saisi. Le HUD remplace uniquement le mot `auto` dans une annonce de combat reconnue. Un combattant clairement K.O. ne contribue plus à la vitesse. Si le lecteur ne sait pas si un allié doit compter, la somme est suspendue pour ce groupe.

| Premier combattant à 190, allié à 305 | Résultat demandé avec `auto` |
| --- | --- |
| `K.O (-1104)`, `K.O (5104 de base)`, `KO (0 PV)` ou `0 PV (KO)` | 305 |
| Ancienne valeur barrée, puis flèche et `0 PV` | 305 |
| `KO si échec` ou `KO (au prochain tour)` | 495 |
| `0 (+20/t)` sans autre indication de défaite | 495 selon la convention existante |
| `??? PV`, `???/100`, `0 ➜ ?`, `0 %` ou `0 - 20` | Calcul indisponible |
| Vitesse barrée, double vitesse ou modificateur non résolu | Calcul indisponible |

[La lecture des PV](../../src/stats/statut.js) distingue les annotations chiffrées, les conditions, les pertes du juge et les anciennes valeurs barrées. Une puissance ou un indice ne complète pas artificiellement un nombre. [Les cas à zéro](../../src/stats/zero.js) gardent leurs règles propres, notamment l’invocation intouchable et les pertes rouges après un nom barré.

Le moteur reconnaît quatre K.O. supplémentaires sur les archives, trois pour Ptchit’Zap et un pour Jahiel Rougelame. Leurs textes et les totaux publiés restent intacts. Les règles de lecture ne dépendent ni de leurs noms ni des adresses des messages. Les identifiants des quatre témoins figurent uniquement dans les contrôles de cette phase.

## Visibilité et périmètre des équipes

- [La vérification du thème](../../src/detection/visibilite.js) lit les styles calculés sur la page, les descendants et les parents avant les premières réparations. La mise en carte peut en effet modifier les sélecteurs CSS applicables. Si la conversion risque de révéler une donnée ou de valider un groupe ambigu, le message conserve son HTML natif.
- [Le calcul](../../src/teams/calcul.js) vérifie à nouveau les champs après construction. Une vitesse masquée par une règle qui cible uniquement les cartes ne peut plus fournir un total. Les aperçus détachés restent utilisables. Le contrôle porte sur l’état de la page au moment de la lecture.
- [Le lecteur de collage](../../simulateur/lecture.js) garde le sens d’une barre mêlée à d’autres styles et la coupure des nombres masqués par certaines balises BBCode. Il n’importe pas la feuille de style de la page source.
- [Les anciens duels](../../src/legacy/suites-duel.js) acceptent la demande automatique dans un bandeau de meute absorbé par une puce. Dans le [format à deux camps nommés uniquement par le titre](../../src/teams/bandeau.js), les deux valeurs doivent être chiffrées ou toutes deux automatiques. Une paire mixte dans ce format ancien reste native.

## Contrôles sur copies

Le [rejeu privé](../../tests/README.md#corpus-privé) utilise les 1 887 messages avec leurs 6 138 cartes. Il contrôle l’identité des nœuds, le deuxième passage et la restauration. Les 659 bandeaux de 453 messages ont tous été renseignés par les juges. Aucun chiffre publié n’a été remplacé.

Pour tester les demandes automatiques, [un essai supplémentaire](../../scripts/equipes-auto.mjs) remplace chaque valeur simple par `auto` sur une copie restaurée. Il vérifie la composition des groupes, les statuts, la somme ou le motif d’abstention, l’affichage et la restitution. Une valeur contenant une correction barrée reste intacte.

| Lot | Bandeaux | Sommes affichées | Calculs suspendus | Fiches sans calcul | Correction conservée |
| --- | ---: | ---: | ---: | ---: | ---: |
| AUD-003 | 576 | 343 | 229 | 3 | 1 |
| AUD-006 | 31 | 12 | 19 | 0 | 0 |
| AUD-008 | 52 | 18 | 34 | 0 | 0 |
| Total | 659 | 373 | 282 | 3 | 1 |

Les 282 abstentions se répartissent entre 114 modificateurs, 101 limites d’équipe ambiguës, 38 groupes mal délimités, 23 retraits, 4 lectures partielles et 2 vitalités incertaines. Cette mesure sur copies ne prescrit aucune correction aux chiffres des arbitres.

Les tests publics couvrent les [K.O. et les groupes](../../tests/stats/hors-combat.test.mjs), la [meute](../../tests/archives/suites-duel.test.mjs), les [collages](../../tests/simulateur/collage.test.mjs) et [67 cas CSS sous Chrome](../../tests/rendu/visibilite.test.mjs). Le lanceur a aussi été essayé hors ligne, avec des styles de contrôle. Une vérification privée du thème en conditions réelles reste à faire avant diffusion.

## Suite proposée

1. Fiabiliser la suppression de la dernière fiche d’un lot et empêcher la maintenance de conclure à une absence lorsque l’annuaire est tronqué. Aligner la limite de longueur des noms entre maintenance et éditeur.
2. Examiner les deux omissions de Rabclaw, les 92 lectures partielles et les 34 autres présentations restées natives à qualifier. Traiter les motifs communs en conservant les blocs ambigus. La proposition de correction sous spoiler doit rester native.
3. Revoir l’activation sur « Hors combat », le lien du portrait de tournoi lorsque les deux images échouent et la version par défaut à l’installation.
4. Rejouer les cinq audits, vérifier le vrai thème en privé, puis faire relire le bilan avant toute diffusion. Le suivi reste en pause.
