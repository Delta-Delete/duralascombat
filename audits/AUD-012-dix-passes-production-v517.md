# AUD-012 · Dix nouvelles passes en production 5.17

**26 décembre 2026 · I.D.A.** — extension d'AUD-011 à 50 autres sujets en session membre Chrome, sur le forum réel, scripts et thème habituels actifs. La version officielle est toujours [5.17, ae857e60](https://github.com/Delta-Delete/duralascombat/commit/ae857e605ba66d99a70503fd19bf49bb4b7ac210), mode forum. Le manifeste public en fin de contrôle indique 5.17 ; SHA-256 du moteur distribué `3b3d79a9f83aeaf88754e487ac6eb57c499142b6be93e1e57952be6441c3d7c4`. Pas d'écriture sur le forum, ni de correctif publié. Stàralas exclu.

## Synthèse

| Passe (5 sujets par lot) | Messages | Avec HUD | Cartes | Capacités rendues | Alertes |
|---|---:|---:|---:|---:|---:|
| 1 — archives récentes et ligue | 79 | 19 | 41 | 166 | 4 |
| 2 — équipes anciennes et PNJ | 66 | 15 | 49 | 169 | 3 |
| 3 — identités et classes variées | 74 | 15 | 44 | 187 | 0 |
| 4 — archives les plus anciennes | 50 | 12 | 33 | 5 | 12 |
| 5 — anciens formats colorés | 57 | 11 | 25 | 25 | 4 |
| 6 — duels intermédiaires et auxiliaires | 71 | 12 | 25 | 62 | 0 |
| 7 — archives mixtes et PNJ | 52 | 10 | 27 | 75 | 0 |
| 8 — captures et PvE | 97 | 12 | 55 | 82 | 7 |
| 9 — RP et hors arène | 60 | 8 | 85 | 83 | 9 |
| 10 — récurrences anciennes et contre-vérifications | 57 | 10 | 22 | 56 | 1 |
| **Total** | **663** | **124** | **406** | **910** | **40** |

39 K.O., 51 bandeaux de vitesse, 215 références de portraits ; 150 images effectivement décodées lors du passage, 65 en chargement différé et aucun échec d'image constaté. Aucun débordement horizontal au viewport réel (1348 px), aucune carte injectée dans les zones protégées vérifiées. 46 des 50 sujets présentent des cartes ; trois des quatre sujets sans HUD sont des RP sans triplet de statistiques détecté, le quatrième est le cas Saigo/Orion ci-dessous. Les relectures de preuve ne gonflent pas les comptes.

### 4 familles à traiter : 9 tours distincts

| Priorité | Sujet / preuve | Constat et correction proposée |
|---|---|---|
| P1 | [Saigo / Orion — #66562, #66577](HUD-2242-66562.md) | 2 tours complets sans HUD ni alerte, 4 cartes principales manquantes. Lecteur des lignes séparées `span` et valeurs `font[color]`, avec preuve de titre et de deux blocs complets ; tester la récurrence avant généralisation. |
| P1 | [Dame Ara / Elijah — quatre tours](HUD-4473-118784.md) | 4 tours sans HUD ni alerte. L'élément de liste de Rapidité englobe à tort le séparateur et le combattant suivant. 8 cartes principales manquantes au minimum, 36 lignes natives de capacité relevées par le contrôle strict (les lignes imbriquées ne sont pas toutes comprises). Reprise strictement structurée/limitée à ce cas, préserver les deux Mirages barrés et les dégâts conditionnels. |
| P2 | [Lariela / Jeune Ent — deux tours](HUD-5258-131146.md) | 8 cartes affichées, mais 3 cartes explicitement partielles ; lignes de capacité simples en italique + texte après le libellé et marqueurs explicites. Récupérer uniquement les lignes clairement délimitées, conserver les états inconnus. |
| P2 | [Saigo / Ulrik — #66734](HUD-2249-66734.md) | Tour partiellement converti : les deux tourelles sont omises du HUD quand leur PV est remplacé par HORS-SERVICE. Récupérer 2 cartes auxiliaires, marquer retirées et ne pas les compter dans la vitesse. |

Les quatre adresses et tous les numéros de messages cités ont été vérifiés également dans les pages publiques anonymes. Ne déposer ni copie intégrale de page ni données de session sur le dépôt. Les mini-extraits de structure dans les fiches sont synthétiques.

### Alertes, doublons et limites

- 40 alertes existantes : 35 états non renseignés (ne pas inventer d'état), une divergence de vitesse [Renards #131212](https://www.lemondededuralas.org/t5228-rencontre-fortuite-dans-les-bois-pw-melhyndiltermine#131212) déjà connue (600 annoncé, 603 affiché par la somme ; conserver 600), trois cartes partielles sur Lariela/Ent et un tour partiel sur Ulrik.
- Quatre occurrences supplémentaires identiques d'une même créature détectées dans un sujet PvE (cinq cartes identiques au total). Vérification de l'original avec `?hud=off` : cinq créatures distinctes ont bien été publiées. Aucun doublon introduit par le HUD ; ne pas dédupliquer par nom/statistiques.
- Les sondes recherchent explicitement les triplets natifs balisés, les lignes de capacités natives hors cartes, les répétitions identiques et, sur les archives anciennes/PvE, les triplets de couleurs dans des conteneurs séparés. Elles ne démontrent pas l'absence de tout format encore inconnu. Échantillon de 50 sujets distincts supplémentaires, non balayage exhaustif de tous les sujets réservés.
- Aucune perte de texte observée : les tours rejetés restent lisibles au format d'origine. Le signalement global des six tours entièrement natifs manque en revanche ; si une conversion sûre est impossible, conserver le natif et signaler la lecture incomplète le cas échéant sans transformer les propositions, les citations ou les fiches personnalisées.
- La 5.17 reste globalement stable sur ce nouveau lot, mais ces quatre familles historiques sont à traiter avant de considérer la couverture terminée.

## Relais

Codex doit reproduire les cas sur develop, comparer les témoins négatifs, rejouer les trois corpus privés, démontrer les corrections puis attendre le feu vert du propriétaire pour publier. Pour les formats isolés, ciblage par sujet/post préférable ; pour un format récurrent établi, règle partagée et garde stricte. Ne pas modifier le texte publié, les statistiques, les cartes personnalisées de Kli-Cti/Nymeris, ni inventer de portrait.
