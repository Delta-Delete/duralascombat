  // Les classes du modèle ne renseignent pas la race du personnage.
  // Une rubrique portant celle du nom n'est valable qu'au sein du triplet.
  const compactLootGaps=new WeakSet();
  function visibleModelItem(n,root){
    return is(n,'li.capacité_spéciale')&&n.parentElement&&!n.parentElement.closest(excluded)&&
      !concealed(n,root,true)&&!rawOpening.test(n.textContent)&&readableChildren(n);
  }
  function repairDuelClasses(root){
    const rule=['duelUrua','champsSaigo','champsGreil','duelAlyenaToz','duelJackToz'].find(r=>archiveHas(root,r));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const actors={
      duelUrua:['urua','mercenaire rabclaw'],
      champsSaigo:['saigo','ehawee','arkos'],
      champsGreil:['greil','ehawee','holy'],
      duelAlyenaToz:['alyena ombrenuit','toz'],
      duelJackToz:['jack moinow','toz']
    }[rule];
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==actors.length)return;
    const races=actors.length===3,rows=[];
    const visible=n=>visibleMarker(n,root)||actors[1]==='toz'&&is(n,'strong,span')&&
      visibleModelItem(n.parentElement,root)&&!concealed(n,root,true);
    const colon=t=>t?.nodeType===3&&!rawProtected?.has(t)&&/^\s*:\s*$/.test(t.data);
    for(const [i,pv] of hp.entries()){
      const name=pv.previousElementSibling,sl=step(pv),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      if(!is(name,'strong')||name.attributes.length!==1||!visible(name)||!line(name.previousSibling)||
         key(name.textContent)!==actors[i]||!colon(name.nextSibling)||name.nextSibling.nextSibling!==pv||
         rule!=='duelUrua'&&name.children.length)return;
      const cls=races?name.className:'bestiaire-champ';
      for(const [n,title] of [[sl,'vitesse'],[dl,'dégâts'],[label,'capacités spéciales']]){
        if(!is(n,'span')||!visible(n)||n.children.length||n.attributes.length!==1||n.className!==cls||
           trim(n.textContent)!==title||!line(n.previousSibling)||n!==label&&!colon(n.nextSibling))return;
      }
      if(sl.nextSibling.nextSibling!==speed||dl.nextSibling.nextSibling!==damage)return;
      for(const [n,field] of [[pv,'vitalité'],[speed,'vitesse'],[damage,'dégâts']]){
        if(!is(n,'strong')||n.children.length||n.attributes.length!==1||stat(n)!==field||!visible(n)||
           !/^[-(]?\d/.test(n.textContent.trim())||!line(n.nextSibling)&&
           !(n.nextSibling?.nodeType===3&&!n.nextSibling.data.trim()&&line(n.nextSibling.nextSibling)))return;
      }
      rows.push({name,sl,dl,label});
    }
    const parent=hp[0].parentElement,block=races&&is(parent,'em')?parent.parentElement:parent;
    if(block!==root&&(!is(block,'div')||block.attributes.length||block.parentElement!==root))return;
    if(!races&&rule!=='duelUrua')return repairTozLists(root,block,rows,rule==='duelJackToz');
    const titles=block.querySelectorAll('div.titre');
    if(titles.length!==1||!visible(titles[0])||titles[0].children.length||titles[0].parentElement!==block||
       !(titles[0].compareDocumentPosition(hp[0])&4)||hp.some(v=>v.parentElement!==parent))return;
    const title=key(titles[0].textContent);
    const seps=Array.from(parent.children).filter(n=>is(n,'div')&&key(n.textContent)==='contre');
    const sep=seps[0];
    if(seps.length!==1||!visible(sep)||sep.children.length||!(rows[0].label.compareDocumentPosition(sep)&4)||
       !(sep.compareDocumentPosition(hp[1])&4))return;
    if(!races){
      const [a,b]=rows;
      const link=(name,url)=>name.childNodes.length===1&&is(name.firstChild,'a')&&!name.firstChild.children.length&&
        name.firstChild.getAttribute('href')==='https://www.lemondededuralas.org/'+url&&
        Array.from(name.firstChild.attributes).every(attr=>['href','class'].includes(attr.name));
      const loot=step(b.label),value=loot?.nextSibling;
      if(title!=='[pnj] urua contre mercenaire rabclaw'||a.name.className!=='thérianthrope'||
         b.name.className!=='RACE_PARTICIPANT_B'||!link(a.name,'rpg_sheet_edit?u=536')||
         !link(b.name,'t173-types-de-combats#rabclaw')||!inlineRule(sep)||sep.attributes.length!==1||!colon(b.label.nextSibling)||
         !is(loot,header)||trim(loot.textContent)!=='butin'||!visible(loot)||!line(loot.previousSibling)||
         value?.nodeType!==3||rawProtected?.has(value)||!/^\s*:\s*10po\s*$/.test(value.data)||step(value))return;
      const original=b.name.className;
      compactLootGaps.add(b.label);
      saveRepair(root,()=>{compactLootGaps.delete(b.label);b.name.className=original;sep.removeAttribute('class')});
      b.name.className='pnj';sep.className='combat-séparation';
      return;
    }
    const saigo=rule==='champsSaigo';
    if(!is(sep,'div.combat-séparation')||parent!==block&&parent.attributes.length||
       !(saigo?title==='[duel] arkos et ehawee contre saigo':/^\[duel\] greil contre ehawee et holy t[34]$/.test(title)))return;
    const classes=saigo?['strygenoir','elfe','humain']:['humain','elfe','theriantrope'];
    if(rows.some(({name},i)=>name.className!==classes[i]))return;
    for(const {sl,dl,label} of rows){
      for(const n of [sl,dl,label]){
        const original=n.className;
        saveRepair(root,()=>{n.className=original;duelUnmarked.delete(n)});
        n.classList.add('bestiaire-champ');
      }
      duelUnmarked.add(label);
    }
  }

  // La dernière puce du premier joueur englobe le second jusqu'à son
  // libellé de capacités. Seule cette portion quitte la puce.
  function repairTozLists(root,block,rows,jack){
    const [a,b]=rows,title=block.firstChild,frame=b.name.parentElement;
    const expected=jack?'jack moinow vs toz':'alyena ombrenuit vs toz';
    if(!is(title,'i')||title.attributes.length||!visibleMarker(title,root)||!readableChildren(title)||
       title.firstChild?.nodeType!==3||key(title.firstChild.data).replace(/ - tour [23]$/,'')!==expected||
       Array.from(title.children).some(n=>!line(n)||n.attributes.length)||
       !line(title.firstChild.nextSibling)||!is(frame,'li.capacité_spéciale')||frame.parentElement!==block||
       rows.some(({name})=>name.className!=='RACE JOUEUR')||!line(b.name.previousSibling.previousSibling)||
       step(b.label)||root.querySelector('div.combat-séparation,div.bestiaire-séparation'))return;
    const items=Array.from(block.querySelectorAll('li')),cut=jack?4:2;
    if(items.length!==cut+3||items[cut-1]!==frame||step(a.label)!==items[0]||
       step(items.at(-1))||items.some(n=>n.querySelector('ul,ol,dl,table,blockquote,code,.spoiler,[hidden]'))||
       items.some((n,i)=>n.parentElement!==block||!is(n,'li.capacité_spéciale')||n.attributes.length!==1||
         !visibleModelItem(n,root)||!is(n.firstChild,'em')||
         n.firstChild.textContent!=='NOM CAPACITE SPECIALE '+(1+(i<cut?i:i-cut))||
         i>0&&step(items[i-1])!==n))return;
    for(const list of [items.slice(0,cut),items.slice(cut)]){
      if(!list.some(n=>range(n.firstChild,n===frame?b.name.previousSibling:n.lastChild)
         .slice(1).some(t=>t.nodeType===3&&t.data.trim().length>5&&!/^:\s*Description$/i.test(t.data.trim()))))return;
    }
    rememberChildren(root,block,frame);
    const divider=root.ownerDocument.createElement('div');
    divider.className='combat-séparation';
    frame.after(divider,...range(b.name,frame.lastChild));
    // Les intitulés restés au nom du modèle ne prouvent aucun état.
    // La ligne « Description » ne représente pas un effet jouable.
    for(const item of items){
      if(resolvedAbilities.has(item)||abilityState(item)!=='normal')continue;
      const blank=/^NOM CAPACITE SPECIALE \d+\s*:\s*Description$/i.test(item.textContent.trim());
      if(!blank&&!legacyStateFlags(item.textContent).unknown)continue;
      resolvedAbilities.set(item,blank?'empty':'unknown');
      saveRepair(root,()=>resolvedAbilities.delete(item));
    }
    for(const {name} of rows){
      const original=name.className;saveRepair(root,()=>name.className=original);
      name.className='joueur';
    }
  }
