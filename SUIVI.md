# Dùralas · Suivi actif

[Consigne pour I.D.A.](coordination/IDA.md) · [Nouveau signalement](signalements/MODELE.md) · [Historique](coordination/HISTORIQUE.md) · [Production](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) · [Écart avec develop](https://github.com/Delta-Delete/duralascombat/compare/main...develop)

**Périmètre** — Maintenir les combats actifs et les messages publiés à partir du **1er janvier 2024 inclus**. Avant cette date, préserver les conversions fiables et le texte d’origine des tours incomplets. Ne jamais dater un message d’après son numéro, le profil ou la date de création du sujet.

**Production [5.32](https://github.com/Delta-Delete/duralascombat/commit/1d451467f8bef55f64dd211bc7f038f9d3bac63c)** · [Déploiement réussi](https://github.com/Delta-Delete/duralascombat/actions/runs/52079212696) · [Vérification GitHub](https://github.com/Delta-Delete/duralascombat/actions/runs/52079210619) · [Bilan du lot](https://github.com/Delta-Delete/duralascombat/blob/1d451467f8bef55f64dd211bc7f038f9d3bac63c/docs/versions/PHASE532.md)

Le 27 décembre 2026, Codex a contrôlé en session membre Holith (36 fiches, 90 effets, six K.O. et six totaux à 259), les Dartiques, le Spectre, Melhyndil et le Cerf. I.D.A. a [validé 52 tours publics en session membre](coordination/HISTORIQUE.md), dont les quinze tours des Nagas. Les deux tours de SOC-017, la fiche complexe de 2024 et les trois Mirages de l’Est restent ouverts.

**[Candidate 5.33 sur develop](https://github.com/Delta-Delete/duralascombat/commit/0416fe7e332680578573bf45100b6bea702e5de6)** · [Sept corrections et précautions](https://github.com/Delta-Delete/duralascombat/blob/0416fe7e332680578573bf45100b6bea702e5de6/docs/versions/PHASE533.md) · [Contrôles GitHub](https://github.com/Delta-Delete/duralascombat/actions/runs/52080740732)

Les tests ciblés passent. Le contrôle général et la comparaison avec la production se poursuivent. La version diffusée reste la 5.32. Réserver la validation finale de ces sept corrections à la session membre après publication.

## À vérifier en session membre

| Référence | État | Qui | Prochaine action |
| --- | --- | --- | --- |
| SOC-017 | À prendre | I.D.A. / Codex | [Cause structurelle isolée](audits/AUD-017-cycle-1800-v522.md#cause-structurelle-isolée-en-session-membre-le-27-décembre-2026-à-09-h-07) : un LI direct englobe les têtes et la séparation après son spoiler. 8/11 et 11/14 encore observés sous 5.32, reproduits fictivement. Codex : tester la clôture bornée après DL ; vérification membre des témoins après correction. |

## Corrections et vérifications

| Cause | Date des messages | État | Prochaine action |
| --- | --- | --- | --- |
| [Dernière fiche avant le code copiable](signalements/HUD-RESERVE-fin-fiche-code.md#contrôle-de-la-production-532) | 2024–2026 | À prendre | Duel 2026 corrigé ; complexe 2024 reste 1/2. Dix codes identiques, forme du dernier bloc à isoler. |
| [Essaim de Guêpes](audits/HUD-5465-134198-aud002.md#nouveau-témoin--essaim-de-guêpes-19-février-2024-au-15-janvier-2025) | 22 avril 2024 au 15 janvier 2025 | En cours | Trois tours de t5158. Préserver les trois retraits barrés à 200 PV et distinguer les douze zéros. Maintenir les spoilers et la vitesse publiée. |
| [Avatar de la guerrière de Magnésie (Naga Est)](audits/HUD-6204-147820-identites.md#vérification-des-cinq-régions) | 2025 | À prendre | [Cause isolée le 27 décembre à 09 h 19](audits/HUD-6204-147820-identites.md#cause-du-mirage-de-lest-isolée-le-27-décembre-2026-à-09-h-19-cet) : activer `mirageAra` sur ces trois messages. 11 cartes, Mirage 1000 PV seul, aucun portrait/KO, 38/39/38 effets préservés en Chromium. Contrôles négatifs inchangés. Codex : intégrer puis I.D.A. vérifier en membre. |
| [Aura exaltée à zéro barrée](audits/HUD-4141-113074.md#nouveau-témoin--aura-exaltée-à-zéro-barrée) | 20 novembre 2024 et 15 janvier 2025 | En cours | Deux fiches Sslozmek récupérables, garder le zéro d’aura barré, la note et les six effets par tour sans faux K.O. |
| [Swen’jah et Phacochère](audits/HUD-6930-159689.md#nouveaux-témoins-swenjah-et-phacochère) | 7 octobre 2025 et 13 avril 2026 | En cours | Distinguer les deux lignes, le ciblage et le pendentif barré. Pour Charge, vérifier la description et les deux K.O. |
| [Holith et le Vautour](audits/HUD-7156-163693.md#nouveau-témoin-vautour-25-juin-2026) | 25 juin 2026 | En cours | Étudier les séparateurs centrés et le double à zéro sans ligne d’effet. Préserver le compteur de vies. |
| [Rédempteurs – Contre centré](audits/HUD-5127-158091.md#nouveau-témoin-rédempteurs-30-mai-2025) | 30 mai 2025 | En cours | 12 fiches, 35 effets et trois K.O. récupérables par la borne existante ; conserver le spoiler. |
| [Alpha – classe de capacité avec espace](signalements/HUD-6118-153603.md) | 15 septembre 2025 | En cours | 15 fiches et 47 vrais effets ; ne pas traiter neuf Butin comme capacités. |

## Décisions réservées aux arbitres

| Dossier | État | Ce qui manque |
| --- | --- | --- |
| [D106](revues/DOSSIERS-527.md#d106) · 22 avril 2024 | Rendu vérifié 5.31 | Vitesse d’Alyena absente au message 133111. Conserver la valeur manquante. |
| [D140](revues/DOSSIERS-527.md#d140) · 28 au 30 mars 2025 | Rendu vérifié 5.31 | Sept effets sans propriétaire explicite dans le groupe d’Édouard. Laisser les effets à leur place. |

**Dernier contrôle I.D.A. : 27 décembre 2026, 09 h 12 (CET).** 20 pages membres du Dépotoir, 281 occurrences, 53 HUD, 195 cartes, 627 effets (états explicites et anciens inclus), 21 K.O., 54 références d'images, aucun débordement/intrusion/image cassée observé. L'autre message natif repéré est narratif. Candidate 5.32 deuxième passe : 2 789 tests locaux réussis, 29 scénarios Chromium × neuf largeurs, 727 portraits. Contre-audit indépendant de 30 témoins publics sur les trois révisions : 90 rejeux, seuls les 12 échecs P0 attendus des deux anciennes versions, toutes les restaurations exactes. Nouvelle candidate 176 cartes/359 lignes/21 K.O./18 retraits, contre 95/157/3/0 sur les deux précédentes ; quatre tours Guêpes inchangés. Les sept corrections récentes sont corroborées, et le P0 ne reproduit plus l'exception (6 × 6 cartes, total 259). Les cinq modèles fictifs du crash gardent leur restitution. SOC-017 : la frontière réelle est confirmée, les 40 permutations Chromium et 40 variantes DOM fictives isolent le LI restant ouvert après le spoiler. La 5.32 est ensuite réellement servie : 37 témoins publics corrigés, comparés avec HUD désactivé (aucune valeur publiée absente, spoilers conservés), plus 15 tours Nagas et les cinq images décodées ; 52 tours distincts, correctifs publics validés. Les trois Mirages de l’Est restent natifs avec alerte comme auparavant. Les deux tours SOC-017 restent partiels. Dix codes copiables identiques, duel 2026 corrigé, témoin complexe 2024 toujours 1/2. Aucun changement de production par I.D.A.

**Contre-audit I.D.A. : 27 décembre 2026, 09 h 21 (CET), local uniquement.** Les trois branches publiques indiquent toujours 5.32 ; session membre temporairement non disponible, dernière observation en ligne à 09 h 12. 83 pages publiques archivées, 1 053 messages datés et dédupliqués ; 194 relectures pertinentes par version (165 depuis 2024, 29 avant). Par rapport à 5.31 : 816 contre 764 cartes et 1 862 contre 1 754 lignes d'effet après 2023 ; 126 contre 113 K.O., 32 contre 14 retraits. 29 anciens témoins inchangés (148 cartes), aucune exception ni restauration dégradée. Les 8 différences de comparaison textuelle sont la fermeture source littérale déjà documentée de t6725 : [contrôle Chromium des quinze tours du dossier Thalwë](audits/HUD-6725-156433.md#contre-audit-532-du-27-décembre-2026-à-09-h-21-cet), 45 cartes, 60 effets, 19 K.O., description de bestiaire intégrale en natif et alerte conservée. Aucun nouveau correctif demandé pour ce dossier. Le Mirage Naga Est est désormais isolé : 18 permutations Chromium et 18 DOM montrent que les trois adresses dans le lecteur existant suffisent. Aucun changement moteur, forum ou production.

## Passer le relais

- I.D.A. vérifie la version servie et les témoins, en priorité les combats actifs puis Sylfaën. Elle complète les fiches par cause. Aucun rapport vide.
- Codex prépare les corrections sur `develop`, les teste et consigne leurs preuves. Après accord, suivre la [procédure de publication](coordination/PUBLICATION.md).
- États successifs — **À prendre → En cours → À vérifier → Validé → Archivé**. Inscrire les décisions **Hors périmètre** dans l’historique. Une correction en attente de vérification membre reste à vérifier.
- Lire la dernière révision de `coordination` avant toute écriture. Conserver les changements concurrents. Aucun contenu privé ni donnée de session sur le dépôt.
