  const questTitles=new WeakSet();
  function repairQuests(root){
    // L'Aura a parfois reçu la classe de Vitesse. Il faut une seconde ligne
    // Vitesse et des Dégâts distincts, dans une véritable fiche de combat.
    for(const aura of root.querySelectorAll('strong.vitesse')){
      const label=step(aura,'previousSibling');
      if(!is(label,header)||trim(label.textContent)!=='aura'||!active(aura)||aura.closest('li,ol,ul')||
         aura.className!=='vitesse'||aura.children.length||!/^\d[\d\s]*(?:\([\d\s+−-]+\))?$/.test(aura.textContent.trim()))continue;
      const hp=step(label,'previousSibling'),speed=step(aura),v=step(speed),damage=step(v),d=step(damage);
      if(!is(hp,vital)||!bareName(step(hp,'previousSibling'))||
         !is(speed,header)||trim(speed.textContent)!=='vitesse'||stat(v)!=='vitesse'||
         !is(damage,header)||trim(damage.textContent)!=='dégâts'||stat(d)!=='dégâts'||
         ![hp,label,speed,v,damage,d].every(active)||unsafe(range(hp,d)))continue;
      if(!Array.from(hp.parentElement.children).some(n=>is(n,'div.titre')&&active(n)&&
         combatTitle.test(n.textContent)&&range(n,hp).length))continue;
      saveRepair(root,()=>{aura.className='vitesse'});
      aura.className='aura';
    }
    for(const title of root.querySelectorAll('div.titre')){
      if(!active(title)||title.closest('li,ol,ul')||title.textContent.length>180||unsafe([title])||
         !/^\[quête\]\s*\S/.test(key(title.textContent))||/\bbestiaire\b/i.test(title.textContent))continue;
      const block=title.parentElement;
      // Des balises em non fermées entourent parfois le séparateur et ses fiches.
      function inBlock(n){
        let parent=n.parentElement;
        while(parent!==block&&is(parent,'em')&&!parent.attributes.length)parent=parent.parentElement;
        return parent===block;
      }
      const seq=Array.from(block.querySelectorAll('div.titre,div.bestiaire-séparation,em,i,'+vital+','+header))
        .filter(n=>active(n)&&!n.closest('li,ul,ol'));
      const start=seq.indexOf(title),next=seq.findIndex((n,i)=>i>start&&is(n,'div.titre'));
      const section=seq.slice(start+1,next<0?undefined:next);
      const split=section.findIndex(n=>is(n,'div.bestiaire-séparation')&&inBlock(n)&&
         simpleRule(n)&&key(n.textContent)==='versus');
      if(split<0)continue;
      const left=section.slice(0,split),right=section.slice(split+1);
      const team=left.findIndex(n=>is(n,'em,i')&&inBlock(n)&&n.children.length===1&&
        n.firstChild?.nodeType===3&&official.test(trim(n.firstChild.data))&&stat(n.firstElementChild)==='vitesse'&&
        integer(n.firstElementChild.textContent)!==null&&active(n.firstElementChild));
      const enemy=right.findIndex(n=>is(n,header)&&inBlock(n)&&n.firstChild?.nodeType===3&&
        trim(n.firstChild.data)==='vitesse des créatures');
      if(team<0||enemy<0)continue;
      const nameHp=n=>is(n,vital)&&bareName(step(n,'previousSibling'))&&
        is(step(n),header)&&trim(step(n).textContent)==='vitesse'&&stat(step(step(n)))==='vitesse';
      if(!left.slice(team+1).some(nameHp)||!right.slice(enemy+1).some(nameHp))continue;
      const field=right[enemy],value=field.firstElementChild||step(field);
      if(stat(value)!=='vitesse'||!active(value)||integer(value.textContent)===null||!line(value.nextSibling))continue;
      // Sur certains tours le span de l'intitulé contient tout le camp adverse.
      if(field.contains(value)){
        if(field.firstChild.nextSibling!==value||!field.querySelector(vital)||unsafe([field]))continue;
        const tail=Array.from(field.childNodes).slice(1);
        saveRepair(root,()=>field.append(...tail));
        field.after(...tail);
      }
      questTitles.add(title);
      saveRepair(root,()=>questTitles.delete(title));
      // Capacité volée isolée hors liste. Conserver le barré, le libellé et
      // l'annotation d'origine, y compris si le combattant est lui-même barré.
      for(const label of right){
        if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
           stat(step(label,'previousSibling'))!=='dégâts')continue;
        const shell=step(label),bar=shell?.firstElementChild,tag=step(shell);
        if(!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
           !is(bar,'strike')||bar.children.length!==1||!is(bar.firstChild,'i,em')||bar.firstChild.children.length||
           !is(tag,'font')||tag.children.length||key(tag.textContent)!=='volée'||!active(tag)||!active(shell)||
           !active(bar)||!active(bar.firstChild)||tag.nextSibling&&!line(tag.nextSibling))continue;
        const nodes=range(shell,tag);
        if(unsafe(nodes)||nodes.slice(1,-1).some(n=>n.nodeType!==3||n.data.trim()))continue;
        const list=root.ownerDocument.createElement('ul'),item=root.ownerDocument.createElement('li');
        item.className='capacité_spéciale volée';
        list.append(item);
        shell.before(list);
        saveRepair(root,()=>list.replaceWith(...nodes));
        item.append(...nodes);
      }
    }
  }
