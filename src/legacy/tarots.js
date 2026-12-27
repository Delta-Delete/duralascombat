  // La première puce appartient à Edouard. Le libellé qu'elle englobe
  // ouvre une autre série dont le propriétaire n'est pas indiqué.
  function repairTarotAlly(root){
    if(!exactTurn(root,'effetEdouard')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length)return;
    const matches=Array.from(frame.children).filter(n=>is(n,'strong.invocation')&&key(n.textContent)==='edouard');
    if(matches.length!==1)return;
    const name=matches[0],hp=step(name),stats=legacyTriplet(hp);
    if(!stats||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
       hp.textContent.trim()!=='1000'||step(step(hp))?.textContent.trim()!=='250'||stats.last.textContent.trim()!=='0')return;
    const item=step(stats.last),own=item?.firstChild,label=step(own);
    if(!is(item,liSelector)||!is(own,'em')||own.children.length||
       own.textContent.trim()!=='Augmente de 10% les dégâts aux alliés (hors invocation), puis 5%/tour'||
       !is(label,header)||trim(label.textContent)!=='capacités spéciales'||label.children.length||!line(label.previousSibling)||
       label.nextSibling?.data!==' :'||!line(label.nextSibling.nextSibling)||label.nextSibling.nextSibling!==item.lastChild||
       item.querySelector(reservedZones)||[item,own,label].some(n=>concealed(n,root,true)))return;
    const rows=[],titles=['lame x',"deck d'invocation",'tarot du soleil levant','tarot toro','robe interplanaire',
      'chef de maison',"petit guide de l'apprenti alchimiste"];
    let next=step(item);
    for(const title of titles){
      if(!is(next,liSelector)||!is(next.firstChild,'em')||key(next.firstChild.textContent)!==title||
         concealed(next,root,true)||concealed(next.firstChild,root,true)||unsafe([next])||
         exposedContent(next,vital+',.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre').length)return;
      rows.push(next);next=step(next);
    }
    if(next||unsafe([item])||range(item,rows.at(-1)).some(n=>n!==item&&!rows.includes(n)&&!line(n)&&!blank(n)))return;
    rememberChildren(root,frame,item);
    item.after(...range(label,item.lastChild));
    const nodes=range(label,rows.at(-1)),group=replaceGroup(nodes,'data-fdc-powers');
    saveRepair(root,()=>undo(group));
    group.append(...nodes);
  }
