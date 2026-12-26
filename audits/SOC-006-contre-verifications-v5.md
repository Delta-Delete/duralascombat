# SOC-006 · Contre-vérifications des phases 1 à 5

26 décembre 2026 · [Suivi](../SUIVI.md) · [Candidate 5.0.0-dev.5](https://github.com/Delta-Delete/duralascombat/commit/ca827df4c914b46113d0beeb1a4e6ea2357eeaea) · [Branche d’audit](https://github.com/Delta-Delete/duralascombat/compare/ca827df4c914b46113d0beeb1a4e6ea2357eeaea...4b9e8cf5443437ed63f79c041589d9dddf199e9c)

**Avis défavorable à la diffusion en l’état.** Les pertes de fiches sur les archives et trois défauts de lecture ou d’affichage sont prioritaires. Le CSS peut rendre une ligne masquée visible. Un fragment protégé peut suffire à déclencher le rendu d’un message. Enfin, une correction de PV mal interprétée peut valider une vitesse d’équipe erronée.

Le contrôle précédent constatait la réussite des tests disponibles. Les trois exécutions du collecteur Chrome ont donné les mêmes mesures. La nouvelle campagne reproduit ces écarts sur le même moteur. Les trois fichiers supplémentaires sur `v5/audit-soc-006` servent uniquement au diagnostic. Aucune modification du lanceur, de `develop`, de `main` ni de `gh-pages`.

## Ce qui a été vérifié

| Passe | Mesure | Résultat |
| --- | --- | --- |
| Dépôt et assemblage | Comparaison des empreintes Git, reconstruction, inventaire depuis la V4.20 | Les 120 fichiers contrôlés concordent avec la candidate. Aucune suppression, 727 références d’images locales présentes. Les 1 214 tests de la suite initiale passent, dont 400 sur les archives et cas d’audit. |
| Déclenchement | 169 scénarios avec le lanceur et le moteur distribués, réponses réseau simulées | 118 conformes, 51 déclenchements inattendus. Les 169 messages ou ensembles de messages retrouvent leur HTML et leurs éléments. |
| Adresses historiques | 113 couples sujet/message, 6 entrées synthétiques par couple | 678 contrôles conformes. Combat témoin sur place, avec pagination, dans un autre sujet et sous un autre numéro de message, puis citation et récit. Les 99 couples ciblés et les 14 traités par leur forme figurent dans la référence. |
| Vitesses | 236 variantes en automatique, puis les mêmes avec 918 imposé | 67 écarts de calcul par mode. Les 236 totaux imposés restent à 918. Les 472 rendus conservent les trois combattants, la vitesse adverse et la restauration. Dans 5 essais distincts avec 34 imposé, 3 alertes injustifiées. |
| Capacités et butins | 304 cas, 2 cycles chacun | 192 combats à trois acteurs avec six capacités et trois liens de butin sans transfert, sans perte d’état et sans perte de lien. Sur les cas particuliers, 43 écarts détaillés plus bas. Aucune restauration différente. |
| Registre | 958 identités et 260 alias dans des duels contre un nom inconnu | 1 218 noms affichés, 951 associations avec image, 267 sans image comme prévu. Aucun portrait inventé pour le nom inconnu. Pas de contrôle réseau des images distantes. |
| Chrome 159 | 39 scénarios supplémentaires, dont 4 dispositions sur 28 largeurs de colonne entre 280 et 900 px, légende ouverte et repliée | 224 mesures sans débordement horizontal constaté sur les éléments contrôlés, couleur du thème témoin conservée 224 fois. 39 restitutions exactes. Les mesures de visibilité, de calcul, de clavier et d’état confirment les anomalies ci-dessous. |
| HTML d’origine | Les [six extraits de la phase 4](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/PHASE4.md) avec et sans pagination, 5 cycles par variante | 20 fiches pour les six messages. Rendu stable, deux appels de restauration par cycle. HTML et identité de tous les nœuds conservés sur les 60 cycles. |

Le [diagnostic Node](https://github.com/Delta-Delete/duralascombat/blob/4b9e8cf5443437ed63f79c041589d9dddf199e9c/tests/soc006-diagnostic.mjs) compte 2 846 essais ciblés et 231 écarts. Plusieurs essais reproduisent le même défaut. Les contrôles dans Chrome recoupent les cas Node. Ces chiffres ne mesurent pas la fréquence de ces problèmes sur Dùralas.

## Régressions sur les messages d’origine

Le [rapport indépendant AUD-003](AUD-003-verification-v5.md) est arrivé pendant la campagne. J’ai vérifié que l’empreinte SHA-256 du moteur testé correspond à celle de la candidate, `3f1f075631f517e4aae1ccb5aa8de4e2f09216dfcc75539f410c075662103889`. I.D.A. a rejoué les 1 465 messages publics archivés, dont 82 fiches de membres. Les phases 4 corrigée et 5 produisent les mêmes résultats sur ce corpus pour le contenu comparé. Les interactions et le CSS font l’objet de contrôles séparés.

**Neuf tours reviennent intégralement au format natif.** Les six tours de Zev et Thalwë (t6244) perdent 18 fiches dans le HUD. Les deux captures d’Arkos et du Sphinx (t3708) en perdent 4. Le tour de faction t4840 en perd 38. Ces 60 fiches sont un sous-ensemble des pertes. Sur le corpus entier, on passe de 4 741 à 4 716 cartes, avec des gains ailleurs et le retrait voulu d’une intrusion sur une carte personnalisée. Les 1 465 restaurations sont exactes et les doubles rendus identiques.

I.D.A. signale également des combattants omis dans deux combats de dinosaures, 25 lignes de capacités redevenues natives sans alerte sur t5201 et deux bandeaux redevenus natifs sur t4098. Sur les 47 pages complémentaires d’AUD-005, les 22 messages déjà dépourvus de HUD restent au format natif. À préserver lors des corrections, les résultats obtenus pour Kli-Cti, Lashgob et Sournoiserie A.

### Pourquoi les contrôles historiques passent encore

La table d’adresses et les 678 contrôles synthétiques vérifient le ciblage et le comportement de contenus témoins. Ils ne reproduisent pas chaque structure historique. Une ancienne adresse peut toujours activer la bonne règle dans le registre, puis échouer au contrôle de la structure. Les trois numéros de sujet concernés apparaissaient dans l’inventaire des tests, sans exemple dédié reprenant leurs variantes de balisage.

J’ai ajouté [21 contrôles distincts](https://github.com/Delta-Delete/duralascombat/blob/4b9e8cf5443437ed63f79c041589d9dddf199e9c/tests/soc006-temoins.mjs) à partir des structures du rapport. Les 14 cas négatifs, citation ou remplacement par un récit, passent. Sur sept cas visibles, trois témoins passent et quatre montrent un écart.

| Structure synthétique | Résultat dans la V5 | Diagnostic |
| --- | --- | --- |
| Titre « Fiche de Zev », séparateur centré et annotation après le premier nom | 0 sur 3. Sans annotation, les 3 fiches passent. | Le lecteur courant peut échouer et le [lecteur de secours](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/legacy/archives-ciblees.js#L14-L20) demande une preuve supplémentaire qui ne reconnaît pas ce couple titre et séparateur. |
| Titre de capture avec deux noms séparés par un tiret et un trait horizontal | 0 sur 2 | Le même contrôle ne reconnaît ni le titre ni le trait. Les [repères de capture](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/detection/candidat.js#L1-L7) demandent une autre forme de séparation. |
| Titre de faction en `.titrerace` avec « CONTRE », séparateur vide et une ligne incomplète | 0 sur 4. Sans la ligne incomplète, les 4 passent. | Le [second essai](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/legacy/reprise.js#L20-L35) dépend de la [preuve d’archive](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/legacy/captures.js#L31-L35). Le titre seul ne satisfait plus cette condition. |
| Engin à PV seuls directement après une fiche | 5 cartes au lieu de 4. Dans un bloc séparé, les 4 passent. | Le [lecteur des auxiliaires](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/fighters/protections.js#L104-L157) peut reprendre la ligne même après le [filtre des PV seuls](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/fighters/vitalite-seule.js#L25-L32). Ce cas synthétique est distinct du tour à 38 fiches. |

Les trois pertes ont aussi été isolées localement en faisant varier une condition de reconnaissance à la fois sur une copie de travail. Les exemples réduits identifient un mécanisme reproductible. Ils ne prouvent pas que chaque détail, comme l’annotation après le nom, figure dans le message réel. Le lien court de Zev avec le HUD désactivé a renvoyé une page 404 lors du contrôle direct. Les comptes des tours originaux proviennent du rejeu d’I.D.A.

**Critère de sortie.** Vérifier les 60 fiches sur les neuf tours, les deux combats de dinosaures, les capacités et les bandeaux sur leur HTML complet. Préserver les engins en texte natif et la protection des récits, citations et cartes personnalisées. Une adresse seule ou le mot « contre » seul ne suffisent pas à justifier une conversion.

## Autres priorités

### 1. Lignes masquées qui réapparaissent

Dans une fiche ordinaire, prendre une liste sous le titre des capacités. Exemple synthétique minimal pour la ligne concernée.

```html
<li class="capacité_spéciale" hidden><em>Veille</em> : Test.</li>
```

Sous Chrome, cette ligne n’occupe aucune place avant le rendu et devient visible ensuite. Même effet sur une ligne « Butin » et avec `style="display:none"` ou une classe CSS du thème qui masque la ligne. Six réapparitions sur quinze contrôles. Les listes masquées en entier restent invisibles. Le masquage par `visibility:hidden` ou `display:none!important` a résisté dans ces essais.

La [règle CSS](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/hud.css#L30-L35) impose `display:flow-root!important` à toutes les puces de cette classe dans une fiche. Les tests Node détectent aussi trois cas où un butin protégé reçoit une décoration dans [le lecteur du butin](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/render/butin.js#L140-L149). La décoration et la visibilité sont deux mesures différentes.

**Portée.** La [feuille de la V4.20](https://github.com/Delta-Delete/duralascombat/blob/6458d135cf6895b0bfa67a81279ff3681ba91de9/hud.css#L30-L35) contient la même règle. Sur les six exemples, son moteur place aussi les lignes sous ce sélecteur en simulation DOM. Le contrôle visuel Chrome a porté sur la V5. Aucune occurrence sur une page réelle n’est établie par cet essai. Les lignes concernées font déjà partie du HTML reçu.

**Critère de sortie.** Préserver le masquage initial même lorsque celui-ci vient d’une classe du thème. Vérifier également l’absence de butin ou d’état ajouté aux lignes protégées.

### 2. Déclenchement par un élément protégé

Un triplet de statistiques seul reste natif. Le même triplet précédé de `<div class="titre"><span hidden>Combat</span></div>` active une fiche. Un séparateur cité peut aussi valider un titre tel que « Alpha - Beta » avec deux triplets.

- 26 lectures de texte protégé dans un titre ou un libellé de vitesse.
- 12 séparateurs protégés utilisés pour valider un titre.
- 10 cas où des PV masqués servent d’indice de combat.
- 3 variantes de casse de `aria-hidden` acceptées quand un autre message a déjà déclenché le HUD sur la page.

Revoir la [preuve de combat](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/core/message.js#L20-L39), les [titres avec tiret](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/render/titres.js#L103-L117) et la cohérence entre [le filtre initial](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/detection/exclusions.js) et [la lecture locale](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/teams/calcul.js#L22-L30). Les 62 contrôles de chemins, exclusions de sections, annonces, répertoire et pagination protégée passent.

**Critère de sortie.** Ajouter un fragment masqué, cité ou sous spoiler à un message hors combat doit laisser sa présentation inchangée. Garder les galeries de portraits fonctionnelles.

### 3. Statut K.O. et vitesse d’équipe

Deux alliés ont 23 et 34 en vitesse. Avec `<s>157</s> → KO`, le total est bien 34. Avec `<s>157 PV</s> → KO` ou `<s>157 (+25%)</s> → KO`, Chrome affiche 57. Un arbitre qui a écrit 34 conserve son nombre mais peut recevoir une fausse alerte.

Sur les 67 variantes en automatique, 18 concernent un ancien nombre annoté, 24 une flèche différente devant un K.O., 17 une flèche sans valeur de remplacement et 8 la casse de `aria-hidden`. Les cas sans remplacement doivent suspendre le calcul. Les 180 contrôles complémentaires sur immunités, vitesses simples ou ambiguës et K.O. ordinaires passent, en comptant les deux modes.

Revoir [la lecture des PV](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/stats/statut.js#L18-L45), les [flèches admises à l’affichage](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/render/elements.js#L32-L39) et les [alertes](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/diagnostics/anomalies.js). Conserver le traitement distinct d’une annonce conditionnelle, d’un changement par tour et du zéro isolé.

## Autres écarts confirmés

| Cas ciblé | Écart | Comportement attendu |
| --- | --- | --- |
| [Anciennes lignes](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/legacy/capacites.js#L118-L126) | 14 sur 32. Un point final après `[Bloquée]`, `[Volée]` ou `[Utilisée]` peut rendre la capacité active. Un état combiné peut perdre sa deuxième indication. | Un signe de ponctuation final conserve l’état explicite. |
| [Rubrique répétée](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/abilities/lecture.js#L13-L31) | 8 sur 16. Une seconde liste sous un deuxième « Capacités spéciales » reste visible hors fiche et ne déclenche aucune alerte. | Rattachement si le propriétaire est prouvé, sinon avertissement de lecture partielle. |
| [Clavier](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/abilities/etats.js#L44-L52) | 10 sur 14 en simulation. Dans Chrome, 4 liens cachés, inertes ou hors tabulation laissent la ligne utilisée sans arrêt clavier. | Portée au clavier de la ligne ou de l’un de ses descendants effectivement accessible. |
| [Liste mixte sous sans_br](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/abilities/lecture.js#L157-L170) | 8 sur 24. Le lien garde sa destination mais le clonage de sa liste interrompt un écouteur de clic pendant le rendu. L’original fonctionne à nouveau après restauration. Les 16 témoins de clic simples passent. | Conserver les nœuds d’origine et leurs événements, y compris pendant le rendu. |
| [Butin protégé](https://github.com/Delta-Delete/duralascombat/blob/ca827df4c914b46113d0beeb1a4e6ea2357eeaea/src/render/butin.js#L140-L149) | 3 décorations sur 10 essais de masquage. | Voir le contrôle de visibilité en priorité 1. |

## Reproduire et décider

Sur la [révision d’audit](https://github.com/Delta-Delete/duralascombat/commit/4b9e8cf5443437ed63f79c041589d9dddf199e9c), depuis la racine du dépôt sous Node.js 24 avec Chrome disponible.

```sh
npm ci --ignore-scripts
npm run check
node tests/soc006-diagnostic.mjs
node tests/soc006-temoins.mjs
```

La suite `npm run check` comprend les tests habituels et [un collecteur Chrome](https://github.com/Delta-Delete/duralascombat/blob/4b9e8cf5443437ed63f79c041589d9dddf199e9c/tests/soc006-mesures.test.mjs). Les lignes `SOC006` des [journaux GitHub Actions](https://github.com/Delta-Delete/duralascombat/actions/runs/51895503000) donnent les observations. Le collecteur vérifie que les mesures sont complètes. Les deux commandes Node sont distinctes et renvoient le code 1 tant que des écarts persistent. Elles ont été exécutées localement. Les trois fichiers publiés ont les mêmes empreintes Git que les fichiers exécutés.

**Validation restante.** Rejouer ces cas après correction, puis vérifier le thème réel et AUD-003 sur la révision retenue. La vérification indépendante du corpus et des 22 messages supplémentaires sera à renouveler sur la prochaine révision. Les réussites sur les adresses historiques ne remplacent pas le contrôle du HTML original de chaque message. Les tests n’ont pas couvert un appareil tactile physique ni un lecteur d’écran.
