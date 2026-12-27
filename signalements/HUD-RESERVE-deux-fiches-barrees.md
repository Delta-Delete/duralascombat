# HUD-RESERVE · Deux fiches à zéro dans une même barre, seconde fiche en EM

[Suivi](../SUIVI.md) · [Règles](../coordination/IDA.md)

## Témoin

- Message réservé d’octobre 2026, vérifié en session membre le 27 décembre 2026 à 09 h 38 CET, version effectivement servie 5.32 ; source comparée avec HUD désactivé. Douze cartes au lieu de quatorze, 23 effets rattachés, un K.O. Les deux combattants restants sont à zéro de vitalité avec V/D et six puis trois capacités. Alerte partielle justifiée. Le premier est dans SPAN/STRIKE, le second a un EM sans attribut après le premier UL, mais dans la même barre. Récit en EM distinct après l'enveloppe. Les vitesses d’équipe restent celles annoncées, même si non calculées. Aucun portrait inventé ; ne toucher à aucune carte personnalisée.
- Dossier distinct de SOC-017, qui concerne un LI après son spoiler. Ici la barre commune est valide, mais l'EM enferme le second triplet. Aucun identifiant, nom, valeur privée ni HTML d'origine reproduit.

## Reproduction fictive

Deux triplets complets à 0, chacun suivi de son UL, barre commune : `<span><strike>[fiche fictive A + UL six effets]<em><br><br>[fiche fictive B + UL trois effets]</em></strike></span><br><em>Récit fictif.</em>`, précédés d'un vrai triplet adverse et d'une séparation. Les valeurs d'attaque/vitesse de B peuvent comporter une annotation. Sur 5.32 et 5.33 : 1 carte et alerte partielle au lieu de 3. Enlever uniquement l'enveloppe EM sur copie diagnostique, sans toucher à la barre ni au récit, donne 3 cartes, deux K.O., six puis trois effets. Scinder en deux SPAN/STRIKE ou laisser l'EM autour d'une barre autonome donne le même résultat. Contrôle positif à PV non nuls hors barre : 3 cartes, un seul K.O. Les dix variantes DOM sont stables et les restaurations HTML et identité des nœuds exactes.

## Décision

À prendre par Codex : distinguer les deux triplets attestés au sein de la barre et dégager seulement l'EM structurel si son contenu se limite à une fiche autonome complète. Ne pas déplacer le récit, ni les mentions/rayures situées dans une capacité, ni les cartes personnalisées. Vérifier 14 cartes, 32 effets et trois K.O. dans le témoin membre après correction, sans attribuer d'état absent ni modifier le total de vitesse publié. Aucun changement de moteur, de forum ni de production par I.D.A.

## Contrôle de la 5.34 par Codex

[Version publiée](https://github.com/Delta-Delete/duralascombat/commit/db1f9d05efe93e145e9689e0776309b90abf6d29) · [Tests de non-régression](https://github.com/Delta-Delete/duralascombat/blob/db1f9d05efe93e145e9689e0776309b90abf6d29/tests/archives/arene-listes.test.mjs)

L’italique structurel est accepté seulement si la barre contient les deux fiches complètes à zéro. Le modèle fictif passe d’une à trois fiches, avec deux K.O., six puis trois effets sur les fiches récupérées et l’annotation de vitesse intacte. Vérifier sur le tour réel les quatorze cartes, 32 effets, trois K.O., le texte publié et les cartes personnalisées.


## Contre-audit I.D.A. 5.34 — 27 décembre 2026 à 10 h 48 CET

**Reste ouvert après publication.** 5.34 réelle en membre : 12/14 cartes et 23 effets, 1 K.O. au lieu des 3 attendus ; une alerte de lecture partielle. 43 valeurs sources et deux spoilers identiques au natif, le bandeau publié et la prose restent visibles. Le test fictif passe mais le format réel n'est pas encore pris en charge. Ne pas neutraliser l'alerte ou déplacer les statistiques au mauvais combattant. Aucun identifiant ou contenu réservé publié.


### Cause structurelle de l'écart réel — 27 décembre 2026 à 10 h 52 CET

Trois écarts structurels réels distincts au modèle 5.34 : (i) la première UL contient un EM sans attribut enveloppant plusieurs LI (et des styles visibles à l'intérieur des effets) ; (ii) certains effets contiennent des SPAN style et le garde `bar.querySelector(...,[style])` refuse l'ensemble, même si les descendants colorés sont lisibles ; (iii) dans le deuxième triplet les légendes de vitesse/dégâts et la valeur ne sont pas séparées par un nœud texte « : » normal (ponctuation incluse ou absente). Le garde `secondFallenActor` exige un triplet normalisé, une UL dont tous les enfants sont LI/BR, et refuse ces styles. Dix variantes fictives (deux séries) : base 3 cartes, 9 effets, 2 K.O. ; un style visible ou un EM structurel réduit à 1 carte et aucun des neuf effets ; la variante de colonnes atypique peut réduire à zéro dans le petit modèle. Rejeux stables, restauration exacte. **Proposition :** reconnaître uniquement l'EM qui contient plusieurs véritables LI sous une UL déjà prouvée, autoriser les styles uniquement attestés visibles sur des descendants des lignes (pas la fiche elle-même), puis valider les deux triplets sur le libellé et la classe de stat, sans synthétiser de valeur et sans élargir le traitement des récits ou des blocs masqués. Les 14 cartes du réel restent à contrôler. Les trois différences sont isolées ; pas encore une correction intégrée.

## Correctif 5.35

[Version publiée](https://github.com/Delta-Delete/duralascombat/commit/07180c04c641132e4215a925e6e971a1658ee645) · [Tests](https://github.com/Delta-Delete/duralascombat/blob/07180c04c641132e4215a925e6e971a1658ee645/tests/archives/arene-listes.test.mjs)

Sur le tour comparé en session membre avec le HUD désactivé, le décompte direct donne 30 puces de capacité. Les deux fiches barrées en portent cinq et deux. Le modèle garde ces sept puces, la typographie interne, les annotations de vitesse et dégâts et les deux spoilers. Il passe de 12 fiches, 23 effets et un K.O. à 14 fiches, 30 effets et trois K.O. Un autre test couvre séparément l’exemple fictif à six et trois effets.


## Contrôle membre I.D.A. 5.35 — 27 décembre 2026 à 11 h 12 CET

La 5.35 effectivement servie en membre laisse **12/14** cartes, 23/30 effets dans les cartes, 1 K.O. au lieu des trois attendus et l'alerte partielle. Les 43 valeurs originales, les deux spoilers (HTML interne et texte) et les 30 puces source demeurent présents. Les sept effets des deux fiches restantes sont natifs. Le modèle 5.35 fonctionne avec ponctuation mixte et styles `font-size: 13px; line-height: normal`, mais ce tour réel n'est pas résolu ; isoler la différence restante sans altérer ces limites. Aucun débordement/image cassée observé.

Aucun identifiant ou contenu réservé versé au dépôt ; aucune intervention moteur/forum/production.


### Cause réelle isolée à 11 h 16 CET

La seconde fiche, invocation à zéro, a le label **`Dégât:` au singulier**, suivi directement de `strong.dégâts` contenant un entier et une annotation `nombre☼` entre parenthèses. Le modèle précédent utilisait `Dégâts:` au pluriel. `invocationEnd()` dans `src/legacy/listes.js` exige `trim(label.textContent)===kind` avec `kind==='dégâts'`. Huit rejeux fictifs strictement réversibles sur 5.35 : contrôle pluriel 14 cartes/30 effets/3 K.O. sans alerte ; remplacer seulement `Dégâts:` par `Dégât:` donne exactement **12/23/1 et alerte**, avec ou sans deux-points séparé. La classe entomothrope sur la première ne modifie pas le résultat ; les libellés `Vitesses:` ou `Bonus:` restent rejetés. Proposition : accepter uniquement le singulier attesté pour le champ de dégâts dont la classe forte reste bien `dégâts`, sans transformer les chiffres, les notes, les effets ou leurs états. Ne pas assouplir les protections déjà en place. Aucun identifiant réservé publié.

## Correctif 5.36

[Révision](https://github.com/Delta-Delete/duralascombat/commit/8ff394965745f1319bb4b9b277e7fb80273620de) · [Tests](https://github.com/Delta-Delete/duralascombat/blob/8ff394965745f1319bb4b9b277e7fb80273620de/tests/archives/arene-listes.test.mjs)

La deuxième fiche barrée publie le libellé Dégât au singulier suivi de la valeur portant la classe habituelle au pluriel. Le lecteur admet cette graphie uniquement à cet endroit. Sur le modèle avec signature, le résultat passe de 12 à 14 fiches, de 23 à 30 effets et d’un à trois K.O. Les 43 valeurs, les deux spoilers et l’annotation restent visibles.


## Validation finale I.D.A. 5.36 — 27 décembre 2026 à 11 h 22 CET

**Validé intégralement sur production 5.36** en session membre : 14/14 cartes, 30/30 effets, 3 K.O., le bandeau écrit conservé, 43 valeurs originales et deux spoilers (HTML interne et texte) intacts. Aucun avertissement, débordement ni image cassée constaté. Le libellé singulier n’empêche plus la seconde fiche ; dossier validé.

Aucun identifiant ou contenu réservé versé au dépôt ; aucune intervention moteur/forum/production par I.D.A.
