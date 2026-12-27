  // La conséquence d’une victoire constitue une rubrique indépendante.
  // Laisser le texte et son intitulé sous la fiche, sans les rebaptiser.
  function captureOutcome(label,prior){
    if(!is(label,header)||trim(label.textContent)!=='capture'||label.children.length||stat(prior)!=='dégâts')return false;
    const root=label.closest('.postbody'),text=label.nextSibling;
    return exactTurn(root,'captureVictoire',true)&&newFormatAllowed(label)&&line(prior.nextSibling)&&
      visibleMarker(label,root)&&text?.nodeType===3&&/^\s*:\s*en cas de victoire\b/i.test(text.data)&&
      Array.from(root.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&/^\[capture\]\s+\S/i.test(n.textContent.trim()));
  }
  // Une valeur sans balise reste du texte du juge. Le découpage conserve
  // le nœud d’origine pour le rétablir à la fin de la lecture.
  function writtenValue(root,source,kind,text){
    const value=root.ownerDocument.createElement('strong');
    value.className=kind;value.textContent=text;
    const colon=root.ownerDocument.createTextNode(' : ');
    saveRepair(root,()=>{value.remove();colon.replaceWith(source)});
    source.replaceWith(colon,value);
  }
  // Vérification sans mutation, utilisable dès la lecture du thème.
  function rawDefeat(block){
    if(!is(block,'div.combat-vaincu')||block.classList.length!==1)return false;
    const root=block.closest('.postbody');
    if(!exactTurn(root,'zeroBrut')||!newFormatAllowed(block)||!archiveProof(root))return false;
    const name=block.firstChild,text=name?.nextSibling;
    if(block.attributes.length!==1||block.closest('ul,li,ol,'+strike)||!is(name,'strong.bestiaire-nom')||
       name.children.length||!name.textContent.trim()||text?.nodeType!==3||!/^\s*:\s*0\s*$/.test(text.data)||
       !line(text.nextSibling)||block.querySelector(vital)||!visibleMarker(block,root)||unsafe([block]))return false;
    const sl=step(text),speed=step(sl),dl=step(speed),damage=step(dl),loot=step(damage);
    if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
       !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
       ![speed,damage].every(n=>!n.children.length&&integer(n.textContent)!==null)||
       !is(loot,header)||trim(loot.textContent)!=='butin'||!is(step(loot),'span.butin')||step(step(loot)))return false;
    return true;
  }
  function repairWrittenStats(root){
    const down=exactTurn(root,'zeroBrut');
    if(!down&&!exactTurn(root,'captureTexte')||!newFormatAllowed(root))return;
    if(down){
      for(const block of root.querySelectorAll('div.combat-vaincu')){
        if(!rawDefeat(block))continue;
        rememberChildren(root,block.parentNode,block);
        writtenValue(root,block.firstChild.nextSibling,'vitalité','0');
        block.replaceWith(...Array.from(block.childNodes));
      }
      return;
    }
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==2||!is(hp[1].previousElementSibling,'strong.bestiaire-nom')||
       !visibleMarker(hp[1],root)||!visibleMarker(hp[0],root)||!legacyTriplet(hp[0])||
       hp[0].parentNode!==hp[1].parentNode||!Array.from(range(hp[0],hp[1])).some(n=>
         is(n,legacyRule)&&!n.childNodes.length&&visibleMarker(n,root)))return;
    const sl=step(hp[1]),speed=sl?.nextSibling,dl=step(speed),damage=dl?.nextSibling;
    if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||
       !visibleMarker(sl,root)||!visibleMarker(dl,root)||speed?.nodeType!==3||damage?.nodeType!==3||
       !/^\s*:\s*-\s*$/.test(speed.data)||!/^\s*:\s*tue en un coup\s*$/i.test(damage.data)||
       !line(speed.nextSibling)||!line(damage.nextSibling))return;
    const cap=step(damage),box=step(cap),skill=box?.querySelector?.('ul > li');
    if(!is(cap,header)||trim(cap.textContent)!=='capacités spéciales'||!is(box,'div.sans_br')||
       !visibleMarker(box,root)||!skill||skill.attributes.length||!simpleTitle(skill.firstChild)||
       !is(skill.lastChild,'strong')||!/^\{bloquée\}$/i.test(skill.lastChild.textContent.trim())||
       !skill.querySelector('span > strike')||unsafe([box]))return;
    saveRepair(root,()=>skill.removeAttribute('class'));
    skill.className='capacité_spéciale bloquée';
    writtenValue(root,speed,'vitesse','-');
    writtenValue(root,damage,'dégâts',damage.data.replace(/^\s*:\s*/,'').trimEnd());
  }
