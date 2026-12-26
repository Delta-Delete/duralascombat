# Ancienne archive de fabrication des ressources

Les indications suivantes concernent uniquement l’archive historique séparée. Les dossiers `diffusion/` et `v3/` de cette archive ne sont pas fournis dans le dépôt. Une reconstruction depuis cette archive peut écraser des corrections récentes.

Dans l’archive complète, le dossier `v3/` contient les données de l’atelier. Le fichier `bestiaire.json` réunit les coordonnées des lots 2 à 9, les liens et les résumés. Pour reconstruire le site, conserver `duralascombat/art/` et `duralascombat/webp/`. La reconstruction réutilise les WebP déjà fournis.

Pour refaire une conversion sous Windows avec PowerShell 7 et libwebp x64, exécuter au besoin `./diffusion/compresser.ps1 -LibWebP 'C:\chemin\libwebp-7.dll' -Ids 'dragon' -Rapport 'mesures.csv'` en adaptant le chemin. Omettre `-Ids` pour traiter tout le bestiaire. L’outil respecte les proportions, limite la largeur selon le zoom et compare la luminance de chaque résultat à celle de sa source à la taille du HUD.

Avec `-Renforts`, le script traite les entrées illustrées de `v3/renforts.json`. Les alias des joueurs sont définis dans `v3/alias.json`. Avec l’option `-Joueurs`, le même outil traite les portraits de `v3/joueurs.json`. Les fiches de référence des joueurs se trouvent dans `v3/fiches-joueurs.json`.

Depuis la racine de l’archive complète, avec Python 3 et Node.js 22, les commandes suivantes reconstruisent la distribution et vérifient son fonctionnement sans publier.

```sh
python diffusion/build.py
node diffusion/test-moteur.mjs
node diffusion/test-installation.mjs
node diffusion/test-site.mjs
node diffusion/test-bestiaire.mjs
node diffusion/test-webp.mjs
node diffusion/test-joueurs.mjs
node diffusion/test-alias.mjs
node diffusion/test-equipes.mjs
node diffusion/test-lecture.mjs
node diffusion/test-simulateur.mjs
node diffusion/test-renforts.mjs
node diffusion/test-duel.mjs
node diffusion/test-archives.mjs
node diffusion/test-lecture-archives.mjs
node diffusion/test-compatibilite.mjs
node diffusion/test-legende.mjs
node diffusion/test-traques.mjs
node diffusion/test-formats.mjs
node diffusion/test-vitesses49.mjs
node diffusion/test-groupes49.mjs
node diffusion/test-mirages49.mjs
node diffusion/test-duels49.mjs
node diffusion/test-listes49.mjs
node diffusion/test-quetes49.mjs
node diffusion/test-butin49.mjs
node diffusion/test-balises.mjs
node diffusion/test-tournois.mjs
node diffusion/test-texte-brut.mjs
node diffusion/test-statistiques.mjs
node diffusion/test-protections.mjs
node diffusion/test-sujets.mjs
node diffusion/test-atelier.mjs
node diffusion/test-annuaire.mjs
node diffusion/test-creatures.mjs
node diffusion/test-maintenance.mjs
node v3/test-historique.mjs
node v3/test-avatar.mjs
node v3/test-retouches.mjs
node v3/test-publication.mjs
node v3/test-github.mjs
node v3/test-coffre.mjs
node diffusion/test-galeries-v4.mjs
node diffusion/test-opacite.mjs
node diffusion/test-opacite-perso.mjs
node v3/test-portrait-opacity.mjs
node v3/test-registre-opacite.mjs
node v3/test-publication-opacite.mjs
node v3/test-fusion.mjs
node v3/test-sources.mjs
```
