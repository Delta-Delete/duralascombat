# Gérer les portraits

[Guides](README.md) · [Atelier](https://delta-delete.github.io/duralascombat/editeur/) · [Maintenance](https://delta-delete.github.io/duralascombat/maintenance/)

La [liste des graphies historiques](versions/GRAPHIES525.md) relie les variantes du forum aux fiches existantes et précise quand conserver un portrait vide.

La [5.26](versions/PHASE526.md) ajoute 39 identités sans illustration et 30 alias. Les fiches neutres empêchent d’attribuer le portrait d’un homonyme. Le HUD distingue le [registre des identités](../data/portraits.json) et les [relevés utilisés pour les aperçus](../data/fiches.json). Le HUD respecte les statistiques écrites dans le message, y compris pour un personnage sans portrait.

| Catégorie | Identités | Avec image | Avec relevé |
| --- | ---: | ---: | ---: |
| Joueurs | 487 | 397 | 125 |
| Bestiaire | 332 | 295 | 225 |
| [PNJ et renforts](https://delta-delete.github.io/duralascombat/renforts/) | 207 | 53 | 41 |
| **Total de référence** | **1 026** | **745** | **391** |

La [5.27](versions/PHASE527.md) ajoute douze fiches neutres et cinq graphies. Lalwon est rattaché à Lalwon Arya. Seuls les libellés complets « Askafroa 1 » et « Gjenganger 1 » ont été ajoutés aux deux espèces. Le rôle d’invocation exclut le portrait sauvage. Les deux anciens intitulés de cartes du Maître des Runes et de L’Inébranlable gardent les entrées d’invocation.

Les sept pirates et leur maître d’équipage, Wakuza, l’Esclave de Cthonyak et les deux félins de Dörtmund ont des entrées distinctes sans image. Les noms Nya et Hyena sont qualifiés par leur propriétaire. Un compte partagé, un prénom ou un surnom isolé ne suffit pas à choisir entre deux illustrations.

## Vérifier le registre

Ouvre le [suivi du registre](https://delta-delete.github.io/duralascombat/maintenance/) depuis l’accueil ou l’atelier. La page consulte le forum à l’ouverture. **Vérifier le forum** relance la comparaison. Le contrôle fonctionne sans jeton et sans connexion au forum. Il se limite aux données publiques.

- **Joueurs** compare les noms, numéros de compte et adresses des avatars. Le suivi recherche les joueurs classés par race actifs depuis 2026 et vérifie aussi les anciens comptes déjà référencés. Un changement de nom peut indiquer une réattribution du numéro. Un compte introuvable reste à vérifier.
- **Bestiaire** repère les nouvelles cartes et compare les noms, familles, statistiques, capacités et illustrations avec le relevé d’origine. Les descriptions sont comparées au texte intégral du forum, avant les résumés utilisés pour les aperçus du HUD.
- **À examiner** réunit les différences. Ouvre le détail pour comparer les valeurs et consulter la source. **Atelier** ouvre le portrait existant. **Préparer la fiche** préremplit une nouvelle identité à vérifier. Au-delà de 150 caractères pour le nom ou de 80 pour la famille, l’écart reste visible avec une explication. Un lien invalide ou un portrait absent de la copie locale laisse la sélection vide. Aucune retouche n’est enregistrée ni publiée automatiquement.
- **Marquer comme vu** classe un écart dans **Vus** sur ce navigateur. Clique sur **Rouvrir** pour le réexaminer. Une nouvelle différence réapparaît automatiquement. **Toutes les fiches** donne aussi accès aux portraits sans signalement.

Les joueurs et le bestiaire sont contrôlés séparément. Si une source est incomplète, le suivi indique la lecture partielle et suspend ses alertes d’absence. Les changements d’images sont détectés par leur adresse. Les images rotatives et les remplacements à URL constante peuvent passer inaperçus. Vahresh utilise un portrait indépendant de son avatar. Les neuf invocations sans portrait restent hors de ce contrôle.

Le relevé du 21 décembre 2026 contient les adresses de référence de 124 avatars et les 212 cartes du bestiaire. Une retouche dans l’atelier modifie le portrait lors de sa publication. Le relevé du forum reste indépendant de cette retouche. Le fichier source `diffusion/releve.json` permet de renouveler la référence lors d’une mise à jour de la page.

## Vérifier le portrait d’un joueur

Dans la galerie, rechercher un personnage ou ouvrir un lien direct comme [Nymeris](https://delta-delete.github.io/duralascombat/joueurs/?portrait=nymeris). Quand il reste un seul résultat en mode **Fiche**, la galerie tente de lire la fiche publique du personnage. **Actualiser** relance cette lecture. En cas d’indisponibilité, le relevé reste visible. Il contient les statistiques de 123 personnages. Mia et Hécate Selene n’avaient pas activé leur fiche au moment du relevé. Les tirets signalent l’absence de valeurs.

Choisir **0 et 4** pour comparer la version compacte et la version avec capacités, puis passer sur **Mobile**. Le bouton de réglage ouvre le portrait dans l’atelier. Les réglages de taille, de position et d’orientation s’appliquent à toutes les hauteurs de cette fiche.

Les avatars représentent la version visible lors du relevé, parfois en tenue de fête. Pour huit images animées, la première image fixe a été conservée dans `art/`. Le suivi consulte l’annuaire page par page. Il permet de repérer des changements et d’exporter les valeurs vérifiées. Il ne remplace jamais automatiquement un portrait ou un cadrage publié.

Dans le [suivi des joueurs](https://delta-delete.github.io/duralascombat/suivi-joueurs/), **Vérifier les fiches** charge le même lecteur de capacités que la galerie. La consultation de l’annuaire seule ne charge pas le moteur. Si la vérification s’interrompt, relance-la pour reprendre les fiches manquantes. **Exporter le relevé** conserve les états combinés et les descriptions. Pour une fiche incomplète, vérifie les champs et le motif du refus dans le JSON avant de réutiliser les valeurs.

Le suivi refuse les statistiques provenant de plusieurs tableaux et les identités contradictoires, y compris si un portrait précède le titre de la fiche. Forumactif peut placer la race et la classe dans un second tableau de la même fiche. En cas de conflit, le relevé indique le refus et écarte les champs de la fiche. Une nouvelle lecture en échec ne conserve pas les anciennes statistiques.

Si le suivi ou l’atelier signale une statistique ambiguë, vérifier dans la source quelle valeur retenir. Une ancienne valeur barrée ou deux nombres sur des lignes différentes peuvent provoquer ce refus. Les milliers comme `1 230`, les PV comme `410/901`, les vitesses négatives et les pourcentages restent acceptés. Après vérification, la liste et l’export tiennent compte de la race et de la classe relues.

## Fiches régionales

La [5.28](versions/PHASE528.md) ajoute douze identités au lot 19. Le Pigeon reste dans le lot 13 et reçoit une illustration si sa fiche locale est restée vierge avec le cadrage d’origine. Les suppressions, les illustrations personnalisées et les réglages locaux restent prioritaires.

La galerie et l’atelier montrent le relevé régional du 27 décembre 2026. **Fiche du forum** ouvre la description d’origine. Les valeurs d’un combat viennent toujours du message de l’arbitre. Pour le bestiaire central, la maintenance vérifie les absences sur les 212 fiches de référence. Elle continue à rapprocher les noms et les alias de toutes les créatures.

| Description d’origine | Portraits | Crédits indiqués sur le forum |
| --- | --- | --- |
| [Alentours](https://www.lemondededuralas.org/t15-description-des-lieux-et-monstres-presents#23) | Arànien, Hydroie | Source inconnue pour l’Arànien. Aucun crédit indiqué pour l’Hydroie. |
| [Kastalinn](https://www.lemondededuralas.org/t17-description-des-lieux-et-monstres-presents#27) | Pigeon, Citoyen (PnJ), Voleur, Cambrioleur, Multi-élémentaire | [Novawuff](https://www.deviantart.com/novawuff/art/A-pigeon-379203039) pour le Pigeon. Les autres auteurs ne sont pas indiqués. |
| [Kanaan](https://www.lemondededuralas.org/t21-description-des-lieux-et-monstres-presents#35) | Guerrier du clan Rektimus, Bulette, Thrynn, dit « Le frappé glacé », Élémentaire de feu, Cuirassé de basalte, Soldat spectral | [Guild Wars 2, ArenaNet](https://wiki.guildwars2.com/wiki/Ascalonian_ghost) pour le Soldat spectral. Les autres auteurs ne sont pas indiqués. |

Le [registre](../data/portraits.json) contient 18 liens HTTPS. Treize proviennent des volets « Image » des fiches régionales et cinq des événements des [Nagas primitifs](#crédits). Les originaux restent chez leurs hébergeurs. Leur disponibilité peut varier. Le HUD retire le cadre de l’image en cas d’erreur et conserve la carte. Le lien du Paysan renvoie une image de remplacement. Sa fiche ne reprend pas l’illustration du Paysan nordien.

## Vérifier les cadrages du bestiaire

Les lots 2 à 9 regroupent les 188 ajouts, par groupes de 24 au plus. Les quatre illustrations de départ et les vingt du premier lot restent disponibles. L’atelier charge les WebP à la demande. Le suivi montre les images d’origine publiées sur le forum. Il indique si le nom ou un alias figure dans le registre public. La présence d’un nom ne garantit pas que son illustration est restée identique.

Deux cartes du forum portent le nom **Pabilsag Ûm Silvaë**. Dans un combat, ce nom seul désigne la forme humanoïde. Écrire **Pabilsag Ûm Silvaë (divinité)** pour l’autre forme. Les deux utilisent les balises habituelles. L’aperçu les distingue par leur catégorie sur le forum.

Pour les créatures dont les valeurs dépendent du groupe, l’aperçu conserve la formule. Quand une statistique est absente, un tiret remplace la valeur. Les précisions telles que le taux d’apprivoisement, les statistiques fixes ou la barre d’incendie sont indiquées sous la fiche.

La galerie et l’atelier s’ouvrent en mode **Fiche**. Les données de départ proviennent de `data/fiches.json`, le relevé du 21/12/2026. Les descriptions des capacités y sont résumées. Les liens vers le forum permettent de consulter les textes complets et les valeurs les plus récentes. Dans les vrais combats, le HUD conserve les chiffres, les bonus et les capacités saisis par l’arbitre, même s’ils diffèrent de l’aperçu.

Dans la galerie, rechercher un nom ou un alias, puis essayer **0 et 4** pour voir la même créature sans capacité et avec quatre capacités d’exemple. Les modes **0**, **4** et **12** permettent d’examiner séparément ces hauteurs de fiche. Passer de **Large** à **Mobile** pour contrôler la lisibilité. Revenir à **Fiche** et cliquer sur **Ajuster le portrait** pour ouvrir la bonne entrée dans l’atelier.

Chaque sélection dans l’atelier déclenche la lecture de la fiche publique si elle n’est pas déjà en mémoire. La galerie et l’atelier téléchargent chacun le bestiaire une seule fois à l’ouverture du lot. Dès que la lecture réussit, le texte du forum remplace les résumés et l’heure de consultation s’affiche. Aucun rafraîchissement périodique n’est programmé. Si la lecture échoue, l’aperçu garde les dernières valeurs disponibles.

## Ajouter une fiche dans l’atelier

Pour ajouter un joueur, ouvre **Identité**, choisis **Joueurs** puis renseigne son numéro de profil ou son lien public (par exemple `909` ou `https://www.lemondededuralas.org/u909`). Seul le numéro figure dans le registre exporté. Vérifier l’identité avant toute association, notamment si un compte a changé de personnage. Pour une nouvelle créature, choisis **Bestiaire** puis saisis son nom ou un alias tel qu’il apparaît sur le forum. Un nom ambigu demande une vérification manuelle. Seules les fiches publiques au format reconnu sont prises en charge.

Dans l’atelier, trois commandes permettent de choisir les données de l’aperçu.

- **Actualiser** tente de lire la fiche publique du forum. La lecture directe dépend des autorisations du navigateur et du serveur du forum.
- **Coller une fiche** accepte le texte ou le HTML d’une seule fiche. Si la lecture directe échoue, ouvrir la fiche sur le forum puis coller son contenu dans l’atelier.
- **Revenir au relevé** rétablit les valeurs enregistrées pour le portrait sélectionné. Les fiches régionales indiquent leur date et proposent le lien direct vers la description.

Les données actualisées ou collées restent temporaires, séparément pour chaque personnage dans l’onglet ouvert. Recharger ou fermer l’onglet les efface. Ces essais ne modifient ni le relevé publié ni les messages du forum.

## Retoucher un portrait

Ouvre par exemple [l’Hydre des mers maudites](https://delta-delete.github.io/duralascombat/editeur/?portrait=hydre-mers-maudites). Le portrait du site est la référence chargée à l’ouverture. L’atelier travaille sur une copie dans le navigateur.

1. Place la cible sur l’image source ou active **Déplacer le portrait** sous l’aperçu. Fais glisser l’image dans le cadre. Les flèches du clavier permettent un ajustement fin. Maintiens Maj pour aller plus vite et appuie sur Échap pour terminer.
2. Compare le résultat sur **Mobile** et **Large**, avec la **Fiche** du personnage ou avec 0, 4 et 12 capacités. **Voir l’original** montre le portrait du site avec le même texte et les mêmes statistiques. **Voir ma version** revient au cadrage local.
3. Les deux flèches de cadrage annulent et rétablissent jusqu’à 40 réglages sur l’image en cours. Un glissement compte pour un geste. Les raccourcis Ctrl ou Cmd + Z, Maj + Ctrl ou Cmd + Z et Ctrl ou Cmd + Y sont disponibles hors des champs de texte. **Tout annuler** revient à la dernière fiche enregistrée ici. **Reprendre la fiche du site** prépare le retour à l’identité, à l’image et aux réglages du site pour cette seule fiche. Vérifie le résultat avant de l’enregistrer.
4. **Enregistrer ici** (Ctrl ou Cmd + S) conserve la fiche dans ce navigateur. Les flèches à droite parcourent la liste filtrée. Si une retouche est en attente, **Enregistrer et continuer** la garde avant de changer de fiche.
5. Coche **Retouches locales** pour retrouver les fiches ajoutées ou modifiées. **Exporter** récapitule aussi les suppressions et inclut le brouillon en cours, même pendant la comparaison. Le JSON et le ZIP contiennent tout le registre. Aucun de ces boutons ne publie sur GitHub.

Si la référence du site ne charge pas, une sauvegarde locale reste utilisable. La comparaison et son filtre sont alors indisponibles. **Recharger le site** remplace le registre local entier après confirmation.

### Choisir une copie après une panne

Le bas de l’atelier indique où se trouvent les retouches. La copie principale utilise IndexedDB. Si elle devient inaccessible, vérifie les cadrages de la copie de secours dans localStorage avant de continuer. En mémoire temporaire, utilise **Exporter → Sauvegarde JSON** avant de quitter.

Quand les deux copies diffèrent, l’atelier affiche leurs informations et un exemple de cadrage si les portraits diffèrent. Si tu as un doute, exporte les deux JSON avant de choisir. Ouvrir une copie laisse l’autre intacte. Aucune fusion automatique des deux registres locaux n’a lieu.

Le choix reste valable tant que l’autre copie ne change pas. **Changer de copie** permet de revenir à la comparaison. Si un autre onglet a déjà enregistré des modifications, exporte le travail en cours en JSON. Vérifie le fichier avant de cliquer sur **Abandonner et comparer**. Annuler conserve le brouillon ouvert. Si une copie est illisible, son export brut permet de conserver son contenu en vue d’une récupération.

## Retrouver un ancien cadrage

Dans **Cadrage → Historique**, choisis une publication. Bascule entre **Actuel** et **Cadrage choisi** pour les comparer en combat. Le menu regroupe les réglages identiques et masque le cadrage en cours. Si le portrait n’a jamais eu d’autre cadrage, la liste est vide.

**Reprendre ce cadrage** applique la position, le zoom, le miroir, l’inversion du fond et le débordement à l’image actuelle. Le nom, l’image, l’opacité et les autres fiches restent intacts. Une seule annulation suffit pour revenir en arrière. Vérifie le résultat, puis enregistre ici ou publie quand tu le souhaites.

L’atelier contient les cadrages des huit premières révisions du registre. À l’ouverture de l’historique, il cherche aussi les publications suivantes sur GitHub, sans jeton. Si GitHub est indisponible, les cadrages déjà chargés restent consultables.

## Mettre à jour un avatar

Sur une fiche joueur comme [Holith](https://delta-delete.github.io/duralascombat/editeur/?portrait=holith), clique sur **Avatar du forum** sous l’image. L’atelier vérifie le nom et le numéro du profil public. Compare les deux images et le rendu en combat. Décoche **Conserver le cadrage actuel** pour recentrer la nouvelle image. **Utiliser cet avatar** prépare un brouillon et préserve l’opacité choisie. **Tout annuler** revient au dernier enregistrement local.

Quand l’hébergeur le permet, l’atelier crée une copie fixe de l’avatar. S’il propose un lien externe, l’image à cette adresse peut changer. Pour figer le portrait, enregistre l’image depuis **Ouvrir l’avatar**, puis sélectionne **Choisir un fichier**. Si la lecture automatique du profil échoue, utilise **Voir le profil** pour vérifier l’identité et récupérer le fichier manuellement.

## Régler l’opacité des portraits

Coche **Opacité personnalisée** dans le registre pour afficher les exceptions, y compris les brouillons, les valeurs à 0 % et celles qui coïncident avec la valeur globale. Combine ce filtre avec une catégorie, une recherche ou **Retouches locales**.

Dans **Aperçu en combat**, le curseur **Opacité globale** règle tous les portraits qui suivent la valeur par défaut. À 0 %, le portrait disparaît. À 100 %, il atteint son intensité maximale, avec le fondu sur les bords. Sur les petites fiches, le HUD atténue encore le portrait pour préserver la lisibilité. Les noms, les capacités et les statistiques gardent leur apparence.

Pour régler **un seul portrait**, décoche **Utiliser l’opacité globale**. Le second curseur démarre à la valeur actuelle. Ajuste-le puis clique sur **Enregistrer ici**. Le registre indique le pourcentage personnalisé sous le nom. Le portrait garde ce pourcentage quand tu changes la valeur globale, même si les deux valeurs étaient identiques. Recoche la case pour reprendre immédiatement le réglage global et suivre ses prochaines modifications.

Dans **Publier**, coche la fiche du personnage ou de la créature pour partager sa personnalisation ou son retour à la valeur globale. La ligne **Opacité globale** reste indépendante. Si tu as aussi modifié le cadrage d’une fiche, son cadrage et son opacité individuelle sont publiés ensemble.

Le réglage reste actif quand tu changes de fiche. Essaie plusieurs portraits et les deux largeurs avant de choisir. **Voir l’original** affiche le rendu du site. **Défaut · 38 %** retrouve le réglage initial du HUD. Si le site utilise une autre valeur, le bouton **Site** permet de la reprendre.

**Enregistrer ici** conserve l’opacité dans ton navigateur avec les retouches en cours. **Tout annuler** revient aux derniers réglages enregistrés. Pour appliquer la valeur à tous les combats où le HUD est actif, ouvre **Publier** et coche **Opacité globale**. Tu peux décocher toutes les fiches et publier ce seul réglage. Aucun fichier image à renvoyer. Le compteur **Retouches locales** compte uniquement les fiches.

Le registre stocke la valeur globale `opacity` à sa racine. Une ancienne sauvegarde sans ce champ reprend la valeur du site. Si le site ne définit aucune valeur, le HUD utilise 38 %. Seules les fiches personnalisées contiennent le champ `portraitOpacity`, un entier de 0 à 100. Les exports JSON et ZIP conservent les deux réglages et les cadrages individuels.

## Publier les portraits

Utilise [l’atelier dans un onglet dédié](https://delta-delete.github.io/duralascombat/editeur/). Le bouton **Publier** prépare la sélection et ouvre la connexion. L’envoi demande une seconde action explicite après vérification. La consultation, les retouches et les exports restent disponibles sans compte GitHub.

1. Retouche les portraits et utilise **Enregistrer ici** pour passer d’une fiche à l’autre. Avant une opération importante, tu peux conserver une copie du registre avec **Exporter** puis **Sauvegarde JSON**.
2. Ouvre **Publier**. Vérifie les noms, les réglages, les images et les éventuels liens externes. Le brouillon actuel est inclus dans la liste. Une suppression, un ancien import sans historique ou un écart avec une version plus récente du site reste décoché. Coche une telle fiche uniquement si tu souhaites remplacer toute sa version publique. Tu peux reprendre la version en ligne depuis la fiche et refaire la retouche.
3. Le propriétaire du dépôt peut [préparer un jeton GitHub à permissions fines](https://github.com/settings/personal-access-tokens/new?name=Duralas+Combat&target_name=Delta-Delete&expires_in=30&contents=write). Choisis **Only select repositories**, uniquement **Delta-Delete/duralascombat**, puis **Contents** avec **Read and write**. Vérifie les droits et l’expiration avant la création. Utilise ton propre jeton, sans le transmettre au staff, dans un message ou dans le code du forum. Le droit d’écriture GitHub couvre les fichiers du dépôt, au-delà des portraits.
4. Renseigne le jeton dans le champ masqué de l’atelier officiel. **Vérifier sur GitHub** relit les deux branches et les fichiers du dépôt. La vérification est en lecture seule. La réussite de cette étape ne prouve pas les droits d’écriture. Sans fiche cochée, seule la lecture est effectuée.
5. Relis le lot puis confirme avec **Publier les fiches** (le libellé affiche le nombre choisi). Le registre, les nouvelles images sélectionnées et la révision du cache sont réunis dans un même commit. Le mode, les sujets pilotes, le JavaScript et les fiches de statistiques restent inchangés. Les autres retouches sont conservées sur l’appareil.
6. Le lien du commit confirme l’enregistrement sur GitHub. Attends la fin du [déploiement Pages](https://github.com/Delta-Delete/duralascombat/actions), puis recharge le [simulateur](https://delta-delete.github.io/duralascombat/simulateur/). Une nouvelle image importée reçoit une adresse distincte. Un recadrage seul conserve l’adresse existante. Les fichiers et les liens envoyés sont publics et peuvent rester dans l’historique Git.

### Accès et récupération

Par défaut, fermer la fenêtre de publication efface son accès en mémoire. Sur un appareil personnel, tu peux choisir **Mémoriser le jeton chiffré** avant de vérifier. Utilise un mot de passe unique, de 12 caractères minimum, différent de ton mot de passe GitHub. Le coffre chiffré est conservé dans ce navigateur et reste distinct du registre, des exports et du dépôt. Le déverrouillage est demandé à chaque nouvelle ouverture du panneau. Les sites hébergés sous la même origine `https://delta-delete.github.io` partagent le stockage du navigateur. N’utilise cette option que si tu fais confiance à cette origine et à l’appareil.

**Oublier le jeton sur cet appareil** retire sa copie locale. Pour couper son accès au dépôt, [révoque le jeton sur GitHub](https://github.com/settings/personal-access-tokens). En cas de perte du mot de passe du coffre, supprime la copie, révoque l’ancien jeton et crée-en un nouveau. [Aide officielle GitHub](https://docs.github.com/fr/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

Si le dépôt a changé depuis l’ouverture, sauvegarde tes retouches localement, attends la publication du site puis rouvre l’atelier. Vérifie les fiches signalées avant de les inclure. Si la connexion coupe après la mise à jour de `main`, relance **Vérifier sur GitHub**. L’atelier propose **Terminer sur gh-pages** uniquement pour un commit de portraits reconnu. Vérifie le lien du commit avant de confirmer. Une autre divergence des branches bloque l’envoi.

Avant une livraison du moteur, vérifier les dernières retouches sur les branches publiées, y compris les ajouts à `uploads/`. La reconstruction de `hud.js` et `moteur.js` laisse les portraits et la configuration en place. Conserver les changements du staff lors de la préparation de la version.

## Mettre à jour un portrait

À l’ouverture, l’atelier complète une ancienne sauvegarde locale avec les lots entièrement absents, les nouvelles fiches de renforts et les alias compatibles. Les suppressions effectuées après la migration restent enregistrées. Les images, les alias et les cadrages déjà retouchés sont conservés. L’atelier garde la trace des lots supprimés en entier dans la copie locale et sa sauvegarde JSON. Cette information reste privée. Une ancienne copie sans trace de suppression reçoit les lots absents comme lors d’une première migration. Lorsqu’un nom, un alias ou un identifiant entre en conflit avec une fiche existante, le lot concerné attend la correction du conflit. Les autres lots sont disponibles normalement.

Sur un navigateur sans sauvegarde, l’atelier lit directement le registre du site. À l’ouverture ou à l’importation d’une sauvegarde, l’atelier reconnaît les anciennes images officielles par leur adresse exacte ou, pour les 24 créatures historiques intégrées au JSON, par leur empreinte. Seule leur adresse change. Les images personnalisées sont conservées. Les WebP officiels restent liés au site et demandent une connexion pour être chargés. La commande **Recharger le site** remplace la copie locale après confirmation. Avant de l’utiliser pour récupérer les retouches d’un autre MJ, exporter une sauvegarde JSON de son travail.

1. Ouvrir le portrait, régler le cadrage et vérifier le rendu. Choisir **Enregistrer ici**. Ouvrir **Exporter** pour relire les différences avec le site.
2. Conserver une **sauvegarde JSON** pour reprendre le travail dans l’éditeur.
3. Dans **Exporter**, choisir le paquet pour le forum. Ajouter le contenu extrait au site en conservant les dossiers `art/`, `webp/` et `uploads/` existants. Le paquet inclut le registre et les nouvelles images importées. Une illustration qui écraserait un original du bestiaire est placée dans `uploads/`. Les WebP déjà sur le site et les images externes restent des liens.
4. Incrémenter la révision dans `config.json` quand des fichiers sont remplacés, par exemple de `4.8.1` à `4.9.0`. Publier la révision en même temps que les fichiers ou en dernier.

L’éditeur ne donne aucun droit GitHub. Dans un sujet du staff, le cadre HTML proposé par l’outil d’installation permet les retouches locales. La publication et la saisie du jeton sont réservées à l’atelier officiel ouvert dans son propre onglet.

## Les portraits en combat

Mesures des premiers lots de la V4, avant l’extension du registre. Les 124 portraits de joueurs optimisés pèsent **2,32 Mo au total**, avec moins de 80 Ko par image. Le portrait de Vahresh reste inchangé. Les 212 illustrations du bestiaire pèsent 9,64 Mo. Les 32 portraits des renforts pèsent 1,15 Mo, soit moins de 80 Ko chacun. Une page de combat demande uniquement les images des combattants reconnus. Le navigateur peut différer le chargement des portraits éloignés de l’écran. Le gain varie donc selon la page et le cache du navigateur.

Les originaux des portraits locaux restent dans [art/](https://github.com/Delta-Delete/duralascombat/tree/main/art). Chaque WebP reprend le nom de fichier de son original avec l’extension `.webp`. Pour retrouver un original, chercher cet identifiant dans `art/`. Le cadrage, le zoom et les autres réglages restent dans `data/portraits.json`. Les fichiers de diffusion ne contiennent aucun recadrage définitif.

Conserver les anciennes adresses pour les sauvegardes et les liens directs. Le registre utilise aussi directement `art/vahresh.webp`. Sur une copie complète du dépôt, `npm run test:domaine -- portraits` vérifie les fichiers de l’[index historique de l’atelier](../outils/editeur/donnees/originaux.json), leur format et les empreintes disponibles. Le contrôle dans Chrome décode les portraits locaux du registre actif.

## Crédits

Les cinq batailles contre le **Naga Primitif** utilisent le même nom. Le HUD le conserve sur chaque carte et choisit le portrait d’après le sujet de l’événement. Ailleurs, le nom seul reste sans portrait. Les illustrations proviennent des messages d’ouverture et restent hébergées sur Servimg.

| Bataille | Illustration du forum | Atelier |
| --- | --- | --- |
| [Nord](https://www.lemondededuralas.org/t6203-event-bataille-contre-le-naga-primitif-du-nord#147819) | [naga110.jpg](https://i.servimg.com/u/f14/20/37/11/25/naga110.jpg) | [Cadrage](https://delta-delete.github.io/duralascombat/editeur/?portrait=naga-primitif-nord) |
| [Ouest](https://www.lemondededuralas.org/t6204-event-bataille-contre-le-naga-primitif-de-l-ouest#147820) | [naga510.jpg](https://i.servimg.com/u/f14/20/37/11/25/naga510.jpg), signée BrittMartinArt | [Cadrage](https://delta-delete.github.io/duralascombat/editeur/?portrait=naga-primitif-ouest) |
| [Centre](https://www.lemondededuralas.org/t6205-event-bataille-contre-le-naga-primitif-du-centre#147821) | [naga210.jpg](https://i.servimg.com/u/f14/20/37/11/25/naga210.jpg) | [Cadrage](https://delta-delete.github.io/duralascombat/editeur/?portrait=naga-primitif-centre) |
| [Sud](https://www.lemondededuralas.org/t6206-event-bataille-contre-le-naga-primitif-du-sud#147822) | [naga410.jpg](https://i.servimg.com/u/f14/20/37/11/25/naga410.jpg) | [Cadrage](https://delta-delete.github.io/duralascombat/editeur/?portrait=naga-primitif-sud) |
| [Est](https://www.lemondededuralas.org/t6207-event-bataille-contre-le-naga-primitif-de-l-est#147823) | [naga310.jpg](https://i.servimg.com/u/f14/20/37/11/25/naga310.jpg) | [Cadrage](https://delta-delete.github.io/duralascombat/editeur/?portrait=naga-primitif-est) |

Les [originaux et crédits des PNJ](https://delta-delete.github.io/duralascombat/renforts/sources/) reprennent les attributions indiquées dans le bestiaire. Les images des compagnons proviennent des publications du forum sur [Lyllith](https://www.lemondededuralas.org/t5310-les-secrets-de-carmina), [Zu’kun Gal](https://www.lemondededuralas.org/t5975-fiche-gig-gal-nam-kal) et [Ki-Gar](https://www.lemondededuralas.org/t1384p100-atelier-de-fusion). [Dougal Keane](https://www.lemondededuralas.org/u9rpgsheet) et [Circaën](https://www.lemondededuralas.org/u952) utilisent les images de leurs profils. Anor est représenté par son emblème.

Les illustrations de Vahresh et Dilon viennent des travaux antérieurs du projet. Les autres portraits proviennent de l’[annuaire des personnages](https://www.lemondededuralas.org/memberlist), du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et du [bestiaire de Dùralas](https://www.lemondededuralas.org/t556-bestiaire-de-duralas). La présentation reprend le [style de combat de Smilodon](https://github.com/Delta-Delete/Smilodon/blob/main/Combat/FdC.css).
