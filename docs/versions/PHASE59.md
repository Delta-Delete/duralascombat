# Phase 5.9 · Outils du staff

La révision `5.0.0-dev.5.9` reste sur `develop`. La [phase précédente](PHASE58.md) reste la référence pour le moteur. Cette révision modifie l’atelier et la maintenance. Elle laisse le lanceur, le moteur du forum et le registre de portraits inchangés.

## Retirer un lot de sa copie locale

L’[atelier](../../editeur/index.html) complétait les anciennes sauvegardes avec les lots manquants du site. La suppression de la dernière fiche d’un lot le rendait impossible à distinguer d’un lot encore inconnu de cette copie.

- Le retrait de la dernière fiche inscrit le numéro du lot dans `removedLots`. L’ouverture, les retouches, l’export JSON et l’import de cette sauvegarde conservent le retrait. Le ZIP destiné au site et le registre publié excluent ces marqueurs.
- La fusion consulte les lots effectivement disponibles sur le site. Une retouche locale est conservée. Un conflit de nom, de catégorie ou de compte met le lot concerné en attente. Les autres lots peuvent arriver.
- Lors de la reprise d’une ancienne copie, une provenance locale identifiant la fiche supprimée et son lot permet de restaurer le marqueur. L’ouverture seule ne réécrit pas le stockage. Un ancien JSON sans cette trace reçoit les lots manquants comme auparavant.
- **Recharger le site** remplace volontairement toute la copie locale après confirmation. Exporter son JSON avant ce remplacement pour garder ses retouches et ses retraits.

## Vérifier l’annuaire

Le navigateur peut refermer automatiquement le HTML tronqué. La [maintenance](../../maintenance/index.html) vérifie la fin de la réponse brute, les lignes de profils, les doublons, les pages intermédiaires de 50 comptes et la cohérence des totaux annoncés. Les profils déjà retrouvés restent visibles quand la lecture est partielle. Les alertes d’absence de la lecture précédente sont retirées.

| Annuaire simulé de 124 profils | V5.8 | V5.9 |
| --- | --- | --- |
| Trois pages complètes | Vérifié | Vérifié |
| 42 profils sur 50 en deuxième page | 8 fausses absences | Lecture partielle, aucune absence |
| 12 profils sur 24 en dernière page interrompue | 12 fausses absences | Lecture partielle, aucune absence |
| Un profil réellement absent d’une liste complète | 1 signalement | 1 signalement |

Sans compteur, une dernière page bien formée peut omettre des lignes sans laisser de trace. Par prudence, au-delà de quatre comptes manquants simultanément, l’outil suspend les conclusions d’absence quand il ne dispose d’aucun total. Une absence isolée reste à vérifier auprès du forum. Elle ne confirme jamais une suppression de compte.

## Passer de la maintenance à l’atelier

Les deux pages utilisent le [même lecteur de liens](../../liens-atelier.js). Prévoir ce fichier à la racine du site lors de la diffusion. Le nom est limité à 150 caractères et la famille à 80, comme dans le formulaire. L’outil conserve le signalement complet si ces limites sont dépassées et explique pourquoi la préparation est indisponible.

L’atelier distingue l’ouverture libre, un portrait demandé et un formulaire de création. Un identifiant absent, une demande contradictoire ou des champs invalides laissent la sélection vide. L’utilisateur peut choisir une fiche manuellement. Annuler la création ou le premier brouillon restitue également la sélection vide.

## Vérifications

Les [tests des lots](../../tests/phase59-lots.test.mjs) couvrent les 16 lots du registre de référence et les conflits avec de nouveaux lots. Les [tests de l’annuaire](../../tests/phase59-annuaire.test.mjs) incluent les interruptions et les relectures. Les [tests de navigation](../../tests/phase59-liens.test.mjs) exercent le passage entre les deux pages, les seuils du formulaire et les identifiants des 958 portraits.

Les essais complémentaires sous Chromium utilisent les pages réelles des outils et des réponses simulées. Ils couvrent IndexedDB, le stockage local de secours et la reprise depuis la 5.8. Le [rejeu privé](../../tests/README.md#corpus-privé) des 1 887 messages conserve les empreintes des trois lots de la 5.8. Aucun envoi de portrait ni changement de compte sur le forum.

La prochaine étape porte sur les omissions de Rabclaw, les 92 lectures partielles et les 34 autres présentations restées natives à examiner. La vérification du thème réel et la relecture du bilan précèdent toute diffusion.
