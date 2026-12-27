# HUD-2897-83189 · Mentions de profils exactes mais portraits absents
[Retour au suivi](../SUIVI.md) · AUD-028

## Observation
Sur la 5.22, cartes intitulées @Garràn, @Equinoxe, @Dougal Keane et @Axe, images absentes. Le même défaut existe en 5.24 ; les noms sans @ se résolvent déjà vers les profils et les portraits existants. Liens publics directs sur les titres : @Garràn /u407, @Equinoxe /u388, @Dougal Keane /u9, @Axe /u291. Correspondances confirmées par les auteurs et identifiants des fiches de jeu dans les mêmes topics.

## Reproduction et contrôle
- [t2897 #83189](https://www.lemondededuralas.org/t2897-combat-en-equipe-garran-equinoxe-contre-dougal-thauthaudarmafur#83189) : trois cartes ; #87880 : deux.
- [t3005 #86252](https://www.lemondededuralas.org/t3005-pnjaxe-eldarian#86252), #87290 : Axe.
- [t3075 #87507](https://www.lemondededuralas.org/t3075-pnjgarran-eldarian#87507), #87834, #88337 : Garràn.
Ajout en mémoire des quatre alias exacts au registre, sans modifier la mention HTML : 10 portraits retrouvés sur 7 replays ; aucune différence de statistiques, capacité, légende, total, KO ou structure. 1218 résolutions existantes (identité/source/catégorie) inchangées. t3007 : deux @Equinoxe supplémentaires visibles live mais replays isolés natifs, ne pas compter comme rétablis. t2897 #87978 native sur les deux versions, contient MORT et vitesse maintenue : à isoler lors d'un prochain audit, ne pas changer les calculs sans preuve.

## Correction
Codex/develop. Ajouter les alias exacts ou une résolution de mentiontag via son /u vérifié, garder l'affichage et le lien ; pas de suppression globale du @ dans la prose.
Identités distinctes : Loup préhistorique des montagnes (Ami de Zayn) : 5 occurrences t3167/t3130/t3165, Appel à un ami, l'animal du bestiaire porte un nom similaire mais propriétaire explicite ; proposer identité sans image jusqu'à validation, pas d'alias automatique vers le loup sauvage. Mélaskholés (Invité) et Sobek (voir t2798) à ne pas illustrer sans preuve d'identité physique. Si pertinent, des alias neutres pour les invocations nommées du Maître des Runes et L'Inébranlable (t2662 #76386/#77974) peuvent être testés séparément. Pas de correctif publié.