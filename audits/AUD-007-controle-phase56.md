# AUD-007 · Audit indépendant de V5.6

26 décembre 2026 · [SUIVI](../SUIVI.md) · [AUD-003](AUD-003-verification-v5.md) · [AUD-006](AUD-006-archives-phase54.md)

**Avis : socle nettement stabilisé.** Les régressions majeures de phase 4/5 sont résolues dans le corpus principal. Deux omissions silencieuses demeurent ; le second corpus a encore 58 messages partiels. Un témoin synthétique de masquage CSS contextuel mérite une vérification navigateur avant un feu vert de diffusion. Aucun changement de production. Le propriétaire a choisi de garder V5 sur develop avant validation.

## Référence et méthode

- [e9af63a](https://github.com/Delta-Delete/duralascombat/commit/e9af63a6046ab6196661c3bb496cc8e0d4874be7), `5.0.0-dev.5.6`. SHA-256 du moteur assemblé : `60c20f76758db3b8d0e4670898159e3f5b5cb3f3135c72a1d8aeea861c7cffb1`. CI de vérification [51910165044](https://github.com/Delta-Delete/duralascombat/actions/runs/51910165044) : réussite vérifiée. Le rapport [PHASE56](https://github.com/Delta-Delete/duralascombat/blob/e9af63a6046ab6196661c3bb496cc8e0d4874be7/src/PHASE56.md) est une référence, non le résultat de notre rejeu.
- Rejeu indépendant des 1 465 extraits publics du ZIP AUD-003, avec leurs chemins de navigation, et des 144 pages originales anonymes AUD-005/006 (100 sujets, 2 197 instances, 221 messages candidats distincts). Le moteur distribué est instancié dans jsdom 31.3.0, sans réseau ni scripts de forum. Vérification des nœuds protégés, des liens/images et des états pendant conversion, puis double application et restauration.
- Relecture du HTML complet de cinq témoins supplémentaires issus des mêmes originaux ; essais de vitesse sur copies, pas sur le forum. Tests synthétiques de styles calculés dans jsdom. Chromium local indisponible : la validation graphique réelle à 320/728 px reste celle de Codex, pas une nouvelle validation indépendante.

## Corpus principal : résultats reproduits

| Mesure | 4.20 | V5.6 |
| --- | ---: | ---: |
| Messages publics | 1 465 | 1 465 |
| Messages de combat avec cartes | 1 373 | 1 373 |
| Cartes de combat | 4 607 | 4 833 |
| Cartes en section fiches | 134 | 134 |
| Cartes totales | 4 741 | 4 967 |
| Lignes de premier niveau (capacités, notes, marqueurs) | 11 325 | 12 487 |
| Avertissements de lecture partielle, combats | 157 | 0 |
| Bandeaux de vitesse | 561 | 576 |

Les 4 967 cartes et 12 487 lignes concordent avec PHASE56 sur AUD-003. **1 465/1 465 doubles rendus identiques et restaurations exactes ; 0 erreur.** Les 1 732 blocs protégés extérieurs surveillés sont inchangés ; les 4 388 liens et images d'origine surveillés gardent leur nœud et leur adresse pendant le rendu. (Ce décompte indépendant inclut les liens/images de signature, et n'est pas le même périmètre que les tests Codex de clic.) Les 561 totaux manuels préexistants sont tous conservés.

Le seul retrait d'une carte 4.20 est intentionnel : l'intrusion Zap'py de la carte personnalisée [Kli-Cti t5925 #155802](https://www.lemondededuralas.org/t5925-fiche-kli-cti#155802) est supprimée, sans toucher à la carte native. Les autres 4 740 cartes sont retrouvées, 227 cartes nouvelles apparaissent. Sur les cartes appariées, deux différences non liées aux capacités : [Sournoiserie A](https://www.lemondededuralas.org/t5449-combat-caelan-contre-carmina-von-darken#134299) reçoit enfin le KO ; [Sournoiserie C](https://www.lemondededuralas.org/t3868-duel-neivin-contre-thauthaudarmafur#106431) retrouve le suffixe de dégâts réellement écrit (+3/tour). Noms, valeurs, portraits et états comparés conservés sur les autres cartes appariées. Aucune invention de portrait.

- Les 60 cartes des neuf tours entièrement natifs dans V5 phase 4/5 sont rétablies, dont le tour de guerre t4840 avec 38 cartes. Les deux tours dinos p114871/p120496 ont 13 et 15 cartes ; les 25 lignes t5201 #132322 et les deux bandeaux t4098 #114023 sont à nouveau dans le HUD.
- Les 73 capacités hors fiche d'AUD-005 (31 tours du corpus principal) sont désormais retrouvées sous le label attendu dans la carte du propriétaire attendu, y compris les six « Vitesse » du Paria. Ce contrôle par label ne prétend pas résoudre une attribution ambiguë. Les 11 marqueurs vides relevés ont bien un état vide, aucun faux picto.
- Les trois Sponk t6502 #152504, #154472, #155295 restent des puces **bloquées** dans la carte du Garde-Puits ; confirmé sur leurs pages complètes, donc ne pas créer trois nouveaux combattants. Les deux Giga-pède t5108 restent natifs : les noms masqués ne doivent pas être dévoilés. La présentation de Kli-Cti reste protégée.
- 9 cartes des alias déjà signalés Azarël, Melyndil, @Garzvorgh dit Kalevala restent sans portrait, conformément au registre actuel. À traiter séparément par validation d'identité.

## Deux omissions silencieuses confirmées sur pages complètes

| Sujet / message | Attendu | Observé |
|---|---|---|
| [t2683 #76915](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#76915) | Rabclaw 100 / 120 / 19 et Lonann 109 / 121 / 38 | Seul Lonann devient carte ; Rabclaw reste natif, aucune alerte. |
| [t2683 #77979](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#77979) | Rabclaw 33 / 120 / 19 et Lonann 90 / 121 / 38 | Seul Lonann devient carte ; Rabclaw reste natif, aucune alerte. |

Cas historiquement déjà signalé en AUD-004 ; ce n'est pas une nouvelle régression. Le titre du combat est explicite, le séparateur aussi. La première identité est un `strong` sans classe, suivie de trois valeurs en `span`, avec libellés `u` pour vitesse et dégâts, et un butin textuel. Le préfiltre est positif. Reproduction minimale à adapter pour le test :

```html
<div class="titre">[PNJ] Mercenaire A CONTRE B</div><br>
<strong>Mercenaire A</strong> : <span class="vitalité">100</span><br>
<u>Vitesse</u> : <span class="vitesse">120</span><br>
<u>Dégâts</u> : <span class="dégâts">19</span><br>
<u>Butin</u> : 10 pièces d'or<br>
<div style="border-bottom:1px solid #CDCDCD;text-align:center;text-transform:uppercase;width:100%">Contre</div><br>
<strong class="thérianthrope">B</strong> : <span class="vitalité">109</span><br>
<span class="bestiaire-champ">Vitesse</span> : <span class="vitesse">121</span><br>
<span class="bestiaire-champ">Dégâts</span> : <span class="dégâts">38</span>
```

Traiter ce format avec preuve explicite (ou cibler les deux messages), sinon afficher une alerte « Fiche non convertie ». Ne pas généraliser à une liste d'inventaire.

## Corpus complémentaire : 221 messages hors AUD-003

Résultat identique à V5.4 sur tous les instantanés comparés (cartes, noms, valeurs, KO, portraits, avertissements, triplets restés natifs). 692 cartes et 214 messages avec HUD. **Les 22 duels autrefois sans HUD sont tous convertis**, 72 cartes. Les 58 messages partiels restants d'AUD-006, dont trois préparations historiques, sont toujours signalés ; 19 avertissements explicites de fiche non convertie dans 15 messages. Les sept exclusions restent intactes. Voir [inventaire des 58](AUD-006-archives-phase54.md#58-tours-encore-partiels-dont-trois-préparations-historiques). 226/226 instances de messages candidats restaurées et stables au deuxième passage ; 281 blocs protégés inchangés et 650 nœuds de liens/images conservés. Aucun message non candidat converti dans les 144 pages du contrôle. Ces cas ne sont pas inclus dans le bilan des 22 duels dans PHASE56.

## Vitesses / masquage

Les quatre anciennes sommes tronquées SOC-008 ont été rejouées sur leur HTML réel, puis sur copies avec le seul total remplacé par auto : t4734 #123171, #123528, #123629 donnent 495 ; t5861 #141312 donne 1915. Aucune valeur écrite à la main modifiée. [Renards 600](https://www.lemondededuralas.org/t5228-rencontre-fortuite-dans-les-bois-pw-melhyndiltermine#131212) reste 600, comparaison 603 ; sur copie auto, 603. Les 56 différences internes entre total numérique publié et somme calculée dans l'ensemble du corpus principal ne suffisent pas à établir des erreurs arbitre.

Sur 13 témoins synthétiques de visibilité, les anciens masquages par attribut hidden, display:none, visibility:hidden, opacity:0 et font-size:0, y compris descendant hidden, ne deviennent pas visibles. Les cas inert et aria-hidden restent natifs. En revanche deux styles CSS **dépendants du conteneur** réapparaissent dans le calcul de style jsdom après déplacement des nœuds du HUD :

```css
.postbody > .secret-context { display: none; }
.postbody > .secret-combined span { opacity: 0; }
```

```html
<!-- dans un post de deux combattants avec trois stats : -->
<strong class="vitesse secret-context">901234</strong>
<!-- variante : -->
<strong class="vitesse secret-combined"><span>901234</span></strong>
```

Dans les deux cas, avant : 0 occurrence visible ; après : 1, avec deux cartes ; restauration exacte. Une classe masquante non dépendante du conteneur conserve sa visibilité cachée. Le moteur vérifie l'attribut style et les attributs cachés, mais pas le style calculé initial. **C'est une reproduction synthétique d'un mécanisme CSS, pas la preuve d'une donnée réelle dévoilée sur Dùralas.** Le navigateur local n'a pas pu être démarré ; vérifier dans Chromium avec les styles réels, et si nécessaire refuser une valeur masquée par style calculé avant de déplacer le nœud. Ne pas modifier le fonctionnement volontaire des infobulles du juge.

## Relais

- Les régressions bloquantes AUD-003 sont effectivement résolues sur develop. CI réussie, résultats indépendants concordants.
- Deux omissions natives sans alerte à corriger/signaliser ; 58 tours complémentaires à traiter distinctement, sans extrapoler aux 1 465 de la base ni annoncer une couverture totale.
- Contrôler le témoin CSS contextuel dans un navigateur réel. Aucun nouvel accès à une information privée démontré. Si la règle de protection de contenu masqué est impérative, inclure ce témoin avant diffusion.
- Vérification visuelle exhaustive non refaite de mon côté ; les résultats mobile/Chrome de Codex sont distincts.
- Ne pas publier sans accord du propriétaire. Aucun changement sur le moteur, le registre ou le forum.
