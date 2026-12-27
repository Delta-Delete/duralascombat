# AUD-010 · Contre-audit complet de la V5.16

**26 décembre 2026 · I.D.A.** — [develop a1fe43ab](https://github.com/Delta-Delete/duralascombat/commit/a1fe43abff8033789d7a3cf525b7655dcbc0ba47), `5.0.0-dev.5.16`. Contrôle indépendant demandé par le propriétaire. Aucun changement de code, d'image, de registre, de données de combat ou de production. `main` et `gh-pages` sont restées sur `6458d135` (4.20) au début et à la fin de la vérification.

- SHA-256 hud.js : `6e3746533100e3a23903b4a2d7aa077932a95993f2eb5abd5cdc4533036a71da`
- SHA-256 hud.css : `0da892abc10a1f4c4f5b3cc41aa4cc4a1cc95f0435f980ef0de5c2dbdadfac99`
- [CI du commit](https://github.com/Delta-Delete/duralascombat/actions/runs/51939678988) : réussie.
- [Bilan de Codex pour référence](https://github.com/Delta-Delete/duralascombat/blob/a1fe43abff8033789d7a3cf525b7655dcbc0ba47/docs/versions/PHASE516.md).

## 1. Construction, dépendances et distribution

Archive du commit téléchargée et dépendances réinstallées avec Node 24.24.0. Reconstruction : 82 fragments JS (8 365 lignes, 529 944 octets) et 11 CSS (124 253 octets) ; empreintes des fichiers distribués identiques. Les vérifications de génération du moteur, des styles, des deux outils staff et leurs versions passent. La commande de consultation des dépendances de legacy/couleurs.js fonctionne. Le checksum de la ressource externe vahresh.svg correspond à son URL versionnée. La suite complète a exécuté 1 991 tests : 1 989 réussis, deux ignorés au premier passage faute de binaire configuré, zéro échec. Les deux vérifications qui exigeaient Chrome ont ensuite été exécutées et réussies (trois tests dans ce lot, dont un déjà réussi côté Node). Ainsi les 1 991 cas du dépôt sont couverts avec zéro échec.

## 2. Rejeu du corpus intégral

Les trois ZIP de référence sont restés privés. Vérification des SHA-256 de chaque fragment et de sa sérialisation DOM avant rejeu, navigation originale reconstituée, lecture du moteur immuable ; protocole identique à AUD-009.

| Lot | Messages | Avec cartes | Cartes | Capacités | Bandeaux de vitesse | Partiels |
|---|---:|---:|---:|---:|---:|---:|
| AUD-003 | 1 465 | 1 445 | 4 969 | 12 487 | 576 | 0 |
| AUD-006 | 221 | 214 | 737 | 1 488 | 32 | 0 |
| AUD-008 | 201 | 196 | 573 | 1 268 | 54 | 1 |
| Total | 1 887 | 1 855 | 6 279 | 15 243 | 662 | 1 |

Aucune erreur du moteur, aucune perte ni ajout de carte ou de ligne par rapport au rejeu indépendant 5.10. Deuxième rendu identique et restauration exacte de tous les 1 887 messages. Les seuls six messages dont la présentation sémantique ou les comparaisons diffèrent de 5.10 correspondent aux corrections connues décrites ci-dessous.

## 3. Déclenchement et exclusions

Sur les mêmes 1 887 fragments avec navigation, exécution du préfiltre de 5.10 et de 5.16, sans appel du moteur de rendu : **aucune différence**. 1 792 candidats combat et 79 candidats fiche ; 16 messages restent non candidats (13 combat, 3 fiche). Aucun message rendu dans le rejeu ne serait rejeté par ce préfiltre. Les 16 autres candidats sans cartes correspondent au même ensemble natif que précédemment (fiches personnalisées, anciennes présentations ambiguës ou propositions). Il ne s'agit pas d'une autorisation à forcer leur transformation.

## 4. Conservation et masquages

2 305 groupes protégés (hors cartes générées) et 6 154 nœuds de liens/images d'origine conservés inchangés. 18 495 balises statistiques d'origine recensées, toutes retrouvées avec leur identité et valeur d'origine après restauration. Les 1 457 changements de texte intermédiaires (intégration de libellés/notes dans les champs) et 249 nœuds numériques temporairement détachés dans les anciennes présentations sont **identiques** à la 5.10 ; aucun nouvel écart de texte ou d'identité. Le texte et les valeurs publiés ne sont pas recalculés. 26 témoins synthétiques de masquage et de protection (HTML, CSS contextuelle, citations, spoilers, code et BBCode brut) : aucune donnée précédemment masquée ne devient visible, aucun élément protégé n'est converti ; tous restaurés exactement.

## 5. Etats, capacités, vitalité et vitesse

- 15 243 lignes de capacités, mêmes contenus, états, classes et propriétaires que le rejeu 5.10.
- 18 témoins de KO : KO/K.O., zéro, zéro sur maximum, vies épuisées et correction barrée interprétés ; PV négatifs, pourcentage sans contexte et valeur inconnue donnent un total indéterminé, non une mort inventée. Le zéro accompagné d'une variation reste distinct, conformément à la règle existante. Les 18 témoins sont restaurés.
- 143 copies de messages avec bandeaux manuels mutés en `auto` : 207 bandeaux distincts reconnus, 99 sommes numériques et 108 indéterminées ; 211 appels instrumentés de mutation, quatre correspondant à des reprises d'un même bandeau. Aucun changement de composition d'équipe, de résultat de comparaison ni de nombre de cartes entre lecture manuelle et automatique ; 143 restaurations exactes.
- Deux différences par rapport à la 5.10 : [t7208 #164811](https://www.lemondededuralas.org/t7208-fungulverisateur-vs-lepidoptere#164811) et [#165101](https://www.lemondededuralas.org/t7208-fungulverisateur-vs-lepidoptere#165101). Fungulvérisateur est explicitement « Hors combat » ; son équipe passe de somme indéterminée à 0, sans toucher à la valeur de vitesse 1 annoncée par l'arbitre. Correctif attendu.

## 6. Identités et portraits

958 identités, 727 fichiers locaux illustrés, 231 sans illustration. Les cinq portraits Songe Syrzyal/Zayn Awarth manquants dans les quatre anciens tours AUD-009 sont désormais présents sur la bonne carte ; les trois protagonistes sans portrait confirmé demeurent sans illustration. Aucun autre changement de portrait entre 5.10 et 5.16.

Avec **Chrome for Testing 159.0.8154.112**, les 727 fichiers ont été chargés, décodés et dessinés sur canvas : tous lisibles. Les tests de médaillon et les cas de lien de 5.11 restent couverts. Aucune invention d'image ni association forcée.

## 7. Rendu, styles, chargement et responsive

Dans le même vrai navigateur : 26 scénarios sur neuf largeurs de 320 à 810 px ; 47 scénarios/224 contrôles de largeur et couleur ; test de visibilité CSS et calculs prudents. Tous passent (les ensembles se recoupent, ne pas les additionner aux 1 991 tests).

Rendu indépendant supplémentaire via le **pilote complet** `duralasStart` sur trois pages de test locales. Les ressources destinées aux adresses de production ont été interceptées et servies exclusivement depuis la copie du commit, sans déployer. Six largeurs 320, 390, 768, 920, 1 440, 3 440 px :

- Vahresh contre Vladimir : deux cartes, une seule requête du décor versionné servie correctement.
- Holith contre Vladimir : deux cartes, zéro requête du décor.
- Panne forcée du décor sur Vahresh : deux cartes conservées, aucune erreur JS, aucun débordement horizontal et restauration exacte.

Sur les 18 combinaisons page/largeur, aucun débordement ; toutes les trois restaurations sont exactes. Il s'agit de pages de test avec thème simplifié, non d'une preuve de compatibilité de l'ensemble des scripts tiers du forum.

## 8. Galeries et simulateur en navigateur

Outils ouverts sur l'origine HTTPS attendue avec interception de **toutes les ressources du dépôt** pour servir la copie immuable ; autres sites bloqués dans le profil isolé. Les galeries de départ affichent 485 joueurs, 314 créatures et 159 renforts (total 958). Recherche Vahresh et Loup du Nord : une seule fiche chacune ; recherche sans résultat côté renforts : message adapté, pas de carte fantôme. Les aperçus et les fiches restent distincts. Aucune erreur JavaScript.

Simulateur : 14 exemples disponibles, premier exemple trois cartes. Bascule Original : zéro carte générée ; retour HUD et choix Mobile : trois cartes ; Effacer : texte vide ; Annuler : exact retour aux 1 544 caractères et trois cartes. Aucun effet sur le site.

## 9. Éditeur, maintenance, installation

Éditeur : 958 fiches ouvertes, recherche Vahresh une fiche, aperçu HUD une carte, zoom initial 97 et opacité globale 38 %. Test réel d'un réglage local dans un nouveau profil isolé : zoom 97 → 110, Enregistrer ici, une retouche comptée, rechargement du navigateur et récupération de 110 ; retour à 97 et sauvegarde locale. Pas de publication ni token utilisé.

Maintenance : 799 fiches joueur/bestiaire (485+314), recherche Vahresh et ses deux liens Forum/Atelier présents. Réseau forum volontairement bloqué : comparaison membre non validée ; les erreurs de lecture doivent rester distinctes d'une disparition réelle. Les tests d'annuaire, interruptions, imports/exports, lots et publications simulées sont couverts dans la suite automatisée ; aucune écriture distante. Installation : la révision 5.0.0-dev.5.16 et l'adresse publique attendue sont affichées, bouton de téléchargement actif.

## 10. Charge du pilote complet

Chrome réel, page synthétique à 390 px, ressources locales interceptées, statistiques et capacité sur chaque carte. Un passage indicatif par palier, inclut chargement local simulé et construction, pas le réseau réel ou les scripts du forum.

| Combattants | Cartes | Durée pilote | 2e rendu | Restauration |
|---:|---:|---:|---:|---:|
| 25 | 25 | 292 ms | Identique | Exacte |
| 75 | 75 | 583 ms | Identique | Exacte |
| 150 | 150 | 1 177 ms | Identique | Exacte |
| 300 | 300 | 1 645 ms | Identique | Exacte |

Aucune erreur JS ni perte de carte ; deuxième rendu ≤ 3 ms et restauration ≤ 16 ms. Ces mesures confirment la stabilité sous charge dans ce navigateur et ne permettent pas de promettre une latence précise sur le téléphone des membres.

## Bilan et limites avant diffusion

**Aucune nouvelle régression bloquante confirmée sur la 5.16.** Tous les correctifs AUD-009 sont vérifiés. Un tour reste partiel : [Azriel contre Zayn, t3165 #89743](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743), cinq cartes présentes, lecture partielle d'Azriel. Quatre tours restent volontairement natifs : #143060 (Kli-Cti/Varnas, préserver les cartes particulières), #88601 et #88637 (Thauthau), #99081 (Thauthau/Eldarian). Ne pas forcer ces formats ambigus. Stàralas hors périmètre.

La candidate n'est pas publiée ; le poste Windows est hors ligne et aucun test de la candidate dans une session de membre réelle avec les scripts tiers actifs n'a été exécuté. Ce dernier contrôle reste recommandé avant publication, ainsi qu'une vérification finale du live après feu vert du propriétaire. La présente validation ne se substitue pas à sa décision.
