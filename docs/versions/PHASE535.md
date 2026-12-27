# HUD 5.35 · Huit tours d’arène

Les contrôles en session membre de la [5.34](PHASE534.md) ont mis en évidence cinq tours qui perdaient encore des fiches et trois alertes injustifiées. Les exemples ci-dessous utilisent des données fictives. Les résultats des contrôles sur le forum figurent dans le [suivi](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md).

| Cas | Condition observée | Résultat à vérifier |
| --- | --- | --- |
| [SOC-017](../../tests/archives/arene-listes.test.mjs) | Le thème insère un commentaire après le saut de ligne qui précède le changement de camp. | 11 puis 14 fiches. Le spoiler reste sur son porteur. Le renfort désinvoqué ne reçoit aucun K.O. |
| [Deux fiches barrées](../../tests/archives/arene-listes.test.mjs) | Un italique enveloppe plusieurs puces. Un autre entoure la seconde fiche. La ponctuation peut appartenir au libellé de la statistique. | 14 fiches, trois K.O. et les effets présents dans les deux listes. Conserver les annotations des valeurs, le récit et les cartes personnalisées. |
| [Mirage dans une liste commune](../../tests/archives/mirages-534.test.mjs) | La liste adverse englobe le trait de séparation, le porteur, ses capacités et son double. | Trois fiches et 16 effets à chacun des deux tours. Le double conserve ses seuls PV et son effet actif ou inactif. |
| [Récit après le filet](../../tests/archives/fin-de-tour.test.mjs) | Le texte précise uniquement une police avec `font face`. | Les trois tours conservent chacun 13 fiches, 29 effets, deux bandeaux et trois spoilers. L’alerte disparaît. Une statistique isolée ou un combattant incomplet garde son avertissement. |

Les contrôles restent locaux à chaque forme. Aucune adresse de sujet réservé ne figure dans les règles. Les formats introduits ici ne s’appliquent pas aux messages antérieurs au 1er janvier 2024.

## Relecture

Exécuter `npm run check`. Vérifier la seconde lecture et la restitution exacte des nœuds, commentaires et spoilers compris. Sur le forum, comparer chaque tour avec la même page ouverte avec `?hud=off`. Pour les effets imbriqués, compter les puces de la source, y compris celles sous italique. Ne déduire aucun effet d’un décompte antérieur.
