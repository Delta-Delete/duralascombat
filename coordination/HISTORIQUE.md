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
