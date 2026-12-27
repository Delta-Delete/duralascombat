# AUD-003 · Rejeu des archives V5, régressions bloquantes

[Retour au suivi](../SUIVI.md) · 26 décembre 2026

**Avis : ne pas publier en l'état.** Le contrôle porte sur le lecteur, pas sur l'esthétique ou l'ensemble des tests de la phase 5. Les anciennes règles ciblées ne doivent pas être rendues inopérantes par la nouvelle preuve de combat. Les données natives sont conservées ; les régressions concernent la conversion, pas la suppression des messages du forum.

## Révisions et couverture

- Phase 4 corrigée : [45f1f86e](https://github.com/Delta-Delete/duralascombat/commit/45f1f86e4f4fdb317182e4abab0759183acdcc8a), `hud.js` SHA-256 `acd888210bd9aeb324a9da5e635cc4d36eecf1201acd863aa7c5b6b25e8cf2a7`.
- Comparaison : 4.20 [6458d135](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9), résultats SOC-002 et prototype 4.21 distincts.
- 1 465 messages publics archivés, dont 82 fiches de membres ; mêmes portraits et paramètres. Double rendu + restauration sur tous. 56 contrôles complémentaires sur **pages complètes originales** incluant les variations de nombre de cartes et de bandeaux, identiques au rejeu isolé pour les cartes. 79 messages ciblés contrôlés pour la propriété des effets, dont les 31 tours AUD-005.
- Phase 5 [ca827df4](https://github.com/Delta-Delete/duralascombat/commit/ca827df4c914b46113d0beeb1a4e6ea2357eeaea), SHA-256 `3f1f075631f517e4aae1ccb5aa8de4e2f09216dfcc75539f410c075662103889` : les 14 témoins de régression (12 variations négatives de nombre de cartes + p132322 et p114023) ont été **reconfirmés sur pages complètes**, avec restauration exacte. Rejeu exhaustif phase 5 achevé (voir complément ci-dessous). Aucun changement de production.

## Résultat quantitatif phase 4

| Mesure | 4.20 | 45f1f86e |
| --- | ---: | ---: |
| Cartes (toutes) | 4 741 | 4 716 |
| Cartes combat | 4 607 | 4 583 |
| Tours combat avec HUD | 1 373 | 1 364 |
| Tours combat avec avertissement de lecture partielle | 157 | 120 |
| Capacités et notes rendues (toutes) | 11 325 | 11 388 |
| Bandeaux d'équipe | 561 | 563 |
| Restauration exacte / double rendu identique | — | 1 465/1 465 |
| Erreurs d'exécution | — | 0 |

39 cartes de plus en additionnant les **gains de nombre** par message, mais 64 de moins en additionnant les **pertes de nombre** (dont une intrusion volontairement supprimée). Au niveau des identités : 66 cartes antérieures non retrouvées dont 1 intrusion, et 41 nouvelles identités rendues. 42 des 157 messages initialement partiels ne présentent plus l'alerte tout en conservant un HUD ; cela ne prouve pas que toutes leurs omissions soient résolues. Un autre perd tout son HUD, six acquièrent une alerte partielle. Sur les 107 partiels du prototype 4.21, quatre ne sont plus signalés et ont toujours un HUD, un perd le HUD, les autres restent partiels. On ne doit pas compter un tour devenu natif comme résolu.

## P0 — Régressions de conversion confirmées, phase 4 et phase 5

| Sujet / messages | 4.20 → V5 | Observation |
|---|---:|---|
| [Zev vs Thalwë, t6244](https://www.lemondededuralas.org/t6244-auto-duel-zev-vs-thawle#148581) : 148581, 148935, 149035, 149990, 149995, 150005 | 18→0 | Six tours complets disparaissent du HUD. Titre « Fiche de Zev », séparateur centré .titre2 « Contre », triplets de Zev, Thalwë, Esprit Elfique. Adresses anciennes déjà dans lectureFinale. |
| [Capture Doppel/Sphinx, t3708](https://www.lemondededuralas.org/t3708-capturedoppel-sphinx#102542) : 102542, 103269 | 4→0 | Titre `[CAPTURE] Arkos - Sphinx`, séparateur HR, deux fiches bestiaire. Les deux tours étaient déjà ciblés. |
| [Garde Zéphyr / Clan Yhnfest, t4840 #124496](https://www.lemondededuralas.org/t4840-faction-guerre-la-garde-zephyr-et-mouss-queterres-contre-le-clan-yhnfest#124496) | 38→0 | Tour de faction entier. Titre .titrerace avec CONTRE, séparateur vide, bandeaux et triplets. Les engins doivent rester natifs **sans perdre les 38 cartes ordinaires**. |
| [Dinos t4103 #114871](https://www.lemondededuralas.org/t4103-pique-nique-au-lac-limni-pw-neivin-doe-azrieltermine#114871) | 11→10 | Holy, Lune (compagnon), Renard (invocation) sortent du HUD ; Mi 1 et Mini-Mi A deviennent cartes. Les trois omissions sont signalées ; aucune fusion par nom. |
| [Dinos t4554 #120496](https://www.lemondededuralas.org/t4554-chasse-au-gros-reptile#120496) | 15→13 | Lune (compagnon), Azriel sortent du HUD ; signalées. |
| [t5201 #132322](https://www.lemondededuralas.org/t5201-un-petit-pas-vers-la-paix-de-ce-royaume-pw-sobek#132322) | 8→8 | **25 lignes de capacités précédemment rendues deviennent natives hors des 7 cartes concernées, sans alerte.** Les listes sont encore visibles ; leur attribution doit être vérifiée et les limites incertaines signalées. |
| [t4098 #114023](https://www.lemondededuralas.org/t4098-en-quete-de-tungstene-part-ii-termine#114023) | 7→7 | 2 bandeaux de vitesse (1842/3350) redeviennent natifs, alors que les cartes et leurs données restent affichées. À conserver comme textes natifs ou à remettre dans le HUD sans inventer de total. |

Les neuf premiers tours (t6244/t3708/t4840) représentent 60 cartes légitimes qui n'apparaissent plus dans le HUD. Leur HTML source reste accessible. Les témoins ci-dessus sont confirmés sur pages complètes et sous la phase 5, pas uniquement sur fragments synthétiques.

### Hypothèse de diagnostic ciblée

Les restrictions de preuve dans `scopedArchive` et les lecteurs d'archives sont plus strictes que la V4.20. Le titre `Fiche de Zev`, un titre de capture et le titre de guerre de faction ne sont plus des preuves autonomes équivalentes. Contrôler `archiveProof`, `combatTitle`, `versusNames`, les séparateurs et le régime des adresses existantes. Ne pas supprimer la sécurité générale : ajouter un témoin positif exact et un témoin négatif voisin, prouver les limites par deux triplets et contexte valide, puis conserver les exceptions ciblées déjà approuvées. Le cas t4840 requiert une règle distincte des engins. Pour les deux tours dinos, comparer les nœuds de début et fin des acteurs manquants et les listes imbriquées ; ne pas déplacer des capacités entre acteurs.

## Corrections vérifiées et anomalies restantes

- **Kli-Cti corrigé** : [t5925 #155802](https://www.lemondededuralas.org/t5925-fiche-kli-cti#155802), Zap'py intrusif 1→0, carte personnalisée inchangée par rapport au HTML source (différence attendue avec l'ancien rendu). N'apparaît plus comme perte légitime.
- **Sournoiserie A corrigée** : [t5449 #134299](https://www.lemondededuralas.org/t5449-combat-caelan-contre-carmina-von-darken#134299), 0 PV avec modificateurs désormais KO ; 11 cartes conservées.
- **Lashgob corrigé** [t4451 #117850](https://www.lemondededuralas.org/t4451-quete-speciale-capture-de-cerf-royal#117850), deux tourelles et Contrecoup rattachés, état non renseigné (pas inventé), 2 cartes stables.
- 13 tours demandés : 175→137 cartes ; la différence vient exclusivement du tour de guerre t4840. Les autres 12 conservent leurs cartes ; Lashgob seul voit l'alerte partielle disparaître au profit de l'état indéterminé.
- 7 omissions silencieuses AUD-004 : Giga-pède [127720](https://www.lemondededuralas.org/t5108-quete-capture-familier-proie-et-predateur#127720) et [127722](https://www.lemondededuralas.org/t5108-quete-capture-familier-proie-et-predateur#127722) restent sans HUD ; Rabclaw [76915](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#76915) et [77979](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#77979) restent à une carte ; les 3 tours Sponk [152504](https://www.lemondededuralas.org/t6502-combat-garde-puits-contre-sslozmek#152504), [154472](https://www.lemondededuralas.org/t6502-combat-garde-puits-contre-sslozmek#154472), [155295](https://www.lemondededuralas.org/t6502-combat-garde-puits-contre-sslozmek#155295) ont maintenant une alerte Le Garde-Puits · Lecture partielle, sans récupération de carte. Il s'agit d'une meilleure signalisation, non d'une correction complète.
- 25 auxiliaires Mirage/Totem signalés en AUD-004 : aucun nouveau nom de carte autonome correspondant dans ces 25 occurrences. Ce ne sont pas 25 combattants complets certains ; vérifier au cas par cas le rôle, l'absence de vitesse/dégât ne doit pas en faire des statistiques inventées.
- 9 cartes des 3 alias (Azarël, Melyndil, @Garzvorgh dit Kalevala) restent sans portrait ; registre volontairement inchangé. Pas de portrait inventé.
- 430 attributions de contenu unique testées sur 79 messages ciblés : aucun transfert certain détecté par le contrôle de propriété ; les cas d'effets homonymes n'en constituent pas une preuve. 79 restaurations et doubles rendus exacts.

## AUD-005 : vrai HTML, pas seulement la reproduction minimale

- 73 capacités hors fiche : 8 rejoignent effectivement le propriétaire (4 lignes Cthonyak sur 160653/162182, 4 Sagesse du Sphinx sur 156023/156025/156027/156029). **65 lignes restent natives**, dont les six « Vitesse » du Paria qui signifient deux dés contre le Conservateur (contrôlées individuellement sur le DOM, pas confondues avec la stat). Cthonyak a maintenant deux avertissements de lecture partielle, mais pas tous les effets manquants récupérés. 36 lignes Malus restent distinctes.
- 47 pages complètes d'AUD-005 (701 instances de messages), avec les 22 sans HUD, 64 partiels et 7 exclus/ambigus. Les **22 messages sans HUD restent sans HUD**, bien que le préfiltre de page soit positif dans les 22 cas. La cause est à chercher dans le lecteur final, non dans le chargement du script. Les rapports AUD-005 donnent les 11 sujets et 22 adresses. Un des 64 partiels est récupéré sans alerte avec 3 cartes au lieu d'une ([t4300 #114473](https://www.lemondededuralas.org/t4300-duel-svetlana-vs-tamel-alona#114473)); les 63 autres restent partiels. Aucun nouveau candidat non pertinent converti dans les 47 pages. Les restaurations et exécutions y sont intactes.
- Les exceptions Stàralas restent hors périmètre.

## Vitesses

561→563 bandeaux ; avec la même extraction numérique (valeurs entières signées, espaces retirés) : 41→44 écarts entre chiffre publié et calcul disponible, 272→263 calculs indéterminés. Deux écarts antérieurs ne sont plus calculables ; cinq nouveaux écarts sont détectables : Cthonyak t3808 (104550,106057,105396, -49 publié contre 1 visible), et Neivin/Eldariàn t3763 (103616,103547, 1915 publié contre 2165 calculé). Cela ne prouve pas une erreur de l'arbitre : minimum de vitesse, effets et composition à vérifier, et aucun total écrit ne doit être remplacé. Les valeurs 2094 et 1953 deviennent correctement calculables dans plusieurs combats ; 2411 également dans t4709. Le texte des deux bandeaux Vynotyx reste à contrôler comme indiqué ci-dessus.

## Relais

- Bloquer la mise en production sur la perte des 60 cartes ordinaires, des deux groupes dinos et la régression de capacités de t5201 ; ajouter les vrais témoins aux tests (extraits synthétiques minimaux avec mêmes structures, plus adresses exactes).
- Préserver Kli-Cti, la reconnaissance de KO, Lashgob et les gains confirmés. Ne pas revenir aveuglément à l'ancien moteur.
- Les 22 tours d'AUD-005 et les 65 capacités natives restent à traiter, sans élargir le lecteur de façon risquée.
- Ne pas considérer les résultats du prototype 4.21 comme ceux de V5. La phase 5 a maintenu les 14 témoins testés ; rejeu intégral achevé, voir complément.
- Rendu local DOM : pas de validation visuelle exhaustive, ni vérification privée, ni publication. Le forum demeure en 4.20.

## Complément final — phase 5 (05:09 CET)

Rejeu intégral sur la révision [ca827df4](https://github.com/Delta-Delete/duralascombat/commit/ca827df4c914b46113d0beeb1a4e6ea2357eeaea). Les 1 465 instantanés de contenu (cartes, noms, chiffres, états, notes, alertes, bandeaux, portraits, zones personnalisées, texte encore natif) **sont identiques à ceux de 45f1f86e**. 1 465 restaurations exactes et 1 465 doubles rendus identiques, aucune erreur levée. Le contrôle complémentaire des 79 messages ciblés (propriété et capacités) et des 47 pages d'AUD-005 (701 instances) donne également le même résultat pour chaque enregistrement de contrôle. Les 14 cas bloquants avaient déjà été confirmés sur le HTML complet de cette révision. Les attributs d'accessibilité et le rendu CSS ne sont pas inclus dans cette comparaison d'instantanés ; le contrôle de thème et des interactions visuelles reste distinct.

**Conclusion : le rejeu AUD-003 est terminé.** La phase 5 conserve les corrections de phase 4 et les mêmes régressions. Aucun défaut ci-dessus ne doit être déclaré résolu par les tests de la phase 5. Codex intervient ensuite sur les régressions, puis une nouvelle vérification indépendante permettra de mesurer la correction. Aucune publication en production.
