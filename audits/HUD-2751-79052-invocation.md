# HUD-2751-79052 · Démon invoqué et démon sauvage : résolution contextuelle
[Retour au suivi](../SUIVI.md) · AUD-029

## Observation
8 cartes [t2751 #79052](https://www.lemondededuralas.org/t2751-pnj-eldarian-contre-olorin#79052), #79063, #80664 ; t2681 #76911/#77113/#77953 et t2661 #76360/#76897. La capacité Abyssal d'Eldariàn annonce l'invocation d'un démon qui disparaît s'il est KO. La fiche suivante nommée « Démon de glace » est un strong sans classe, triplet 1000/600/350. Le HUD utilise le portrait bestiaire demon-de-glace.webp via la résolution générique, alors que le rôle attesté est invocation. À l'inverse, [t2449 #71151](https://www.lemondededuralas.org/t2449-pnjjuken-eldarian#71151) et trois tours suivants nomment « Démon des glaces {Créature invoquée} », sans portrait.

## Distinction
La source prouve le rôle, pas l'identité visuelle indépendante : ne pas déclarer d'office le portrait de la même espèce incorrect, mais ne pas le généraliser à une invocation sans image validée. Le registre de test ajoute l'identité explicite t2449 sans src, 4 occurrences reconnues, aucun changement visuel ou numérique. Le Démon de glace sauvage garde sa résolution existante. Ne pas faire d'alias global du nom nu vers cette invocation.

## Correction
Codex/develop, proposition à rapprocher du [Renard d'AUD-023](HUD-4182-112007.md). Distinguer classification/attribution du portrait : si propriétaire et rôle sont explicitement établis, traiter les huit comme invocation. Si aucune image valide n'est définie pour cette invocation, ne rien afficher, et si l'image de l'espèce est volontairement réutilisée le faire explicitement. Les formes génériques sans preuve de propriétaire restent inchangées. Tester sauvage, accompagnant explicite et homonymie. Pas de correction ni publication.

## Corroboration AUD-030
[t2186 #65668](https://www.lemondededuralas.org/t2186-pnj-shakti-eldarian#65668) : neuf occurrences historiques désormais documentées. En ligne et sur copie, Télépathie précise explicitement « Invoque un Démon de glace - Disparaît si l'Abyssal est K.O » puis le Démon de glace 1000/600/350 porte le portrait de bestiaire. Voir [lecture silencieuse des quatre capacités d'Eldariàn](HUD-2186-65668.md). Le rôle d'invocation est certain, la pertinence artistique du portrait de l'espèce reste à valider séparément. Ne pas créer un alias global.
