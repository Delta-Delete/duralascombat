# Styles du HUD

Les onze feuilles de ce dossier sont les sources de [hud.css](../hud.css). L’[assembleur](../scripts/styles.mjs) maintient un ordre explicite pour conserver la cascade. Pour ajouter une feuille, l’inscrire dans `order`. Une feuille oubliée est signalée à la construction.

Utiliser une adresse de la forme `url("../assets/vitesse.png")`. Les pictogrammes et la police du [dossier assets](../assets/) sont intégrés dans la feuille finale. Le décor de Vahresh reste séparé. Sa référence contient une empreinte de son contenu, stable après une simple publication de portraits. Une feuille liée le résout depuis le site du HUD. Le [pilote du forum](../src/core/pilote.js) transforme le chemin en adresse absolue avant d’injecter la feuille.

Après une retouche, exécuter `npm run build` puis `npm run check`. Conserver les sources, les ressources et la feuille produite dans le même commit. Contrôler une carte avec Vahresh, une sans lui et un échec de chargement du décor. Le reste de la carte doit rester lisible dans les trois cas.
