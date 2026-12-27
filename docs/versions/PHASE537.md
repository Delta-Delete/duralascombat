# HUD 5.37 · Gealbhan, Korbal et code copiable

## Combats publics

| Situation | Résultat attendu | Limites |
| --- | --- | --- |
| [Gealbhan contre les Zombies](https://www.lemondededuralas.org/t6952-ceux-que-le-desert-ne-devore-pas-pw-klohpin-zev-nymeris#161223) et [dernier tour](https://www.lemondededuralas.org/t6952p25-ceux-que-le-desert-ne-devore-pas-pw-klohpin-zev-nymeris#163569) | 13 fiches à chaque tour et respectivement 33, 33 et 35 effets. Le Mirage conserve ses 747, 207 puis 0 PV. Seul le zéro barré du dernier tour vaut K.O. pour le Mirage. | Trois messages du [registre](../../src/legacy/adresses.js) avec deux bonus vides et une capacité Mirage chez le porteur. Le double garde sa classe humaine, sans portrait, vitesse ni dégâts. Les vitesses d’équipe publiées de 2 767 et 700 restent visibles avec leur avertissement. |
| [Les deux Korbal](https://www.lemondededuralas.org/t4700-fossoyeurs-d-un-jour-pw-dilonpause#142810) | 8 fiches, 18 effets, un seul K.O. et vitesse publiée de 1 047. Les quatre puces des Zombies gardent leur état. | Après trois statistiques complètes, le marqueur autonome « Infecté » et son point restent ensemble. Les deux mentions sans classe d’état affichent « État non renseigné ». Les deux messages de 2022 conservent leur rendu. |

## Duel suivi d’un bloc de code

Un point isolé juste après « Capacités spéciales » peut terminer la dernière fiche devant un bloc de code distinct et lisible. Le libellé et le point restent dans le message. Aucun effet ne leur est attribué. Une rubrique ambiguë, une citation ou un spoiler ne suffisent pas à supprimer l’avertissement.

Les [exemples fictifs](../../tests/archives/fin-de-tour.test.mjs) couvrent les deux structures de code. Lors du contrôle en session membre, comparer les deux fiches et les valeurs avec `?hud=off`. Cliquer sur « Sélectionner » et vérifier que le texte choisi correspond au code complet. Conserver les messages réservés hors du dépôt.

## Contrôles de régression

Les [tests du Mirage](../../tests/archives/groupes-nord.test.mjs) et les [tests des marqueurs isolés](../../tests/archives/effets-isoles.test.mjs) contrôlent la deuxième lecture et le retour aux nœuds d’origine. La date de publication du message délimite la reprise des formats récents. Le lanceur du forum reste inchangé.
