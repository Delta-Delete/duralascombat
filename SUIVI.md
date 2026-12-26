# Dùralas · Suivi des combats

[Version du forum](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) · [Correctifs en préparation](https://github.com/Delta-Delete/duralascombat/compare/main...develop) · [Simulateur public](https://delta-delete.github.io/duralascombat/simulateur/) · [Rapport type](audits/MODELE.md) · [Publication](coordination/PUBLICATION.md)

**Point de départ** — V4.20, mode `forum`, commit [6458d135](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9). C’est un repère historique. À chaque reprise, vérifier la révision actuelle sur `gh-pages`.

## À suivre

| Référence | État | Prochain intervenant | Travail | Résultat ou preuve |
| --- | --- | --- | --- | --- |
| SOC-001 | En cours | Codex | Stabilisation V5, lots 1 et 2. Rejouer les tests avant de séparer les sources du HUD. Conserver le rendu actuel. | [Référence V4.20](https://github.com/Delta-Delete/duralascombat/tree/archive/hud-4.20) · Travail sur develop. I.D.A. peut poursuivre les relevés. Aucune publication en production. |
| AUD-001 | À vérifier | Codex | Revoir la proposition locale issue des 157 messages publics partiels de la V4.20 ; intégrer les règles compatibles sur develop. | [Rapport, 10 cas, diff et mesures](audits/AUD-001-archives-4.20.md) : 50 tours résolus, 39 cartes supplémentaires en candidate ; aucune publication. |
| AUD-002 | À vérifier | Codex | Pré-audit des 107 tours partiels de la candidate locale AUD-001, 17 familles ; traiter les anomalies confirmées après intégration du premier lot. | [Rapports et inventaire](audits/AUD-002-preaudit-4.21.md) : 63 tours P1, 36 P2, 8 P3 ; 78 alertes de fiche non convertie, 46 de liste partielle. Aucun correctif dans ce lot. |
| AUD-003 | À prendre | I.D.A. | Rejouer les audits 001 et 002 sur la candidate effectivement intégrée par Codex ; contrôler les régressions et anomalies restantes. | En attente de la révision testable sur develop. |
| AUD-004 | À vérifier | Codex | Cinq passes sur le corpus public complet, y compris les anomalies silencieuses. Priorités : Kli-Cti, 7 tours non signalés, Sournoiserie A ; vérifier les auxiliaires et aliases. | [Rapport des cinq passes](audits/AUD-004-cinq-passes.md) : 1 465 messages, 14 259 champs numériques vérifiés, 4 829 états explicites, 3 alias (9 cartes), 42 écarts de vitesse à qualifier. Aucun changement de code. |
| AUD-005 | À vérifier | Codex | Cinq passes complémentaires et extension à 100 sujets publics : capacités natives hors HUD, nouveaux combats incomplets, limites et idempotence. | [Rapport des cinq passes supplémentaires](audits/AUD-005-cinq-passes-supplementaires.md) : 73 capacités hors fiche/31 tours, 22 candidats sans HUD et 64 partiels dans les nouvelles archives ; aucun doublon introduit établi. Aucun changement de code. |
| DOC-001 | À prendre | Codex | Vérifier le décalage entre le [guide initial](https://github.com/Delta-Delete/duralascombat/blob/6458d135cf6895b0bfa67a81279ff3681ba91de9/README.md) qui annonce la V4.9.6 et la [configuration de départ](https://github.com/Delta-Delete/duralascombat/blob/6458d135cf6895b0bfa67a81279ff3681ba91de9/config.json) en V4.20. | Constat documentaire. Aucun changement sur le forum. |

Les intervenants indiqués sont proposés. Une tâche commence lorsque la personne qui la prend actualise cette ligne. Aucun nouveau correctif n’est déclaré en cours au démarrage de ce tableau.

## Comment passer le relais

1. **À chaque reprise**, lire ce tableau sur la branche `coordination`, vérifier les derniers commits et rechercher un rapport sur le même message. Les conversations ne se préviennent pas automatiquement.
2. **I.D.A.** relève les cas sur le forum. Pour chaque anomalie distincte, copier le [modèle](audits/MODELE.md) dans `audits/HUD-1234-5678.md` où 1234 est le sujet et 5678 le message. Grouper les doublons et lier le rapport dans le tableau. Pour plusieurs défauts indépendants du même message, ajouter un suffixe court.
3. **Codex** reproduit le cas et inscrit le résultat. Préparer les changements sur [develop](https://github.com/Delta-Delete/duralascombat/tree/develop) ou sur une branche qui en part. Donner la référence du commit testé et préciser ce qui reste à vérifier.
4. **I.D.A. ou un autre relecteur** vérifie le cas sur la version candidate si elle est accessible. Indiquer la version réellement testée. Le simulateur public suit la version publiée.
5. **Une seule personne publie le lot** selon la [procédure](coordination/PUBLICATION.md). Par défaut, Codex s’occupe de la publication des correctifs après le feu vert du propriétaire. Si le propriétaire la confie à I.D.A., le noter ici avant la mise en ligne. L’éditeur de portraits garde son fonctionnement habituel.

États possibles — À prendre → En cours → À vérifier → Prêt → Publié. Utiliser **Bloqué** en précisant l’information qui manque. Après vérification en ligne, déplacer la ligne dans l’historique avec le lien du commit.

## Éviter les écrasements

- Toute mise à jour du tableau ou d’un rapport se fait sur `coordination`. Relire la dernière révision avant d’écrire. Si elle a changé, conserver les ajouts de l’autre intervenant et rejouer uniquement sa propre modification.
- Pour chaque tâche, indiquer qui agit ensuite et où reprendre. Le nom sur une ligne ne déclenche aucun travail automatique.
- Le dépôt est public. Pour les sujets réservés, fournir un exemple inventé et minimal. Garder les échanges privés, les identifiants de connexion et les données de session hors du dépôt.

## Historique

| Référence | Résultat | Repère |
| --- | --- | --- |
| ENV-001 | Espace de suivi créé sur `coordination`. Branche de développement créée séparément. | [Base commune V4.20](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9) |
