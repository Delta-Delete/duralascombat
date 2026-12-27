# 5.48 · Diagnostic intégré au forum

Le [guide du diagnostic](../combats.md#diagnostic-sur-le-forum) explique comment ouvrir le bilan d’un sujet et retrouver une fiche. La [configuration en ligne](https://delta-delete.github.io/duralascombat/config.json) indique la révision effectivement diffusée.

## Principe

Le paramètre unique `hud=diagnostic` active la collecte sur la page courante. Sur les autres pages, le lanceur et le HUD fonctionnent sans panneau, sans requête vers la feuille du diagnostic et sans analyse complémentaire. Aucun changement de script Forumactif n’est nécessaire.

Le [filtre](../../src/core/filtre.js) permet le chargement du moteur sur demande. Le [pilote](../../src/core/pilote.js) garde le contrôle de l’éligibilité de la page, du répertoire des fiches et du rendu. Si le préfiltre écarte la page, la [collecte](../../src/diagnostics/forum.js) décrit les indices visibles sans convertir le message ni télécharger le registre et les styles de combat. Le simulateur conserve sa lecture isolée, propre aux collages.

Chaque conversion utilise le lecteur du forum une seule fois. La trace conserve le résultat final des reprises, les catégories de la légende et les positions de vitalité visibles. Le panneau ne recopie ni nom, ni adresse du message, ni extrait de HTML. Ses boutons rejoignent les éléments de la page. Fermer le panneau laisse les fiches en place. Aucun envoi vers le suivi, GitHub ou I.D.A. n’est déclenché.

## Vérifications hors ligne

Le rejeu sous Chromium compare la 5.47, la 5.48 ordinaire et le diagnostic. Les 59 pages de l’échantillon conservent le même rendu des messages après neutralisation du paramètre de révision des images. Les 1 089 occurrences de messages contiennent 1 010 fiches et 2 030 lignes individuelles. Les 1 088 zones protégées et les nœuds restitués après restauration restent identiques.

| Résultat par message | Nombre |
| --- | ---: |
| Lu | 114 |
| Lecture partielle | 32 |
| À vérifier | 28 |
| Format d’origine | 11 |
| Lecture refusée | 10 |

L’échantillon comporte volontairement des cas difficiles. Ces nombres ne donnent pas un taux d’erreur du forum. Les 32 messages partiels ne correspondent pas aux 38 fiches partielles une pour une. Un tour peut contenir plusieurs fiches partielles ou garder un bloc entier dans le texte d’origine. Sur les 11 messages au format d’origine, sept manquent de contexte confirmé. Quatre présentent un indice de nom ou de vitesse sans cause globale certaine.

Les six pages ordinaires de contrôle restent sans fiche. Deux tours de 46 et 34 fiches conservent chacun six fiches partielles. Les sept tours de référence de Gealbhan restent lisibles avec leurs 49 fiches. Le panneau et les commandes de navigation ont été vérifiés sur une scène synthétique à six largeurs de 280 à 1 280 pixels. Le raccourci du simulateur a été vérifié à 320, 375, 768 et 1 280 pixels.

## Limites

L’outil aide à localiser une difficulté de lecture. Il ne valide ni une décision d’arbitrage ni l’intégralité d’un calcul de combat. Il ne parcourt pas les autres pages du sujet. Le contrôle local ne reproduit pas toutes les règles CSS du thème, les permissions d’un membre ou une panne du lanceur. La [procédure d’essai](../installation.md#vérifier-la-candidate-en-session-membre) permet de contrôler le rendu sur le forum.
