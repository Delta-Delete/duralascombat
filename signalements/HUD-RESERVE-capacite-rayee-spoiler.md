# HUD-RESERVE · Capacité textuelle barrée avec BR et spoiler imbriqués

[Suivi](../SUIVI.md) · [Règles](../coordination/IDA.md)

## Témoin réservé

Un duel publié en 2024, contrôlé en session membre le 27 décembre 2026 à 15 h 56 CET sur 5.38, puis HUD désactivé. L'accès invité demande une connexion. Deux cartes, six effets sur neuf intitulés hors spoilers ; les trois lignes du premier combattant restent natives et sa légende indique Lecture partielle. L'autre liste de six lignes est montée avec les états non renseignés. Six valeurs de statistiques et deux spoilers sont présents ; aucun K.O. ni débordement/image cassée observé. Pas d'identifiant ni de texte source dans ce dossier. Recherche dans les dossiers des listes historiques et Rowtag : la présence d'un spoiler au sein d'une capacité libre et barrée est une frontière distincte du SPAN à LI natifs et de la liste à tirets.

## Reproduction fictive

Dans un duel complet à deux triplets, la première liste contient trois lignes de type `× Intitulé : Description`. La deuxième est un SPAN sans attribut, STRIKE sans attribut contenant le titre, une description, des BR internes et un DL.spoiler, suivi immédiatement d'un état écrit entre accolades ; le dernier titre précède un autre spoiler indépendant. Le second combattant a une capacité conventionnelle. Les noms, descriptions et statistiques du modèle sont inventés.

22 rejeux DOM 5.38, tous avec restitution HTML et nœuds exacte. Modèle minimal sans BR interne et sans spoiler imbriqué : 2 cartes, 4 effets, état non renseigné pour les trois lignes non classées. Un BR à l'intérieur du STRIKE ou un DL.spoiler à l'intérieur suffit, isolément ou ensemble, à laisser les trois lignes du premier combattant natives : 2 cartes, 1 effet, alerte partielle. Un texte long seul ou un spoiler placé après la ligne ne provoque pas de blocage. L'original combine effectivement BR internes et spoiler imbriqué. Remplacer les lignes par LI classés les récupère mais invente une qualification pour les états non attestés ; rejet en tant que correctif. Aplatir le STRIKE ou déplacer le spoiler ne doit pas être livré comme réparation.

## Décision

À examiner par Codex : autoriser uniquement la structure de capacité textuelle attestée par l'intitulé et son propriétaire ; délimiter le spoiler existant sans en modifier le contenu, préserver le barré effectivement publié, l'état écrit et les autres titres. Le spoiler entier doit conserver son HTML, sa visibilité et son interaction ; pas d'effet ni de carte dedans. Sur le témoin réel, conserver deux triplets, six valeurs, les deux spoilers, les trois lignes du premier combattant puis six du second. Aucune invention d'état actif/utilisé, aucun portrait ou K.O. ajouté, aucune transformation du récit. Ne pas élargir le lecteur de listes libres à tout SPAN ou DL : une citation/récit/spoiler autonome reste protégé. Modèle fictif reproduit, mais lecture réelle après correction à contrôler en membre. Aucun changement de production par I.D.A.
