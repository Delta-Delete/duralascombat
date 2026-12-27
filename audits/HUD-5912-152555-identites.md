# HUD-5912-152555 · Deux variantes du bestiaire marin

[Retour au suivi](../SUIVI.md) · AUD-034

- [t5912 #152555](https://www.lemondededuralas.org/t5912-dans-les-abysses-le-plus-petit-poisson-peut-cacher-le-plus-grand-secret-pw-uruatermine#152555) et #155698 : trois Blerghz par tour sans portrait. [Description officielle des Abysses](https://www.lemondededuralas.org/t530-description-des-lieux-et-monstres-presents) indique expressément le pluriel Blerghz et les stats 1500/150/200, cohérence avec les enfants de la Reine. Alias exact Blerghz vers blergh : **6 portraits** retrouvés, cartes/effets/alertes inchangés. Le Mirage PV seul demeure partiel sur #145951, #152555, #155698, rubrique seule insuffisante.
- [t6137 #146468](https://www.lemondededuralas.org/t6137-faction-nuisibles-au-coeur-de-la-tempete#146468), #146473, #146476, #146479 : 4 « Ronge Os » à chaque tour, 400/600/200 et Butin / ; la [description officielle](https://www.lemondededuralas.org/t298-description-des-lieux-et-monstres-presents) donne précisément 400/600/200 aux Rongeurs d'os. Les fiches portent class invocation, même espèce vraisemblable, rôle explicite. Alias de diagnostic vers rongeurs-d-os rétablit 16 images sur copies, mais **conserver le statut invocation**, et ne retenir l'image d'espèce qu'après choix de la représentation des invocations ; sinon identité neutre sans art. Ne pas créer un alias générique qui transforme une invocation en ennemi sauvage, ni supprimer les quatre occurrences distinctes.
6 replays avec alias sur copie candidate 5.24 ; 22 images à titre de diagnostic (6 confirmées, 16 à qualifier pour rôle), 1218 résolutions existantes inchangées, aucune autre différence de stats/effets/légende. Pas d'art inventé. Codex/develop.


## Mirage de Dame Ara : trois tours récents, cause isolée en 5.36 à 11 h 39 CET

Témoins publics déjà identifiés : #145951 (11 avril 2025), #152555 (4 août 2025), #155698 (17 novembre 2025). Production membre 5.36 : 6/7, 8/9 et 8/9 cartes, 23/24/24 effets, trois alertes partielles ; le Mirage 1000, 1000 puis K.O reste natif. Source publique : capacité Avatar de la guerrière de Magnésie clairement présente sur Dame Ara ; le Mirage `strong.bestiaire-nom` et la vitalité sous `strong.vitalité` sont suivis d'un triplet complet d'Urua, sans vitesse/dégâts propres, sans ligne d'effet supplémentaire. Les trois tours ne sont pas inclus dans le lecteur `archiveMirage` (`mirageAra` dans `src/legacy/adresses.js`) ; sa garde `integer(hp.textContent)` refuse aussi la valeur K.O du troisième.

Neuf rejeux diagnostiques locaux sur les trois pages publiques : substituer seulement dans les copies une adresse déjà autorisée pour le même propriétaire (`t5092`), sans toucher aux notes ni stats, récupère 7 puis 9 cartes, Mirage à 1000 PV seul, sans portrait, VD, K.O ni alerte. Le troisième reste 8/9 ; sur copie uniquement, remplacer son K.O écrit par 0 montre que la même limite donne 9/9 avec K.O. Ce n'est pas le correctif à appliquer : **préserver le K.O littéral**. Les compteurs d'effets restent 23/24/24 ; toutes les relectures sont stables et les nœuds restaurés exactement. Proposition : ajouter les trois adresses précises au mécanisme existant, exiger l'Avatar attesté au propriétaire et le triplet suivant, traiter le K.O écrit comme tel seulement sur ce témoin, pas de stats/portrait/effet inventés. Le cas adjacent Naga Est est distinct et doit rester stable. Aucun changement de moteur, de production ou de forum.

## Candidate 5.38 sur develop

Les trois messages ont respectivement 7, 9 et 9 fiches et 23, 24 et 24 effets. La capacité Avatar de Dame Ara et le triplet suivant d’Urua délimitent le double. Les deux valeurs 1 000 et le « K.O » littéral restent telles que publiées. Aucune vitesse, aucun dégât et aucun portrait n’ont été ajoutés au Mirage. La reprise ne modifie pas les alias du bestiaire.

Rejeu local de la [5.38](https://github.com/Delta-Delete/duralascombat/commit/1f42795a57ea58c549e9aa18f8f2c95ad7838657) sur copies publiques. À vérifier en session membre après publication.


## Validation I.D.A. en production 5.38 — 27 décembre 2026 à 14 h 44 CET

Trois tours publics des Mirages validés en membre à 14 h 34 : 7/9/9 cartes, 23/24/24 effets, 73 valeurs. Mirage 1000, 1000 et K.O., pas de portrait ni V/D ni effet ajouté. Quatre bandeaux exacts, aucune lecture partielle. Ce lot est archivé ; aucune nouvelle modification d'identité.
