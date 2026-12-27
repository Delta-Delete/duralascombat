  // Seul le deuxième nom de ce duel n’a pas de deux-points. Exiger les deux
  // identités annoncées dans l’ordre et six mesures consécutives par triplets.
  function ritournelleOpponent(root){
    if(!archiveHas(root,'duelRitournelle')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.firstChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div[align="center"]')||
       title.attributes.length!==1||!visibleMarker(title,root)||frame.querySelector(reservedZones)||frame.querySelectorAll('div').length!==1||
       unsafe([frame])||rawOpening.test(frame.textContent))return false;
    const values=Array.from(frame.querySelectorAll('font'));
    if(values.length!==6||values.some((n,i)=>n.parentElement!==frame||
       n.attributes.length!==1||n.children.length||!visibleMarker(n,root)||!/^\d{1,8}$/.test(n.textContent.trim())||
       n.getAttribute('color')!==['green','orange','red'][i%3]))return false;
    const hp=values[3],names=[];
    for(const start of [0,3]){
      const lead=values[start].previousSibling;
      if(lead?.nodeType!==3||!line(lead.previousSibling)||rawProtected?.has(lead)||
         (start===0?!/:\s*$/.test(lead.data):lead.data.includes(':')||!/\s$/.test(lead.data))||
         !/^[\p{L}][\p{L}'-]{1,39}$/u.test(trim(lead.data)))return false;
      names.push(trim(lead.data));
      for(const i of [1,2]){
        const label=values[start+i].previousSibling;
        if(label?.nodeType!==3||trim(label.data)!==(i===1?'vitesse':'dégâts')||
           !line(label.previousSibling)||values[start+i].previousElementSibling!==label.previousSibling||
           values[start+i-1].nextElementSibling!==label.previousSibling)return false;
      }
    }
    const duel=/^(?:début du )?combat (.{1,95}) vs (.{1,95})$/u.exec(key(title.textContent));
    if(!duel||names[0]===names[1]||names.some((name,i)=>!duel[i+1].startsWith(name+' ')))return false;
    const dividers=range(values[2],hp).filter(n=>n.nodeType===3&&/^vs$/i.test(n.data.trim()));
    if(dividers.length===1&&line(dividers[0].previousSibling)&&line(dividers[0].nextSibling))return hp;
  }
  function ritournelleBonuses(rows,hp){
    if(rows.length!==2||rows[1].health.source!==hp||
       rows.some(r=>r.partial||!r.list||hp.parentElement.contains(r.list)||r.none))return false;
    const [bonus]=rows[0].list.children,skills=Array.from(rows[1].list.children);
    if(rows[0].list.children.length!==1||skills.length!==4||bonus.children.length||
       !/^\+\d{1,3}\s*% stats à [\p{L}][\p{L} ’'-]{1,39} \(bloquée?\)$/iu.test(bonus.textContent.trim())||
       skills.some(li=>!/^[^:]{1,90}:\s*\S/.test(li.textContent.trim())))return false;
    // Le premier bonus se termine par un blocage explicite. Les autres
    // lignes n’ont aucune classe d’état et une rayure seule n’en fournit pas.
    bonus.className='capacité_spéciale bloquée';
    for(const li of skills)if(!li.className||li.className==='fdc-archive-unclassified')
      li.dataset.fdcLegacyState='unknown';
    return true;
  }
  // Les accolades encadrent la balise en gras. Ne les rapprocher que dans
  // une copie de lecture pour réutiliser toutes les vérifications de usedBrace.
  function ritournelleState(li){
    const last=li.lastChild,mark=last?.previousSibling,open=mark?.previousSibling;
    if(last?.nodeType!==3||!/^\}\s*$/.test(last.data)||!is(mark,'strong')||mark.attributes.length||
       mark.children.length||!/^utilisée?$/i.test(mark.textContent)||open?.nodeType!==3||
       !/^\s*\.?\s*\{$/.test(open.data))return 'unknown';
    const copy=li.cloneNode(true),word=copy.lastChild.previousSibling;
    word.previousSibling.data+=word.textContent+copy.lastChild.data;
    copy.lastChild.remove();word.remove();
    return usedBrace(copy)?'used':'unknown';
  }

  // Le volet de Virtuose énumère des choix, pas des actions du tour.
  // Garder son DOM intact et ne lire que les trois puces de premier niveau.
  function ritournelleBard(root,owner,name,hp,list){
    const rows=Array.from(list.children),[human,virtuoso,master]=rows,reward=step(list);
    if(key(name.textContent)!=='barde maudit'||rows.length!==3||!visibleMarker(human,root)||!visibleMarker(master,root)||
       !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length&&
         simpleTitle(n.firstChild)&&visibleMarker(n.firstChild,root))||
       !is(reward,header)||trim(reward.textContent)!=='butin'||!visibleMarker(reward,root)||
       !legacyPlainItem(human)||!legacyPlainItem(master)||list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts')||
       rows.some((row,i)=>trim(row.firstChild.textContent)!==['humain','virtuose',"maître de l'air"][i]))return;
    const deck=virtuoso.firstElementChild.nextElementSibling,proof=master.lastElementChild;
    if(!is(deck,'span.codebox.spoiler')||step(deck)||!Array.from(virtuoso.children).every(n=>n===deck||n===virtuoso.firstChild||line(n))||
       !is(deck.firstElementChild,'strong.genmed')||!deck.lastElementChild.firstElementChild?.children.length||
       !is(deck.lastElementChild,'span.spoiler_content')||!is(deck.lastElementChild.firstElementChild,'ol')||
       !Array.from(virtuoso.querySelectorAll('li,ul,ol')).every(n=>deck.lastElementChild.contains(n))||
       master.children.length!==3||!is(proof,'strong')||proof.children.length||!visibleMarker(proof,root)||
       !is(proof.previousElementSibling,'span')||proof.previousElementSibling.childNodes.length!==1||
       !is(proof.previousElementSibling.firstElementChild,'strike')||
       proof.previousSibling?.nodeType!==3||!/^\s*\.\s*\{\s*$/.test(proof.previousSibling.data)||
       proof.nextSibling?.nodeType!==3||proof.nextSibling!==master.lastChild||proof.nextSibling.data.trim()!=='}'||
       key(proof.textContent)!=='bloquée par '+key(owner.textContent))return;
    const sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
    if(![hp,sl,speed,dl,damage,label].every(n=>range(n,step(n)).slice(1,-1).every(v=>blank(v)||line(v))))return;
    return {name,parents:[],nodes:range(name,list),out:ko(effective(hp)),list,label,
      health:readField(hp,null,'vitalité'),fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')]};
  }
  function readRitournellePlayers(root){
    if(!exactTurn(root,'joueursRitournelle')||!newFormatAllowed(root)||!archiveProof(root))return 0;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||!is(frame.firstChild,'div.titre')||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(frame.firstChild,root)||!/^combat contre\b/i.test(frame.firstChild.textContent.trim())||
       unsafe([frame])||rawOpening.test(frame.textContent))return 0;
    const players=Array.from(frame.querySelectorAll(vital));
    const divider=frame.querySelector(legacyRule);
    if(players.length!==3||frame.querySelectorAll(legacyRule).length!==1||!is(divider,'div')||
       divider.parentElement!==frame||divider.childNodes.length||!visibleMarker(divider,root))return 0;
    const names=players.map(hp=>hp.previousElementSibling),lists=[];
    for(const [i,hp] of players.entries()){
      const name=names[i],sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage),list=step(label);
      if(hp.parentElement!==frame||!is(name,'span')||name.className!==['naga','stryge-noir','humain'][i]||
         name.attributes.length!==1||!line(name.previousSibling)||!name.textContent.trim()||name.textContent.length>50||
         name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||!is(list,'ul')||list.attributes.length||
         ![name,hp,sl,speed,dl,damage,label].every(n=>!n.children.length&&visibleMarker(n,root))||
         ![hp,speed,damage].every(n=>integer(n.textContent)!==null))return 0;
      if(i<2&&(step(list)!==(i?divider:names[1])||!visibleMarker(list,root)||list.children.length!==(i?1:4)||
         list.querySelector('ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ')||
         !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length&&simpleTitle(n.firstChild))))return 0;
      if(i===2&&(step(divider)!==name||!key(frame.firstChild.textContent).includes(key(name.textContent))||
         !list.querySelector('span.codebox.spoiler .spoiler_content ol')))return 0;
      lists.push(list);
    }
    try{
      for(const name of names.slice(0,2)){
        const wrapper=root.ownerDocument.createElement('strong');
        wrapper.className=name.className;
        saveRepair(root,()=>wrapper.replaceWith(name));
        name.before(wrapper);wrapper.append(name);
      }
      const pair=players.slice(0,2).map(hp=>parse(hp,root));
      if(pair.some((card,i)=>!card||card.partial||card.list!==lists[i]||card.nodes.at(-1)!==lists[i])){
        restore(root);return 0;
      }
      const bard=ritournelleBard(root,names[0],names[2],players[2],lists[2]);
      const cards=pair.map(build);
      for(const [i,card] of cards.entries()){
        originals.get(card).resumedStates=new Map(Array.from(lists[i].children,li=>[li,ritournelleState(li)]));
      }
      if(bard){
        const card=build(bard),[human,virtuoso,master]=bard.list.children;
        originals.get(card).resumedStates=new Map([[human,'unknown'],[master,'blocked']]);
        decorate(virtuoso,'data-fdc-legacy-state','unknown');
        cards.push(card);
      }else partialArchives.add(root);
      decorateTitle(frame.firstChild,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
