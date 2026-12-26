# HUD-RESERVE — Vies d'un totem et annonce d'initiative intermédiaire

[Retour au suivi](../SUIVI.md) · [AUD-017](AUD-017-cycle-1800-v522.md)

## Observation

Deux tours d'un sujet réservé comportent un compteur de vies d'un totem resté natif, malgré le rendu correct des autres cartes et une alerte partielle. Un tour voisin convertit correctement le même compteur. Le compteur est suivi de capacités puis d'une annonce d'initiative, avant un nouveau bandeau de vitesse ou une nouvelle fiche.

## Reproduction synthétique (5.24)

```html
<div class="titre">Combat de test</div><br>
<strong class="bestiaire-nom">Totem {Renforcé}</strong> : <strong class="vitalité">{3 vies}</strong><br>
<ul><li class="capacité_spéciale"><em>Effet fictif</em> : Description fictive.</li></ul><br>
<a class="mentiontag" href="/u9999">@Exemple</a> reprend la main et commence le tour !<br><br>
Vitesse de l'équipe : <strong class="vitesse">50</strong><br>
<!-- deux fiches normales et une opposition -->
```

Dans la variante avec le texte d'initiative entre le totem et le bandeau : 2 cartes, totem natif, alerte partielle. Sans ce bloc intercalé (ou en le déplaçant avant le totem sur une copie de diagnostic), 3 cartes, compteur conservé et aucune stat inventée; plus d'alerte partielle. Les variantes avec prose arbitraire à la place du repère ou avec un nom d'auxiliaire quelconque restent partielles. Restauration exacte.

## Proposition

Dans `src/fighters/vitalite-seule.js`, compléter le test de limite des totems uniquement pour un repère d'initiative explicite, immédiatement suivi d'un bandeau d'équipe ou d'une fiche attestés. Ne pas déplacer la phrase dans le rendu définitif. Ne pas ajouter vitesse/dégâts au totem, ne pas convertir tout texte narratif en limite, ne pas assimiler les vies à des PV. Conserver les protections et l'alerte lorsque la limite est douteuse. Codex/develop.
