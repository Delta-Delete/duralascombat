# Phase 5.3 · Reprise de 140 messages de combat

Révision `5.0.0-dev.5.3` sur `develop`, à partir de [la phase 5.2](https://github.com/Delta-Delete/duralascombat/commit/81ae47d7806bbb72478aa18f01709185c8b0349d). Le lanceur du forum et le registre des portraits restent inchangés. Aucune adresse ajoutée au [catalogue des exceptions](../../src/legacy/adresses.js).

## Lot vérifié

| Origine | Messages | Cartes avant | Cartes après | Bandeaux après |
| --- | ---: | ---: | ---: | ---: |
| Tours partiels du corpus AUD-003 | 118 | 607 | 780 | 56 |
| Duels publics complémentaires d’AUD-005 | 22 | 0 | 72 | 9 |
| Ensemble | 140 | 607 | 852 | 65 |

Les 140 messages affichent chacun une seule légende, sans alerte de conversion partielle ni de fiche manquante. Les 65 vitesses d’équipe restent les nombres du juge. Les deux contrôles à 320 et 728 px portent sur les cartes, leur en-tête, les statistiques et le nom. Aucun débordement relevé dans ce lot. Les deux encadrés de faction de 500 px tiennent maintenant dans une colonne étroite.

Les 118 messages sont les tours de combat marqués « Fiche non convertie », « Lecture partielle » ou « Tour partiellement converti » au rejeu de la phase 5.2. Une carte peut cumuler des alertes. Le décompte est fait par message distinct.

Les 22 autres messages ont été prélevés sur le forum public, puis rejoués localement en conservant la structure des messages. Ils couvrent les sujets t3363, t3365, t3366, t3398, t3399, t4022, t4023, t4025, t4333, t4364 et t5302. Le message initial rappelé sur une autre page compte une seule fois. Leurs originaux restent séparés du ZIP de référence. Le dépôt ne contient que les exemples synthétiques de ces formes de balisage.

## Règles de lecture

- [Archives colorées](../../src/legacy/couleurs.js) et [lignes de bonus](../../src/legacy/bonus-colores.js). Le préfiltre et le lecteur utilisent la même palette. Les chiffres doivent correspondre à des lignes de statistiques successives. Les textes en couleur dans les descriptions ne suffisent pas.
- [Acteurs imbriqués](../../src/legacy/acteurs.js) et [limites de camp](../../src/legacy/suites-duel.js). Une puce mal fermée peut contenir le début de la fiche suivante. Les séparations, les triplets et leurs bornes sont vérifiés avant de déplacer les nœuds. Les archives avec un lecteur dédié gardent leur priorité.
- [Anciens duels](../../src/legacy/formats-duel.js) et [retraits](../../src/legacy/retraits.js). Les ancres, rôles des compagnons, butins et indications de tour sont conservés. Une aura barrée ne met pas son porteur KO. Un combattant rayé avec des PV positifs reste retiré. La vitesse vide suivie d’un malus est affichée par un point d’interrogation et empêche un total automatique.
- [Illusions](../../src/legacy/illusions.js). Un Mirage attesté reste une protection distincte. Un exemple cité, caché ou dans un spoiler ne permet pas de reconnaître le pouvoir. Les engins de siège restent natifs.
- [Capacités](../../src/abilities/archives.js) et [états](../../src/abilities/etats.js). Les invocations bloquées décrites dans une capacité restent des puces. Sans indication d’état, les anciens effets gardent leur texte et la légende le signale. Les portraits et les classes de race ne sont pas utilisés pour deviner un état.

## Précautions d’attribution

Dans [le tour 135401](https://www.lemondededuralas.org/t5578-auto-duel-carmina-von-darken-vs-cyrus#135401), la rubrique de cinq capacités suit plusieurs alliés et une invocation. Elle s’affiche séparément à sa place. L’alerte « Attribution non précisée » explique pourquoi elle reste sans titulaire. Une seule puce ou une rubrique sans borne fiable conserve le comportement de repli.

Dans [le tour 160692](https://www.lemondededuralas.org/t6979-auto-duel-carmina-contre-shelzee-termine#160692) et [le tour 161169](https://www.lemondededuralas.org/t6979-auto-duel-carmina-contre-shelzee-termine#161169), six lignes suivent directement la Poupée affreuse. Elles restent à cet emplacement. Le balisage ne permet pas d’identifier une éventuelle reprise des capacités de Carmina au sein de cette suite.

## Contrôles de non-régression

| Référence AUD-003 | Phase 5.2 | Phase 5.3 |
| --- | ---: | ---: |
| Messages du corpus | 1 465 | 1 465 |
| Messages de combat avec HUD | 1 373 | 1 373 |
| Messages de combat partiels | 118 | 0 |
| Cartes, fiches de personnages comprises | 4 781 | 4 966 |
| Capacités et notes de premier niveau des cartes | 11 728 | 12 253 |
| Totaux manuels | 567 | 576 |

Les 567 totaux déjà présents ont été préservés. Quatre fiches auparavant tronquées récupèrent leurs suffixes exacts. Trois KO retrouvent la vitesse et les dégâts laissés sous les PV. Une variation par tour retrouve sa place à la fin de la ligne. Le [contrôle du corpus](../../scripts/corpus.mjs) compare pour chaque occurrence le texte antérieur et le complément attendu.

En dehors des 118 cibles du ZIP, les règles communes améliorent aussi 22 messages déjà reconnus. Douze affichent un Mirage distinct, neuf retrouvent des états utilisés explicites et un récupère des lignes de capacités. Ces 22 effets de bord sont distincts des 22 duels hors ZIP.

Les 649 pages reconstituées à partir du corpus ont retrouvé leur DOM initial. Les 3 242 éléments protégés surveillés restent intacts. Le contrôle par Chromium retrouve le même résultat que le lecteur local sur les 1 465 originaux. Les [tests du projet](../../tests/README.md) décrivent la procédure.

Les dix messages de combat conservés au format natif et les cinq fiches de personnage encore partielles sont hors de ce lot. Sur le corpus entier, 24 messages gardent un débordement interne à 728 px lié aux contenus au survol, sans sortie de carte. À 320 px, 24 corps de message comportent encore des éléments natifs trop larges. Aucun de ces débordements ne touche les 140 messages.

- SHA-256 du moteur assemblé — `4043eea9dc7fed09d125715b27678cd7090d94ba3a7dba6329a34558754e8492`
- Empreinte du rejeu — `01822a8a56e583e092450354f574605db486497463ce46f4fd441bb4d684497c`
