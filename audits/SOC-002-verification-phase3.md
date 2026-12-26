# SOC-002 · Vérification indépendante de la phase 3

[Retour au suivi](../SUIVI.md) · 26 décembre 2026

## Révision et méthode

- Candidate : [ad6e031a](https://github.com/Delta-Delete/duralascombat/commit/ad6e031a1cbac7f93bbc6943dd2901d4ccd7c68b), V5.0.0-dev.3, `hud.js` SHA-256 `0c8c7529db9a7ed6f381ea6608134b9884e6a04e6fe996e798ceeda8965cb7e6`.
- Comparaison à [6458d135 (4.20)](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9). Rejeu local DOM sur 1 465 messages publics archivés, dont 82 fiches de membres ; mêmes données de portraits et paramètres. Le moteur distribué et ses dépendances lexicales de phase 3 ont été utilisés ; le forum n'a pas été modifié.
- Comparaison des noms, identifiants, statistiques visibles, portraits, état KO/retrait, capacités, alertes, bandeaux d'équipe, contenu des cartes personnalisées, zones protégées et restauration du HTML original.
- Préfiltre d'activation exécuté séparément sur les 11 pages réelles des 13 tours demandés : tous autorisés et candidats.

## Résultat

| Mesure | 4.20 | Phase 3 |
| --- | ---: | ---: |
| Cartes reconnues | 4 741 | 4 741 |
| Tours partiels du corpus combat | 157 | 157 |
| Bandeaux d'équipe | 561 | 561 |
| Capacités et notes rendues | 11 325 | 11 325 |
| Messages restaurés à l'identique | 1 465 | 1 465 |
| Erreurs d'exécution de la candidate | — | 0 |

**Aucune perte de carte, de champ, de portrait, d'état ou de capacité reconnue constatée dans ce corpus.** 1 455 messages ont exactement les mêmes instantanés comparés. Les dix autres diffèrent uniquement par suppression de la ponctuation séparatrice avant la note « n'utilise pas de dé » de Mercenaire Rabclaw, sans changement de son contenu ni d'état. Ce changement est cohérent avec la généralisation des notes de mercenaires.

- [t5568](https://www.lemondededuralas.org/t5568#135247) : 135247, 135250, 135253, 135256, 135261, 135264.
- [t5576](https://www.lemondededuralas.org/t5576#135355) : 135355, 135358, 135361.
- [t3919](https://www.lemondededuralas.org/t3919#107387) : 107387 ; le « / » reste affiché.

## 13 tours recoupés avec AUD-001 / AUD-002

Les 13 tours et leurs 175 cartes sont stables par rapport à la 4.20. Tous les avertissements sont conservés. **Ils ne sont pas déclarés corrigés** : la phase 3 devait sécuriser le socle, pas résoudre les lectures partielles.

| Sujet | Messages | Cartes 4.20 → candidate | Constat |
| --- | --- | --- | --- |
| [1804](https://www.lemondededuralas.org/t1804#53822) | 53822, 55430, 56559, 58827 | 33→33, 30→30, 16→16, 14→14 | États indéterminés et lecture d'archives restent signalés. |
| [2039](https://www.lemondededuralas.org/t2039#62820) | 62820, 63078, 65739, 67167 | 7→7, 7→7, 8→8, 7→7 | Larva distinctes, aucun dédoublonnage par nom. |
| [4212](https://www.lemondededuralas.org/t4212#114988) | 114988 | 4→4 | Axe toujours signalé non converti. |
| [4410](https://www.lemondededuralas.org/t4410#119052) | 119052 | 5→5 | Image rémanente distincte ; Diplodocus non récupéré. |
| [4451](https://www.lemondededuralas.org/t4451#117850) | 117850 | 2→2 | Lashgob encore partiel. Le préfiltre de capture fonctionne. |
| [4840](https://www.lemondededuralas.org/t4840#124496) | 124496 | 38→38 | Aucun engin de siège transformé en nouvelle carte ; traitement séparé conservé. |
| [5578](https://www.lemondededuralas.org/t5578#135401) | 135401 | 4→4 | Poupée 1 encore partielle. |

Le corpus apporte également **98 des 113 adresses historiques originales**, soit 462 cartes : aucune variation des cartes à ces adresses. Les 15 adresses hors corpus ne sont pas certifiées par ce rejeu : t6957 (160279,161581,162909,163584), t7024 (162468,162783), t7260 (166660), t7344 (167005,167199), t7349 (167080,169316), t7364 (167305), t7374 (167692,167733), t7377 (167696).

## Relais

- Phase 3 : vérification comportementale favorable sur le corpus public contrôlé, avec les limites signalées. La CI de Codex et les tests complémentaires restent distincts de ce rejeu.
- Phase 4 : les défauts AUD-001, 002, 004 et 005 restent à traiter. Les 157 messages partiels ne sont pas passés à 107, car la candidate 4.21 d'AUD-001 n'est pas intégrée dans cette révision. Ne pas confondre les deux bases.
- Aucun changement des valeurs sources, du moteur, des données de portraits ni des branches de production. L'intrusion Kli-Cti existante n'est pas présentée comme résolue.
- Limites : simulation DOM, pas une validation visuelle dans tous les navigateurs ni un contrôle des droits sur les sujets privés. AUD-003 reste à lancer lorsque les correctifs seront disponibles.
