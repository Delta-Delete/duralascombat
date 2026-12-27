  // Même vocabulaire pour les causes du forum et les collages du simulateur.
  const refusals=Object.freeze({
    markup:'Une balise de capacité semble mal fermée. Vérifie ses guillemets.',
    duel:'Les limites du duel sont ambiguës. Vérifie les deux fiches et leur séparation.',
    list:'Une liste ne permet pas de séparer les capacités des fiches.',
    group:'Le lecteur ne peut pas délimiter les groupes de combattants.',
    divider:'Le séparateur du bestiaire ne délimite pas correctement les deux camps.',
    emptySide:'Un côté du séparateur ne contient aucune fiche lisible.',
    earlyArchive:'Un tour antérieur à 2024 doit pouvoir être lu en entier pour recevoir le HUD.',
    vulture:'Le duel du Vautour exige trois fiches et les effets prévus pour chaque combattant.',
    hunt:'Des points de vie restent isolés dans le bloc de chasse.',
    incomplete:'Une ligne de statistiques reste sans fiche. Le HUD conserve le message entier.'
  });
  const hints=Object.freeze({
    tag:'Place la vitalité dans une balise strong ou span.',
    health:'Vérifie la valeur des PV et conserve une seule classe de statistique.',
    name:'Le nom avant les PV est illisible ou absent. Vérifie aussi les deux-points.',
    mismatch:'Le libellé et la classe de la statistique ne correspondent pas.',
    duplicate:'Une même statistique apparaît deux fois.',
    hidden:'Un libellé ou une valeur est masqué.',
    speed:'Vitesse non lue. Vérifie le libellé et la classe vitesse.',
    action:'Après la vitesse, vérifie les dégâts, les soins ou l’absorption.',
    order:'Place la vitesse avant les dégâts.',
    tail:'Vérifie la fin de la fiche et les capacités qui suivent les statistiques.'
  });
  const diagnosticTexts=Object.freeze({refusals,hints});
