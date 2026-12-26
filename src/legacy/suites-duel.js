  // Un li non fermé peut se terminer au milieu du camp adverse. Ne le
  // couper qu'entre deux fiches vérifiables, à une opposition explicite.
  // Les statistiques, le séparateur et les puces gardent leurs nœuds.
  function repairOpponentTails(root){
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
