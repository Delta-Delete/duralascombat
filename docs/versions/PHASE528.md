# HUD 5.28 · Combat de Doppel, vitesses et bestiaires régionaux

La révision `5.0.0-dev.5.28` traite les trois dossiers du [rapport 039 d’I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-039-cycle-0500-v526.md). Le lanceur, le mode forum et les dix sujets d’essai restent inchangés. Le forum est en 5.22 au moment de ce contrôle.

## Les combats

| Message | 5.27 | 5.28 |
| --- | --- | --- |
| [Première rencontre](https://www.lemondededuralas.org/t3360-les-bosses-sures-de-notre-dame-pw-greil-holy-et-doppel#95630) et [tour suivant](https://www.lemondededuralas.org/t3360-les-bosses-sures-de-notre-dame-pw-greil-holy-et-doppel#96275) | 8 cartes et 5 lignes par tour | 8 cartes et 3 effets par tour. Deux rubriques « Malus » vides par message ne créent plus de capacités. |
| [Seconde rencontre](https://www.lemondededuralas.org/t3360p25-les-bosses-sures-de-notre-dame-pw-greil-holy-et-doppel#96969) | 10 cartes et 1 ligne | 10 cartes et 9 lignes. Les quatre partitions et le Vol sont rattachés à leurs auteurs. |
| [Tour de Doppel](https://www.lemondededuralas.org/t3360p25-les-bosses-sures-de-notre-dame-pw-greil-holy-et-doppel#97084) | 9 cartes et aucune ligne | 10 cartes et 7 lignes. Doppel conserve ses deux annotations de dégâts. Les deux Gargouilles mortes restent K.O. |
| [Début du combat de Garzvorgh et Azriel](https://www.lemondededuralas.org/t2889-les-gargouilles-kastalinnoises-pw-azriel#83430) | 4 cartes, 5 effets et aucun signalement | Le total publié de 300 reste à sa place. La légende signale les deux vitesses de 500, soit 1 000 au total. |

La [lecture des rubriques](../../src/legacy/rubriques.js) demande des limites identifiables. Elle laisse les butins et le volet du Barde dans le message. Les états explicites sont conservés. Une capacité sans état indiqué peut toujours afficher « État non renseigné ».

Le [contrôle des vitesses](../../src/diagnostics/vitesses-anciennes.js) exige des camps délimités et des valeurs visibles. Une condition de vitesse incertaine, un retrait ou une lecture incomplète suspend le rapprochement. Les valeurs du premier tour restent distinctes des valeurs de base. Les totaux récents des [Démons de pierre](https://www.lemondededuralas.org/t7286-les-demons-de-pierre#165721) restent inchangés.

## Les portraits

Les [13 références régionales](../portraits.md#fiches-régionales) complètent le registre. Le Voleur et le Cambrioleur ont des illustrations et des montants de Vol différents. Dans les anciens tours sans balise de créature, le HUD exige que le nom, les deux caractéristiques et la description de l’effet concordent. Les PV peuvent baisser d’un tour à l’autre.

Les relevés de la galerie et de l’atelier conservent leur lien vers la région. La maintenance vérifie les absences sur le périmètre du relevé central et continue de rechercher les identités régionales dans les nouveautés. Le lot 19 et le cadrage initial du Pigeon sont contrôlés par les [tests de migration](../../tests/staff/lots.test.mjs).

## Vérifications

Le rejeu des 47 pages publiques du rapport couvre sept messages de combat. Les 58 cartes, 53 lignes, 9 K.O. et 4 bandeaux sont identiques en lecture isolée et avec le thème. Le retour au texte d’origine conserve les nœuds du forum. Les 891 témoins de la [5.27](PHASE527.md) gardent leurs cartes, leurs lignes et leurs diagnostics. Seules trois apparitions de l’Arànien y gagnent une image.

Les [tests de lecture](../../tests/archives/rubriques.test.mjs), de [vitesse](../../tests/stats/vitesses-anciennes.test.mjs), de [portrait](../../tests/portraits/regions.test.mjs) et de [maintenance](../../tests/staff/bestiaire.test.mjs) couvrent aussi les refus et les cas ambigus. Le [compte rendu](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/AUD-039.md) détaille les comparaisons.
