# Dùralas · HUD de combat V2.6

Le HUD lit les fiches dans les messages de combat. Les arbitres gardent le HTML habituel. Le navigateur associe le nom à son portrait et applique la présentation au moment de la lecture. Aucun CSS supplémentaire à mettre dans les messages.

## Les adresses à distinguer

GitHub Pages publie le contenu de la branche [gh-pages](https://github.com/Delta-Delete/duralascombat/tree/gh-pages). Une modification enregistrée uniquement sur `main` reste en attente de transfert vers `gh-pages`.

| Destination | Usage |
| --- | --- |
| [Dépôt GitHub](https://github.com/Delta-Delete/duralascombat) | Gérer les fichiers et leurs versions |
| [Site du HUD](https://delta-delete.github.io/duralascombat/) | Comparer un message de démonstration et son rendu |
| [Installation](https://delta-delete.github.io/duralascombat/installation/) | Copier le script Forumactif et préparer les changements de diffusion |
| [Atelier des portraits](https://delta-delete.github.io/duralascombat/editeur/) | Cadrer les images et exporter un registre |
| [Configuration](https://delta-delete.github.io/duralascombat/config.json) | Vérifier le mode de diffusion publié |

Le fichier autonome Duralas-Installation-V2.6.html fonctionne également hors ligne. Les boutons de génération et de téléchargement préparent les fichiers sur ton appareil. Ils n’envoient rien à GitHub ou à Forumactif.

## Avant la première installation

1. Le site est déjà publié à la racine de `gh-pages`. Pour le reconstruire à partir de l’archive, conserver la structure du dossier `duralascombat/`. Les dossiers de développement peuvent rester en local.
2. Dans l’outil d’installation, conserver l’adresse préremplie tant que le site est hébergé au même endroit.
3. Ouvrir la démonstration et alterner entre **Message original** et **HUD**. Vérifier que les huit portraits s’ouvrent dans l’atelier. L’adresse de configuration doit afficher un JSON dont le mode initial est `essai`.
4. Vérifier qui peut modifier le dépôt. Le JavaScript hébergé sera exécuté dans les pages du forum. Réserver les droits d’écriture aux personnes de confiance et conserver une possibilité de couper le script depuis Forumactif. Les pages, les portraits et les données de ce dépôt public sont accessibles à tous. Ne jamais y déposer d’identifiants.

## Intervention unique de l’administration

Dans **Panneau d’administration → Modules → HTML & Javascript → Gestion des codes Javascript**, vérifier que la gestion est active. Créer un script intitulé « Dùralas · HUD de combat ».

- Choisir uniquement **Sur les sujets**.
- Choisir les catégories de lecteurs auxquelles le forum souhaite donner accès à terme. Forumactif distingue les administrateurs, les modérateurs, les membres et les invités. Une catégorie décochée nécessitera l’intervention de l’administration pour être ajoutée.
- Copier le JavaScript brut de l’outil d’installation. Le fichier `forumactif.js` contient ce même code pour l’adresse par défaut. L’installer une seule fois, sans balises HTML et sans ajouter de CSS. Éviter de garder un ancien pilote actif en parallèle.
- Valider, puis comparer le [duel d’origine](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et [ce même duel avec le paramètre d’essai](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan?hud=essai). Sans installation sur le forum, les deux adresses gardent le rendu habituel.

Le lanceur intégré au forum consulte la configuration avant de charger le moteur. En mode essai, le lien permet aux lecteurs déjà autorisés de prévisualiser le HUD. Ce paramètre ne protège aucune donnée privée. Pour restreindre strictement le test au staff, utiliser les autorisations du forum et prévoir de les élargir plus tard.

## Travail du staff

Dans l’outil d’installation, charger le [config.json publié](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) avant de modifier la liste. Télécharger le nouveau fichier et remplacer celui de la branche `gh-pages`. Attendre la mise à jour du site puis recharger le sujet.

| Mode | Comportement |
| --- | --- |
| `essai` | Lien avec `?hud=essai` sur les dix sujets choisis au départ |
| `sujets` | Affichage automatique dans les sujets listés |
| `forum` | Détection automatique sur les sujets, avec les exclusions conservées |
| `off` | Arrêt du chargement du moteur aux prochaines ouvertures |

Pour retrouver ponctuellement l’affichage d’origine, ajouter `?hud=off` à l’adresse d’un sujet. Si un paramètre existe déjà, ajouter `&hud=off` avant le fragment qui commence par #. Pour une coupure indépendante du site, l’admin peut désactiver le lanceur dans Forumactif. Une page déjà ouverte doit être rechargée.

Le script préserve les signatures, les citations, les extraits de code, les fiches de profil et les messages dépourvus de contexte de combat. Il ne recalcule une vitesse d’équipe que si la valeur est explicitement `auto` et que la somme est déterminable. Une valeur chiffrée publiée reste prioritaire. La vitesse avec les classes `anti-bonus`, `anti-malus` ou `all` conserve sa valeur.

## Mettre à jour un portrait

L’atelier en ligne commence par la copie locale du navigateur si elle existe. À défaut, il lit le registre du site. **Recharger le site** remplace la copie locale après confirmation. Avant une nouvelle série de retouches, sauvegarder son travail puis récupérer la dernière version pour éviter d’écraser les changements d’un autre MJ.

1. Ouvrir le portrait, déplacer la cible, vérifier les rendus avec 0, 4 et 12 capacités, puis enregistrer.
2. Conserver une **sauvegarde JSON** pour reprendre le travail dans l’éditeur.
3. Dans **Exporter**, choisir le paquet pour le forum. Publier le contenu extrait, avec `data/portraits.json` et les images de `art/`. Les liens HTTPS externes restent des liens.
4. Incrémenter la révision dans `config.json` quand des fichiers sont remplacés, par exemple de `2.6.0` à `2.6.1`. Publier la révision en même temps que les fichiers ou en dernier.

L’éditeur ne donne pas de droits GitHub. Pour l’afficher dans un sujet réservé au staff, utiliser l’iframe facultative fournie par l’outil d’installation si le forum autorise ce HTML. Un lien direct convient aussi. La publication en un clic depuis l’atelier reste une évolution ultérieure.

## Dépannage et sources

Si le HUD ne s’affiche pas, vérifier le mode, le numéro du sujet, le paramètre d’essai, les autorisations et l’absence de second script. Le site doit être accessible en HTTPS et permettre les lectures depuis le domaine du forum. Si les fichiers essentiels ne chargent pas, le message conserve sa présentation d’origine. Un portrait absent laisse la fiche sans illustration. La feuille de style doit conserver son commentaire final `/* duralas-hud:2.6 */`.

Depuis la racine de l’archive complète, avec Python 3 et Node.js 22, les commandes suivantes reconstruisent la distribution et vérifient son fonctionnement sans publier.

```sh
python diffusion/build.py
node diffusion/test-moteur.mjs
node diffusion/test-installation.mjs
node diffusion/test-site.mjs
```

Références techniques — [Gestion des codes JavaScript Forumactif](https://forum.forumactif.com/t311791-gestion-des-codes-javascript), [désactivation d’un script](https://forum.forumactif.com/t412553-mise-a-jour-forumactif-evolution-de-notre-gestion-des-codes-javascript), [configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [gestion des scripts tiers](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html).

Les illustrations de Vahresh et Dilon viennent des travaux antérieurs du projet. Les autres portraits proviennent du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et du [bestiaire de Dùralas](https://www.lemondededuralas.org/t556-bestiaire-de-duralas). La présentation reprend le [style de combat de Smilodon](https://github.com/Delta-Delete/Smilodon/blob/main/Combat/FdC.css).
