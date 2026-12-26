# Phase 5.1 · Fiabiliser la lecture des combats

La révision `5.0.0-dev.5.1` corrige les défauts de [SOC-006](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/SOC-006-contre-verifications-v5.md) et les régressions de conversion d’[AUD-003](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-003-verification-v5.md). Le lanceur administrateur, le registre des portraits et le balisage des messages restent inchangés.

## Règles à conserver

1. **Partager la décision entre les lecteurs.** Vérifier les indices visibles avant toute reprise d’archive. Utiliser la même lecture des PV corrigés pour la carte, le KO et la vitesse. Garder les valeurs de l’arbitre. Si le remplacement est ambigu, le calcul automatique reste indisponible.
2. **Conserver une preuve du défaut.** Pour chaque correction, garder un exemple minimal qui échouait et un cas voisin qui doit rester intact. Sur une archive ciblée, vérifier aussi le sujet voisin, le numéro de message, les citations et les variantes masquées. Contrôler le deuxième rendu, le HTML restauré et l’identité des nœuds. Mesurer dans Chrome les comportements qui dépendent du CSS ou du clavier.
3. **Rejouer les originaux avant validation.** Codex lance le [contrôle complet](../../tests/README.md#corpus-privé) sur la candidate, vérifie les écarts par combattant et note la révision testée dans le suivi. I.D.A. peut lancer une passe indépendante et chercher d’autres cas en parallèle. Le travail continue sans attendre son retour.

## Portée

- Les [exceptions](../../src/legacy/adresses.js) restent limitées aux mêmes 99 couples sujet/message. Trois conditions précisent les huit duels ou captures et le tour de faction déjà présents. Le séparateur doit se trouver entre deux fiches vérifiables. Un titre narratif avec « contre » ne suffit pas. Les engins restent dans le message.
- Le lecteur peut distinguer la fin d’un spoiler de partitions du début du combattant suivant. Il garde les listes, les liens, les mentions de capture et les butins d’origine. Les parenthèses chiffrées d’une capacité ne créent pas un combattant.
- Le moteur distingue les états explicites en fin de ligne, y compris devant la ponctuation. Il conserve les classes du forum. Les puces masquées restent masquées, sans picto ni arrêt de tabulation ajouté. Une capacité utilisée reste accessible au clavier lorsqu’aucun lien utilisable ne le permet déjà.
- Les deux totaux collectifs d’un ancien format ne sont décorés que si les deux libellés, les deux camps et leur séparation concordent. Les deux valeurs publiées sur le tour Vynotyx restent manuelles.

## Limites du contrôle

Le corpus compte 1 465 messages publics dans 605 sujets, dont 82 fiches de membres. Les 47 pages supplémentaires d’AUD-005 constituent un lot distinct. Les tests reproduisent le HTML et les chemins de navigation enregistrés. La liste des sujets ordinaires est simulée à partir du manifeste. L’accès connecté, le thème réel, les polices et le chargement distant des portraits ne sont pas validés par ce rejeu.

Le [suivi](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) distingue les corrections de régressions, les anciennes omissions et la décision de publication.
