# HUD 5.33 · Sept corrections sur les combats récents

Cette révision fait suite aux [contrôles de la 5.32](PHASE532.md). Le [suivi](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) indique les vérifications en session membre. La [configuration publique](https://delta-delete.github.io/duralascombat/config.json) indique la révision effectivement chargée par le forum.

## Résultats à reproduire

| Cas | Rendu attendu | Ce qui doit rester intact |
| --- | --- | --- |
| [Essaim de Guêpes](../../tests/archives/essaim.test.mjs) | 39 fiches et 45 lignes sur les trois tours concernés. Douze fiches à zéro sont K.O. Les trois Guêpes barrées à 200 PV restent des retraits. | Le premier tour, les six spoilers et les vitesses publiées de 1 320, 600 et 600. |
| [Aura de Sslozmek](../../tests/archives/essaim.test.mjs) | Les deux fiches récupérées ont six effets chacune. L’aura épuisée conserve son zéro barré. | Les PV restent indépendants de l’aura. La note du Livre garde sa place à côté de la valeur. |
| [Renfort de Swen’jah](../../tests/archives/effets-isoles.test.mjs) | 14 fiches et 21 effets. Ralliement est imblocable. Pluie de flèches reste sans état déclaré. | Les onze lignes de ciblage et le pendentif barré restent hors fiche. Un intitulé supplémentaire sur la même ligne empêche la reprise. |
| [Phacochère](../../tests/archives/effets-isoles.test.mjs) | Six fiches et neuf effets par tour. Aucun K.O. au premier tour, deux au suivant. La description de Charge est conservée. | Le butin ne doit jamais entrer dans la description de Charge. Les vitesses manuelles restent 1 353 et 950, puis 1 353 et 450. |
| [Holith et le Vautour](../../tests/archives/separateurs-centres.test.mjs) | Trois fiches et cinq effets à chacun des deux tours. Le Mirage tombe à zéro au second. | Le compteur de vies du Vautour, les traits centrés et le récapitulatif restent séparés. Le Mirage ne reçoit aucune capacité supplémentaire. |
| [Rédempteurs](../../tests/archives/separateurs-centres.test.mjs) | 12 fiches, 35 effets et trois K.O. sur le tour précédemment laissé en texte. | Les triplets encadrent la séparation centrée. Le spoiler, les bandeaux et le tour voisin sont conservés. |
| [Alpha et la meute](../../tests/archives/meute.test.mjs) | 15 fiches et 47 effets. Les quinze effets récupérés comprennent cinq mentions Imblocable et dix états non renseignés. | Les neuf butins restent hors des cartes. Les vitesses publiées de 5 445 et 4 207 sont conservées. Une chaîne incomplète empêche la reprise de toute la meute. |

## Périmètre et vérification

Les Guêpes et l’aura concernent en partie les mêmes messages. Compter une seule fois les tours communs. Les nouvelles lectures s’appuient sur les éléments présents dans le message et ne créent aucune entrée dans le registre des adresses. Quand la date du bandeau est antérieure au 1er janvier 2024, ces reprises ne s’appliquent pas.

Exécuter `npm run check` puis rejouer les témoins avec le thème du forum. Comparer les fiches et les listes de capacités avant et après conversion. Les effets sans état explicite restent lisibles avec leur avertissement. Vérifier la seconde lecture et la restauration des nœuds, y compris les spoilers et les textes hors des cartes.

Les deux tours réservés de SOC-017, la fiche de 2024 devant un bloc de code et le Mirage de la bataille de l’Est restent suivis séparément. La réussite sur les Rédempteurs ou sur le Vautour ne valide aucun de ces cas.
