# Phase 5 · Présentation du HUD

La révision `5.0.0-dev.5` fait suite à [l’audit du socle](https://github.com/Delta-Delete/duralascombat/blob/coordination/audits/SOC-004-audit-socle-v5.md). Elle reste sur `develop`. Les couleurs des races et les valeurs des statistiques restent celles du forum. Aucun changement de balisage pour les arbitres, de script administrateur ou de registre de portraits.

## Ce qui change

- **Noms et statistiques.** L’espacement s’adapte à la largeur de la fiche. Les statistiques peuvent rester à côté d’un nom court. Si la place manque, le groupe passe dessous et ses valeurs peuvent se répartir sur plusieurs lignes. Les anciennes valeurs barrées restent avec leur commentaire.
- **Capacités.** Une ligne utilisée et réduite se lit à sa taille normale au survol ou quand elle reçoit le focus. Sur les appareils sans survol, elle garde une taille lisible au repos. Les lignes bloquées et volées ne reçoivent pas ce comportement.
- **Clavier.** La touche Tab atteint les lignes utilisées réduites. Un lien déjà présent dans une capacité sert de point de focus. Les descriptions accessibles et les choix de tabulation du forum sont conservés. Une description du pictogramme complète les états reconnus quand la ligne ne dispose pas déjà de son propre libellé accessible. La restauration retire uniquement les attributs ajoutés par le HUD qui n’ont pas été modifiés depuis.
- **Légende et butin.** La légende garde son élément natif ouvrable au clavier. Son en-tête offre une cible tactile de 44 px au minimum sur les appareils à pointeur grossier. Sur une colonne très étroite avec une alerte, les icônes disposent d’une ligne séparée. Les gains et leurs liens longs peuvent se replier sous le libellé du butin.

## Vérification

Les [tests de présentation](../../tests/rendu/cartes-et-legende.test.mjs) contrôlent les huit états, la conservation du HTML et l’identité des nœuds. Les [scénarios navigateur](../../tests/controles-dom.mjs) ajoutent les mesures de largeur, le focus et la vérification d’une couleur injectée par le thème. Voir [les commandes de contrôle](../../tests/README.md).

Pour la vérification sur Forumactif, contrôler en particulier une capacité utilisée avec un lien, les commentaires de météo de Dame Ara, les huit pictogrammes, les gains au choix et les combats contenant des portraits. Une feuille de thème de test ne permet pas de confirmer le contraste de toutes les couleurs du forum, le rendu d’un écran tactile physique ni la restitution orale par chaque lecteur d’écran.
