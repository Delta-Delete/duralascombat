# HUD 5.38 · Six reprises de combats

Les lecteurs s’appliquent aux messages publiés à partir du 1er janvier 2024. Le lanceur du forum et le catalogue de portraits restent inchangés.

## Résultats attendus sur les 51 tours publics

| Situation | Tours | Fiches | Vérifications |
| --- | ---: | ---: | --- |
| [Homme-requin](../../tests/archives/rayures-538.test.mjs) | 4 | 16 | Le nom et les valeurs 800/400/400 restent barrés. Le Renfort imblocable reste lisible. Le K.O. exige le récit explicite du deuxième tour sur la page. |
| [Dame Ara et Urua](../../tests/archives/mirages-534.test.mjs) | 3 | 25 | L’Avatar et le triplet suivant délimitent le Mirage. La vitalité reste à 1 000, 1 000 puis « K.O ». Le double n’acquiert ni portrait ni autres statistiques. |
| [Talos et Magnum Lycanum](../../tests/archives/triplets-en-puce.test.mjs) | 2 | 8 | Les triplets sortent des puces qui les englobent. Vérifier les 14 et 15 effets, l’icône de blessure, le compagnon et les vitesses d’équipe. |
| [Antre de la Liche](../../tests/archives/antre-liche.test.mjs) | 3 | 32 | Les rôles, la furtivité, le butin et les 41, 42 et 45 effets restent visibles. La Fée conserve ses statistiques et une alerte « Balise invalide ». Le texte absent ne peut pas être restitué. |
| [Ruche](../../tests/archives/rayures-538.test.mjs) | 1 | 24 | L’insigne BOSS, le nom et le « O » barrés de la Reine restent affichés. Aucun K.O. pour elle. Les deux Mimics à zéro sont vaincus. Vérifier les 38 effets et les vitesses publiées de 5 789 et 300. |
| [Manoir et Cauchemar en Taverne](../../tests/archives/manoir.test.mjs) | 38 | 297 | Les 32 tours du Manoir gardent 64 vitesses de groupe. Les règles de dés restent des notes. Le butin et les malus restent hors des capacités. Les six tours de la Taverne conservent 60 puces dont les huit capacités volées. |

## Limites de la reprise

Le [registre](../../src/legacy/adresses.js) borne 49 reprises à leur sujet et à leur message. Les deux fins de puce suivent une structure vérifiée avant tout déplacement. Chaque lecteur contrôle également la forme du texte. Les tests comparent la deuxième lecture et les nœuds restaurés à la source.

Pour les deux tours réservés du même dossier, les tests emploient des exemples fictifs avec dégâts à paliers et rayure collective. Après publication, comparer en session membre les deux originaux avec le mode `?hud=off`. Vérifier onze triplets et neuf effets par tour, les totaux écrits et le retrait à PV positifs. Conserver les données réservées hors du dépôt.
