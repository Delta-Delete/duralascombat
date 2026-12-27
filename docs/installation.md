# Installer et dépanner le HUD

[Guides](README.md) · [Outil d’installation](https://delta-delete.github.io/duralascombat/installation/) · [Procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md)

**Le mode général est configuré.** Dès que le lanceur V2.6 est installé dans Forumactif, les lecteurs autorisés voient automatiquement les combats reconnus dans tous les sujets, hors sections exclues. Les dix sujets restent en mémoire pour un éventuel retour au mode d’essai. L’administration peut désactiver le seul script « Dùralas · HUD de combat » pour revenir à la présentation d’origine au prochain rechargement.

Dans l’archive décompressée, ouvrir `duralascombat/installation/index.html` pour retrouver le script et préparer une configuration, même hors ligne. Les boutons de génération et de téléchargement préparent les fichiers sur ton appareil. Ils n’envoient rien à GitHub ou à Forumactif.

## Avant la première installation

1. Le site est publié à la racine de `gh-pages`. Vérifier l’adresse et la configuration effectivement servies.
2. Dans l’outil d’installation, conserver l’adresse préremplie tant que le site est hébergé au même endroit. Depuis la 5.11, le modèle propose la version du moteur à l’ouverture et après **Réglages initiaux**. **Charger la configuration publiée avant tout export** pour reprendre le mode, les sujets et la révision exacte des derniers portraits.
3. Ouvrir la démonstration et alterner entre **Message original** et **HUD**. Vérifier le rendu avec et sans portrait. Le [fichier de configuration publié](https://delta-delete.github.io/duralascombat/config.json) doit indiquer `"mode": "forum"` pour une diffusion générale.
4. Vérifier qui peut modifier le dépôt. Le JavaScript hébergé sera exécuté dans les pages du forum. Réserver les droits d’écriture aux personnes de confiance et conserver une possibilité de couper le script depuis Forumactif. Les pages, les portraits et les données de ce dépôt public sont accessibles à tous. Ne jamais y déposer d’identifiants.

## Intervention unique de l’administration

Dans **Panneau d’administration → Modules → HTML & Javascript → Gestion des codes Javascript**, vérifier que la gestion est active. Créer un script intitulé « Dùralas · HUD de combat ».

- Choisir uniquement **Sur les sujets**.
- Choisir les catégories de lecteurs auxquelles le forum souhaite donner accès à terme. Forumactif distingue les administrateurs, les modérateurs, les membres et les invités. Une catégorie décochée nécessitera l’intervention de l’administration pour être ajoutée.
- Copier le JavaScript brut de l’outil d’installation. Le fichier `forumactif.js` contient ce même code pour l’adresse par défaut. L’installer une seule fois, sans balises HTML et sans ajouter de CSS. Éviter de garder un ancien pilote actif en parallèle.
- Valider, puis comparer le [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan#159929) et [le même duel sans HUD](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan?hud=off#159929). Sans installation sur le forum, les deux adresses gardent le rendu habituel.

Le lanceur V2.6 reste inchangé. Il consulte la configuration et charge le filtre `hud.js` si le sujet est autorisé. Le filtre vérifie la page et charge `moteur.js` uniquement en présence d’indices. Ces deux scripts doivent être servis sous la même racine et avec la même révision. Pour un aperçu personnalisé utilisant `data-simulateur`, charger directement `moteur.js`. Actualiser les outils déjà ouverts après la mise à jour. En mode essai, le lien permet aux lecteurs déjà autorisés de prévisualiser le HUD. Ce paramètre ne protège aucune donnée privée. Pour restreindre strictement le test au staff, utiliser les autorisations du forum et prévoir de les élargir plus tard.

## Travail du staff

Dans l’outil d’installation, charger le [config.json publié](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) avant de modifier la liste. Vérifier la révision, le mode et les sujets du fichier téléchargé. Confier sa diffusion à la personne chargée de la publication afin de conserver les branches synchronisées.

| Mode | Comportement |
| --- | --- |
| `essai` | Lien avec `?hud=essai` sur les dix sujets choisis au départ |
| `sujets` | Affichage automatique dans les sujets listés |
| `forum` | Détection automatique sur les sujets, avec les exclusions conservées |
| `off` | Arrêt du chargement du moteur aux prochaines ouvertures |

Pour retrouver ponctuellement l’affichage d’origine, ajouter `?hud=off` à l’adresse d’un sujet. Si un paramètre existe déjà, ajouter `&hud=off` avant le fragment qui commence par #. Pour une coupure indépendante du site, l’admin peut désactiver le lanceur dans Forumactif. Une page déjà ouverte doit être rechargée.

Le script préserve les signatures, les citations, les extraits de code, les fiches de profil et les messages dépourvus de contexte de combat. Il ne recalcule une vitesse d’équipe que si la valeur est explicitement `auto` et que la somme est déterminable. Une valeur chiffrée publiée reste prioritaire. La vitesse avec les classes `anti-bonus`, `anti-malus` ou `all` conserve sa valeur.

## Vérifier la candidate en session membre

Pour essayer une révision de `develop` avant sa publication, utiliser un clone de confiance, Node.js 24 et Google Chrome installé. Depuis la racine du clone, lancer les deux commandes suivantes.

```sh
npm ci --ignore-scripts
npm run apercu:forum
```

La commande ouvre le duel d’Holith dans un profil temporaire distinct. Se connecter directement sur Dùralas et rouvrir le duel **dans le même onglet**. Le forum reste en ligne. Les actions habituelles comme poster une réponse auraient leur effet réel. Une consultation suffit.

Le [script de test](../scripts/apercu-forum.mjs) laisse le lanceur du forum en place. Dans cet onglet seulement, il sert la configuration du clone, le filtre, le moteur, la feuille de style, la feuille facultative du diagnostic, le registre et le décor de Vahresh. Les portraits individuels, le thème et les autres scripts viennent du site habituel. Le terminal affiche la révision et les fichiers substitués. Si la révision attendue et les cinq premiers fichiers ne s’affichent pas sur le duel, le contrôle est incomplet.

- Ajouter `?hud=diagnostic` à l’adresse d’un sujet de combat. Vérifier la feuille du panneau, le bouton **Voir** et la fermeture. Comparer les fiches avec celles du même sujet sans le paramètre.
- Vérifier les six cartes, les deux bandeaux, les quatre portraits et la légende du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan). Vérifier que les commandes du membre fonctionnent toujours.
- Ouvrir un sujet ordinaire, puis une fiche de statistiques. Vérifier les exclusions et les signatures.
- Recharger le duel avec `?hud=off`. Le message d’origine doit rester visible et aucun moteur ne doit être chargé.

Fermer l’onglet pour terminer. Aucune connexion au forum n’est nécessaire pour la suite automatique. La dépendance `playwright-core` reste sur la machine de développement. Pour utiliser un autre exécutable Chromium, renseigner `CHROME_BIN` avec son chemin.

## Dépannage et sources

Si le HUD ne s’affiche pas, vérifier le mode, le numéro du sujet, le paramètre d’essai, les autorisations et l’absence de second script. Le site doit être accessible en HTTPS et permettre les lectures depuis le domaine du forum. Si les fichiers essentiels ne chargent pas, le message conserve sa présentation d’origine. Un portrait absent laisse la fiche sans illustration. La feuille de style doit conserver son commentaire final `/* duralas-hud:2.6 */`.

Pour le moteur du dépôt, suivre le [guide des sources](../src/README.md). Utiliser `npm run build` puis `npm run check` avec Node.js 24.

Références techniques — [Gestion des codes JavaScript Forumactif](https://forum.forumactif.com/t311791-gestion-des-codes-javascript), [désactivation d’un script](https://forum.forumactif.com/t412553-mise-a-jour-forumactif-evolution-de-notre-gestion-des-codes-javascript), [configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [gestion des scripts tiers](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html).
