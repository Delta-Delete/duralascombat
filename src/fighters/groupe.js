  // @include fighters/vaincus.js
  // Un auxiliaire ne peut pas à lui seul valider un groupe. Construire les
  // combattants complets avant les PV isolés, puis rattacher les protections.
  // Chaque passe relit le DOM tel que l’a laissé la précédente.
  function buildRoster(root,{block,fiche,round,vulture}){
    if(fiche)repairProfileInvocation(root);
    const expedition=expeditions.get(root);
    if(!expedition)readSpecialFighters(root);
    // Dans le donjon, un descriptif de récompense peut avoir son propre
    // triplet. Ne lire que les acteurs délimités avant la conversion.
    for(const hp of expedition?.actors||Array.from(root.querySelectorAll(vital))){
      const card=manorCards.get(hp)||parse(hp,root,block,fiche,round)||(!fiche&&crossedArchive(hp,root));
      if(card&&vulture?.counter===hp)card.health=captureGauge(hp,'vies','Vies :',true);
      if(card)build(card);
    }
    if(expedition){
      if(!expedition.skarn)completeDungeon(root);
      if(Array.from(expedition.actors).some(hp=>!hp.closest('[data-fdc]')))partialArchives.add(root);
      return ownedCards(root);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readPlainCamp(card);
    readAuxiliaries(root,fiche);
    for(const card of root.querySelectorAll('[data-fdc]'))readProtections(card,vulture);
    if(!fiche)isolatedMirages(root);
    if(round)roundProtections(root);
    if(!fiche&&specializations.has(root)&&archiveHas(root,'specialisationsKashay')&&
       (incomplete(root)||root.querySelector('[data-fdc][data-partial]')||
       Array.from(root.querySelectorAll(header)).some(n=>active(n)&&/^(capacités spéciales|bonus|malus)$/.test(trim(n.textContent)))))
      partialArchives.add(root);
    return ownedCards(root);
  }
