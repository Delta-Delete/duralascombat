# AUD-004 · Cinq passes indépendantes sur le corpus public

[Suivi](../SUIVI.md) · [AUD-002](AUD-002-preaudit-4.21.md) · [Mesures](AUD-004-verification.json)

Périmètre : 1 465 messages rejoués, dont 1 383 messages de combat/archives et 82 fiches. 4 780 cartes (4 646 combat). Aucun écart de nombre par rapport au dernier résultat 4.21, restauration DOM exacte dans les 1 465 cas. Base : candidate locale 4.21 SHA-256 `bd28503c265f12b671bbb3362ab43661160eebc24448161ddac59a1b130bb0a7`, registre public identique à V4.20. Tests sur captures, pas une publication ou validation visuelle live. Les cinq passes analysent séparément les données du rejeu complet, complétées par relecture du HTML original et 30 retests ciblés. Stàralas exclu.

## 1. Couverture et omissions silencieuses
- 107 tours déjà signalés (AUD-002). Hors alertes, 30 messages avec PV résiduels ; 9 présentent au moins un triplet candidat.
- **7 tours réellement incomplets sans alerte** : [Giga-pède, deux tours, aucun HUD](HUD-5108-127720-aud004.md), [Rabclaw, deux tours](HUD-2683-76915-aud004.md), [Sponk, trois tours](HUD-6502-154472-aud004.md).
- 2 autres candidats : p153524 protège une carte Nymeris existante, à ne pas toucher ; p77102 contient une citation BBCode littérale du Juge, ne pas l'ouvrir à la conversion automatique sans preuve. Parmi 10 messages à zéro HUD, 5 sont des citations blockquote réellement protégées, 1 récit RP ; les deux précédents sont les cas spéciaux, 2 sont Giga-pède.
- [25 PV auxiliaires seuls : Mirage / Totem](HUD-4823-124333-aud004.md), 21 tours n'ont que des candidats auxiliaires. Vérifier l'indépendance du bloc, pas de nombre ajouté artificiellement.

## 2. Valeurs et champs
- 14259 champs numériques fournis au constructeur comparés à leur texte rendu ; 30 retests ciblés d'absorption et de soin (y compris les champs secondaires), 0 différence résiduelle détectée.
- Ne pas confondre ce contrôle avec une preuve que tous les champs de la source ont été reconnus : les champs abandonnés auparavant (ex. Diablotine D) sont traités dans AUD-002 / passe 1.
- Les pourcentages, variations, chiffres de l'arbitre restent souverains.

## 3. Capacités, spoilers, zones protégées
- 9813 capacités natives simples recensées ; 11546 lignes d'effet après transformation. 4829 états explicites vérifiés, 0 écart de pictogramme détecté.
- Deux intitulés sans effet (« Aucune » et « / : ... ») sont omis en tant que placeholders, pas de capacité mécanique perdue dans ce contrôle.
- 1240 blocs code/citation/spoiler inspectés, 0 altéré ni détaché. **1 intrusion dans une carte personnalisée Kli-Cti déjà présente en 4.20** : [Zap'py](HUD-5925-155802-aud004.md). Priorité absolue : isoler le conteneur, ne pas modifier la carte spéciale.

## 4. K.O. et vitesse
- 310 cartes K.O., 98 retirées, aucune positive simple marquée KO. 15 Abigaël 0/0/0 gardées non-KO, exception attestée ; [1 Sournoiserie A 0 PV et nom barré non KO](HUD-5449-134299-aud004.md) à revoir.
- 567 bandeaux, 263 sommes volontairement indisponibles (limites, modificateurs, retrait, lecture partielle). [42 écarts numériques dans 39 messages](HUD-6673-156220-aud004.md), un déjà signalé. Les autres ne sont pas des erreurs confirmées ; aucun total publié ne doit être remplacé.

## 5. Portraits et identités
- 2683 cartes avec portrait ; 1963 sans (dont 1056 profils exacts à image volontairement vide). 0 portrait divergent pour un nom exact enregistré, 0 portrait disponible par correspondance exacte mais rendu absent.
- [3 variantes à valider, 9 cartes](HUD-6299-149796-aud004.md) : Azarël → Azariël (6), Melyndil → Melhyndil (1), @Garzvorgh dit "Kalevala" → Garzvorgh dit Kalevala (2).
- Kaïna/Ka-In et Azriel/Azariël : ne pas fusionner ; aucun portrait à inventer.

## Relais

Prioriser Kli-Cti (isolation), les 7 tours silencieux, puis Sournoiserie A. Les 25 auxiliaires seuls, 42 écarts de vitesse et les alias sont des dossiers à vérifier, pas une demande de fabriquer des informations ni de changer les règles. Codex gère seul la correction et publication ; I.D.A. vérifiera la candidate effectivement intégrée (AUD-003). Aucun code du HUD ni branche de production modifiés.
