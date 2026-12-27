  // La liste du porteur peut se terminer après l’image. La simple présence
  // de PV dans une puce ne suffit pas pour découper une liste d’effets.
  function freeNamedMirage(root,name){
    const list=name.parentElement,frame=list.parentElement,caption=step(list,'previousSibling');
    if(list.attributes.length||!is(frame,'div')||frame.attributes.length||frame.parentElement!==root||
       !abilityHeading(caption)||!visibleMarker(caption,root)||!newFormatAllowed(list)||publishedBefore2024(root)||
       !archiveContext(root)||unsafe([list])||displayHidden(list)||rawOpening.test(list.textContent)||
       list.querySelector('li li,ul,ol,[style],[hidden],[inert],[aria-hidden],'+untouched))return;
    const damage=step(caption,'previousSibling');
    if(!is(damage,'strong.dégâts'))return;
    let hp=damage.previousElementSibling;
    while(hp&&!is(hp,vital))hp=hp.previousElementSibling;
    const owner=legacyTriplet(hp);
    if(owner?.last!==damage||!visibleMarker(owner.name,root)||name.children.length||name.classList.length!==1||
       name.attributes.length!==1||!visibleMarker(name,root)||!line(name.previousSibling)||
       mirageOwner(name)!==key(owner.name.textContent))return;
    const before=range(list.firstChild,name).slice(0,-1);
    if(!before.some(n=>is(n,liSelector)&&mirageAbility(n))||actorExample(before)||
       !before.every(n=>neutralBreak(n)||is(n,liSelector)&&n.attributes.length===1&&n.textContent.trim()&&
         !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation')))return;
    const colon=name.nextSibling,value=colon?.nextSibling,lineItem=step(value);
    if(!abilityText(colon,/^:$/)||!is(value,'strong.vitalité')||value.children.length||
       value.attributes.length!==1||value.classList.length!==1||!visibleMarker(value,root)||
       !/^[1-9]\d{0,7}$/.test(value.textContent.trim())||!line(value.nextSibling)||
       !strictMirageLine(lineItem)||!range(value,lineItem).slice(1,-1).every(neutralBreak))return;
    const after=step(lineItem),sep=after||step(list);
    if(sep){
      const rival=step(sep);
      if(!mirageDivider(sep,root)||!visibleMarker(rival,root)||!legacyTriplet(step(rival)))return;
    }else if(!lastMirageLine(list,root))return;
    let start=name;
    while(neutralBreak(start.previousSibling))start=start.previousSibling;
    const nodes=range(start,list.lastChild);
    saveRepair(root,()=>list.append(...nodes));
    list.after(...nodes);
  }
  // La protection est une fiche auxiliaire distincte, sans propriétaire
  // supposé. Ne jamais associer sa ligne de dégâts au combattant suivant.
  function freeIllusion(root){
    for(const name of root.querySelectorAll('ul > strong.invocation'))freeNamedMirage(root,name);
    if(!root.querySelector('li > div.combat-séparation')||!archiveContext(root)||!archiveProof(root)||!newFormatAllowed(root))return;
    for(const hp of root.querySelectorAll('strong.bestiaire-nom + strong.vitalité')){
      const name=hp.previousElementSibling,holder=name.parentElement,label=step(hp);
      if(name.textContent.trim()!=='Mirage'||name.children.length||hp.children.length||integer(hp.textContent)===null||
         !/^\s*:\s*$/.test(hp.previousSibling?.data||'')||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
         step(label)||!line(label.previousSibling)||[hp,name,label].some(n=>concealed(n,root,true)||unsafe([n]))||
         holder.closest(reservedZones)||unsafe([holder]))continue;
      const knocked=is(holder,strike)&&!holder.attributes.length&&holder.firstChild===name&&hp.textContent.trim()==='0';
      const box=knocked?holder.parentElement:holder,fx=step(holder),sep=fx?.querySelector?.(':scope > div.combat-séparation');
      if(!is(box.parentElement,'div')||!is(fx,liSelector)||!sep||!versus(sep.textContent)||!readableChildren(fx)||concealed(fx,root,true)||
         !/^Mirage\s*:\s*Subit les dégâts à la place d(?:e |['’])/i.test(fx.textContent.trim())||
         !is(step(box,'previousSibling'),liSelector)||!active(box.parentElement)||box.parentElement.closest('li,ul,ol')||
         !range(name,holder.lastChild).every(n=>[name,hp,label].includes(n)||blank(n)||line(n)))continue;
      if(knocked){
        if(!is(box,'span')||box.attributes.length||box.firstChild!==holder||!is(fx.firstChild,strike)||
           !Array.from(box.childNodes).every(n=>n===holder||line(n)||blank(n)||is(n,liSelector)))continue;
        rememberChildren(root,box.parentElement,box,holder);
        box.replaceWith(...holder.childNodes,...Array.from(box.childNodes).slice(1));
      }else if(is(holder,liSelector)&&line(name.previousSibling)&&mirageAbility(holder)){
        const nodes=range(name,holder.lastChild);
        saveRepair(root,()=>holder.append(...nodes));holder.after(...nodes);
      }
    }
  }
  function isolatedMirages(root){
    if(!archiveContext(root,true)||!newFormatAllowed(root)||!root.querySelector('[data-fdc]'))return;
    for(const name of root.querySelectorAll('strong.bestiaire-nom')){
      if(!active(name)||!visibleMarker(name,root)||name.closest('li,ol,ul')||name.children.length||key(name.textContent)!=='mirage')continue;
      const hp=step(name),bar=name.parentElement,dead=is(bar,strike),shell=dead?bar.parentElement:null;
      if(name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(hp,vital)||hp.children.length||!visibleMarker(hp,root)||integer(hp.textContent)===null||
         dead&&(bar.attributes.length||bar.childNodes.length!==3||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||hp.textContent.trim()!=='0'))continue;
      let first=dead?shell:name,last=dead?shell:hp,next=step(last),label,loose;
      if(!dead&&is(next,header)&&trim(next.textContent)==='capacités spéciales'&&visibleMarker(next,root)){
        const item=step(next);
        if(!is(item,liSelector)||concealed(item,root,true)||unsafe([item])||!readableChildren(item)||item.querySelector('.vitalité,.combat-séparation,li,ul,ol')||
           !/^Mirage\s*:\s*Subit les dégâts à la place d(?:e |['’])[^:]{1,90}\.?$/i.test(item.textContent.trim()))continue;
        label=next;last=item;loose=[item];next=step(item);
      }
      // En fin de message, exiger une ligne de PV positifs déjà reconnue
      // par readProtections sur le porteur qui la précède immédiatement.
      const terminal=!next;
      if(terminal){
        if(dead||loose||!integer(hp.textContent)||!effect(name)||!effect(hp))continue;
        if(bar!==root){
          const end=step(bar);
          if(!is(bar,'div')||bar.attributes.length||bar.parentElement!==root||
             end&&(!is(end,'div.clear')||end.childNodes.length||step(end)))continue;
        }
      }else if(!is(next,'.combat-séparation,[data-fdc]')||(!originals.has(next)&&!(visibleMarker(next,root)&&versus(next.textContent))))continue;
      let prev=step(first,'previousSibling');
      // Italique resté ouvert entre un effet de protection et son camp.
      if(!prev&&is(first.parentElement,'em')&&!first.parentElement.attributes.length)prev=step(first.parentElement,'previousSibling');
      if(!is(prev,'[data-fdc]')||!originals.has(prev)||!line(first.previousSibling)&&!loose)continue;
      if(!loose){
        // Un compagnon peut s'intercaler dans le même camp. Ne remonter
        // que les fiches contiguës, jamais une opposition ou un bandeau.
        let found=false,actor=prev;
        while(is(actor,'[data-fdc]')&&originals.has(actor)){
          if(Array.from(actor.querySelectorAll('li')).some(li=>!li.closest(reservedZones)&&!displayHidden(li)&&readableChildren(li)&&
             (!terminal||mirageAbility(li))&&/^Mirage\s*:\s*Crée une image rémanente/i.test(li.textContent.trim()))){found=true;break}
          if(terminal)break;
          const before=step(actor,'previousSibling');
          actor=!before&&is(actor.parentElement,'em')&&!actor.parentElement.attributes.length?
            step(actor.parentElement,'previousSibling'):before;
        }
        if(!found)continue;
      }
      const nodes=range(first,last);
      if(!nodes.length||unsafe(nodes))continue;
      build({name,nodes,parents:dead?[shell,bar]:[],health:{kind:'vitalité',val:hp,after:[]},fields:[],auxiliary:true,
        noPortrait:true,healthOnly:true,out:hp.textContent.trim()==='0',label,loose,none:!loose});
    }
  }
