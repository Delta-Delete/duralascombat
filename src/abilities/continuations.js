  // Une mention barrée en fin de pouvoir conserve son identité et ses PV.
  // Elle ne doit contenir ni champ supplémentaire ni deuxième personnage.
  function crossedZero(item,hp){
    const bar=hp.parentElement,shell=bar?.parentElement,name=bar?.firstChild;
    return is(hp,vital)&&hp.attributes.length===1&&!hp.children.length&&hp.textContent.trim()==='0'&&
      is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&
      item.lastChild===shell&&line(shell.previousSibling)&&is(name,'strong.bestiaire-nom')&&name.attributes.length===1&&
      !name.children.length&&!!name.textContent.trim()&&name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&
      name.nextSibling.nextSibling===hp&&!step(hp)&&bar.children.length===2&&!displayHidden(hp);
  }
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
  const abilityHeading=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
    /^capacités? spéciales?$/.test(trim(n.textContent));
  const abilityText=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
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
