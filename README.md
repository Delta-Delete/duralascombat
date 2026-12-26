# Dùralas · HUD de combat

Le HUD lit les fiches dans les messages de combat. Les arbitres gardent le HTML habituel. Le navigateur associe le nom à son portrait et applique la présentation au moment de la lecture. Aucun CSS supplémentaire à mettre dans les messages.

**V5 en attente de relecture sur `develop`** · Le [bilan des dix audits de la phase 5.12](src/PHASE512.md) porte sur la révision `5.0.0-dev.5.12` à partir de la [V4.20](https://github.com/Delta-Delete/duralascombat/commit/6458d135cf6895b0bfa67a81279ff3681ba91de9). La [configuration de diffusion](https://github.com/Delta-Delete/duralascombat/blob/gh-pages/config.json) indique la version du forum. Aucun changement de lanceur à effectuer pour ces lots.

[Guide de développement](src/README.md) · [Tests et reprise](tests/README.md) · [Suivi avec I.D.A.](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md) · [Procédure de publication](https://github.com/Delta-Delete/duralascombat/blob/coordination/coordination/PUBLICATION.md)

La V4.20 distingue le [registre des identités](data/portraits.json) et les [relevés utilisés pour les aperçus](data/fiches.json). Le HUD respecte les statistiques écrites dans le message, y compris pour un personnage sans portrait.

| Catégorie | Identités | Avec image | Avec relevé |
| --- | ---: | ---: | ---: |
| Joueurs | 485 | 397 | 125 |
| Bestiaire | 314 | 282 | 212 |
| [PNJ et renforts](https://delta-delete.github.io/duralascombat/renforts/) | 159 | 48 | 41 |
| **Total de référence** | **958** | **727** | **378** |

**Le mode général est configuré.** Dès que le lanceur V2.6 est installé dans Forumactif, les lecteurs autorisés voient automatiquement les combats reconnus dans tous les sujets, hors sections exclues. Les dix sujets restent en mémoire pour un éventuel retour au mode d’essai. L’administration peut désactiver le seul script « Dùralas · HUD de combat » pour revenir à la présentation d’origine au prochain rechargement.

Sur la branche de développement, le titre « Hors combat » ne suffit plus à activer le HUD. Un duel ou un tour identifié dans le même message reste lisible. Le simulateur indique « Aperçu isolé » quand il montre une fiche sans repère de combat.

## Fiches de statistiques des membres

Dans le forum `f332` (Fiche de statistiques), un sujet ordinaire peut être rendu sans titre ou séparateur de combat. Le dernier forum du fil d’Ariane doit correspondre exactement à cette section ; le lecteur vérifie ensuite le statut du sujet dans le répertoire Forumactif. Les lignes marquées IMPORTANT, CRIÉE PUBLIQUE, les annonces et les sujets non classés restent intacts. Les archives et les autres sections ne reçoivent pas cette règle. Les nouveaux sujets ordinaires sont reconnus sans liste d’identifiants à maintenir.

Tous les éléments `.titre` visibles des sujets ordinaires utilisent la direction artistique des titres du HUD, même dans un message sans fiche chiffrée. Les titres des contenus protégés restent natifs. Les fiches de statistiques vérifiables sont présentées indépendamment. Les commentaires, listes de capacités ambiguës, tableaux d’équipement, blocs de code, citations, spoilers et signatures conservent leur contenu. Aucun total automatique n’est réécrit dans cette section. Les autres forums gardent en revanche les contrôles d’intégrité du moteur de combat.

Les libellés de statistiques utilisent indifféremment `span.bestiaire-champ` ou `strong.bestiaire-champ` dans les combats attestés. Les valeurs, capacités et mises en forme d’origine sont conservées ; les contrôles d’intégrité restent actifs.

## Butin et vitesse d’équipe

Le [simulateur de butins](https://delta-delete.github.io/duralascombat/simulateur/?exemple=butin) montre des lignes de récompense entre plusieurs créatures. Le montant et la nature des gains restent du ressort de l’arbitre. On peut écrire le butin directement sur la ligne qui suit la fiche.

```html
Butin : x1 branche ensorcelée
<u>Butin ?</u> 2 os dorés + 2 défenses de pachyderme
<span class="bestiaire-champ">Butin</span> : x2 défenses de pachyderme
<u>Butin ? AU CHOIX :</u> x2 os dorés OU x1 défense de pachyderme
```

Chaque ligne illustre une variante. Un butin reconnu conserve les liens, les mentions barrées et les conditions écrites par l’arbitre. Il ne donne aucun état de capacité et n’arrête pas le décompte des vitesses. Un titre de récompenses collectives reste distinct des gains individuels. Le texte du message enregistré ne change pas.

Un total saisi reste prioritaire. Seul `auto` demande un calcul. Les K.O. reconnus et les protections Mirage ne contribuent pas au total. Certaines écritures ambiguës peuvent encore donner un total incorrect en V4.20. Si une vitesse dépend d’un effet complexe, saisir directement le total décidé par l’arbitre.

La version 4.9 reconnaît également des séparateurs décoratifs, des titres de quête avec deux camps confirmés, des doubles nommés, des listes mal fermées et des groupes de monstres barrés. Le moteur restaure la présentation du forum si la lecture n’est pas sûre. Corriger la balise d’origine lorsqu’un attribut HTML contient par erreur une capacité ou le début d’un autre bloc. Le HUD n’exécute pas de balisage contenu dans un attribut.

## Anciens combats

La version 4.8 reconnaît aussi les mentions « 0 KO » et « Aucune capacité spéciale », certains titres à tiret et les séparateurs historiques. Les portraits de tournoi placés au-dessus du nom apparaissent en médaillon. Si l’image d’origine manque ou correspond à l’une des trois vignettes grises identifiées, le HUD reprend le portrait du registre quand il existe. Si aucune image ne fonctionne, la V5.11 conserve le lien du portrait sur le nom du combattant. Les noms de camps en minuscules peuvent servir de libellés de vitesse quand le titre confirme le nom du groupe. Seule une demande explicite de calcul automatique remplace une vitesse saisie.

Les fiches adverses en texte brut sont reconnues dans un combat déjà identifié, après la séparation des camps et une vitesse de groupe. Gardez les balises habituelles pour les nouveaux combats. Les passages ambigus, les spoilers et les engins de siège restent en dehors de cette conversion. Une fiche barrée dont la vitalité reste positive est signalée comme retirée.

## Vérifier le registre

Ouvre le [suivi du registre](https://delta-delete.github.io/duralascombat/maintenance/) depuis l’accueil ou l’atelier. La page consulte le forum à l’ouverture. **Vérifier le forum** relance la comparaison. Le contrôle fonctionne sans jeton et sans connexion au forum. Il se limite aux données publiques.

- **Joueurs** compare les noms, numéros de compte et adresses des avatars. Le suivi recherche les joueurs classés par race actifs depuis 2026 et vérifie aussi les anciens comptes déjà référencés. Un changement de nom peut indiquer une réattribution du numéro. Un compte introuvable reste à vérifier.
- **Bestiaire** repère les nouvelles cartes et compare les noms, familles, statistiques, capacités et illustrations avec le relevé d’origine. Les descriptions sont comparées au texte intégral du forum, avant les résumés utilisés pour les aperçus du HUD.
- **À examiner** réunit les différences. Ouvre le détail pour comparer les valeurs et consulter la source. **Atelier** ouvre le portrait existant. **Préparer la fiche** préremplit une nouvelle identité à vérifier. Au-delà de 150 caractères pour le nom ou de 80 pour la famille, l’écart reste visible avec une explication. Un lien invalide ou un portrait absent de la copie locale laisse la sélection vide. Aucune retouche n’est enregistrée ni publiée automatiquement.
- **Marquer comme vu** classe un écart dans **Vus** sur ce navigateur. Clique sur **Rouvrir** pour le réexaminer. Une nouvelle différence réapparaît automatiquement. **Toutes les fiches** donne aussi accès aux portraits sans signalement.

Les joueurs et le bestiaire sont contrôlés séparément. Si une source est incomplète, le suivi indique la lecture partielle et suspend ses alertes d’absence. Les changements d’images sont détectés par leur adresse. Les images rotatives et les remplacements à URL constante peuvent passer inaperçus. Vahresh utilise un portrait indépendant de son avatar. Les neuf invocations sans portrait restent hors de ce contrôle.

Le relevé du 21 décembre 2026 contient les adresses de référence de 124 avatars et les 212 cartes du bestiaire. Une retouche dans l’atelier modifie le portrait lors de sa publication. Le relevé du forum reste indépendant de cette retouche. Le fichier source `diffusion/releve.json` permet de renouveler la référence lors d’une mise à jour de la page.

## Retoucher un portrait

Ouvre par exemple [l’Hydre des mers maudites](https://delta-delete.github.io/duralascombat/editeur/?portrait=hydre-mers-maudites). Le portrait du site est la référence chargée à l’ouverture. L’atelier travaille sur une copie dans le navigateur.

1. Place la cible sur l’image source ou active **Déplacer le portrait** sous l’aperçu. Fais glisser l’image dans le cadre. Les flèches du clavier permettent un ajustement fin. Maintiens Maj pour aller plus vite et appuie sur Échap pour terminer.
2. Compare le résultat sur **Mobile** et **Large**, avec la **Fiche** du personnage ou avec 0, 4 et 12 capacités. **Voir l’original** montre le portrait du site avec le même texte et les mêmes statistiques. **Voir ma version** revient au cadrage local.
3. Les deux flèches de cadrage annulent et rétablissent jusqu’à 40 réglages sur l’image en cours. Un glissement compte pour un geste. Les raccourcis Ctrl ou Cmd + Z, Maj + Ctrl ou Cmd + Z et Ctrl ou Cmd + Y sont disponibles hors des champs de texte. **Tout annuler** revient à la dernière fiche enregistrée ici. **Reprendre la fiche du site** prépare le retour à l’identité, à l’image et aux réglages du site pour cette seule fiche. Vérifie le résultat avant de l’enregistrer.
4. **Enregistrer ici** (Ctrl ou Cmd + S) conserve la fiche dans ce navigateur. Les flèches à droite parcourent la liste filtrée. Si une retouche est en attente, **Enregistrer et continuer** la garde avant de changer de fiche.
5. Coche **Retouches locales** pour retrouver les fiches ajoutées ou modifiées. **Exporter** récapitule aussi les suppressions et inclut le brouillon en cours, même pendant la comparaison. Le JSON et le ZIP contiennent tout le registre. Aucun de ces boutons ne publie sur GitHub.

Si la référence du site ne charge pas, une sauvegarde locale reste utilisable. La comparaison et son filtre sont alors indisponibles. **Recharger le site** remplace le registre local entier après confirmation.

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

Avant une livraison du moteur, vérifier les dernières retouches sur les branches publiées, y compris les ajouts à `uploads/`. La reconstruction de `hud.js` laisse les portraits et la configuration en place. Conserver les changements du staff lors de la préparation de la version.

## Essais sur dix combats

Le 21 décembre 2026, 34 messages distincts ont été relevés sur 12 pages de 10 sujets publics, après dédoublonnage des rappels en tête de page. Chaque apparition d’un combattant à un tour compte pour une fiche. Les résultats portent sur le HTML rejoué dans le [simulateur](https://delta-delete.github.io/duralascombat/simulateur/), en affichage large et mobile. Le rendu du script dans Forumactif reste à confirmer avec un compte qui y a accès.

| Sujet | Messages | Fiches en V3.6.2 | Fiches en V3.7 | Bandeaux de vitesse |
|---|---:|---:|---:|---:|
| [Holith, Kyrn et Vladimir](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) | 2 | 6 | 6 | 2 |
| [Carmina et Kli-Cti](https://www.lemondededuralas.org/t7029-combat-carmina-v-s-kli-cti) | 1 | 3 | 6 | 2 |
| [Constantïn, Raziël, Gig'Gal et Kahunaruku](https://www.lemondededuralas.org/t6780-combat-constantin-vs-raziel-gig-gal-et-kahunaruku) | 7 | 35 | 35 | 7 |
| [Dame Ara et les Mammouths](https://www.lemondededuralas.org/t6408-traque-dame-ara-a-la-recherche-des-mammouths-termine) | 12 | 33 | 48 | 0 |
| [Raziël et Nymeris](https://www.lemondededuralas.org/t6956-duel-raziel-vs-nymeris) | 2 | 4 | 4 | 0 |
| [La piste rouge](https://www.lemondededuralas.org/t6750-swenjah-la-piste-rouge-pw-constantin-raziel) | 1 | 15 | 15 | 2 |
| [Sslozmek, Carmina et Melhyndil](https://www.lemondededuralas.org/t5885-combat-sslozmek-hann-contre-carmina-von-darken-melhyndil) | 3 | 14 | 16 | 3 |
| [La bataille de l’Oasis](https://www.lemondededuralas.org/t2780-event-5e-anniversairela-bataille-de-l-oasis) | 2 | 48 | 66 | 4 |
| [Eyara et Nina-Lou](https://www.lemondededuralas.org/t5268-auto-duel-eyara-contre-nina-lou) | 3 | 21 | 22 | 6 |
| [Cthonyak et Elijah](https://www.lemondededuralas.org/t4201-duel-cthonyak-chathoth-contre-elijah-arturson) | 1 | 3 | 4 | 0 |
| **Total** | **34** | **182** | **222** | **26** |

Une fiche de combattant comporte une vitalité ou une mention explicite de mort, une vitesse et des dégâts. Les créatures et entités identifiables dans un combat attesté peuvent également avoir une fiche à vitalité seule : un nombre de points de vie, `3500 PV`, `3 vies`, `{2 vie}`, avec ou sans capacités reconnues. Les valeurs sont conservées sans ajouter de vitesse ou de dégâts. Ces fiches ne participent pas aux sommes de vitesse. Les fiches incomplètes de joueurs et les trois engins de siège de l’Oasis gardent le traitement antérieur. Un personnage peut avoir une fiche sans portrait.

Une fiche entièrement barrée à zéro point de vie est exclue de la somme, comme une fiche marquée K.O. ou MORT. Si elle est barrée avec des points de vie positifs, le calcul automatique est suspendu. En combat, la V4.20 peut aussi reconnaître un K.O. sur une fiche complète à zéro de vitalité sans mention explicite. L’interprétation tient compte du type de fiche, des annotations et de certaines invocations intouchables. Les mentions entre accolades comme `{PNJ}` ou `{Invocation}` sont séparées du nom pour la recherche du portrait.

Les listes à étoiles, les bonus de dé et les anciennes puces mal formées sont lus lorsque les limites de chaque ligne sont reconnaissables. Un texte ambigu reste visible sous la fiche. Les capacités et les vitesses d’un spoiler ne servent jamais à compléter le groupe. La présence d’un bandeau indique que le titre et la valeur ont été lus. Une somme fiable exige aussi des limites et des vitesses individuelles sans ambiguïté.

## Titres de combat et cartes de Lame

Le [duel d’Holith](https://delta-delete.github.io/duralascombat/simulateur/?exemple=duel) permet de comparer le titre du forum et le nouveau bandeau noir et or avec les trois Lames. Le HUD habille la classe `titre` lorsqu’elle annonce un combat, un duel, une opposition ou un tour dans un message avec des fiches reconnues. Il garde les liens des mentions sur le forum. Les couleurs des noms des combattants dépendent des classes de race présentes dans le message. Une mention et un nom de combattant sont deux éléments distincts. Pour les anciens personnages, le HUD identifie les portraits à partir du nom dans la fiche.

L’aperçu conserve l’alignement centré et les fonds de bloc écrits avec un simple `background-color` hexadécimal. Il affiche jusqu’à 24 images HTML ou BBCode en HTTPS depuis 2img.net, i.servimg.com, zupimages.net, i.ibb.co et i.imgur.com. Ces hébergeurs reçoivent les requêtes des images, sans l’adresse de la page. Les fichiers JPEG, PNG, GIF et WebP doivent avoir une adresse directe sans paramètres. Le texte du combat reste dans l’onglet. Sur le forum, les images du message restent celles de l’arbitre.

## Légende du combat

Chaque message de combat reconnu reçoit une légende sous ses fiches. Le rappel replié affiche une fois chaque état présent dans le tour et regroupe « Imblocable utilisé » avec « Utilisé ». Le bouclier brisé reste visible sur la capacité et dans la légende ouverte. Sur petit écran, toucher « Légende » pour lire tous les libellés, les statistiques et les trois immunités.

[Essayer le rappel dans le simulateur](https://delta-delete.github.io/duralascombat/simulateur/?exemple=legende)

Le juge conserve `<li class="capacité_spéciale">`. Seules les classes ajoutées à cette base changent le symbole.

| Classe supplémentaire | État sur la fiche |
|---|---|
| Aucune ou `active` | Actif |
| `imblocable` | Imblocable |
| `inactive` | Inactif |
| `imblocable inactive` | Imblocable inactif |
| `utilisée` | Utilisé |
| `imblocable utilisée` | Imblocable utilisé |
| `bloquée` | Bloqué |
| `volée` | Volé |

Si les classes se cumulent, « Volé » a priorité sur « Bloqué », puis viennent « Utilisé » et « Inactif ». Les mentions particulières `blocage`, `exorcisme`, `dérobade`, `non_applicable` et `non_réalisable` restent gérées par le forum.

## Annotations, Aura et noms libres

Les précisions comme « météo glaciale » se placent sous le nombre. Une ancienne valeur barrée reste visible et les bonus courts comme « (+20%) » restent à côté de la valeur. Si la place manque, une statistique entière peut passer à la ligne suivante avec son icône. Le HUD conserve les commentaires et les valeurs saisis par le juge, sans recalculer les effets.

L’Aura apparaît entre la vitalité et la vitesse avec son propre orbe dans la fiche et dans la légende ouverte. Le code habituel `<span class="bestiaire-champ">Aura</span> : <strong class="aura">2000</strong>` suffit. Une aura barrée reste barrée. Elle ne modifie ni le statut K.O. ni la vitesse du camp. « Aura exaltée » conserve sa précision.

Un nom libre en gras peut ouvrir une fiche complète avec le séparateur de combat habituel. Le registre sert à retrouver une illustration. Une fiche inconnue reste lisible sans portrait.

Après une fiche complète, une ligne isolée comme `<strong class="hybride">Image de Dame Ara</strong> : <strong class="vitalité">1000</strong>` reçoit le même style de nom et de vitalité. Le nom peut aussi être écrit en gras sans classe. Cette fiche à PV seuls ne reçoit ni portrait, ni vitesse, ni dégâts. Son absence de vitesse ne coupe pas le calcul du camp. Si la suite contient une statistique incomplète, le HUD laisse le message intact.

## Traques et anciennes mises en page

Le HUD reconnaît également les traques qui utilisent un titre centré « Début du combat » ou « Tour 2 du combat », un « VERSUS » centré entre tirets et les deux lignes de vitesse du joueur et des ennemis. Dans ce contexte, les noms en gras et les libellés de vitesse et dégâts en texte simple suffisent si les trois valeurs conservent leurs classes. Les lettres A, B, C… peuvent distinguer des exemplaires d’un même PNJ ou d’une créature.

Une liste de capacités identifiées peut suivre directement les dégâts. Un seul retour à la ligne neutre entre le nom et les points de vie est accepté avec le deux-points. Les vitesses saisies par le juge restent prioritaires.

Une ligne « Mirage » suivie de sa vitalité reste visible comme protection si elle suit directement une fiche portant la capacité du même nom. Elle ne compte ni comme combattant ni dans la vitesse du camp. Le HUD reconnaît également « Versus » dans le séparateur de combat.

## Anciens combats

L’[extrait de la Clairière des Centaures](https://delta-delete.github.io/duralascombat/simulateur/?exemple=clairiere) montre les pictos d’Eressëa et du Seigneur de guerre. Sur le forum, les balises `i.icon` placées immédiatement avant le nom restent devant lui, dans le même ordre, avec leurs classes et leur titre. Le thème du forum fournit les pictos et les couleurs de race. Le simulateur reprend les images d’origine pour `commandant` et `boss`. Les autres pictos dépendent du thème.

Le HUD reconnaît les noms de camp `titrerace` et `equipe`, les anciens « Contre » dans `titre2` ou un bloc à bordure inférieure, les traits de combat et les gains par tour en `récompense`. Un modificateur de vitesse suspend le calcul automatique. Le total écrit par le juge reste affiché. Les engins de siège gardent leur présentation d’origine.

Une `bestiaire-séparation` nécessite un titre de combat explicite et une fiche complète de chaque côté. Si une ligne de vitesse ou de dégâts reste sans fiche ou si la séparation est ambiguë, le HUD rétablit le message entier. Le simulateur le signale. Les citations, signatures et spoilers restent à l’écart. Une description de capacité en texte libre peut rester à sa place sous les statistiques. Aucun message enregistré sur le forum n’est réécrit.

## PNJ, compagnons, familiers et invocations

Dans la galerie, filtre par catégorie, par groupe ou par présence d’un portrait. Les valeurs sont des relevés des fiches et combats indiqués sous chaque carte. Le lien **Source** permet de vérifier l’origine des chiffres. Les statistiques et effets varient selon le combat. Le HUD du forum affiche toujours les données écrites par l’arbitre. Pour Circaën et Anor, les tirets signalent l’absence de valeurs personnelles confirmées.

Les neuf invocations avec relevé sont disponibles sans illustration. Depuis la galerie ou le [simulateur](https://delta-delete.github.io/duralascombat/simulateur/), choisis **Ajouter un portrait**, importe une image ou un lien HTTPS dans l’atelier, ajuste le cadrage puis enregistre et exporte. La sauvegarde reste locale jusqu’à publication du paquet. Un nom inconnu comme Kyrn’Vjaal reste affiché sans autre attribution.

Les deux Adeptes du Dragon ont besoin de la précision **(Tour Blanche)** ou **(Tour Noire)**. Le moteur reconnaît les numéros et les annotations de PNJ, par exemple `Pillard Swen’jah 1 (Ralliement)`. Il associe aussi [Constantïn](https://www.lemondededuralas.org/t6780-combat-constantin-vs-raziel-gig-gal-et-kahunaruku) à Constantïn Von Darken, [Reine Saigneuse et Le Pèlerin](https://www.lemondededuralas.org/t5885-combat-sslozmek-hann-contre-carmina-von-darken-melhyndil) à Carmina Von Darken et Sslozmek Hann respectivement. Le texte d’origine est conservé.

## Essayer un message d’arbitre

1. Dans le simulateur, choisis un exemple ou colle le HTML d’un seul message dans **Message de l’arbitre**. Le bouton **Effacer** permet de repartir de zéro. **Annuler** rétablit le texte juste après un effacement involontaire.
2. Modifie le texte pour voir le résultat immédiatement. **HUD** et **Original** comparent les deux présentations du message. **Mobile** limite la largeur de la fiche à 390 pixels. Déplie **Détail du combat** pour voir les portraits associés, les K.O. et le calcul des vitesses. **Ajuster** ouvre le portrait dans l’atelier.
3. Récupère le texte saisi avec **Copier le code** avant de fermer l’onglet. La copie contient le texte de la zone de saisie, y compris les éléments neutralisés dans l’aperçu. Vérifie le code avant de l’utiliser sur le forum.

Le simulateur charge le moteur et les portraits publiés. Le texte saisi reste dans l’onglet. Il ne modifie ni le registre ni les messages du forum. Les couleurs sont simulées. Les liens restent inactifs dans l’aperçu et seuls les formats BBCode courants sont interprétés. Le simulateur accepte jusqu’à 100 000 caractères. Une fiche isolée peut être prévisualisée même si le message n’a pas encore de repère de combat. Un avertissement le précise. Le rendu final dépend aussi des transformations et des réglages de Forumactif.

### Noms et équipes

Les noms et alias exacts sont prioritaires. Une variante d’accent, d’apostrophe ou de tiret doit donner un résultat unique. Les indicateurs tels que `Loup du Nord 2`, `Loup du Nord n° 3`, `[Invocation] Œil volant` ou `Aigle (Familier)` peuvent retrouver une illustration existante. Le nom de l’arbitre reste affiché tel quel. Un nom inconnu ou ambigu conserve sa fiche sans portrait. Un numéro ajouté à un pseudo ne suffit jamais à lui associer le portrait d’un joueur.

Pour demander une somme, écrire par exemple `<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em>` avant les combattants du camp. Séparer deux camps avec `<div class="combat-séparation">Contre</div>`. Le bandeau ouvre un groupe. Les fiches qui suivent sont prises en compte jusqu’à « Contre », un trait horizontal, un nouveau bandeau ou la fin du bloc. Le séparateur `[===]` entre deux alliés et les trois cartes de Lame du duel ne changent pas le groupe. Dans cet exemple, le calcul retrouve 89 + 102 = 191. Les personnages explicitement K.O. sont exclus. Les compagnons et invocations ayant leur propre fiche sont comptés comme tout autre combattant. Un modificateur ambigu ou une limite incertaine suspend le calcul. Un nombre saisi par l’arbitre reste inchangé, même si le simulateur signale un écart. Cet outil contrôle l’affichage et les sommes simples. Il ne résout pas les effets des capacités.

## Les portraits en combat

Mesures des premiers lots de la V4, avant l’extension du registre. Les 124 portraits de joueurs optimisés pèsent **2,32 Mo au total**, avec moins de 80 Ko par image. Le portrait de Vahresh reste inchangé. Les 212 illustrations du bestiaire pèsent 9,64 Mo. Les 32 portraits des renforts pèsent 1,15 Mo, soit moins de 80 Ko chacun. Une page de combat demande uniquement les images des combattants reconnus. Le navigateur peut différer le chargement des portraits éloignés de l’écran. Le gain varie donc selon la page et le cache du navigateur.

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
| [Galerie des PNJ et renforts](https://delta-delete.github.io/duralascombat/renforts/) | Consulter les fiches, leurs sources et les portraits à compléter |
| [Galerie du bestiaire](https://delta-delete.github.io/duralascombat/bestiaire/) | Rechercher une créature dans la galerie, filtrer par lot et comparer les cadrages |
| [Suivi du bestiaire](https://delta-delete.github.io/duralascombat/suivi/) | Repérer les nouvelles fiches du forum qui attendent un portrait et exporter le relevé |
| [Configuration](https://delta-delete.github.io/duralascombat/config.json) | Vérifier le mode de diffusion publié |

Dans l’archive décompressée, ouvrir `duralascombat/installation/index.html` pour retrouver le script et préparer une configuration, même hors ligne. Les boutons de génération et de téléchargement préparent les fichiers sur ton appareil. Ils n’envoient rien à GitHub ou à Forumactif.

## Vérifier le portrait d’un joueur

Dans la galerie, rechercher un personnage ou ouvrir un lien direct comme [Nymeris](https://delta-delete.github.io/duralascombat/joueurs/?portrait=nymeris). Quand il reste un seul résultat en mode **Fiche**, la galerie tente de lire la fiche publique du personnage. **Actualiser** relance cette lecture. En cas d’indisponibilité, le relevé reste visible. Il contient les statistiques de 123 personnages. Mia et Hécate Selene n’avaient pas activé leur fiche au moment du relevé. Les tirets signalent l’absence de valeurs.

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

Pour ajouter un joueur, ouvre **Identité**, choisis **Joueurs** puis renseigne son numéro de profil ou son lien public (par exemple `909` ou `https://www.lemondededuralas.org/u909`). Seul le numéro figure dans le registre exporté. Vérifier l’identité avant toute association, notamment si un compte a changé de personnage. Pour une nouvelle créature, choisis **Bestiaire** puis saisis son nom ou un alias tel qu’il apparaît sur le forum. Un nom ambigu demande une vérification manuelle. Seules les fiches publiques au format reconnu sont prises en charge.

Dans l’atelier, trois commandes permettent de choisir les données de l’aperçu.

- **Actualiser** tente de lire la fiche publique du forum. La lecture directe dépend des autorisations du navigateur et du serveur du forum.
- **Coller une fiche** accepte le texte ou le HTML d’une seule fiche. Si la lecture directe échoue, ouvrir la fiche sur le forum puis coller son contenu dans l’atelier.
- **Revenir au relevé** rétablit les données du 21/12/2026 pour le portrait sélectionné.

Les données actualisées ou collées restent temporaires, séparément pour chaque personnage dans l’onglet ouvert. Recharger ou fermer l’onglet les efface. Ces essais ne modifient ni le relevé publié ni les messages du forum.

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

Le lanceur intégré au forum consulte la configuration avant de charger le moteur. En mode essai, le lien permet aux lecteurs déjà autorisés de prévisualiser le HUD. Ce paramètre ne protège aucune donnée privée. Pour restreindre strictement le test au staff, utiliser les autorisations du forum et prévoir de les élargir plus tard.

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

## Mettre à jour un portrait

À l’ouverture, l’atelier complète une ancienne sauvegarde locale avec les lots entièrement absents, les nouvelles fiches de renforts et les alias compatibles. Les suppressions effectuées après la migration restent enregistrées. Les images, les alias et les cadrages déjà retouchés sont conservés. L’atelier garde la trace des lots supprimés en entier dans la copie locale et sa sauvegarde JSON. Cette information reste privée. Une ancienne copie sans trace de suppression reçoit les lots absents comme lors d’une première migration. Lorsqu’un nom, un alias ou un identifiant entre en conflit avec une fiche existante, le lot concerné attend la correction du conflit. Les autres lots sont disponibles normalement.

Sur un navigateur sans sauvegarde, l’atelier lit directement le registre du site. À l’ouverture ou à l’importation d’une sauvegarde, l’atelier reconnaît les anciennes images officielles par leur adresse exacte ou, pour les 24 créatures historiques intégrées au JSON, par leur empreinte. Seule leur adresse change. Les images personnalisées sont conservées. Les WebP officiels restent liés au site et demandent une connexion pour être chargés. La commande **Recharger le site** remplace la copie locale après confirmation. Avant de l’utiliser pour récupérer les retouches d’un autre MJ, exporter une sauvegarde JSON de son travail.

1. Ouvrir le portrait, régler le cadrage et vérifier le rendu. Choisir **Enregistrer ici**. Ouvrir **Exporter** pour relire les différences avec le site.
2. Conserver une **sauvegarde JSON** pour reprendre le travail dans l’éditeur.
3. Dans **Exporter**, choisir le paquet pour le forum. Ajouter le contenu extrait au site en conservant les dossiers `art/`, `webp/` et `uploads/` existants. Le paquet inclut le registre et les nouvelles images importées. Une illustration qui écraserait un original du bestiaire est placée dans `uploads/`. Les WebP déjà sur le site et les images externes restent des liens.
4. Incrémenter la révision dans `config.json` quand des fichiers sont remplacés, par exemple de `4.8.1` à `4.9.0`. Publier la révision en même temps que les fichiers ou en dernier.

L’éditeur ne donne aucun droit GitHub. Dans un sujet du staff, le cadre HTML proposé par l’outil d’installation permet les retouches locales. La publication et la saisie du jeton sont réservées à l’atelier officiel ouvert dans son propre onglet.

## Dépannage et sources

Si le HUD ne s’affiche pas, vérifier le mode, le numéro du sujet, le paramètre d’essai, les autorisations et l’absence de second script. Le site doit être accessible en HTTPS et permettre les lectures depuis le domaine du forum. Si les fichiers essentiels ne chargent pas, le message conserve sa présentation d’origine. Un portrait absent laisse la fiche sans illustration. La feuille de style doit conserver son commentaire final `/* duralas-hud:2.6 */`.

Pour le moteur du dépôt, suivre le [guide des sources](src/README.md). Utiliser `npm run build` puis `npm run check` avec Node.js 24.

### Ancienne archive de fabrication des ressources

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

Références techniques — [Gestion des codes JavaScript Forumactif](https://forum.forumactif.com/t311791-gestion-des-codes-javascript), [désactivation d’un script](https://forum.forumactif.com/t412553-mise-a-jour-forumactif-evolution-de-notre-gestion-des-codes-javascript), [configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [gestion des scripts tiers](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html).

Les [originaux et crédits des PNJ](https://delta-delete.github.io/duralascombat/renforts/sources/) reprennent les attributions indiquées dans le bestiaire. Les images des compagnons proviennent des publications du forum sur [Lyllith](https://www.lemondededuralas.org/t5310-les-secrets-de-carmina), [Zu’kun Gal](https://www.lemondededuralas.org/t5975-fiche-gig-gal-nam-kal) et [Ki-Gar](https://www.lemondededuralas.org/t1384p100-atelier-de-fusion). [Dougal Keane](https://www.lemondededuralas.org/u9rpgsheet) et [Circaën](https://www.lemondededuralas.org/u952) utilisent les images de leurs profils. Anor est représenté par son emblème.

Les illustrations de Vahresh et Dilon viennent des travaux antérieurs du projet. Les autres portraits proviennent de l’[annuaire des personnages](https://www.lemondededuralas.org/memberlist), du [duel d’Holith](https://www.lemondededuralas.org/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan) et du [bestiaire de Dùralas](https://www.lemondededuralas.org/t556-bestiaire-de-duralas). La présentation reprend le [style de combat de Smilodon](https://github.com/Delta-Delete/Smilodon/blob/main/Combat/FdC.css).
