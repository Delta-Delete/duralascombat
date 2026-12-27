# HUD 5.29 · Terrain et duels de capitaines

## Bonus et malus des anciens combats

Le [rapport 041](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/HUD-3454-96971-bonus.md) signale que les lignes d’Urua restent en dehors de sa carte sur [trois tours](https://www.lemondededuralas.org/t3454-ce-matin-un-lapin-a-tue-un-chasseur-pw-arkos-urua-ziel#96971). Le [lecteur des rubriques](../../src/legacy/rubriques.js) prend en charge le bonus global en pourcentage et la réduction de vitalité du terrain quand leurs formulations sont complètes. Il conserve les valeurs et les vitesses publiées sans appliquer de nouveau les pourcentages.

Les trois messages publics retrouvent chacun cinq lignes. Urua en reçoit deux, Arkos et Ziel une chacun, et l’archer garde sa Rapidité. Les lignes sans état explicite restent signalées comme telles. Les [tests de terrain](../../tests/archives/rubriques.test.mjs) contrôlent huit cartes par tour, 0, 2 puis 5 K.O., les notes de calcul et les butins. Une rubrique ambiguë reste lisible dans le texte d’origine.

## Duels de capitaines

Le contrôle en session membre de la [5.28](PHASE528.md) a montré que deux tours du [dossier D162](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/DOSSIERS-527.md#d162) restaient en texte d’origine. Les premiers tests fictifs ne reproduisaient ni les mentions insérées dans le titre par le thème, ni les noms en gras dans les manœuvres, ni la formulation de la dernière annonce.

La révision de développement `5.0.0-dev.5.29` complète le [lecteur des capitaines](../../src/formats/capitaines.js). Les deux mentions de profil doivent correspondre aux deux capitaines sous leurs bandeaux. Une manœuvre peut contenir un groupe en gras, avec une couleur de race. Les valeurs d’un effet restent dans sa description. L’annonce centrée qui indique quel capitaine commence reste en dehors des cartes.

Les [scènes fictives](../../tests/archives/reserves.test.mjs) couvrent deux tours, dont un avec une manœuvre bloquée. Chaque tour doit rendre deux cartes, huit manœuvres et deux bandeaux. Les dégâts restent des tirets. Les liens, les notes et les nœuds du forum doivent retrouver leur place après restauration. Les mentions incohérentes, les intitulés ambigus et les contenus masqués restent en texte d’origine.

Les tests ne contiennent ni extrait ni identifiant des messages réservés. La vérification finale sur les deux originaux en session membre reste à faire après diffusion de ce correctif.
