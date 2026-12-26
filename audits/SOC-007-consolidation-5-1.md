# SOC-007 · Consolidation du HUD de combat

26 décembre 2026 · [Suivi](../SUIVI.md) · [Corrections de SOC-006](SOC-006-contre-verifications-v5.md) · [Régressions d’AUD-003](AUD-003-verification-v5.md)

Candidate `5.0.0-dev.5.1` sur [develop](https://github.com/Delta-Delete/duralascombat/commit/b8e4384adf935be8ad658592c8a6d0460e279731). Le site reste en 4.20. Aucun changement de lanceur, de registre de portraits ni de contenu des messages.

## Rejeu effectué par Codex

Le ZIP de référence contient les 1 465 messages publics dans 605 sujets, dont 82 fiches de membres. Les contrôles portent sur les empreintes des fichiers, du DOM initial, de la navigation, des deux références et du registre. Aucun HTML du corpus n’est déposé sur GitHub.

Le [contrôle complet](https://github.com/Delta-Delete/duralascombat/blob/b8e4384adf935be8ad658592c8a6d0460e279731/tests/README.md#corpus-privé) utilise Node.js 24 et jsdom 31.3.0. Il vérifie le lecteur seul puis le pilote du HUD avec les chemins archivés. Le CSS et les portraits proviennent de fichiers locaux. La réponse de l’annuaire est simulée pour les fiches ordinaires signalées dans le manifeste. Le rejeu s’arrête aussi en l’absence du corpus, comme vérifié sur cette révision.

| Indicateur | 4.20 | Phase 5 | Phase 5.1 |
| --- | ---: | ---: | ---: |
| Cartes | 4 741 | 4 716 | 4 781 |
| Cartes de combat | 4 607 | 4 583 | 4 648 |
| Messages de combat avec HUD | 1 373 | 1 364 | 1 373 |
| Messages de combat partiels | 157 | 120 | 119 |
| Capacités et notes de premier niveau | 11 325 | 11 388 | 11 614 |
| Bandeaux de vitesse | 561 | 563 | 567 |

Les 1 465 rendus isolés sont stables au deuxième passage. Le HTML et l’identité des nœuds sont restaurés dans les 1 465 cas. Avec la navigation, le pilote démarre dans 1 451 cas et rend le même contenu contrôlé que le lecteur isolé. Les 14 messages restants sont intacts et sans carte dans les deux parcours. Aucune erreur d’exécution.

Les 65 cartes supplémentaires par rapport à la phase 5 sont toutes identifiées. Les comparaisons par personnage et par occurrence ne relèvent aucune carte ni ligne d’effet perdue sur les cartes communes. Les statistiques affichées, KO, retraits, portraits et totaux manuels de la phase 5 sont conservés. Comparée à la 4.20, la seule carte absente est l’intrusion de Zap’py sur la carte personnalisée de Kli-Cti. Le KO de Sournoiserie A et les capacités de Lashgob restent corrigés.

## Vérification des anomalies

| Tour ou cas | Résultat |
| --- | --- |
| Zev, t6244 | 18 fiches récupérées sur les six tours, y compris le séparateur dans un bloc centré |
| Doppel et Sphinx, t3708 | Quatre fiches sur les deux captures, avec un filet horizontal entre les adversaires |
| Guerre de faction, t4840 p124496 | 38 combattants et deux bandeaux récupérés. Les deux engins de siège restent natifs, avec l’avertissement de tour partiel |
| Dinos, t4103 p114871 et t4554 p120496 | 13 et 15 cartes. Les cinq fiches manquantes sont revenues, Mi 1 et Mini-Mi A sont conservés, les spoilers restent chez leur propriétaire |
| t5201 p132322 | Huit cartes, 25 lignes directes retrouvées, 31 états visibles et quatre butins. Les puces des spoilers restent intactes |
| t4098 p114023 | Sept cartes. 1 842 et 3 350 redeviennent des bandeaux manuels. Les deux calculs restent indisponibles |
| Arhiann et Signe volant | Les cinq alertes constatées sur la première passe ont été résolues. 19 lignes récupérées dans les listes d’origine. Les captures restent distinctes des capacités |

Les 99 adresses ciblées restent identiques. Neuf associations supplémentaires bornent les preuves de reprise sur trois formats. Les 113 couples de référence ont leurs contrôles synthétiques, dont 98 également représentés dans le ZIP.

## Contrôles complémentaires

- [GitHub Actions](https://github.com/Delta-Delete/duralascombat/actions/runs/51899396698) · 1 406 tests réussis, aucun échec ni test ignoré. Chrome 159 a vérifié les 17 scénarios habituels et les 47 scénarios complémentaires de SOC-006. Les 224 contrôles de largeur et les 224 contrôles de couleur passent, légende ouverte et repliée.
- 431 tests ciblés d’archives et d’audit, inclus dans la suite générale. Les six extraits d’origine de la phase 4 ont aussi été testés sur URL simple et paginée pendant 60 cycles.
- Le diagnostic indépendant de SOC-006 donne 0 écart sur 2 846 essais, contre 231 auparavant. Les 21 témoins de structure donnent 0 écart, contre 4 auparavant. Les suites se recoupent, leurs nombres ne s’additionnent pas.
- La validation complète a reproduit la même empreinte des résultats contrôlés sur deux passes de la candidate. SHA-256 de `hud.js` · `9e0857e0127aab0638ff2020b876c72256ce224f5e9b2ce0f44a986e2c7813ab`. Empreinte du rejeu · `52b4cc511afdd1e4e50bad024803f8062285af2117b0fca57c477f84c2ef6b5d`.

## Limites et suite

Les 119 tours partiels conservent leur avertissement. Dix messages de combat restent sans carte comme en phase 5, dont les deux Giga-pèdes de t5108. Les lignes encore natives de Lame tranchante sur p99127 et le don du premier Arbre Vert sur p136287 restent à qualifier. Les 47 pages complémentaires d’AUD-005 constituent un ensemble distinct du ZIP. Le thème connecté, le chargement effectif des images distantes, le tactile physique et le lecteur d’écran ne sont pas couverts par ce contrôle.

Codex assure le rejeu complet avant validation. I.D.A. peut mener un contrôle supplémentaire en parallèle. Aucune attente de son accord pour avancer. La mise en production reste une décision distincte du propriétaire.
