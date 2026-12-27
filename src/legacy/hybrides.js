  // Les deux joueurs sont en SPAN et les créatures en B ou en SPAN.
  // La classe manquante des B ne se déduit que du groupe adverse complet.
  function hybridNames(root){
    if(!root?.querySelector('span.hybride')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,heading=frame?.querySelector('div.titre');
    if(!is(frame,'div')||frame.attributes.length||!heading||heading.parentElement!==frame||
       !visibleMarker(heading,root)||heading.children.length||frame.querySelectorAll('.titre').length!==1||
       unsafe([frame])||rawOpening.test(frame.textContent))return;
    const title=key(heading.textContent);
    const clan=/^(?:\[intervention faction\]\s*)?début du combat hybrides - skarniens$/.test(title);
    if(!clan&&!/^(?:début du )?combat hybrides contre lapinous(?: \(t[23]\))?$/.test(title))return;
    const divider=frame.querySelector('div.bestiaire-séparation');
    if(!divider||divider.parentElement!==frame||!visibleMarker(divider,root)||divider.textContent.trim()||
       frame.querySelectorAll(legacyRule).length!==1)return;
    const names=[],seen=new Set(),heads=Array.from(frame.querySelectorAll(vital));
    if(heads.length!==(clan?6:8))return;
    const roster=clan?/^guerrier du clan rektimus [a-d]$/:/^(?:archer rabclaw [ab]|[ée]claireur rabclaw [a-d])$/;
    for(const [index,hp] of heads.entries()){
      const player=index<2,name=hp.previousElementSibling,sep=hp.previousSibling;
      const fallen=is(hp.parentElement,'div.combat-vaincu')&&hp.parentElement.parentElement===frame;
      if(!name||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         !(heading.compareDocumentPosition(name)&4)||!!(name.compareDocumentPosition(divider)&4)!==player||
         !fallen&&hp.parentElement!==frame||fallen&&(player||hp.parentElement.attributes.length!==1||hp.parentElement.classList.length!==1)||
         sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data)||name.nextSibling!==sep||
         !/^\d{1,8}$/.test(hp.textContent.trim())||hp.children.length)return;
      const id=key(name.textContent);
      if(!id||seen.has(id)||id.length>80)return;
      if(player){
        if(!is(name,'span.hybride')||name.attributes.length!==1||name.classList.length!==1)return;
      }else if(!roster.test(id)||!(is(name,'b')&&!name.attributes.length||
          is(name,'span.bestiaire-nom')&&name.attributes.length===1&&name.classList.length===1))return;
      let end=readField(hp,null,'vitalité').end;
      for(const kind of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!line(end.nextSibling)||!is(label,header)||trim(label.textContent)!==kind||
           !visibleMarker(label,root)||!is(value,'strong')||stat(value)!==kind||value.children.length||
           !visibleMarker(value,root)||!/^\d{1,8}$/.test(value.textContent.trim())||
           label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==value)return;
        end=value;
      }
      names.push(name);seen.add(id);
    }
    return names;
  }
  function repairHybridNames(root){
    const names=hybridNames(root);
    if(!names)return;
    for(const source of names){
      const name=root.ownerDocument.createElement('strong');
      name.className=source.className||'bestiaire-nom';name.textContent=source.textContent;
      saveRepair(root,()=>name.replaceWith(source));
      source.replaceWith(name);
    }
  }
