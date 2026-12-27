# 5.41 à 5.45 · Lecture, chargement et contrôles

Les cinq étapes sont réunies dans une seule révision de développement. Le lanceur V2.6 installé sur le forum reste inchangé. La [configuration servie](https://delta-delete.github.io/duralascombat/config.json) indique la version publique.

## 5.41 · Expliquer un collage dans le simulateur

Le [diagnostic](../../src/diagnostics/apercu.js) accompagne la conversion du collage. Il identifie le lecteur retenu et les repères restés hors fiche. Il distingue le refus d’un tour, la lecture isolée et les champs dont la cause est connue. Il signale les zones protégées sans recopier leur contenu et précise quand il ne sait pas expliquer un refus. Le forum n’expose pas cette fonction de diagnostic. Voir le [guide des combats](../combats.md).

## 5.42 · Séparer les formats et les exceptions

Les [lecteurs communs](../../src/formats) traitent les structures réutilisables. Les règles qui dépendent d’un sujet et d’un message restent dans [le registre](../../src/legacy/adresses.js). Les preuves de combat, les noms et la lecture des effets sont répartis entre détection et capacités. La première réorganisation seule a reproduit à l’octet près le moteur 5.40.

Sur le graphe final, 23 fichiers extérieurs à `legacy/` appellent directement au moins un de ses fragments, contre 34 au départ. Le nombre de couples de fichiers liés dans ce sens passe de 109 à 75. Un [test de dépendances](../../tests/assemblage/dependances.test.mjs) interdit aux lecteurs communs les appels directs au registre des adresses et au ciblage. Le code historique contient encore d’autres lecteurs à examiner au cas par cas.

## 5.43 · Charger le moteur quand la page le justifie

Le [filtre](../../src/core/filtre.js) est servi à l’adresse habituelle de `hud.js`. Les critères de page et de message sont partagés avec le moteur. Seules les pages candidates demandent `moteur.js` à la même adresse de base et avec la même révision. La page est vérifiée à nouveau après le chargement. Les [outils du staff](../installation.md) utilisent directement le moteur pour leurs aperçus.

| Fichier | 5.40, octets | 5.45, octets | 5.40, gzip niveau 9 | 5.45, gzip niveau 9 |
| --- | ---: | ---: | ---: | ---: |
| Filtre indépendant | — | 12 284 | — | 4 265 |
| Moteur complet | 900 541 | 921 131 | 221 670 | 227 193 |
| Styles | 121 741 | 106 715 | 66 169 | 53 678 |

Sur un sujet écarté par le filtre, le navigateur évite le moteur complet. Sur un combat, cette séparation ajoute une requête de script. Les octets compressés sont mesurés localement, hors en-têtes et cache. Le pilote écarte les messages sans indice avant les vérifications de visibilité du thème. Il peut rendre la main entre deux messages et restaure le texte d’origine en cas de changement de page pendant cette pause.

Sur 1 755 pages rejouées sous Chromium 158, 967 demandent le moteur et 788 l’évitent (44,9 %). Les 917 pages portant un signal de structure, les 896 pages avec fiches existantes et les huit pages des 29 tours corrigés passent toutes ce contrôle. Ces groupes se recoupent. Cette mesure s’arrête à la demande du second script. Elle ne mesure ni les délais du réseau ni le cache réel.

Sur huit pages lourdes de 72 à 89 fiches, trois passages alternés par version ont mesuré les possibilités de défilement pendant le rendu. Le test appelle le moteur déjà chargé, fait défiler la page de 40 pixels à chaque image disponible et retient la médiane des trois passages par page, puis la médiane des huit pages. Les captures sont locales, sans thème ni portraits distants. La comparaison précède la dernière correction du diagnostic de vitesse.

| Mesure locale avec défilement simulé | 5.40 | 5.45 |
| --- | ---: | ---: |
| Plus long intervalle entre deux images | 2,04 s | 0,91 s |
| Pas de défilement pendant la conversion | 0 | 4 |
| Durée de conversion | 1,88 s | 2,35 s |

Le plus long blocage diminue sur sept pages sur huit. La durée totale augmente sur six pages sur huit. Une première série sous charge a également réduit le blocage sur sept pages, avec des durées totales très variables. Ces mesures ne prédisent pas les temps des lecteurs du forum. Un gros tour reste traité en une seule fois. La prochaine optimisation à mesurer concerne le travail à l’intérieur d’un message.

L’icône de vitesse est désormais intégrée une seule fois dans les styles. Sur les deux tours d’Holith, la comparaison des fiches, des bandeaux et des légendes ouvertes donne quatre paires de captures identiques à 360 et 960 pixels. Les 20 icônes ont les mêmes dimensions et les 40 décodages ont réussi.

## 5.44 · Reprendre les tours dont la structure est vérifiable

| Cas vérifié | Tours | Fiches | Effets individuels | Garde conservée |
| --- | ---: | ---: | ---: | --- |
| Fée Bacarosse | 7 | 14 | 0 | L’adversaire en texte doit correspondre au titre. Le K.O. explicite reste visible. |
| Manticore | 5 | 15 | 5 | Le compagnon est distinct du joueur. |
| Panthère | 4 | 8 | 4 | La capture à zéro vie ne devient pas un K.O. Les quatre états absents restent signalés. |
| Skael | 4 | 8 | 16 | Le taux d’apprivoisement garde son libellé et sa valeur. |
| Cauchemar en Taverne | 2 | 4 | 6 | La faute de classe sur Vitesse n’est admise que dans le duel complet. |
| Gealbhan et les crabes | 7 | 49 | 49 | Chaque effet reste avec son propriétaire. Les 19 K.O. sont répartis sur les sept tours. |

Les cinq premiers cas passent par les [structures de duel et d’apprivoisement](../../src/formats/tours-structures.js). Les sept tours de Gealbhan restent ciblés. Avant correction, chacun ne montrait que cinq des sept fiches et un seul effet. Les deux tours de vaisseaux voisins gardent leur texte d’origine.

Une annonce de vitesse individuelle ne doit pas être rapprochée du mauvais camp. Le [contrôle](../../src/diagnostics/anomalies.js) demande une identité unique et une séparation confirmée pour comparer une annonce individuelle. En cas d’ambiguïté, il s’abstient. Le rejeu des archives a notamment montré le risque d’une fausse alerte sur Aeden. Le texte annonce une hausse de vitesse de 50 %, ce qui explique le passage de 728 à 1 092. Une variation en pourcentage annoncée sur une ligne de vitesse suspend désormais cette comparaison individuelle. La valeur de l’arbitre, les bandeaux et le calcul automatique restent inchangés.

## 5.45 · Contrôles de la candidate

Le [registre de régression](REGRESSIONS.md) passe à 154 tours publics et 648 fiches. Les empreintes des 125 témoins précédents sont conservées. Les 29 nouveaux tours apportent 98 fiches, 80 lignes individuelles et 20 K.O. Les captures ne sont pas publiées.

Le rejeu Chromium hors ligne du lanceur sur 77 pages couvre 1 314 occurrences de messages. Les indicateurs de lecture changent pour les seuls 29 tours visés. Les 1 285 autres occurrences conservent leurs résultats. Projection sur la [cartographie 5.39](PHASE539.md) après remplacement des pages rejouées, à périmètre constant depuis le 1er janvier 2024 et hors Stàralas.

| Lecture sur 2 335 tours structurés | 5.38 | 5.40 | 5.45 |
| --- | ---: | ---: | ---: |
| Sans alerte de lecture ni PV isolés | 2 046 | 2 120 | 2 149 |
| Avec alerte de lecture | 126 | 126 | 119 |
| PV isolés sans autre alerte | 21 | 21 | 21 |
| Sans HUD | 142 | 68 | 46 |

La présence d’une fiche ne certifie pas tous les effets. Un état non renseigné est suivi séparément des alertes de lecture. Les résultats portent sur les captures publiques disponibles. Restent à vérifier en session membre le thème réel, les portraits distants, les témoins réservés et l’usage des outils après rechargement.
