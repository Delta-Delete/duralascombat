# AUD-006 · Contre-rejeu des 221 archives publiques supplémentaires

26 décembre 2026 · [SUIVI](../SUIVI.md) · [AUD-005](AUD-005-cinq-passes-supplementaires.md)

## Portée

Candidate [b448df84 (5.0.0-dev.5.4)](https://github.com/Delta-Delete/duralascombat/commit/b448df8454428db6830b38c923331b74139cc911), SHA-256 du moteur `07fc0cd9732625d797155cc26c81761cce2fd020bd8092b120fcdf96bb33045b`. Comparaison à l'échantillon complémentaire AUD-005 (prototype 4.21 non publié : SHA-256 `bd28503c265f12b671bbb3362ab43661160eebc24448161ddac59a1b130bb0a7`), puis au rapport [phase 5.3](https://github.com/Delta-Delete/duralascombat/blob/b448df8454428db6830b38c923331b74139cc911/src/PHASE53.md). Il s'agit du **corpus distinct** des 1 465 messages du ZIP AUD-003. Les 144 pages originales anonymes (100 sujets) ont été relues localement avec leur navigation ; 2 197 instances de messages, 221 messages candidats uniques. L'ouverture rappelée à plusieurs pages ne compte qu'une fois.

## Résultat

| Mesure | AUD-005, 4.21 locale | Phase 5.4 |
|---|---:|---:|
| Messages candidats uniques | 221 | 221 |
| Messages avec HUD | 192 | 214 |
| Cartes | 611 | 692 |
| Candidats combat sans HUD | 22 | 0 |
| Messages partiels | 64 | 58 |
| Exclus/ambigus volontairement intacts | 7 | 7 |

**Les 22 duels que Codex a traités en phase 5.3 sont confirmés : 72 cartes, aucun avertissement de lecture partielle.** 6 autres tours précédemment partiels n'ont plus l'avertissement (trois d'Amarie, deux de Svetlana/Tamel Alona, et Holy/Urua #110333), avec 7 nouvelles cartes pour ces six tours. Les deux cartes additionnelles de Holy/Urua #115559 sont récupérées, mais ce message reste partiel. Gain total 81 cartes. Aucun nom de carte antérieure n'a disparu ; pour les 611 cartes antérieures, les noms associés, les textes de statistiques, KO et portraits comparés restent identiques. Les 226 instances candidates ont conservé exactement leur HTML à la restauration, double application identique, aucune erreur du moteur ni conversion d'une zone personnalisée/protégée observée. Aucun message non candidat converti dans les 144 pages au contrôle réalisé.

## Les 22 duels récupérés

| Tour | Cartes phase 5.4 |
|---|---:|
| t3363 [#95158](https://www.lemondededuralas.org/t3363-duelsaigo-greil#95158) | 2 |
| t3365 [#95160](https://www.lemondededuralas.org/t3365-pnjehawee-mercenaire-skarnien#95160) | 2 |
| t3366 [#95163](https://www.lemondededuralas.org/t3366-pnjgreil-khali#95163) | 2 |
| t3398 [#97186](https://www.lemondededuralas.org/t3398-duelneivin-zayn#97186) | 2 |
| t3399 [#95697](https://www.lemondededuralas.org/t3399-pnjgreil-mercenaire-rabclaw#95697) | 2 |
| t4022 [#109649](https://www.lemondededuralas.org/t4022-combat-contre-pnj-ziggy-zolero-contre-khali#109649) | 2 |
| t4023 [#109112](https://www.lemondededuralas.org/t4023-duel-ziggy-zolero-contre-urua#109112) | 2 |
| t4023 [#109689](https://www.lemondededuralas.org/t4023-duel-ziggy-zolero-contre-urua#109689) | 2 |
| t4025 [#109114](https://www.lemondededuralas.org/t4025p50-duel-holy-contre-urua#109114) | 2 |
| t4025 [#109691](https://www.lemondededuralas.org/t4025-duel-holy-contre-urua#109691) | 2 |
| t4025 [#110375](https://www.lemondededuralas.org/t4025p25-duel-holy-contre-urua#110375) | 5 |
| t4025 [#110686](https://www.lemondededuralas.org/t4025p25-duel-holy-contre-urua#110686) | 6 |
| t4025 [#110728](https://www.lemondededuralas.org/t4025p25-duel-holy-contre-urua#110728) | 7 |
| t4025 [#110828](https://www.lemondededuralas.org/t4025p25-duel-holy-contre-urua#110828) | 8 |
| t4025 [#110873](https://www.lemondededuralas.org/t4025p25-duel-holy-contre-urua#110873) | 9 |
| t4333 [#115187](https://www.lemondededuralas.org/t4333-duel-dame-ara-vs-rowtag#115187) | 3 |
| t4333 [#115879](https://www.lemondededuralas.org/t4333-duel-dame-ara-vs-rowtag#115879) | 3 |
| t4333 [#116251](https://www.lemondededuralas.org/t4333-duel-dame-ara-vs-rowtag#116251) | 3 |
| t4364 [#116049](https://www.lemondededuralas.org/t4364-pnj-g-l-a-d-i-a-t-o-r-vs-aeden#116049) | 2 |
| t5302 [#130925](https://www.lemondededuralas.org/t5302-auto-duel-k-illa-vs-gladiator-finiii#130925) | 2 |
| t5302 [#130926](https://www.lemondededuralas.org/t5302-auto-duel-k-illa-vs-gladiator-finiii#130926) | 2 |
| t5302 [#130929](https://www.lemondededuralas.org/t5302-auto-duel-k-illa-vs-gladiator-finiii#130929) | 2 |

## 58 tours encore partiels, dont trois préparations historiques

Les alertes sont conservées ; il ne s'agit pas de régressions par rapport à AUD-005. Ils constituent le **lot complémentaire** qu'il reste à examiner. Les trois préparations de t172 ne doivent pas être converties de force comme un tour moderne. 19 avertissements explicites de fiche non convertie dans 15 messages. Les triplets natifs repérés par la lecture heuristique peuvent encore comprendre des auxiliaires, répétitions ou valeurs annotées ; vérifier leurs limites avant toute règle générale.

| Sujet | Tours encore partiels | Acteurs explicitement signalés non convertis |
|---|---|---|
| t172 | [#53793](https://www.lemondededuralas.org/t172p400-proposition-de-combat#53793), [#57988](https://www.lemondededuralas.org/t172p450-proposition-de-combat#57988), [#63990](https://www.lemondededuralas.org/t172p550-proposition-de-combat#63990) | — |
| t3338 | [#94471](https://www.lemondededuralas.org/t3338-duel-azriel-dilon#94471), [#94572](https://www.lemondededuralas.org/t3338-duel-azriel-dilon#94572), [#95153](https://www.lemondededuralas.org/t3338-duel-azriel-dilon#95153) | — |
| t3401 | [#96953](https://www.lemondededuralas.org/t3401-pnjzayn-lexshia#96953) | — |
| t3402 | [#95702](https://www.lemondededuralas.org/t3402-pnjazriel-lexshia#95702), [#96116](https://www.lemondededuralas.org/t3402-pnjazriel-lexshia#96116) | Lexshia, Sous-fifre A, Sous-fifre B |
| t3403 | [#96950](https://www.lemondededuralas.org/t3403-pnj-thauthaudarmafur-vs-lexshia#96950) | — |
| t3516 | [#97899](https://www.lemondededuralas.org/t3516-pnjnaeth-gladiator#97899) | — |
| t4025 | [#110278](https://www.lemondededuralas.org/t4025-duel-holy-contre-urua#110278) | Holy, Jeune loup de brume illusoire |
| t4078 | [#110055](https://www.lemondededuralas.org/t4078-duel-charlotte-roseline-iii-vs-thauthaudarmafur-et-la-famille#110055) | Sournoiserie A (Hélène), Sournoiserie A (Thauthau) |
| t4079 | [#110058](https://www.lemondededuralas.org/t4079-duel-elijah-vs-thauthaudarmafur#110058) | Sournoiserie A (Thauthau) |
| t4087 | [#110118](https://www.lemondededuralas.org/t4087-duel-azriel-contre-urua#110118), [#110155](https://www.lemondededuralas.org/t4087-duel-azriel-contre-urua#110155), [#110277](https://www.lemondededuralas.org/t4087-duel-azriel-contre-urua#110277), [#110373](https://www.lemondededuralas.org/t4087-duel-azriel-contre-urua#110373), [#110685](https://www.lemondededuralas.org/t4087-duel-azriel-contre-urua#110685) | — |
| t4128 | [#111196](https://www.lemondededuralas.org/t4128-pnj-holy-compagnon#111196), [#111282](https://www.lemondededuralas.org/t4128-pnj-holy-compagnon#111282) | — |
| t4200 | [#114035](https://www.lemondededuralas.org/t4200-duel-holy-contre-urua#114035), [#115559](https://www.lemondededuralas.org/t4200-duel-holy-contre-urua#115559) | Renard (Lune) |
| t4252 | [#113449](https://www.lemondededuralas.org/t4252-duel-corbeau-contre-kaina#113449), [#113760](https://www.lemondededuralas.org/t4252-duel-corbeau-contre-kaina#113760) | — |
| t4267 | [#113780](https://www.lemondededuralas.org/t4267-pnj-ehawee-vs-eldarian#113780), [#114152](https://www.lemondededuralas.org/t4267-pnj-ehawee-vs-eldarian#114152), [#114279](https://www.lemondededuralas.org/t4267-pnj-ehawee-vs-eldarian#114279), [#114744](https://www.lemondededuralas.org/t4267-pnj-ehawee-vs-eldarian#114744) | — |
| t4289 | [#114199](https://www.lemondededuralas.org/t4289-duel-mowgl-ia-vs-aeden#114199), [#114722](https://www.lemondededuralas.org/t4289-duel-mowgl-ia-vs-aeden#114722), [#114745](https://www.lemondededuralas.org/t4289-duel-mowgl-ia-vs-aeden#114745) | Mowgl'ia |
| t4298 | [#114470](https://www.lemondededuralas.org/t4298-duel-khali-vs-corbeau#114470), [#114511](https://www.lemondededuralas.org/t4298-duel-khali-vs-corbeau#114511), [#114727](https://www.lemondededuralas.org/t4298-duel-khali-vs-corbeau#114727) | — |
| t4299 | [#114471](https://www.lemondededuralas.org/t4299-duel-svetlana-vs-corbeau#114471) | — |
| t4357 | [#115881](https://www.lemondededuralas.org/t4357-duel-charlotte-vs-elijah#115881), [#116042](https://www.lemondededuralas.org/t4357-duel-charlotte-vs-elijah#116042) | — |
| t5276 | [#130503](https://www.lemondededuralas.org/t5276-auto-duel-aeden-contre-alyena-finit#130503), [#130528](https://www.lemondededuralas.org/t5276-auto-duel-aeden-contre-alyena-finit#130528) | — |
| t5278 | [#130508](https://www.lemondededuralas.org/t5278-auto-duel-alienor-contre-alyena-finit#130508) | — |
| t5301 | [#130918](https://www.lemondededuralas.org/t5301-auto-duel-k-illa-vs-rabclaw-finiiii#130918) | Rabclaw - Mercenaire |
| t5451 | [#142230](https://www.lemondededuralas.org/t5451-auto-duel-yor-contre-sylhsilscesth#142230), [#142421](https://www.lemondededuralas.org/t5451-auto-duel-yor-contre-sylhsilscesth#142421), [#142557](https://www.lemondededuralas.org/t5451-auto-duel-yor-contre-sylhsilscesth#142557), [#147911](https://www.lemondededuralas.org/t5451-auto-duel-yor-contre-sylhsilscesth#147911) | — |
| t6067 | [#145046](https://www.lemondededuralas.org/t6067-auto-duel-khenty-imentyou-contre-zev-termine#145046), [#145051](https://www.lemondededuralas.org/t6067-auto-duel-khenty-imentyou-contre-zev-termine#145051), [#145585](https://www.lemondededuralas.org/t6067-auto-duel-khenty-imentyou-contre-zev-termine#145585), [#145960](https://www.lemondededuralas.org/t6067-auto-duel-khenty-imentyou-contre-zev-termine#145960), [#146425](https://www.lemondededuralas.org/t6067-auto-duel-khenty-imentyou-contre-zev-termine#146425), [#146436](https://www.lemondededuralas.org/t6067p25-auto-duel-khenty-imentyou-contre-zev-termine#146436) | — |
| t6159 | [#146886](https://www.lemondededuralas.org/t6159-auto-duel-shelzee-vs-zev-termine#146886), [#146973](https://www.lemondededuralas.org/t6159-auto-duel-shelzee-vs-zev-termine#146973), [#147681](https://www.lemondededuralas.org/t6159-auto-duel-shelzee-vs-zev-termine#147681) | Zev |
| t6190 | [#147575](https://www.lemondededuralas.org/t6190-auto-duel-jack-moinow-contre-zev-termine#147575), [#147591](https://www.lemondededuralas.org/t6190-auto-duel-jack-moinow-contre-zev-termine#147591), [#147599](https://www.lemondededuralas.org/t6190-auto-duel-jack-moinow-contre-zev-termine#147599) | Zev |

## Relais

Le lot est indépendant du corpus AUD-003 et des résultats des phases 5.1–5.4 de Codex sur ces 1 465 originaux. Les 22 archives entièrement non converties ne sont plus un sujet bloquant ; les 58 partielles recoupent des cas anciens et doivent être traitées suivant la priorité du propriétaire, sans bloquer la progression de Codex sur les étapes déjà prévues. Proposer des tests de format réutilisable lorsque les limites sont certaines, sinon un ciblage exact. Ne pas inventer de portrait, ni modifier les statistiques publiées. Les 31 tours de capacités de l'ancien AUD-005 relèvent du corpus principal et ne sont pas inclus dans ce rejeu complémentaire.

Contrôle DOM local, pas une validation sur le forum en production ni un contrôle esthétique. Aucun changement de code, de données de portraits ou de branche de production. Les 221 HTML publics et leurs liens seront remis séparément au propriétaire dans un ZIP privé pour permettre le rejeu, pas dans le dépôt public.

Le ZIP complémentaire privé `Duralas-Corpus-Public-221-AUD005-AUD006.zip` est disponible dans les fichiers du propriétaire. Rejeu des fragments avec navigation : 221/221 instantanés de noms, valeurs, KO, portraits et alertes concordants avec les pages originales ; 692 cartes et restauration exacte. Ne pas ajouter le ZIP au dépôt public.
