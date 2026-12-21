# Dùralas · HUD de combat V3.4

Le HUD lit les fiches dans les messages de combat. Les arbitres gardent le HTML habituel. Le navigateur associe le nom à son portrait et applique la présentation au moment de la lecture. Aucun CSS supplémentaire à mettre dans les messages.

La V3.4 ajoute le [simulateur de combat](https://delta-delete.github.io/duralascombat/simulateur/) et améliore la reconnaissance des noms et des équipes. Le registre conserve **124 personnages joueurs et 212 créatures**. Le relevé du 21/12/2026 couvre les personnages associés à une race et passés sur le forum en 2026, ainsi que les 221 cartes publiques du bestiaire, dont neuf répétitions. **Le JavaScript à installer dans Forumactif reste celui de la V2.6.** Si l’administration l’a déjà installé, aucune nouvelle intervention n’est nécessaire. Le mode `essai` et ses dix sujets restent inchangés.

## Essayer un message d’arbitre

1. Dans le simulateur, choisis un exemple ou colle le HTML d’un seul message dans **Message de l’arbitre**. Le bouton **Effacer** permet de repartir de zéro. **Annuler** rétablit le texte juste après un effacement involontaire.
2. Modifie le texte pour voir le résultat immédiatement. **HUD** et **Original** comparent les deux présentations du message. **Mobile** limite la largeur de la fiche à 390 pixels. Déplie **Détail du combat** pour voir les portraits associés, les K.O. et le calcul des vitesses. **Ajuster** ouvre le portrait dans l’atelier.
3. Récupère le texte saisi avec **Copier le code** avant de fermer l’onglet. La copie contient le texte de la zone de saisie, y compris les éléments neutralisés dans l’aperçu. Vérifie le code avant de l’utiliser sur le forum.

Le simulateur charge le moteur et les portraits publiés. Le texte saisi reste dans l’onglet. Il ne modifie ni le registre ni les messages du forum. Les couleurs sont simulées, les liens et contenus externes du collage sont neutralisés et seuls les formats BBCode courants sont interprétés. Le simulateur accepte jusqu’à 100 000 caractères. Une fiche isolée peut être prévisualisée même si le message n’a pas encore de repère de combat. Un avertissement le précise. Le rendu final dépend aussi des transformations et des réglages de Forumactif.

### Noms et équipes

Les noms et alias exacts sont prioritaires. Une variante d’accent, d’apostrophe ou de tiret doit donner un résultat unique. Les indicateurs tels que `Loup du Nord 2`, `Loup du Nord n° 3`, `[Invocation] Œil volant` ou `Aigle (Familier)` peuvent retrouver une illustration existante. Le nom de l’arbitre reste affiché tel quel. Un nom inconnu ou ambigu conserve sa fiche sans portrait. Un numéro ajouté à un pseudo ne suffit jamais à lui associer le portrait d’un joueur.

Pour demander une somme, écrire par exemple `<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em>` avant les combattants du camp. Séparer deux camps avec `<div class="combat-séparation">Contre</div>`. Les membres explicitement K.O. sont exclus. Un modificateur ambigu ou une limite incertaine suspend le calcul. Un nombre saisi par l’arbitre reste inchangé, même si le simulateur signale un écart. Cet outil contrôle l’affichage et les sommes simples. Il ne résout pas les effets des capacités.

## Les portraits en combat

Les 123 portraits de joueurs optimisés pèsent **2,30 Mo au total**, avec moins de 80 Ko par image. Le portrait de Vahresh reste inchangé. Les 212 illustrations du bestiaire pèsent 9,64 Mo. Une page de combat demande uniquement les images des combattants reconnus. Le navigateur peut différer le chargement des portraits éloignés de l’écran. Le gain varie donc selon la page et le cache du navigateur.

Les originaux restent dans [art/](https://github.com/Delta-Delete/duralascombat/tree/main/art). Chaque WebP reprend le nom de fichier de son original avec l’extension `.webp`. Pour retrouver un original, chercher cet identifiant dans `art/`. Le cadrage, le zoom et les autres réglages restent dans `data/portraits.json`. Les fichiers de diffusion ne contiennent aucun recadrage définitif.

## Les adresses à distinguer

GitHub Pages publie le contenu de la branche [gh-pages](https://github.com/Delta-Delete/duralascombat/tree/gh-pages). Une modification enregistrée uniquement sur `main` reste en attente de transfert vers `gh-pages`.

| Destination | Usage |
| --- | --- |
| [Dépôt GitHub](https://github.com/Delta-Delete/duralascombat) | Gérer les fichiers et leurs versions |
| [Site du HUD](https://delta-delete.github.io/duralascombat/) | Comparer un message de démonstration et son rendu |
| [Simulateur](https://delta-delete.github.io/duralascombat/simulateur/) | Essayer un message complet, détecter les portraits et vérifier les équipes |
| [Installation](https://delta-delete.github.io/duralascombat/installation/) | Copier le script Forumactif et préparer les changements de diffusion |
| [Atelier des portraits](https://delta-delete.github.io/duralascombat/editeur/) | Cadrer les images et exporter un registre |
| [Galerie des joueurs](https://delta-delete.github.io/duralascombat/joueurs/) | Chercher un personnage par nom, alias ou classe, filtrer par race et comparer les cadrages |
| [Suivi des joueurs](https://delta-delete.github.io/duralascombat/suivi-joueurs/) | Comparer les avatars actuels de l’annuaire au registre, repérer les absents et vérifier les fiches |
| [Galerie du bestiaire](https://delta-delete.github.io/duralascombat/bestiaire/) | Rechercher une créature parmi les 212 portraits, filtrer par lot et comparer les cadrages |
| [Suivi du bestiaire](https://delta-delete.github.io/duralascombat/suivi/) | Repérer les nouvelles fiches du forum qui attendent un portrait et exporter le relevé |
| [Configuration](https://delta-delete.github.io/duralascombat/config.json) | Vérifier le mode de diffusion publié |

Dans l’archive décompressée, ouvrir `duralascombat/installation/index.html` pour retrouver le script et préparer une configuration, même hors ligne. Les boutons de génération et de téléchargement préparent les fichiers sur ton appareil. Ils n’envoient rien à GitHub ou à Forumactif.

## Vérifier le portrait d’un joueur

Dans la galerie, rechercher un personnage ou ouvrir un lien direct comme [Nymeris](https://delta-delete.github.io/duralascombat/joueurs/?portrait=nymeris). Quand il reste un seul résultat en mode **Fiche**, la galerie tente de lire la fiche publique du personnage. **Actualiser** relance cette lecture. En cas d’indisponibilité, le relevé reste visible. Il contient les statistiques de 122 personnages. Mia et Hécate Selene n’avaient pas activé leur fiche au moment du relevé. Les tirets signalent l’absence de valeurs.

Choisir **0 et 4** pour comparer la version compacte et la version avec capacités, puis passer sur **Mobile**. Le bouton de réglage ouvre le portrait dans l’atelier. Les réglages de taille, de position et d’orientation s’appliquent à toutes les hauteurs de cette fiche.

Les avatars représentent la version visible lors du relevé, parfois en tenue de fête. Pour huit images animées, la première image fixe a été conservée dans `art/`. Le suivi consulte l’annuaire page par page. Il permet de repérer des changements et d’exporter les valeurs vérifiées. Il ne remplace jamais automatiquement un portrait ou un cadrage publié.

## Vérifier les cadrages du bestiaire

Les lots 2 à 9 regroupent les 188 ajouts, par groupes de 24 au plus. Les quatre illustrations de départ et les vingt du premier lot restent disponibles. L’atelier charge les WebP à la demande. Le suivi montre les images d’origine publiées sur le forum. Il indique si le nom ou un alias figure dans le registre public. La présence d’un nom ne garantit pas que son illustration est restée identique.

Deux cartes du forum portent le nom **Pabilsag Ûm Silvaë**. Dans un combat, ce nom seul désigne la forme humanoïde. Écrire **Pabilsag Ûm Silvaë (divinité)** pour l’autre forme. Les deux utilisent les balises habituelles. L’aperçu les distingue par leur catégorie sur le forum.

Pour les créatures dont les valeurs dépendent du groupe, l’aperçu conserve la formule. Quand une statistique est absente, un tiret remplace la valeur. Les précisions telles que le taux d’apprivoisement, les statistiques fixes ou la barre d’incendie sont indiquées sous la fiche.

La galerie et l’atelier s’ouvrent en mode **Fiche**. Les données de départ proviennent de `data/fiches.json`, le relevé du 21/12/2026. Les descriptions des capacités y sont résumées. Les liens vers le forum permettent de consulter les textes complets et les valeurs les plus récentes. Dans les vrais combats, le HUD conserve les chiffres, les bonus et les capacités saisis par l’arbitre, même s’ils diffèrent de l’aperçu.

Dans la galerie, rechercher un nom ou un alias, puis essayer **0 et 4** pour voir la même créature sans capacité et avec quatre capacités d’exemple. Les modes **0**, **4** et **12** permettent d’examiner séparément ces hauteurs de fiche. Passer de **Large** à **Mobile** pour contrôler la lisibilité. Revenir à **Fiche** et cliquer sur **Ajuster le portrait** pour ouvrir la bonne entrée dans l’atelier.

Chaque sélection dans l’atelier déclenche la lecture de la fiche publique si elle n’est pas déjà en mémoire. La galerie et l’atelier téléchargent chacun le bestiaire une seule fois à l’ouverture du lot. Dès que la lecture réussit, le texte du forum remplace les résumés et l’heure de consultation s’affiche. Aucun rafraîchissement périodique n’est programmé. Si la lecture échoue, l’aperçu garde les dernières valeurs disponibles.

## Ajouter une fiche dans l’atelier

Pour ajouter un joueur, ouvre **Identité**, choisis **Joueurs** puis renseigne son numéro de profil ou son lien public (par exemple `909` ou `https://www.lemondededuralas.org/u909`). Seul le numéro figure dans le registre exporté. Les 124 personnages de la galerie sont déjà associés à leur profil. Pour une nouvelle créature, choisis **Bestiaire** puis saisis son nom ou un alias tel qu’il apparaît sur le forum. Un nom ambigu demande une vérification manuelle. Seules les fiches publiques au format reconnu sont prises en charge.

Dans l’atelier, trois commandes permettent de choisir les données de l’aperçu.

- **Actualiser** tente de lire la fiche publique du forum. La lecture directe dépend des autorisations du navigateur et du serveur du forum.
- **Coller une fiche** accepte le texte ou le HTML d’une seule fiche. Si la lecture directe échoue, ouvrir la fiche sur le forum puis coller son contenu dans l’atelier.
- **Revenir au relevé** rétablit les données du 21/12/2026 pour le portrait sélectionné.

Les données actualisées ou collées restent temporaires, séparément pour chaque personnage dans l’onglet ouvert. Recharger ou fermer l’onglet les efface. Ces essais ne modifient ni le relevé publié ni les messages du forum.

## Avant la première installation

1. Le site est déjà publié à la racine de `gh-pages`. Pour le reconstruire à partir de l’archive, conserver la structure du dossier `duralascombat/`. Les dossiers de développement peuvent rester en local.
2. Dans l’outil d’installation, conserver l’adresse préremplie tant que le site est hébergé au même endroit.
3. Ouvrir la démonstration et alterner entre **Message original** et **HUD**. Vérifier que le registre initial contient 216 portraits et que la galerie présente 212 créatures. L’adresse de configuration doit afficher un JSON dont le mode initial est `essai`.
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

À l’ouverture, l’atelier ajoute à une ancienne sauvegarde locale les lots entièrement absents. Les images, les alias et les cadrages déjà retouchés sont conservés. Les suppressions individuelles restent en vigueur tant qu’au moins une fiche du lot est présente. Un lot supprimé en entier réapparaît à la prochaine ouverture. Lorsqu’un nom, un alias ou un identifiant entre en conflit avec une fiche existante, le lot concerné attend la correction du conflit. Les autres lots sont disponibles normalement.

Sur un navigateur sans sauvegarde, l’atelier lit directement le registre du site. À l’ouverture ou à l’importation d’une sauvegarde, l’atelier reconnaît les anciennes images officielles par leur adresse exacte ou, pour les 24 créatures historiques intégrées au JSON, par leur empreinte. Seule leur adresse change. Les images personnalisées sont conservées. Les WebP officiels restent liés au site et demandent une connexion pour être chargés. La commande **Recharger le site** remplace la copie locale après confirmation. Avant de l’utiliser pour récupérer les retouches d’un autre MJ, exporter une sauvegarde JSON de son travail.

1. Ouvrir le portrait, déplacer la cible, vérifier le rendu en mode **Fiche** puis avec 0, 4 et 12 capacités, et enregistrer.
2. Conserver une **sauvegarde JSON** pour reprendre le travail dans l’éditeur.
3. Dans **Exporter**, choisir le paquet pour le forum. Ajouter le contenu extrait au site en conservant les dossiers `art/`, `webp/` et `uploads/` existants. Le paquet inclut le registre et les nouvelles images importées. Une illustration qui écraserait un original du bestiaire est placée dans `uploads/`. Les WebP déjà sur le site et les images externes restent des liens.
4. Incrémenter la révision dans `config.json` quand des fichiers sont remplacés, par exemple de `3.4.0` à `3.4.1`. Publier la révision en même temps que les fichiers ou en dernier.

L’éditeur ne donne pas de droits GitHub. Pour l’afficher dans un sujet réservé au staff, utiliser l’iframe facultative fournie par l’outil d’installation si le forum autorise ce HTML. Un lien direct convient aussi. La publication en un clic depuis l’atelier reste une évolution ultérieure.

## Dépannage et sources

Si le HUD ne s’affiche pas, vérifier le mode, le numéro du sujet, le paramètre d’essai, les autorisations et l’absence de second script. Le site doit être accessible en HTTPS et permettre les lectures depuis le domaine du forum. Si les fichiers essentiels ne chargent pas, le message conserve sa présentation d’origine. Un portrait absent laisse la fiche sans illustration. La feuille de style doit conserver son commentaire final `/* duralas-hud:2.6 */`.

Dans l’archive complète, le dossier `v3/` contient les données de l’atelier. Le fichier `bestiaire.json` réunit les coordonnées des lots 2 à 9, les liens et les résumés. Pour reconstruire le site, conserver `duralascombat/art/` et `duralascombat/webp/`. La reconstruction réutilise les WebP déjà fournis.

Pour refaire une conversion sous Windows avec PowerShell 7 et libwebp x64, exécuter au besoin `./diffusion/compresser.ps1 -LibWebP 'C:\chemin\libwebp-7.dll' -Ids 'dragon' -Rapport 'mesures.csv'` en adaptant le chemin. Omettre `-Ids` pour traiter tout le bestiaire. L’outil respecte les proportions, limite la largeur selon le zoom et compare la luminance de chaque résultat à celle de sa source à la taille du HUD.

Avec l’option `-Joueurs`, le même outil traite les portraits de `v3/joueurs.json`. Les fiches de référence des joueurs se trouvent dans `v3/fiches-joueurs.json`.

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
node v3/test-fusion.mjs
node v3/test-sources.mjs
```

Références techniques — [Gestion des codes JavaScript Forumactif](https://forum.forumactif.com/t311791-gestion-des-codes-javascript), [désactivation d’un script](https://forum.forumactif.com/t412553-mise-a-jour-forumactif-evolution-de-notre-gestion-des-codes-javascript), [configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [gestion des scripts tiers](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html).

Les illustrations de Vahresh et Dilon viennent des travaux antérieurs du projet. Les autres portraits proviennent de l’[annuaire des personnages](https://www.lemondededuralas.org/memberlist), du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et du [bestiaire de Dùralas](https://www.lemondededuralas.org/t556-bestiaire-de-duralas). La présentation reprend le [style de combat de Smilodon](https://github.com/Delta-Delete/Smilodon/blob/main/Combat/FdC.css).
