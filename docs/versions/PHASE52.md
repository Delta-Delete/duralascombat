# Phase 5.2 · Fiabilité du rendu en combat

La révision `5.0.0-dev.5.2` reprend les défauts de [SOC-008](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/SOC-008-contre-audit-5-1.md). Elle conserve le lanceur Forumactif, les couleurs des races, les données des portraits et la liste des exceptions historiques. Les arbitrages existants ne demandent aucune modification.

## Décisions de lecture

- Les [protections](../../src/detection/exclusions.js) s’appliquent aux titres, aux champs de statistiques, aux séparateurs et aux libellés de vitesse. Une balise BBCode brute non refermée protège la suite du message. Le lecteur coloré examine le titre en tant qu’élément pour éviter de concaténer « Combat » et le nom suivant.
- La [vitesse d’équipe](../../src/teams/calcul.js) ne remplace que la valeur `auto`. La fin d’un bloc contenant le titre commun peut laisser un allié en dehors de ce bloc. Une séparation ou un nouveau bandeau arrête toujours la lecture. Les malus reconnus restent autonomes. Une correction de PV illisible empêche de donner une somme certaine.
- Les [suites de capacités](../../src/abilities/suites.js) ne sont examinées qu’après validation de la fiche. Les précisions repliables gardent leurs nœuds et leur ordre. Une ligne barrée sans état reste barrée. Une attribution incertaine laisse le texte en place et peut produire une alerte.
- Pour les [pictogrammes](../../src/abilities/etats.js), la mention finale visible `[Imblocable]` complète une capacité active, utilisée ou inactive. Les classes de vol et de blocage ont priorité. Les extraits de code, sous-listes et spoilers ne transmettent pas leur état à la ligne parente.
- Les [butins](../../src/render/butin.js) chiffrés acceptent une équivalence entre parenthèses. Le texte du juge reste intégral. Les [liens d’archive](../../src/render/liens.js) reprennent les nœuds d’origine une fois la conversion validée, ce qui conserve les interactions du forum.

## Vérification de la révision

[Procédure et corpus](../../tests/README.md#corpus-privé) · [Masquage](../../tests/activation/masquage.test.mjs) · [Vitesses et KO](../../tests/stats/vitesses.test.mjs) · [Capacités](../../tests/capacites/listes-imbriquees.test.mjs) · [Liens et butins](../../tests/archives/liens-et-butins.test.mjs)

Le corpus contient 1 465 messages publics archivés, dont 82 fiches. Le contrôle utilise le lecteur isolé, le pilote avec navigation et une vérification complémentaire dans Chromium. Les comparaisons portent sur chaque occurrence de combattant. L’identité des liens est contrôlée pendant le rendu, puis celle des nœuds lors de la restauration.

| Mesure | Phase 5.1 | Phase 5.2 |
| --- | ---: | ---: |
| Cartes | 4 781 | 4 781 |
| Capacités et notes de premier niveau | 11 614 | 11 728 |
| Totaux manuels préservés | 567 | 567 |
| Messages de combat portant une alerte de lecture partielle | 119 | 118 |

Les 95 lignes ciblées ont leur propriétaire et un état. Les 14 puces imbriquées de Holy sont marquées à leur niveau et les 36 malus témoins restent séparés. Les huit lignes de butin de Vynotyx n’affichent plus le picto Actif. Sur les 398 lignes dont le texte global finissait par « Imblocable », 394 obtiennent un bouclier. Dans les quatre autres, le marqueur appartenait à une puce à l’intérieur d’un spoiler.

Sur copies avec le seul total remplacé par `auto`, les trois tours de t4734 donnent 495 et le tour #141312 de t5861 donne 1 915. Les trois tours suivants conservent le démon KO à l’écart de la somme. Les totaux saisis par les juges restent prioritaires, y compris si les règles du combat donnent un résultat différent de l’addition simple.

La vérification ne couvre pas les 22 messages hors ZIP d’AUD-005. Les alertes partielles restent utiles pour les mises en page ambiguës. À 320 px, certains contenus d’origine extérieurs aux cartes, dont des illustrations et des blocs à largeur fixe, débordent toujours dans le banc de test. Le HUD laisse leur présentation au forum.

- SHA-256 du moteur assemblé — `02c5fa2e38fbc322515f96954fb25b19ebee6ee190bb9ea7e8055a81443d2d61`
- Empreinte du rejeu — `5fa6942c613809691951c8aa93cce681b61f0c529fccfde3f88d9f6d164141b1`
