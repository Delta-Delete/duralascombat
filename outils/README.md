# Sources de l’éditeur et de la maintenance

Les pages publiques [editeur/index.html](../editeur/index.html) et [maintenance/index.html](../maintenance/index.html) conservent leurs adresses. L’assemblage remet le style, le JavaScript et les données de secours directement dans chaque page. Le navigateur n’a aucune requête supplémentaire à faire, y compris lorsqu’il utilise le relevé de secours.

## Où intervenir

| Besoin | Sources |
| --- | --- |
| Modifier l’interface | [Gabarit de l’éditeur](editeur/index.html.in), [style de l’éditeur](editeur/style.css), [gabarit de maintenance](maintenance/index.html.in), [style de maintenance](maintenance/style.css) |
| Lire, valider ou fusionner les fiches | [Registre](editeur/registre.js), [lecture du site](editeur/lecture-site.js), [fusion](editeur/fusion.js), [migration WebP](editeur/migration-webp.js) |
| Conserver le travail local et les cadrages | [Stockage](editeur/stockage.js), [choix et récupération des copies](editeur/atelier/copies.js), [retouches](editeur/retouches.js), [historique](editeur/historique.js) |
| Comparer les portraits | [Profil du forum](editeur/profil-forum.js), [comparaison](editeur/comparaison.js) |
| Exporter ou publier un lot | [ZIP](editeur/export-zip.js), [construction du lot](editeur/lot.js), [relecture](editeur/publication.js), [client GitHub](editeur/github.js), [coffre](editeur/coffre.js) |
| Modifier une interaction de l’éditeur | [État local, bibliothèque, aperçu, cadrage, portraits, transferts et démarrage](editeur/atelier/) |
| Contrôler les différences avec le forum | [Annuaire](maintenance/annuaire.js), [bestiaire](maintenance/bestiaire.js), [affichage et suivi](maintenance/suivi.js) |
| Actualiser les références embarquées | [Tables de l’éditeur](editeur/donnees/) et [relevé de maintenance](maintenance/donnees/releve.json) |

Les références embarquées servent aux aperçus, à la migration des anciennes sauvegardes et au repli. Le [registre publié](../data/portraits.json) reste la référence pour les portraits en service.

## Reconstruire sans publier

1. Modifier les sources dans le dossier de l’outil concerné. Dans chaque gabarit, les emplacements entre doubles accolades indiquent les fichiers à inclure dans l’ordre. Les sept fragments de [l’atelier](editeur/atelier/) partagent la portée privée ouverte dans le gabarit.
2. Enregistrer en UTF-8 avec une fin de ligne LF. Tout nouveau fichier de ce dossier doit être inclus une fois. Le suffixe `:espaces` d’une inclusion JSON conserve l’espacement historique de trois tables. Les URL des scripts et styles du gabarit restent sans numéro de révision.
3. Depuis la racine du dépôt, lancer `npm run build` et examiner les différences. Le [calcul de la révision](../scripts/versions.mjs) suit la configuration du moteur. Une simple retouche de portrait laisse les URL de ces scripts et styles inchangées.
4. Lancer `npm run check`. Enregistrer ensemble les sources et les pages reconstruites. Toute correction apportée directement au HTML produit serait perdue à la prochaine reconstruction.

Pour contrôler uniquement l’assemblage sans réécrire les pages, lancer `node scripts/outils.mjs --check`. Les [tests de reconstruction](../tests/atelier-assemblage.test.mjs) recréent les deux pages dans un dossier temporaire et vérifient les changements de révision, les données embarquées et les erreurs d’inclusion.
