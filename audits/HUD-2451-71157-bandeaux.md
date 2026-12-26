# HUD-2451-71157 · Totaux de vitesse colorés conservés en texte natif
[Retour au suivi](../SUIVI.md) · AUD-029

## Observation
52 lignes historiques de vitesse d'équipe sur les 50 sujets p850 restent en texte natif en 5.22/5.24, visibles et non perdues (aucun bandeau HUD dans l'échantillon). Ex. [t2451 #71157](https://www.lemondededuralas.org/t2451-duelgarran-uma#71157) : Vitesse du joueur 531 et 1, stats Garràn 531 et Uma -64 ; [t2453 #71159](https://www.lemondededuralas.org/t2453-pnjuma-g-l-a-d-i-a-t-o-r#71159) : 1 et 400. [t2449 #71151](https://www.lemondededuralas.org/t2449-pnjjuken-eldarian#71151) et trois tours suivants : Vitesse du joueur 567 et Vitesse du groupe 2165. t2692 #77099/#77977, Vitesse de la première Darrö, Vitesse cumulée de l'équipe Lexshia.

## Diagnostic
Extrait synthétique : Vitesse du joueur : <font color="orange">1</font>. Sur copies, normaliser libellé et valeur en strong.vitesse, puis essayer wrapper em.vitesse-equipe avec texte et chiffre originaire : aucun bandeau émis sur les témoins. Le lecteur couleurs conserve volontairement les résumés originaux (src/legacy/couleurs.js), distinct du décorateur moderne. Les valeurs 1 et -64 ne doivent pas être forcées à coïncider.

## Proposition
Amélioration facultative et non bloquante : réutiliser le décorateur des totaux écrits pour les anciens formats colorés, seulement dans des bornes d'équipe attestées. Ne pas réinterpréter un total en auto, ne pas adapter les stats, maintenir séparation et textes exacts. Si non reconnu, le conserver natif. Aucun correctif affirmé.