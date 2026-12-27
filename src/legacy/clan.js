  // Les trois tours du Clan publient les mêmes cinq combattants. Les
  // deux premiers ont des listes laissées ouvertes jusqu'au dernier butin.
  const clanLabels=new WeakSet();
  function repairHistoricBattles(root){
    const clan=archiveHas(root,'clanAccromentules');
    if(!clan&&!archiveHas(root,'duelEquinoxe')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,doc=root.ownerDocument;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    const health=Array.from(frame.querySelectorAll(vital));
    if(!clan){
      if(health.length!==2||health.some((hp,i)=>hp.parentElement!==frame||!visibleMarker(hp,root)||
         !legacyTriplet(hp)||!visibleMarker(hp.previousElementSibling,root)||hp.previousElementSibling.textContent!==['@Equinoxe','@Ghûrdin'][i]))return;
      const vs=range(...health).filter(n=>n.nodeType===3&&n.data.trim()==='VS');
      const marker=vs[0];
      if(vs.length!==1||rawProtected?.has(marker)||!line(marker.previousSibling)||!line(marker.nextSibling)||
         step(marker)!==health[1].previousElementSibling)return;
      const unmarked=health.map(hp=>step(legacyTriplet(hp).last));
      if(unmarked.some(n=>!is(n,header)||trim(n.textContent)!=='capacités spéciales'||!visibleMarker(n,root)))return;
      for(const label of unmarked)duelUnmarked.add(label);
      saveRepair(root,()=>{for(const label of unmarked)duelUnmarked.delete(label)});
      const divider=doc.createElement('div');
      divider.className='combat-séparation';divider.textContent=marker.data;
      saveRepair(root,()=>divider.replaceWith(marker));
      marker.replaceWith(divider);
      return;
    }
    const title=frame.firstElementChild;
    if(!is(title,'div.titre')||!visibleMarker(title,root)||title.children.length||
       !/^Combat contre le clan des Accromentules\s+\(T[123]\)$/.test(title.textContent))return;
    const lists=Array.from(frame.querySelectorAll('ul'));
    const names=Array.from(frame.querySelectorAll('span.naga,span.stryge-noir,span.arachnides,span.Golem,span.bestiaire-nom'));
    const dead=names[4]?.nextSibling;
    const fallen=dead?.nodeType===3&&/^\s*:\s*MORT\s*$/.test(dead.data)&&line(dead.nextSibling)&&!rawProtected?.has(dead);
    if(names.length!==5||health.length!==(fallen?4:5)||names.some((n,i)=>
       n.children.length||n.attributes.length!==1||!visibleMarker(n,root)||
       n.textContent!==['Equinoxe','Garràn','Accromentule','Accromentule','Golem Asstèk'][i]||
       (i!==4||!fallen)&&(n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||
        n.nextSibling.nextSibling!==health[i]||!visibleMarker(health[i],root))))return;
    if(lists.length!==0&&!/\(T[12]\)$/.test(title.textContent)||!lists.length&&!/\(T3\)$/.test(title.textContent))return;
    if(names.some((n,i)=>n.className!==['naga','stryge-noir','arachnides','arachnides','Golem'][i]&&
       !(i>=2&&!lists.length&&n.className==='bestiaire-nom')))return;
    const labels=[];
    for(const [i,n] of names.entries()){
      const hp=health[i]||dead;
      if(health[i]&&(hp.children.length||!/^\d+$/.test(hp.textContent)))return;
      let end=hp;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||stat(value)!==field||value.children.length||
           !/^\d+$/.test(value.textContent)||!visibleMarker(value,root)||!visibleMarker(label,root)||
           !range(end,label).some(line)||label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data))return;
        end=value;
      }
      const label=step(end);
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||
         n.parentElement!==label.parentElement)return;
      labels.push(label);
    }
    if(lists.length){
      if(lists.length!==6||lists.some((ul,i)=>ul.attributes.length||!visibleMarker(ul,root)||
         ul.children.length!==(i?1:4)||ul.parentElement!==(i>=3?lists[i-1].firstElementChild:frame)||
         !Array.from(ul.childNodes).every(n=>is(n,'li')&&!n.attributes.length))||
         lists[2].querySelector('em')?.textContent!=='Célérité'||
         lists[2].querySelectorAll('div.bestiaire-séparation:empty').length!==1||
         lists.slice(3).some((ul,i)=>ul.querySelector('em')?.textContent!==(i===2?'Danse du Soleil':'Venin')||
           !Array.from(ul.firstChild.children).some(n=>is(n,header)&&trim(n.textContent)==='butin')))return;
    }
    for(const label of labels)clanLabels.add(label);
    saveRepair(root,()=>{for(const label of labels)clanLabels.delete(label)});
    rememberChildren(root,frame,...frame.querySelectorAll('li'));
    // Retrouver la présentation du troisième tour, une ligne par effet.
    // Les butins et le séparateur vide restent indépendants des capacités.
    for(const ul of lists){
      const nodes=[];
      for(const li of ul.children){
        if(!line(li.firstChild)&&!line(nodes.length?nodes.at(-1):ul.previousSibling))nodes.push(doc.createElement('br'));
        nodes.push(...li.childNodes);
      }
      ul.replaceWith(...nodes);
    }
    if(fallen){
      const hp=doc.createElement('strong');hp.className='vitalité';hp.textContent='MORT';
      dead.replaceWith(doc.createTextNode(' : '),hp);
    }
    for(const name of names){
      if(is(name,'.bestiaire-nom'))continue;
      const strong=doc.createElement('strong');strong.className=name.className;strong.textContent=name.textContent;
      name.replaceWith(strong);
    }
  }
  // Une rature seule ne permet pas de trancher. Les accolades, ou la
  // parenthèse terminale des trois adversaires, portent le statut publié.
  function clanStatuses(rows){
    return rows.map(row=>{
      if(!row.parts)return row;
      const parts=row.parts,mark=parts.at(-1),used=parts.at(-2);
      if(mark?.nodeType===3&&/^\s*\}\s*$/.test(mark.data)&&is(used,'strong')&&!used.attributes.length&&
         used.textContent==='Utilisée'&&!used.children.length&&parts.at(-3)?.nodeType===3&&
         /\{\s*$/.test(parts.at(-3).data))return {parts,used:true};
      if(mark?.nodeType===3&&/\(Bloqué\)\s*$/.test(mark.data)&&is(parts[0],'em')&&
         /^(?:Venin|Danse du Soleil)$/.test(parts[0].textContent))return {parts,blocked:true};
      return {...row,unknown:true};
    });
  }
