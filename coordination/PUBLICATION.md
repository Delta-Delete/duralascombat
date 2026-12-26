# Publier un correctif du HUD

[Suivi](../SUIVI.md) · [Comparer main et develop](https://github.com/Delta-Delete/duralascombat/compare/main...develop) · [Historique de GitHub Pages](https://github.com/Delta-Delete/duralascombat/actions)

## Séparation des branches

| Branche | Usage |
| --- | --- |
| `coordination` | Suivi et rapports. Ne jamais la fusionner avec le code du site. |
| `develop` | Version en préparation, à partir du dernier commit commun publié. |
| `main` et `gh-pages` | Même commit en régime normal. GitHub Pages sert `gh-pages`. Une divergence peut interrompre les publications de portraits. |

Ces règles organisent le travail des intervenants. Elles ne changent ni les droits GitHub, ni les paramètres du forum. Il n’y a aucun déploiement automatique depuis `develop`.

## Avant de préparer un lot

- [ ] Relire le suivi et identifier la personne chargée de la mise en ligne. Vérifier l’accord donné pour ce lot.
- [ ] Comparer les identifiants complets des derniers commits de `main` et `gh-pages`. S’ils diffèrent, identifier la publication en cours ou interrompue avant de continuer. L’éditeur gère la reprise de ses propres retouches de portraits.
- [ ] Intégrer à `develop` les changements récents de production, notamment les portraits, leur cadrage et leur opacité. En cas de conflit, examiner les deux versions. Ne pas remplacer le dépôt par une ancienne archive.
- [ ] Examiner la différence avec la production. Vérifier les fichiers concernés et la révision de `config.json`. Conserver le mode de diffusion et les réglages existants sauf décision explicite.
- [ ] Tester le problème signalé sur le candidat, puis un combat fonctionnel et un message ordinaire. Vérifier les vitesses manuelles et automatiques si le calcul est concerné. Sur les cas ambigus, contrôler que le message d’origine reste exploitable.

## Mise en ligne et clôture

1. Relire les deux références juste avant l’envoi. Si l’une a avancé depuis les tests, reprendre la comparaison et intégrer les nouvelles données.
2. Faire avancer les deux branches de publication vers le **même commit validé**, sans envoi forcé. Pour une écriture par API, contrôler le SHA attendu à chaque étape. Si un seul envoi aboutit, arrêter les autres publications et vérifier les références avant toute reprise.
3. Vérifier les deux SHA, le résultat de GitHub Pages, la révision servie et le message concerné dans le forum. Reporter le résultat et le lien du commit dans le suivi.
4. Garder `develop` à jour avec la version publiée en préservant les travaux en cours. En cas de régression, préparer un correctif ou un retour ciblé qui conserve les modifications intervenues depuis.

## Contrôle local facultatif

Avec Git et Python 3, depuis un clone du dépôt, mettre à jour les références distantes puis lancer le contrôle depuis la branche `coordination` ou une copie de son script.

```sh
git fetch origin
python3 coordination/verifier.py
```

Le script consulte les références locales `origin/*` sans écrire ni publier. Il vérifie l’accord des branches de production, la base de travail et la présence accidentelle du suivi dans le candidat. Il ne valide ni le rendu, ni l’accord de publication.
