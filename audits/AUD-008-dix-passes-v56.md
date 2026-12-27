# AUD-008 · Dix nouvelles passes sur la V5.6

26 décembre 2026 · [SUIVI](../SUIVI.md) · [AUD-007](AUD-007-controle-phase56.md)

Candidate épinglée : [e9af63a](https://github.com/Delta-Delete/duralascombat/commit/e9af63a6046ab6196661c3bb496cc8e0d4874be7), 5.0.0-dev.5.6, SHA-256 `60c20f76758db3b8d0e4670898159e3f5b5cb3f3135c72a1d8aeea861c7cffb1`. Production inchangée en 4.20. Aucun correctif moteur intégré, aucune publication. Les dix passes ci-dessous ont des périmètres distincts et les chiffres de leurs essais ne s'additionnent pas comme des messages uniques.

## 1–2. Nouvelles archives : extension chronologique du corpus d'arène

Sélection systématique répartie sur les fenêtres f229p250/350/500 puis f229p700/800/900, après exclusion des sujets déjà audités. Deux fenêtres f229p50/100 ne contenaient pas de nouveaux sujets admissibles dans cette sélection. 90 sujets nouveaux, 94 pages anonymes toutes récupérées, pagination limitée à quatre pages par sujet. 1 064 instances de messages ; 201 candidats uniques, 205 instances candidates en comptant les rappels de pagination. Rejeu du moteur sur pages complètes, avec préfiltre et navigation.

| Passe | Fenêtres | Sujets | Pages | Candidats | Avec HUD | Cartes | Sans HUD | Partiels |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 250, 350, 500 | 45 | 47 | 102 | 98 | 281 | 4 | 17 |
| 2 | 700, 800, 900 | 45 | 47 | 99 | 68 | 198 | 31 | 17 |
| **Total** | | **90** | **94** | **201** | **166** | **479** | **35** | **34** |

Les 35 messages restés natifs ont été relus individuellement. 34 contiennent des présentations/tours de combat à qualifier ; un message de proposition de correction dans un spoiler (t3324 #96299) doit rester natif. Certains sont des arbitrages répétés ou corrections officielles, d'autres des duels gérés par les joueurs : ne pas confondre message et nouveau tour. Les 34 partiels comprennent 14 avertissements explicites de fiche non convertie dans 13 messages. Toutes les 205 restaurations et doubles rendus candidats sont identiques, aucune erreur du moteur, aucun nœud protégé ou lien/image surveillé modifié, aucun non-candidat converti. Les fenêtres plus anciennes présentent une proportion d'anciens formats non convertis plus élevée.

### Cas distincts à étudier en priorité

- **[t3664 #101434](https://www.lemondededuralas.org/t3664-duel-doppel-contre-greil#101434) (4 tours)** : champ « Dégâts » portant la classe HTML `vitesse` pour les deux combattants ; le libellé et la position sont explicites, la classe est erronée. Ne pas additionner ces dégâts comme une seconde vitesse. Ciblage ou règle étroite avec deux triplets et séparation ; aucun changement des valeurs originales.
- **[t3042 #86809](https://www.lemondededuralas.org/t3042-duel-equinoxe-contre-dougal-keane#86809) (3 tours)** : dégâts placés avant vitesse, libellés en strong.bestiaire-champ et vie normale. Examiner l'ordre des champs et les listes utilisant ×.
- **[t3192 #90244](https://www.lemondededuralas.org/t3192-pnj-orion-contre-garran#90244) (4 tours)** : PV annotés avec span.bonus-stat et ancien format × ; texte de correction officielle distinct sur #90347.
- **[t3514 #97897](https://www.lemondededuralas.org/t3514-pnjgreil-lexshia#97897)** : classe de race/PNJ aussi sur les libellés (span.humain / bestiaire-Lexshia) ; les statistiques et l'ordre sont attestés.
- **[t2115 #65072](https://www.lemondededuralas.org/t2115-pnjelderion-rabclaw#65072)** : anciennes fiches colorées dont chaque élément comporte un span de taille 12px. Deux triplets et séparation VERSUS, mais aucune carte rendue.
- **[t5917 #142619](https://www.lemondededuralas.org/t5917-varnas-vs-ceinwynn-termine#142619)** : ligne PV de Varnas à la fin d'un div, vitesse/dégâts après sa fermeture ; valeur publiée 729/1458. Préserver le ratio et ne pas séparer la fiche.
- **[t5944 #143060](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#143060)** : véritables triplets Varnas / Kli-Cti en format natif, avec spoilers « calc » dans certains champs. Laisser ces spoilers tels quels et ne pas transformer une éventuelle carte personnalisée. Ne pas inférer un accès au contenu caché.
- **[t3098 #88601](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88601)** : plusieurs instantanés et invocations répétées dans une page ; ne pas dédoublonner par nom seul.

### Inventaire complet des 35 sans HUD

| Sujet | Messages | Classification |
|---|---|---|
| t2115 | [#65072](https://www.lemondededuralas.org/t2115-pnjelderion-rabclaw#65072), [#65398](https://www.lemondededuralas.org/t2115-pnjelderion-rabclaw#65398) | Tours / présentations à qualifier |
| t2176 | [#65483](https://www.lemondededuralas.org/t2176-duelekyo-dragoholt-campbell#65483), [#66364](https://www.lemondededuralas.org/t2176-duelekyo-dragoholt-campbell#66364), [#66556](https://www.lemondededuralas.org/t2176-duelekyo-dragoholt-campbell#66556) | Tours / présentations à qualifier |
| t2186 | [#65668](https://www.lemondededuralas.org/t2186-pnj-shakti-eldarian#65668) | Tours / présentations à qualifier |
| t2285 | [#67723](https://www.lemondededuralas.org/t2285-duelstyx-dragoholt#67723) | Tours / présentations à qualifier |
| t2294 | [#67482](https://www.lemondededuralas.org/t2294-duelequinoxe-saigo#67482) | Tours / présentations à qualifier |
| t2797 | [#80673](https://www.lemondededuralas.org/t2797-duel-brendan-contre-sobek#80673) | Tours / présentations à qualifier |
| t2957 | [#84705](https://www.lemondededuralas.org/t2957-pnjsonge-lexshia#84705) | Tours / présentations à qualifier |
| t3007 | [#86256](https://www.lemondededuralas.org/t3007-pnjequinoxe-eldarian#86256), [#86555](https://www.lemondededuralas.org/t3007-pnjequinoxe-eldarian#86555) | Tours / présentations à qualifier |
| t3042 | [#86809](https://www.lemondededuralas.org/t3042-duel-equinoxe-contre-dougal-keane#86809), [#86896](https://www.lemondededuralas.org/t3042-duel-equinoxe-contre-dougal-keane#86896), [#87840](https://www.lemondededuralas.org/t3042-duel-equinoxe-contre-dougal-keane#87840) | Tours / présentations à qualifier |
| t3043 | [#86828](https://www.lemondededuralas.org/t3043-duel-songe-syrzyal-contre-melaskholes#86828), [#86897](https://www.lemondededuralas.org/t3043-duel-songe-syrzyal-contre-melaskholes#86897) | Tours / présentations à qualifier |
| t3064 | [#87285](https://www.lemondededuralas.org/t3064-duel-songe-zayn-awarth#87285) | Tours / présentations à qualifier |
| t3098 | [#88601](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88601), [#88637](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88637) | Tours / présentations à qualifier |
| t3192 | [#90244](https://www.lemondededuralas.org/t3192-pnj-orion-contre-garran#90244), [#90347](https://www.lemondededuralas.org/t3192-pnj-orion-contre-garran#90347), [#92044](https://www.lemondededuralas.org/t3192-pnj-orion-contre-garran#92044), [#92112](https://www.lemondededuralas.org/t3192-pnj-orion-contre-garran#92112) | Tours / présentations à qualifier |
| t3324 | [#96299](https://www.lemondededuralas.org/t3324-duel-zayn-awarth-contre-azriel#96299) | Proposition dans spoiler, exclure |
| t3493 | [#99081](https://www.lemondededuralas.org/t3493-pnj-thauthaudarmafur-vs-eldarian#99081) | Tours / présentations à qualifier |
| t3514 | [#97897](https://www.lemondededuralas.org/t3514-pnjgreil-lexshia#97897) | Tours / présentations à qualifier |
| t3664 | [#101434](https://www.lemondededuralas.org/t3664-duel-doppel-contre-greil#101434), [#101513](https://www.lemondededuralas.org/t3664-duel-doppel-contre-greil#101513), [#101631](https://www.lemondededuralas.org/t3664-duel-doppel-contre-greil#101631), [#101684](https://www.lemondededuralas.org/t3664-duel-doppel-contre-greil#101684) | Tours / présentations à qualifier |
| t4393 | [#116751](https://www.lemondededuralas.org/t4393-duel-elijah-contre-lexshia#116751), [#117179](https://www.lemondededuralas.org/t4393-duel-elijah-contre-lexshia#117179) | Tours / présentations à qualifier |
| t5917 | [#142619](https://www.lemondededuralas.org/t5917-varnas-vs-ceinwynn-termine#142619) | Tours / présentations à qualifier |
| t5944 | [#143060](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#143060) | Tours / présentations à qualifier |

### Inventaire des 34 lectures partielles

| Sujet | Messages | Fiches explicitement signalées |
|---|---|---|
| t2283 | [#67251](https://www.lemondededuralas.org/t2283-duelundvik-styx#67251) | — |
| t2285 | [#67253](https://www.lemondededuralas.org/t2285-duelstyx-dragoholt#67253) | — |
| t3128 | [#89484](https://www.lemondededuralas.org/t3128-duel-melaskholes-hyprate-contre-thauthaudarmafur#89484) | Sournoiserie A (invocation d'Hélène), Sournoiserie A (invocation de Thauthaudarmafur) |
| t3165 | [#89743](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), [#90221](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#90221), [#90520](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#90520), [#90976](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#90976) | — |
| t3324 | [#95150](https://www.lemondededuralas.org/t3324-duel-zayn-awarth-contre-azriel#95150) | — |
| t3512 | [#99071](https://www.lemondededuralas.org/t3512-pnjcylicia-eldarian#99071), [#99340](https://www.lemondededuralas.org/t3512-pnjcylicia-eldarian#99340) | — |
| t3614 | [#100442](https://www.lemondededuralas.org/t3614-duel-garran-contre-cylicia#100442), [#100841](https://www.lemondededuralas.org/t3614-duel-garran-contre-cylicia#100841) | — |
| t3665 | [#102017](https://www.lemondededuralas.org/t3665-duel-lonann-alhazred-et-greil-contre-cylicia-condoris#102017), [#102095](https://www.lemondededuralas.org/t3665-duel-lonann-alhazred-et-greil-contre-cylicia-condoris#102095), [#102114](https://www.lemondededuralas.org/t3665p25-duel-lonann-alhazred-et-greil-contre-cylicia-condoris#102114) | — |
| t3758 | [#103409](https://www.lemondededuralas.org/t3758-pnj-mercenaire-skarnien-contre-veronia-pyraethus#103409), [#103513](https://www.lemondededuralas.org/t3758-pnj-mercenaire-skarnien-contre-veronia-pyraethus#103513) | — |
| t4380 | [#116541](https://www.lemondededuralas.org/t4380-duel-elijah-contre-kaina#116541) | — |
| t4382 | [#116545](https://www.lemondededuralas.org/t4382-duel-dame-ara-contre-charlotte-roseline-iii#116545) | — |
| t4420 | [#117251](https://www.lemondededuralas.org/t4420-pnj-charlotte-roseline-iii-g-l-a-d-i-a-t-o-r#117251) | Charlotte Roseline III |
| t4475 | [#118103](https://www.lemondededuralas.org/t4475-pnj-dame-ara-contre-eldarian#118103) | — |
| t5307 | [#131027](https://www.lemondededuralas.org/t5307-auto-duel-aeden-vs-k-illa#131027), [#131700](https://www.lemondededuralas.org/t5307-auto-duel-aeden-vs-k-illa#131700) | K'illa |
| t5548 | [#134953](https://www.lemondededuralas.org/t5548-auto-duel-varnas-vs-cyrus#134953), [#134988](https://www.lemondededuralas.org/t5548-auto-duel-varnas-vs-cyrus#134988) | — |
| t5895 | [#142108](https://www.lemondededuralas.org/t5895-auto-duel-varnas-contre-alba#142108), [#142153](https://www.lemondededuralas.org/t5895-auto-duel-varnas-contre-alba#142153) | Varnas |
| t5917 | [#142443](https://www.lemondededuralas.org/t5917-varnas-vs-ceinwynn-termine#142443), [#142580](https://www.lemondededuralas.org/t5917-varnas-vs-ceinwynn-termine#142580), [#142737](https://www.lemondededuralas.org/t5917-varnas-vs-ceinwynn-termine#142737) | Varnas |
| t5944 | [#142948](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#142948) | Varnas |
| t5946 | [#142926](https://www.lemondededuralas.org/t5946-auto-duel-aeden-contre-elijah-finit#142926), [#143896](https://www.lemondededuralas.org/t5946-auto-duel-aeden-contre-elijah-finit#143896), [#144127](https://www.lemondededuralas.org/t5946-auto-duel-aeden-contre-elijah-finit#144127) | Abigael |

Les trois Abigaël (t5946) restent un cas de mécanique particulière : ne pas transformer automatiquement le 0/0/0 en KO. Les triplets candidats encore natifs doivent être rattachés seulement lorsque la limite et le rôle de l'acteur sont attestés.

## 3. Vitesses automatiques : 576 bandeaux en copies

390 messages du corpus principal possédant 576 bandeaux manuels ; 575 valeurs remplacées par auto dans leur **nœud source** après restitution de l'original, puis conversion à nouveau. Une valeur composite (« 4463 5588 », t5709 #139195) a été laissée telle quelle par le test. 573 bandeaux auto reconnus : 342 numériques et 231 indéterminés. Aucune dérive de membres ou de somme entre le comparateur du bandeau manuel et son équivalent auto. Aucun total numérique vide de membres. Les quatre repros incorrectes SOC-008 restent corrigées. Les 56 différences avec les totaux écrits par l'arbitre sont des différences de comparaison, pas des erreurs prouvées. Deux bandeaux Vynotyx [t4098 #114023](https://www.lemondededuralas.org/t4098-en-quete-de-tungstene-part-ii-termine#114023) redeviennent natifs lorsque forcés en auto ; aucune somme fausse n'est alors générée. Vérifier ce cas de compatibilité, ne jamais modifier le vrai total publié. 390 restaurations exactes sur les copies modifiées.

## 4. KO / vitalité incertaine : 18 variantes synthétiques

KO, K.O., mort, 0, 0 PV, 0 points de vie, 0 vies, ancienne valeur barrée suivie d'un zéro, KO (+50/t) : carte hors combat, somme du groupe excluant le combattant. Correction 100→25 et 3 vies comptent comme vivants. Correction 100→? donne un total indéterminé, pas une somme fausse.

Point à clarifier : « 0 (+50/t) », « 0 - 20 » et « 0% » restent interprétés comme en jeu et inclus dans la somme (495 au lieu de 305 si KO). Le premier signale un zéro avec variation, les deux autres sont ambigus. Déterminer la convention du juge, ou rendre le total indéterminé si la vitalité effective n'est pas certaine. Aucune occurrence de zéro préfixé avec modificateur vivant dans les 4 967 cartes réelles contrôlées ; cas synthétique, pas une nouvelle erreur attestée en production. Conserver les exceptions Abigaël.

## 5. Masquages et faux déclenchements : 26 variantes synthétiques

24 témoins passent le comportement attendu : attribut hidden, inert, aria-hidden, tailles et opacités nulles, descendant caché, classe CSS indépendante, titre/séparateur masqué seul, zones de citation/spoiler/code/signature/carte privée, BBCode brut fermé ou non, citation suivie d'un vrai combat (les deux cartes du vrai combat seulement). Aucune transformation à l'intérieur des conteneurs réservés. Les deux styles CSS dépendant du parent de l'AUD-007 reproduisent toujours la réapparition (0→1 occurrence visible) sous jsdom. Pas une fuite réelle attestée sur Dùralas ; contrôle navigateur conseillé avant publication.

## 6. Propriété des capacités : contrôle indépendant sur 1 465 messages

6 699 contrôles de rattachement à nœud original ou texte unique, propriétaire déduit uniquement d'un triplet visible attesté et d'une limite simple. Zéro transfert confirmé ; les doublons textuels ne sont pas attribués par cette méthode. Ce contrôle ne devine ni intention du juge ni propriété des capacités hors limites fiables.

## 7. États explicites des puces

3 019 puces portant une classe source explicite et rendues avec picto : aucun conflit constaté (volée, bloquée, utilisée, inactive, imblocable). 113 lignes avec classe d'état restent hors des cartes ou non intégrées par ce contrôle : certaines sont les malus, encarts, acteurs natifs ou zones incertaines. Ne pas toutes convertir de force.

## 8. Intégrité numérique dans la construction

14 773 champs numériques contrôlés du modèle de lecture, avant l'appel `build`, jusqu'au texte final rendu de la valeur et de ses annotations. Zéro différence de séquence numérique, y compris valeurs annotées. C'est un contrôle du rendu du modèle parsed, pas une preuve que chaque champ natif a été correctement reconnu : les omissions des passes 1–2 restent distinctes.

## 9. Portraits et identité exacte

2 837 sources d'images associées à des profils contrôlées, dont 2 565 correspondances de noms/alias exacts. Zéro image de source différente de celle résolue, zéro nom exact avec source existante mais sans portrait dans cette vérification. Pas de portrait inventé ; les trois alias de l'AUD-004 doivent toujours être validés séparément. Préserver les cartes personnalisées du propriétaire.

## 10. Charge et restauration

Deux itérations synthétiques par taille, avec le CSS du HUD chargé dans jsdom ; deux camps à statistiques simples. Ce ne sont **pas des temps navigateur**. La machine effectuait d'autres tâches d'audit au début de la série ; les mesures absolues ne permettent pas de conclure à un ralentissement réel du forum.

| Acteurs | Temps médian de conversion local (ms) | Cartes | Stabilité et restauration |
|---|---:|---:|---|
| 25 | 1 535 | 25 | 2/2 |
| 75 | 2 496 | 75 | 2/2 |
| 150 | 5 942 | 150 | 2/2 |
| 300 | 18 108 | 300 | 2/2 |
| 600 | 74 896 | 600 | 2/2 |

10/10 rendus exacts, 10/10 doubles rendus et restaurations exactes. La croissance devient plus que linéaire en présence du CSS dans ce moteur de simulation ; les gros combats méritent un contrôle de profilage en Chromium avec le thème réel. Aucun acteur perdu ni erreur.


Contrôle supplémentaire **sans CSS**, sur la même machine, 100/300/600 acteurs : 3 561/16 144/53 118 ms, trois rendus et restaurations exacts. La croissance existe donc également dans ce simulateur sans feuille de style. Ce contrôle ne contredit pas une mesure Chromium plus rapide et n'est pas une prédiction de temps réel. Il donne une raison de surveiller la complexité et de profiler les plus gros messages sous navigateur.

## Bilan et relais

- Les **90 nouveaux sujets** fournissent 201 messages candidats, avec 34 présentations de combat encore non converties à qualifier et 34 partiels. La proposition t3324 #96299 doit rester native. Le rapport liste les adresses exactes.
- Le corpus historique de 1 465 messages tient sur les contrôles chiffrés, propriétaires, états et portraits testés. Les contrôles de calcul automatique révèlent deux bandeaux anciens qui restent alors natifs, non une somme inventée. Les cas synthétiques zéro annoté et CSS contextuel méritent une règle de prudence ou une vérification navigateur.
- Le ZIP complémentaire privé `Duralas-Corpus-Public-201-AUD008.zip` est disponible dans les fichiers du propriétaire, sans remplacer les deux autres corpus. Les 201 extraits relus avec navigation reproduisent exactement noms, statistiques, KO, portraits et alertes des pages complètes, 479 cartes, 201 restaurations et doubles rendus identiques. Ne pas publier les HTML dans le dépôt.
- Recommandation : traiter d'abord les formats récurrents (Dégâts classés Vitesse, ordre inversé, anciennes couleurs, champs répartis, × et libellés de race), puis les cas isolés. Conserver les protections, les contenus du juge et les chiffres écrits. Ne pas ouvrir un lecteur universel pour augmenter artificiellement le compteur.
- Ce lot est distinct des 58 partiels AUD-006 et des deux omissions Rabclaw AUD-007. Aucun changement de code ni de production ; Codex assure les corrections et le propriétaire décidera de la publication.
