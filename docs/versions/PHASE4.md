# Phase 4 · Lecture des combats et des archives

La révision `5.0.0-dev.4` est une candidate sur `develop`. Le site du forum conserve la V4.20. Le lanceur administrateur, les portraits et leurs alias restent inchangés.

Le point de départ est la [phase 3](ARCHIVES.md). Le [suivi des audits](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) distingue les résultats du prototype 4.21 et les mesures à refaire sur cette révision. La reprise du prototype est sélective. Aucun nouveau couple sujet/message n’entre dans le moteur. Les 99 couples encore ciblés sont conservés.

## Décisions de lecture

| Cas | Règle sur cette révision |
| --- | --- |
| Déclenchement | Les liens du fil d’Ariane et de l’annuaire doivent appartenir au forum. Une fiche du répertoire doit correspondre à un sujet ordinaire. Le lecteur suit au plus 16 pages sur un délai global de 6,5 s. En cas de doute, le texte original reste en place. |
| Titres et zones protégées | Le mot « contre » seul dans un récit ne suffit plus. Un titre comme « Alpha contre Beta » est recevable si les deux noms sont présents. Les cartes personnalisées de type Nymeris, les zones masquées, citations, signatures et spoilers ne fournissent aucun combattant. |
| Anciennes fiches | Le lecteur accepte des libellés soulignés, une Aura exaltée en couleur et certains noms de bestiaire. Les champs doivent être voisins et complets. Une invocation en fin de puce exige des limites vérifiables. Les engins de siège restent natifs. |
| Capacités | Les listes natives simples et consécutives peuvent être réunies sous leur titre. Un spoiler interposé reste entier et une suite incertaine peut déclencher « Lecture partielle ». Une rubrique Malus reste distincte. Un deck, des partitions et un livre ne confèrent pas à eux seuls un état actif. |
| Statistiques | Soin, Soins et Absorption conservent leur intitulé, y compris en remplacement des dégâts. Un ancien bonus « Vitesse » décrivant deux attaques ne vaut pas une ligne de vitesse. |
| K.O. et vitesse | Un ancien nombre barré est distingué de la valeur effective. La mention explicite de K.O., le retrait d’une fiche à PV positifs et une variation par tour sont traités séparément. Une valeur masquée ou incertaine ne doit pas produire de somme trompeuse. Les totaux écrits par l’arbitre sont conservés. |
| Présentation | Les étoiles et pictogrammes du nom sont conservés. Les libellés de butin admettent plusieurs ponctuations. Un nom de capacité ambigu ne devient pas automatiquement un butin. |

Quelques cas gardent des contrôles sur les noms et la structure. Par exemple, [les deux formes de liste de Shelzee](../../src/legacy/limites.js), [le mirage de Lune](../../src/fighters/protections.js) et [Diablotine D barrée](../../src/fighters/vitalite-seule.js) ne justifient pas de déplacer toute ligne de PV isolée. L’extraction d’une invocation ou d’un mirage n’invente ni vitesse ni dégâts.

## Vérification reproductible

Depuis un clone de la candidate, exécuter `npm ci --ignore-scripts`, puis `npm run check`. Le fichier distribué doit correspondre aux sources. `npm run test:archives` sélectionne les archives et les cas d’audit. Les [tests de calcul](../../tests/stats/calcul.test.mjs) incluent un corpus synthétique de 244 messages avec 982 fiches et 607 bandeaux, dont 40 manuels. Un autre scénario comporte 50 équipes sans marqueur `[===]`.

Les exemples de [combattants](../../tests/archives/audit-acteurs.test.mjs), de [capacités](../../tests/archives/audit-capacites.test.mjs) et de [limites de blocs](../../tests/archives/audit-limites.test.mjs) sont des reproductions minimales. Ils vérifient le rendu, la stabilité au deuxième passage et la restitution des éléments d’origine. Un succès sur un exemple réduit ne certifie pas tous les tours d’une famille.

## Contrôle sur six extraits originaux

Le rejeu local est réalisé sur les six extraits HTML déjà utilisés en phase 3, avec et sans pagination. Le rendu conserve les 20 fiches et la restauration restitue le HTML des six messages. Les copies intégrales ne sont pas ajoutées au dépôt.

| Sujet et message | Fiches | Observation |
| --- | ---: | --- |
| [4632 · 119986](https://www.lemondededuralas.org/t4632-combat-k-illa-contre-sslozmek-hann#119986) | 2 | Rendu identique à la V4.20 |
| [6158 · 146970](https://www.lemondededuralas.org/t6158-auto-duel-sslozmek-contre-melhyndil-termine#146970) | 2 | Rendu identique |
| [4212 · 115550](https://www.lemondededuralas.org/t4212-combat-axe-contre-saigo#115550) | 6 | Rendu identique |
| [4894 · 126965](https://www.lemondededuralas.org/t4894-pnj-ehawee-contre-ulrik#126965) | 5 | Rendu identique |
| [5581 · 135440](https://www.lemondededuralas.org/t5581-auto-duel-alyena-vs-syhl#135440) | 3 | Rendu identique. Un bandeau chiffré extérieur confirme le séparateur noyé dans une puce. Les deux doublons de rubrique restent signalés. |
| [4451 · 117850](https://www.lemondededuralas.org/t4451-quete-speciale-capture-de-cerf-royal#117850) | 2 | Les deux tourelles et Contrecoup rejoignent Lashgob. Le message ne précise pas les états. L’avertissement « État non renseigné » remplace la lecture partielle. |

## À vérifier avec I.D.A. avant diffusion

- Rejouer AUD-003 sur le commit intégré. Contrôler les 1 465 messages du corpus, les 13 tours prioritaires de phase 3 et les familles de capacités d’AUD-001 et AUD-002. Relever les pertes, gains, transferts d’effets, alertes et défauts de restauration.
- Revoir Kli-Cti, les sept omissions silencieuses d’AUD-004, Sournoiserie A, les auxiliaires et les totaux de vitesse. Les variantes de noms demandent une validation séparée.
- Reprendre les 31 tours avec 73 capacités hors fiche et les 22 messages candidats d’AUD-005 sur les pages complètes. Les onze fiches de signalement de ces 22 messages proposent le même fragment à un seul combattant. Ce fragment passe, la situation de chaque vrai tour reste à établir.
- Conserver les protections des propositions de combat, des citations et des cartes personnalisées. Distinguer une répétition déjà présente dans le texte d’une carte dupliquée par le lecteur.

La convention de la V4.20 est maintenue pour les trois témoins à zéro PV isolé, dans l’attente d’une règle des arbitres. L’ancienne valeur de réinitialisation 4.9.6 de l’outil de configuration reste à revoir dans le lot outillage.
