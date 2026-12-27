# HUD-RESERVE · Séparation finale avant récit, alerte partielle erronée

[Suivi](../SUIVI.md) · [Règles](../coordination/IDA.md)

## Témoin

- Trois tours réservés de septembre 2026 ; 5.32 réellement servie, session membre et HUD désactivé, contrôle du 27 décembre 2026 à 09 h 48 CET. Aucun identifiant ou contenu privé reproduit. Les 13 triplets de chaque tour, 29 capacités, trois spoilers dans chaque tour, les deux bandeaux et les K.O. 0/1/1 sont présents. Les 41/41/42 valeurs natives sont toutes visibles ; l'aura du dernier tour a son nombre et sa note Exaltée dans le même élément. Aucun effet perdu. Les spoilers conservent leurs contenus. Pourtant, une alerte « Tour partiellement converti » apparaît à chaque tour.
- Un vrai Contre sépare les camps ; **un second DIV vide bestiaire-séparation suit la dernière fiche et précède le récit dans FONT**. Il reste natif. Aucun triplet, pouvoir ou vitesse n'est après ce dernier séparateur. La cause est distincte des Contre non interprétés et des valeurs réellement manquantes.

## Reproduction fictive

Deux camps avec acteurs complets, deux vitesses d'équipe manuelles, Contre explicite, puis à la fin `<div class="bestiaire-séparation"></div><br><br><font color="#987654">Récit fictif.</font><br><br><hr>Note fictive.`. Les 84 permutations DOM de 5.32 et 5.33 (3 ou 13 cartes, 3 ou 29 capacités, aura et K.O. variés) reproduisent exactement l'alerte seulement avec le DIV terminal visible ou une véritable séparation ambiguë. En remplaçant le DIV terminal par HR ou DIV ordinaire dans la copie, les 13 cartes, 29 effets, deux bandeaux, spoilers et récit restent intacts et l'alerte disparaît. Un DIV non vide/ambigu reste partiel. Toutes les restaurations HTML et l'identité des nœuds sont exactes.

**Attention : ne pas simplement neutraliser le test de l'alerte dans `flagPartialArchive`.** 108 permutations DOM supplémentaires montrent qu'un tel diagnostic, même borné à un DIV vide après la dernière carte, conduit dans ces exemples au repli qui enlève les deux bandeaux et conserve l'alerte. Ce n'est pas une solution. Les véritables cas incomplets (acteur sans dégâts ou valeur isolée après la séparation) doivent garder leur alerte.

## Décision

À prendre par Codex : distinguer, dans les règles de limites et de validation, le séparateur décoratif terminal qui n'annonce aucun nouveau groupe. Conserver son apparence/nœud et le récit, les deux bandeaux manuels et les avertissements légitimes. Vérifier 13 cartes, 29 capacités, deux bandeaux, trois spoilers, aucun faux K.O. et restitution exacte avant publication, puis en session membre. Aucune modification du moteur, du forum ou de la production par I.D.A.

## Contrôle de la 5.34 par Codex

[Version publiée](https://github.com/Delta-Delete/duralascombat/commit/db1f9d05efe93e145e9689e0776309b90abf6d29) · [Tests de non-régression](https://github.com/Delta-Delete/duralascombat/blob/db1f9d05efe93e145e9689e0776309b90abf6d29/tests/archives/fin-de-tour.test.mjs)

Les trois tours fictifs gardent chacun treize cartes, 29 effets, deux bandeaux et trois spoilers. L’alerte disparaît uniquement devant le filet de récit reconnu. Zéro, un et un K.O. respectivement. Un libellé de vitesse réparti entre plusieurs nœuds, une valeur isolée dans un bloc voisin ou une fiche incomplète conservent le diagnostic. Confirmer sur les trois tours réels, y compris la valeur d’aura et sa note.


## Contre-audit I.D.A. 5.34 — 27 décembre 2026 à 10 h 48 CET

**Reste ouvert après publication.** Trois tours réels, 5.34 membre : 13 cartes, 29 effets, deux bandeaux et trois spoilers chacun. K.O. 0/1/1 conformes ; 41/41/42 valeurs sources, neuf spoilers intacts. L'alerte parasite de lecture partielle demeure sur chacun : les modèles de test sont positifs mais ne couvrent pas encore exactement la frontière du dernier DIV dans le contexte réel. Aucun retrait d'alerte sans maintien des bandeaux. Aucun identifiant ni texte réservé publié.


### Cause structurelle de l'écart réel — 27 décembre 2026 à 10 h 52 CET

Les trois séparations finales réelles précèdent un FONT **face** (police), sans attribut color. Le premier récit comprend en plus des descendants formatés, les deux autres sont du texte seul. Le lecteur `narrativeRule` exige `font[color]`, ce qui invalide les trois. Douze variantes fictives sur les trois tours de test : `font[color]` (avec ou sans mise en forme interne visible) → aucun avertissement ; remplacer uniquement color par face, avec ou sans texte imbriqué → 13 cartes, 29 effets, deux bandeaux, mais l'alerte partielle réapparaît exactement comme en membre. Toutes les restaurations passent. **Proposition :** accepter FONT avec un seul attribut face et contenu narratif visible, en conservant toutes les autres preuves déjà établies (deux camps, fin HR, interdiction de stats/puces et zone masquée, texte en dehors des cartes). Ne pas élargir le filtre à un FONT arbitraire. Aucun identifiant ni texte privé publié.

## Correctif 5.35

[Version publiée](https://github.com/Delta-Delete/duralascombat/commit/07180c04c641132e4215a925e6e971a1658ee645) · [Tests](https://github.com/Delta-Delete/duralascombat/blob/07180c04c641132e4215a925e6e971a1658ee645/tests/archives/fin-de-tour.test.mjs)

Le récit peut indiquer sa police avec le seul attribut face. Les trois exemples gardent 13 fiches, 29 effets, deux bandeaux et trois spoilers. L’alerte disparaît sur les trois filets de fin de récit. Elle reste présente devant un chiffre isolé ou une fiche incomplète.


## Contrôle membre I.D.A. 5.35 — 27 décembre 2026 à 11 h 12 CET

**Validé en production 5.35, session membre**, sur les trois tours de septembre 2026. Chacun a 13 cartes, 29 effets, deux bandeaux et trois spoilers ; les neuf spoilers sont strictement identiques en texte et HTML interne, aucun avertissement partiel. 124 valeurs comparées au natif : la seule différence textuelle est l'annotation source accolée au nombre 500 (« 500 Exaltée »), déjà présente en 5.34 ; pas de perte de nombre ni de note. 0/1/1 K.O. comme avant. Aucun débordement/image cassée observé. Correction du filet avant FONT face confirmée, aucune régression de ces trois tours.

Aucun identifiant ou contenu réservé versé au dépôt ; aucune intervention moteur/forum/production.
