  // La dernière puce de chaque partition peut englober le triplet suivant.
  // Les fiches sont voisines dans le même bloc. Les statistiques d'un
  // spoiler de partition ne doivent pas être extraites.
  function repairPartitions(root){
    if(!exactTurn(root,'partitionsHoly')||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre'),title=titles[0],block=title?.parentNode;
    if(titles.length!==1||block!==root&&block.parentNode!==root||!visibleMarker(title,root)||
       !/^doppel et holy contre le disciple(?: t[1-6])?$/.test(key(title.textContent)))return;
    const readable=n=>!n.closest(untouched)&&!concealed(n,root,true)&&readableChildren(n);
    const moves=[];
    for(const item of Array.from(block.children).filter(n=>is(n,liSelector))){
      const heads=Array.from(item.children).filter(n=>is(n,vital));
      if(!heads.length)continue;
      const hp=heads[0],name=hp.previousElementSibling;
      if(heads.length!==1||!bareName(name)||name.children.length||step(name)!==hp||
         !readable(name)||!readable(hp)||!line(name.previousSibling)||
         !/^(?:lune \(compagnon\)|bébé tigre des cavernes \(invocation(?: de lune)?\)|(?:phoenix|ondine) illusoire [^:]{1,72}|doppel|le disciple)$/.test(key(name.textContent)))return;
      const elements=range(name,item.lastChild).filter(n=>n.nodeType===1&&!line(n));
      const labels=elements.filter(n=>is(n,header)).map(n=>trim(n.textContent));
      if(labels.join('/')!=='vitesse/dégâts/capacités spéciales'||!elements.some(n=>stat(n)==='vitesse')||
         !elements.some(n=>stat(n)==='dégâts')||elements.some(n=>!readable(n)||
         !is(n,header)&&n!==name&&!stat(n))||unsafe(elements))return;
      const divider=item.querySelector('div.combat-séparation');
      if(divider&&(divider.parentNode!==item||step(divider)!==name||!simpleRule(divider)||
         !versus(divider.textContent)||!readable(divider)))return;
      const start=divider||name;
      if(!range(item.firstChild,start).slice(0,-1).some(n=>n.textContent.trim()))return;
      // Pour le tigre, le nombre de base peut porter la classe vitesse.
      // Seuls le libellé et le bonus de dégâts concordants lèvent le doute.
      const dmg=step(elements.find(n=>is(n,header)&&trim(n.textContent)==='dégâts'));
      const bonus=dmg?.nextSibling?.nextSibling;
      const correction=key(name.textContent)==='bébé tigre des cavernes (invocation de lune)'&&
        is(dmg,'strong.vitesse')&&dmg.className==='vitesse'&&!dmg.children.length&&/^\d+$/.test(dmg.textContent)&&
        abilityText(dmg.nextSibling,/^\($/)&&stat(bonus)==='dégâts'&&!bonus.children.length&&
        /^\d+$/.test(bonus.textContent)&&abilityText(bonus.nextSibling,/^jusqu'au T9\)$/)&&
        line(bonus.nextSibling.nextSibling)?dmg:null;
      moves.push({item,start,name,divider,correction});
    }
    if(moves.length<3||moves.filter(m=>m.divider).length!==1||!moves.at(-1).divider||
       key(moves.at(-1).name.textContent)!=='le disciple'||key(moves.at(-2).name.textContent)!=='doppel')return;
    rememberChildren(root,block,...moves.map(m=>m.item));
    for(const {item,start,correction} of moves){
      if(correction){
        saveRepair(root,()=>{correction.className='vitesse'});
        correction.className='dégâts';
      }
      item.after(...range(start,item.lastChild));
    }
  }
