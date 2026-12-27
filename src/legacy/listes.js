  // La classe en deux mots est commune aux effets et aux récompenses.
  // Chaque Butin, sauf le dernier, enferme aussi le triplet du loup suivant.
  // Valider toute la chaîne avant de toucher à la moindre puce.
  function repairPackLists(root){
    const first=root.querySelector('li.capacité.spéciale');
    if(!first||publishedBefore2024(root)||!newFormatAllowed(first)||!archiveContext(root))return;
    const frame=first.parentElement,owner=step(first,'previousSibling');
    if(!is(frame,'div')||frame.parentElement!==root||frame.attributes.length||
       !is(owner,'li.capacité_spéciale')||owner.attributes.length!==1||owner.className!=='capacité_spéciale'||
       unsafe([owner])||owner.querySelector(untouched+','+strike)||
       displayHidden(owner)||rawOpening.test(frame.textContent))return;
    const title=frame.querySelector('.titre'),sep=owner.querySelector('div.bestiaire-séparation');
    if(!visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||title.parentElement!==frame||!/\bcontre alpha t\d+$/.test(key(title.textContent))||
       !sep||sep.parentElement!==owner||sep.children.length||sep.attributes.length!==1||
       !versus(sep.textContent)||frame.querySelectorAll('.bestiaire-séparation').length!==1)return;
    const label=step(sep),speed=step(label),alpha=step(speed);
    if(!is(label,'em')||label.attributes.length||label.children.length||key(label.textContent)!=="vitesse de l'équipe"||
       !is(speed,'strong.vitesse')||speed.attributes.length!==1||speed.children.length||
       integer(speed.textContent)===null||!is(alpha,'strong.thérianthrope')||key(alpha.textContent)!=='alpha')return;
    const names=new Set(),effects=[],loot=[];
    function fighter(name){
      if(!is(name,'strong.thérianthrope')||names.has(key(name.textContent)))return false;
      const triplet=legacyTriplet(step(name));
      if(triplet?.name!==name||!is(triplet.last,'strong.dégâts')||step(triplet.last))return false;
      for(const node of range(name,name.parentNode.lastChild)){
        if(neutralBreak(node)||node.nodeType===3&&/^\s*:\s*$/.test(node.data))continue;
        if(!is(node,'strong,span.bestiaire-champ')||node.children.length||node.attributes.length!==1||
           node!==name&&!is(node,'span.bestiaire-champ')&&integer(node.textContent)===null)return false;
      }
      names.add(key(name.textContent));
      return true;
    }
    if(!fighter(alpha))return;
    let item=first;
    // Alpha et Bêta ont quatre effets, le meneur et chacun des six loups en ont un.
    for(let index=0;index<9;index++){
      const count=index<2?4:1;
      for(let i=0;i<=count;i++){
        if(!is(item,'li')||item.className!=='capacité spéciale'||item.attributes.length!==1||
           !visibleMarker(item,root)||unsafe([item]))return;
        const [heading,text,...rest]=item.childNodes;
        if(!is(heading,'em')||heading.attributes.length||heading.children.length||!heading.textContent.trim()||
           text?.nodeType!==3||!/^\s*:\s*\S/.test(text.data))return;
        const isLoot=trim(heading.textContent)==='butin';
        if(isLoot!==(i===count))return;
        if(!isLoot){
          if(rest.length!==1||!line(rest[0])||!neutralBreak(rest[0])||/\bbutin\s*:/i.test(text.data))return;
          effects.push(item);
        }else if(index<8){
          if(!neutralBreak(rest[0])||!neutralBreak(rest[1])||!fighter(rest[2]))return;
          loot.push(item);
        }else if(rest.length)return;
        item=item.nextSibling;
        while(neutralBreak(item))item=item.nextSibling;
      }
    }
    if(item)return;
    rememberChildren(root,frame,...loot);
    for(const li of loot)li.after(...Array.from(li.childNodes).slice(2));
    for(const li of effects){
      saveRepair(root,()=>{li.className='capacité spéciale';li.removeAttribute('data-fdc-legacy-state')});
      li.className='capacité_spéciale';
      if(legacyStateFlags(li.textContent).unknown)li.dataset.fdcLegacyState='unknown';
    }
  }

  function repairLists(root){
    const protectedBlock='[hidden],[inert],blockquote,q,.spoiler,.spoiler_content,.quote,.signature_div,.post-signature,.notice,code,pre,.titre,.titre2,.titrerace,.bestiaire-fiche,.bestiaire-séparation';
    const skipBreak=n=>line(n)&&!n.attributes.length;
    const gaps=n=>{
      while(skipBreak(n.previousSibling))n=n.previousSibling;
      return n;
    };
    for(const item of root.querySelectorAll(liSelector+',ul')){
      const list=is(item,'ul');
      if(!item.querySelector(vital)||!active(item.parentElement)||item.parentElement.closest('ul,ol,li')||
         !is(item.parentElement,'div,span,strike,s,del')||
         item.closest(protectedBlock)||item.querySelector(protectedBlock)||unsafe([item])||
         /[<>]/.test(item.className))continue;
      const split=Array.from(item.children).find(n=>is(n,'div.combat-séparation,div[align="center"]')&&
        versus(n.textContent)&&!n.children.length&&n.attributes.length===1);
      if(list&&!split)continue;
      const prior=step(item,'previousSibling'),loot=/^butin\s*:/i.test(item.textContent.trim());
      if(!list&&!is(item.firstElementChild,'em,strike,s,del')&&!loot)continue;
      if(!is(prior,liSelector)&&!(is(prior,header)&&/^capacités? spéciales?$/.test(trim(prior.textContent)))&&
         !(loot&&is(prior,strike)))continue;
      const heads=Array.from(item.querySelectorAll(vital));
      if(heads.length>2||heads.some(v=>!bareName(v.previousElementSibling)||step(v.previousElementSibling)!==v||
         v.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(v.previousSibling.data)))continue;
      const name=heads[0].previousElementSibling;
      let first=name;
      while(first.parentNode!==item)first=first.parentNode;
      if(split){
        const speed=step(step(split));
        if(heads.length!==1||!is(speed,fast)||!integer(speed.textContent)||step(speed)!==first||
           !/^vitesse\s+/i.test(step(split).textContent.trim())||
           !is(item.lastChild?.previousSibling,header)||item.lastChild?.nodeType!==3||!/^\s*:\s*\S/.test(item.lastChild.data)||
           !is(item.lastElementChild,header)||trim(item.lastElementChild.textContent)!=='butin')continue;
        first=split;
      }else if(!is(step(item),liSelector))continue;
      // Une barre commencée sur l'arme peut se terminer après une
      // invocation K.O. Garder la première partie sur l'arme.
      const weapon=first===item.firstChild&&is(first,strike)&&!first.attributes.length&&
        name.parentElement===first&&is(first.firstChild,'em')&&line(name.previousSibling)&&
        ko(effective(heads[0]))&&first.querySelectorAll(vital).length===1;
      let begin=weapon?first.nextSibling:gaps(first);
      let embeddedTeam=false;
      if(!weapon&&!split&&!list){
        const speed=step(begin,'previousSibling');
        const label=is(speed,fast)&&step(speed,'previousSibling');
        if(is(label,'em,i')&&official.test(trim(label.textContent))&&integer(speed.textContent)!==null&&
           speed.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(speed.previousSibling.data)&&
           line(label.previousSibling)&&label.parentElement===item){
          begin=gaps(label);embeddedTeam=true;
        }
      }
      if(!line(begin)||!begin.previousSibling)continue;
      const tail=range(begin,item.lastChild);
      if(tail.some(n=>n.nodeType===1&&n!==split&&!is(n,'br,span,strong,em,font,ul')||
        n.nodeType===3&&!blank(n)&&!(split&&(n===item.lastChild||n===step(split)))))continue;
      if(!split){
        const fields=Array.from(item.querySelectorAll(header)),last=fields.at(-1);
        if(!last||!/^capacités? spéciales?$/.test(trim(last.textContent))||step(last))continue;
      }
      // Les libellés sont ceux d'une autre fiche. Ne pas laisser un triplet
      // incomplet se faire avaler par le texte de la capacité précédente.
      const damage=item.querySelectorAll('strong.dégâts,span.dégâts');
      if(damage.length!==heads.length||item.querySelectorAll(fast).length!==heads.length+(split||embeddedTeam?1:0))return false;
      if(weapon){
        const parts=range(name,first.lastChild);
        const outer=root.ownerDocument.createElement('span'),inner=root.ownerDocument.createElement('strike');
        saveRepair(root,()=>{first.append(...parts);outer.remove()});
        inner.append(...parts);outer.append(inner);
        tail.unshift(outer);
      }
      const original=weapon?tail.slice(1):tail;
      saveRepair(root,()=>item.append(...original));
      item.after(...tail);
      if(list&&decorate(split,'data-fdc-versus'))compactEdges(split);
    }
  }

  // Un séparateur vide ne prouve pas une opposition. Exiger un total
  // d'équipe explicite puis uniquement des fiches complètes jusqu'à la
  // fin de la liste. Une barre sur le triplet ne vaut pas un K.O.
  function freeListedTeam(root){
    const sep=root.querySelector('ul > div.bestiaire-séparation');
    if(!sep||publishedBefore2024(root)||!visibleMarker(sep,root))return;
    const list=sep.parentElement,label=step(list,'previousSibling'),damage=step(label,'previousSibling');
    if(list.attributes.length||list.parentElement.closest('li,ul,ol,.notice,.titre,.titre2,.titrerace,'+strike)||
       !active(list)||unsafe([list])||!abilityHeading(label)||
       !visibleMarker(label,root)||!is(damage,'strong.dégâts'))return;
    if(sep.className!=='bestiaire-séparation'||sep.attributes.length!==1||sep.childNodes.length||
       !line(sep.previousSibling)||step(list)||list.querySelector('ul,ol,li li,[hidden],[inert],[aria-hidden],[style],'+untouched))return;
    const before=range(list.firstChild,sep).slice(0,-1),last=step(sep,'previousSibling');
    if(!is(last,liSelector)||actorExample(before)||!before.every(n=>neutralBreak(n)||is(n,liSelector)&&
       n.attributes.length===1&&n.textContent.trim()&&!n.querySelector('.bestiaire-champ,.vitalité,.titre,.combat-séparation')))return;
    let owner=damage.previousElementSibling;
    while(owner&&!is(owner,vital))owner=owner.previousElementSibling;
    if(legacyTriplet(owner)?.last!==damage)return;
    const team=step(sep);
    if(!is(team,'em,i')||team.attributes.length||team.children.length||!line(team.previousSibling))return;
    const total=team.textContent.trim().match(plainTeam);
    if(!total||!official.test(trim(total[1]))||integer(total[2])===null)return;
    const complete=card=>card&&!card.partial&&[card.health,...card.fields].every(f=>
      !f.val.children.length&&integer(f.val.textContent)!==null);
    const heads=list.querySelectorAll(vital);
    let next=step(team);
    for(const hp of heads){
      const row=legacyTriplet(hp,true),card=row&&parse(hp,root);
      if(!complete(card)||card.nodes[0]!==next||!line(next.previousSibling))return;
      const heading=step(card.crossed?next:row.last),none=step(heading);
      if(!abilityHeading(heading)||!visibleMarker(heading,root)||none?.nodeType!==3||!marker(none.data))return;
      next=step(none);
    }
    if(!heads.length||next)return;
    // Garder les puces et leurs nœuds. N'engager le déplacement qu'après
    // validation de la fiche du propriétaire avec sa liste ainsi refermée.
    const tail=range(last.nextSibling,list.lastChild),undo=()=>list.append(...tail);
    let valid=false;
    try{
      list.after(...tail);
      const card=parse(owner,root);
      valid=card?.list===list&&complete(card);
      if(valid)saveRepair(root,undo);
    }finally{if(!valid)undo()}
  }
