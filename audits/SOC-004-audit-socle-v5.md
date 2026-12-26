# SOC-004 · Audit des phases 1 à 4

Revue du 26 décembre 2026. Départ sur [6a61be0d](https://github.com/Delta-Delete/duralascombat/commit/6a61be0d070299cb75eb5761d61d21165321e9fb). Corrections sur [d0ce27cd](https://github.com/Delta-Delete/duralascombat/commit/d0ce27cd40713ec9583001dafc7329982362467d). Révision contrôlée [45f1f86e](https://github.com/Delta-Delete/duralascombat/commit/45f1f86e4f4fdb317182e4abab0759183acdcc8a), `5.0.0-dev.4.1` sur `develop`. [Résultats GitHub Actions](https://github.com/Delta-Delete/duralascombat/actions/runs/51893357737).

## Bilan

Le socle passe les contrôles ci-dessous après correction. La présentation peut avancer séparément. Le feu vert pour le forum reste distinct. La [phase 3 vérifiée par I.D.A.](SOC-002-verification-phase3.md) porte sur un moteur plus ancien. Le rejeu complet de la phase 4 est demandé sous AUD-003.

| Vérification | Résultat |
| --- | --- |
| Dépôt et intégrité | Les fichiers de développement testés ont les mêmes empreintes Git que ceux du commit. Le lanceur, les données, les fichiers de portraits et les outils d’administration ne changent pas depuis la V4.20. |
| Assemblage | Les 59 fragments reconstruisent le script livré. Contrôle du graphe d’inclusion, des déclarations et du contenu généré. |
| Archives | Les tests couvrent les 113 couples de référence. 14 passent par reconnaissance de forme, 99 restent ciblés. Aucune adresse de plus. |
| Registre | 958 entrées. Les 727 références d’images locales correspondent à des fichiers présents dans le dépôt. Les liens externes ne sont pas sondés. Les images absentes ne sont pas inventées. |
| Tests Node | 1 204 réussites sous Node.js 24, aucune omission. 400 tests du sous-ensemble archives et audits. |
| Chrome | 14 scénarios communs rejoués dans Chrome 159, dont le retour au HTML et aux nœuds initiaux. Focus du rappel et couleur du nom contrôlés. Largeurs de 320, 375, 420, 421, 550, 595, 596, 730 et 810 px avec un thème de test. |
| Extraits HTML d’origine | Les 6 extraits de la [phase 4](https://github.com/Delta-Delete/duralascombat/blob/45f1f86e4f4fdb317182e4abab0759183acdcc8a/src/PHASE4.md) ont été rejoués localement, avec et sans pagination. 20 fiches pour les six combats, deuxième passage stable et restauration du HTML identique. Les trois capacités de Lashgob restent sans état inventé. |

## Défauts constatés et corrections

1. **Activation et exclusions.** Un autre combat pouvait entraîner la transformation d’un message caché. Des liens dans des citations pouvaient valider à tort un sujet du répertoire. La sélection des messages est désormais vérifiée au début et à la fin du chargement. Les liens de navigation protégés sont ignorés. Une désactivation pendant le chargement est respectée. Un titre narratif avec « contre » ne se transforme plus à cause d’un autre combat.
2. **Calculs.** Un séparateur caché ou cité entre des alliés pouvait valider une somme tronquée. Le calcul devient indisponible si la limite est douteuse. Les PV intégralement barrés et les fragments séparés par un saut de ligne ne fabriquent plus un statut. Les totaux manuels restent intacts.
3. **Capacités.** Une mention explicite en fin de ligne ancienne pouvait être ignorée au profit d’un état actif. Les puces isolées et les listes jointives sont traitées avec leurs éléments d’origine. Des tests couvrent 61 puces, les liens, l’ordre, les limites de propriétaire et les rubriques Malus. Les témoins de Vynotyx exigent le respect de « utilisée » même dans un tour voisin, tout en conservant la distinction pour les états absents.
4. **Banc de mesure.** Le premier contrôle Chrome modifiait la largeur sur le nœud soumis à la comparaison. Il a signalé un écart sur le scénario 14. Après déplacement de cette mesure sur le parent, le test passe sans modification du moteur ni assouplissement de la comparaison du message. Toute différence ultérieure affiche sa première position.

## Ce qui reste ouvert

- Le contrôle local des extraits et les scénarios synthétiques ne remplacent pas le rejeu des 1 465 messages, ni celui des 22 messages supplémentaires d’AUD-005. Vérifier en priorité l’attribution des capacités et les vitesses indisponibles. Les 11 exemples minimaux de ces 22 messages sont identiques.
- Conserver la règle des trois témoins à zéro PV isolé tant que les arbitres ne précisent pas la convention. La valeur de repli 4.9.6 de l’outil d’installation est toujours réservée au lot outillage.
- Les contrôles de présentation dans Chrome utilisent le CSS de la candidate et un thème minimal. Contrôler aussi les effets de la feuille de style réelle de Forumactif avant diffusion.

Pour reproduire, consulter [le guide des tests](https://github.com/Delta-Delete/duralascombat/blob/45f1f86e4f4fdb317182e4abab0759183acdcc8a/tests/README.md). Le [suivi](../SUIVI.md) indique la candidate à rejouer. Aucun changement de `main` ni de `gh-pages` pour cette revue.
