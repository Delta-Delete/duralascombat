  // Repérer la section jouable, sans changer les titres, le récit, les
  // totaux du juge ni le séparateur. Les butins ne font jamais partie du tour.
  const expeditions=new WeakMap();
  function expeditionProof(root,heads,dividers){
    if(heads.length<2)return false;
    const skarn=exactTurn(root,'vaguesSkarniennes');
    if(!skarn&&!exactTurn(root,'donjonTempete')||!newFormatAllowed(root))return false;
    const titles=Array.from(root.querySelectorAll('div.titre,div.titre2')).filter(n=>visibleMarker(n,root));
    const [title,event,players,loot]=titles,block=title?.parentNode;
    if(!block||block!==root&&block.parentNode!==root||titles.some(n=>n.parentNode!==block||n.children.length)||
       !is(title,'div.titre'))return false;
    const before=(a,b)=>a.parentNode===b.parentNode&&!!(a.compareDocumentPosition(b)&4);
    let divider,actors;
    if(skarn){
      const rules=Array.from(block.children).filter(n=>is(n,'hr'));
      if(titles.length!==1||!/^expédition contre les skarniens - vague [12]$/.test(trim(title.textContent))||
         rules.length!==1||rules[0].attributes.length||!visibleMarker(rules[0],root))return false;
      divider=rules[0];
      actors=heads.filter(v=>before(title,v)&&is(v.previousElementSibling,'strong.bestiaire-nom')&&
        visibleMarker(v.previousElementSibling,root)&&step(v.previousElementSibling)===v);
      if(!actors.some(v=>before(v,divider))||!actors.some(v=>before(divider,v)))return false;
    }else{
      if(titles.length!==4||trim(title.textContent)!=='la grotte sous-marine de la tempête'||
         ![event,players,loot].every(n=>is(n,'div.titre2'))||!/^[eé]vénement$/.test(trim(event.textContent))||
         trim(players.textContent)!=='joueurs / fiche de combat'||trim(loot.textContent)!=='butins amassés'||
         dividers.length!==1)return false;
      divider=dividers[0];
      actors=heads.filter(v=>before(players,v)&&before(v,divider)&&bareName(v.previousElementSibling)&&
        visibleMarker(v.previousElementSibling,root));
      if(!before(divider,loot)||actors.length<2)return false;
    }
    expeditions.set(root,{skarn,actors:new Set(actors),divider,loot});
    saveRepair(root,()=>expeditions.delete(root));
    return true;
  }
  function dungeonHeading(hp,root){
    const section=expeditions.get(root);
    if(!section||section.skarn||!section.actors.has(hp))return;
    const name=hp.previousElementSibling,qualifier=name.nextSibling;
    if(qualifier?.nodeType!==3||qualifier.nextSibling!==hp||!line(name.previousSibling)||
       !/^\s*\((?:[1-9]\d?|Compagnon|Invocation)\)\s*:\s*$/i.test(qualifier.data))return;
    return {start:name,name,end:hp,parents:[],out:ko(effective(hp)),qualifier};
  }
  // Une puce × après le triplet appartient à cette fiche seulement.
  // Une ligne ambiguë reste sur place avec l'avertissement de lecture partielle.
  function skarnEffects(root,hp,prior,first){
    if(first?.nodeType!==3||!/^\s*×\s*$/.test(first.data)||!line(first.previousSibling))return;
    const section=expeditions.get(root);
    if(!section?.skarn||!section.actors.has(hp))return;
    const rows=[];
    let next=first,last=prior;
    while(next?.nodeType===3&&/^\s*×\s*$/.test(next.data)){
      const title=next.nextSibling;
      if(!is(title,'em')||title.attributes.length||title.children.length||!visibleMarker(title,root)||
         !title.textContent.trim()||title.nextSibling?.nodeType!==3||
         !/^\s*(?:\([^()\n]{1,60}\)\s*)?:/.test(title.nextSibling.data))return {none:true,last:prior,partial:true};
      const parts=[];
      for(let n=next;n&&!line(n);n=n.nextSibling){
        if(parts.length>=12||n.nodeType!==3&&!(is(n,'em,strong,span')&&!n.attributes.length&&
           (!n.children.length||is(n,'span')&&n.childNodes.length===1&&is(n.firstChild,'strike')&&
            !n.firstChild.attributes.length&&!n.firstChild.children.length)))return {none:true,last:prior,partial:true};
        parts.push(n);
      }
      last=parts.at(-1);
      const used=is(last,'strong')&&/^\{utilisée?\}$/i.test(last.textContent.trim());
      const content=parts.slice(2,used?-1:undefined).map(n=>n.textContent).join('');
      if(!/:\s*\S/.test(content))return {none:true,last:prior,partial:true};
      rows.push({parts,used,unknown:!used});
      next=step(last);
    }
    const label=hp.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    return {label,last,rows};
  }
