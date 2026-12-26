  function repairLegacyWrapped(root){
    const protectedBlock='.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.codebox,.quote,blockquote,q,code,pre,.signature,[hidden],[inert]';
    if(!Array.from(root.querySelectorAll('.titre,.combat-séparation')).some(n=>active(n)&&!n.closest(protectedBlock)&&
       (n.matches('.titre')?combatTitle.test(n.textContent):versus(n.textContent))))return;
    // Un ancien conteneur de liste n'est retiré que s'il ne contient qu'un
    // en-tête de capacités suivi d'une liste, et suit trois statistiques attestées.
    for(const box of Array.from(root.querySelectorAll('div.sans_br'))){
      if(!active(box)||box.closest(protectedBlock)||unsafe([box])||box.attributes.length!==1)continue;
      const label=box.firstElementChild,list=step(label),damage=step(box,'previousSibling');
      if(!is(label,header)||!/^capacités? spéciales?$/.test(trim(label.textContent))||
         !is(list,'ul,ol')||step(list)||!['dégâts','absorption'].includes(stat(damage))||
         !is(step(damage,'previousSibling'),header)||!labels[stat(damage)]?.test(trim(step(damage,'previousSibling').textContent)))continue;
      const anchor=root.ownerDocument.createComment(''),nodes=Array.from(box.childNodes);
      saveRepair(root,()=>{box.append(...nodes);anchor.replaceWith(box)});
      box.before(anchor,...nodes);box.remove();
    }
  }
  // Dans les tours sans numéro, le titre « A CONTRE B » ne suffit pas.
  // Une puce de partitions peut se fermer à la première capacité de la
  // fiche suivante. Le spoiler entier reste chez le premier propriétaire.
  function partitionBoundary(root,item,actor){
    const block=item.parentElement,lead=item.firstChild,box=step(lead),next=step(item);
    const previous=n=>step(n,'previousSibling');
    const caption=n=>is(n,header)&&trim(n.textContent)==='capacités spéciales';
    if(!is(item,liSelector)||!newFormatAllowed(item)||concealed(item,root,true)||
       !is(lead,'em')||lead.children.length||lead.attributes.length||trim(lead.textContent)!=='utilise les partitions magiques.'||
       !is(box,'dl.codebox.spoiler')||step(box)!==actor.name||box.children.length!==2||
       !/^liste des partitions magiques\s*:?$/i.test(box.querySelector(':scope > dt')?.textContent.trim()||'')||
       !box.querySelector(':scope > dd .spoiler_content')||
       !is(next,liSelector)||concealed(next,root,true)||!is(next.firstElementChild,'em,i')||unsafe([next]))return false;
    // Le second musicien peut avoir une capacité personnelle avant son jeu.
    let before=previous(item);
    if(is(before,liSelector)&&!before.querySelector('.bestiaire-champ,.vitalité')&&!concealed(before,root,true))before=previous(before);
    const last=step(actor.last);
    if(!caption(before)||!visibleMarker(before,root)||stat(previous(before))!=='dégâts'||!visibleMarker(previous(before),root)||
       !caption(last)||step(last)||last.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(last.nextSibling.data))return false;
    const tail=range(box.nextSibling,item.lastChild);
    if(!tail.length||tail.some(n=>n.nodeType===1?(!is(n,'br,strong,span')||n.children.length||
       n.matches(excluded)||concealed(n,root,true)||n.attributes.length>(line(n)?0:1)):!blank(n)))return false;
    return Array.from(block.children).some(n=>is(n,'.combat-séparation')&&visibleMarker(n,root)&&versus(n.textContent)&&simpleRule(n));
  }
  function repairLegacyTerrain(root){
    const terrain=/^(?:jeu d'adresse|levez les grilles!?|combat primé|expériences? alchimiques?|terrain truqué|audience courroucée|totem exotique|enchantement|esprit joueur|nuée démoniaque|invocations à gogo!?|nuée de bric à brac|duo surprise!?|effet du dépotoir|attirail abondant|mort subite|piège à glue|lâchez le crocodile)\s*[!:]?$/i;
    const safeTail=n=>n.nodeType===3||n.nodeType===8||is(n,'br,strong,span,em,i,b,u,font,s,strike,del,ul,ol,li,hr,img,a,dl.codebox.spoiler,div.combat-séparation,div.bestiaire-séparation,div.titre2,div.titrerace,div[align="center"]');
    for(const item of Array.from(root.querySelectorAll(liSelector+',li:not([class])'))){
      const parent=item.parentElement;
      if(!parent||!is(parent,'div')||!active(parent)||concealed(item,root,true)||item.closest('ul,ol')||
         item.closest('[hidden],[inert],.codebox,.spoiler,.quote,blockquote,q,[data-fdc-ignore]')||
         !(is(item.firstElementChild,'em,i')||is(item.firstElementChild,strike)&&item.firstElementChild.querySelector('em,i'))||unsafe([item]))continue;
      const first=Array.from(item.children).filter(n=>is(n,vital)&&!(/^[+−-]\d+[\d .,]*%?\s*\/\s*t(?:our)?\s*$/i.test(n.textContent.trim())&&stat(step(n,'previousSibling'))==='vitalité')).map(hp=>({hp,triplet:legacyTriplet(hp)}));
      const head=first.find(x=>x.triplet);if(!head)continue;
      const title=Array.from(parent.children).find(n=>is(n,'.titre')&&visibleMarker(n,root)&&(combatTitle.test(n.textContent)||/^\[traque\]\s*\S/i.test(n.textContent))&&
        (n.compareDocumentPosition(item)&4));
      if(!title&&!partitionBoundary(root,item,head.triplet))continue;
      const known=terrain.test(trim(item.firstElementChild.textContent))||/^(?:éther|télékinésie)$/.test(trim(item.firstElementChild.textContent))&&Array.from(parent.children).some(n=>is(n,liSelector)&&n.compareDocumentPosition(item)&4&&trim(n.firstElementChild?.textContent||'')==='totem exotique');
      const previous=Array.from(parent.querySelectorAll(vital)).some(h=>active(h)&&h.parentElement===parent&&
        (h.compareDocumentPosition(item)&4)&&legacyTriplet(h));
      const separatorBefore=Array.from(item.children).find(n=>opposition(n)&&simpleRule(n)&&(versus(n.textContent)||!n.textContent.trim())&&
        (n.compareDocumentPosition(head.triplet.name)&4));
      const previousAbility=previous&&Array.from(parent.children).some(n=>is(n,header)&&trim(n.textContent)==='capacités spéciales'&&
        (n.compareDocumentPosition(item)&4));
      if(!known&&!(previous&&(separatorBefore||previousAbility&&(is(step(item),liSelector)||first.filter(x=>x.triplet).length>=2&&is(item.lastElementChild,header)&&trim(item.lastElementChild.textContent)==='capacités spéciales'))))continue;
      let begin=separatorBefore||head.triplet.name;
      if(separatorBefore){
        const pv=step(separatorBefore,'previousSibling'),actor=pv?.previousElementSibling;
        if(is(pv,vital)&&bareName(actor)&&is(actor,'.bestiaire-nom,.invocation')&&
           /^(?:mirage|image rémanente)$/i.test(actor.textContent.trim())&&healthOnlyValue(pv.textContent)&&
           pv.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(pv.previousSibling.data)&&line(actor.previousSibling))begin=actor;
      }
      // Preserve the published initiative and team speed as separate lines where their boundary is exact.
      if(!separatorBefore){
        const speed=step(begin,'previousSibling'),caption=step(speed,'previousSibling');
        if(is(speed,fast)&&is(caption,'em,i,span.bestiaire-champ')&&official.test(trim(caption.textContent))&&
           !speed.children.length&&!caption.children.length&&!displayHidden(speed)&&!displayHidden(caption)&&
           (integer(speed.textContent)!==null||key(speed.textContent)==='auto')&&speed.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(speed.previousSibling.data)&&line(caption.previousSibling))begin=caption;
        else if(speed?.nodeType===3&&plainTeam.test(speed.data.trim())&&line(speed.previousSibling))begin=speed;
        const intro=step(begin,'previousSibling');
        if(is(intro,'em,i')&&!intro.attributes.length&&!intro.children.length&&/\bcommenc(?:e|ent)\s+le\s+combat[.!]?\s*$/i.test(intro.textContent)&&line(intro.previousSibling))begin=intro;
      }
      while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
      if(!line(begin)||!begin.previousSibling||actorExample(range(item.firstChild,begin.previousSibling)))continue;
      const tail=range(begin,item.lastChild);
      if(!tail.length||tail.some(n=>!safeTail(n))||unsafe(tail)||tail.some(n=>is(n,'blockquote,q,pre,code,[hidden],[inert]')||
        n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&n.querySelector('blockquote,q,pre,code,[data-fdc-ignore],.FdCBase,.FdCVahresh,.CV56,.dr56')))continue;
      // The exact stat lines must be separated from ability prose. A second unproven fighter is never extracted.
      const contained=first.filter(x=>tail.includes(x.hp));
      if(contained.some(x=>!x.triplet&&!(bareName(x.hp.previousElementSibling)&&healthOnlyValue(x.hp.textContent)&&
         x.hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(x.hp.previousSibling.data)&&line(x.hp.previousElementSibling.previousSibling)&&
         (is(x.hp.previousElementSibling,'.bestiaire-nom,.invocation,.compagnon,.familier')||getProfile(x.hp.previousElementSibling.textContent)?.category==='bestiaire'))))continue;
      // An explicit opponent, another genuine actor, or the next native ability confirms the archive boundary.
      if(!contained.some(x=>x.triplet)||!tail.some(n=>opposition(n)||is(n,header)&&trim(n.textContent)==='capacités spéciales')&&
         !previous&&!is(step(item),liSelector))continue;
      saveRepair(root,()=>item.append(...tail));item.after(...tail);
    }
    repairActorBlocks(root);
  }
