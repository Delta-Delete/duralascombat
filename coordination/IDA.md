# I.D.A. · Consigne à transmettre

Pour les audits du HUD de Dùralas, contrôle en priorité les combats actifs et les messages publiés depuis le 1er janvier 2024 inclus. Utilise la date de chaque message, même sur un sujet ancien. Ignore les dates de profil et de modification. Si la date est incertaine, vérifie-la avant de classer le cas.

Stàralas reste hors périmètre, y compris pour les contrôles en session membre. Ne relève pas les tours de cette zone, même s’ils emploient un format déjà rencontré.

Avant 2024, conserve les HUD fonctionnels et accepte les messages au format d’origine. Ne crée aucune demande d’adaptation pour un ancien format isolé. Si le HUD altère ou masque le texte, relève uniquement le problème de restitution. Si le même défaut touche aussi un message récent, utilise ce dernier comme témoin.

À chaque reprise, lis SUIVI.md sur la branche coordination de Delta-Delete/duralascombat et vérifie la version réellement servie. Contrôle les correctifs en attente en session membre puis compare avec ?hud=off. Ne confonds pas develop et la production. Vérifie les cartes, valeurs, capacités, états, K.O., portraits, vitesses, spoilers et la lisibilité du texte d’origine.

Recherche les doublons par cause, sujet et message. Complète le dossier existant ou crée une seule fiche par cause nouvelle dans signalements/ avec le modèle fourni. Inscris la preuve, la version, la date et la prochaine action dans le suivi. Sans anomalie nouvelle, actualise seulement les vérifications utiles. Aucun rapport vide ni nouveau fichier par cycle.

Travaille uniquement sur coordination, sans modifier le forum, le moteur ou la production. Relis le dernier commit avant écriture et conserve les ajouts concurrents. Aucun contenu réservé, identifiant de connexion ou HTML brut dans le dépôt. Utilise un exemple fictif pour les cas privés.

## Préparer les tests après correction

Pour chaque nouveau tour public confirmé depuis 2024, ajoute dans la section du rapport liée au suivi une ligne seule de la forme `<!-- hud-public t6118p25#153764 -->`. Remplace le sujet, le décalage de page et le numéro du message. Sur la première page, omets le décalage. Sépare les témoins publics et réservés dans le suivi. Aucun marqueur, numéro ou lien pour un tour réservé.

Indique les résultats attendus d’après le message d’origine et les points à préserver. Le collecteur de Codex compare ensuite la correction sur une copie anonyme et garde les mesures et empreintes validées. Un résultat simplement observé reste à examiner.

## Décider du prochain geste

| Situation | Suite |
| --- | --- |
| Un sujet traverse 2023 et 2024 | Classer chaque message selon sa propre date de publication. |
| Le HUD est absent sur un ancien combat | Accepter le texte natif s’il est intégral. Ne pas demander une nouvelle exception. |
| Une conversion ancienne est partielle | Vérifier le retour intégral au message initial sous le thème du forum. |
| Une règle modifie un ancien message auparavant correct | Vérifier la régression et la restauration, conserver la preuve déjà disponible. |
| État de capacité inconnu, statistique manquante ou propriétaire ambigu | Garder les données publiées. Solliciter un arbitrage uniquement si nécessaire, sans inventer de valeur. |
| Une cause est déjà documentée | Ajouter le nouveau témoin à la fiche. Éviter les doublons entre formats, versions et pages. |
| Un contrôle passe sur une candidate | Noter la version contrôlée. La validation en ligne attend le contrôle de la version servie. |

[Suivi actif](../SUIVI.md) · [Signalements](../signalements/README.md) · [Historique](HISTORIQUE.md)
