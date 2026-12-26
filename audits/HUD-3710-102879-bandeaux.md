# HUD-3710-102879 · Totaux manuels d'équipe aux libellés historiques

[Suivi](../SUIVI.md) · 5.22 live, 5.24 7e5a52da.
- [t3710 #102879](https://www.lemondededuralas.org/t3710-#102879) et [#103267](https://www.lemondededuralas.org/t3710-#103267) : source `Vitesse de l'équipe technologique :` 1792 puis 2212 ; `Vitesse de ÉQUIPE_B :` 987 puis 1087. Les 7/11 cartes existent, mais aucun bandeau HUD. Les totaux restent lisibles au format natif.
- [t3941 #107751](https://www.lemondededuralas.org/t3941-#107751) et #107887 : `Vitesse d'Azriel & Co : 3201` reste natif.

Vérification diagnostique sur copies : remplacer uniquement les libellés par « Vitesse de l’équipe : » donne deux bandeaux dans chaque tour t3710, un dans chaque t3941 ; 6 bandeaux retrouvés, cartes/valeurs intactes. Double rendu et restauration exacts. La variante « Vitesse de l'équipe d'Azriel & Co » n'est pas reconnue. 
Proposition : reconnaître les formes ancrées de libellé et leurs valeurs écrites uniquement dans un contexte de groupe attesté, conserver le nom complet et la casse d'origine dans le bandeau. Jamais recalculer la somme quand la source porte un nombre. Préserver les doublons d'invocations réels : trois Sous-fifres A et trois Robots sournois au T2 de t3710 sont des combattants séparés. Ne pas les fusionner. Tests négatifs : phrase de récit, titre d'équipement, vitesse d'un individu. Codex/develop.