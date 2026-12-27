  // Un LI du porteur est resté ouvert après son spoiler. La seule
  // frontière admise précède la désinvocation et le changement de camp.
  function freeArenaSpoiler(root){
    const boxes=root.querySelectorAll('li.capacité_spéciale > dl.codebox.spoiler:first-child');
    if(!boxes.length||publishedBefore2024(root)||!newFormatAllowed(root)||!archiveContext(root))return;
    const crossedHead=shell=>{
      const bar=shell?.firstChild;
      if(!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         !is(bar,'strike')||bar.attributes.length||bar.childNodes.length!==3||
         !bareName(bar.firstChild)||bar.firstChild.children.length||!abilityText(bar.firstChild.nextSibling,/^:$/)||
         !is(bar.lastChild,'strong.vitalité')||bar.lastChild.children.length)return;
      return bar.lastChild;
    };
    for(const box of boxes){
      const item=box.parentElement,frame=item.parentElement,heading=step(item,'previousSibling'),effect=step(item);
      if(!is(frame,'div')||frame.parentElement!==root||!active(frame)||frame.closest('.notice,.titre,.titre2')||
         !abilityHeading(heading)||!visibleMarker(heading,root)||!is(effect,liSelector)||displayHidden(effect)||
         item.firstChild!==box||item.attributes.length!==1||!line(box.nextSibling)||concealed(box,root)||
         !is(box.firstElementChild,'dt')||!box.querySelector(':scope > dd > .spoiler_content')||
         rawOpening.test(item.textContent)||unsafe([item]))continue;
      const owner=Array.from(frame.children).map(crossedHead).find(hp=>hp&&ko(hp.textContent)&&
        step(legacyTriplet(hp,true)?.last)===heading);
      const shell=step(box),ally=crossedHead(shell);
      if(!owner||!ally||!is(ally.previousElementSibling,'strong.invocation')||
         !/^dé[-‐‑ ]?invoqué(?:e)?$/i.test(ally.textContent.trim()))continue;
      const tail=range(box.nextSibling,item.lastChild);
      if(tail.some(n=>n.nodeType===1&&(!is(n,'br,span,strong,div.combat-séparation,em')||
         n.matches(untouched)||n.querySelector(untouched)||concealed(n,root)||!readableChildren(n))))continue;
      // Le thème encadre parfois le DIV de commentaires. Seul un BR
      // reste une coupure, le commentaire fait partie des nœuds restaurés.
      const divider=item.querySelector('div.combat-séparation'),before=divider?.previousSibling;
      if(!divider||divider.parentElement!==item||divider.attributes.length!==1||divider.children.length||
         !versus(divider.textContent)||!line(before?.nodeType===8?before.previousSibling:before))continue;
      // Le récit reste entre le séparateur et le bandeau écrit.
      let team=step(divider);
      if(abilityText(team,/^[^<>:\n]{1,180}$/)&&line(team.previousSibling)&&line(team.nextSibling))team=step(team);
      const speed=step(team),next=step(speed),crossed=crossedHead(next),foe=crossed||step(next);
      if(!is(team,'em')||team.attributes.length||team.children.length||!/^vitesse (?:de |des |du |d['’])/i.test(team.textContent.trim())||
         !is(speed,'strong.vitesse')||speed.children.length||
         !abilityText(team.nextSibling,/^:$/)||team.nextSibling.nextSibling!==speed||!line(next?.previousSibling)||
         !is(foe,'strong.vitalité')||foe.children.length||!bareName(foe.previousElementSibling)||
         !(crossed?ko(foe.textContent):foe.previousElementSibling===next&&integer(foe.textContent)>0))continue;
      // Le bandeau peut reprendre le K.O de la première tête barrée.
      // Il reste hors des fiches et ne suffit jamais à déclarer une défaite.
      const teamKO=integer(speed.textContent)===null;
      if(teamKO&&(!crossed||speed.textContent.trim()!=='K.O'||foe.textContent.trim()!=='K.O'))continue;
      // Le lecteur normal valide les trois fiches, y compris les limites
      // de leurs effets. En cas de doute, rétablir aussitôt la liste.
      const undo=()=>item.append(...tail);
      let valid=false;
      try{
        item.after(...tail);
        const [carrier,helper,rival]=[owner,ally,foe].map(hp=>parse(hp,root));
        valid=[carrier,helper,rival].every(c=>c&&!c.partial&&c.fields.length===2&&
          c.fields.every(f=>integer(f.val.textContent)!==null))&&carrier.out&&carrier.last===item&&
          !helper.out&&helper.nodes[0]===shell&&step(helper.last)===divider&&
          (!teamKO||rival.out)&&rival.nodes[0]===next&&abilityHeading(rival.label)&&step(rival.label)===effect&&rival.nodes.includes(effect);
        if(valid)saveRepair(root,undo);
      }finally{if(!valid)undo()}
    }
  }

  // Dans une barre commune, un EM sans attribut peut envelopper
  // exactement la deuxième fiche à zéro. Exclure les récits en italique.
  function secondFallenActor(root,bar,separators){
    const em=bar.lastChild,shell=bar.parentElement;
    if(!is(em,'em')||em.attributes.length||!line(em.firstChild)||!is(shell,'span')||
       shell.attributes.length||shell.childNodes.length!==1||!is(bar,'strike')||
       !newFormatAllowed(bar)||!archiveContext(root)||publishedBefore2024(root)||
       rawOpening.test(bar.textContent)||concealed(em,root)||bar.querySelector(untouched+',[hidden],[inert],[aria-hidden]'))return;
    // Le thème applique cette taille aux descriptions dans les puces,
    // jamais aux libellés, aux valeurs ou aux enveloppes des fiches.
    for(const span of bar.querySelectorAll('[style]')){
      if(!is(span,'span')||span.attributes.length!==1||!is(span.parentElement,liSelector)||
         !/^font-size:\s*13px;\s*line-height:\s*normal;?$/i.test(span.getAttribute('style').trim())||concealed(span,root))return;
    }
    // Une italique ouverte sur la liste précédente peut encore entourer
    // toute la barre. Garder le séparateur et la fiche adverse dans le DIV.
    const parent=shell.parentElement;
    const outer=is(parent,'em')&&!parent.attributes.length&&line(shell.previousSibling)&&is(step(shell,'previousSibling'),'ul')?parent:shell;
    const frame=outer.parentElement;
    if(frame.parentElement!==root||!separators.some(n=>n.parentElement===frame&&versus(n.textContent)&&
       visibleMarker(n,root)&&range(n,outer).length&&Array.from(frame.querySelectorAll(vital)).some(hp=>
         hp.parentElement===frame&&legacyTriplet(hp)&&range(hp,n).length)))return;
    // Sur la seconde invocation, la ponctuation est dans la légende.
    // Les deux valeurs, y compris les mentions entre parenthèses, restent natives.
    function invocationEnd(name,hp){
      if(!is(name,'strong.invocation')||name.children.length||!abilityText(name.nextSibling,/^:$/)||
         name.nextSibling.nextSibling!==hp)return;
      let last=hp;
      for(const kind of ['vitesse','dégâts']){
        const label=last.nextSibling?.nextSibling,value=label?.nextSibling;
        if(!line(last.nextSibling)||!is(label,'span.bestiaire-champ')||label.children.length||
           trim(label.textContent)!==kind&&!(kind==='dégâts'&&key(label.textContent)==='dégât:')||
           !is(value,'strong')||stat(value)!==kind||value.children.length||!/^\d+(?:\(\d+☼\))?$/.test(value.textContent.trim()))return;
        last=value;
      }
      return last;
    }
    function complete(first,end){
      let name=first;
      while(neutralBreak(name))name=name.nextSibling;
      const hp=step(name);
      if(!bareName(name)||!is(hp,'strong.vitalité')||hp.children.length||hp.textContent.trim()!=='0')return false;
      const row=legacyTriplet(hp,true);
      const last=row?.name===name?row.last:!end&&invocationEnd(name,hp);
      if(!last)return false;
      const heading=step(last),list=abilityHeading(heading)?step(heading):heading;
      if(!is(list,'ul')||list.attributes.length||!list.querySelector(liSelector)||step(list)!==end||
         list.querySelector('ul,ol,li li,.vitalité,.bestiaire-champ,.combat-séparation,.bestiaire-séparation'))return false;
      const item=n=>is(n,liSelector)&&n.textContent.trim();
      const entry=n=>neutralBreak(n)||item(n);
      // L'italique sous UL ne contient que plusieurs puces authentiques.
      return Array.from(list.childNodes).every(n=>entry(n)||is(n,'em')&&!n.attributes.length&&
        Array.from(n.children).filter(item).length>=2&&Array.from(n.childNodes).every(entry));
    }
    if(complete(bar.firstChild,em)&&complete(em.firstChild,null))return em;
  }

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
