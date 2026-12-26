  function reject(root){
    restore(root);refused.add(root);
    return 0;
  }
  function incomplete(root){
    // Une ligne de vitesse ou de dégâts non rattachée signale une fiche
    // incomplète. Les mentions de stats en prose et les engins à PV seuls
    // ne sont pas des fiches de combattant.
    for(const n of root.querySelectorAll(header)){
      if(active(n)&&!concealed(n,root)&&!n.closest('li')&&/^(vitesse|dégâts?|absorption|soins?)$/.test(trim(n.textContent)))return true;
    }
    for(const hp of root.querySelectorAll(vital)){
      if(!active(hp)||concealed(hp,root)||hp.closest('li')||effect(hp))continue;
      const name=hp.previousElementSibling;
      if(bareName(name)&&step(name)===hp&&hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(hp.previousSibling.data))return true;
    }
    return false;
  }
  function enhance(root,{showLegend=false,fiche=false,legacyPartial=false}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length)return done.length;
    refused.delete(root);
    try{
      // Une citation non fermée dans class peut avaler le nom d’une capacité
      // et les récompenses. Ne jamais transformer le contenu de l’attribut en HTML.
      if(Array.from(root.querySelectorAll('li[class]')).some(li=>active(li.parentElement)&&
         /(?:<|&lt;)(?:em|strong|span|br|div)\b/i.test(li.getAttribute('class'))))return reject(root);
      if(!repairDuels(root)||repairLists(root)===false||repairGroups(root)===false)return reject(root);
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
           !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return reject(root);
        for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return reject(root);
      }
      const hunt=centeredHunt(root);
      const count=render(root,hunt,fiche,legacyPartial);
      if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return reject(root);
      if((!fiche&&count&&incomplete(root)&&!partialArchives.has(root))||(rules.some(n=>!ornaments.has(n))&&!partialArchives.has(root)))return reject(root);
      const cards=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
      for(const card of cards){
        const divider=originals.get(card)?.emptyBefore;
        if(divider&&!ornaments.has(divider)&&!partialArchives.has(root))return reject(root);
      }
      if(rules.length&&!partialArchives.has(root)){
        let members=0;
        for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
          if(originals.has(n))members++;
          else if(rules.includes(n)){if(!members)return reject(root);members=0}
        }
        if(!members)return reject(root);
      }
      if(!count&&repairs.has(root))return reject(root);
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen,cards,fiche);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
