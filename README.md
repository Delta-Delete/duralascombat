# Dùralas · HUD de combat V3

Le HUD lit les fiches dans les messages de combat. Les arbitres gardent le HTML habituel. Le navigateur associe le nom à son portrait et applique la présentation au moment de la lecture. Aucun CSS supplémentaire à mettre dans les messages.

La V3 ajoute **20 portraits de créatures** aux huit portraits existants. L’atelier propose ainsi 28 fiches avec les statistiques et les capacités relevées le 21/12/2026. **Le JavaScript à installer dans Forumactif reste celui de la V2.6.** Si l’administration l’a déjà installé, aucune nouvelle intervention n’est nécessaire. Le mode `essai` et ses dix sujets restent inchangés.

## Les adresses à distinguer

GitHub Pages publie le contenu de la branche [gh-pages](https://github.com/Delta-Delete/duralascombat/tree/gh-pages). Une modification enregistrée uniquement sur `main` reste en attente de transfert vers `gh-pages`.

| Destination | Usage |
| --- | --- |
| [Dépôt GitHub](https://github.com/Delta-Delete/duralascombat) | Gérer les fichiers et leurs versions |
| [Site du HUD](https://delta-delete.github.io/duralascombat/) | Comparer un message de démonstration et son rendu |
| [Installation](https://delta-delete.github.io/duralascombat/installation/) | Copier le script Forumactif et préparer les changements de diffusion |
| [Atelier des portraits](https://delta-delete.github.io/duralascombat/editeur/) | Cadrer les images et exporter un registre |
| [Galerie du bestiaire](https://delta-delete.github.io/duralascombat/bestiaire/) | Examiner les 20 nouvelles créatures et comparer les cadrages |
| [Configuration](https://delta-delete.github.io/duralascombat/config.json) | Vérifier le mode de diffusion publié |

Dans l’archive décompressée, ouvrir `duralascombat/installation/index.html` pour retrouver le script et préparer une configuration, même hors ligne. Les boutons de génération et de téléchargement préparent les fichiers sur ton appareil. Ils n’envoient rien à GitHub ou à Forumactif.

## Vérifier les cadrages avec les fiches du forum

La galerie et l’atelier s’ouvrent en mode **Fiche**. Les données de départ proviennent de `data/fiches.json`, le relevé du 21/12/2026. Les descriptions des capacités y sont résumées. Les liens vers le forum permettent de consulter les textes complets et les valeurs les plus récentes. Dans les vrais combats, le HUD conserve les chiffres, les bonus et les capacités saisis par l’arbitre, même s’ils diffèrent de l’aperçu.

Dans la galerie, rechercher un nom ou un alias, puis essayer **0 et 4** pour voir la même créature sans capacité et avec quatre capacités d’exemple. Les modes **0**, **4** et **12** permettent d’examiner séparément ces hauteurs de fiche. Passer de **Large** à **Mobile** pour contrôler la lisibilité. Revenir à **Fiche** et cliquer sur **Ajuster le portrait** pour ouvrir la bonne entrée dans l’atelier.

Chaque sélection dans l’atelier déclenche la lecture de la fiche publique si elle n’est pas déjà en mémoire. La galerie et l’atelier téléchargent chacun le bestiaire une seule fois à l’ouverture du lot. Dès que la lecture réussit, le texte du forum remplace les résumés et l’heure de consultation s’affiche. Aucun rafraîchissement périodique n’est programmé. Si la lecture échoue, l’aperçu garde les dernières valeurs disponibles.

Pour ajouter un joueur, ouvre **Identité**, choisis **Joueurs** puis renseigne son numéro de profil ou son lien public (par exemple `909` ou `https://www.lemondededuralas.org/u909`). Seul le numéro figure dans le registre exporté. Les quatre joueurs de départ sont déjà associés à leur fiche. Pour une nouvelle créature, choisis **Bestiaire** puis saisis son nom ou un alias tel qu’il apparaît sur le forum. Un nom ambigu demande une vérification manuelle. Seules les fiches publiques au format reconnu sont prises en charge.

Dans l’atelier, trois commandes permettent de choisir les données de l’aperçu.

- **Actualiser** tente de lire la fiche publique du forum. La lecture directe dépend des autorisations du navigateur et du serveur du forum.
- **Coller une fiche** accepte le texte ou le HTML d’une seule fiche. Si la lecture directe échoue, ouvrir la fiche sur le forum puis coller son contenu dans l’atelier.
- **Revenir au relevé** rétablit les données du 21/12/2026 pour le portrait sélectionné.

Les données actualisées ou collées restent temporaires, séparément pour chaque personnage dans l’onglet ouvert. Recharger ou fermer l’onglet les efface. Ces essais ne modifient ni le relevé publié ni les messages du forum.

## Avant la première installation

1. Le site est déjà publié à la racine de `gh-pages`. Pour le reconstruire à partir de l’archive, conserver la structure du dossier `duralascombat/`. Les dossiers de développement peuvent rester en local.
2. Dans l’outil d’installation, conserver l’adresse préremplie tant que le site est hébergé au même endroit.
3. Ouvrir la démonstration et alterner entre **Message original** et **HUD**. Vérifier que le registre initial contient 28 portraits et que la galerie présente les 20 nouvelles créatures. L’adresse de configuration doit afficher un JSON dont le mode initial est `essai`.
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

À l’ouverture, l’atelier complète automatiquement une ancienne sauvegarde locale avec les nouveaux portraits disponibles sur le site. Une sauvegarde de huit portraits reçoit ainsi les 20 nouvelles créatures. Les images, les alias et les cadrages déjà retouchés sont conservés. Si un nom, un alias ou un identifiant entre en conflit avec une autre fiche, l’ajout concerné est écarté pour préserver la copie locale.

Sur un navigateur sans sauvegarde, l’atelier lit directement le registre du site. La commande **Recharger le site** remplace la copie locale après confirmation. Avant de l’utiliser pour récupérer les retouches d’un autre MJ, exporter une sauvegarde JSON de son travail.

1. Ouvrir le portrait, déplacer la cible, vérifier le rendu en mode **Fiche** puis avec 0, 4 et 12 capacités, et enregistrer.
2. Conserver une **sauvegarde JSON** pour reprendre le travail dans l’éditeur.
3. Dans **Exporter**, choisir le paquet pour le forum. Publier le contenu extrait, avec `data/portraits.json` et les images de `art/`. Les liens HTTPS externes restent des liens.
4. Incrémenter la révision dans `config.json` quand des fichiers sont remplacés, par exemple de `3.0.0` à `3.0.1`. Publier la révision en même temps que les fichiers ou en dernier.

L’éditeur ne donne pas de droits GitHub. Pour l’afficher dans un sujet réservé au staff, utiliser l’iframe facultative fournie par l’outil d’installation si le forum autorise ce HTML. Un lien direct convient aussi. La publication en un clic depuis l’atelier reste une évolution ultérieure.

## Dépannage et sources

Si le HUD ne s’affiche pas, vérifier le mode, le numéro du sujet, le paramètre d’essai, les autorisations et l’absence de second script. Le site doit être accessible en HTTPS et permettre les lectures depuis le domaine du forum. Si les fichiers essentiels ne chargent pas, le message conserve sa présentation d’origine. Un portrait absent laisse la fiche sans illustration. La feuille de style doit conserver son commentaire final `/* duralas-hud:2.6 */`.

Dans l’archive complète, le dossier `v3/` contient les sources du premier lot de portraits, le relevé des fiches et les modules de fusion et de lecture des données du forum. Les tests `test-fusion.mjs` et `test-sources.mjs` vérifient notamment la préservation des retouches et la lecture de fiches en texte ou en HTML.

Depuis la racine de l’archive complète, avec Python 3 et Node.js 22, les commandes suivantes reconstruisent la distribution et vérifient son fonctionnement sans publier.

```sh
python diffusion/build.py
node diffusion/test-moteur.mjs
node diffusion/test-installation.mjs
node diffusion/test-site.mjs
node v3/test-fusion.mjs
node v3/test-sources.mjs
```

Références techniques — [Gestion des codes JavaScript Forumactif](https://forum.forumactif.com/t311791-gestion-des-codes-javascript), [désactivation d’un script](https://forum.forumactif.com/t412553-mise-a-jour-forumactif-evolution-de-notre-gestion-des-codes-javascript), [configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [gestion des scripts tiers](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html).

Les illustrations de Vahresh et Dilon viennent des travaux antérieurs du projet. Les autres portraits proviennent du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et du [bestiaire de Dùralas](https://www.lemondededuralas.org/t556-bestiaire-de-duralas). La présentation reprend le [style de combat de Smilodon](https://github.com/Delta-Delete/Smilodon/blob/main/Combat/FdC.css).
