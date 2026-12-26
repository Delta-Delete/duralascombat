  // La dernière puce peut avoir absorbé une invocation, le code à copier
  // et l'équipement. Ne la scinder qu'après une description, deux retours
  // et un triplet numérique complet. La copie et la suite restent hors HUD.
  function repairProfileInvocation(root){
    if(!archiveContext(root))return;
    for(const name of root.querySelectorAll('li.capacité_spéciale > strong.invocation')){
      const item=name.parentElement,block=item.parentElement;
      if(!is(block,'div')||!active(block)||block.closest('li,ol,ul')||step(item)||
         !newFormatAllowed(item)||item.className!=='capacité_spéciale'||item.attributes.length!==1||
         !oldDescription(item.firstChild,item.firstChild?.nextSibling)||displayHidden(item)||unsafe([item])||
         rawOpening.test(item.firstChild.textContent)||rawProtected?.has(item.firstChild.nextSibling))continue;
      const begin=item.firstChild.nextSibling.nextSibling;
      if(!line(begin)||begin.attributes.length||!line(begin.nextSibling)||begin.nextSibling.attributes.length||
         begin.nextSibling.nextSibling!==name||siegeEngine(name.textContent))continue;
      const hp=step(name),row=legacyTriplet(hp);
      if(!row||row.name!==name||!profileEnd(profileNext(row.last)))continue;
      const triplet=range(name,row.last);
      if(triplet.some(n=>line(n)?n.attributes.length:n.nodeType!==1&&!blank(n)))continue;
      const elements=triplet.filter(n=>n.nodeType===1&&!line(n));
      if(elements.length!==6||elements.some(n=>n.children.length||n.attributes.length!==1||
         n.classList.length!==1||displayHidden(n))||![hp,elements[3],row.last].every((n,i)=>
           stat(n)===['vitalité','vitesse','dégâts'][i]&&/^\d{1,8}$/.test(n.textContent.trim())))continue;
      let caption=step(item,'previousSibling');
      while(nativeContinuation(caption))caption=step(caption,'previousSibling');
      if(!abilityHeading(caption)||!visibleMarker(caption,root))continue;
      const damage=step(caption,'previousSibling');
      let owner=damage;
      for(let i=0;i<4;i++)owner=step(owner,'previousSibling');
      if(stat(damage)!=='dégâts'||stat(owner)!=='vitalité')continue;
      const tail=range(begin,item.lastChild);
      item.after(...tail);
      let accepted=false;
      try{
        const main=parse(owner,root,null,true),summon=parse(hp,root,null,true);
        accepted=!!(main?.label===caption&&main.loose?.at(-1)===item&&summon?.name===name&&
          summon.nodes.at(-1)===row.last&&summon.none&&!summon.partial);
      }finally{
        if(accepted)saveRepair(root,()=>item.append(...tail));
        else item.append(...tail);
      }
    }
  }
