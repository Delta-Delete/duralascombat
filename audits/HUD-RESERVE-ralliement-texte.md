# HUD-RESERVE — Ancienne ligne de ralliement non balisée

[Retour au suivi](../SUIVI.md) · [AUD-017](AUD-017-cycle-1800-v522.md)

Un ancien tour réservé est en couleurs HTML sans classes, les deux fiches apparaissent mais deux alertes sont signalées. Le texte de ralliement est dépourvu de balisage de capacité et suivi d'un butin (distinct des capacités).

## Exemple inventé

```html
<div align="center">Début du combat Exemple A - Exemple B</div><br>
Exemple A : <font color="#008000">99</font><br>Vitesse : <font color="#FFFF00">21</font><br>Dégâts : <font color="#cc0000">34</font><br>
<i>Ruse :</i> effet fictif<br><br>
VS<br><br>
Exemple B : <font color="#008000">77</font><br>Vitesse : <font color="#FFFF00">15</font><br>Dégâts : <font color="#cc0000">12</font><br>
Dé de ralliement : 2 (+1 selon condition fictive)<br>
Butin : un objet fictif.<br>
```

5.24, variante initiale : 2 cartes; 2 alertes (Lecture partielle et Tour partiellement converti). Mettre uniquement le libellé de ralliement en italique sur une copie donne 2 cartes, rattache la ligne au deuxième acteur, enlève les deux alertes; le butin est conservé. Mettre seulement le libellé butin en forme ne corrige rien. Double rendu/restauration exacts.

**Attention :** la conversion simplifiée de la ligne produit actuellement un état « normal » (affiché Actif) faute de classe. Ce n'est pas forcément le statut originel. Pour Codex, reconnaître uniquement le libellé de ralliement dans une vraie fiche ancienne et garder la règle métier validée si elle s'applique ; sinon indiquer état non renseigné en conservant le texte. Ne jamais convertir le butin en capacité ni les chiffres des conditions en statistiques. Vérifier les faux positifs, la reconnaissance du butin et les statuts historiques.
