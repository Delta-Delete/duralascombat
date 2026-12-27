# HUD 5.32 · Combats récents

Cette révision poursuit la [politique de la 5.31](PHASE531.md). Le [suivi sur GitHub](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) distingue les contrôles sur copie des vérifications en session membre. La [configuration publique](https://delta-delete.github.io/duralascombat/config.json) indique quelle version le forum charge.

## Corrections et limites

| Cas | Résultat attendu | Garde-fou |
| --- | --- | --- |
| [Melhyndil](../../tests/archives/limites-des-acteurs.test.mjs) | Six fiches sur chacun des trois tours, dont le porteur du Sceau des Dragonniers. | Une liste ouverte ne libère le camp suivant qu’en présence du total d’équipe et de fiches complètes. Les vitesses publiées restent 440, 240 et 240. |
| [Duel avant un bloc de code](../../tests/archives/duel-fin-fiche.test.mjs) | Les deux fiches du modèle en italique restent lisibles. Un marqueur explicite garde son état. | Les deux triplets et la séparation doivent être attestés. La copie et la note restent à leur place. Aucune activation par défaut pour ces effets. |
| [Cerf royal](../../tests/archives/autogestion.test.mjs) | Trois alliés et une créature sur six tours. La jauge vaut 50 % au premier tour puis 65 % sur les cinq suivants. | Le titre du sujet doit confirmer la créature. Le taux reste indépendant des PV et du butin. Les simples citations du bestiaire restent du texte. |
| [Piège de Ma’ui](../../tests/archives/groupes-nord.test.mjs) | Onze fiches et quarante lignes sur le tour du 10 mai 2026. Le butin précède le Lion géant et le Chagrin sournois. | Une seule adresse supplémentaire dans le registre. Les huit fiches alliées et les volets repliables gardent leur contenu. |
| [Ma’ui à zéro](../../tests/archives/fiches-barrees.test.mjs) | Dix fiches et trois K.O. sur le tour du 29 juillet 2026. La valeur publiée reste « 0 (+60/t) ». | La liste doit suivre directement le triplet barré. Les deux Lions restent distincts. La fermeture littérale `[/strike]` reste visible avec une alerte sur l’un des Lions. |
| [Nagas primitifs](../../tests/portraits/identites-historiques.test.mjs) | Cinq portraits d’événement pour le même nom affiché. | Le sujet détermine la région. Hors des cinq sujets, le nom seul ne donne aucun portrait. Voir les [images et crédits](../portraits.md#crédits). |

## K.O. en zone réservée

Le [test de restitution](../../tests/archives/ko-listes-imbriquees.test.mjs) utilise des personnages et des valeurs fictifs. Il distingue les listes correctement refermées, les sous-listes et les listes encore ouvertes à l’arrivée du combattant suivant. Une désinvocation ne suffit jamais à établir un K.O.

Sur les exemples avec deux listes ouvertes et un auxiliaire barré sans enveloppe, trois fiches restent dans leur présentation initiale. La comparaison doit porter sur les nœuds parents, les limites des listes et la position des spoilers. Le même nombre de fiches manquantes ne prouve pas une cause commune avec les deux tours réservés. La vérification de ces tours reste ouverte dans [SOC-017](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-017-cycle-1800-v522.md).
