# AUD-001 · Audit des archives publiques depuis la V4.20

[Suivi](../SUIVI.md)

## Bilan et relais

Base publiée : `6458d135cf6895b0bfa67a81279ff3681ba91de9`. Une correction de référence a été préparée et testée localement **avant la répartition des rôles** ; elle est conservée en tant que proposition, pas un changement de develop ou du forum. Codex est responsable de son intégration, de sa revue et de toute publication. La numérotation 4.21 est celle de cette candidate, pas une version déployée.

- 157 messages publics partiels audités.
- Proposition : 50 tours résolus, 39 cartes supplémentaires, 107 tours encore partiels ; 78 → 46 cartes à capacités partiellement reconnues.
- Régression : 1 465 messages, 4 741 → 4 780 cartes ; aucune perte de carte, de stats, d'effet existant ou de portrait ; DOM restauré dans tous les cas.
- 77 essais de portée/sécurité ; 83 reconstitutions antérieures inchangées ; 10 exemples publics vérifiés ; 320/390/768/1280 px sans débordement de la fiche. Tests locaux sur archives, **pas** de confirmation live 4.21.
- Stàralas exclu ; pas d'images inventées, pas de réinterprétation des valeurs d'arbitre. Noms et états inconnus laissés comme tels, signalés si nécessaire.
- [Diff de référence](AUD-001-candidat-hud.patch) à examiner sur la base exacte 4.20 ; ne pas appliquer aveuglément si develop a évolué. Le changement de version reste à la charge de Codex.
- [Métriques](AUD-001-verification.json).

## Exemples distincts

- [Variantes historiques des spoilers de capacités — t3903 #106971](HUD-3903-106971.md)
- [Pictogrammes du forum avant ou après le nom — t3988 #118206](HUD-3988-118206.md)
- [Compagnon et protection dans une enveloppe italique — t5443 #133312](HUD-5443-133312.md)
- [Liste barrée mal fermée, capacités explicitement bloquées — t7100 #162843](HUD-7100-162843.md)
- [Séparateur englouti à la fin de la liste — t6782 #157598](HUD-6782-157598.md)
- [Invocations dans des balises de capacités ouvertes — t4882 #125608](HUD-4882-125608.md)
- [Invocation Magalie dans la robe interplanaire — t5552 #135105](HUD-5552-135105.md)
- [Deck d’invocation sur plusieurs tours — t3710 #103267](HUD-3710-103267.md)
- [Deux rubriques, indication de dé et spécialisation — t5849 #140831](HUD-5849-140831.md)
- [KO sans vitesse ni dégâts saisis — t7205 #164586](HUD-7205-164586.md)

## Inventaire complet des 157 messages

Les catégories du diagnostic sont des indices de structure, non des erreurs confirmées pour chaque bloc. « Résolu » signifie disparition des alertes de conversion partielle, pas disparition des alertes d'état non renseigné. Les liens ne concernent que les archives publiques. La colonne « état » décrit la candidate locale, et non le forum actuellement en V4.20.

| Message | État candidate | Cartes | Listes partielles | Causes candidates | Alertes restantes |
|---|---|---:|---:|---|---|
| [t3868 #106078](https://www.lemondededuralas.org/t3868#106078) | Amélioré, partiel | 7 → 7 | 3 → 2 | — | Neivin · État non renseigné; Thauthaudarmafur · Lecture partielle; Hélène · Lecture partielle |
| [t3988 #117814](https://www.lemondededuralas.org/t3988#117814) | Amélioré, partiel | 5 → 6 | 1 → 1 | — | Sobek E. Grey · État non renseigné; Dilon Deraborne · État non renseigné; Chauve-souris · État non renseigné; Rédempteur d'homme-bête · Lecture partielle; Vampire Originel · État non renseigné |
| [t7205 #164586](https://www.lemondededuralas.org/t7205#164586) | Amélioré, partiel | 11 → 12 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t7205 #164939](https://www.lemondededuralas.org/t7205#164939) | Amélioré, partiel | 11 → 12 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t7205 #165052](https://www.lemondededuralas.org/t7205#165052) | Amélioré, partiel | 10 → 11 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t1804 #53822](https://www.lemondededuralas.org/t1804#53822) | Partiel | 33 → 33 | 1 → 1 | — | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) · Lecture partielle; Styx, Ombre de la Congrégation · État non renseigné; Joker de Styx (PNJ) · État non renseigné; Faustus Fortuna (PNJ - Compagnon de Styx) · État non renseigné; Joker de Faustus (PNJ) · État non renseigné; Garzvorgh dit “Kalevala”, Capitaine provisoire des Pirates · État non renseigné; Saigo · État non renseigné; Undvik · État non renseigné; Utop Libert · État non renseigné; Ankou, corbeau invoqué d’Utop {Créature invoquée} · État non renseigné; Ulrik Trolheur (PNJ - Botte secrète de l’Alliance) · État non renseigné; Selsya Asa, Jarl de la Milice · État non renseigné; Dougal Keane, Capitaine provisoire des Gardiens · État non renseigné; Moradund Marteau-de-Fer, Impérator des Kazhariens · État non renseigné; Mohana Dharitri, Seigneur Sylvestre de la Garde Zéphyr · État non renseigné; Dragoholt Campbell · État non renseigné; Azura Khayla · État non renseigné; Leigli Delnoch · État non renseigné; Amaryelle Chal’di · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t1804 #55430](https://www.lemondededuralas.org/t1804#55430) | Partiel | 30 → 30 | 1 → 1 | — | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) · Lecture partielle; Styx, Ombre de la Congrégation · État non renseigné; Joker de Styx (PNJ) · État non renseigné; Faustus Fortuna (PNJ - Compagnon de Styx) · État non renseigné; Joker de Faustus (PNJ) · État non renseigné; Garzvorgh dit “Kalevala”, Capitaine provisoire des Pirates · État non renseigné; Undvik · État non renseigné; Utop Libert · État non renseigné; Ankou, corbeau invoqué d’Utop {Créature invoquée} · État non renseigné; Ulrik Trolheur (PNJ - Botte secrète de l’Alliance) · État non renseigné; Selsya Asa, Jarl de la Milice · État non renseigné; Dougal Keane, Capitaine provisoire des Gardiens · État non renseigné; Moradund Marteau-de-Fer, Impérator des Kazhariens · État non renseigné; Mohana Dharitri, Seigneur Sylvestre de la Garde Zéphyr · État non renseigné; Dragoholt Campbell · État non renseigné; Leigli Delnoch · État non renseigné; Amaryelle Chal’di · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t1804 #56559](https://www.lemondededuralas.org/t1804#56559) | Partiel | 16 → 16 | 1 → 1 | — | Nadsuhydr, Calamité de l’eau - forme défensive (PNJ) · Lecture partielle; Styx, Ombre de la Congrégation · État non renseigné; Joker de Styx (PNJ) · État non renseigné; Faustus Fortuna (PNJ - Compagnon de Styx) · État non renseigné; Garzvorgh dit “Kalevala”, Capitaine provisoire des Pirates · État non renseigné; Undvik · État non renseigné; Utop Libert · État non renseigné; Ankou, corbeau invoqué d’Utop {Créature invoquée} · État non renseigné; Selsya Asa, Jarl de la Milice · État non renseigné; Dougal Keane, Capitaine provisoire des Gardiens · État non renseigné; Mohana Dharitri, Seigneur Sylvestre de la Garde Zéphyr · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t1804 #58827](https://www.lemondededuralas.org/t1804#58827) | Partiel | 14 → 14 | 0 → 0 | — | Nadsuhydr, Calamité de l’eau - forme offensive (PNJ) · État non renseigné; Styx, Ombre de la Congrégation · État non renseigné; Joker de Styx (PNJ) · État non renseigné; Faustus Fortuna (PNJ - Compagnon de Styx) · État non renseigné; Garzvorgh dit “Kalevala”, Capitaine provisoire des Pirates · État non renseigné; Undvik · État non renseigné; Utop Libert · État non renseigné; Ankou, corbeau invoqué d’Utop {Créature invoquée} · État non renseigné; Mohana Dharitri, Seigneur Sylvestre de la Garde Zéphyr · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t1978 #62148](https://www.lemondededuralas.org/t1978#62148) | Partiel | 6 → 6 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2039 #62820](https://www.lemondededuralas.org/t2039#62820) | Partiel | 7 → 7 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2039 #63078](https://www.lemondededuralas.org/t2039#63078) | Partiel | 7 → 7 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2039 #65739](https://www.lemondededuralas.org/t2039#65739) | Partiel | 8 → 8 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2039 #67167](https://www.lemondededuralas.org/t2039#67167) | Partiel | 7 → 7 | 0 → 0 | — | Reine Dartique · État non renseigné; Dartique B · État non renseigné; Dartique C · État non renseigné; Dartique D · État non renseigné; Dartique E · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t2356 #68530](https://www.lemondededuralas.org/t2356#68530) | Partiel | 6 → 6 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2479 #72236](https://www.lemondededuralas.org/t2479#72236) | Partiel | 2 → 2 | 2 → 2 | — | Khàli · Lecture partielle; Equinoxe · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2536 #75989](https://www.lemondededuralas.org/t2536#75989) | Partiel | 4 → 4 | 1 → 1 | — | Thauthaudarmafur · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2536 #76004](https://www.lemondededuralas.org/t2536#76004) | Partiel | 7 → 7 | 1 → 1 | — | Thauthaudarmafur · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2652 #76253](https://www.lemondededuralas.org/t2652#76253) | Partiel | 2 → 2 | 2 → 2 | — | Olórin Calen · Lecture partielle; Garràn · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2663 #76382](https://www.lemondededuralas.org/t2663#76382) | Partiel | 5 → 5 | 1 → 1 | — | Thauthaudarmafur · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2663 #76904](https://www.lemondededuralas.org/t2663#76904) | Partiel | 2 → 2 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2680 #77949](https://www.lemondededuralas.org/t2680#77949) | Partiel | 2 → 2 | 1 → 1 | — | Jûken'Maw · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2692 #77099](https://www.lemondededuralas.org/t2692#77099) | Partiel | 2 → 2 | 1 → 1 | — | Lexshia · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2692 #77977](https://www.lemondededuralas.org/t2692#77977) | Partiel | 2 → 2 | 1 → 1 | — | Lexshia · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t2695 #77160](https://www.lemondededuralas.org/t2695#77160) | Partiel | 12 → 12 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2695 #77879](https://www.lemondededuralas.org/t2695#77879) | Partiel | 10 → 10 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t2722 #77999](https://www.lemondededuralas.org/t2722#77999) | Partiel | 2 → 2 | 1 → 1 | — | Garràn · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t3562 #99127](https://www.lemondededuralas.org/t3562#99127) | Partiel | 5 → 5 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t3760 #103614](https://www.lemondededuralas.org/t3760#103614) | Partiel | 2 → 2 | 1 → 1 | — | Rowtag · Lecture partielle |
| [t3763 #103547](https://www.lemondededuralas.org/t3763#103547) | Partiel | 2 → 2 | 0 → 0 | health-only-other | Eldariàn · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t3763 #103616](https://www.lemondededuralas.org/t3763#103616) | Partiel | 2 → 2 | 0 → 0 | health-only-other | Eldariàn · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t3777 #103733](https://www.lemondededuralas.org/t3777#103733) | Partiel | 2 → 2 | 1 → 1 | — | Ehawee · Lecture partielle |
| [t3781 #103886](https://www.lemondededuralas.org/t3781#103886) | Partiel | 2 → 2 | 2 → 2 | — | Ehawee · Lecture partielle; Arkos · Lecture partielle |
| [t3786 #103940](https://www.lemondededuralas.org/t3786#103940) | Partiel | 2 → 2 | 1 → 1 | — | Ehawee · Lecture partielle |
| [t3786 #105358](https://www.lemondededuralas.org/t3786#105358) | Partiel | 2 → 2 | 1 → 1 | — | Lexshia · État non renseigné; Ehawee · Lecture partielle |
| [t3868 #106431](https://www.lemondededuralas.org/t3868#106431) | Partiel | 5 → 5 | 1 → 1 | health-only-other, triplet-other | Hélène · Lecture partielle; Lecture des archives · Tour partiellement converti; Roi des lames (Thauthau) · Fiche non convertie; Sournoiserie A (Thauthau) · Fiche non convertie |
| [t3941 #107751](https://www.lemondededuralas.org/t3941#107751) | Partiel | 9 → 9 | 4 → 4 | — | Azriel · Lecture partielle; Sous-fifre A · Lecture partielle; Linea · Lecture partielle; Sous-fifre 1 · Lecture partielle; Holy · État non renseigné |
| [t3941 #107887](https://www.lemondededuralas.org/t3941#107887) | Partiel | 11 → 11 | 6 → 6 | — | Azriel · Lecture partielle; Sous-fifre A · Lecture partielle; Sous-fifre B · Lecture partielle; Sous-fifre C · Lecture partielle; Linea · Lecture partielle; Sous-fifre 1 · Lecture partielle; Holy · État non renseigné |
| [t4103 #112478](https://www.lemondededuralas.org/t4103#112478) | Partiel | 11 → 11 | 1 → 1 | health-only-other, nested | Spinosaure · Lecture partielle; Lecture des archives · Tour partiellement converti; Holy · Fiche non convertie; Lune (compagnon) · Fiche non convertie; Renard · Fiche non convertie |
| [t4103 #114871](https://www.lemondededuralas.org/t4103#114871) | Partiel | 11 → 11 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Mi 1 · Fiche non convertie; Mini-Mi A · Fiche non convertie |
| [t4103 #116023](https://www.lemondededuralas.org/t4103#116023) | Partiel | 10 → 10 | 0 → 0 | health-only-other, triplet-other | Lecture des archives · Tour partiellement converti; Mi 1 · Fiche non convertie; Mi 2 · Fiche non convertie; Mi 3 · Fiche non convertie; Mini-Mi A · Fiche non convertie; Mini-Mi B · Fiche non convertie; Mini-Mi C · Fiche non convertie |
| [t4154 #111790](https://www.lemondededuralas.org/t4154#111790) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Ziggy Zolero · Fiche non convertie |
| [t4154 #111834](https://www.lemondededuralas.org/t4154#111834) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Ziggy Zolero · Fiche non convertie |
| [t4156 #114707](https://www.lemondededuralas.org/t4156#114707) | Partiel | 5 → 5 | 0 → 0 | nested | Saigo · Fiche non convertie; Hélène (Compagnon de Thauthaudarmafur) · Fiche non convertie |
| [t4212 #114988](https://www.lemondededuralas.org/t4212#114988) | Partiel | 4 → 4 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Axe · Fiche non convertie |
| [t4248 #113330](https://www.lemondededuralas.org/t4248#113330) | Partiel | 4 → 4 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti; Thauthaudarmafur · Fiche non convertie; Sournoiserie A (Thauthau) · Fiche non convertie |
| [t4410 #119052](https://www.lemondededuralas.org/t4410#119052) | Partiel | 5 → 5 | 0 → 0 | health-only-other | Image rémanente · État non renseigné; Lecture des archives · Tour partiellement converti |
| [t4451 #117850](https://www.lemondededuralas.org/t4451#117850) | Partiel | 2 → 2 | 1 → 1 | — | Lashgob · Lecture partielle |
| [t4626 #124391](https://www.lemondededuralas.org/t4626#124391) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Sslozmek Hann · Fiche non convertie |
| [t4823 #126095](https://www.lemondededuralas.org/t4823#126095) | Partiel | 2 → 2 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Dame de fer · Fiche non convertie |
| [t4823 #127138](https://www.lemondededuralas.org/t4823#127138) | Partiel | 3 → 3 | 0 → 0 | nested | Le Garde-Puits PAS CONTENT · Fiche non convertie |
| [t4840 #124496](https://www.lemondededuralas.org/t4840#124496) | Partiel | 38 → 38 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t4840 #134092](https://www.lemondededuralas.org/t4840#134092) | Partiel | 14 → 14 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t4875 #125027](https://www.lemondededuralas.org/t4875#125027) | Partiel | 2 → 2 | 0 → 0 | other | Lecture des archives · Tour partiellement converti |
| [t4884 #125095](https://www.lemondededuralas.org/t4884#125095) | Partiel | 1 → 1 | 0 → 0 | nested | Suriu Lerne · Fiche non convertie |
| [t5142 #129574](https://www.lemondededuralas.org/t5142#129574) | Partiel | 2 → 2 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Alyena Ombrenuit · Fiche non convertie |
| [t5201 #129766](https://www.lemondededuralas.org/t5201#129766) | Partiel | 6 → 6 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t5201 #130208](https://www.lemondededuralas.org/t5201#130208) | Partiel | 6 → 6 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t5201 #133576](https://www.lemondededuralas.org/t5201#133576) | Partiel | 5 → 5 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t5201 #134068](https://www.lemondededuralas.org/t5201#134068) | Partiel | 6 → 6 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t5465 #134198](https://www.lemondededuralas.org/t5465#134198) | Partiel | 3 → 3 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Renard sournois 4 · Fiche non convertie; Renard sournois 5 · Fiche non convertie; Renard sournois 6 · Fiche non convertie; Hibours adulte 1 · Fiche non convertie; Hibours adulte 2 · Fiche non convertie; Jeune hibours 1 · Fiche non convertie |
| [t5468 #133779](https://www.lemondededuralas.org/t5468#133779) | Partiel | 9 → 9 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Manydh · Fiche non convertie; Triple reine dartique A · Fiche non convertie |
| [t5468 #133889](https://www.lemondededuralas.org/t5468#133889) | Partiel | 9 → 9 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Manydh · Fiche non convertie |
| [t5468 #133988](https://www.lemondededuralas.org/t5468#133988) | Partiel | 9 → 9 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Manydh · Fiche non convertie |
| [t5502 #134263](https://www.lemondededuralas.org/t5502#134263) | Partiel | 3 → 3 | 0 → 0 | — | Lecture des archives · Tour partiellement converti |
| [t5545 #134932](https://www.lemondededuralas.org/t5545#134932) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Melhyndil · Fiche non convertie |
| [t5578 #135401](https://www.lemondededuralas.org/t5578#135401) | Partiel | 4 → 4 | 1 → 1 | — | Poupée 1 · Lecture partielle; Lecture des archives · Tour partiellement converti |
| [t5582 #135439](https://www.lemondededuralas.org/t5582#135439) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Chtonyak · Fiche non convertie; invoc 1 · Fiche non convertie; invoc 2 · Fiche non convertie |
| [t5664 #137693](https://www.lemondededuralas.org/t5664#137693) | Partiel | 2 → 2 | 1 → 1 | — | Ashaisha · État non renseigné; Alba · Lecture partielle |
| [t5666 #137766](https://www.lemondededuralas.org/t5666#137766) | Partiel | 3 → 3 | 0 → 0 | nested | Lecture des archives · Tour partiellement converti |
| [t5666 #137768](https://www.lemondededuralas.org/t5666#137768) | Partiel | 3 → 3 | 0 → 0 | nested | Lecture des archives · Tour partiellement converti |
| [t5666 #137771](https://www.lemondededuralas.org/t5666#137771) | Partiel | 3 → 3 | 0 → 0 | nested | Lecture des archives · Tour partiellement converti |
| [t5673 #137798](https://www.lemondededuralas.org/t5673#137798) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Varnas · Fiche non convertie |
| [t5676 #137850](https://www.lemondededuralas.org/t5676#137850) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Varnas · Fiche non convertie |
| [t5709 #138684](https://www.lemondededuralas.org/t5709#138684) | Partiel | 10 → 10 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Lune · Fiche non convertie; Chauve Souris · Fiche non convertie; Duggueur 1 · Fiche non convertie |
| [t5709 #139195](https://www.lemondededuralas.org/t5709#139195) | Partiel | 8 → 8 | 0 → 0 | health-only-other, nested, triplet-other | Lecture des archives · Tour partiellement converti; Lune · Fiche non convertie; Chauve Souris · Fiche non convertie |
| [t5718 #138493](https://www.lemondededuralas.org/t5718#138493) | Partiel | 5 → 5 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Melhyndil · Fiche non convertie |
| [t5748 #140394](https://www.lemondededuralas.org/t5748#140394) | Partiel | 3 → 3 | 0 → 0 | mirage | Lecture des archives · Tour partiellement converti |
| [t5886 #141872](https://www.lemondededuralas.org/t5886#141872) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Brachiosaure · Fiche non convertie; Flambeur · Fiche non convertie; Bison · Fiche non convertie |
| [t6154 #146819](https://www.lemondededuralas.org/t6154#146819) | Partiel | 2 → 2 | 0 → 0 | nested | Gig'gal Nam'kal · Fiche non convertie |
| [t6215 #147983](https://www.lemondededuralas.org/t6215#147983) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Khàli · Fiche non convertie |
| [t6215 #147986](https://www.lemondededuralas.org/t6215#147986) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Khàli · Fiche non convertie |
| [t6228 #148178](https://www.lemondededuralas.org/t6228#148178) | Partiel | 1 → 1 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Milena · Fiche non convertie; Tapis Volant · Fiche non convertie; Aeden · Fiche non convertie; Abigaël · Fiche non convertie |
| [t6228 #148193](https://www.lemondededuralas.org/t6228#148193) | Partiel | 3 → 3 | 0 → 0 | nested | Aeden · Fiche non convertie; Abigaël · Fiche non convertie |
| [t6240 #148548](https://www.lemondededuralas.org/t6240#148548) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Nymeris · Fiche non convertie |
| [t6241 #148551](https://www.lemondededuralas.org/t6241#148551) | Partiel | 2 → 2 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Esprit Elfique · Fiche non convertie |
| [t6457 #151665](https://www.lemondededuralas.org/t6457#151665) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Vakarn · Fiche non convertie |
| [t6541 #153308](https://www.lemondededuralas.org/t6541#153308) | Partiel | 4 → 4 | 1 → 1 | — | Gig'Gal Nam'Kal · État non renseigné; Zu'kun Gal · État non renseigné; Eldariàn · Lecture partielle |
| [t6541 #153311](https://www.lemondededuralas.org/t6541#153311) | Partiel | 4 → 4 | 1 → 1 | — | Gig'Gal Nam'Kal · État non renseigné; Eldariàn · Lecture partielle |
| [t6581 #154067](https://www.lemondededuralas.org/t6581#154067) | Partiel | 2 → 2 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Constantïn · Fiche non convertie |
| [t6892 #159762](https://www.lemondededuralas.org/t6892#159762) | Partiel | 7 → 7 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Poupée 2 · Fiche non convertie; Poupée 3 · Fiche non convertie |
| [t6901 #159244](https://www.lemondededuralas.org/t6901#159244) | Partiel | 3 → 3 | 0 → 0 | health-only-other, nested | Lecture des archives · Tour partiellement converti; Milena · Fiche non convertie; Tapis Volant · Fiche non convertie |
| [t6901 #159321](https://www.lemondededuralas.org/t6901#159321) | Partiel | 2 → 2 | 0 → 0 | health-only-other, nested | Lecture des archives · Tour partiellement converti; Milena · Fiche non convertie |
| [t6944 #160297](https://www.lemondededuralas.org/t6944#160297) | Partiel | 1 → 1 | 0 → 0 | health-only-other, triplet-other | Lecture des archives · Tour partiellement converti; Sysilscesth · Fiche non convertie |
| [t6979 #160692](https://www.lemondededuralas.org/t6979#160692) | Partiel | 3 → 3 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Lyllith Von Driss · Fiche non convertie; Chaton démoniaque · Fiche non convertie |
| [t6979 #161169](https://www.lemondededuralas.org/t6979#161169) | Partiel | 3 → 3 | 0 → 0 | nested, triplet-other | Lecture des archives · Tour partiellement converti; Carmina Von Darken · Fiche non convertie; Poupée affreuse · Fiche non convertie; Lyllith Von Driss · Fiche non convertie; Chaton démoniaque · Fiche non convertie |
| [t7009 #161276](https://www.lemondededuralas.org/t7009#161276) | Partiel | 2 → 2 | 1 → 1 | — | Asmodeum · Lecture partielle |
| [t7036 #161762](https://www.lemondededuralas.org/t7036#161762) | Partiel | 2 → 2 | 1 → 1 | — | Holith · Lecture partielle |
| [t7038 #161766](https://www.lemondededuralas.org/t7038#161766) | Partiel | 2 → 2 | 1 → 1 | — | Holith · Lecture partielle |
| [t7038 #162007](https://www.lemondededuralas.org/t7038#162007) | Partiel | 2 → 2 | 1 → 1 | — | Holith · Lecture partielle |
| [t7038 #162165](https://www.lemondededuralas.org/t7038#162165) | Partiel | 2 → 2 | 1 → 1 | — | Holith · Lecture partielle |
| [t7062 #162173](https://www.lemondededuralas.org/t7062#162173) | Partiel | 2 → 2 | 1 → 1 | — | Holith · Lecture partielle |
| [t7090 #163314](https://www.lemondededuralas.org/t7090#163314) | Partiel | 2 → 2 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t7199 #164643](https://www.lemondededuralas.org/t7199#164643) | Partiel | 5 → 5 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Manegarm ailé · Fiche non convertie |
| [t7207 #164452](https://www.lemondededuralas.org/t7207#164452) | Partiel | 1 → 1 | 0 → 0 | triplet-other | Lecture des archives · Tour partiellement converti; Rossignol · Fiche non convertie |
| [t7209 #164380](https://www.lemondededuralas.org/t7209#164380) | Partiel | 3 → 3 | 0 → 0 | health-only-other | Lecture des archives · Tour partiellement converti |
| [t7209 #164454](https://www.lemondededuralas.org/t7209#164454) | Partiel | 2 → 2 | 0 → 0 | health-only-other, nested | Lecture des archives · Tour partiellement converti; Loup de givre · Fiche non convertie |
| [t3710 #102879](https://www.lemondededuralas.org/t3710#102879) | Résolu | 7 → 7 | 2 → 0 | — | Azriel · État non renseigné; Technophile raté · État non renseigné; Dame Robot · État non renseigné |
| [t3710 #103267](https://www.lemondededuralas.org/t3710#103267) | Résolu | 11 → 11 | 2 → 0 | — | Azriel · État non renseigné; Technophile raté · État non renseigné; Dame Robot · État non renseigné |
| [t3751 #103398](https://www.lemondededuralas.org/t3751#103398) | Résolu | 7 → 7 | 1 → 0 | — | Holy · État non renseigné |
| [t3757 #103406](https://www.lemondededuralas.org/t3757#103406) | Résolu | 2 → 2 | 1 → 0 | — | Khàli · État non renseigné |
| [t3757 #103536](https://www.lemondededuralas.org/t3757#103536) | Résolu | 2 → 2 | 1 → 0 | — | Khàli · État non renseigné |
| [t3764 #103548](https://www.lemondededuralas.org/t3764#103548) | Résolu | 3 → 3 | 1 → 0 | — | Neivin · État non renseigné |
| [t3764 #103934](https://www.lemondededuralas.org/t3764#103934) | Résolu | 3 → 3 | 1 → 0 | — | Neivin · État non renseigné |
| [t3765 #103573](https://www.lemondededuralas.org/t3765#103573) | Résolu | 1 → 2 | 0 → 0 | triplet-other | Lonann · État non renseigné |
| [t3765 #104316](https://www.lemondededuralas.org/t3765#104316) | Résolu | 1 → 2 | 0 → 0 | triplet-other | Lonann · État non renseigné |
| [t3773 #103669](https://www.lemondededuralas.org/t3773#103669) | Résolu | 3 → 3 | 1 → 0 | — | Greil · État non renseigné |
| [t3773 #103742](https://www.lemondededuralas.org/t3773#103742) | Résolu | 3 → 3 | 1 → 0 | — | Greil · État non renseigné |
| [t3773 #103872](https://www.lemondededuralas.org/t3773#103872) | Résolu | 3 → 3 | 1 → 0 | — | Greil · État non renseigné |
| [t3789 #104151](https://www.lemondededuralas.org/t3789#104151) | Résolu | 2 → 2 | 1 → 0 | — | Lilith · État non renseigné |
| [t3789 #104256](https://www.lemondededuralas.org/t3789#104256) | Résolu | 2 → 2 | 1 → 0 | — | Lilith · État non renseigné |
| [t3808 #104550](https://www.lemondededuralas.org/t3808#104550) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t3808 #105396](https://www.lemondededuralas.org/t3808#105396) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t3808 #106057](https://www.lemondededuralas.org/t3808#106057) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t3887 #107696](https://www.lemondededuralas.org/t3887#107696) | Résolu | 12 → 12 | 1 → 0 | — | Doebroksh · État non renseigné; Neivin · État non renseigné; Holy · État non renseigné; Sous-fifre 1 · État non renseigné; Esprit de la forêt 1 · État non renseigné; Sous-fifre A · État non renseigné; Esprit de la forêt A · État non renseigné |
| [t3887 #108780](https://www.lemondededuralas.org/t3887#108780) | Résolu | 16 → 16 | 1 → 0 | — | Doebroksh · État non renseigné; Neivin · État non renseigné; Holy · État non renseigné; Sous-fifre 1 · État non renseigné; Sous-fifre 2 · État non renseigné; Sous-fifre 3 · État non renseigné; Esprit de la forêt 1 · État non renseigné; Sous-fifre A · État non renseigné; Sous-fifre B · État non renseigné; Sous-fifre C · État non renseigné; Esprit de la forêt A · État non renseigné |
| [t3903 #106971](https://www.lemondededuralas.org/t3903#106971) | Résolu | 2 → 2 | 2 → 0 | — | Neivin · État non renseigné; Cylicia Condoris · État non renseigné |
| [t3903 #107154](https://www.lemondededuralas.org/t3903#107154) | Résolu | 2 → 2 | 2 → 0 | — | Neivin · État non renseigné; Cylicia Condoris · État non renseigné |
| [t3904 #106972](https://www.lemondededuralas.org/t3904#106972) | Résolu | 2 → 2 | 1 → 0 | — | Neivin · État non renseigné; Orion · État non renseigné |
| [t3988 #111365](https://www.lemondededuralas.org/t3988#111365) | Résolu | 3 → 3 | 1 → 0 | — | Dilon Deraborne · État non renseigné; Sobek E. Grey · État non renseigné |
| [t3988 #111474](https://www.lemondededuralas.org/t3988#111474) | Résolu | 3 → 3 | 1 → 0 | — | Dilon Deraborne · État non renseigné; Sobek E. Grey · État non renseigné |
| [t3988 #115416](https://www.lemondededuralas.org/t3988#115416) | Résolu | 3 → 3 | 1 → 0 | — | Dilon Deraborne · État non renseigné; Sobek E. Grey · État non renseigné |
| [t3988 #118018](https://www.lemondededuralas.org/t3988#118018) | Résolu | 5 → 6 | 0 → 0 | — | Sobek E. Grey · État non renseigné; Dilon Deraborne · État non renseigné; Chauve-souris · État non renseigné; Rédempteur d'homme-bête · État non renseigné; Vampire Originel · État non renseigné |
| [t3988 #118206](https://www.lemondededuralas.org/t3988#118206) | Résolu | 4 → 6 | 1 → 0 | health-only-other | Sobek E. Grey · État non renseigné; Dilon Deraborne · État non renseigné; Chauve-souris · État non renseigné; Rédempteur d'homme-bête · État non renseigné; Vampire Originel · État non renseigné |
| [t4811 #124981](https://www.lemondededuralas.org/t4811#124981) | Résolu | 5 → 5 | 1 → 0 | — | Sslozmek Hann · État non renseigné; Jeune Ent ensorcelé · État non renseigné; Ent ancestral · État non renseigné |
| [t4811 #125386](https://www.lemondededuralas.org/t4811#125386) | Résolu | 5 → 5 | 1 → 0 | — | Sslozmek Hann · État non renseigné; Jeune Ent ensorcelé · État non renseigné; Ent ancestral · État non renseigné |
| [t4850 #125229](https://www.lemondededuralas.org/t4850#125229) | Résolu | 3 → 4 | 0 → 0 | colored-stat-note | — |
| [t4850 #127670](https://www.lemondededuralas.org/t4850#127670) | Résolu | 4 → 5 | 0 → 0 | colored-stat-note | — |
| [t4882 #125093](https://www.lemondededuralas.org/t4882#125093) | Résolu | 2 → 4 | 0 → 0 | nested, triplet-other | — |
| [t4882 #125608](https://www.lemondededuralas.org/t4882#125608) | Résolu | 2 → 5 | 0 → 0 | nested, triplet-other | — |
| [t5443 #133312](https://www.lemondededuralas.org/t5443#133312) | Résolu | 3 → 5 | 0 → 0 | nested | — |
| [t5443 #134375](https://www.lemondededuralas.org/t5443#134375) | Résolu | 3 → 5 | 0 → 0 | nested | — |
| [t5443 #138377](https://www.lemondededuralas.org/t5443#138377) | Résolu | 4 → 6 | 0 → 0 | nested | — |
| [t5443 #142302](https://www.lemondededuralas.org/t5443#142302) | Résolu | 4 → 6 | 0 → 0 | nested | — |
| [t5443 #155964](https://www.lemondededuralas.org/t5443#155964) | Résolu | 5 → 7 | 0 → 0 | nested | — |
| [t5552 #135046](https://www.lemondededuralas.org/t5552#135046) | Résolu | 2 → 4 | 0 → 0 | nested, triplet-other | Melhyndil · État non renseigné |
| [t5552 #135105](https://www.lemondededuralas.org/t5552#135105) | Résolu | 4 → 6 | 0 → 0 | nested, triplet-other | Melhyndil · État non renseigné |
| [t5670 #137743](https://www.lemondededuralas.org/t5670#137743) | Résolu | 2 → 2 | 1 → 0 | — | — |
| [t5670 #138026](https://www.lemondededuralas.org/t5670#138026) | Résolu | 2 → 2 | 1 → 0 | — | — |
| [t5849 #140831](https://www.lemondededuralas.org/t5849#140831) | Résolu | 2 → 2 | 1 → 0 | — | Lexshia · État non renseigné |
| [t5849 #140834](https://www.lemondededuralas.org/t5849#140834) | Résolu | 2 → 2 | 1 → 0 | — | Lexshia · État non renseigné |
| [t6782 #157260](https://www.lemondededuralas.org/t6782#157260) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t6782 #157598](https://www.lemondededuralas.org/t6782#157598) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t6782 #157628](https://www.lemondededuralas.org/t6782#157628) | Résolu | 1 → 2 | 0 → 0 | triplet-other | — |
| [t7100 #162843](https://www.lemondededuralas.org/t7100#162843) | Résolu | 2 → 3 | 0 → 0 | triplet-other | — |
| [t7100 #163288](https://www.lemondededuralas.org/t7100#163288) | Résolu | 2 → 3 | 0 → 0 | triplet-other | — |
| [t7100 #164129](https://www.lemondededuralas.org/t7100#164129) | Résolu | 2 → 3 | 0 → 0 | triplet-other | — |
