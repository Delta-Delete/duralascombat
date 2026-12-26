  // La lecture d'une suite ne commence qu'après la création d'une carte.
  // Une rubrique libre, une citation ou une autre statistique coupe la suite.
  const neutralBreak=n=>line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim();
  function firstAfterBreaks(parent){
    let node=parent.firstChild;
    while(neutralBreak(node))node=node.nextSibling;
    return node;
  }
  function resumedEnd(n){
    if(!n||is(n,'[data-fdc]')&&originals.has(n))return true;
    if(abilityText(n,/^\[\/quote\]$/i)&&!step(n)&&!rawProtected?.has(n))return true;
    if(!is(n,'div')||displayHidden(n))return false;
    return is(n,'.combat-séparation,.bestiaire-séparation')&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent))||
      is(n,'[align="center"]')&&n.attributes.length===1&&!n.children.length&&/^[-–—]\s*contre\s*[-–—]$/i.test(n.textContent.trim());
  }
  function plainEmphasis(n){
    return is(n,'i,em')&&!n.attributes.length&&!displayHidden(n);
  }
  function emphasisStart(n){
    for(let i=0;i<5&&plainEmphasis(n)&&!step(n);i++)n=firstAfterBreaks(n);
    return n;
  }
  // Une liste de frappes explique une seule action. Ni les variantes ni
  // leur délai de recharge ne sont des capacités autonomes.
  function actionDetails(item,detail){
    if(!is(detail,'ul')||detail.attributes.length||detail.children.length<2||detail.children.length>12||
       !is(item,'.imblocable')||!/^action de boss\s*:\s*$/i.test(item.textContent.trim())||
       !is(step(detail),'.combat-séparation')||!resumedEnd(step(detail))||!readableChildren(detail))return false;
    return Array.from(detail.childNodes).every(n=>neutralBreak(n)||
      is(n,'li')&&!n.attributes.length&&/^frappe\s+/i.test(n.textContent.trim())&&
      Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,span,strike,s,del,u')&&!el.attributes.length));
  }
  // Une italique ouverte dans le dernier effet peut envelopper les puces
  // suivantes, la séparation et tout le camp adverse. Seul le préfixe de
  // puces explicites est rattaché à la liste déjà reconnue.
  function resumeItalic(root,list,outer){
    const previous=list.lastElementChild;
    if(!plainEmphasis(outer)||!is(previous,liSelector)||previous.childNodes.length!==1||
       !plainEmphasis(previous.firstChild)||!/:\s*\S/.test(previous.textContent)||!nativeContinuation(previous))return;
    for(let i=0;i<4&&outer.childNodes.length===1&&plainEmphasis(outer.firstChild);i++)outer=outer.firstChild;
    const first=firstAfterBreaks(outer);
    if(!line(outer.firstChild)||!nativeContinuation(first))return;
    const group=abilityRun(first),last=group.at(-1),prefix=range(outer.firstChild,last);
    if(!prefix.every(n=>neutralBreak(n)||group.includes(n))||
       group.some(li=>li.querySelector('dl')||!readableChildren(li)))return;
    const end=emphasisStart(step(last));
    if(group.length===1&&actionDetails(first,end)){
      const anchor=root.ownerDocument.createComment('');
      saveRepair(root,()=>anchor.replaceWith(end));
      end.replaceWith(anchor);first.append(end);
    }else if(!resumedEnd(end)||group.some(li=>!/:\s*\S/.test(li.textContent)))return;
    saveRepair(root,()=>outer.prepend(...prefix));
    for(const n of prefix)n.remove();
    list.append(...group);
    return true;
  }
  // Les balises barrées non fermées s'arrêtent à la puce suivante. Lire le
  // libellé original dans la sauvegarde, sans confondre « / » et titre nu.
  function retiredHeading(state){
    if(state.nodes.length!==1||!is(state.nodes[0],'span'))return;
    for(const [bar,nodes] of state.saved){
      if(!is(bar,strike)||bar.attributes.length)continue;
      const end=nodes.filter(n=>!neutralBreak(n));
      if(stat(end.at(-1))==='dégâts')return {untitled:true};
      const label=end.at(-2);
      if(abilityHeading(label)&&abilityText(end.at(-1),/^:$/)&&stat(end.at(-3))==='dégâts'&&!displayHidden(label))return {label};
    }
  }
  function emptyBar(n){
    return is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&!n.firstChild.childNodes.length&&!displayHidden(n);
  }
  function struckPower(item,marks){
    const bar=item.firstChild;
    if(!is(bar,strike)||bar.attributes.length||!oldDescription(bar.firstChild,bar.firstChild?.nextSibling)||
       !Array.from(bar.childNodes).slice(2).every(neutralBreak))return false;
    const rest=Array.from(item.childNodes).slice(1).filter(n=>!neutralBreak(n));
    if(marks){
      if(item.className!=='capacité_spéciale'||rest.length>1)return false;
      if(abilityText(rest[0],/^\[bloquée? par le totem\]$/i))marks.push([item,'blocked']);
      else if((!rest.length||emptyBar(rest[0]))&&abilityText(bar.firstChild.nextSibling,/^:\s*inutilisable\.?$/i))
        marks.push([item,'unknown']);
      else return false;
      return true;
    }
    if(!rest.length)return true;
    // Le butin inclus en fin de puce reste à la charge du lecteur de butin.
    const [label,text]=rest;
    return rest.length===2&&line(bar.nextSibling)&&is(label,header)&&label.attributes.length===1&&!label.children.length&&
      lootHeading.test(label.textContent)&&abilityText(text,/^:\s*[x×]?\d{1,5}\s+\S/);
  }
  function resumeRetired(card,state,first){
    if(!card.dataset.empty)return;
    // Une barre vide suivie d’une puce barrée « Inutilisable » peut aussi
    // précéder les pouvoirs d'un combattant encore en jeu.
    const gap=emptyBar(first)&&stat(state.nodes.at(-1))==='dégâts'&&line(first.previousSibling)?first:null;
    if(gap)first=gap.nextSibling;
    if(!is(first,liSelector)||!gap&&!card.dataset.retired&&!card.dataset.ko)return;
    const caption=gap?{untitled:true}:retiredHeading(state);
    if(!caption)return;
    const group=[],marks=gap?[]:null;
    let n=first;
    while(group.length<40&&is(n,liSelector)){
      if(n.attributes.length!==1||n.matches(reservedZones)||unsafe([n])||displayHidden(n)||!readableChildren(n))return;
      if(!struckPower(n,marks)&&!(gap&&group.length&&nativeContinuation(n)&&
         oldDescription(n.firstChild,n.firstChild.nextSibling))&&!(caption.untitled&&!gap&&n===first&&nativeContinuation(n)&&
         oldDescription(n.firstChild,n.firstChild.nextSibling)&&n.childNodes.length===2&&
         line(n.previousSibling)&&is(step(n),'.bestiaire-séparation,.combat-séparation')))return;
      group.push(n);n=step(n);
    }
    const nodes=range(card.nextSibling,group.at(-1));
    if(!resumedEnd(n)||!nodes.every(v=>neutralBreak(v)||v===gap||group.includes(v)))return;
    if(gap){
      if(group.length<2||marks[0]?.[1]!=='unknown'||n&&!is(n,'.combat-séparation,.bestiaire-séparation'))return;
      state.resumedStates=new Map(marks);
    }
    state.nodes.push(...nodes);
    for(const node of nodes)node.remove();
    const label=caption.label||card.ownerDocument.createElement('span');
    if(caption.untitled){label.className='bestiaire-champ';label.textContent='Capacités spéciales'}
    const list=card.ownerDocument.createElement('ul');
    list.append(...group);card.append(label,list);delete card.dataset.empty;
    return true;
  }
