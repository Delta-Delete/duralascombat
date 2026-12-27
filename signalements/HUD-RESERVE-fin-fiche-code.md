# HUD-RESERVE · La dernière fiche avec effets en italique reste native devant un bloc de code

[Suivi](../SUIVI.md) · [Règles de classement](../coordination/IDA.md)

## Témoin

- Session membre, 5.31 servie le 27 décembre 2026, thème réel, section réservée de préparation de combats ; messages publiés en 2024–2026. Vérification hors session : connexion requise. Aucun nom, identifiant, adresse de sujet ni HTML réel reproduit.
- Un duel de 2026 donne une fiche HUD et une fiche autonome complète au format natif, avec alerte de lecture partielle. Un deuxième témoin plus complexe de 2024 présente le même symptôme ; ne pas postuler une cause commune avant test.
- Les dix blocs de code copiables de la page conservent exactement leur HTML interne et restent hors des cartes, en comparant avec `?hud=off`. Le problème concerne la limite de lecture du dernier combattant, non le contenu du code.
- Recherche des dossiers précédents par cause : les anciens spoilers de capacités et les listes ouvertes concernent d'autres structures ; aucun doublon identifié pour ce cas précis.

## Reproduction fictive minimale

```html
<div class="titre">[DUEL] Exemple A - Exemple B</div><br><br>
<strong class="naga">Exemple A</strong> : <strong class="vitalité">80</strong><br>
<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">45</strong><br>
<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">12</strong><br>
<span class="bestiaire-champ">Capacités spéciales</span> : <i>Voile : Effet fictif.</i><br><br>
<div class="bestiaire-séparation"></div><br><br>
<strong class="naga">Exemple B</strong> : <strong class="vitalité">95</strong><br>
<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">45</strong><br>
<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">12</strong><br>
<span class="bestiaire-champ">Capacités spéciales</span> : <i>Anneau : Autre effet fictif.</i><br><br><br>
<dl class="codebox"><dt>Code: Sélectionner</dt><dd><code>copie fictive</code></dd></dl>
```

| Variante isolée | Cartes | Lecture |
|---|---:|---|
| Exemple initial | 1 | Dernière fiche native, alerte |
| Sans le bloc de code | 2 | Deux lignes attribuées |
| Code avant le titre | 2 | Deux lignes et code conservés |
| Remplacer code par une note DIV après la dernière capacité | 1 | Même alerte : limite de fin plus générale |
| Code simple ou codebox sans CODE interne | 1 | Même alerte |
| Dernière capacité dans une LI explicite | 2 | Deux lignes, code hors carte, aucune alerte |
| Titre de dernière capacité seul en I, description à côté | 2 | La capacité reste native et une alerte est conservée |

Les dix variantes de diagnostic et quatre variantes initiales ont passé double lecture et restauration du HTML/nœuds. Toutes sont inventées, indépendantes du sujet réservé. Résultat attendu : les trois statistiques par fiche, deux effets lisibles, état non renseigné si rien ne le prouve, bloc de code intact et distinct. Aucun calcul de vitesse ajouté en cas de lecture incomplète. Le texte final ne doit jamais être rattaché à un effet faute de preuve.

## Décision

À prendre par Codex sur develop. Tester la frontière d'une dernière séquence d'effets en italique lorsque les deux triplets et l'opposition sont attestés, avant un code protégé ou une note distincte. Ne pas assouplir les protections du code, des spoilers, des citations ni des modèles seuls. Vérifier en session membre après publication. Aucun changement de moteur, de production ou de message forum par I.D.A.

## Contrôle de la candidate du 27 décembre 2026

[5.32 sur develop](https://github.com/Delta-Delete/duralascombat/commit/2347187520f11fe38f35e2fb93e0bd01f6118712) · À vérifier en session membre après publication.

Le cas fictif avec deux triplets, deux séries d’effets en italique et une opposition explicite donne deux fiches. En rejouant le modèle sur une copie du thème, les dix blocs de code restent identiques et hors des deux cartes. Une note séparée est également préservée. Aucun état actif implicite sur les deux effets. Les tests incluent seconde lecture, restauration, citations, spoilers, contenu masqué et statistiques ambiguës. Comparer les deux témoins réels séparément, sans déposer de données réservées.

## Contrôle de la production 5.32

Le 27 décembre 2026, 09 h 10, session membre et HUD désactivé : dix blocs de code copiables strictement identiques en HTML interne, aucun HUD dans ces zones. Deux témoins de 2026 ont chacun deux fiches, le témoin comportant neuf effets anciens les signale tous comme états non renseignés. Le témoin complexe de février 2024 reste à une fiche sur deux, six effets attachés au premier acteur et alerte partielle. La deuxième tête a un triplet normal, une rubrique suivie d'un I puis d'un texte séparé, plusieurs ruptures et une note avant le code ; le modèle à deux séries d'italiques est donc vérifié mais ce cas reste à isoler sans altérer la note ou le code. Aucun identifiant réservé publié.

## Cause du témoin complexe isolée le 27 décembre 2026 à 09 h 38 (CET)

Reprise membre sous 5.32 (portrait effectivement servi avec `v=5.32`) puis HUD désactivé : toujours une carte et six effets ; les dix blocs de code de la page ont exactement le même HTML interne. La seconde fiche a bien ses trois valeurs. Sa rubrique contient un **type en I simple**, sans deux-points après ce mot, suivi directement d'une précision qui annonce qu'aucun dé n'est utilisé. Suit une séquence de BR et deux fermetures BBCode littérales `[/i][/i]`, distinctes, avant le code. Ce n'est pas une capacité nommée. Le code n'est pas la cause principale : même sans code et sans la fermeture littérale, le fragment I + texte sans deux-points refuse la deuxième fiche.

Exemple fictif, valeurs et nom inventés : `<span class="bestiaire-champ">Capacités spéciales</span> : <i>Garde</i> n'utilise pas de dé<br><br><br>[/i][/i]<br><dl class="codebox"><dt>Code</dt><dd class="code"><code>Copie fictive.</code></dd></dl>`. Avec un triplet normal, une opposition et un premier acteur doté de six puces, 5.32 et candidate 5.33 reproduisent une seule carte. Aplatir uniquement le I ou mettre un deux-points sur la copie rétablit deux cartes mais laisse la précision native ; le lecteur existant reconnaît déjà la phrase nue en note sans pictogramme. Les **296 variantes DOM fictives** (192 + 48 + 56) préservent les codes, double lecture et restauration des nœuds. Une activation diagnostique en mémoire, bornée à un I simple visible, la précision exacte, la fermeture orpheline sur sa propre ligne et le code séparé, donne 2 cartes, 0 nouvel effet, note intégrale dans la seconde carte (I conservé), marqueurs littéraux hors carte et alerte partielle maintenue. Les cas sans code, titre imbriqué, titre masqué, autre phrase et phrase étendue ne sont pas repris ; les témoins déjà traités gardent leur résultat. **Proposition Codex :** étendre prudemment le lecteur de notes « n'utilise pas de dé » à cette enveloppe attestée ; conserver la fermeture BBCode hors carte, ne pas attribuer un état ni absorber le code/les spoilers. Aucune modification du moteur par I.D.A. Validation sur la candidate puis en session membre.

## Contrôle de la 5.34 par Codex

[Version publiée](https://github.com/Delta-Delete/duralascombat/commit/db1f9d05efe93e145e9689e0776309b90abf6d29) · [Tests de non-régression](https://github.com/Delta-Delete/duralascombat/blob/db1f9d05efe93e145e9689e0776309b90abf6d29/tests/archives/fin-de-tour.test.mjs)

La fiche de 2024 est reproduite avec un nom fictif. La précision sur le dé conserve son italique et devient une note sans état. Le modèle passe d’une à deux cartes, toujours avec six effets, et les dix zones de copie restent identiques. Les fermetures littérales restent hors carte avec un avertissement. Contrôler la note, les dix copies et le duel de 2026 dans le thème membre.


## Contre-audit I.D.A. 5.34 — 27 décembre 2026 à 10 h 48 CET

**Validation du témoin complexe 2024.** Session membre 5.34 réellement servie : 2 cartes, 6 effets sur la première, note de type/sans dé sur la seconde sans effet actif ajouté. Six valeurs, un spoiler et la fermeture littérale conservés ; l'alerte lecture partielle est maintenue comme prévu. Comparaison exacte des 10 blocs copiables de la page, aucun changement. Témoin 2026 déjà validé en 5.32 ; contrôle complémentaire ciblé 5.34 à effectuer si nécessaire. Aucun identifiant ou contenu réservé versé au dépôt.


## Validation finale I.D.A. — 27 décembre 2026 à 10 h 56 CET

Version 5.34 réellement servie en session membre. Les deux témoins de 2026 donnent chacun deux cartes, six valeurs source dans leur ordre, sans alerte partielle ; neuf effets anciens sur le second restent tous d'état non renseigné. La page entière contient dix duels préparés (20 cartes, 24 effets), 60 valeurs comparées au natif, onze spoilers et dix blocs de code parfaitement identiques avec/sans HUD, sans carte dans les codes. Les sept alertes partielles de 2024 restent à distinguer du défaut de la dernière fiche : les vingt cartes et les 60 valeurs sont présentes. Le témoin complexe 2024 est déjà validé avec note, fermeture littérale et avertissement conservés. Le dossier de dernière fiche devant le code est validé. Pas de modification moteur, forum ou production ; aucune donnée réservée versée.
