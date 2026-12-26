# HUD 5.23 · Correctifs de lecture et de suivi

Travail sur `develop` à partir de la [5.22](PHASE522.md). Le lanceur, le mode de diffusion, les sujets, les styles, les registres et les illustrations restent inchangés.

## Combats

- **Lames.** Forumactif remplace les images de symboles par leur texte alternatif. Le [lecteur](../../src/abilities/archives.js) reconnaît l’image, le symbole isolé et le symbole joint au texte. Le [contrôle des lames](../../tests/archives/lames.test.mjs) vérifie aussi la portée d’un état déjà appliqué et l’intégrité des volets masqués.
- **Mirages.** Le [lecteur des illusions](../../src/legacy/illusions.js) accepte une dernière ligne autonome de PV positifs quand la fiche précédente crée explicitement le Mirage. Une mention dans une capacité ou une attribution incertaine garde sa forme d’origine.
- **Tourelles.** Une tourelle clairement hors service quitte la [somme automatique](../../src/teams/calcul.js). Le simulateur indique son état sans inventer de décès ni de PV. Une condition suspend la somme. La valeur de l’arbitre reste prioritaire.
- **Thème.** Les [contrôles de visibilité](../../src/detection/visibilite.js) distinguent la barre d’un état de capacité d’une correction individuelle, même avec deux mentions de vitalité ou une classe complémentaire. Les éléments masqués et les classes inconnues restent protégés.

## Outils du staff

Le [lecteur partagé](../../sources-fiches.js) contrôle le titre de la fiche dans chaque colonne. Il préserve les champs libres qui décrivent un familier et refuse les statistiques ambiguës avant de remplir l’atelier ou le relevé. Le [suivi des joueurs](../../suivi-joueurs/suivi.js) réapplique la recherche après relecture. La liste visible et l’export restent synchronisés.

## Vérifications

| Contrôle | Résultat |
| --- | --- |
| [Suite du dépôt](../../tests/README.md) | 2 096 tests réussis, dont 29 nouveaux. Les 26 scénarios réversibles dans Chromium couvrent neuf largeurs. |
| [Trois lots privés](../../tests/README.md#corpus-privé) | 1 887 messages, 6 283 cartes, 15 243 lignes de capacités, 662 bandeaux. |
| Pages du forum rejouées avec leurs scripts | 55 pages de 50 sujets. Sur 959 messages distincts, 764 cartes et 461 chargements de portraits. Une seule carte partielle, contre huit en 5.22. Deux essais supplémentaires avec `?hud=off` conservent les pages natives. |
| Symboles | Sur 128 messages et 819 symboles, les trois formes donnent 971 cartes et 1 783 entrées de liste. Les huit écarts constatés avec le remplacement des images disparaissent. |
| Mirages | Quatre cartes ajoutées sur 72 occurrences. Les 68 autres rendus et les 1 037 puces restent identiques. |
| États et vitesse | 804 essais sur 201 structures avec et sans thème. Les 29 différences de nombre de cartes disparaissent. Parmi 168 essais de tourelles, les 24 totaux automatiques erronés sont corrigés. |
| Fiches | Sur 126 adresses publiques, 123 fiches actives donnent les 369 valeurs attendues et trois feuilles sont inactives. Sur copies modifiées, les 15 titres décalés portant un mauvais nom sont refusés. Les 15 originaux conservent leurs 93 capacités. |

Les [références des lots](../../scripts/lots-corpus.mjs) évoluent uniquement pour les Mirages des messages 120118, 123249 et 125081 dans AUD-003 et du message 116743 dans AUD-008. Le [contrôle des rendus](../../scripts/corpus.mjs) vérifie leur position, leurs PV et l’absence de capacités ou de portrait empruntés. En retirant ces quatre ajouts du relevé de test, on retrouve les trois empreintes de la 5.22.

## Limites et contrôle en session membre

Les pages ont été rejouées hors ligne avec les scripts du forum et une réponse vide pour les notifications. Dans le [duel d’Azriel et Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), le message 89743 mélange une capacité, deux invocations et le début du camp adverse dans une seule puce. Le HUD conserve les cinq cartes et le texte d’origine avec l’avertissement de lecture partielle. Les messages 90221, 90520 et 90976 retrouvent chacun les cinq lignes d’Azriel.

Avant la mise en ligne, utiliser [l’aperçu en session membre](../installation.md#vérifier-la-candidate-en-session-membre) et contrôler également le [premier Mirage de Dame Ara](https://www.lemondededuralas.org/t4879-duel-dame-ara-contre-sslozmek-hann#125081).
