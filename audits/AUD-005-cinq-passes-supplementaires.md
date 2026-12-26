# AUD-005 · Cinq nouvelles passes, contrôle approfondi et extension du corpus

[Suivi](../SUIVI.md) · [Mesures](AUD-005-verification.json) · [AUD-004](AUD-004-cinq-passes.md)

Périmètre : 1 465 messages du corpus précédent rejoués, plus 100 sujets publics supplémentaires d'Archives de l'arène, sur cinq fenêtres différentes. Base exacte 4.21 locale non publiée SHA-256 `bd28503c265f12b671bbb3362ab43661160eebc24448161ddac59a1b130bb0a7`, version 4.20 en production au début. Le lecteur n'est pas modifié ; aucune publication. Stàralas exclu.

## Passe 6 — Attribution des capacités et des malus

7 526 candidats de LI natives de propriétaire délimité, 6 552 comparaisons d'attribution réalisées. Deux soupçons d'attribution (Lyllith → Poupée, Melhyndil → Cléo) sont expliqués par deux capacités textuellement identiques dans la source : leurs propriétaires distincts doivent rester distincts. Aucune mauvaise attribution confirmée par ce test ; 15 autres correspondances multiples restent ambiguës.

En revanche, **73 capacités natives sous « Capacités spéciales » dans 31 tours** restent visibles hors de leur carte et sans alerte partielle : [dossier complet](HUD-6977-160653-aud005.md). Ce sont des omissions de présentation, pas du texte supprimé. Les 36 autres lignes dans 30 tours relèvent d'une rubrique explicitement distincte [Malus](HUD-6258-149079-aud005.md) : à conserver distincte, pas à convertir en capacités du joueur.

## Passe 7 — Idempotence, restauration et limites des cartes

1 465 messages : un deuxième appel au lecteur ne change ni le nombre de cartes ni le DOM rendu ; 1 465 restaurations exactes. Sur 184 cas supplémentaires (tours partiels + échantillon déterministe), restauration puis nouveau rendu identique. Le seul conteneur personnalisé modifié est Kli-Cti t5925 #155802, anomalie déjà transmise par AUD-004 ; ne pas présenter comme nouvelle.

## Passe 8 — Doublons

[32 groupes d'homonymes dans 27 messages](AUD-005-doublons.md) contrôlés. Les répétitions existent dans la source ; aucun doublon introduit établi. Ne pas supprimer les invocations distinctes, clones ni deux états successifs du même combattant.

## Passe 9 — Déclenchement et hors périmètre

Trois tours Cerf royal t5751 ont une porte d'entrée fausse lorsque les messages sont isolés, mais **la page complète** déclenche bien le lecteur : trois contrôles conformes, pas un bug live établi. Dans les 144 nouvelles pages : 1 971 instances de messages ne remplissant pas le filtre indépendant de combat, aucune convertie. Aucun nouveau HUD dans les zones protégées, aucune restauration échouée.

Les cinq demandes de combat et deux citations protégées suivantes restent volontairement natives :
| Message | Motif |
|---|---|
| [t3397 #95840](https://www.lemondededuralas.org/t3397-duelgarran-equinoxe#95840) | Citation protégée |
| [t172 #58923](https://www.lemondededuralas.org/t172p475-proposition-de-combat#58923) | Proposition de combat sans preuve de tour |
| [t172 #82536](https://www.lemondededuralas.org/t172p775-proposition-de-combat#82536) | Proposition de combat sans preuve de tour |
| [t172 #57036](https://www.lemondededuralas.org/t172p450-proposition-de-combat#57036) | Proposition de combat sans preuve de tour |
| [t3398 #96303](https://www.lemondededuralas.org/t3398-duelneivin-zayn#96303) | Citation protégée |
| [t172 #52459](https://www.lemondededuralas.org/t172p375-proposition-de-combat#52459) | Proposition de combat sans preuve de tour |
| [t172 #52965](https://www.lemondededuralas.org/t172p375-proposition-de-combat#52965) | Proposition de combat sans preuve de tour |

## Passe 10 — 100 nouveaux sujets

144 pages publiques récupérées sur 144 demandées (f229p200: 21, f229p400: 21, f229p550: 20, f229p600: 23, f229p750: 59). 2 197 instances de messages examinées ; les rappels/pagination peuvent répéter le premier message, donc dédoublonnage par identifiant. **221 messages candidats uniques, 192 convertis et 611 cartes**. Parmi eux 64 partiels (dont 3 préparations de combat dans Proposition de combat), 29 sans HUD dont 7 exclusions (ci-dessus) et 22 candidats de combat sans HUD, dont un rappel ancien.

### Cas sans HUD : 22 messages / 11 sujets
- [[DUEL]Saigo - Greil — 1 message(s)](HUD-3363-95158-aud005.md)
- [[PNJ]Ehawee - Mercenaire Skarnien — 1 message(s)](HUD-3365-95160-aud005.md)
- [[PNJ]Greil - Khàli — 1 message(s)](HUD-3366-95163-aud005.md)
- [[DUEL]Neivin - Zayn — 1 message(s)](HUD-3398-97186-aud005.md)
- [[PNJ]Greil - Mercenaire Rabclaw — 1 message(s)](HUD-3399-95697-aud005.md)
- [[Combat contre PNJ] Ziggy Zolero CONTRE Khàli — 1 message(s)](HUD-4022-109649-aud005.md)
- [[Duel] Ziggy Zolero CONTRE Urua — 2 message(s)](HUD-4023-109112-aud005.md)
- [[Duel] Holy CONTRE Urua — 7 message(s)](HUD-4025-109114-aud005.md)
- [[Duel] Dame Ara vs Rowtag — 3 message(s)](HUD-4333-115187-aud005.md)
- [[PNJ] G.L.A.D.I.A.T.O.R vs Aeden — 1 message(s)](HUD-4364-116049-aud005.md)
- [[AUTO-DUEL] K'illa vs GLADIATOR [FINIII] — 3 message(s)](HUD-5302-130925-aud005.md)

### Autres : 64 partiels
[Rapport complet, groupé par sujet](AUD-005-nouvelles-archives-partielles.md), avec alertes, cartes et candidats natifs. Aucune preuve que les 64 correspondent tous à des cartes manquantes : plusieurs concernent des effets anciens, Image rémanente et des listes de decks.

## Relais

Prioriser 22 messages sans HUD, 73 capacités hors fiche et nouveaux partiels, aux côtés des lots 001/002/004. Les lignes Malus, répétitions source et exclusions ne sont pas des erreurs mécaniques à corriger. Aucune modification des branches de production, du moteur ou de la fiche existante.
