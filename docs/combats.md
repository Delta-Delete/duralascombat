# Lire et préparer un combat

[Guides](README.md) · [Simulateur](https://delta-delete.github.io/duralascombat/simulateur/) · [Galeries et portraits](portraits.md)

Sur la branche de développement, le titre « Hors combat » ne suffit plus à activer le HUD. Un duel ou un tour identifié dans le même message reste lisible. Le simulateur indique « Aperçu isolé » quand il montre une fiche sans repère de combat.

Le thème de Dùralas barre certains blocs entiers. Sur la branche de développement, un combattant explicitement vaincu peut garder les PV positifs publiés par le juge. Le HUD conserve alors la vitesse publiée et laisse le calcul automatique en attente si le groupe est incertain. Une statistique barrée individuellement reste une correction à contrôler. Les états absents restent signalés dans la légende.

## Diagnostic sur le forum

À partir de la 5.48, ouvre **Diagnostiquer un sujet du forum** dans le [simulateur](https://delta-delete.github.io/duralascombat/simulateur/). Colle le lien du sujet ou du message puis choisis **Ouvrir le diagnostic**. Le nouvel onglet conserve la page et l’ancre numérique. Le raccourci retire les paramètres du lien collé, notamment les identifiants de session. Le brouillon du simulateur reste en place.

Pour ouvrir le panneau directement, ajoute `?hud=diagnostic` devant le `#` de l’adresse. Avec d’autres paramètres, utilise `&hud=diagnostic`. Remplace tout paramètre `hud` existant. Par exemple, `/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan#159929` devient `/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan?hud=diagnostic#159929`. Le numéro de page doit bien correspondre au message recherché.

| Indication | Point à vérifier |
| --- | --- |
| Lu | Les fiches ont été rendues. Les calculs de l’arbitre et les règles du jeu ne sont pas validés par cet indicateur. |
| Lecture partielle | Certains blocs sont restés dans le texte. Les boutons **Fiche 1**, **Fiche 2** et suivants mènent aux fiches concernées quand le lecteur les a identifiées. Une reprise peut aussi être partielle à l’échelle du tour. |
| Lecture refusée | Le moteur a rétabli le message. Lis le motif, puis le repère de vitalité s’il existe. |
| Format d’origine | Le message présente des indices de combat mais aucune fiche n’a été rendue. Vérifie le contexte et les balises signalées avant de modifier le message. |
| À vérifier | Le rendu est conservé. Relis la légende du combat pour le détail des vitesses, états ou doublons signalés. |

**Voir** réduit le panneau et place le message en haut de la fenêtre. Les numéros suivent l’ordre des messages admissibles sur la page, y compris les récits sans entrée dans le panneau. **Vitalité n° 2** indique la deuxième balise de vitalité visible retenue dans ce message. Elle peut faire partie d’un effet. Les indices ne justifient pas, à eux seuls, une correction.

Quand la liste mélange lectures sans alerte et cas à examiner, le bouton **À vérifier uniquement** est activé au départ. Désactive-le pour tout voir. Clique sur **Diagnostic** pour replier ou rouvrir le panneau. La touche Échap le replie quand le focus est dedans. La croix ferme l’outil et retire son paramètre de l’adresse lorsque le navigateur l’autorise.

Le bilan couvre la page ouverte. Un lecteur qui peut déjà consulter un sujet peut demander ce diagnostic. Il n’accorde aucun accès supplémentaire. Aucune copie des messages n’est envoyée par l’outil, aucun rapport n’est publié. Les zones protégées, les messages datés avec certitude d’avant 2024 et les rubriques identifiées comme Stàralas restent hors bilan. Le mode normal du forum conserve ses règles. Le diagnostic ne s’ouvre pas dans les sections exclues ni sur les annonces de fiches de statistiques. Il dépend du chargement du lanceur et du moteur.

## Essayer un message d’arbitre

1. Dans le simulateur, choisis un exemple ou colle le HTML d’un seul message dans **Message de l’arbitre**. Le bouton **Effacer** permet de repartir de zéro. **Annuler** rétablit le texte juste après un effacement involontaire.
2. Modifie le texte pour voir le résultat immédiatement. **HUD** et **Original** comparent les deux présentations du message. **Mobile** limite la largeur de la fiche à 390 pixels. Déplie **Détail du combat** pour voir les portraits associés, les K.O. et le calcul des vitesses. **Ajuster** ouvre le portrait dans l’atelier.
3. Récupère le texte saisi avec **Copier le code** avant de fermer l’onglet. La copie contient le texte de la zone de saisie, y compris les éléments neutralisés dans l’aperçu. Vérifie le code avant de l’utiliser sur le forum.

Le simulateur charge le moteur et les portraits publiés. Le texte saisi reste dans l’onglet. Il ne modifie ni le registre ni les messages du forum. Les couleurs sont simulées. Les liens restent inactifs dans l’aperçu et seuls les formats BBCode courants sont interprétés. Le simulateur accepte jusqu’à 100 000 caractères. Une fiche isolée peut être prévisualisée même si le message n’a pas encore de repère de combat. Un avertissement le précise. Le rendu final dépend aussi des transformations et des réglages de Forumactif.

### Comprendre le diagnostic

Le simulateur indique le lecteur qui a produit les fiches. **Lecture isolée** signifie que les statistiques sont lisibles dans l’aperçu, sans garantir l’activation sur le forum. Le collage ne recrée ni la rubrique, ni la date de publication, ni tout le thème du forum.

**Hors lecture** compte les zones protégées, comme une citation ou un spoiler, sans en afficher le contenu. **Hors fiche** compte les vitalités et les libellés de statistiques restés dans le texte. Pour retrouver « Vitalité n° 2 », cherche la deuxième balise de vitalité du collage nettoyé. Vérifie la ligne indiquée avant de modifier le message. Une valeur isolée peut être volontaire.

### Noms et équipes

Les noms et alias exacts sont prioritaires. Une variante d’accent, d’apostrophe ou de tiret doit donner un résultat unique. Les indicateurs tels que `Loup du Nord 2`, `Loup du Nord n° 3`, `[Invocation] Œil volant` ou `Aigle (Familier)` peuvent retrouver une illustration existante. Le nom de l’arbitre reste affiché tel quel. Un nom inconnu ou ambigu conserve sa fiche sans portrait. Un numéro ajouté à un pseudo ne suffit jamais à lui associer le portrait d’un joueur.

Pour demander une somme, écrire par exemple `<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em>` avant les combattants du camp. Séparer deux camps avec `<div class="combat-séparation">Contre</div>`. Le bandeau ouvre un groupe. Les fiches qui suivent sont prises en compte jusqu’à « Contre », un trait horizontal, un nouveau bandeau ou la fin du bloc. Le séparateur `[===]` entre deux alliés et les trois cartes de Lame du duel ne changent pas le groupe. Dans cet exemple, le calcul retrouve 89 + 102 = 191. Les personnages explicitement K.O. sont exclus. Les compagnons et invocations ayant leur propre fiche sont comptés comme tout autre combattant. Un modificateur ambigu ou une limite incertaine suspend le calcul. Un nombre saisi par l’arbitre reste inchangé, même si le simulateur signale un écart. Cet outil contrôle l’affichage et les sommes simples. Il ne résout pas les effets des capacités.

## Fiches de statistiques des membres

Dans le forum `f332` (Fiche de statistiques), un sujet ordinaire peut être rendu sans titre ou séparateur de combat. Le dernier forum du fil d’Ariane doit correspondre exactement à cette section ; le lecteur vérifie ensuite le statut du sujet dans le répertoire Forumactif. Les lignes marquées IMPORTANT, CRIÉE PUBLIQUE, les annonces et les sujets non classés restent intacts. Les archives et les autres sections ne reçoivent pas cette règle. Les nouveaux sujets ordinaires sont reconnus sans liste d’identifiants à maintenir.

Tous les éléments `.titre` visibles des sujets ordinaires utilisent la direction artistique des titres du HUD, même dans un message sans fiche chiffrée. Les titres des contenus protégés restent natifs. Les fiches de statistiques vérifiables sont présentées indépendamment. Les commentaires, listes de capacités ambiguës, tableaux d’équipement, blocs de code, citations, spoilers et signatures conservent leur contenu. Aucun total automatique n’est réécrit dans cette section. Les autres forums gardent en revanche les contrôles d’intégrité du moteur de combat.

Les libellés de statistiques utilisent indifféremment `span.bestiaire-champ` ou `strong.bestiaire-champ` dans les combats attestés. Les valeurs, capacités et mises en forme d’origine sont conservées ; les contrôles d’intégrité restent actifs.

## Reconnaître une fiche et ses capacités

Une fiche de combattant comporte une vitalité ou une mention explicite de mort, une vitesse et des dégâts. Les créatures et entités identifiables dans un combat attesté peuvent également avoir une fiche à vitalité seule : un nombre de points de vie, `3500 PV`, `3 vies`, `{2 vie}`, avec ou sans capacités reconnues. Les valeurs sont conservées sans ajouter de vitesse ou de dégâts. Ces fiches ne participent pas aux sommes de vitesse. Les fiches incomplètes de joueurs et les trois engins de siège de l’Oasis gardent le traitement antérieur. Un personnage peut avoir une fiche sans portrait.

Une fiche entièrement barrée à zéro point de vie est exclue de la somme, comme une fiche marquée K.O. ou MORT. Si elle est barrée avec des points de vie positifs, le calcul automatique est suspendu. En combat, la V4.20 peut aussi reconnaître un K.O. sur une fiche complète à zéro de vitalité sans mention explicite. L’interprétation tient compte du type de fiche, des annotations et de certaines invocations intouchables. Les mentions entre accolades comme `{PNJ}` ou `{Invocation}` sont séparées du nom pour la recherche du portrait.

Les listes à étoiles, les bonus de dé et les anciennes puces mal formées sont lus lorsque les limites de chaque ligne sont reconnaissables. Un texte ambigu reste visible sous la fiche. Les capacités et les vitesses d’un spoiler ne servent jamais à compléter le groupe. La présence d’un bandeau indique que le titre et la valeur ont été lus. Une somme fiable exige aussi des limites et des vitesses individuelles sans ambiguïté.

## Butin et vitesse d’équipe

Le [simulateur de butins](https://delta-delete.github.io/duralascombat/simulateur/?exemple=butin) montre des lignes de récompense entre plusieurs créatures. Le montant et la nature des gains restent du ressort de l’arbitre. On peut écrire le butin directement sur la ligne qui suit la fiche.

```html
Butin : x1 branche ensorcelée
<u>Butin ?</u> 2 os dorés + 2 défenses de pachyderme
<span class="bestiaire-champ">Butin</span> : x2 défenses de pachyderme
<u>Butin ? AU CHOIX :</u> x2 os dorés OU x1 défense de pachyderme
```

Chaque ligne illustre une variante. Un butin reconnu conserve les liens, les mentions barrées et les conditions écrites par l’arbitre. Il ne donne aucun état de capacité et n’arrête pas le décompte des vitesses. Un titre de récompenses collectives reste distinct des gains individuels. Le texte du message enregistré ne change pas.

Un total saisi reste prioritaire. Seul `auto` demande un calcul. Les K.O. reconnus et les protections Mirage ne contribuent pas au total. Si une vitesse dépend d’un effet complexe, saisir directement le total décidé par l’arbitre.

Pour une tourelle à l’arrêt, écrire `<strong class="vitalité">HORS-SERVICE</strong>` dans la fiche de l’invocation à la place du nombre de PV. La 5.23 exclut sa vitesse et conserve son statut sans lui attribuer un K.O. Si l’arrêt est conditionnel, le calcul reste en attente.

Dans les anciens duels, une ligne autonome de Mirage à PV positifs peut terminer le message juste après le combattant qui crée l’image rémanente. Une mention au milieu d’une capacité reste dans son texte. Les symboles de lames ♠, ♥, ♦ et ♣ sont lus sous forme de caractères ou d’images du forum.

La version 4.9 reconnaît également des séparateurs décoratifs, des titres de quête avec deux camps confirmés, des doubles nommés, des listes mal fermées et des groupes de monstres barrés. Le moteur restaure la présentation du forum si la lecture n’est pas sûre. Corriger la balise d’origine lorsqu’un attribut HTML contient par erreur une capacité ou le début d’un autre bloc. Le HUD n’exécute pas de balisage contenu dans un attribut.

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

La version 4.8 reconnaît aussi les mentions « 0 KO » et « Aucune capacité spéciale », certains titres à tiret et les séparateurs historiques. Les portraits de tournoi placés au-dessus du nom apparaissent en médaillon. Si l’image d’origine manque ou correspond à l’une des trois vignettes grises identifiées, le HUD reprend le portrait du registre quand il existe. Si aucune image ne fonctionne, la V5.11 conserve le lien du portrait sur le nom du combattant. Les noms de camps en minuscules peuvent servir de libellés de vitesse quand le titre confirme le nom du groupe. Seule une demande explicite de calcul automatique remplace une vitesse saisie.

Les fiches adverses en texte brut sont reconnues dans un combat déjà identifié, après la séparation des camps et une vitesse de groupe. Gardez les balises habituelles pour les nouveaux combats. Les passages ambigus, les spoilers et les engins de siège restent en dehors de cette conversion. Une fiche barrée dont la vitalité reste positive est signalée comme retirée.

## Séparateurs et pictogrammes des anciens tours

L’[extrait de la Clairière des Centaures](https://delta-delete.github.io/duralascombat/simulateur/?exemple=clairiere) montre les pictos d’Eressëa et du Seigneur de guerre. Sur le forum, les balises `i.icon` placées immédiatement avant le nom restent devant lui, dans le même ordre, avec leurs classes et leur titre. Le thème du forum fournit les pictos et les couleurs de race. Le simulateur reprend les images d’origine pour `commandant` et `boss`. Les autres pictos dépendent du thème.

Le HUD reconnaît les noms de camp `titrerace` et `equipe`, les anciens « Contre » dans `titre2` ou un bloc à bordure inférieure, les traits de combat et les gains par tour en `récompense`. Un modificateur de vitesse suspend le calcul automatique. Le total écrit par le juge reste affiché. Les engins de siège gardent leur présentation d’origine.

Une `bestiaire-séparation` nécessite un titre de combat explicite et une fiche complète de chaque côté. Si une ligne de vitesse ou de dégâts reste sans fiche ou si la séparation est ambiguë, le HUD rétablit le message entier. Le simulateur le signale. Les citations, signatures et spoilers restent à l’écart. Une description de capacité en texte libre peut rester à sa place sous les statistiques. Aucun message enregistré sur le forum n’est réécrit.

## PNJ, compagnons, familiers et invocations

Dans la galerie, filtre par catégorie, par groupe ou par présence d’un portrait. Les valeurs sont des relevés des fiches et combats indiqués sous chaque carte. Le lien **Source** permet de vérifier l’origine des chiffres. Les statistiques et effets varient selon le combat. Le HUD du forum affiche toujours les données écrites par l’arbitre. Pour Circaën et Anor, les tirets signalent l’absence de valeurs personnelles confirmées.

Les neuf invocations avec relevé sont disponibles sans illustration. Depuis la galerie ou le [simulateur](https://delta-delete.github.io/duralascombat/simulateur/), choisis **Ajouter un portrait**, importe une image ou un lien HTTPS dans l’atelier, ajuste le cadrage puis enregistre et exporte. La sauvegarde reste locale jusqu’à publication du paquet. Un nom inconnu comme Kyrn’Vjaal reste affiché sans autre attribution.

Les deux Adeptes du Dragon ont besoin de la précision **(Tour Blanche)** ou **(Tour Noire)**. Le moteur reconnaît les numéros et les annotations de PNJ, par exemple `Pillard Swen’jah 1 (Ralliement)`. Il associe aussi [Constantïn](https://www.lemondededuralas.org/t6780-combat-constantin-vs-raziel-gig-gal-et-kahunaruku) à Constantïn Von Darken, [Reine Saigneuse et Le Pèlerin](https://www.lemondededuralas.org/t5885-combat-sslozmek-hann-contre-carmina-von-darken-melhyndil) à Carmina Von Darken et Sslozmek Hann respectivement. Le texte d’origine est conservé.
