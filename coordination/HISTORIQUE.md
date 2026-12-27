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

## Vérification membre indépendante de la 5.32


[Version officielle 1d451467](https://github.com/Delta-Delete/duralascombat/commit/1d451467f8bef55f64dd211bc7f038f9d3bac63c) effectivement servie et vérifiée en session membre à 09 h 12. Comparaison HUD activé/désactivé de 52 tours publics distincts, zones protégées identiques et aucune valeur publiée absente constatée. Les 2 789 tests, 29 scénarios Chromium à neuf largeurs et 727 portraits passent indépendamment.

| Dossier | Décision membre |
| --- | --- |
| [P0 Holith](../signalements/HUD-7402-168349.md) | Validé : 36 fiches/90 effets/6 K.O., total 259 sur chaque tour, aucune exception. |
| [Melhyndil](../audits/HUD-5823-140055.md) | Validé : 18 fiches et trois Sceaux, bandeaux 440/240/240, cinq retraits positifs. |
| [Cerf royal](../audits/HUD-6518-152768.md) | Validé : 24 fiches, 36 effets, 11 K.O. des invocations, taux 50 % puis 65 %, distinct des PV. |
| [Nagas régionaux](../audits/HUD-6204-147820-identites.md) | Validé pour les portraits uniquement : 15 tours, 197 fiches, cinq JPEG décodés. Les trois lectures partielles de l’Est restent ouvertes pour le Mirage. |
| [Piège Ma’ui](../audits/HUD-6870-160629.md) | Validé : 11 fiches/40 effets, bandeau 4220, zones protégées inchangées. |
| [Ma’ui barré](../audits/HUD-5486-134097.md) | Validé pour le rendu : 10 fiches/45 effets/3 K.O., alerte de fermeture littérale maintenue ; deux Lions distincts. |
| [Dartiques](../audits/HUD-5465-134198-aud002.md) | Validé : 60 fiches/96 effets, 12 K.O. et 18 retraits positifs distingués. Le cas Guêpes est distinct et reste ouvert. |
| [Spectre](../audits/HUD-3519-99164.md) | Validé : 10 fiches/24 effets, bandeaux 4086/1, pas de portrait inventé ; sept spoilers identiques. |
| [Pitiponk](../audits/HUD-6870-160629.md) | Validé : 6 fiches/21 effets, doubles 1000/925, vitesses 1488/200. |
| [Zev – Érudit](../audits/HUD-6930-159689.md) | Validé : 10 fiches/30 effets, PV 1 et aura distincts. Swen’jah et Phacochère restent à prendre. |
| [Panthère](../audits/HUD-6598-154216.md) | Validé : 12 fiches/32 effets, trois K.O. Hyène, compteur de vies séparé. |
| [Banshees](../audits/HUD-7156-163693.md) | Validé : 8 fiches/27 effets, double 869/863 PV, bandeau 600. Vautour reste ouvert. |
| [Fin de fiche avant le code](../signalements/HUD-RESERVE-fin-fiche-code.md) | Validation partielle : duel 2026 corrigé, dix codes intacts, témoin complexe 2024 reste 1/2. |

SOC-017 : deux tours réservés encore partiels, cause structurelle précise isolée et reproduite fictivement ; [dossier actif](../audits/AUD-017-cycle-1800-v522.md#cause-structurelle-isolée-en-session-membre-le-27-décembre-2026-à-09-h-07). Aucun contenu réservé publié, aucune modification du moteur ou de la production par I.D.A.

## Publication de la 5.34

Le 27 décembre 2026, [la 5.34](https://github.com/Delta-Delete/duralascombat/commit/db1f9d05efe93e145e9689e0776309b90abf6d29) regroupe les deux lots depuis la 5.32. [Tableau avant publication](https://github.com/Delta-Delete/duralascombat/blob/faead64e10c0071bc1ac07bec376b3667c86c939/SUIVI.md) · [Contrôles sur develop](https://github.com/Delta-Delete/duralascombat/actions/runs/52089111604) · [Déploiement](https://github.com/Delta-Delete/duralascombat/actions/runs/52089686335).

Les 2 838 tests passent, ainsi que les 29 scénarios réversibles sur neuf largeurs dans Chromium et le chargement des 727 portraits. Les trois lots d’archives gardent leurs empreintes sur 1 887 messages.

La 5.33 modifie dix tours publics sur 54 pages. Elle ajoute 44 fiches et 90 lignes d’effets. Pour la 5.34, la comparaison avec la 5.33 porte sur 55 pages à sept largeurs, soit 971 messages distincts. Seuls changent les trois tours de l’Est et les quatre de l’ours. On passe de 1 106 à 1 117 fiches et de 2 100 à 2 132 lignes d’effets. Les 375 messages antérieurs à 2024 conservent leur rendu. Aucun débordement des fiches ni écart de restauration observé.

Les cinq dossiers réservés passent sur modèles fictifs. Leur validation dépend du contrôle des originaux en session membre.


### 5.34 — Premières validations membre I.D.A., 27 décembre 2026 à 10 h 44 CET

Version réelle 5.34 servie, trois branches sur `db1f9d05`. [Capture de l'ours](../signalements/HUD-6588-154146.md#validation-ida-en-membre--27-décembre-2026-à-10-h-44-cet) : 4 tours, 8 cartes / 32 effets, 24 valeurs, 4 spoilers, 1 seul K.O. sur « 0 vies KAPUT », jauge sans cœur, pas de total. [Naga Est](../audits/HUD-6204-147820-identites.md#validation-ida-en-membre--27-décembre-2026-à-10-h-44-cet) : 3 tours, 33 cartes, 115 effets, 93 valeurs, Mirage seul 1000 PV sans portrait ni K.O. Aucun défaut de débordement/image, plus d'alerte partielle sur ces 7 témoins comparés au natif. 25 tests ciblés locaux réussis, bundles vérifiés ; les 5 dossiers réservés et les 10 témoins 5.33 restent à vérifier en membre. Aucun changement de production par I.D.A.

## Vérification en production par Codex le 27 décembre 2026

La [5.34](https://github.com/Delta-Delete/duralascombat/commit/db1f9d05efe93e145e9689e0776309b90abf6d29) est servie par GitHub Pages. Les contrôles sur [main](https://github.com/Delta-Delete/duralascombat/actions/runs/52089683588) et [gh-pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52089687928) ont réussi. Les 31 ressources contrôlées correspondent à la révision publiée. Les scénarios fictifs donnent les mêmes résultats avec le moteur distribué.

Sous Chromium, les 27 contrôles à sept largeurs totalisent 492 occurrences de messages, 590 fiches et 406 portraits décodés. Les 23 pages comparées au candidat donnent le même rendu. Les quatre contrôles complémentaires couvrent un duel, la désactivation du HUD, une discussion ordinaire et une fiche de personnage. Aucun débordement des cartes, doublon ou écart de restauration constaté.

En session membre, les 17 tours publics corrigés ont été comparés avec les mêmes pages ouvertes avec `?hud=off`. Les 139 fiches et les 323 lignes d’effets sont présentes. Les 419 valeurs relevées restent lisibles et les onze spoilers sont conservés. Les avertissements restants signalent les états absents du message. Les sept tours de l’ours et du Naga de l’Est recoupent la validation d’I.D.A. ci-dessus. Les dix autres tours concernent les sept corrections de la 5.33.

- [Essaim de Guêpes](../audits/HUD-5465-134198-aud002.md#vérification-en-production-par-codex-le-27-décembre-2026) · Aux tours 133107, 140740 et 142869, les 39 fiches et les 45 effets sont présents. Les K.O. sont au nombre de deux, deux et huit. Les trois Guêpes à 200 PV sont retirées au deuxième de ces tours. Les 123 valeurs relevées restent lisibles. Quatre spoilers sont présents sur ces trois messages et deux sur le premier tour témoin, resté à 12 fiches.
- [Aura exaltée à zéro barrée](../audits/HUD-4141-113074.md#vérification-en-production-par-codex-le-27-décembre-2026) · Sur les deux tours 140740 et 142869, Sslozmek garde 2 650 puis 3 052 PV. Son aura épuisée conserve le zéro et la note du Livre. Chaque fiche porte ses six effets. Ces deux tours sont déjà comptés dans l’Essaim.
- [Swen’jah et Phacochère](../audits/HUD-6930-159689.md#vérification-en-production-par-codex-le-27-décembre-2026) · Le tour 159804 donne 14 fiches et 21 effets. Ralliement reste imblocable et la Pluie conserve son état non renseigné. Les tours 154491 et 154494 donnent six fiches et neuf effets chacun. Le Phacochère conserve l’avertissement sur l’état de Charge. Les tours ont respectivement zéro et deux K.O. Les 82 valeurs relevées sur ces trois tours sont lisibles.
- [Holith et le Vautour](../audits/HUD-7156-163693.md#vérification-en-production-par-codex-le-27-décembre-2026) · Sur les deux tours du Vautour, trois fiches et cinq effets à chaque fois. Le Mirage a 555 PV puis tombe K.O. au second tour. Il ne reçoit aucun effet supplémentaire. Le Vautour conserve deux vies puis une. Les 14 valeurs relevées restent lisibles. Cette validation ne concerne que le Vautour.
- [Rédempteurs – Contre centré](../audits/HUD-5127-158091.md#vérification-en-production-par-codex-le-27-décembre-2026) · Le tour 148154 donne 12 fiches et 35 effets, trois K.O., un spoiler et les 36 valeurs relevées. Le tour témoin 147008 garde 12 fiches et 35 effets sans K.O.
- [Alpha – classe de capacité avec espace](../signalements/HUD-6118-153603.md#vérification-en-production-par-codex-le-27-décembre-2026) · Le tour 153603 donne 15 fiches et 47 effets. Les 47 valeurs relevées et le spoiler restent lisibles. Les neuf butins restent hors des cartes. Les effets sans état explicite conservent leur avertissement. Aucun tour partiel.


## Validation membre I.D.A. du dossier de fin de fiche devant code — 27 décembre 2026 à 10 h 56 CET

[Dernière fiche avant le code copiable](../signalements/HUD-RESERVE-fin-fiche-code.md#validation-finale-ida--27-décembre-2026-à-10-h-56-cet) : validé sur 5.34 en production. Témoins 2026 deux cartes chacun, aucune alerte partielle ; neuf effets sans état connu. Témoin complexe 2024 : deux cartes, six effets, note distincte et avertissement justifié conservé. Page membre : 20 cartes, 60 valeurs, 11 spoilers, dix codes intacts. Les autres alertes ne traduisent pas une perte de dernière fiche. L’ensemble des tests locaux de la révision 5.34 : 2 838 tests, 2 836 réussis, deux sautés, aucun échec.


## Vérification membre 5.35 par I.D.A. — 27 décembre 2026 à 11 h 12 CET

[Filet final avant FONT face](../signalements/HUD-RESERVE-separation-finale.md#contrôle-membre-ida-535--27-décembre-2026-à-11-h-12-cet) : validé sur les trois tours réels. 39 cartes, 87 effets, six bandeaux, neuf spoilers intacts, 124 valeurs (annotation source Exaltée conservée), deux K.O., aucune alerte. La 5.35 est effectivement servie. Les autres dossiers réservés ne sont pas clos : un tour SOC-017 a retrouvé ses 11 cartes mais une puce finale reste native, le second a 11/14 ; double barré 12/14 ; deux Mirages 1/3 chacun. La comparaison native conserve le texte, les valeurs et spoilers. Aucun identifiant réservé publié.


## Vérification finale I.D.A. 5.36 — 27 décembre 2026 à 11 h 22 CET

Version [5.36](https://github.com/Delta-Delete/duralascombat/commit/8ff394965745f1319bb4b9b277e7fb80273620de) effectivement servie en session membre. Les huit tours de la 5.35 sont conformes : 84 cartes, 175 effets individuels et deux effets collectifs, 13 K.O., 11 bandeaux, 260 valeurs originales (dont la note Exaltée conservée), 31 spoilers identiques en HTML interne et texte. Aucun avertissement partiel, débordement ou image cassée constaté. Les codes restent intacts.

- [SOC-017](../audits/AUD-017-cycle-1800-v522.md#validation-finale-ida-536--27-décembre-2026-à-11-h-22-cet) : 11/14 cartes respectivement, 13 effets individuels chaque tour, 2/6 K.O., vitesse manuelle K.O conservée. Deux désinvocations sans K.O. ; les deux encadrés collectifs sont visibles et strictement identiques.
- [Double barré](../signalements/HUD-RESERVE-deux-fiches-barrees.md#validation-finale-ida-536--27-décembre-2026-à-11-h-22-cet) : 14/14 cartes, 30 effets et 3 K.O. ; libellé singulier géré.
- [Mirages nommés](../audits/HUD-7156-163693.md#validation-finale-ida-536--27-décembre-2026-à-11-h-22-cet) : deux tours à 3/16 et état du double préservé ; signature entière identique et aucune carte dedans.
- [Séparation finale](../signalements/HUD-RESERVE-separation-finale.md#contrôle-membre-ida-535--27-décembre-2026-à-11-h-12-cet) : trois tours de la 5.35 inchangés, 39 cartes/87 effets/six bandeaux, aucune alerte.

Les trois dossiers encore ouverts sur ce lot sont validés ; aucun contenu réservé publié, aucune modification moteur/production par I.D.A.

## Bilan de la 5.36 en session membre

Le 27 décembre 2026, Codex a vérifié la [version publiée](https://github.com/Delta-Delete/duralascombat/actions/runs/52093966231) avec et sans HUD. Les sept dossiers du lot 5.34 sont validés. Les nouveaux signalements restent dans le [suivi actif](../SUIVI.md).

- Sur les 17 tours publics des lots 5.33 et 5.34, les 139 fiches, 323 effets, 419 valeurs d’origine et 11 spoilers restent visibles.
- Les huit tours réservés revérifiés donnent 84 fiches, 175 effets individuels et 31 spoilers, sans alerte ni débordement. Les deux consignes collectives restent dans leurs encadrés. Chaque Mirage conserve son état et les renforts désinvoqués restent distincts des K.O. Le double barré compte bien 30 effets individuels sur le message réel.
- Lors de son contrôle local, I.D.A. a obtenu 2 855 réussites et deux tests ignorés sur 2 857, puis 37 tests ciblés réussis et 24 variantes fictives revues. Chromium était indisponible dans cet environnement.
- Côté Codex, les 461 tests ciblés ont réussi. Sur les 1 887 messages du corpus examinés, les 155 retenus pour comparaison donnent un rendu identique. Le contrôle de 55 pages à sept largeurs couvre 971 messages distincts, dont 375 antérieurs à 2024 restés inchangés.
- Les contrôles de [develop](https://github.com/Delta-Delete/duralascombat/actions/runs/52093529643), [main](https://github.com/Delta-Delete/duralascombat/actions/runs/52093962572) et [gh-pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52093967482) ont réussi sur la même révision. Les 31 ressources distribuées correspondent à cette révision. Après reprise des six chargements hors délai, les douze contrôles Chromium sur la version distribuée ont réussi.


## Vérification finale I.D.A. 5.37 — 27 décembre 2026 à 13 h 28 CET

Main, develop et gh-pages concordent sur d40ae24 ; version 5.37 effectivement servie sur le forum en session membre. Six tours ciblés distincts revus avec HUD puis `?hud=off` : 51 cartes, 123 effets, 7 K.O., 154 valeurs publiées présentes, codes réservés sélectionnés à l'identique. Gealbhan et son Mirage : 39 cartes/101 effets, Mirage 747/207/0, K.O. final uniquement, les 20 effets du porteur et les vitesses 2767/700 sont conservés. Korbal : 8 cartes/18 effets, un K.O., deux états non renseignés et quatre mentions zombies normales, vitesse 1047. Deux duels réservés : 4 cartes/4 effets, points littéraux préservés, aucune fausse lecture partielle, sélection 852 et 878 caractères identique aux codes natifs. Deux témoins 2022 inchangés : six cartes/16 effets et un message entièrement natif. Aucun changement de production par I.D.A. Les trois dossiers sont validés en ligne ; les autres signalements restent ouverts.

## Publication et contrôle de la 5.37 par Codex

Le 27 décembre 2026, [GitHub Pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52108055224) a publié la [révision 5.37](https://github.com/Delta-Delete/duralascombat/commit/d40ae24dfc146461e1d3b06f1823d1df5efe6702). Les contrôles de [main](https://github.com/Delta-Delete/duralascombat/actions/runs/52108052073) et [gh-pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52108056447) ont réussi. Les 31 ressources servies correspondent aux fichiers testés.

La comparaison avec et sans HUD en session membre confirme le bilan d’I.D.A. sur les six tours. Le dernier Mirage de Gealbhan est K.O. Les deux marqueurs Infecté autonomes gardent leur point et leur état inconnu. Les deux sélections réelles de code, de 852 et 878 caractères, sont identiques aux originaux. Les deux points restent visibles et les deux fiches finales ne reçoivent aucun effet. La mention d’état non renseigné sur l’autre fiche du second duel est justifiée.

## Candidate 5.38 sur develop · 27 décembre 2026

La [5.38](https://github.com/Delta-Delete/duralascombat/commit/1f42795a57ea58c549e9aa18f8f2c95ad7838657) a passé les [contrôles GitHub](https://github.com/Delta-Delete/duralascombat/actions/runs/52110287478). Le [plan de vérification](https://github.com/Delta-Delete/duralascombat/blob/1f42795a57ea58c549e9aa18f8f2c95ad7838657/docs/versions/PHASE538.md) couvre les six dossiers. La 5.37 reste en production.

Comparaison locale dans Chromium sur 30 pages du forum, rappels dédupliqués. Sur 573 messages distincts, seuls les 51 tours prévus changent. Les 522 autres restent identiques. Les fiches passent de 279 à 402, les lignes individuelles de 281 à 615 et les bandeaux de 27 à 82. Les 1 114 valeurs d’origine et les 370 puces sources restent présentes. Les 94 alertes d’état non renseigné et les trois alertes de balise invalide sont attendues. La deuxième lecture et le retour au texte d’origine sont stables, sans remplacement de nœud. Un second passage sur 14 pages représentatives à sept largeurs de 320 à 1 920 px confirme l’absence de débordement des fiches.

Les 2 943 tests locaux, les 29 scénarios Chromium et le chargement des 727 portraits ont réussi. Sur 55 autres pages vérifiées à sept largeurs, les 971 messages distincts conservent leur rendu, dont 375 antérieurs à 2024. Les deux tours réservés du dossier des triplets en fin de puce restent à comparer en session membre après publication. Seuls des exemples fictifs ont servi aux tests de ces deux variantes.

Les trois lots AUD003, AUD006 et AUD008 conservent leurs empreintes de rendu sur 1 887 messages. Le tour 89743 du duel d’Azriel et Zayn conserve sa lecture partielle connue. Les deux invocations et la séparation des camps sont imbriquées dans une même puce.

## Mise en ligne du HUD 5.38 par Codex le 27 décembre 2026

[Révision](https://github.com/Delta-Delete/duralascombat/commit/1f42795a57ea58c549e9aa18f8f2c95ad7838657) · [Contrôles de main](https://github.com/Delta-Delete/duralascombat/actions/runs/52115625486) · [GitHub Pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52115628143) · [Contrôles de gh-pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52115629496). Les deux branches de publication pointent vers le même commit. Quatre fichiers sur 31 étaient encore en cache au premier passage. À la seconde lecture, les 31 concordent sans paramètre de rafraîchissement.

Rejeu dans Chromium des 30 pages de contrôle avec les ressources de production. Les 51 tours ciblés donnent 402 fiches et 615 lignes individuelles, notes comprises. Les 1 114 valeurs publiées sont présentes. Les résultats, le second rendu et la restauration concordent avec la candidate, y compris pour les 522 messages voisins. Comparaison directe en session membre avec le mode natif sur les quatre tours de l’Homme-requin et le tour de la Ruche. Le O de la Reine et les deux zéros des Mimics restent distincts. Les vérifications en session des deux témoins réservés restent indépendantes du rejeu public.


## Vérification finale I.D.A. 5.38 — 27 décembre 2026 à 14 h 44 CET

**5.38 : six dossiers publics validés en production à 14 h 44 CET.** 51 tours originaux en session membre, 402 cartes, 465 effets marqués, 50 K.O., 29 retraits, 1 114 valeurs et 58 spoilers conservés, 82 bandeaux ; aucune lecture partielle, perte d'effet, image cassée, intrusion ni débordement constaté. Les huit capacités volées sont marquées correctement. Les deux témoins réservés relèvent de Stàralas, hors périmètre sur instruction du propriétaire : non contrôlés, non déclarés validés. Les huit autres dossiers actifs demeurent. Aucun changement de production par I.D.A.

## Contrôles intermédiaires de la 5.38

Les étapes suivantes précèdent la validation des six dossiers publics à 14 h 44 le 27 décembre 2026. Stàralas a été écarté du suivi.

**[5.38 publiée](https://github.com/Delta-Delete/duralascombat/commit/1f42795a57ea58c549e9aa18f8f2c95ad7838657)** · [Diffusion Pages](https://github.com/Delta-Delete/duralascombat/actions/runs/52115628143) · [Plan de vérification](https://github.com/Delta-Delete/duralascombat/blob/1f42795a57ea58c549e9aa18f8f2c95ad7838657/docs/versions/PHASE538.md). Les 31 fichiers servis ont été comparés à la révision publiée. Les 51 tours publics ont été rejoués dans Chromium avec ces fichiers. Conserver le suivi des vérifications en session membre ci-dessous.

**Contre-audit I.D.A. de la candidate 5.38, 27 décembre 2026 à 13 h 59 CET.** Révision `1f42795a57ea58c549e9aa18f8f2c95ad7838657`, empreinte Git du bundle contrôlée, 2 943 tests locaux (2 941 réussis, deux sautés, aucun échec). Relecture indépendante des 51 tours publics concernés sur 5.37 et 5.38 : 102 rejeux, 402 cartes contre 279, 465 lignes d’effets marquées contre 268, 50 K.O. contre 12, 29 retraits contre quatre. Toutes les 1 114 valeurs publiées encore présentes, 58 spoilers et tous les codes identiques, deuxième lecture et restauration des nœuds exactes sur 102 rejeux. Aucune alerte partielle ; seules les alertes de source valide (état non renseigné et balise de la Fée) persistent. Mirages de Dame Ara sans portrait ni statistique supplémentaire, O de la Reine sans K.O., deux Mimics à zéro effectivement K.O., six tours de la Taverne avec les 60 effets, 32 tours du Manoir avec les nombres de fiches attendus. Production encore 5.37 à cette vérification de configuration. **Contrôle de non-régression élargi terminé à 14 h 02 CET :** 98 témoins distincts par version, soit 196 rejeux (96 messages publiés depuis 2024, deux anciens de 2022). Les 47 témoins hors lot conservent exactement 261 cartes, 615 effets, 26 K.O. et les deux alertes partielles préexistantes ; aucune différence de compte, de comparaison des valeurs, de code/spoiler ni de stabilité/restauration. Les deux anciens restent strictement inchangés (six cartes, 16 effets). Les huit nouveaux écarts du comparateur de structure des valeurs sont dans les tours ciblés, dont les valeurs sont toutes retrouvées dans le texte et la restauration dans les 102 tests dédiés. Session membre : 5.37 confirmée sur les quatre Homme-requin, encore partiels comme attendu. Les 53 tours originaux restent à vérifier après publication. Aucun changement moteur, forum ou production par I.D.A.

**5.38 réellement servie : premier contrôle membre d’I.D.A. à 14 h 34 CET.** Les treize tours publics des cinq premiers dossiers sont conformes au natif : 105 cartes, 286 effets, 25 K.O., deux retraits, 330 valeurs présentes, onze spoilers identiques, 18 bandeaux, aucun effet manquant, aucune alerte partielle/intrusion/image cassée/débordement. Homme-requin 4×4 et 20 effets, les quatre valeurs et noms rayés gardés ; trois Mirages sans portrait ni V/D (1000, 1000, K.O.) ; Talos et Magnum quatre cartes/14 et 15 effets, icône de blessure et totaux gardés ; Liche 9/10/13 cartes et 41/42/45 effets, seule alerte de balise invalide ; Ruche 24 cartes/38 effets, O barré sans KO et les deux Mimics à zéro K.O. Les deux tours réservés du dossier Talos et les 38 du Manoir/Taverne restent à contrôler. Pas de modification moteur, forum ou production par I.D.A.

**Contrôle complémentaire I.D.A. à 14 h 39 CET (copies publiques fraîches, pas session membre).** Le bundle réellement hébergé 5.38 a la même empreinte Git `329a62880cf19c560351a5710942340347ac4252` que la candidate validée. Les 38 tours restants du Manoir et de la Taverne, retéléchargés sur 18 pages publiques sans connexion, donnent sur ce bundle 297 cartes, 179 effets, 25 K.O., 27 retraits, 784 valeurs, 47 spoilers identiques et 64 bandeaux. Aucun avertissement partiel, aucune perte de valeur ; répétition et restauration exactes sur 38/38. Le navigateur membre est temporairement indisponible : la validation en ligne de ces 38 tours et des deux tours réservés reste à faire. Aucun changement de production.

## Cartographie publique et références du 27 décembre 2026

**[Outils 5.39 sur develop](https://github.com/Delta-Delete/duralascombat/blob/003bc159ae46b5cc6bff01a22550749af63a9146/docs/versions/PHASE539.md)** · [Contrôles GitHub](https://github.com/Delta-Delete/duralascombat/actions/runs/52119732320) · [Familles de règles](https://github.com/Delta-Delete/duralascombat/blob/003bc159ae46b5cc6bff01a22550749af63a9146/docs/versions/FAMILLES.md) · [Témoins de référence](https://github.com/Delta-Delete/duralascombat/blob/003bc159ae46b5cc6bff01a22550749af63a9146/docs/versions/REGRESSIONS.md). Aucun changement du HUD servi. Sur 2 335 tours structurés publics, 2 193 affichent au moins une fiche et 2 046 passent sans alerte de lecture ni PV isolés. Les 74 tours du tournoi de 2024 qui partagent le format « Dé utilisé » et « VERSUS » sont à examiner ensemble.

Les 1 755 pages des 1 430 sujets ordinaires ont été contrôlées. Quinze pages d’initiation sont hors activation. Les 67 tours hors format sont comptés séparément. Le registre de test inclut les 51 tours publics validés en 5.38. Au [relevé de la coordination](https://github.com/Delta-Delete/duralascombat/blob/ef84c848f8fc4af61e510400b5e9045f99e9267d/SUIVI.md), le collecteur a repéré 23 témoins publics dans huit dossiers, dix sans HUD. Le neuvième dossier est réservé. Les observations des dossiers ouverts restent distinctes des attentes vérifiées.
