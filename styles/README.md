# Styles du HUD

Onze feuilles de ce dossier composent [hud.css](../hud.css). La [feuille du diagnostic](diagnostic.css) reste autonome et se charge uniquement à l’ouverture du panneau, même quand aucune fiche n’est affichée. L’[assembleur](../scripts/styles.mjs) maintient un ordre explicite pour conserver la cascade. Pour ajouter une feuille, l’inscrire dans `order`. Une feuille oubliée est signalée à la construction.

Utiliser une adresse de la forme `url("../assets/vitesse.png")`. Les pictogrammes et la police du [dossier assets](../assets/) sont intégrés dans la feuille finale. Le décor de Vahresh reste séparé. Sa référence contient une empreinte de son contenu, stable après une simple publication de portraits. Une feuille liée le résout depuis le site du HUD. Le [pilote du forum](../src/core/pilote.js) transforme le chemin en adresse absolue avant d’injecter la feuille.

Dans [statistiques.css](statistiques.css), chaque pictogramme de statistique est déclaré une seule fois sur les pseudo-éléments des fiches, des boucliers, de la légende et, pour la vitesse, des équipes. Garder les sélecteurs groupés pour éviter de répéter les données dans la feuille ou de faire hériter leur longue adresse à tous les descendants via une variable CSS.

Après une retouche, exécuter `npm run build` puis `npm run check`. Conserver les sources, les ressources et la feuille produite dans le même commit. Contrôler une carte avec Vahresh, une sans lui et un échec de chargement du décor. Le reste de la carte doit rester lisible dans les trois cas.
