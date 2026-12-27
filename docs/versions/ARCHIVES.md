# Phase 3 · Exceptions des combats

La [référence 4.20](../../tests/fixtures/exceptions-4.20.json) contient **113 messages dans 43 sujets**. La révision de travail `5.0.0-dev.3` reconnaît désormais **14 de ces messages dans 5 sujets** par leur forme. Les **99 autres messages dans 38 sujets** restent dans le [registre des adresses](../../src/legacy/adresses.js).

Chaque adresse est un couple sujet/message. Un même tour peut nécessiter plusieurs traitements. La phase 5.1 comptait 116 associations avec 28 règles. La [revue 5.4](REVUE54.md) ramène ces nombres à 113 associations avec 27 règles sur les mêmes 99 couples. Les neuf tours de Zev, du Sphinx et de la guerre de faction ont chacun un contrôle de forme supplémentaire. Le [contrôle de l’inventaire](../../tests/archives/exceptions.test.mjs) vérifie les associations individuellement, y compris les cumuls, les adresses paginées et les variantes invalides.

La [5.22](PHASE522.md) ajoute cinq couples après la référence 4.20. Le registre passe à **104 adresses dans 41 sujets**, avec 118 associations et 30 règles. Deux duels de Saigo utilisent des enveloppes de ligne, un autre tour affiche deux tourelles hors service et deux tours de Lariela ont des capacités en italique. Chaque règle vérifie aussi la structure du message. La liste de référence reste inchangée.

La [5.25](PHASE525.md) ajoute 61 adresses dans 17 sujets. Le [registre](../../src/legacy/adresses.js) compte désormais **165 adresses dans 58 sujets**, 181 associations et 45 règles. Les deux tours du sujet 3041 combinent l’ordre des statistiques et une séparation en gras. Les [tests de ciblage](../../tests/archives/exceptions.test.mjs) vérifient les associations une par une, y compris les pages suivantes.

La [5.26](PHASE526.md) ajoute 127 adresses dans 51 sujets. Le registre atteint **292 adresses dans 109 sujets**, 309 associations et 87 règles. Les [tests du registre](../../tests/archives/exceptions.test.mjs) contrôlent chaque adresse, le rejet des adresses voisines et la compatibilité avec une fiche ordinaire. Le [rejeu des originaux](https://github.com/Delta-Delete/duralascombat/blob/coordination/revues/AUD-001-036.md) complète ces tests.

La [5.27](PHASE527.md) ajoute 98 messages sur 42 sujets. Le registre passe à **390 messages sur 146 sujets**, 413 associations et 125 règles. Les deux tours des trolls réutilisent leur adresse existante pour le Mirage. Les trois formats des espaces membres sont testés par structure, avec des exemples fictifs sans adresse réelle.

La [5.28](PHASE528.md) reconnaît les rubriques Bonus et Malus successives et vérifie certains totaux ennemis d’après la structure du tour. Le registre d’adresses de la 5.27 reste inchangé.

La [5.34](PHASE534.md) réutilise la règle de l’Avatar sur trois messages précis du Naga de l’Est. Le registre compte 400 couples sujet/message, 423 associations et 129 règles. Le choix du portrait des Nagas reste indépendant de cette exception.

La [5.37](PHASE537.md) ajoute les trois tours de Gealbhan face aux Zombies. Le registre passe à 403 couples sujet/message, 426 associations et 130 règles. La mention Infecté des Korbal et le point avant le bloc de code sont reconnus par leur structure.

La [5.38](PHASE538.md) ajoute 49 messages sur douze sujets et cinq règles. Le registre atteint 452 couples sujet/message, 475 associations et 135 règles. Les triplets complets en fin de puce sont reconnus par leur structure.

## Ce qui peut désormais fonctionner sur un autre sujet

| Format | Sujets de référence | Tours | Conditions |
| --- | --- | ---: | --- |
| [Capture en div](../../src/detection/candidat.js) | 4451 | 1 | Titre centré commençant par `[CAPTURE]`, séparateur VERSUS entre tirets et deux séries de valeurs en div. Le [lecteur](../../src/legacy/captures.js) contrôle les deux fiches avant conversion. |
| [Note du mercenaire](../../src/abilities/lecture.js) | 6891, 6972 | 7 | Mention isolée « N’utilise pas de dé », sous un titre de capacités. La ponctuation de présentation est séparée du texte. |
| [Note du démon de glace](../../src/abilities/lecture.js) | 5861 | 4 | Mention isolée « Disparaît si l’Abyssal est K.O. ». Aucun état actif ou utilisé ne lui est attribué. |
| [Préambule Entomothrope](../../src/abilities/lecture.js) | 7374 | 2 | Nom exact dans `strong.entomothrope`, retour à la ligne et puce de capacité reconnue. Le préambule reste distinct de l’effet. |

Ces trois derniers formats interviennent après lecture des statistiques en combat. Le texte seul ne déclenche pas le HUD. Le répertoire des fiches de membres conserve son traitement antérieur. Des [témoins ciblés](../../tests/archives/notes.test.mjs) vérifient les adresses d’origine, les sujets voisins et les variantes à laisser intactes.

## Pourquoi garder les autres adresses

Les nombres ci-dessous sont dédupliqués. Le tour 114023 compte dans la ligne des Mirages et déclenche aussi la règle Vynotyx. Le tour 115550 figure dans le lecteur final.

| Famille et tests | Tours | Risque si on l’étend telle quelle |
| --- | ---: | --- |
| [Dernier lecteur des archives](../../tests/archives/dernier-lecteur.test.mjs) | 43 | Deux triplets avec des parenthèses peuvent suffire, même dans un annuaire fictif. Le traitement des invocations, de « Dans la fosse » et d’« Atomisé » est limité aux tours concernés. |
| [Bonus colorés](../../tests/archives/bonus-colores.test.mjs) | 15 | Trois conventions pour les spoilers, les états et les lignes sans titre. Une couleur seule ne permet pas de trancher. |
| [Listes restées ouvertes](../../tests/archives/listes-ouvertes.test.mjs) | 13 | La réparation déplace des nœuds. Elle dépend des noms, de l’ordre des acteurs et de l’emplacement exact des effets. |
| [Renforts imbriqués](../../tests/archives/renforts.test.mjs) | 11 | Les puces d’un combattant peuvent contenir le début de la fiche suivante. Les groupes de rejetons et de diablotins ont des limites différentes. |
| [Mirages](../../tests/archives/protections.test.mjs) | 10 | Une erreur d’attribution modifie le statut auxiliaire et peut modifier la vitesse d’équipe. Une mention explicite d’Ehawee ne peut plus donner un bouclier à Dame Ara dans cette reprise. |
| [Vynotyx seul](../../tests/archives/protections.test.mjs) | 4 | Sur cinq tours au total, les lignes de Vynotyx sans indication d’état doivent rester indéterminées. Une extension donnerait le même traitement à des capacités ordinaires. |
| [Titre bloqué](../../tests/archives/notes.test.mjs) | 1 | Le titre et les états des puces peuvent se contredire. Le lecteur signale le doute au lieu de choisir un état pour tout le groupe. |
| [Arène et chaloupes](../../tests/archives/arene-et-chaloupes.test.mjs) | 2 | Dans un cas il faut sortir un combat entier d’une puce. Dans l’autre, il faut distinguer l’Esquive d’une Aura et garder les pilotes dans le spoiler. |
| [Vagues skarniennes](../../tests/archives/expeditions.test.mjs) | 5 | Le trait horizontal et les puces × ne suffisent pas à reconnaître un combat dans un récit. |
| [Grotte de la Tempête](../../src/legacy/tempete.js) | 19 | Les joueurs, les adversaires en couleur et le butin occupent des sections distinctes. Les chiffres du butin ne sont jamais des combattants. |
| [Dégâts avant vitesse](../../src/parser/combattant.js) | 7 | Inverser les champs complets évite de déplacer un bonus sur une autre statistique. |
| [Temple, Kelpis et Raie-Manta](../../tests/archives/roles-anciens.test.mjs) | 7 | La spécialisation précède les PV, une rubrique secondaire peut porter la séparation, une capacité peut contenir le camp suivant. |
| [Duel du livre enchanté](../../tests/archives/livre.test.mjs) | 5 | La portée d’une puce englobe deux camps et une invocation. Les lectures voisines restent inchangées. |
| [Ritournelle](../../tests/archives/ritournelle.test.mjs) | 3 | Les deux triplets du duel suivent l’ordre des noms. Le Barde garde les partitions de Virtuose dans leur volet. Une mention de blocage incertaine laisse sa fiche dans le texte. |
| [Contrat et famille Kelpi](../../tests/archives/contrat-temple.test.mjs) | 2 | Les invocations dépendent de leur porteur. Les Mirage n’ont que des PV. Les mêmes contrôles protègent les trois tours du temple déjà comptés ci-dessus. |
| [Isonades](../../tests/archives/isonade.test.mjs) | 5 | Les rubriques et les listes ont deux formes différentes. Le joueur, son allié et la créature doivent rester distincts. |
| [Partitions et aura](../../tests/archives/partitions.test.mjs) | 8 | Six tours avec des partitions imbriquées et deux avec une aura. Les chiffres des volets repliés ne créent aucune fiche. |

Le dernier lecteur partage les [zones réservées](../../src/detection/exclusions.js) avec le moteur principal. Les formulaires, profils, citations, signatures, blocs de code et zones éditables doivent rester intacts. Les puces imbriquées nécessaires aux anciennes réparations gardent un traitement spécifique.

## Vérification et limites

- La suite automatisée emploie des exemples inventés pour les 113 couples. Le [contrôle commun](../../tests/archive.mjs) vérifie le nombre de fiches, la légende, la stabilité au deuxième passage et la restauration des nœuds d’origine. Les captures exercent aussi le pilote du forum avec des ressources simulées.
- Six messages conservés avant conversion dans le rapport 4.14 ont été rejoués localement sur la 4.20 et la candidate, sur URL simple puis paginée. Les 20 fiches donnent le même HTML entre moteurs. La désactivation restaure les six messages. Les sources de ces messages ne sont pas publiées dans le dépôt.
- Les six couples contrôlés sur ces extraits sont **4632/119986**, **6158/146970**, **4212/115550**, **4894/126965**, **5581/135440** et **4451/117850**. Le cinquième conserve les alertes sur les titres répétés. Le dernier conserve une lecture partielle des capacités de Lashgob.
- Depuis la [phase 5.1](PHASE51.md), le corpus public permet de rejouer le HTML de 98 des 113 couples. Les 15 autres couples restent couverts par les seuls exemples synthétiques dans cette campagne. Ces essais ne mesurent ni la disposition graphique dans le navigateur, ni les permissions du forum.

### Relais avec I.D.A.

Les tableaux [AUD-001](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-001-archives-4.20.md) et [AUD-002](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-002-preaudit-4.21.md) mentionnent les mêmes **13 couples** de cet inventaire parmi les lectures partielles. Le résultat d’AUD-002 concerne une proposition distincte de la V5. Ces 13 tours demandent un contrôle ciblé sur la candidate.

| Sujet | Messages | À vérifier |
| --- | --- | --- |
| 1804 | 53822, 55430, 56559, 58827 | Spoiler d’apparence et acteur historique manquant |
| 2039 | 62820, 63078, 65739, 67167 | Comptage des triplets et acteurs sans classes |
| 4212 | 114988 | Fiches d’Axe et Saigo dans les listes |
| 4410 | 119052 | Diplodocus hors liste |
| 4451 | 117850 | Anciennes lignes en italique de Lashgob |
| 4840 | 124496 | Distinguer les engins de siège, laissés volontairement à part |
| 5578 | 135401 | Texte des capacités de la Poupée 1 |

La [passe sur les doublons](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/AUD-005-doublons.md) recoupe huit couples, dont les cinq tours de Vynotyx. Une répétition de nom ne prouve pas une duplication par le HUD. Vérifier les sources avant toute fusion.

## Pour la prochaine modification

1. Reproduire le problème avec un minimum de HTML et garder un sujet voisin, un message voisin et une variante ambiguë.
2. Tester la forme sur un nouveau sujet. Si le comportement dépend d’une connaissance du tour, garder le couple exact dans le registre. Ne jamais autoriser le sujet entier par défaut.
3. Vérifier les cas concernés et la restauration en lançant `npm run test:archives`, puis `npm run check`. Pour toute modification du moteur, [reconstruire le fichier distribué](../../src/README.md) et mettre à jour la révision.
4. Signaler les limites et la révision testée dans le [suivi](https://github.com/Delta-Delete/duralascombat/blob/coordination/SUIVI.md). L’audit du forum reste distinct de la publication.
