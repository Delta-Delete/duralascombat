  // Certains messages omettent l’intitulé des pouvoirs et ferment la
  // dernière puce après les statistiques du combattant suivant. Seule
  // une seconde puce, extérieure à la première, confirme la reprise.
  function repairFighterTails(root){
    const heads=root.querySelectorAll('li.capacité_spéciale > strong.vitalité');
    if(!heads.length||publishedBefore2024(root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||rawOpening.test(frame.textContent))return;
    const gap=n=>line(n)&&!n.attributes.length;
    const plain=n=>is(n,liSelector)&&n.attributes.length===1&&simpleTitle(n.firstChild)&&
      !concealed(n,root,true)&&!unsafe([n])&&!n.querySelector(untouched+',ul,ol,li')&&readableChildren(n);
    const team=n=>is(n,'em')&&!n.attributes.length&&n.childNodes.length===2&&
      abilityText(n.firstChild,/^vitesse de l['’]équipe\s*:$/i)&&is(n.lastChild,'strong.vitesse')&&
      !n.lastChild.children.length&&integer(n.lastChild.textContent)!==null&&!concealed(n,root,true)&&readableChildren(n);
    // Garder les coupures avec le triplet et la description avec sa puce.
    function split(hp,begin){
      const item=hp.parentElement,next=step(item);
      if(!plain(item)||!plain(next)||!gap(begin?.previousSibling)||!gap(begin.previousSibling.previousSibling)||
         !gap(item.lastChild)||item.querySelectorAll(vital).length!==1||!range(begin,item.lastChild).length)return;
      while(gap(begin.previousSibling))begin=begin.previousSibling;
      const prefix=range(item.firstChild,begin).slice(0,-1);
      if(!prefix.some(n=>n.nodeType===3&&n.data.trim())||actorExample(prefix))return;
      return {item,next,hp,nodes:range(begin,item.lastChild)};
    }
    function apply(owner,plans,icon){
      // Chaque tableau garde l’ordre initial, y compris la place de l’icône.
      const undo=()=>{for(const p of plans)p.item.append(...p.nodes)};
      let valid=false;
      try{
        for(const p of plans)p.item.after(...p.nodes);
        if(icon)icon.previousSibling.before(icon);
        // Une seule coupure non confirmée annule l’ensemble des déplacements.
        let prior=parse(owner,root);
        for(const {item,next,hp} of plans){
          const actor=parse(hp,root);
          if(!prior||prior.partial||prior.last!==item||!prior.loose?.includes(item)||
             !actor||actor.partial||actor.loose?.[0]!==next||actor.fields.length!==2||
             !actor.fields.every(f=>integer(f.val.textContent)!==null))return;
          prior=actor;
        }
        saveRepair(root,undo);
        valid=true;
      }finally{if(!valid)undo()}
    }
    const proof=archiveProof(root);
    for(const hp of heads){
      const item=hp.parentElement;
      if(item.parentElement!==frame||!description(item.firstChild?.nextSibling))continue;
      let first=item;
      while(plain(step(first,'previousSibling')))first=step(first,'previousSibling');
      const damage=step(first,'previousSibling');
      if(!gap(first.previousSibling)||!is(damage,'strong.dégâts'))continue;
      const row=legacyTriplet(hp);
      if(!row||step(row.last)||integer(hp.textContent)===null||hp.children.length||row.name.children.length||
         !is(row.last,'strong.dégâts')||!gap(row.last.nextSibling))continue;
      const plan=split(hp,row.name);
      if(!plan)continue;
      const owner=Array.from(frame.children).find(n=>is(n,vital)&&legacyTriplet(n)?.last===damage);
      if(!owner)continue;
      // Sur la traque, le titre n’est pas numéroté. Il faut alors les
      // deux vitesses d’équipe de part et d’autre du séparateur.
      if(!proof){
        const bands=Array.from(frame.children).filter(team),divider=step(bands[1],'previousSibling');
        if(bands.length!==2||!is(divider,'div.bestiaire-séparation')||divider.attributes.length!==1||
           divider.childNodes.length||!visibleMarker(divider,root)||!range(bands[0],divider).length||
           !legacyTriplet(step(step(bands[0])))||step(bands[1])!==owner.previousElementSibling)continue;
      }
      apply(owner,[plan]);
    }
    // Une même italique peut contenir le porteur, son compagnon et
    // l’adversaire. La seconde puce englobe aussi la vitesse adverse.
    if(!proof||heads.length!==2)return;
    const [ally,foe]=heads,a=ally.parentElement,b=foe.parentElement,box=a.parentElement;
    if(!is(box,'em')||box.attributes.length||box.parentElement!==frame||b.parentElement!==box||
       !plain(a)||!plain(b)||key(a.firstChild.textContent)!=='machiavel'||key(b.firstChild.textContent)!=='deus irae')return;
    const owner=box.querySelector(':scope > strong.vitalité'),row=legacyTriplet(ally),label=step(row?.last);
    if(!owner||!legacyTriplet(owner)||!row||!abilityHeading(label)||step(label)||integer(ally.textContent)===null||
       !is(row.name,'strong.vampire')||!/^faust, majordome infernal$/i.test(row.name.textContent.trim())||
       !/compagnon\s*:\s*invoque\b/i.test(a.textContent))return;
    const divider=b.querySelector(':scope > div.combat-séparation'),band=step(divider),name=step(band),icon=name?.nextSibling;
    if(!divider||concealed(divider,root,true)||divider.attributes.length!==1||divider.children.length||!versus(divider.textContent)||!team(band)||
       !is(name,'strong.bestiaire-nom')||key(name.textContent)!=='spinosaure'||!is(icon,'i.icon.blessure')||
       icon.attributes.length!==2||icon.classList.length!==2||icon.childNodes.length||!is(foe,'strong.vitalité')||
       integer(foe.textContent)===null||foe.children.length||concealed(icon,root,true)||
       icon.title!=='Blessure en cas de défaite'||!abilityText(icon.nextSibling,/^:$/)||icon.nextSibling.nextSibling!==foe)return;
    const first=split(ally,row.name),second=split(foe,divider);
    if(first&&second)apply(owner,[first,second],icon);
  }

  // Un li non fermé peut se terminer au milieu du camp adverse. Ne le
  // couper qu'entre deux fiches vérifiables, à une opposition explicite.
  // Les statistiques, le séparateur et les puces gardent leurs nœuds.
  function repairOpponentTails(root){
    repairFighterTails(root);
    if(!root.querySelector('li > div.combat-séparation')||!archiveContext(root)||!archiveProof(root))return;
    const iconless=n=>n.attributes.length===1&&!n.children.length&&!displayHidden(n);
    const allowed=n=>n.nodeType===3||line(n)&&!n.attributes.length||
      is(n,'span[class],strong[class]')&&iconless(n)&&n.classList.length===1&&!n.matches(reservedZones)||
      is(n,'font[color]')&&n.attributes.length===1&&!displayHidden(n)&&
        !/[^0-9a-z#]/i.test(n.getAttribute('color'))&&Array.from(n.querySelectorAll('*')).every(v=>is(v,'span,s,strike,del')&&!v.attributes.length);
    // Chaque fiche doit avoir précisément ses trois valeurs dans cet ordre.
    // Les modificateurs restent attachés à leur valeur par le lecteur courant.
    function triplet(name){
      if(!bareName(name)||!line(name.previousSibling)||name.nextSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(name.nextSibling.data))return;
      const hp=name.nextSibling.nextSibling;
      if(stat(hp)!=='vitalité'||integer(hp.textContent)===null)return;
      let end=readField(hp,null,'vitalité').end;
      const aura=step(end);
      if(stat(aura)==='aura'&&!range(end,aura).some(line))end=readField(aura,null,'aura').end;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||!line(label.previousSibling)||
           stat(value)!==field||integer(value.textContent)===null||value.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(value.previousSibling.data)||
           label.nextSibling!==value.previousSibling)return;
        end=readField(value,label,field).end;
      }
      if(!range(name,end).every(allowed))return;
      return {hp,end};
    }
    function pack(last){
      const box=Array.from(last.children).find(n=>is(n,'dl.codebox.spoiler')&&
        /^partitions?\b/i.test(n.firstElementChild?.textContent.trim()||''));
      if(!box||last.closest(reservedZones)||displayHidden(box)||unsafe([last])||box.children.length!==2||
         !is(box.firstElementChild,'dt')||!is(box.lastElementChild,'dd')||!line(box.nextSibling))return;
      const heads=[];
      let member=step(box);
      while(member&&heads.length<40){
        const row=triplet(member);if(!row)return;
        heads.push(row.hp);member=step(row.end);
      }
      const nodes=range(box.nextSibling,last.lastChild);
      if(!member&&heads.length>=2&&nodes.every(allowed))return {item:last,nodes,heads};
    }
    for(const sep of root.querySelectorAll('li > div.combat-séparation')){
      const item=sep.parentElement,parent=item.parentElement,first=step(item);
      if(!is(item,liSelector)||item.attributes.length!==1||!is(parent,'div')||!active(parent)||parent.closest('li,ul,ol')||
         !is(first,liSelector)||!is(step(item,'previousSibling'),liSelector)||!newFormatAllowed(item)||
         !line(sep.previousSibling)||!iconless(sep)||!versus(sep.textContent)||unsafe([item])||
         item.closest(reservedZones)||item.querySelector(reservedZones)||displayHidden(first)||
         range(item.firstChild,sep).some(n=>is(n,vital)||n.querySelector?.(vital))||
         !range(item.firstChild,sep).slice(0,-1).some(n=>n.textContent.trim())||
         !Array.from(parent.children).some(n=>is(n,vital)&&active(n)&&n.compareDocumentPosition(item)&4&&legacyTriplet(n)))continue;
      let name=step(sep),team;
      if(is(name,'em,i')&&!name.attributes.length&&!name.children.length&&trim(name.textContent)==='vitesse de la meute'){
        const speed=step(name);
        if(!is(speed,fast)||!iconless(speed)||displayHidden(name)||range(name,speed).some(line)||
           integer(speed.textContent)===null&&key(speed.textContent)!=='auto')continue;
        team=name;name=step(speed);
      }
      const row=triplet(name);
      if(!row)continue;
      const title=step(row.end);
      if(title&&(!abilityHeading(title)||step(title)))continue;
      let begin=sep;
      while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
      const nodes=range(begin,item.lastChild);
      if(!nodes.every(n=>n===sep||n===team||allowed(n)))continue;
      const plans=[{item,nodes,heads:[row.hp]}];
      if(team){
        let last=first;
        while(is(step(last),liSelector))last=step(last);
        const summons=pack(last);
        if(!summons)continue;
        plans.push(summons);
      }
      // Valider également chaque fiche après séparation. Au moindre doute
      // restaurer les deux puces avant de reprendre le parcours normal.
      const undo=()=>{for(const p of plans)p.item.append(...p.nodes)};
      let valid=false;
      try{
        for(const p of plans)p.item.after(...p.nodes);
        valid=plans.every(p=>p.heads.every(hp=>{
          const card=parse(hp,root);
          return card&&!card.partial&&card.fields.some(f=>f.kind==='vitesse')&&card.fields.some(f=>f.kind==='dégâts');
        }));
        if(valid)saveRepair(root,undo);
      }finally{if(!valid)undo()}
    }
  }
