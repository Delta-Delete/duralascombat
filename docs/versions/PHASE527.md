# HUD 5.27 · Suite des rapports d’I.D.A.

La révision `5.0.0-dev.5.27` reprend les 33 dossiers ouverts de la [5.26](PHASE526.md) et les quinze fiches des rapports 037 et 038. La production reste en 5.22. Le lanceur, le mode forum et les dix sujets d’essai sont inchangés.

[Décisions par dossier](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/DOSSIERS-527.md) · [Méthode et contrôles](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/AUD-037-038.md) · [Inventaire](ARCHIVES.md) · [Registre des portraits](../portraits.md)

## Bilan

| Décision | Dossiers | Résultat |
| --- | ---: | --- |
| Corrigé | 33 | Lecture, état, diagnostic ou identité corrigés sur les exemples signalés. |
| Vérifié | 4 | Comportement attendu confirmé sur les copies publiques ou écart de vitesse expliqué. |
| Protégé | 5 | Association non démontrée. Les données restent visibles sans attribution automatique. |
| Partiel | 3 | Certaines rubriques ou valeurs restent indéterminées. |
| Vérification membre à refaire | 3 | Défaut reproduit en session membre sur la 5.22. Les exemples anonymisés passent sur la candidate. |

Une correction concerne le point décrit dans sa fiche. Un autre avertissement du même message peut subsister. Les alertes de lecture partielle, de tour partiel ou de fiche non convertie concernent désormais 14 des 343 messages publics du lot, contre 82 auparavant.

## Changements visibles

- La [jauge d’apprivoisement](../../src/stats/apprivoisement.js) remplace le cœur sur les neuf relevés de la Fée Nordique. L’intitulé du combat, le camp, le pourcentage et la capacité concordent. Les bornes de 0 et 100 % ne déclenchent aucun état de combat.
- Le [Duo du Nord](../../src/legacy/nord.js) retrouve neuf cartes, 22 lignes, trois K.O. et les deux butins. Les deux Chichigas barrées de Yọr gardent leurs propres capacités. La chasse au Gnome conserve le texte descriptif, la famille et le butin sans doubler les statistiques.
- Les [anciens duels](../../tests/archives/bonus-historiques.test.mjs) conservent les glyphes, les taux et les totaux publiés. Les groupes du [Clan](../../tests/archives/clan.test.mjs) et des [Saltimbanques](../../tests/archives/groupes-nord.test.mjs) gardent l’ordre des adversaires. La rayure du thème sur un vaincu ne suffit jamais à valider un chiffre masqué.
- Les [Mirages](../../tests/archives/protections-527.test.mjs) à zéro avant le séparateur reprennent une carte distincte. Un compteur cité à l’intérieur d’une action reste dans sa description. La note de dégâts « 825 pour la prochaine attaque » reste à côté des 983 barrés.
- Un nom indicé répété sur des cartes consécutives est signalé dans la légende. Les deux fiches restent distinctes, y compris si leurs valeurs sont identiques. Les totaux du juge sont conservés.
- Le registre contient 1 009 fiches, 727 images et 395 alias. La migration de l’atelier ajoute douze fiches et cinq alias, sans conflit ni second ajout à la réouverture.

## Contrôles et limites

Le rejeu comparatif de 891 corps de messages publics passe de 4 128 à 4 356 cartes et de 8 474 à 8 889 lignes de premier niveau. Aucun message ne perd de carte ou de ligne. Ces mesures en mode combat sont distinctes des 1 887 messages du corpus historique et des pages complètes, qui activent aussi le mode fiche.

Sur le corpus historique, cinq messages changent. Deux reprennent chacun un Mirage à zéro. Trois autres conservent leurs cartes et gagnent une alerte de nom répété. Les contrôles de [référence](../../scripts/corpus.mjs) vérifient le texte antérieur, la note rétablie et la place des deux Mirages. Les données sources des trois lots sont inchangées.

Les trois dossiers partiels gardent le texte d’origine. Cinq rubriques des duels de Mélaskholés et Ghûrdin ne permettent pas de conclure à un effet. Deux fiches maritimes n’indiquent pas la vitesse ou les PV. Sept puces du combat d’Edouard ne désignent pas de bénéficiaire certain.

Les pages des Mers maudites et de Cyrus contre Khàli reproduisent la panne de la 5.22 en session membre et sur copie avec le thème. La candidate y rend respectivement 37 puis 31 cartes, et deux cartes sur chacun des six tours. Lors d’une diffusion ultérieure, vérifier ces deux pages en session membre ainsi que les [trois formats réservés](../../tests/archives/reserves.test.mjs). Aucun identifiant de sujet privé et aucun extrait de message réservé ne figurent dans les tests.
