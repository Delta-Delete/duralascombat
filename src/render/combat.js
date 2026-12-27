  function render(root,hunt,fiche=false,legacyPartial=false,vulture){
    if(!root || root.closest?.(excluded))return 0;
    // Réserver les formes d’archives au deuxième passage sur un combat déjà établi.
    const round=legacyPartial&&!fiche&&allowPartialRound(root);
    if(round){
      repairRoundLists(root);
      freeListedTeam(root);
    }
    const cards=buildRoster(root,{block:hunt?.block,fiche,round,vulture});
    if(vulture&&(cards.length!==3||!effect(cards[1])||cards[0].querySelectorAll('li').length!==vulture.effects||
       cards[1].querySelector('li')||cards[2].querySelectorAll('li').length!==1))return reject(root,'vulture');
    detachedAbilities(root,cards,fiche);
    if(!fiche)turnDetails(root,cards);
    recognizeZeroKO(cards,fiche);
    if(!decorateEncounter(root,hunt,cards))return reject(root,'emptySide');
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
