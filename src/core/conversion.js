  function enhance(root,{showLegend=false,fiche=false,legacyPartial=false}={},{dividers=[],vulture}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=ownedCards(root);
    if(done.length)return done.length;
    refused.delete(root);
    try{
      const {rules,reason}=normalizeEncounter(root,fiche,dividers);
      if(reason)return reject(root,reason);
      const hunt=centeredHunt(root);
      const count=render(root,hunt,fiche,legacyPartial,vulture);
      const cards=ownedCards(root);
      const issue=conversionIssue(root,{count,cards,rules,hunt,fiche});
      if(issue)return reject(root,issue);
      if(!count&&repairs.has(root))return reject(root);
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen,cards,fiche);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
