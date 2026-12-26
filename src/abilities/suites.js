  // @include abilities/retraits.js
  // @include abilities/reprises.js
  // @include abilities/puces.js
  // Seul le rendu d'un triplet déjà validé peut faire lire une suite détachée.
  // Une liste de détails imbriquée ne contribue jamais à la preuve de combat.
  function nativeContinuation(item,malformed=false){
    if(!malformed&&!is(item,liSelector)||item.attributes.length!==1||!item.textContent.trim()||
       displayHidden(item)||unsafe([item])||item.matches(reservedZones))return false;
    // Un spoiler de partitions peut accompagner la puce. Le conserver entier,
    // sans exploiter ses valeurs, ses listes intérieures ou ses états.
    const forbidden=reservedZones+',.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.bestiaire-champ,'+
      '.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,.equipe,ul,ol,li,[hidden],[inert],[aria-hidden="true"]';
    for(const node of item.querySelectorAll(forbidden))if(!node.closest('dl.codebox.spoiler')&&!crossedZero(item,node))return false;
    return is(item.firstElementChild,'em,i')&&!displayHidden(item.firstElementChild)&&
      !!item.firstElementChild.textContent.trim();
  }
  function continuationList(list){
    return is(list,'ul')&&!list.attributes.length&&list.children.length<=100&&
      Array.from(list.childNodes).every(n=>blank(n)||line(n)&&!n.attributes.length||nativeContinuation(n))&&
      list.querySelector(':scope > li');
  }
  function nestedAbilityRows(card,list){
    const parent=list.lastElementChild,sub=parent?.lastElementChild;
    if(!is(parent,liSelector)||parent.attributes.length!==1||!is(sub,'ul')||
       !line(sub.previousSibling)||step(sub)||!oldDescription(parent.firstChild,parent.firstChild.nextSibling)||
       parent.children.length!==3||!continuationList(sub))return;
    const rows=Array.from(sub.children).filter(n=>is(n,liSelector));
    if(rows.length<2)return;
    for(const item of rows)nestedAbilities.set(item,card);
  }
  // Ne jamais franchir un spoiler narratif. Le titre d'une précision du forum
  // doit reprendre un terme du dernier pouvoir et introduire une liste entière.
  function detailBlock(spoiler){
    if(!is(spoiler,'dl.codebox.spoiler')||spoiler.classList.length!==2||spoiler.attributes.length!==1||
       displayHidden(spoiler)||unsafe([spoiler])||spoiler.children.length!==2)return false;
    const title=spoiler.firstElementChild,body=spoiler.lastElementChild;
    if(!is(title,'dt.spoiler_title')||displayHidden(title)||!is(body,'dd')||body.children.length!==1||
       !is(body.firstElementChild,'div.spoiler_content')||!readableChildren(title)||
       spoiler.querySelector('blockquote,q,pre,code,li,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation'))return false;
    return title;
  }
  function abilityDetail(spoiler,previous,next){
    const title=detailBlock(spoiler);
    if(!title||!is(previous,liSelector)||!is(previous.firstElementChild,'em,i')||
       !continuationList(next)||!continuationList(step(next)))return false;
    const words=n=>trim(n.textContent).match(/\p{L}{4,}/gu)||[];
    const name=words(previous.firstElementChild);
    return words(title).some(w=>name.includes(w)&&!/^(?:avec|pour|dans|cette|tous|tour|effet|bonus|malus|attaque|combat|capacité|spéciale)$/.test(w));
  }
  // Un « / » contredit parfois les puces explicitement classées de la ligne
  // suivante. Ne pas étendre cette exception à « Aucune » ou à un texte libre.
  const abilityHeading=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
    /^capacités? spéciales?$/.test(trim(n.textContent));
  const abilityText=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
  function detachedHeading(card,root,state){
    const last=state.nodes.at(-1),prior=state.nodes.at(-2);
    let next=step(card),annotation;
    if(abilityHeading(prior)){
      if(abilityText(last,/^:?\s*\/$/))return {caption:prior};
      if(!abilityText(last,/^:$/)||next)return;
      // Des italiques non fermées entourent parfois le titre et les stats.
      let base=card;
      while(!step(base)&&is(base.parentElement,'em,i')&&!base.parentElement.attributes.length)base=base.parentElement;
      if(base!==card&&is(base.parentElement,'div')&&!base.parentElement.closest(excluded))return {caption:prior,base};
      return;
    }
    const number=next?.nextSibling;
    if(abilityText(next,/^\[[\p{L}-]+\s+[-+−]\d{1,3}%\]$/u))annotation=[next];
    else if(abilityText(next,/^\($/)&&is(number,'strong')&&!number.attributes.length&&
       !number.children.length&&/^\d{1,8}$/.test(number.textContent)&&abilityText(number.nextSibling,/^pour la prochaine attaque\)$/i))
      annotation=[next,number,number.nextSibling];
    if(annotation)next=step(annotation.at(-1));
    else if(!is(last,'span')||!state.saved.some(([n])=>is(n,strike)))return;
    if(abilityHeading(next)&&visibleMarker(next,root))return {caption:next,annotation,after:next};
  }
  function abilityBreak(node){
    if(abilityText(node,/^(?:<|\(malus de terrain réduit à [-−]\d{1,3}%\))$/i)||
       is(node,'font[color]')&&node.attributes.length===1&&!node.children.length&&/^\(volée?\)$/i.test(node.textContent.trim()))
      return {annotation:[node],after:node};
    // Une classe privée du signe « = » ne détermine aucun état.
    if(is(node,'li')&&node.attributes.length===1&&/^class["']capacité_spéciale["']$/i.test(node.attributes[0].name)&&
       !node.attributes[0].value&&oldDescription(node.firstChild,node.firstChild?.nextSibling)&&nativeContinuation(node,true))
      return {orphan:node,after:node};
  }
  function abilityRun(first){
    const result=[],accept=is(first,'ul')?continuationList:nativeContinuation;
    for(let n=first;result.length<100&&accept(n);n=step(n))result.push(n);
    return result;
  }
  // Une italique rouverte après des puces nues peut contenir un autre
  // combattant. N'en détacher que le préfixe de puces consécutives.
  function italicPrefix(root,group){
    let n=step(group.at(-1));
    while(is(n,'em,i')&&!n.attributes.length){
      n=n.firstChild;
      while(line(n)&&!n.attributes.length||blank(n))n=n.nextSibling;
    }
    if(!nativeContinuation(n))return;
    const inner=n.parentElement,items=abilityRun(n),prefix=range(inner.firstChild,items.at(-1));
    if(prefix.some(v=>line(v)&&v.attributes.length))return;
    saveRepair(root,()=>inner.prepend(...prefix));
    for(const node of prefix)node.remove();
    group.push(...items);
  }
  function addAbilityRun(root,card,state,{base=card,after=base,annotation,caption,detail,orphan}){
    const next=step(after),group=abilityRun(next);
    if(!group.length){
      if(is(next,liSelector)||is(next,'ul')&&next.querySelector(liSelector))card.dataset.partial='1';
      return;
    }
    const end=group.at(-1),nodes=range(base.nextSibling,end),rest=step(end);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length))return;
    // Le retour au forum remet les mêmes nœuds, espaces et séparateurs.
    // Une suite située dans le parent a besoin de son propre repère.
    if(base===card)state.nodes.push(...nodes);
    else{
      const anchor=root.ownerDocument.createComment('');
      saveRepair(root,()=>anchor.replaceWith(...nodes));
      base.after(anchor);
      if(!is(next,'ul'))italicPrefix(root,group);
    }
    for(const node of nodes)node.remove();
    if(annotation){
      const note=root.ownerDocument.createElement('span');
      note.className='fdc-note';note.append(...annotation);card.append(note);
    }
    if(caption){card.append(caption);delete card.dataset.empty}
    if(detail){card.append(detail);delete card.dataset.partial}
    if(is(next,'ul'))card.append(...group);
    else{
      const extra=root.ownerDocument.createElement('ul');
      if(orphan){decorate(orphan,'data-fdc-legacy-state','unknown');extra.append(orphan)}
      extra.append(...group);card.append(extra);
    }
    if(is(rest,liSelector)||is(rest,'ul')&&rest.querySelector(liSelector))card.dataset.partial='1';
    return base===card&&abilityBreak(rest);
  }
  // En f332, une série peut alterner puces nues et précisions repliables.
  // Garder les précisions intactes, sans analyser les textes qu'elles masquent.
  function profileEffects(card,list,state){
    if(card.dataset.partial||!nativeContinuation(list.lastElementChild))return false;
    const blocks=[];
    let next=step(card),end;
    while(blocks.length<40&&detailBlock(next)){
      const detail=next;
      const group=abilityRun(step(detail));
      if(!group.length||!is(group[0],liSelector))return false;
      end=group.at(-1);next=step(end);
      blocks.push({detail,group});
    }
    if(!blocks.length)return false;
    // Un dernier pouvoir peut annoncer les seuls PV de l'invocation qui suit.
    if(is(next,liSelector)&&next.attributes.length===1&&next.children.length===2&&
       next.childNodes.length===3&&simpleTitle(next.firstChild)&&abilityText(next.firstChild.nextSibling,/^:$/)&&
       is(next.lastChild,vital)&&!displayHidden(next)&&
       next.lastChild.attributes.length===1&&!next.lastChild.children.length&&/^\d+$/.test(next.lastChild.textContent)&&
       !displayHidden(next.lastChild)&&is(step(next),'[data-fdc]')&&originals.has(step(next))&&
       step(next).querySelector('.fdc-head > .invocation')){
      blocks.at(-1).group.push(next);end=next;next=step(end);
    }
    if(!is(next,'hr')&&!(is(next,'[data-fdc]')&&originals.has(next)))return false;
    const nodes=range(card.nextSibling,end);
    if(unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length||n.nodeType===3&&n.data.trim()))return false;
    state.nodes.push(...nodes);
    for(const n of nodes)n.remove();
    for(const {detail,group} of blocks){
      const ul=card.ownerDocument.createElement('ul');
      ul.append(...group);card.append(detail,ul);
    }
    return true;
  }
  // Une puce barrée peut précéder plusieurs effets volés notés avec des
  // tirets. Leur cible doit être l'adversaire qui suit le séparateur.
  function crossedTail(card,first,state){
    const cross=first.firstChild;
    if(first.attributes.length||first.childNodes.length!==1||!is(cross,strike)||
       cross.attributes.length||cross.childNodes.length!==1||!nativeContinuation(cross.firstChild))return false;
    let next=step(first),target;
    for(let i=0;i<20&&abilityText(next,/^[-–—]$/);i++){
      const label=next.nextSibling,description=label?.nextSibling;
      const match=description?.nodeType===3&&/^\s*:\s*\S.{1,450}\(volée? à ([^()]{1,70})\)\s*$/iu.exec(description.data);
      if(!is(label,'i,em')||label.attributes.length||label.children.length||!label.textContent.trim()||
         !line(next.previousSibling)||!match||!line(description.nextSibling)||target&&target!==key(match[1]))return false;
      target=key(match[1]);next=step(description);
    }
    if(target&&!nativeContinuation(next))return false;
    const sep=target?step(next):next,other=step(sep);
    if(!is(sep,'.bestiaire-séparation,.combat-séparation')||!simpleRule(sep)||displayHidden(sep)||
       sep.textContent.trim()&&!versus(sep.textContent)||!is(other,'[data-fdc]')||!originals.has(other)||
       target&&other.dataset.personnage!==target)return false;
    const nodes=range(card.nextSibling,target?next:first);
    if(unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length))return false;
    state.nodes.push(...nodes);
    if(!target){
      // La barre du juge suffit. Ne pas déduire une utilisation ou un vol.
      for(const node of nodes)node.remove();
      card.append(first);
      return true;
    }
    const list=card.ownerDocument.createElement('ul'),notes=card.ownerDocument.createElement('div');
    card.append(notes,list);
    notes.append(...nodes.slice(0,-1));
    list.append(next);
    return true;
  }
  function detachedAbilities(root,cards,fiche){
    if(!archiveContext(root,true))return;
    for(const card of cards){
      if(card.dataset.healthOnly||card.dataset.fdcEffect||!newFormatAllowed(card,true)||displayHidden(card))continue;
      const state=originals.get(card),list=card.lastElementChild,next=step(card);
      const listed=is(list,'ul,ol')&&abilityHeading(list.previousElementSibling);
      if(!next&&outsideAbilities(root,card,state,fiche,listed,list))continue;
      if(listed&&!fiche)nestedAbilityRows(card,list);
      if(!fiche&&!card.dataset.partial&&card.dataset.retired&&(listed?
         finalCrossedPower(root,card,state,list,next):splitRetiredPowers(root,card,state,next)))continue;
      if(listed&&!fiche&&!card.dataset.partial&&malformedLastPower(root,card,list,next))continue;
      if(!fiche&&!card.dataset.partial&&(listed?resumeItalic(root,list,next):resumeRetired(card,state,next)))continue;
      let start;
      if(listed&&is(next,'dl.codebox.spoiler')){
        if(fiche&&profileEffects(card,list,state))continue;
        const rest=step(next);
        if(fiche||!card.dataset.partial||!abilityDetail(next,list.lastElementChild,rest)){
          if(is(rest,liSelector)||is(rest,'ul,ol')&&rest.querySelector(liSelector))card.dataset.partial='1';
          continue;
        }
        start={detail:next,after:next};
      }else if(fiche||card.dataset.partial)continue;
      else if(card.dataset.empty)start=detachedHeading(card,root,state);
      else if(listed){
        if(is(next,'span')&&is(next.firstElementChild,strike)&&is(next.firstElementChild.firstElementChild,liSelector)){
          if(!crossedTail(card,next,state))card.dataset.partial='1';
          continue;
        }
        start=abilityBreak(next);
      }
      for(let i=0;i<8&&start;i++)start=addAbilityRun(root,card,state,start);
      if(listed&&!fiche&&!card.dataset.partial&&list!==card.lastElementChild&&is(card.lastElementChild,'ul'))
        malformedLastPower(root,card,card.lastElementChild,step(card));
    }
  }
  // La fermeture d'un div peut laisser la fin de la liste à côté de la
  // fiche. Ne franchir que ce parent et vérifier les deux bornes de la suite.
  function outsideAbilities(root,card,state,fiche,listed,list){
    const base=card.parentElement;
    if(base===root||!is(base,'div')||base.lastChild!==card||card.dataset.partial)return;
    const next=step(base);
    if(fiche){
      if(!card.dataset.empty||!is(base,'[align="center" i]')||base.attributes.length!==1||
         base.firstChild!==card||!profileCode(step(base,'previousSibling'))||
         !abilityHeading(next)||base.nextSibling!==next||!visibleMarker(next,root))return;
      const stats=card.querySelectorAll('.fdc-stats > :is(.vitalité,.vitesse,.dégâts)');
      if(stats.length!==3||!Array.from(stats).every(n=>!n.children.length&&/^[aà] calculer$/i.test(n.textContent.trim())))return;
      const colon=next.nextSibling,powers=colon?.nextSibling;
      if(!abilityText(colon,/^:$/)||!continuationList(powers)||step(powers)||
         !Array.from(powers.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&
           oldDescription(n.firstChild,n.firstChild?.nextSibling)&&readableChildren(n)))return;
      addAbilityRun(root,card,state,{base,caption:next,after:next});
    }else{
      if(!listed||base.attributes.length||!line(base.nextSibling)||!nativeContinuation(next)||
         !simpleTitle(next.firstChild)||trim(next.firstChild.textContent)!=='rapidité'||
         !abilityText(next.firstChild.nextSibling,/^:\s*bonus de vitesse si attaque sur [\p{L} ’'-]{1,65}\.$/iu)||
         !Array.from(next.childNodes).slice(2).every(neutralBreak)||!readableChildren(next)||
         !is(list.lastElementChild?.lastElementChild,'dl.codebox.spoiler')||
         !is(step(next),'.combat-séparation')||!resumedEnd(step(next))||
         !range(base,next).slice(1,-1).every(neutralBreak))return;
      addAbilityRun(root,card,state,{base});
    }
    return true;
  }
