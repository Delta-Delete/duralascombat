# HUD-RESERVE — Duel de capitaines, libellé spécifique et liste non fermée

[Retour au suivi](../SUIVI.md) · [AUD-017](AUD-017-cycle-1800-v522.md)

## Observation

Deux tours d'un sujet réservé restent au format natif en 5.22. Deux capitaines, chacun avec vitalité, vitesse, dégâts indiqués par un tiret, puis une liste de manœuvres. Le titre de capacités est dédié aux capitaines et la seconde fiche commence dans une liste non fermée. Certains effets contiennent légitimement des chiffres de vitesse/dégâts; aucun de ces chiffres ne doit devenir une statistique de combattant.

## Exemple inventé (minimisé)

```html
<div class="titre">Combat fictif</div><br>
<strong class="humain">CAPITAINE Exemple A</strong> : <strong class="vitalité">80</strong><br>
<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>
<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">-</strong><br>
<span class="bestiaire-champ">Capacités de CAPITAINE</span> :
<ul><li class="capacité_spéciale"><em>Manœuvre fictive</em> : +<strong class="vitesse">3</strong></li></ul>
<div class="combat-séparation">Contre</div>
<!-- second capitaine de même structure -->
```

Rejeu 5.24 sur exemple à deux capitaines : 0 carte avec ce libellé; 2 cartes avec le libellé normalisé « Capacités spéciales » (dégâts toujours « - », valeurs des effets non prises comme stats). Ensuite, simuler une liste non fermée : 0 carte même avec le bon libellé. Double rendu/restauration exacts pour ces quatre scénarios. Ne pas modifier le forum.

## Proposition

Nommer et reconnaître un format de capitaine spécifique. Le libellé alternatif ne doit faire foi que si un triplet complet avec le tiret de dégâts, un nom de capitaine, une opposition et les listes possédées sont attestés. Une liste mal fermée doit être séparée seulement si une nouvelle fiche autonome est indiscutable; à défaut conserver le format natif. Préserver les intitulés, le tiret, tous les textes d'effets et attributs de capacité; ne pas créer un total ni convertir les valeurs mentionnées dans des manœuvres. Tester des faux positifs, un seul capitaine, listes imbriquées légitimes, citations et blocs de code. Aucun rapprochement arbitraire avec les profils ou les chaloupes déjà prises en charge.

Codex/develop; exemple synthétique validé, correction intégrale et contrôle en session membre à faire.
