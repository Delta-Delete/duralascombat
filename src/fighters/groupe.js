  // Un auxiliaire ne peut pas à lui seul valider un groupe. Construire les
  // combattants complets avant les PV isolés, puis rattacher les protections.
  // Chaque passe relit le DOM tel que l’a laissé la précédente.
  function buildRoster(root,{block,fiche,round}){
    if(fiche)repairProfileInvocation(root);
    readSpecialFighters(root);
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=parse(hp,root,block,fiche,round);
      if(card)build(card);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readPlainCamp(card);
    readAuxiliaries(root,fiche);
    for(const card of root.querySelectorAll('[data-fdc]'))readProtections(card);
    if(!fiche)isolatedMirages(root);
    if(round)roundProtections(root);
    return ownedCards(root);
  }
