# Dùralas · Historique des vérifications

[Suivi actif](../SUIVI.md) · [Consigne d’I.D.A.](IDA.md) · [Version publiée](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json)

## Reprise du 27 décembre 2026

Les 42 premiers cycles et les décisions antérieures sont conservés dans le [tableau à la date de reprise](https://github.com/Delta-Delete/duralascombat/blob/4f6124c082037285b06ad58b2db26f68c24928aa/SUIVI.md) et la [copie complète des rapports](https://github.com/Delta-Delete/duralascombat/tree/4f6124c082037285b06ad58b2db26f68c24928aa/audits). La branche `archive/ida-001-042` pointe sur cette révision. Les liens d’origine restent accessibles.

Archiver un rapport ne signifie pas que chacun de ses messages a été converti. Les correctifs déjà diffusés gardent leurs tests. Les vérifications membre et les décisions d’arbitrage encore utiles ont été reprises dans le tableau actif.

| Lot | Décision et preuve |
| --- | --- |
| AUD-001 à 036 | [Revue des 164 dossiers](../revues/AUD-001-036.md) et [détail](../revues/DOSSIERS-001-036.md). |
| AUD-037 et 038 | [Reprise de 33 dossiers et 15 nouveaux](../revues/AUD-037-038.md) et [décisions](../revues/DOSSIERS-527.md). |
| AUD-039 | [Correctifs de la 5.28](../revues/AUD-039.md), vérification membre déjà consignée. |
| AUD-040 et 041 | [Treize dossiers et un cas annexe](../revues/AUD-040-041.md). Les tours d’Urua restent des témoins de non-régression. Les quinze lectures partielles de Thalwë conservent les descriptions adverses. |
| AUD-042 | [Huit dossiers](../audits/AUD-042-cycle-0630-v529.md), vingt messages datés de 2018 à 2023. Hors périmètre des nouvelles adaptations. Vérifications réservées conservées séparément. |
| AUD-043 | [Tri des quatre dossiers](../audits/AUD-043-cycle-0700-v530.md). Les trois causes récentes restent actives. [Marania](../audits/HUD-5114-129472.md) et son Farfadet relèvent du message du 13 décembre 2023. La conversion incomplète doit céder la place au texte d’origine. |

La date du dernier message d’un sujet et sa date de création ne servent pas à classer tous ses tours. Le cas d’une discussion qui traverse le changement d’année est couvert par les tests du moteur.

## Version 5.31 · 27 décembre 2026

[Publication](https://github.com/Delta-Delete/duralascombat/commit/16dc1688fa28f506ae0b572dc54052aec1ef15e2) · [GitHub Pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52068120085) · [Contrôle de main](https://github.com/Delta-Delete/duralascombat/actions/runs/52068116156) · [Contrôle de gh-pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52068121718) · [Périmètre et tests](https://github.com/Delta-Delete/duralascombat/blob/16dc1688fa28f506ae0b572dc54052aec1ef15e2/docs/versions/PHASE531.md)

SOC-019 validé sur le périmètre public. Les trois branches du site ont été alignées sur la même révision. La version incorpore les correctifs 5.29 et 5.30. Le lanceur, le mode forum, les dix sujets d’essai, les illustrations et les cadrages existants sont conservés.

- 2 673 tests automatisés réussis, 26 scénarios Chromium et 727 portraits locaux chargés. Les trois empreintes historiques restent identiques sur 1 887 messages. Les 1 361 témoins publics et les 974 occurrences des rapports 040 et 041 conservent les résultats attendus sans bandeau de date.
- Avec le thème et le bandeau, 32 pages à sept largeurs, 565 messages distincts. Quinze anciens tours partiels retrouvent le message initial. Les 35 combats anciens déjà complets conservent leurs 248 cartes. Aucun changement sur les 191 messages datés de 2024 ou plus récents.
- Sur 42 opérations de préparation possibles, 26 ne sont plus appelées hors du registre. Sur 974 corps isolés, 193 messages sans indice évitent la lecture détaillée. Les mesures de temps varient entre les passages. Le résultat ne permet pas de déduire une accélération générale du forum.
- Après publication, les 31 ressources testées sur GitHub Pages sont identiques aux fichiers validés. Chromium en mode invité a chargé les sujets publics et la version servie du HUD, avec une partie des dépendances du thème en cache local. Les 18 contrôles couvrent 332 cartes et 176 images décodées, les sept largeurs, la restauration du contenu, une fiche, un message ordinaire et le mode `?hud=off`. Aucun écart inexpliqué. Le message 129472 de Marania reste intact. Les treize portraits régionaux ont aussi été chargés séparément.

Les témoins réservés restent à contrôler par I.D.A. en session membre. Les causes récentes du cycle 043 ont été triées séparément des modifications de cette version.

### Contrôle membre du 27 décembre 2026

À 07 h 45 CET, mode forum 5.31, main/gh-pages/develop au commit `16dc1688fa28f506ae0b572dc54052aec1ef15e2`. Empreinte SHA-256 du moteur distribué et de la copie testée identique : `3c5fe9d6118fa2ab6ed2a5ae32e0df6495a2d4ae47849ca49dd29a09847d96ef`.

- Dix contrôles : configuration et branches ; date réelle de publication ; active combat/arène ; statistiques ; capacités et états ; K.O. et jauges ; portraits ; zones protégées et lisibilité ; rejeu daté avec double lecture/restauration ; assemblages et tests Chromium. Échantillon minimal consolidé : 54 pages en session membre, 829 occurrences de messages (rappels possibles), 645 cartes, 105 K.O., 353 références d'images, aucun échec d'image chargée, débordement de carte ou intrusion détecté à la largeur courante. 25 lectures partielles (quinze autogestions signalées, huit présentations de préparation et deux tours réservés), sans assimiler absence d'image ou données manquantes à une erreur.
- 299 fragments publics rejoués avec le véritable bandeau de publication (43 + 14 pages). 203 → 200 cartes sur le premier lot : seule différence, le [message 129472](https://www.lemondededuralas.org/t5114-a-la-recherche-du-venin-des-mysteres-forestiers-pw-hildatermine#129472) du 13 décembre 2023, intégralement natif. En session membre, son HTML de corps correspond exactement à `?hud=off` (neuf combattants, vitesses 413/840, spoiler) ; le message de conclusion de janvier 2024 demeure narratif. Sur le deuxième lot, 119 rendus et 258 cartes inchangés. Zéro erreur de restauration sur les 299.
- Deux tours complets de juin 2020 conservent 13 cartes, 46 lignes et 4 K.O. : [Piraterie en eaux troubles](https://www.lemondededuralas.org/t2895p50-piraterie-en-eaux-troubles-pw-edward-kidd#100410). Les trois tours 2024 de Melhyndil restent partiels comme attendu jusqu'au correctif spécifique. La date n'est donc pas celle du sujet.
- `npm run check` indépendant : 2 673/2 673, aucune erreur ; 26 scénarios Chromium à neuf largeurs de 320 à 810 px, 727 portraits locaux chargés et dessinés. Les tests de capitaines, totem et ralliement synthétiques passent ; leurs témoins membres exacts restent à vérifier.
- SOC-018 : [revue membre des correctifs 040–041](../revues/AUD-040-041.md#vérification-membre-531). Les 29 tours récents prioritaires (Zev, Rowtag, Holith et Thalwë) sont vérifiés en session membre et comparés à la source native, sans perte détectée ; les quinze Thalwë restent partiels avec texte adverse et K.O. visibles. La Pierre carnivore de février 2024, les deux témoins de mai 2026 de l'alias Archer Rabclaw et les témoins anciens complets sont aussi conservés.
- D106, D140 : les avertissements sont présents sur la version servie ; aucune valeur ni attribution n'est inventée. Les décisions restent aux arbitres.
- Nouveau signalement unique : [dernière fiche avant le code copiable](../signalements/HUD-RESERVE-fin-fiche-code.md). Dix blocs de code inchangés ; cause de lecture du dernier combattant reproduite sur exemple fictif, pas de régression de protection. Aucun identifiant réservé publié. Les deux tours réservés à K.O. partiel déjà documentés ont été retrouvés ; [preuve ajoutée au dossier existant](../audits/AUD-017-cycle-1800-v522.md#contrôle-du-27-décembre-2026), sans extrapoler une règle tant que la cause exacte n'est pas isolée.

## Publication du 27 décembre 2026 · 5.32

[État de la candidate et bilan avant diffusion](https://github.com/Delta-Delete/duralascombat/blob/692628371629090578e325ca850053a6fe8225cb/SUIVI.md) · [Version publiée](https://github.com/Delta-Delete/duralascombat/commit/1d451467f8bef55f64dd211bc7f038f9d3bac63c) · [GitHub Pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52079212696)

Le moteur est identique à celui de la seconde candidate. Les vérifications de develop, main et gh-pages ont réussi. Les 31 fichiers servis contrôlés correspondent à la révision publiée. Les 2 789 tests, les 29 scénarios Chromium à neuf largeurs et les 727 portraits passent.

Sur 20 chargements publics sous Chromium à sept largeurs, dont un témoin désactivé, le pilote produit 415 fiches et les 282 images attendues sont décodées. Aucun débordement des fiches, aucune erreur du moteur ni perte de nœud à la restauration. Le premier chargement de t5823 a dépassé le délai de la sonde. La reprise isolée confirme les 18 fiches.
