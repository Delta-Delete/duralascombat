  // Ces vieilles listes sans classe ont un titre en emphase et des decks
  // repliables. Ne jamais consulter les valeurs ni les effets des spoilers.
  function enclosedDeck(root,head,label){
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!exactTurn(root,'paquetsAnciens',true)||
       !combatDetail(label)||!is(head.name,'strong')||head.name.children.length)return;
    const list=step(label),owner=key(head.name.textContent);
    if(!is(list,'ul')||list.attributes.length||unsafe([list])||concealed(list,root,true)||
       list.parentElement!==head.name.parentElement||Array.from(list.childNodes).some(n=>!is(n,'li')&&!line(n)&&!blank(n)))return;
    const next=step(list),companion='hélène (compagnon de thauthaudarmafur)';
    let expected,boxes;
    if(owner==='thauthaudarmafur'||owner===companion){
      const leader=owner==='thauthaudarmafur';
      if(!is(next,'strong.bestiaire-champ')||stat(step(next))!=='vitalité'||!visibleMarker(next,root)||
         key(next.textContent)!==(leader?'sournoiserie a (thauthau)':'sournoiserie a (hélène)'))return;
      expected=leader?['deck front²','deck élémentaire',"boussole d'exploration",'fourberie pirate','attaque élémentaire','hurlement']:
        ['deck front²','deck élémentaire','paralysie',"boussole d'exploration",'fourberie pirate','hurlement'];
      boxes=[0,1];
    }else if(owner==='azriel'||owner==='arlequine maudite'){
      const player=owner==='azriel';
      if(!is(next,'u')||!visibleMarker(next,root)||trim(next.textContent)!==(player?"invocations d'azriel":"invocations de l'arliquine maudite"))return;
      expected=player?['tarot toro',"deck d'invocation"]:['abyssal','télépathie','arlequin maudit',"deck d'invocations",'tarot du soleil levant','piège'];
      boxes=player?[0,1]:[2,3,4];
    }else return;
    const items=Array.from(list.children).filter(n=>is(n,'li'));
    if(items.length!==expected.length)return;
    for(const [i,item] of items.entries()){
      if(item.attributes.length||concealed(item,root,true)||!oldTitle(item.firstChild)||trim(item.firstChild.textContent)!==expected[i]||
         Array.from(item.children).some(n=>!line(n)&&!oldTitle(n)&&!is(n,'dl.codebox.spoiler'))||
         item.querySelectorAll(':scope > dl.codebox.spoiler').length!==Number(boxes.includes(i)))return;
    }
    const rows=items.map(source=>{
      const original=Array.from(source.childNodes);
      return {source,original,parts:original,unknown:true};
    });
    return {label,last:list,rows};
  }
