# Conserver un tour corrigé comme référence

Le [registre](../../tests/fixtures/regressions.json) complète les [trois lots historiques](../../tests/README.md#corpus-privé). Il démarre avec les 51 tours publics corrigés en 5.38, répartis sur 14 sujets et 24 pages après dédoublonnage des rappels. Le contrôle initial retrouve 402 fiches, 615 lignes individuelles, 50 K.O., 29 retraits, 182 portraits et 82 bandeaux. Les 94 alertes d’état non renseigné et les trois alertes de balise invalide sont attendues.

La [5.40](PHASE540.md) ajoute 74 tours du Tournoi des Petits Peuples, répartis sur 27 sujets et 30 pages de référence. Le registre atteint **125 tours et 550 fiches**. Chaque duel apporte deux fiches et aucune ligne de pouvoir. Les 148 médaillons réutilisent les images publiées dans les messages. La mesure `portraits` ne compte que les illustrations ajoutées par le HUD depuis le registre de portraits.

La [5.45](PHASE545.md) ajoute 29 tours de huit sujets. Les 22 duels et apprivoisements et les sept tours de Gealbhan produisent 98 fiches, 80 lignes individuelles, 20 K.O., 29 portraits et 23 bandeaux. Quatre états non renseignés restent visibles. Le registre atteint **154 tours et 648 fiches** sur 49 sujets et 62 pages de référence. Les trois groupes de témoins ont chacun une empreinte indépendante.

## Suivi automatique d’I.D.A.

Le contrôle `npm run check` lance le suivi quand une copie de la coordination est disponible. La commande `npm run ida:verifier` exige cette copie. L’étape de contrôle de GitHub sur `develop` lit les dossiers de la branche `coordination` en lecture seule et sans captures. Les [tests du suivi](../../tests/archives/suivi-ida.test.mjs) exercent le parcours complet avec des données fictives. Les messages réels sont vérifiés en local, à partir de pages anonymes. Le suivi n’envoie rien vers le forum.

Le [suivi](../../scripts/suivi-ida.mjs) s’exécute hors ligne depuis la racine du dépôt. Il lit le dossier voisin `../coordination` et, si disponibles, les pages anonymes de `../captures`. Les variables `DURALAS_COORDINATION` et `DURALAS_REGRESSIONS` remplacent ces deux chemins. Un chemin indiqué explicitement doit exister.

```sh
node scripts/suivi-ida.mjs
node scripts/suivi-ida.mjs --check
```

Sans option, un clone dépourvu de suivi et d’attentes renvoie `horsSuivi`, même si les captures du corpus sont présentes. Avec `--check`, le dossier de coordination est obligatoire. Ces deux commandes laissent tous les fichiers intacts et ne publient que des totaux. Sans captures, le compteur `sansCapture` indique combien de candidats restent à examiner. Quand les pages sont disponibles, le suivi mesure les tours publics récents et distingue ceux sans HUD. Les observations restent à examiner, même quand tous les contrôles passent.

Après revue des témoins, indiquer un fichier d’attentes indépendant au [format du lot](#2-ajouter-un-lot-après-correction). Il faut alors disposer des captures de tous les anciens témoins et des nouveaux tours à intégrer. Un nouveau tour doit figurer dans le suivi actif et sa page anonyme doit confirmer son adresse et sa date. Il est possible de traiter seulement une partie des candidats.

```sh
DURALAS_ATTENTES=../attentes.json npm run ida:integrer
DURALAS_ATTENTES=../attentes.json npm run ida:verifier
```

Avec `DURALAS_ATTENTES`, le contrôle échoue si une attente est invalide, si le rejeu complet échoue ou si un témoin validé manque encore au registre (`attentesNonIntegrees`). Seul `--integrer` autorise alors l’écriture du lot vérifié en une fois. Relancer cette commande avec les mêmes attentes reste sans effet, même après clôture du dossier. Une attente différente pour une référence existante provoque un échec. La sortie automatique du moteur ne peut jamais servir directement de lot d’attentes.

## Collecter les dossiers actifs d’I.D.A.

Le [collecteur](../../scripts/signalements.mjs) lit une copie locale distincte de la branche `coordination` contenant `SUIVI.md`, `signalements/` et `audits/`. Il ne modifie ni cette copie ni le registre. Il ne consulte pas le réseau.

Pour un nouveau témoin public, placer une ligne seule dans la section du rapport liée au suivi. Cet exemple désigne le sujet 6118, sa page commençant au message d’indice 25 et le message 153764.

```html
<!-- hud-public t6118p25#153764 -->
```

Le collecteur traite les lignes **À prendre**, **À examiner**, **En cours** et **À vérifier** du tableau des corrections. Une ancre dans le lien du dossier limite la collecte à la rubrique désignée et à ses sous-rubriques. Sans ancre, les liens complets du forum sont lus dans l’introduction et les rubriques « Témoin » ou « Témoins ». Les autres rubriques exigent un marqueur explicite. Une liste de numéros séparés par des virgules doit répéter le numéro de l’unique lien de la ligne. Chaque message doit ensuite exister dans la même capture anonyme.

Les lignes et sections de Stàralas, celles signalées comme réservées, les adresses contradictoires, les dates manquantes et les témoins déjà enregistrés restent hors du lot. Le contrôle CI sans captures ne produit que des compteurs et un tableau vide. Une fiche inaccessible ou un marqueur mal formé provoque un échec. Aucun texte de message ou de rapport n’est reproduit.

```sh
node scripts/signalements.mjs ../coordination
node scripts/signalements.mjs ../coordination ../captures > ../signalements.json
```

Le bilan JSON est écrit sur la sortie d’erreur. Le fichier produit sur la sortie standard contient uniquement les adresses des tours publics vérifiés et datés. Si `aObserver` vaut zéro, arrêter la collecte et examiner les éventuels cas manquants ou ambigus. Sinon, utiliser le fichier pour l’observation ci-dessous. La collecte n’accepte jamais les mesures du moteur comme attentes de référence.

## 1. Observer le signalement

Conserver les pages HTML du forum obtenues **hors connexion au compte** dans un dossier externe au dépôt, ici `../captures`. Le nom de fichier reprend le numéro du sujet et, le cas échéant, la pagination. Les fichiers `5912.html` et `6960p50.html` en sont deux exemples. Conserver le document complet, car un tour peut dépendre d’un autre message de la même page.

Le [lecteur](../../scripts/regressions.mjs) contrôle le lien canonique, les marqueurs de session anonyme et la date du bandeau de chaque message. Il refuse les dates ambiguës ou antérieures au 1er janvier 2024. Les scripts et ressources du forum restent inactifs. Un cas réservé reste couvert par un exemple fictif et un contrôle en session membre. Aucune capture réservée ne doit entrer dans ce circuit.

Exemple de fichier externe `../signalements.json` pour retrouver le premier tour de Dame Ara.

```json
[{"topic":5912,"post":145951,"page":"5912"}]
```

```sh
node scripts/build.mjs --check
node scripts/regressions.mjs observer ../captures ../signalements.json
```

Le résultat `observed` décrit le comportement actuel. Le champ `other` dénombre les alertes autres que les états inconnus et balises invalides. Cette commande laisse le registre intact même si aucune fiche n’est reconnue.

## 2. Ajouter un lot après correction

Déterminer les attentes à partir du message original, puis les contrôler dans le navigateur. Ajouter aussi un exemple fictif ciblé et un contre-exemple à la [suite des archives](../../tests/archives/). Après correction, préparer `../attentes.json` avec les huit compteurs attendus. Cet exemple reprend une référence existante pour permettre un essai sans nouvel ajout.

```json
[
  {
    "topic": 5912, "post": 145951, "page": "5912",
    "expected": {
      "cards": 7, "lines": 23, "ko": 0, "retired": 0,
      "portraits": 6, "banners": 0, "unknown": 0, "invalid": 0
    }
  }
]
```

`lines` compte les lignes directement rattachées aux fiches, notes comprises. `unknown` et `invalid` comptent les alertes affichées. Une alerte de conversion partielle bloque l’ajout. La sortie brute de l’observation est refusée comme fichier d’attentes.

```sh
DURALAS_ATTENTES=../attentes.json npm run ida:integrer
git diff -- tests/fixtures/regressions.json
```

L’import rejoue **toutes les références précédentes** et le nouveau lot avant écriture. Pour chaque tour, le script vérifie les compteurs, la présence des valeurs et des zones protégées, la stabilité de la deuxième lecture et le retour aux nœuds HTML initiaux. Un seul écart bloque le lot entier. Un rappel identique en entrée ne crée pas une seconde ligne. Regrouper les signalements d’un même message avant import.

Seuls les numéros, la pagination, la date, les attentes et deux empreintes SHA-256 sont inscrits. La première identifie le bloc HTML d’origine du message. La seconde porte sur son rendu avec une clé de cache fixe. Elle détecte, par exemple, une capacité déplacée vers le mauvais propriétaire malgré des totaux inchangés.

## 3. Rejouer les références

```sh
node scripts/regressions.mjs verifier ../captures
DURALAS_REGRESSIONS=../captures npm run check
```

La première commande lance uniquement le rejeu hors ligne. La seconde l’intègre aux [tests automatiques](../../tests/archives/regressions.test.mjs). Sur GitHub sans captures, la suite vérifie le registre, protège les 51 références initiales, exerce l’import et teste le moteur sur des messages fictifs. La comparaison de chaque rendu réel nécessite les pages locales.

Si une source a changé, conserver la capture utilisée lors de la validation et examiner la nouvelle séparément. Si le moteur modifie volontairement le rendu, documenter le changement et revoir les attentes et empreintes concernées dans le même correctif. L’import ne remplace jamais une référence existante.
