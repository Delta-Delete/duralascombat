  // Les deux sujets ont des corrections différentes, chacune limitée aux
  // messages relus. Le joueur, l'allié et la créature doivent rester distincts.
  function repairIsonade(root){
    const opened=exactTurn(root,'listesIsonade');
    if((!opened&&!exactTurn(root,'libellesIsonade'))||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre'),title=titles[0],block=title?.parentElement;
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||
       block!==root&&block.parentElement!==root)return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(heads.length!==3||!(title.compareDocumentPosition(heads[0])&4))return;
    if(opened){
      if(trim(title.textContent)==='intruses contre isonade')splitIsonadeLists(root,block,heads);
      return;
    }
    if(!/^(?:début du )?combat garzvorgh, dranosh - isonade - t[1-4]$/.test(trim(title.textContent)))return;
    const names=heads.map(hp=>hp.previousElementSibling);
    const expected=['dranosh','garzvorgh dit "kalevala"','isonade'];
    if(heads.some((hp,i)=>hp.parentElement!==block||!is(names[i],i===2?'strong.créature':'strong.peau-verte')||
       names[i].children.length||names[i].attributes.length!==1||key(names[i].textContent)!==expected[i]||
       !visibleMarker(names[i],root)||!visibleMarker(hp,root)||!line(names[i].previousSibling)))return;
    const rules=block.querySelectorAll('div.bestiaire-séparation'),divider=rules[0],enemy=step(divider);
    if(rules.length!==1||divider.parentElement!==block||divider.childNodes.length||!visibleMarker(divider,root)||
       !is(enemy,'u')||enemy.attributes.length||trim(enemy.textContent)!=='ennemi'||
       enemy.nextSibling?.nodeType!==3||!/^\s*[!:]\s*$/.test(enemy.nextSibling.data)||step(enemy.nextSibling)!==names[2])return;
    const limits=[names[1],divider,null];
    const plans=heads.map((hp,i)=>isonadeFields(root,hp,names[i],i,limits[i]));
    if(!plans.some(Boolean))return;
    rememberChildren(root,block);
    for(const plan of plans){
      if(!plan){partialArchives.add(root);continue;}
      const {labels,hp,note,bonus,rows}=plan;
      if(note)hp.append(note);
      for(const source of labels){
        const label=root.ownerDocument.createElement('span');
        label.className='bestiaire-champ';label.textContent=source.data;
        source.replaceWith(label);
        if(source!==bonus)continue;
        const list=root.ownerDocument.createElement('ul');
        label.after(list);
        for(const parts of rows){
          const item=root.ownerDocument.createElement('li');
          item.dataset.fdcLegacyState='unknown';
          item.append(...parts);list.append(item);
        }
      }
    }
  }

  // Transformer uniquement les libellés de lignes complètes, en respectant
  // l'aura du premier tour et la restriction sur les coups critiques du troisième.
  function isonadeFields(root,hp,name,index,limit){
    const colon=name.nextSibling;
    if(colon?.nodeType!==3||colon.nextSibling!==hp||!/^\s*:\s*$/.test(colon.data))return;
    const numeric=(n,kind)=>stat(n)===kind&&n.attributes.length===1&&!n.children.length&&
      /^\d+$/.test(n.textContent)&&visibleMarker(n,root);
    if(!numeric(hp,'vitalité'))return;
    const note=hp.nextSibling?.nodeType===3?hp.nextSibling:null;
    if(note&&(index!==2||note.data.trim()!=='[Touchable seulement par les C.C]'))return;
    const labels=[];
    let br=(note||hp).nextSibling;
    for(const kind of ['aura','vitesse','dégâts','bonus']){
      const label=br?.nextSibling;
      if(!line(br)||br.attributes.length||label?.nodeType!==3)return;
      if(kind==='aura'&&(index!==1||trim(label.data)!=='aura'))continue;
      if(trim(label.data)!==kind||!/:\s*$/.test(label.data))return;
      labels.push(label);
      if(kind==='bonus')break;
      const value=label.nextSibling;
      if(!numeric(value,kind))return;
      br=value.nextSibling;
    }
    const bonus=labels.at(-1),rows=isonadeEffects(bonus,index,limit,root);
    if(rows)return {labels,hp,note,bonus,rows};
  }

  // Les lignes barrées gardent leur rayure, sans état déduit. Le détail
  // du tour de Björgh reste dans son spoiler, à la suite de son intitulé.
  function isonadeEffects(bonus,index,limit,root){
    const titles=[['aura du berserker','kama'],['voleur',"boussole d'exploration",'pickpocket','trident abyssal','menpō','björgh'],
      ['caché sous les vagues','avis de tempête']][index];
    const rows=[];
    let first=bonus.nextSibling,last;
    for(const expected of titles){
      const parts=[];
      for(let n=first;n&&!line(n);n=n.nextSibling){
        if(parts.length>=5||n===limit)return;
        parts.push(n);
      }
      const bar=is(first,'span')&&first.childNodes.length===1&&is(first.firstChild,'strike')?first.firstChild:null;
      const title=bar?bar.firstChild:first;
      if(!is(title,'i')||title.children.length||trim(title.textContent)!==expected||!visibleMarker(title,root)||
         bar&&parts.length!==1||unsafe(parts))return;
      const text=title.nextSibling;
      if(text?.nodeType!==3)return;
      if(expected==='björgh'){
        const box=parts[2];
        if(parts.length!==3||text.data.trim()!==':'||!is(box,'dl.codebox.spoiler')||
           trim(box.firstElementChild?.textContent||'')!=='spoiler'||!box.querySelector('.spoiler_content')||
           box.querySelector('li,ul,ol,blockquote,form,script,.vitalité,.dégâts,.vitesse'))return;
      }else{
        if(!bar&&parts.length!==2||parts.some(n=>is(n,'dl')))return;
        if(expected==='menpō'?!bar||!/^\s*\(.+\)\s*$/.test(text.data):!/^\s*:\s*\S/.test(text.data))return;
      }
      if(parts.some(n=>n.nodeType!==3&&!is(n,'dl.codebox.spoiler')&&[n,...n.querySelectorAll('*')].some(
         child=>!is(child,'span,i,strike')||child.attributes.length)))return;
      rows.push(parts);
      last=parts.at(-1);first=last.nextSibling?.nextSibling;
    }
    if(step(last)!==limit)return;
    return rows;
  }

  // Deux puces sont restées ouvertes. Vérifier les deux limites avant de
  // sortir la moindre fiche, en laissant le spoiler dans la puce d'Augure.
  function splitIsonadeLists(root,block,heads){
    const items=Array.from(block.children).filter(n=>is(n,liSelector));
    if(items.length!==12||heads[0].parentElement!==block||!is(heads[0].previousElementSibling,'strong.peau-verte')||
       key(heads[0].previousElementSibling.textContent)!=='lashgob'||!legacyTriplet(heads[0]))return;
    const plans=[];
    for(const [hp,item,title,id] of [[heads[1],items[4],'contrecoup','yọr'],[heads[2],items[9],'augure des aurores','isonade']]){
      const triplet=legacyTriplet(hp),name=triplet?.name,label=step(triplet?.last);
      if(!triplet||hp.parentElement!==item||key(name.textContent)!==id||!is(name,id==='isonade'?'strong.bestiaire-nom':'strong.géant')||
         !is(item.firstElementChild,'em')||item.firstElementChild.attributes.length||trim(item.firstElementChild.textContent)!==title||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)||
         !is(step(item),liSelector)||item.querySelector('ul,ol,li,blockquote,q,code,pre,form')||
         concealed(item,root,true)||unsafe([item]))return;
      const boxes=item.querySelectorAll('dl.codebox.spoiler');
      if(id==='isonade'){
        if(boxes.length!==1||boxes[0].parentElement!==item||!boxes[0].querySelector('.spoiler_content')||
           trim(boxes[0].firstElementChild?.textContent||'')!=="l'effet dépend du tour")return;
      }else if(boxes.length)return;
      const start=id==='isonade'?step(name,'previousSibling'):name;
      if(start!==name&&(!is(start,'div.combat-séparation')||!versus(start.textContent)||start.children.length||
         step(start,'previousSibling')!==boxes[0]))return;
      if(!line(start.previousSibling)||actorExample(range(item.firstChild,start)))return;
      const tail=range(start,item.lastChild);
      if(!tail.includes(hp)||!tail.includes(label)||tail.some(n=>n.nodeType===1&&
         (n.children.length||concealed(n,root,true)||!line(n)&&n!==start&&n!==name&&!is(n,header)&&!stat(n))))return;
      plans.push({item,tail});
    }
    for(const {item,tail} of plans){
      saveRepair(root,()=>item.append(...tail));item.after(...tail);
    }
  }
