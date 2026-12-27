# HUD-2895-100410 · Décoration CSS et anciens vaincus

[Retour](../SUIVI.md) · [AUD-036](AUD-036-cycle-0330-v522.md) · [Daim ancestral](HUD-3548-103474.md) · [Mers maudites](HUD-3620-102483.md)

## Observation

- [Piraterie en eaux troubles T2](https://www.lemondededuralas.org/t2895p50-piraterie-en-eaux-troubles-pw-edward-kidd#100410), [T3](https://www.lemondededuralas.org/t2895p50-piraterie-en-eaux-troubles-pw-edward-kidd#100820) ; [Daims T6](https://www.lemondededuralas.org/t3548p25-no-country-for-old-man-pw-greil-lonann#103474). En session membre 5.22, aucun HUD. Les trois corps DOM avant/après ?hud=off sont égaux par longueur et empreinte de chaîne, ainsi que par compte de champs. Ces cas ne sont pas un simple retard du lanceur.
- Dans les pirates, 6 champs par tour sous deux blocs div.combat-vaincu (Blergh A/B) ont text-decoration-line: line-through, display:block, visibility:visible, opacity:1. Le nom est un strong **sans classe**. Dans les daims, 15 champs sous les blocs barrés ; Daim D a un 0 brut après le nom, sans classe vitalité.
- [Mers maudites T2](https://www.lemondededuralas.org/t3620-attaque-bataille-des-mers-maudites#102483), 0 en ligne, et T1 [100183](https://www.lemondededuralas.org/t3620-attaque-bataille-des-mers-maudites#100183), 37 cartes, témoin positif. Le nouveau lecteur de pertes de la 5.25 reprend le T2.

## Reproduction minimale

```html
<style>.combat-vaincu{ text-decoration:line-through }</style>
<div class="combat-vaincu"><strong>Monstre A</strong> : <strong class="vitalité">0</strong><br>
<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">150</strong><br>
<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">200</strong></div>
```

Variante : nom classé correctement, valeur 0 brute au lieu du strong. Rejouer l'ensemble d'un tour authentique public en navigateur de test avec et sans la règle CSS ci-dessus (et .capacité_spéciale.utilisée barrée). Démonstration sur copies non publiée.

| Message | 5.22 sans règle / avec | 5.25 sans règle / avec | Copie 5.25 avec CSS et classification minimale |
| --- | --- | --- | --- |
| 100410 | 5 / 0 | 5 / 0 | 5 cartes, 16 lignes, 2 KO, alerte |
| 100820 | 6 / 0 | 6 / 0 | 6 cartes, 18 lignes, 2 KO, alerte |
| 103474 | 7 / 0 | 7 / 0 | 8 cartes, 8 lignes, 4 KO, sans alerte |
| 102483 | 31 / 0 | 31 / 31 | 31 cartes, 153 lignes |
| 100183 | 37 / 37 | 37 / 37 | 37 cartes, 156 lignes |

30 contrôles (5 messages × 3 variantes × 2 moteurs), double lecture et restauration exactes. Registre courant dans les deux moteurs de test ; aucun résultat de portrait comparé ici. Les deux premières corrections de copie consistent seulement à classer les noms; pour Daim D seulement, à typer son 0. Le moteur 5.25 traite déjà correctement le bilan de pertes des Mers maudites.

## Correction et vérification

- Codex, develop. Examiner [defeatedBlock dans visibilite.js](https://github.com/Delta-Delete/duralascombat/blob/97869efe0eac6c6440ab4403f27a423123645c17/src/detection/visibilite.js) : le garde-fou exige strong[class] et PV typés avant traitement des archives. Admettre uniquement la structure sûre du triplet, avec statut explicite, nom non ambigu et deux autres vrais champs. Ne jamais ignorer une rayure arbitraire ou un champ réellement masqué (display:none, opacity:0, etc.). Préserver les valeurs de vitesse/dégâts et exclure les vaincus des sommes automatiques. Ne pas calculer pour les tours incomplets. Ne rien modifier dans les posts.
- Rejouer ces trois cas, les Mers maudites corrigées, les témoins négatifs de visibilité, puis vérifier la candidate avec thème réel membre. Aucun nouveau correctif Codex publié par I.D.A.
