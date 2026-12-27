  function render(root,hunt,fiche=false,legacyPartial=false){
    if(!root || root.closest?.(excluded))return 0;
    // Réserver les formes d’archives au deuxième passage sur un combat déjà établi.
    const round=legacyPartial&&!fiche&&allowPartialRound(root);
    if(round){
      repairRoundLists(root);
      freeListedTeam(root);
    }
    const cards=buildRoster(root,{block:hunt?.block,fiche,round});
    detachedAbilities(root,cards,fiche);
    if(!fiche)turnDetails(root,cards);
    recognizeZeroKO(cards,fiche);
    if(!decorateEncounter(root,hunt,cards))return reject(root);
    if(cards.length)readLoot(root,cards);
    const teams=teamBanners(root,cards);
    for(const card of cards){
      teamBeforeCard(root,card,teams);
      separateTeamCards(root,card);
    }
    if(legacyPartial&&!fiche)flagPartialArchive(root,cards);
    applyTeamTotals(teams.fresh,fiche);
    return cards.length;
  }
