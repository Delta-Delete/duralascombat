  function enhance(root,{showLegend=false,fiche=false,legacyPartial=false}={},{dividers=[],vulture}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=ownedCards(root);
    if(done.length)return done.length;
    refused.delete(root);
    try{
      // Une citation non fermée dans class peut avaler le nom d’une capacité
      // et les récompenses. Ne jamais transformer le contenu de l’attribut en HTML.
      if(Array.from(root.querySelectorAll('li[class]')).some(li=>active(li.parentElement)&&!cryptLoot.has(li)&&
         /(?:<|&lt;)(?:em|strong|span|br|div)\b/i.test(li.getAttribute('class'))))return reject(root,'markup');
      if(!repairDuels(root))return reject(root,'duel');
      if(repairLists(root)===false)return reject(root,'list');
      if(repairGroups(root,fiche?[]:dividers)===false)return reject(root,'group');
      repairQuests(root);
      for(const list of root.querySelectorAll('ul,ol')){
        if(!active(list)||!is(step(list,'previousSibling'),header)||!/^capacités? spéciales?$/.test(trim(step(list,'previousSibling').textContent)))continue;
        const sep=Array.from(list.children).find(n=>is(n,'hr'));
        if(!sep||!Array.from(list.childNodes).slice(0,Array.from(list.childNodes).indexOf(sep)).every(n=>is(n,'li')||blank(n)||line(n))||
          !list.querySelector(':scope > li')||range(sep,list.lastChild).some(n=>is(n,'li,ul,ol')||n.nodeType===1&&n.querySelector(vital)))continue;
        const tail=range(sep,list.lastChild);
        saveRepair(root,()=>list.append(...tail));list.after(...tail);
      }
      const rules=Array.from(root.querySelectorAll(legacyRule)).filter(n=>active(n)||
        (is(n.parentElement,liSelector)&&active(n.parentElement.parentElement)));
      if(!fiche&&rules.length===2)openingRule(root,rules);
      if(rules.length){
        if(root.querySelector('.bestiaire-fiche')||rules.some(n=>!is(n,'div')||
           !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return reject(root,'divider');
        for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return reject(root,'divider');
      }
      const hunt=centeredHunt(root);
      const count=render(root,hunt,fiche,legacyPartial,vulture);
      if(count&&!fiche&&rules.length&&narrativeRule(root,rules.at(-1)))rules.pop();
      if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return reject(root,'hunt');
      if(!fiche&&count&&incomplete(root)&&!partialArchives.has(root))return reject(root,'incomplete');
      if(rules.some(n=>!ornaments.has(n))&&!partialArchives.has(root))return reject(root,'divider');
      const cards=ownedCards(root);
      for(const card of cards){
        const divider=originals.get(card)?.emptyBefore;
        if(divider&&!ornaments.has(divider)&&!partialArchives.has(root))return reject(root,'divider');
      }
      if(rules.length&&!partialArchives.has(root)){
        let members=0;
        for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
          if(originals.has(n))members++;
          else if(rules.includes(n)){if(!members)return reject(root,'emptySide');members=0}
        }
        if(!members)return reject(root,'emptySide');
      }
      if(!count&&repairs.has(root))return reject(root);
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen,cards,fiche);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
