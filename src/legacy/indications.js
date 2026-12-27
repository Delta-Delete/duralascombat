  // Un chiffre, une réponse négative ou un simple séparateur ne marque
  // une rubrique vide que sur sa propre ligne, sans puce attenante.
  function archiveAnswer(label,first){
    if(first?.nodeType===3?!/^\s*:?\s*(?:non|0|\/|Bushi améliorée|\d+% de dégâts aux alliés)/i.test(first.data):!is(first,header))return;
    if(first?.nodeType===3&&/^\s*:\s*(?:Bushi améliorée|\d+% de dégâts aux alliés)/i.test(first.data))
      return combatDetail(label)?inlineDeck(label,first):undefined;
    if(is(first,header)&&trim(first.textContent)==='butin'&&combatDetail(label)&&combatDetail(first)&&
       !first.children.length&&first.attributes.length===1&&label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&
       first.nextSibling?.nodeType===3&&(compactLootGaps.has(label)||/^\s*:\s*(?:\d+ âmes? \+ )?\d+ (?:po|pièces d['’]or)(?: \+ \d+ po\/tour(?: passé)?)?\.?\s*$/iu.test(first.nextSibling.data))&&
       range(label,first).slice(1,-1).every(n=>blank(n)||line(n)&&!n.attributes.length)&&
       range(label,first).some(line))return {none:true,last:first.previousSibling};
    let text='',last=label;
    while(last.nextSibling?.nodeType===3&&text.length<=30){last=last.nextSibling;text+=last.data;}
    if(!/^\s*:\s*(?:non|0|\/(?:\s*\/)+)\s*$/i.test(text)||last.nextSibling&&!line(last.nextSibling))return;
    const next=step(last);
    if(is(next,'li,ul,ol,dl,em,i')||star(next)||!combatDetail(label))return;
    return {none:true,last};
  }

  // Des éditeurs ont remplacé un accent ou placé le nom de classe dans
  // l'attribut. Ne reconnaître que les formes recensées après un triplet.
  function repairAbilityTokens(root){
    const typo=n=>is(n,'li')&&n.attributes.length===1&&(
      /^(?:capacité_spéciame|capacitè_spéciale)$/.test(n.className)||
      n.attributes[0].value===''&&['"capacité_spéciale"','classécapacité_spéciale"'].includes(n.attributes[0].name));
    if(!Array.from(root.querySelectorAll('li:not(.capacité_spéciale)')).some(typo)||
       !archiveContext(root)||!newFormatAllowed(root)||!archiveProof(root))return;
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const head=legacyTriplet(hp);
      if(!head||!visibleMarker(head.name,root)||!visibleMarker(hp,root)||hp.closest('ul,ol,li'))continue;
      let label=step(head.last);
      const box=is(label,'div.sans_br')?label:null;
      if(box)label=box.firstElementChild;
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!combatDetail(label))continue;
      const list=step(label);
      let item=box&&is(list,'ul')&&!list.attributes.length?list.firstElementChild:list;
      while(line(item)&&box)item=item.nextElementSibling;
      const items=[];
      while(typo(item)&&items.length<20){
        const title=item.firstElementChild;
        if(!is(title,'em')||title.attributes.length||title.children.length||!title.textContent.trim()||
           !visibleMarker(title,root)||item.closest(untouched)||
           !(/^\s*:\s*\S/.test(title.nextSibling?.textContent||'')||/:\s*$/.test(title.textContent)&&/^\s*\S/.test(title.nextSibling?.textContent||''))||displayHidden(item)||unsafe([item])||
           item.querySelector('li,ul,ol,dl,code,pre,blockquote,q'))break;
        items.push(item);item=step(item);
      }
      for(const old of items){
        const li=root.ownerDocument.createElement('li');
        li.className='capacité_spéciale';
        saveRepair(root,()=>{old.append(...li.childNodes);li.replaceWith(old);resolvedAbilities.delete(li);});
        old.replaceWith(li);li.append(...old.childNodes);resolvedAbilities.set(li,'unknown');
      }
    }
  }

  // Deux entêtes du même duel ont une précision sur la ligne de titre.
  // Les decks gardent leur spoiler d'origine, hors des calculs de vitesse.
  function inlineDeck(label,first){
    const root=label.closest('.postbody');
    if(!exactTurn(root,'lamesAnciennes',true)||!line(first.nextSibling))return;
    const text=first.data.replace(/^\s*:\s*/,'').trim();
    const deck=/^Bushi améliorée \(\+\d+, [^()]{1,80}\)$/i.test(text);
    if(!deck&&!/^\d+% de dégâts aux alliés, puis \d+%\/tour$/i.test(text))return;
    const titles=deck?['deck front²','deck élémentaire','paralysie','bushi']:[];
    const spoilers=deck?2:0;
    titles.push('deck front combiné','and my axe !');
    const rows=[{text,unknown:true}];
    let last=first;
    for(const [i,title] of titles.entries()){
      const item=step(last),head=item?.firstElementChild;
      if(!is(item,'li')||item.attributes.length||!is(head,'em')||head.attributes.length||head.children.length||
         !visibleMarker(head,root)||!trim(head.textContent).startsWith(title)||unsafe([item])||
         item.querySelector('li,ul,ol,blockquote,code,pre,.vitalité,.dégâts,.vitesse')||
         item.querySelectorAll('dl.codebox.spoiler').length!==(i<spoilers?1:0))return;
      rows.push({native:item});last=item;
    }
    const next=step(last);
    if(next&&(!bareName(next)||stat(step(next))!=='vitalité'))return;
    for(const {native} of rows)if(native){
      resolvedAbilities.set(native,'unknown');
      saveRepair(root,()=>resolvedAbilities.delete(native));
    }
    return {label,last,rows};
  }
