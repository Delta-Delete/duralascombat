  // Réparer les anciens libellés seulement si un triplet complet dans le
  // même parent établit les limites. Aucun nombre n'est lu dans la prose.
  function normalizeArchiveFields(root){
    if(!root.querySelector('span.bestiaire-nom,u')||!archiveProof(root))return;
    const label=(n,re)=>n&&is(n,'u,'+header)&&!n.children.length&&re.test(trim(n.textContent))&&
      (!is(n,'u')||!n.attributes.length)&&active(n)&&!concealed(n,root);
    const colon=n=>n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data);
    function replace(n,tag,cls){
      const copy=root.ownerDocument.createElement(tag);
      copy.className=cls;copy.textContent=n.textContent;
      saveRepair(root,()=>copy.replaceWith(n));n.replaceWith(copy);
    }
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling;
      if(!active(hp)||!newFormatAllowed(hp)||concealed(hp,root)||hp.closest('li,ul,ol')||
         !name||!active(name)||!colon(name)||name.nextSibling.nextSibling!==hp||!name.textContent.trim()||
         name.textContent.length>100||name.children.length||stat(hp)!=='vitalité'||
         !/^\d/.test(effective(hp))&&!ko(effective(hp)))continue;
      const span=is(name,'span.bestiaire-nom')&&name.attributes.length===1;
      const unnamed=is(name,'strong')&&!name.attributes.length;
      if(!span&&!unnamed&&!bareName(name))continue;
      let sl=step(hp),aura=null;
      if(label(sl,/^aura(?: exaltée)?$/)&&is(sl,'u')&&colon(sl)){
        const val=step(sl);
        if(!is(val,'font[color]')||val.attributes.length!==1||val.children.length||
           !/^(?:#0094de|#00b2ff|blue|dodgerblue|#0000ff)$/i.test(val.getAttribute('color'))||
           integer(val.textContent)===null||!line(val.nextSibling))continue;
        aura=sl;sl=step(val);
      }
      if(!label(sl,/^vitesse$/)||!colon(sl)||!line(sl.previousSibling))continue;
      const speed=step(sl),dl=step(speed),damage=step(dl);
      if(stat(speed)!=='vitesse'||!label(dl,/^dégâts?$/)||!colon(dl)||!line(dl.previousSibling)||
         stat(damage)!=='dégâts'||[speed,damage].some(n=>!active(n)||concealed(n,root)||!/\d/.test(n.textContent)))continue;
      const old=is(sl,'u')&&is(dl,'u');
      if(!old&&(is(sl,'u')||is(dl,'u')||!aura&&!span))continue;
      if(span||unnamed&&old)replace(name,'strong',span?'bestiaire-nom':'personnage');
      if(aura)replace(aura,'span','bestiaire-champ');
      if(old){replace(sl,'span','bestiaire-champ');replace(dl,'span','bestiaire-champ');}
    }
  }

  // Certains anciens messages laissent une fiche en fin d'effet. Ne pas
  // extraire un exemple cité, une liste imbriquée ou une phrase chiffrée.
  function repairArchiveActors(root){
    if(!root.querySelector('li.capacité_spéciale .vitalité')||!archiveProof(root))return;
    const plans=[];
    for(const item of root.querySelectorAll(liSelector)){
      const parent=item.parentElement;
      if(!is(parent,'div')||!active(parent)||parent.closest('li,ol,ul')||displayHidden(item)||
         !newFormatAllowed(item)||item.querySelector(reservedZones)||unsafe([item]))continue;
      const heads=item.querySelectorAll(vital);if(heads.length!==1)continue;
      const hp=heads[0],name=hp.previousElementSibling;
      if(hp.parentElement!==item||!bareName(name)||name.children.length||concealed(hp,root)||
         !is(name,'.invocation,.bestiaire-nom,.bestiaire-créature,.compagnon,.familier,.pnj')&&
         !/^(?:invocations à gogo !|robe interplanaire)$/.test(trim(item.firstElementChild?.textContent||'')))continue;
      const actor=legacyTriplet(hp);
      if(!actor||step(actor.last)||!line(name.previousSibling))continue;
      let start=name;
      const sep=Array.from(item.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent)&&
        (n.compareDocumentPosition(name)&4)).at(-1);
      if(sep&&step(sep)===name)start=sep;
      while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const prefix=range(item.firstChild,start).slice(0,-1);
      if(!prefix.some(n=>n.textContent.trim())||!line(name.previousSibling))continue;
      const tail=range(start,item.lastChild);
      if(!tail.length||!tail.includes(actor.last)||unsafe(tail)||
         tail.some(n=>n.nodeType===1&&(n.matches(reservedZones)||displayHidden(n))))continue;
      plans.push({item,tail});
    }
    for(const {item,tail} of plans){
      saveRepair(root,()=>item.append(...tail));
      item.after(...tail);
    }
  }
