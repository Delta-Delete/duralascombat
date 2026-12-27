# AUD-009 · Cinq contrôles indépendants de la 5.10

[Retour au suivi](../SUIVI.md) · 26 décembre 2026

**Révision testée** : [b2775a38](https://github.com/Delta-Delete/duralascombat/commit/b2775a38cf4cc37010541dd18973ef72f330272e), `5.0.0-dev.5.10`. SHA-256 du moteur : `b9f4746657f195bb8f8e53bb95ddb4465b0cec86bab60910edd58a4cee9efcc0`. Production inchangée en 4.20 ; aucune modification du moteur, des données de portraits ou de la production. Le programme des audits est indépendant et n'empêche pas Codex de poursuivre.

## 1. Rejeu des trois corpus publics

Fragments d'origine, empreintes et navigation archivées, moteur distribué isolé, DOM jsdom, sans scripts du forum ni ressources externes. Résultat mesuré :

| Lot | Messages | Avec carte | Cartes | Capacités/lignes | Bandeaux | Lectures partielles |
|---|---:|---:|---:|---:|---:|---:|
| AUD-003 | 1465 | 1445 | 4969 | 12487 | 576 | 0 |
| AUD-006 | 221 | 214 | 737 | 1488 | 32 | 0 |
| AUD-008 | 201 | 196 | 573 | 1268 | 54 | 1 |
| Total | 1887 | 1855 | 6279 | 15243 | 662 | 1 |

Aucune erreur du moteur. Résultats concordants avec le [bilan de Codex](https://github.com/Delta-Delete/duralascombat/blob/b2775a38cf4cc37010541dd18973ef72f330272e/src/PHASE510.md). Rabclaw récupéré sur [#76915](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#76915) (100/120/19) et [#77979](https://www.lemondededuralas.org/t2683-pnj-mercenaire-rabclaw-contre-lonann#77979) (33/120/19), Lonann reste à 109 puis 90 PV. Les quatre tours encore natifs signalés par Codex ont été retrouvés : [Varnas](https://www.lemondededuralas.org/t5944-auto-duel-kli-cti-vs-varnas-termine#143060), [Thauthau #88601](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88601), [#88637](https://www.lemondededuralas.org/t3098-pnjthauthaudarmafur-compagnon#88637), [Eldarian](https://www.lemondededuralas.org/t3493-pnj-thauthaudarmafur-vs-eldarian#99081). La lecture partielle [Azriel/Zayn #89743](https://www.lemondededuralas.org/t3165-duelazriel-zayn-awarth#89743) conserve son avertissement. La proposition protégée #96299 n'est pas activée. Ne pas forcer l'attribution des pouvoirs de ces cas.

## 2. Continuité des cartes et données

Comparaison des occurrences par nom et rang dans chaque message, avec les relevés des lots précédents (AUD-003 V5.6, AUD-006 V5.4/V5.6 identiques, AUD-008 V5.6). 6138 cartes antérieures retrouvées; 141 ajoutées. Aucun écart numérique sur les chaînes de statistiques des cartes appariées, aucune image préexistante changée. Dans le lot principal, les 12487 lignes antérieures restent présentes; 21 évolutions d'état et 4 K.O. corrigés. Les sources expliquent ces évolutions : guides alchimiques avec [Utilisée] et portion barrée, capacités [bloquée] ou annulée; tremblements explicitement imblocables; K.O. annotés. Pas de nouvelle règle de calcul de jeu.

Le contrôle de 18 495 champs natifs distingue déplacement de nœud, annexe regroupée et clone de lecture. 249 nœuds de valeurs originaux sont temporairement déconnectés dans le lot principal par les anciens lecteurs et annexes; cela n'est pas un nombre de statistiques perdues. Tous les champs originaux retrouvent leur valeur, leur classe et leur nœud après restauration, et aucune carte antérieure correspondante n'a perdu sa chaîne numérique. Pas de modification des chiffres de l'arbitre.

Sur les 142 messages dont le nombre de cartes, les alertes ou les états ont changé, une deuxième lecture instrumentée contrôle 309 rattachements de capacités à leur propriétaire, 131 états natifs explicites et 1559 champs numériques du modèle au rendu. Zéro transfert, état ou suite numérique incorrecte parmi ces contrôles. Les portraits sont traités séparément au point 5.

## 3. Protection et restauration

1887/1887 restaurations HTML et identité des nœuds numériques; 1887/1887 deuxièmes rendus identiques. 2305 zones protégées extérieures inchangées; 6154 liens et images originaux conservés pendant la lecture sans résolution réseau. 26 témoins synthétiques : aucune réapparition d'une valeur masquée, aucune carte dans les zones protégées, restauration exacte. Les deux masquages CSS contextuels relevés en AUD-007/008 (masque sur enfant direct et opacité du descendant du champ) sont corrigés en jsdom par rapport à V5.6. Réel navigateur/thème privé à vérifier séparément.

## 4. K.O. et vitesses

18 témoins d'état (zéro, KO, K.O., mort, zéro avec unité, correction, vies, valeur inconnue), 16 témoins complémentaires de statut. Le K.O. n'efface jamais les vitesses/dégâts affichés. Les ambiguïtés de zéro avec soustraction ou pourcentage rendent la somme indéterminée; les 0/100 sont exclus correctement.

143 messages avec bandeaux (échantillon systématique du lot principal et totalité des deux compléments disposant de bandeaux) : 207 bandeaux manuels distincts passés en auto sur copie, 98 sommes numériques et 109 indéterminées. Aucun changement de composition ou somme entre analyse du bandeau manuel et calcul sur copie automatique, 143 restaurations exactes. Quatre appels internes supplémentaires du constructeur ne sont pas quatre bandeaux distincts.

**P1 — Hors combat non exclu du calcul**, déjà identifié dans PHASE510, reproduit indépendamment : trois cartes, deux combattants dans la première équipe, l'un a 190 de vitesse et les PV « Hors combat », l'autre 305. Le total automatique affiche 495 au lieu de 305. Même résultat pour « hors de combat », « HORS COMBAT », « Hors-combat », « Hors combat (T2) » et correction vers ce statut. Le témoin conditionnel « Hors combat si victime du poison » doit rester distinct; ne pas assimiler une prédiction à un retrait certain. Les PV négatifs (-5) sont également comptés comme vivants; préférer indéterminé ou une règle de statut confirmée, sans modifier les chiffres. Le zéro accompagné d'un gain par tour reste ambigu selon les règles existantes : ne pas inventer un K.O.

## 5. Portraits, outils et distribution

958 entités recensées dans le registre du commit : 727 portraits locaux dont tous les fichiers existent, 231 sans illustration (respect de la décision du propriétaire). Les six pages de galerie/éditeur/maintenance/simulateur référencent bien la révision 5.10 et leurs ressources existent. Reconstruction du bundle vérifiée par `scripts/build.mjs --check` (80 sources) et `scripts/versions.mjs` sans écart.

**P1/P2 — Portraits des anciens joueurs à rôle d'équipe (nouvelle observation)** : quatre tours nouvellement récupérés contiennent cinq portraits exacts non affichés, alors que le registre possède les fichiers. Songe Syrzyal [#84705](https://www.lemondededuralas.org/t2957-pnjsonge-lexshia#84705), [#86828](https://www.lemondededuralas.org/t3043-duel-songe-syrzyal-contre-melaskholes#86828), [#86897](https://www.lemondededuralas.org/t3043-duel-songe-syrzyal-contre-melaskholes#86897), [#87285](https://www.lemondededuralas.org/t3064-duel-songe-zayn-awarth#87285) et Zayn Awarth [#87285](https://www.lemondededuralas.org/t3064-duel-songe-zayn-awarth#87285). La résolution du nom trouve bien le profil joueur; la construction de carte utilise cependant `card.role.textContent` comme type d'entité et le filtre joueur rejette « Equipe A » et « Equipe B ». Distinguer une attribution d'équipe, qui ne constitue pas un type d'entité, de PNJ, compagnon et invocation. N'activer le portrait que sur identité joueur exacte/unique et preuves du format d'archive, sans généraliser les homonymes. Ne créer aucune image pour Mélaskholés ou Lexshia en l'absence de portrait confirmé. Sur 289 résolutions illustrées analysées, les six écarts avec le registre par nom exact « Corbeau » sont au contraire légitimes : la classe humain impose Corbeau joueur, pas l'oiseau du bestiaire. Préserver cette protection.

**P2 — Lien d'un médaillon de tournoi** : avec une vignette d'origine dans un lien, image réseau en échec, secours issu d'un portrait connu également en échec, le nœud contenant le lien est retiré du rendu. Le même défaut de lien est reproduit lorsqu'aucun secours n'existe. La restauration rend bien les nœuds d'origine. Ne pas afficher un portrait inventé : garder le lien accessible avec un libellé discret même sans image. Cas synthétiques : quatre variantes avec/sans lien et avec/sans secours. Défaut déjà indiqué par Codex, reproduit ici.

**P2 — Installation** : le formulaire `installation/index.html` initialise encore `revision: "4.9.6"` dans son repli local. Les six autres pages ont bien le cache 5.10. Synchroniser le repli de l'installateur avec la version de configuration lors du build, sans casser la lecture dynamique de config. Impact limité au repli lorsque la configuration ne peut pas être récupérée.

## Suites et limites

Priorité à l'état Hors combat, à la résolution de portraits des équipes anciennes, au maintien du lien et au repli de version, puis test réel de l'éditeur et des galeries en navigateur. Suite Node du dépôt relancée localement : 1908 tests, 1906 réussis, aucun échec, 2 tests Chromium ignorés (binaire indisponible). CI du commit verte. Ne pas confondre ce contrôle avec une vérification graphique du forum en production. Ne pas forcer les quatre tours conservés en natif et la capacité incertaine d'Azriel. Le corpus contient des messages publics historiques, pas tous les sujets réservés; Stàralas écarté. Aucun déploiement. 

### Relais 5.11 (vérification ciblée en fin d'audit)

La 5.11 [6ab3a907](https://github.com/Delta-Delete/duralascombat/commit/6ab3a9074a82e6af60ab93a31f0746170a1c42fc) est arrivée sur develop pendant le contrôle. Sur les quatre témoins de médaillon, les deux liens restent désormais présents après échec des images et le retour original reste exact. Le repli de l'installateur indique bien 5.0.0-dev.5.11. Le témoin **PV « Hors combat »** continue toutefois à totaliser 495, à distinguer du faux déclenchement par un titre « Hors combat » corrigé par Codex. Le filtre `kind` des anciens rôles d'équipe est encore identique dans la 5.11. Les deux cas restent à traiter; aucun rejeu complet de 5.11 revendiqué ici.

### Relais 5.16 (contre-vérification indépendante ciblée)

Le 26 décembre, la branche develop pointe sur [a1fe43ab](https://github.com/Delta-Delete/duralascombat/commit/a1fe43abff8033789d7a3cf525b7655dcbc0ba47), `5.0.0-dev.5.16`. Les SHA-256 du moteur et de la feuille correspondent au [bilan de Codex](https://github.com/Delta-Delete/duralascombat/blob/a1fe43abff8033789d7a3cf525b7655dcbc0ba47/docs/versions/PHASE516.md) : `6e3746533100e3a23903b4a2d7aa077932a95993f2eb5abd5cdc4533036a71da` et `0da892abc10a1f4c4f5b3cc41aa4cc4a1cc95f0435f980ef0de5c2dbdadfac99`.

- **PV hors combat : corrigé.** Les six témoins constatés (variantes de libellé et correction barrée) excluent à présent le combattant : 305 au lieu de 495. La condition « Hors combat si victime du poison » conserve 495. Les PV négatifs donnent un total indéterminé, non une défaite inventée. Les 16 témoins conservent leurs trois cartes et reviennent exactement à l'original.
- **Portraits des anciennes équipes : corrigé.** Rejeu exact des quatre fragments AUD-008 #84705, #86828, #86897 et #87285 : huit cartes, cinq portraits Songe/Zayn retrouvés sur les bonnes identités, trois cartes sans illustration confirmée toujours sans portrait. Quatre restaurations et doubles rendus exacts ; aucune erreur ni alerte partielle.
- **Médaillons : toujours corrigés.** Quatre cas d'échec d'image rejoués, deux liens conservés, quatre restaurations exactes avec identité des nœuds. 
- **Décor Vahresh : vérification statique.** La ressource `assets/vahresh.svg` existe, son SHA-256 `8a6a7f5919f9a4c2d544c0c1da69cbdd8de09d6f8efc3f6b1ebf33740709f9ca` correspond au paramètre de cache, et la règle CSS cible exclusivement `div[data-fdc].FdCVahresh::before`. Le contrôle du chargement réel dans un navigateur avec session membre et scripts tiers demeure à réaliser. Le poste Windows était hors ligne ; cette contre-vérification n'est pas une validation du thème connecté ni un rejeu exhaustif de 5.16.

Les anomalies AUD-009 sont résolues sur la candidate. Aucun changement de code et aucune diffusion : main et gh-pages restent sur 6458d135 (4.20). Le seul partiel connu et les quatre exclusions restent traités selon les limites du bilan 5.16.
