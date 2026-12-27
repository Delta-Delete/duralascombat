# AUD-002 · Pré-audit des 107 tours encore partiels

[Suivi](../SUIVI.md) · [Mesures](AUD-002-verification.json) · [Lot précédent AUD-001](AUD-001-archives-4.20.md)

## Périmètre et méthode

Sur demande du propriétaire : travailler en parallèle pendant que Codex intègre AUD-001. **Aucune modification de hud.js, config, develop, main, gh-pages ou du forum**. Base exacte : AUD-001, proposition 4.21 locale (SHA-256 `bd28503c265f12b671bbb3362ab43661160eebc24448161ddac59a1b130bb0a7`). V4.20 demeure la version du forum au début. Le lot devra être réconcilié avec la révision effectivement intégrée par Codex.

- 107 messages publics, 70 sujets, 563 cartes déjà reconnues. Tous rejoués deux fois (structure et diagnostic approfondi) ; restauration DOM identique et même nombre de cartes à chaque lecture, 0 carte cachée.
- 78 alertes explicites de fiche complète non convertie ; 117 candidats de santé typée au format natif (inclut anciens champs, valeurs inconnues, doublons et fragments). Ce ne sont **pas** 117 nouvelles cartes confirmées.
- 46 alertes de capacité partielle ; 83 alertes de tour global. 73 alertes d'état inconnu, normales lorsqu'il n'est pas publié. Ces comptages se chevauchent.
- Les cinq cas où les triplets lisibles sont tous rendus mais la légende globale persiste sont documentés séparément. 5 notes humoristiques ; 2 tours de siège ; 1 tour de PV inconnu isolé. Ne pas forcer la transformation.
- Priorités : P1 = fiche/donnée structurée manquante ou mal attachée (63 tours) ; P2 = capacités/alertes à clarifier (36 tours) ; P3 = note/auxiliaire/ambiguïté (8 tours). Chaque tour est affecté à un seul lot principal, même s'il contient plusieurs anomalies.

## Résultats à traiter par Codex

| Priorité | Rapport de reproduction | Tours | Alertes fiche | Listes partielles |
|---|---|---:|---:|---:|
| P1 | [Fiches aspirées par une capacité ou un conteneur mal fermé](HUD-5142-129574-aud002.md) | 29 | 50 | 2 |
| P1 | [Fiches barrées, parfois deux enveloppes et des acteurs vivants](HUD-5465-134198-aud002.md) | 11 | 8 | 0 |
| P1 | [Aura Exaltée dans une ancienne balise soulignée/font](HUD-3763-103616-aud002.md) | 2 | 0 | 0 |
| P1 | [Variations par tour et champs anciens atypiques](HUD-3562-99127-aud002.md) | 5 | 3 | 0 |
| P1 | [Rubrique vide et placeholders non standard](HUD-4103-116023-aud002.md) | 6 | 10 | 2 |
| P2 | [Intitulés de capacités anciens, lignes non typées et spécialisation](HUD-2692-77099-aud002.md) | 18 | 6 | 15 |
| P2 | [Spoiler entre la fiche et ses bonus / decks](HUD-1804-53822-aud002.md) | 6 | 0 | 6 |
| P2 | [Marqueurs, decks et capacité répétée](HUD-3941-107887-aud002.md) | 7 | 0 | 16 |
| P3 | [Texte humoristique sous « Capacités spéciales »](HUD-7036-161762-aud002.md) | 5 | 0 | 5 |
| P2 | [Alerte globale possiblement superflue : vitesse dans les bonus](HUD-2356-68530-aud002.md) | 5 | 0 | 0 |
| P1 | [Anciennes lignes non typées, acteur manquant](HUD-2039-67167-aud002.md) | 3 | 0 | 0 |
| P3 | [Engins de siège volontairement à part](HUD-4840-124496-aud002.md) | 2 | 0 | 0 |
| P1 | [Balise réellement malformée / texte avalé](HUD-7090-163314-aud002.md) | 2 | 0 | 0 |
| P1 | [Mirage barré dans un span.bestiaire-name](HUD-5748-140394-aud002.md) | 1 | 0 | 0 |
| P1 | [K.O. avec vitesse/dégâts encore disponibles en dehors de la carte](HUD-7205-164586-aud002.md) | 3 | 0 | 0 |
| P1 | [Stockage Danselame et consommable séparés](HUD-7207-164452-aud002.md) | 1 | 1 | 0 |
| P3 | [Entité à vitalité inconnue ???](HUD-7209-164380-aud002.md) | 1 | 0 | 0 |

## Recommandation

Commencer par les groupes de fiches imbriquées, les ensembles barrés, les rubriques vides et les KO aux statistiques dissociées. Le cas Diablotine D est important : la V4.21 de référence rend le K.O. mais laisse vitesse et dégâts au format natif ; ne pas les déclarer absents. Vérification ensuite des capacités non typées et faux positifs de légende. Conserver les cas limites comme des notes ou blocs natifs plutôt que de deviner.

Tous les liens sont des archives publiques ; Stàralas exclu. Ne pas modifier les fiches spéciales ni inventer d'images, d'états ou de valeurs. Aucun correctif développé pendant cet audit.

## Inventaire complet

Colonnes : cartes rendues, nombre d'alertes « Fiche non convertie », nombre de listes partielles, indices de structure publics. Pour chaque famille, le rapport de reproduction plus haut contient ces mêmes lignes avec la recommandation détaillée.

### Fiches aspirées par une capacité ou un conteneur mal fermé

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t3868 #106431](https://www.lemondededuralas.org/t3868-duel-neivin-contre-thauthaudarmafur#106431) | 5 | 2 | 1 | Neivin (1959; hors liste); Thauthaudarmafur (0; hors liste); Roi des lames (Thauthau) (1400; hors liste); Sournoiserie A (Thauthau) (275; hors liste); Hélène (span.bestiaire-champ Capacités spéciales) |
| [t4103 #112478](https://www.lemondededuralas.org/t4103-pique-nique-au-lac-limni-pw-neivin-doe-azrieltermine#112478) | 11 | 3 | 1 | Holy (2269; hors liste); Lune (compagnon) (1547; LI); Renard (107; LI); Spinosaure (span.bestiaire-champ Capacités spéciales) |
| [t4154 #111790](https://www.lemondededuralas.org/t4154-combat-ziggy-zolero-vs-elijah-arturson#111790) | 1 | 1 | 0 | Ziggy Zolero (1482; hors liste); Elijah Arturson (0; LI) |
| [t4154 #111834](https://www.lemondededuralas.org/t4154-combat-ziggy-zolero-vs-elijah-arturson#111834) | 1 | 1 | 0 | Ziggy Zolero (640; hors liste); Elijah Arturson (0; LI) |
| [t4156 #114707](https://www.lemondededuralas.org/t4156-combat-saigo-contre-thauthaudarmafur#114707) | 5 | 2 | 0 | Saigo (450; LI); Thauthaudarmafur (Repas pour le teeban; LI); Hélène (Compagnon de Thauthaudarmafur) (1304; LI) |
| [t4212 #114988](https://www.lemondededuralas.org/t4212-combat-axe-contre-saigo#114988) | 4 | 1 | 0 | Axe (1834; hors liste); Saigo (atomisé; LI) |
| [t4626 #124391](https://www.lemondededuralas.org/t4626-combat-sielk-morkmane-contre-sslozmek-hann#124391) | 1 | 1 | 0 | Sslozmek Hann (20; hors liste); Garde du Dépotoir A (??; LI); Garde du Dépotoir B (??; LI) |
| [t4823 #126095](https://www.lemondededuralas.org/t4823-combat-le-garde-puits-contre-dame-ara#126095) | 2 | 1 | 0 | Dame de fer (1588; hors liste); Teeban enragé de la fosse (Teeban pané; LI) |
| [t4823 #127138](https://www.lemondededuralas.org/t4823p25-combat-le-garde-puits-contre-dame-ara#127138) | 3 | 1 | 0 | Le Garde-Puits PAS CONTENT (1; LI) |
| [t4884 #125095](https://www.lemondededuralas.org/t4884-combat-suriu-lerne-contre-chen#125095) | 1 | 1 | 0 | Suriu Lerne (140; LI) |
| [t5142 #129574](https://www.lemondededuralas.org/t5142-traque-la-chasse-a-la-reine-dartique#129574) | 2 | 1 | 0 | Alyena Ombrenuit (1940; hors liste); Reine Dartique (430; LI) |
| [t5468 #133779](https://www.lemondededuralas.org/t5468-traque-dare-dare-tic#133779) | 9 | 2 | 0 | Manydh (2540(= 75% * 3079 + 10%) // -1740 = 800; hors liste); Triple reine dartique A (1500+150+30+30 = 1710; EM) |
| [t5468 #133889](https://www.lemondededuralas.org/t5468-traque-dare-dare-tic#133889) | 9 | 1 | 0 | Manydh (800; hors liste); Triple reine dartique A (1500+150+30+30 = 1710; EM) |
| [t5468 #133988](https://www.lemondededuralas.org/t5468-traque-dare-dare-tic#133988) | 9 | 1 | 0 | Manydh (590; hors liste); Triple reine dartique A (1500+150+30+30 = 1710; EM) |
| [t5545 #134932](https://www.lemondededuralas.org/t5545-auto-duel-cyrus-vs-melhyndil-termine#134932) | 1 | 1 | 0 | Melhyndil (1340; hors liste) |
| [t5582 #135439](https://www.lemondededuralas.org/t5582-alyena-vs-chtonyak#135439) | 1 | 3 | 0 | Chtonyak (2032; hors liste); invoc 1 (1016; LI); invoc 2 (1219; LI) |
| [t5709 #138684](https://www.lemondededuralas.org/t5709-bain-de-sang-pw-holy-et-jacktermine#138684) | 10 | 3 | 0 | Lune (3782 (+225/tour); hors liste); Chauve Souris (200; LI); Duggueur 1 (900; LI) |
| [t5709 #139195](https://www.lemondededuralas.org/t5709p25-bain-de-sang-pw-holy-et-jacktermine#139195) | 8 | 2 | 0 | Lune (3782 3554; hors liste); Chauve Souris (base200 48; LI); Duggueur 1 (0; LI); Duggueur 2 (0; hors liste); Goule de Van Driss (0; hors liste) |
| [t5718 #138493](https://www.lemondededuralas.org/t5718-auto-duel-hilda-contre-melhyndil-termine#138493) | 5 | 1 | 0 | Melhyndil (1215; hors liste) |
| [t5886 #141872](https://www.lemondededuralas.org/t5886-combat-axe-contre-rowtag#141872) | 1 | 3 | 0 | Brachiosaure (6000; hors liste); Flambeur (1725; LI); Bison (250; LI) |
| [t6154 #146819](https://www.lemondededuralas.org/t6154-combat-castielle-contre-gig-gal#146819) | 2 | 1 | 0 | Gig'gal Nam'kal (1980; LI) |
| [t6228 #148178](https://www.lemondededuralas.org/t6228-auto-duel-alyena-contre-aeden#148178) | 1 | 4 | 0 | Milena (1318; hors liste); Tapis Volant (600; LI); Aeden (5131; LI); Abigaël (0; LI) |
| [t6228 #148193](https://www.lemondededuralas.org/t6228-auto-duel-alyena-contre-aeden#148193) | 3 | 2 | 0 | Aeden (3324; LI); Abigaël (0; LI) |
| [t6241 #148551](https://www.lemondededuralas.org/t6241-auto-duel-thalwe-vs-singalia#148551) | 2 | 1 | 0 | Esprit Elfique (534; hors liste) |
| [t6901 #159244](https://www.lemondededuralas.org/t6901-auto-duel-alyena-contre-urua#159244) | 3 | 2 | 0 | Milena (1332; hors liste); Tapis Volant (620; LI) |
| [t6901 #159321](https://www.lemondededuralas.org/t6901-auto-duel-alyena-contre-urua#159321) | 2 | 1 | 0 | Alyena Ombrenuit (0; hors liste); Milena (798; LI); Tapis Volant (0; LI) |
| [t6979 #160692](https://www.lemondededuralas.org/t6979-auto-duel-carmina-contre-shelzee-termine#160692) | 3 | 2 | 0 | Lyllith Von Driss (749; hors liste); Chaton démoniaque (100; LI) |
| [t6979 #161169](https://www.lemondededuralas.org/t6979-auto-duel-carmina-contre-shelzee-termine#161169) | 3 | 4 | 0 | Carmina Von Darken (0; hors liste); Poupée affreuse (240; LI); Lyllith Von Driss (389 (-48%); hors liste); Chaton démoniaque (100; LI) |
| [t7209 #164454](https://www.lemondededuralas.org/t7209-le-berger-vs-loup-de-givre#164454) | 2 | 1 | 0 | Loup de givre (2082; LI); Lanceur de grenade kobold (???; hors liste) |

### Fiches barrées, parfois deux enveloppes et des acteurs vivants

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t1804 #58827](https://www.lemondededuralas.org/t1804p125-troisieme-duranniversairela-bataille#58827) | 14 | 0 | 0 | Comparaison du texte historique : au moins un acteur non converti |
| [t2663 #76904](https://www.lemondededuralas.org/t2663-combat-en-equipe-dougal-contre-grabuge-thauthaudarmafur#76904) | 2 | 0 | 0 | Comparaison du texte historique : au moins un acteur non converti |
| [t5201 #129766](https://www.lemondededuralas.org/t5201-un-petit-pas-vers-la-paix-de-ce-royaume-pw-sobek#129766) | 6 | 0 | 0 | vitesse 1729 (DIV.); vitalité 0 (STRIKE.); vitesse 687 (STRIKE.); dégâts 826 (STRIKE.); vitesse 1280 (SPAN.); vitalité 0 (STRIKE.) |
| [t5201 #130208](https://www.lemondededuralas.org/t5201-un-petit-pas-vers-la-paix-de-ce-royaume-pw-sobek#130208) | 6 | 0 | 0 | vitesse 1729 (DIV.); vitalité 0 (STRIKE.); vitesse 687 (STRIKE.); dégâts 826 (STRIKE.); vitesse 1280 (SPAN.); vitalité 0 (STRIKE.) |
| [t5201 #133576](https://www.lemondededuralas.org/t5201p25-un-petit-pas-vers-la-paix-de-ce-royaume-pw-sobek#133576) | 5 | 0 | 0 | vitesse 2197 (DIV.); vitalité 0 (STRIKE.); vitesse 687 (STRIKE.); dégâts 826 (STRIKE.); vitesse 1861 (SPAN.) |
| [t5201 #134068](https://www.lemondededuralas.org/t5201p25-un-petit-pas-vers-la-paix-de-ce-royaume-pw-sobek#134068) | 6 | 0 | 0 | vitesse 2197 (DIV.); vitalité 0 (STRIKE.); vitesse 687 (STRIKE.); dégâts 826 (STRIKE.); vitesse 1861 (SPAN.) |
| [t5465 #134198](https://www.lemondededuralas.org/t5465-faction-nuisible-la-renarde-a-la-rescousse#134198) | 3 | 6 | 0 | Renard sournois 1 (0; hors liste); Renard sournois 2 (0; hors liste); Renard sournois 3 (100; hors liste); Renard sournois 4 (100; hors liste); Renard sournois 5 (100; hors liste); Renard sournois 6 (100; hors liste); Hibours adulte 1 (800; hors liste); Hibours adulte 2 (800; hors liste); Jeune hibours 1 (800; hors liste); Jeune hibours 2 (0; hors liste); Jeune hibours 3 (0; hors liste) |
| [t5666 #137766](https://www.lemondededuralas.org/t5666-traque-parlons-un-peu#137766) | 3 | 0 | 0 | Beholder (0; EM) |
| [t5666 #137768](https://www.lemondededuralas.org/t5666-traque-parlons-un-peu#137768) | 3 | 0 | 0 | Beholder (0; EM) |
| [t5666 #137771](https://www.lemondededuralas.org/t5666-traque-parlons-un-peu#137771) | 3 | 0 | 0 | Beholder (0; EM) |
| [t6892 #159762](https://www.lemondededuralas.org/t6892-auto-duel-carmina-vs-nymeris#159762) | 7 | 2 | 0 | Carmina Von Darken (1129; hors liste); Poupée 1 (270; hors liste); Poupée 2 (270; hors liste); Poupée 3 (270; hors liste); Chaton démoniaque 1 (135; hors liste) |

### Aura Exaltée dans une ancienne balise soulignée/font

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t3763 #103547](https://www.lemondededuralas.org/t3763-pnjneivin-vs-eldarian#103547) | 2 | 0 | 0 | Neivin (1777; hors liste) |
| [t3763 #103616](https://www.lemondededuralas.org/t3763-pnjneivin-vs-eldarian#103616) | 2 | 0 | 0 | Neivin (2666; hors liste) |

### Variations par tour et champs anciens atypiques

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t3562 #99127](https://www.lemondededuralas.org/t3562-pnj-thauthaudarmafur-vs-orion#99127) | 5 | 0 | 0 | Lame tranchante de Thauthaudarmafur (320; hors liste) |
| [t4248 #113330](https://www.lemondededuralas.org/t4248-combat-axe-contre-thauthaudarmafur#113330) | 4 | 2 | 0 | Thauthaudarmafur (1786; hors liste) |
| [t4410 #119052](https://www.lemondededuralas.org/t4410-cycas-diplodocus-et-naturalistes-en-herbe-pw-uruatermine#119052) | 5 | 0 | 0 | Diplodocus (5138; hors liste) |
| [t4875 #125027](https://www.lemondededuralas.org/t4875-duel-urua-contre-ragnor-lupusanghren#125027) | 2 | 0 | 0 | Ragnör Lüpusànghrën (3389; hors liste) |
| [t6944 #160297](https://www.lemondededuralas.org/t6944-auto-duel-sylhsilscesth-contre-sslozmektermine#160297) | 1 | 1 | 0 | Sysilscesth (1482 (-120/t); hors liste); Izzirszaaz (801(-90/t); hors liste) |

### Rubrique vide et placeholders non standard

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t3760 #103614](https://www.lemondededuralas.org/t3760-duel-alienor-contre-rowtag#103614) | 2 | 0 | 1 | Rowtag (span.bestiaire-champ Capacités spéciales) |
| [t4103 #114871](https://www.lemondededuralas.org/t4103-pique-nique-au-lac-limni-pw-neivin-doe-azrieltermine#114871) | 11 | 2 | 0 | Mi 1 (100; hors liste); Mini-Mi A (50; hors liste) |
| [t4103 #116023](https://www.lemondededuralas.org/t4103p25-pique-nique-au-lac-limni-pw-neivin-doe-azrieltermine#116023) | 10 | 6 | 0 | Mi 1 (100; hors liste); Mi 2 (100; hors liste); Mi 3 (100; hors liste); Mini-Mi A (50; hors liste); Mini-Mi B (50; hors liste); Mini-Mi C (50; hors liste); Amphicoelias (3125; hors liste) |
| [t5664 #137693](https://www.lemondededuralas.org/t5664-auto-duel-asha-contre-alba#137693) | 2 | 0 | 1 | Alba (span.bestiaire-champ Capacités spéciales) |
| [t6240 #148548](https://www.lemondededuralas.org/t6240-auto-duel-nymeris-vs-singalia#148548) | 1 | 1 | 0 | Nymeris (114; hors liste) |
| [t7199 #164643](https://www.lemondededuralas.org/t7199-flambeur-vs-geai-moqueur#164643) | 5 | 1 | 0 | Manegarm ailé (500; hors liste) |

### Intitulés de capacités anciens, lignes non typées et spécialisation

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t2479 #72236](https://www.lemondededuralas.org/t2479-pnjequinoxe-khali#72236) | 2 | 0 | 2 | Khàli (Capacité : Utilise le né naga.); Equinoxe (Capacité: Peut bloquer un pouvoir ennemi.) |
| [t2652 #76253](https://www.lemondededuralas.org/t2652-duel-garran-vs-olorin#76253) | 2 | 0 | 2 | Olórin Calen (Capacités : Utilise le dé de mage.); Garràn (Wakizachi : +25% aux dégâts des coup critique) |
| [t2680 #77949](https://www.lemondededuralas.org/t2680-entrainementpnj-lexshia-contre-juken-maw#77949) | 2 | 0 | 1 | Jûken'Maw (span.bestiaire-champ Bonus) |
| [t2692 #77099](https://www.lemondededuralas.org/t2692-pnjlexshia-darro#77099) | 2 | 0 | 1 | Lexshia (Spécialisation : Maîtrise parfaite : La première attaque r) |
| [t2692 #77977](https://www.lemondededuralas.org/t2692-pnjlexshia-darro#77977) | 2 | 0 | 1 | Lexshia (Spécialisation :) |
| [t2722 #77999](https://www.lemondededuralas.org/t2722-pnjgarran-khali#77999) | 2 | 0 | 1 | Garràn (Lames affûtées : +25% aux CC) |
| [t3777 #103733](https://www.lemondededuralas.org/t3777-pnj-lexshia-contre-ehawee#103733) | 2 | 0 | 1 | Ehawee (span.bestiaire-champ Capacités spéciales) |
| [t3781 #103886](https://www.lemondededuralas.org/t3781-duel-arkos-contre-ehawee#103886) | 2 | 0 | 2 | Ehawee (span.bestiaire-champ Capacités spéciales); Arkos (span.bestiaire-champ Capacités spéciales) |
| [t3786 #103940](https://www.lemondededuralas.org/t3786-pnj-lexshia-contre-ehawee#103940) | 2 | 0 | 1 | Ehawee (span.bestiaire-champ Capacités spéciales) |
| [t3786 #105358](https://www.lemondededuralas.org/t3786-pnj-lexshia-contre-ehawee#105358) | 2 | 0 | 1 | Ehawee (span.bestiaire-champ Capacités spéciales) |
| [t3988 #117814](https://www.lemondededuralas.org/t3988p25-le-minou-perdu-pw-sobek-e-grey-termine#117814) | 6 | 0 | 1 | Rédempteur d'homme-bête (span.bestiaire-champ Capacités spéciales) |
| [t4451 #117850](https://www.lemondededuralas.org/t4451-quete-speciale-capture-de-cerf-royal#117850) | 2 | 0 | 1 | Lashgob (span.bestiaire-champ Capacités spéciales) |
| [t5673 #137798](https://www.lemondededuralas.org/t5673-auto-duel-varnas-contre-feanor-termine#137798) | 1 | 1 | 0 | Varnas (105; hors liste) |
| [t5676 #137850](https://www.lemondededuralas.org/t5676-auto-duel-cyrus-vs-varnas-termine#137850) | 1 | 1 | 0 | Varnas (105; hors liste) |
| [t6215 #147983](https://www.lemondededuralas.org/t6215-auto-duel-khali-contre-constantin-termine#147983) | 1 | 1 | 0 | Khàli (1375; hors liste) |
| [t6215 #147986](https://www.lemondededuralas.org/t6215-auto-duel-khali-contre-constantin-termine#147986) | 1 | 1 | 0 | Khàli (50; hors liste) |
| [t6457 #151665](https://www.lemondededuralas.org/t6457-combat-varkarn-contre-azariel#151665) | 1 | 1 | 0 | Vakarn (245; hors liste) |
| [t6581 #154067](https://www.lemondededuralas.org/t6581-auto-duel-gig-gal-contre-constantin#154067) | 2 | 1 | 0 | Constantïn (997; hors liste) |

### Spoiler entre la fiche et ses bonus / decks

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t1804 #53822](https://www.lemondededuralas.org/t1804p25-troisieme-duranniversairela-bataille#53822) | 33 | 0 | 1 | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) (dl.codebox spoiler Apparence de Nadsuhydr en forme défensi) |
| [t1804 #55430](https://www.lemondededuralas.org/t1804p75-troisieme-duranniversairela-bataille#55430) | 30 | 0 | 1 | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) (dl.codebox spoiler Apparence de Nadsuhydr en forme défensi) |
| [t1804 #56559](https://www.lemondededuralas.org/t1804p100-troisieme-duranniversairela-bataille#56559) | 16 | 0 | 1 | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) (dl.codebox spoiler Apparence de Nadsuhydr en forme défensi) |
| [t2536 #75989](https://www.lemondededuralas.org/t2536-pnj-thauthaudarmafur-g-l-a-d-i-a-t-o-r#75989) | 4 | 0 | 1 | Thauthaudarmafur (dl.codebox spoiler Decks:- Deck d'invocation :Effet:L’effe) |
| [t2536 #76004](https://www.lemondededuralas.org/t2536-pnj-thauthaudarmafur-g-l-a-d-i-a-t-o-r#76004) | 7 | 0 | 1 | Thauthaudarmafur (dl.codebox spoiler Decks:- Deck d'invocation :Effet:L’effe) |
| [t2663 #76382](https://www.lemondededuralas.org/t2663-combat-en-equipe-dougal-contre-grabuge-thauthaudarmafur#76382) | 5 | 0 | 1 | Thauthaudarmafur (dl.codebox spoiler Decks :- Deck d'invocation : L’effet va) |

### Marqueurs, decks et capacité répétée

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t3868 #106078](https://www.lemondededuralas.org/t3868-duel-neivin-contre-thauthaudarmafur#106078) | 7 | 0 | 2 | Thauthaudarmafur (span.bestiaire-champ Capacités spéciales); Hélène (span.bestiaire-champ Capacités spéciales) |
| [t3941 #107751](https://www.lemondededuralas.org/t3941-duel-azriel-contre-holy#107751) | 9 | 0 | 4 | Azriel (span.bestiaire-champ Capacités spéciales); Sous-fifre A (span.bestiaire-champ Capacités spéciales); Linea (span.bestiaire-champ Capacités spéciales); Sous-fifre 1 (span.bestiaire-champ Capacités spéciales) |
| [t3941 #107887](https://www.lemondededuralas.org/t3941-duel-azriel-contre-holy#107887) | 11 | 0 | 6 | Azriel (span.bestiaire-champ Capacités spéciales); Sous-fifre A (span.bestiaire-champ Capacités spéciales); Sous-fifre B (span.bestiaire-champ Capacités spéciales); Sous-fifre C (span.bestiaire-champ Capacités spéciales); Linea (span.bestiaire-champ Capacités spéciales); Sous-fifre 1 (span.bestiaire-champ Capacités spéciales) |
| [t5578 #135401](https://www.lemondededuralas.org/t5578-auto-duel-carmina-von-darken-vs-cyrus#135401) | 4 | 0 | 1 | Poupée 1 (span.bestiaire-champ Capacités spéciales) |
| [t6541 #153308](https://www.lemondededuralas.org/t6541-auto-duel-gig-gal-nam-kal-contre-eldarian#153308) | 4 | 0 | 1 | Eldariàn (span.bestiaire-champ Capacités spéciales) |
| [t6541 #153311](https://www.lemondededuralas.org/t6541-auto-duel-gig-gal-nam-kal-contre-eldarian#153311) | 4 | 0 | 1 | Eldariàn (span.bestiaire-champ Capacités spéciales) |
| [t7009 #161276](https://www.lemondededuralas.org/t7009-auto-duel-holith-asmodeum#161276) | 2 | 0 | 1 | Asmodeum (span.bestiaire-champ Capacités spéciales) |

### Texte humoristique sous « Capacités spéciales »

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t7036 #161762](https://www.lemondededuralas.org/t7036-auto-duel-shelzee-contre-holith#161762) | 2 | 0 | 1 | Holith (span.bestiaire-champ Capacités spéciales) |
| [t7038 #161766](https://www.lemondededuralas.org/t7038-auto-duel-vlad-contre-holith#161766) | 2 | 0 | 1 | Holith (span.bestiaire-champ Capacités spéciales) |
| [t7038 #162007](https://www.lemondededuralas.org/t7038-auto-duel-vlad-contre-holith#162007) | 2 | 0 | 1 | Holith (span.bestiaire-champ Capacités spéciales) |
| [t7038 #162165](https://www.lemondededuralas.org/t7038-auto-duel-vlad-contre-holith#162165) | 2 | 0 | 1 | Holith (span.bestiaire-champ Capacités spéciales) |
| [t7062 #162173](https://www.lemondededuralas.org/t7062-auto-duel-holith-raziel#162173) | 2 | 0 | 1 | Holith (span.bestiaire-champ Capacités spéciales) |

### Alerte globale possiblement superflue : vitesse dans les bonus

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t1978 #62148](https://www.lemondededuralas.org/t1978-de-journee-ensoleillee-et-de-belle-rencontre-pw-anaya-luzissapause#62148) | 6 | 0 | 0 | Triplets réconciliés ; compteur global à contrôler |
| [t2039 #62820](https://www.lemondededuralas.org/t2039-combat-de-poids-plumes-pw-garran#62820) | 7 | 0 | 0 | Triplets réconciliés ; compteur global à contrôler |
| [t2039 #63078](https://www.lemondededuralas.org/t2039-combat-de-poids-plumes-pw-garran#63078) | 7 | 0 | 0 | Triplets réconciliés ; compteur global à contrôler |
| [t2039 #65739](https://www.lemondededuralas.org/t2039p25-combat-de-poids-plumes-pw-garran#65739) | 8 | 0 | 0 | Triplets réconciliés ; compteur global à contrôler |
| [t2356 #68530](https://www.lemondededuralas.org/t2356-equipeaxe-uma-songe-undvik-saigo-dragoholt#68530) | 6 | 0 | 0 | Triplets réconciliés ; compteur global à contrôler |

### Anciennes lignes non typées, acteur manquant

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t2039 #67167](https://www.lemondededuralas.org/t2039p25-combat-de-poids-plumes-pw-garran#67167) | 7 | 0 | 0 | Comparaison du texte historique : au moins un acteur non converti |
| [t2695 #77160](https://www.lemondededuralas.org/t2695-quete-speciale-01liberation-d-equinoxe#77160) | 12 | 0 | 0 | Comparaison du texte historique : au moins un acteur non converti |
| [t2695 #77879](https://www.lemondededuralas.org/t2695-quete-speciale-01liberation-d-equinoxe#77879) | 10 | 0 | 0 | Comparaison du texte historique : au moins un acteur non converti |

### Engins de siège volontairement à part

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t4840 #124496](https://www.lemondededuralas.org/t4840-faction-guerre-la-garde-zephyr-et-mouss-queterres-contre-le-clan-yhnfest#124496) | 38 | 0 | 0 | vitesse 11 009 (SPAN.); vitesse 11 130 (SPAN.); vitalité 3000 (DIV.); vitalité 3000 (UL.) |
| [t4840 #134092](https://www.lemondededuralas.org/t4840-faction-guerre-la-garde-zephyr-et-mouss-queterres-contre-le-clan-yhnfest#134092) | 14 | 0 | 0 | vitesse 9 217 (SPAN.); vitesse 4 140 (SPAN.); vitalité 3000 (DIV.); vitalité 3000 (UL.) |

### Balise réellement malformée / texte avalé

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t5502 #134263](https://www.lemondededuralas.org/t5502-traque-chasse-forestiere#134263) | 3 | 0 | 0 | vitesse 760 (SPAN.); vitesse 160 (STRONGCLASS="VITALITé".); dégâts 173 (STRONGCLASS="VITALITé".); vitesse 900 (SPAN.) |
| [t7090 #163314](https://www.lemondededuralas.org/t7090-auto-duel-cyrus-vs-lariela#163314) | 2 | 0 | 0 | Ludwig (0/strong>Vitesse : 152Dégâts : 236Guérisseur : Peut utiliser le dé "Soin"; hors liste) |

### Mirage barré dans un span.bestiaire-name

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t5748 #140394](https://www.lemondededuralas.org/t5748-auto-duel-elijah-vs-tamel#140394) | 3 | 0 | 0 | Mirage (1000; hors liste) |

### K.O. avec vitesse/dégâts encore disponibles en dehors de la carte

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t7205 #164586](https://www.lemondededuralas.org/t7205-rougelame-vs-chat-noir#164586) | 12 | 0 | 0 | vitesse 1 (SPAN.); vitesse 914 (SPAN.); vitesse 200 (SPAN.); vitesse 150 (DIV.); dégâts 150 (DIV.) |
| [t7205 #164939](https://www.lemondededuralas.org/t7205-rougelame-vs-chat-noir#164939) | 12 | 0 | 0 | vitesse 1 (SPAN.); vitesse 410 (SPAN.); vitesse 250 (SPAN.); vitesse 150 (DIV.); dégâts 150 (DIV.) |
| [t7205 #165052](https://www.lemondededuralas.org/t7205-rougelame-vs-chat-noir#165052) | 11 | 0 | 0 | Jahiel Rougelame (K.O; hors liste) |

### Stockage Danselame et consommable séparés

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t7207 #164452](https://www.lemondededuralas.org/t7207-le-pelerin-vs-rossignol#164452) | 1 | 1 | 0 | Rossignol (1966; hors liste) |

### Entité à vitalité inconnue ???

| Message | Cartes | Fiches non converties | Listes partielles | Indices |
|---|---:|---:|---:|---|
| [t7209 #164380](https://www.lemondededuralas.org/t7209-le-berger-vs-loup-de-givre#164380) | 3 | 0 | 0 | Lanceur de grenade kobold (???; hors liste) |
