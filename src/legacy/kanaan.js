  // Sur ces anciens tours, le nom occupe une ligne entière. Vérifier les
  // quatre triplets, les camps et les deux totaux avant de joindre les lignes.
  function prepareKanaan(root){
    if(!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones)||
       rawOpening.test(frame.textContent))return;
    const titles=frame.querySelectorAll('div[align="center"]'),title=titles[0];
    if(titles.length!==1||title.parentElement!==frame||!visibleMarker(title,root)||title.children.length!==2||
       !/^(?:début du )?combat .+ vs créatures de kanaan(?: - t[1-9]\d?)?$/.test(key(title.textContent)))return;
    const [players,opponents]=title.children;
    const simple=n=>is(n,'strong')&&!n.attributes.length&&!n.children.length&&visibleMarker(n,root);
    if(!simple(players)||!simple(opponents)||key(opponents.textContent)!=='créatures de kanaan')return;
    const names=key(players.textContent).split(' & ');
    if(names.length!==2||names[0]===names[1]||names.some(n=>!/^[\p{L}][\p{L}’' -]{1,60}$/u.test(n)))return;
    const members=Array.from(frame.children).filter(n=>simple(n)&&line(n.nextSibling));
    if(members.length!==5||!/^[-]{10,}$/.test(members[2].textContent)||
       key(members[0].textContent)!==names[0]||key(members[1].textContent)!==names[1]||
       fold(key(members[3].textContent))!=='elementaire de feu'||key(members[4].textContent)!=='cuirassé de basalte')return;
    const typed=(n,color)=>is(n,'font')&&n.getAttribute('color')===color&&n.attributes.length===1&&
      !n.children.length&&/^\d{1,8}$/.test(n.textContent.trim())&&visibleMarker(n,root);
    const total=(a,b)=>range(a,b).filter(n=>typed(n,'orange')&&n.previousSibling?.nodeType===3&&
      /^vitesse de l['’]équipe\s*:\s*$/i.test(n.previousSibling.data.trim())&&line(n.nextSibling)).length===1;
    if(!total(title,members[0])||!total(members[2],members[3]))return;
    const gaps=[];
    for(const [i,name] of members.entries()){
      if(i===2)continue;
      const br=name.nextSibling,hp=br.nextSibling;
      if(br.attributes.length||!line(name.previousSibling)||!typed(hp,'green')&&
         !(i>2&&hp?.nodeType===3&&/^MORT$/.test(hp.data.trim())))return;
      let next=hp.nextSibling;
      if(i<2&&next?.nodeType===3&&/^\(avec le malus de terrain\)$/i.test(next.data.trim()))next=next.nextSibling;
      for(const [kind,color] of [['vitesse','orange'],['dégâts','red']]){
        const label=next?.nextSibling;
        if(!line(next)||label?.nodeType!==3||trim(label.data)!==kind||!typed(label.nextSibling,color))return;
        next=label.nextSibling.nextSibling;
      }
      if(!line(next))return;
      gaps.push(br);
    }
    rememberChildren(root,frame);
    for(const br of gaps)br.replaceWith(' : ');
    return {enemies:new Set(members.slice(3)),fire:members[3],players:new Set(members.slice(0,2))};
  }
  // La mention [Utilisé] fait foi. Les autres lignes ne portent pas
  // d'indication d'état, y compris si le bonus est en italique.
  function kanaanPower(seq,index,rowEnd,safeSkill,capLabel,kanaan){
    const row=seq[index],next=seq[index+1];
    if(!row||!/^(?:bonus|capacités spéciales)\s*:/i.test(row.text))return;
    const partial={last:rowEnd,none:true,partial:true};
    const actor=seq[index-3]?.nodes[0],nodes=row.nodes,first=nodes[0],parts=nodes.map(archiveCopy);
    if(!nodes.every(safeSkill))return partial;
    if(is(first,'u')){
      if(actor!==kanaan.fire||first.attributes.length||first.children.length||trim(first.textContent)!=='capacités spéciales'||
         nodes[1]?.nodeType!==3||!/^\s*:\s*$/.test(nodes[1].data)||!is(nodes[2],'i')||
         trim(nodes[2].textContent)!=='flamboiement'||!/^butin\s*:/i.test(next?.text))return partial;
      parts.splice(0,2);
    }else{
      if(!kanaan.players.has(actor)||first?.nodeType!==3||!/^bonus\s*:/i.test(first.data.trim())||next?.text)return partial;
      parts[0].data=first.data.replace(/^\s*bonus\s*:\s*/i,'');
    }
    const effect=parts.map(n=>n.textContent).join('').trim();
    if(/^flamboiement/i.test(effect)!==(actor===kanaan.fire)||
       !/^(?:(?:bracelet argenté|flamboiement)\s*:\s*\S.{1,350}|- 25% de dégâts subis sur la première attaque subie(?: \[Utilisé\])?)$/i.test(effect))return partial;
    return {last:nodes.at(-1),rows:[{...legacyStateFlags(effect),parts}],label:capLabel()};
  }
