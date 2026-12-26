# AUD-011 · Dix passes sur le forum après la mise en production 5.17

**26 décembre 2026 · I.D.A.** — contrôle demandé après le déploiement. Session membre réelle, navigateur Chrome du forum (thème, scripts tiers et navigation habituels actifs). Consultation en lecture seule : aucun post, réglage, registre ou fichier de production modifié. Stàralas hors périmètre.

## 1. Version effectivement distribuée

Le manifeste servi par GitHub Pages annonce `5.17`, mode `forum`. Le moteur téléchargé avant et après le contrôle a la même empreinte que les fichiers immuables des commits [d8582015](https://github.com/Delta-Delete/duralascombat/commit/d858201516bf53647d6636388061f766ba3f3b6b) (version officielle) et [ae857e60](https://github.com/Delta-Delete/duralascombat/commit/ae857e605ba66d99a70503fd19bf49bb4b7ac210) (correction de la démonstration de la page d'accueil, arrivée pendant le contrôle ; moteur du forum non modifié).
- SHA-256 moteur : `3b3d79a9f83aeaf88754e487ac6eb57c499142b6be93e1e57952be6441c3d7c4`.
- SHA-256 feuille de style : `0da892abc10a1f4c4f5b3cc41aa4cc4a1cc95f0435f980ef0de5c2dbdadfac99`.
- Toutes les URL de portraits de la branche observées **sur le forum** portent `v=5.17`, pas une ancienne révision de cache.

## 2–10. Résultats des passes indépendantes sur le live

| Passe | Vérification | Résultat observé |
|---|---|---|
| 1 | Chargement membre / K.O. / légende | [Hilda vs Yọr](https://www.lemondededuralas.org/t5573-auto-duel-hilda-contre-yor-fini#142554) : 17 messages, 3 tours, 12 cartes, 38 capacités, 3 K.O. Dans le T3, ouverture et fermeture de la légende sans changement des 4 cartes ; l'avertissement reste lisible. |
| 2 | Combats autrefois partiels et noms atypiques | [Rossignol vs Lépidoptère](https://www.lemondededuralas.org/t7376-le-rossignol-vs-lepidoptere#169294), 2 tours/6 cartes, totem à 2 vies ; [Zev vs Raziel](https://www.lemondededuralas.org/t6878-auto-duel-zev-contre-raziel-termine-victoire-de-raziel), 4 tours/8 cartes. Aucun manque de carte établi ; les quatre avertissements de Zev sont des états non renseignés. |
| 3 | Comparaison des valeurs annoncées / K.O. | Sur Rossignol, bascule `?hud=off` puis réactivation : les quatre valeurs 1617, 878, 1083, 878 restent identiques aux valeurs natives ; le totem n'est pas ajouté à la vitesse. Les K.O. de Hilda gardent les vitesses/dégâts historiques affichés. |
| 4 | Archives ambiguës et protection des formats existants | [Azriel vs Zayn](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), 5 cartes et un partiel d'Azriel toujours signalé. Kli-Cti/Varnas : deux tours rendus et le témoin ambigu #143060 conservé en natif. Thauthau/compagnon : aucun rendu forcé. |
| 5 | Fiches de statistiques et décor | [Vahresh](https://www.lemondededuralas.org/t7445-vahresh#169239), [Aeden](https://www.lemondededuralas.org/t5529-fiche-aeden), [Alba](https://www.lemondededuralas.org/t5802-fiche-d-alba) : 4 cartes, 13 capacités. Vahresh : 120/161/68, portrait décodé 512 px, décor `assets/vahresh.svg?v=8a6a7f5919f9a4c2` correctement résolu ; ses deux boîtes Code/Spoiler ne contiennent aucune carte injectée. Signature conservée. |
| 6 | Zones exclues / cohabitation des scripts | Index f332, explication de la section f332 et [Mémoires de Vahresh](https://www.lemondededuralas.org/t7440-memoires-de-vahresh#169152) : zéro carte générée. Le journal et la signature ne sont pas transformés. Contrôle du bestiaire t556 non concluant : navigation trop longue ; pas de conclusion live sur cette page, déjà protégée dans les tests automatisés. |
| 7 | PvE / compagnons / archives multi-tours | Trois sujets (Sslozmek/Dame Ara, Sielk/Sslozmek, quête de Pâques de Carmina) : 78 messages, 18 tours, 58 cartes/63 capacités, 18 bandeaux de vitesse et aucun avertissement. Deux K.O. Les intitulés de vitesse de Carmina et Elephaure restent distincts. |
| 8 | Combats récents et actifs | Index de l'arène sans HUD, puis dix sujets récents du répertoire : 133 messages, 26 tours, 85 cartes et 443 capacités ; états de K.O., compagnons et portraits conservés. Les seuls avertissements de cet échantillon sont ceux d'états non renseignés (Mön et Biket). |
| 9 | Identités et capacités anciennes | [Sylhsilscesth vs Elijah](https://www.lemondededuralas.org/t7335-auto-duelsylhsilscesth-vs-elijah-arturson#166851) : 3 cartes, 15 capacités, Elijah Arturson et Izzirszaaz illustrés, dégâts 4046*/3167* et absorption 69%*/54%* restent distincts. Sur Mön/Holith T1, vérification native : Trèfle doré et Tetsubo sont deux lignes sans classe d'état ; le HUD signale ces deux capacités sans leur inventer un pictogramme, et reconnaît les deux effets explicitement imblocables. |
| 10 | Désactiver/réactiver et rendu réel | Sur Kli-Cti/Shelzee et Sylhsilscesth/Elijah, `?hud=off` retire entièrement le style du pilote et ses cartes, valeurs sources toujours présentes. La fiche de Vahresh rechargée en mode normal retrouve sa carte. Capture visuelle du thème membre : décor, stats, légende, boîte Code et signature cohabitent. Aucun message de console attribuable au moteur HUD dans la vérification finale de cette fiche (d'autres messages tiers ne sont pas assimilés à des erreurs du HUD). |

## Bilan chiffré sans compter les relectures

| Mesure | Nombre |
|---|---:|
| Pages distinctes effectivement inspectées en session membre (index inclus) | 27 |
| Messages affichés | 330 |
| Messages avec HUD | 60 |
| Cartes | 185 |
| Lignes de capacités | 662 |
| K.O. | 12 |
| Bandeaux de vitesse | 28 |
| Cartes portant une référence de portrait | 122 |
| Portraits dont le chargement effectif a été observé | 102 |
| Images dont l'échec de chargement a été observé | 0 |
| Avertissements de lecture partielle | 1 |
| Avertissements d'état non renseigné | 11 |
| Insertion de carte dans les zones protégées vérifiées | 0 |
| Débordement horizontal au viewport réel de 1348 px | 0 |

Les 20 images restantes n'étaient pas encore chargées lors du relevé (chargement différé/hors écran) : elles ne sont pas comptées comme des erreurs ni comme décodées. L'ensemble des 727 fichiers du registre a déjà été décodé dans le contre-audit de la candidate 5.16. Aucune panne de portrait confirmée dans cet échantillon réel. Les 27 pages distinctes comprennent 22 avec des cartes et 5 sans cartes (zones attendues ou archive ambiguë). Les relectures avec HUD désactivé ne gonflent pas les comptes.

## Conclusion

**Aucune nouvelle régression bloquante confirmée sur le forum en session membre.** Le contrôle membre restant de SOC-009 est effectué sur l'échantillon ci-dessus, avec scripts tiers actifs. Les 12 alertes visibles sont les 11 états non renseignés (non équivalents à des erreurs de calcul) et le partiel d'Azriel déjà suivi. Ne pas les masquer ni deviner les états. Stàralas reste écarté ; ne pas forcer les cartes particulières.

Limites : sélection de pages réelles et relectures ciblées, non exploration exhaustive de l'intégralité des sujets privés et archives. Pas d'essai sur un téléphone physique ; largeur observée 1348 px, les essais responsive de la candidate ont été faits séparément. Deux liens de sujet sans slug ont redirigé vers l'accueil ; ils ne sont pas comptés, et les vérifications de vitesse ont été réalisées sur le cas Rossignol effectivement accessible. La page t556 n'est pas incluse dans les totaux. Nouvelles vérifications à choisir selon les futurs retours des membres, sans publication de correctif par I.D.A.
