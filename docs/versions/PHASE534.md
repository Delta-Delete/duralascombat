# HUD 5.34 · Arène, Mirages et capture de l’ours

Cette version inclut les [sept corrections de la 5.33](PHASE533.md). Le [suivi des validations](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) distingue les contrôles sur copies publiques, les modèles fictifs et les observations en session membre.

## Messages publics

| Situation | Contrôle du rendu | Limite de la correction |
| --- | --- | --- |
| [Dame Ara face au Naga de l’Est](../../tests/archives/exceptions.test.mjs) | Onze cartes par tour, 38, 39 puis 38 effets. Le Mirage conserve 1 000 PV, sans portrait ni autre statistique. | Les trois messages identifiés du sujet 6207 réutilisent la règle de l’Avatar. Le titre reste celui du forum. Les portraits régionaux et le malus distinct d’Asha restent inchangés. |
| [Capture de l’ours](../../tests/archives/ours.test.mjs) | Deux cartes à chacun des quatre tours, 32 effets au total. Seul le dernier tour marque l’ours K.O. | Le libellé de vitesse reste descriptif. La jauge de vies conserve le texte « 0 vies KAPUT ». Le résultat de la capture doit confirmer cet état. La règle générale des PV à zéro reste inchangée. |

## Témoins réservés

Les tests emploient des noms, des valeurs et des textes fictifs. Pour conclure sur les tours réels, comparer le rendu membre avec la même page ouverte avec `?hud=off`. Conserver hors du dépôt les identifiants, les textes et le HTML des sujets réservés.

| Situation | Résultat attendu sur les modèles | Vérification à effectuer sur le forum |
| --- | --- | --- |
| [SOC-017](../../tests/archives/arene-listes.test.mjs) | Onze puis quatorze cartes au lieu de huit et onze. Le spoiler reste sur son porteur. Le renfort désinvoqué ne prend aucun K.O. | Contrôler les deux tours, le changement de camp, la vitesse publiée et l’état du premier adversaire. |
| [Deux fiches barrées](../../tests/archives/arene-listes.test.mjs) | L’italique enveloppe une deuxième fiche complète. Les deux fiches à zéro conservent leurs six et trois effets. | Quatorze cartes, 32 effets et trois K.O. sur le tour complet. Vérifier la vitesse annotée, le récit et les cartes personnalisées. |
| [Mirages nommés](../../tests/archives/mirages-534.test.mjs) | Le K.O. en gras appartient au double à zéro. Un calcul annoté complète ses PV. Une liste mal refermée peut libérer son nom et sa capacité. | Vérifier les trois formes sur les six tours, y compris les états de la capacité. Aucun dégât, portrait ou vitesse à déduire du porteur. |
| [Fiche avant le code](../../tests/archives/fin-de-tour.test.mjs) | La deuxième fiche conserve le type en italique et la note sur le dé sans ajouter de pouvoir actif. La fermeture littérale reste hors carte avec un avertissement. | Comparer les dix blocs copiables, les six effets de la première fiche et les deux fiches du modèle de 2024. |
| [Séparation finale](../../tests/archives/fin-de-tour.test.mjs) | Le filet vide qui introduit le récit reste en place. Une mesure isolée ou un combattant incomplet conserve son alerte. | Sur chaque tour, retrouver treize cartes, 29 effets, deux bandeaux et trois spoilers. Les trois tours comptent respectivement zéro, un et un K.O. |

## Relecture

Exécuter `npm run check`. Vérifier ensuite la seconde lecture, le retour au message d’origine et l’identité des nœuds. Les nouveaux formats ne doivent pas reclasser les messages publiés avant le 1er janvier 2024. La date de référence est celle de chaque message.
