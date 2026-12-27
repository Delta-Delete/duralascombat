# Dùralas · Suivi actif

[Consigne pour I.D.A.](coordination/IDA.md) · [Nouveau signalement](signalements/MODELE.md) · [Historique](coordination/HISTORIQUE.md) · [Production](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) · [Écart avec develop](https://github.com/Delta-Delete/duralascombat/compare/main...develop)

**Périmètre** — Maintenir les combats actifs et les messages publiés à partir du **1er janvier 2024 inclus**. Avant cette date, préserver les conversions fiables et le texte d’origine des tours incomplets. Ne jamais dater un message d’après son numéro, le profil ou la date de création du sujet.

**Production 5.31** · [Version diffusée le 27 décembre 2026](https://github.com/Delta-Delete/duralascombat/commit/16dc1688fa28f506ae0b572dc54052aec1ef15e2) · [Contrôles publics de SOC-019](coordination/HISTORIQUE.md)

**Candidate [5.32 sur develop](https://github.com/Delta-Delete/duralascombat/commit/c4940f9c03a95c59e478df62ba23f3ceb2a6bf59)** · [Bilan du lot](https://github.com/Delta-Delete/duralascombat/blob/c4940f9c03a95c59e478df62ba23f3ceb2a6bf59/docs/versions/PHASE532.md) · [Vérification GitHub réussie](https://github.com/Delta-Delete/duralascombat/actions/runs/52077839205)

Le blocage Chromium de Holith est corrigé sur cette révision. Le constat P0 d’I.D.A. à 08 h 54 concerne la première candidate `2347187`, qui reproduisait l’exception. La production sert toujours la 5.31.

Comparaison des trois versions sur 52 pages publiques à sept largeurs. Sur 910 messages distincts, 26 changent lors de la première passe et 26 lors de la deuxième. Les 858 autres gardent le même rendu, y compris les 374 publiés avant 2024. Sur cet échantillon, la 5.32 passe de 838 à 950 fiches par rapport à la 5.31. Double lecture et restauration des nœuds vérifiées. Les 2 789 tests passent, ainsi que 29 scénarios Chromium à neuf largeurs et le chargement de 727 portraits. Une série complémentaire de 520 essais Chromium, dont 512 avec un élément retiré, ne révèle aucune exception ni altération à la restauration. Les trois lots d’archives conservent leurs empreintes sur 1 887 messages. Hors de cet échantillon de 52 pages, [les deux écarts d’Eyara](audits/HUD-3519-99164.md#deuxième-passe-du-27-décembre-2026) ont été revérifiés sur les cinq tours du duel. Le rendu des quatre tours de t5158 reste inchangé et ses deux dossiers restent ouverts. Les 180 variantes fictives de SOC-017 conservent leur comportement, sans permettre de conclure sur les deux tours réservés. La validation en session membre reste à faire après publication.

## À vérifier en session membre

| Référence | État | Qui | Prochaine action |
| --- | --- | --- | --- |
| SOC-017 | À vérifier | I.D.A. / Codex | Sur la 5.31, [deux tours réservés à K.O. partiel](audits/AUD-017-cycle-1800-v522.md#contrôle-du-27-décembre-2026) ont été retrouvés en session membre. La source est conservée et la cause reste à isoler. [Deux pistes sur exemples fictifs](audits/AUD-017-cycle-1800-v522.md#contrôle-de-la-candidate-du-27-décembre-2026) à comparer séparément en session membre. D162 à D164 passent les tests fictifs et restent à vérifier sur les témoins réels. |

## Corrections et vérifications

| Cause | Date des messages | État | Prochaine action |
| --- | --- | --- | --- |
| [Holith le déboiseur, blocage Chromium](signalements/HUD-7402-168349.md#deuxième-passe-du-27-décembre-2026) | 14–21 novembre 2026 | À vérifier | Vérifier six tours à six fiches, total 259 et absence d’exception du pilote. |
| [Melhyndil](audits/HUD-5823-140055.md#contrôle-de-la-candidate-du-27-décembre-2026) | 8 novembre 2024 | À vérifier | Trois tours à six cartes. Vérifier le Sceau inactif, les cinq ennemis et les totaux manuels. |
| [Apprivoisement du cerf royal](audits/HUD-6518-152768.md#contrôle-de-la-candidate-du-27-décembre-2026) | 22 au 29 août 2025 | À vérifier | Six tours à quatre fiches. Vérifier le taux de 50 % puis 65 %, les effets et le butin. |
| [Nagas primitifs des cinq régions](audits/HUD-6204-147820-identites.md#contrôle-de-la-candidate-du-27-décembre-2026) | 25 mai au 2 août 2025 | À vérifier | Vérifier sur les 15 tours que chaque sujet reçoit son portrait et conserve le nom Naga Primitif. |
| [Dernière fiche avant le code copiable](signalements/HUD-RESERVE-fin-fiche-code.md#contrôle-de-la-candidate-du-27-décembre-2026) | 2024–2026 | À vérifier | Deux fiches sur le duel fictif. Vérifier le duel réel et le témoin complexe séparément. |
| [Piège de Ma’ui](audits/HUD-6870-160629.md#contrôle-de-la-candidate-du-27-décembre-2026) | 10 mai 2026 | À vérifier | Vérifier le butin hors de la fiche, les deux adversaires et la vitesse 4220. |
| [Bloc barré de Ma’ui](audits/HUD-5486-134097.md#contrôle-de-la-candidate-du-27-décembre-2026) | 29 juillet 2026 | À vérifier | Vérifier le troisième K.O. et les deux Lions distincts. Alerte maintenue sur la fermeture littérale. |
| [Dartiques, groupe barré et noms nus](audits/HUD-5465-134198-aud002.md#deuxième-passe-du-27-décembre-2026) | 30 juin 2025 | À vérifier | Sur six tours, vérifier les 18 retraits avec PV positifs et les 12 K.O. à zéro. |
| [Essaim de Guêpes](audits/HUD-5465-134198-aud002.md#nouveau-témoin--essaim-de-guêpes-19-février-2024-au-15-janvier-2025) | 22 avril 2024 au 15 janvier 2025 | À prendre | Trois tours de t5158. Préserver les trois retraits barrés à 200 PV et distinguer les douze zéros. Maintenir les spoilers et la vitesse publiée. |
| [Aura exaltée à zéro barrée](audits/HUD-4141-113074.md#nouveau-témoin--aura-exaltée-à-zéro-barrée) | 20 novembre 2024 et 15 janvier 2025 | À prendre | Deux fiches Sslozmek récupérables, garder le zéro d’aura barré, la note et les six effets par tour sans faux K.O. |
| [Spectre perdu, rubriques de profil](audits/HUD-3519-99164.md#deuxième-passe-du-27-décembre-2026) | 3 décembre 2025 | À vérifier | Vérifier la dixième fiche, le malus actif d’Eyara et les deux états inconnus. |
| [Pitiponk et le Mirage de Gealbhan](audits/HUD-6870-160629.md#deuxième-passe-du-27-décembre-2026) | 10 juillet 2026 | À vérifier | Vérifier les deux doubles à 1 000 et 925 PV, Danselame et le récit hors carte. |
| [Zev et l’Érudit du centre](audits/HUD-6930-159689.md#deuxième-passe-du-27-décembre-2026) | 3 février 2026 | À vérifier | Vérifier les cinq tours, les notes d’équipement et le PV unique distinct de l’aura. |
| [Swen’jah et Phacochère](audits/HUD-6930-159689.md#nouveaux-témoins-swenjah-et-phacochère) | 7 octobre 2025 et 13 avril 2026 | À prendre | Distinguer les deux lignes, le ciblage et le pendentif barré. Pour Charge, vérifier la description et les deux K.O. |
| [Capture de la Panthère](audits/HUD-6598-154216.md#deuxième-passe-du-27-décembre-2026) | 3 avril 2026 | À vérifier | Vérifier le compteur de capture, les deux mentions Volée et les trois K.O. de la Hyène. |
| [Holith et les Banshees](audits/HUD-7156-163693.md#deuxième-passe-du-27-décembre-2026) | 22–30 septembre 2026 | À vérifier | Vérifier les deux Mirages, la séparation texte et le bandeau adverse à 600. |
| [Holith et le Vautour](audits/HUD-7156-163693.md#nouveau-témoin-vautour-25-juin-2026) | 25 juin 2026 | À prendre | Étudier les séparateurs centrés et le double à zéro sans ligne d’effet. Préserver le compteur de vies. |
| [Rédempteurs – Contre centré](audits/HUD-5127-158091.md#nouveau-témoin-rédempteurs-30-mai-2025) | 30 mai 2025 | À prendre | 12 fiches, 35 effets et trois K.O. récupérables par la borne existante ; conserver le spoiler. |
| [Alpha – classe de capacité avec espace](signalements/HUD-6118-153603.md) | 15 septembre 2025 | À prendre | 15 fiches et 47 vrais effets ; ne pas traiter neuf Butin comme capacités. |

## Décisions réservées aux arbitres

| Dossier | État | Ce qui manque |
| --- | --- | --- |
| [D106](revues/DOSSIERS-527.md#d106) · 22 avril 2024 | Rendu vérifié 5.31 | Vitesse d’Alyena absente au message 133111. Conserver la valeur manquante. |
| [D140](revues/DOSSIERS-527.md#d140) · 28 au 30 mars 2025 | Rendu vérifié 5.31 | Sept effets sans propriétaire explicite dans le groupe d’Édouard. Laisser les effets à leur place. |

**Dernier contrôle I.D.A. : 27 décembre 2026, 08 h 54 (CET).** 45 pages membres Sylfaën/Ouest, 488 occurrences, 30 HUD, 180 cartes et 29 K.O., 97 références d'images, aucun débordement/intrusion/image cassée observé. Trois tours partiels t5158 et un témoin correct ; 76 permutations sur copies et 64 rejeux Chromium (5.31/5.32), double lecture/restauration exactes. Les anciennes capacités à astérisque sont déjà reconnues, leur classe seule ne suffit pas pour compter les effets : vérifier les LI porteurs de data-fdc-state. Les trois tours t5158 passent sur diagnostic de 22 à 39 cartes, 27 à 45 vraies lignes, 0 à 12 K.O. à zéro, mais trois Guêpes positives barrées perdraient leur rayure en T3 : ne pas valider ce rendu tant que l'indication de retrait n'est pas conservée. L'aura zéro barrée cause deux omissions indépendantes. Les six spoilers et les vitesses manuelles restent intacts. Production 5.31, candidate 5.32 toujours en attente de vérification en session membre ; P0 encore ouvert. Aucun travail spécifique aux messages antérieurs à 2024.

## Passer le relais

- I.D.A. vérifie la version servie et les témoins, en priorité les combats actifs puis Sylfaën. Elle complète les fiches par cause. Aucun rapport vide.
- Codex prépare les corrections sur `develop`, les teste et consigne leurs preuves. Après accord, suivre la [procédure de publication](coordination/PUBLICATION.md).
- États successifs — **À prendre → En cours → À vérifier → Validé → Archivé**. Inscrire les décisions **Hors périmètre** dans l’historique. Une correction en attente de vérification membre reste à vérifier.
- Lire la dernière révision de `coordination` avant toute écriture. Conserver les changements concurrents. Aucun contenu privé ni donnée de session sur le dépôt.
