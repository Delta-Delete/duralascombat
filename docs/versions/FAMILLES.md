# Quelles exceptions du HUD peut-on généraliser ?

Le [registre de la 5.38](../../src/legacy/adresses.js) attribue **135 règles à 452 messages dans 164 sujets**. Parmi ces règles, 117 visent un seul sujet et 18 en visent plusieurs. La récurrence aide à choisir une forme à étudier. Elle ne suffit pas pour l’autoriser sur tout le forum.

## Mesurer le périmètre

Depuis la racine du dépôt, ces commandes consultent le [classement](../../scripts/familles-archives.mjs). La dernière suppose que les [trois lots de référence](../../tests/README.md#corpus-privé) sont décompressés dans le dossier parent.

```sh
node scripts/familles-archives.mjs
node scripts/familles-archives.mjs --json
node scripts/familles-archives.mjs --corpus ..
```

Le mode JSON détaille chaque règle et chaque cumul. L’option `--corpus` vérifie les empreintes des trois manifestes, puis recherche les couples sujet/message. Elle n’ouvre aucun message. Pour tester le rendu, utiliser `npm run validate:tous -- ..`.

### État du registre en 5.38

| Cause principale | Règles | Sujets | Messages ciblés | Présents dans les trois lots réunis |
| --- | ---: | ---: | ---: | ---: |
| Rencontres à plusieurs particularités | 14 | 22 | 94 | 0 |
| Capacités, bonus et états | 23 | 25 | 68 | 31 |
| Doubles et protections | 13 | 24 | 52 | 12 |
| Statistiques et libellés | 18 | 23 | 46 | 0 |
| Fiches prises dans des listes | 18 | 19 | 43 | 16 |
| Lecteur de dernier recours | 1 | 17 | 43 | 43 |
| Captures et apprivoisement | 12 | 15 | 41 | 2 |
| Noms, rôles et compagnons | 13 | 13 | 36 | 0 |
| Titres, camps et séparations | 14 | 14 | 27 | 9 |
| Rayures et retraits | 9 | 9 | 20 | 1 |
| **Total distinct** | **135** | **164** | **452** | **100** |

Une règle reçoit une seule cause principale. Une adresse peut en cumuler plusieurs. Le total déduplique les sujets et messages, y compris les 17 adresses présentes dans plusieurs familles. Sur les 452 adresses, 430 ont une seule règle, 21 en ont deux et une en a trois, soit 475 associations.

Les 1 887 messages des lots AUD003, AUD006 et AUD008 recoupent **100 des 452 adresses ciblées** (22,1 %) et 24 des 135 règles. Les 352 autres adresses peuvent disposer de tests fictifs ou d’autres relectures. Une adresse commune ne garantit pas que son HTML exerce toutes les branches du lecteur. Cette mesure porte sur le registre de toutes les années. La couverture des combats depuis 2024 demande un inventaire distinct fondé sur la date de chaque message.

## Priorités de généralisation

| Ordre | Cas vérifiables en 5.38 | Forme à tester hors des adresses connues | Limite à conserver |
| --- | --- | --- | --- |
| 1 | [Capacités après une barre oblique](../../src/legacy/capacites-barre.js) · 8 messages dans 2 sujets, les 8 dans les lots | Une rubrique suivie de `/`, puis une vraie liste de capacités du même acteur et une fin de liste certaine. [Tests du Paria et de la métamagie](../../tests/archives/groupes-pouvoirs.test.mjs) | Une barre seule ne crée aucun effet. Le pouvoir « Vitesse » ne doit pas devenir une statistique. |
| 2 | [Jauges d’apprivoisement](../../src/legacy/jauges.js) · 16 messages dans 3 sujets, aucun dans les lots | Distinguer le taux par le titre de la rencontre, le libellé et la capacité, indépendamment de l’espèce. Ajouter des témoins réels aux [cas fictifs](../../tests/archives/jauges.test.mjs) avant d’élargir. | Un pourcentage isolé peut représenter des PV. Un taux de 0 % ne prouve aucun K.O. |
| 3 | [Listes ouvertes](../../src/legacy/listes-ciblees.js) · les 5 règles de ce lecteur couvrent 11 messages dans 5 sujets, 3 dans les lots | Distinguer la fiche prise dans une liste de la fiche prise en fin de puce. Comparer les contrôles du [lecteur de triplets](../../src/legacy/suites-duel.js) aux [cas ciblés](../../tests/archives/listes-ouvertes.test.mjs). | Exiger le nom, les trois valeurs et une borne visible. Refuser les exemples, les citations et toute coupure qui déplacerait un effet vers le mauvais camp. |

Le [dernier lecteur](../../src/legacy/archives-ciblees.js) intervient sur 43 adresses, dont dix avec une autre règle. Il regroupe des structures hétérogènes. Le [Manoir](../../src/legacy/manoir.js) répète au contraire une même rencontre dans six sujets. Ses 32 tours partagent des conventions de noms et de butin. Ces deux volumes justifient un examen par forme avant toute ouverture.

## Contrôle avant retrait

Sur une copie du moteur 5.38, chaque association présente dans les trois lots a été neutralisée séparément en mémoire. Sur les 115 essais en prévisualisation locale, la première différence porte sur le nombre de fiches dans 69 cas, le nombre de lignes dans 13, les alertes dans 6 et le HTML dans 14. Sur les 14 messages à plusieurs règles de ces lots, le retrait simultané de leurs règles change toujours le rendu.

Pour les 13 essais sans différence sur le message original, une variante fictive révèle encore l’utilité de la règle. Cela concerne sept [lectures finales](../../tests/archives/dernier-lecteur.test.mjs), trois [bonus Dartiques](../../tests/archives/bonus-colores.test.mjs), deux [Mirages de Dame Ara](../../tests/archives/protections.test.mjs) et une [fin de groupe de Rejetons](../../tests/archives/renforts.test.mjs). Ces essais ponctuels complètent le recensement des adresses. Le script d’inventaire ne désactive aucune règle.

Pour chaque nouvelle forme, vérifier le rendu sur le message confirmé, une autre adresse, une variante ambiguë et un message antérieur à 2024. Comparer aussi les états, les chiffres, les alertes, la deuxième lecture et le retour aux nœuds initiaux. Laisser les anciens cas ambigus au format natif. Quand une règle entre ou sort du registre, actualiser sa famille. Les [tests du classement](../../tests/archives/familles-archives.test.mjs) signalent les oublis, les doublons et les règles retirées.
