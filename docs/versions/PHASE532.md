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

## Deuxième passe sur les combats récents

| Cas | Résultat attendu | Garde-fou |
| --- | --- | --- |
| [Holith le déboiseur](../../tests/controles-dom.mjs) | Les six tours affichent 36 fiches, 90 lignes et six K.O. Le total publié reste à 259. | Chromium lit le style du parent du séparateur texte. Un soulignement isolé, une limite masquée ou une zone réservée ne valident aucune somme. |
| [Dartiques](../../tests/archives/dartiques.test.mjs) | Sur les six tours touchés, 60 fiches et 96 lignes. Douze fiches à zéro sont K.O. et 18 retraits à PV positifs restent barrés. | La rayure commune doit contenir des fiches complètes. L’état de Férocité reste inconnu. |
| [Spectre perdu](../../tests/archives/profil-adverse.test.mjs) | Dix fiches et 24 lignes. Le Spectre garde les valeurs 330, 1 et 66, sans portrait inventé. | Les trois rubriques exigent un camp adverse et un bandeau. Le [malus explicite](../../tests/capacites/puces.test.mjs) reste à Eyara. Les deux états d’Oracle naturel restent inconnus. |
| [Holith et les Banshees](../../tests/archives/protections-530.test.mjs) | Quatre fiches par tour. L’image d’Holith conserve 869 puis 863 PV, la vitesse adverse reste à 600. | Le séparateur peut précéder un bandeau chiffré suivi d’un adversaire identifié. Aucune vitesse ni attaque ajoutée au double. |
| [Gealbhan et Pitiponk](../../tests/archives/groupes-nord.test.mjs) | Trois fiches par tour. Le Mirage conserve sa classe d’origine et ses 1 000 puis 925 PV. Le récit et le récapitulatif restent séparés. | Deux adresses du registre. Seuls les deux bonus entièrement vides sont écartés du rendu. La capacité et son propriétaire doivent être attestés. |
| [Capture de la Panthère](../../tests/archives/panthere.test.mjs) | Trois fiches par tour et 32 lignes sur les quatre tours. Seule la Hyène passe K.O. aux trois derniers tours. | Le lasso et la liste contiguë permettent de lire le compteur de capture « 2 vies » puis « 1 vie » séparément des PV. |
| [Zev et l’Érudit](../../tests/archives/effets-anciens.test.mjs) | Six effets par tour dont quatre imblocables explicites et deux états inconnus. L’Érudit reste à 1 PV quelle que soit son aura. | La première liste s’arrête aux notes d’équipement. Le cumul de dégâts décrit un effet sur l’aura. |

Le [lecteur de date](../../src/detection/publication.js) se limite au bandeau du message. La [décision de conserver une archive native](../../src/core/lecture.js) intervient après la lecture du tour. Ces deux opérations sont séparées pour que la détection des Mirages puisse consulter la date sans dépendre des diagnostics du rendu.

## K.O. en zone réservée

Le [test de restitution](../../tests/archives/ko-listes-imbriquees.test.mjs) utilise des personnages et des valeurs fictifs. Il distingue les listes correctement refermées, les sous-listes et les listes encore ouvertes à l’arrivée du combattant suivant. Une désinvocation ne suffit jamais à établir un K.O.

Sur les exemples avec deux listes ouvertes et un auxiliaire barré sans enveloppe, trois fiches restent dans leur présentation initiale. La comparaison doit porter sur les nœuds parents, les limites des listes et la position des spoilers. Le même nombre de fiches manquantes ne prouve pas une cause commune avec les deux tours réservés. La vérification de ces tours reste ouverte dans [SOC-017](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-017-cycle-1800-v522.md).
