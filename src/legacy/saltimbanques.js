  // Seul le double attesté avant la conversion peut garder la classe
  // humain de son porteur tout en étant lu comme une protection.
  const pitiponkMirrors=new WeakSet();
  function preparePitiponk(root,frame,extras,owner){
    if(publishedBefore2024(root)||extras.some(e=>e.className!=='stat-bonus'||step(e.previousElementSibling)!==e))return;
    const title=frame.firstElementChild;
    const damage=step(step(extras[1])),label=step(damage),list=step(label);
    if(!is(title,'div.titre')||!visibleMarker(title,root)||!/^gealbhan contre pitiponk(?: \[t2\])?$/.test(key(title.textContent))||
       !is(owner,'strong.humain')||!visibleMarker(owner,root)||stat(damage)!=='dégâts'||!visibleMarker(damage,root)||
       !abilityHeading(label)||!visibleMarker(label,root)||!is(list,'ul')||list.attributes.length||displayHidden(list)||
       !Array.from(list.children).some(n=>is(n,liSelector)&&mirageAbility(n)&&!concealed(n,root,true)))return;
    const name=step(list),hp=step(name),sep=step(hp),text=step(sep),foe=step(text);
    if(!is(name,'strong.humain')||name.className!=='humain'||name.attributes.length!==1||name.children.length||
       key(name.textContent)!=='mirage de gealbhan'||!visibleMarker(name,root)||
       !/^\s*:\s*$/.test(name.nextSibling?.data||'')||name.nextSibling.nextSibling!==hp||
       !is(hp,'strong.vitalité')||hp.children.length||!visibleMarker(hp,root)||!/^[1-9]\d*$/.test(hp.textContent)||
       !line(hp.nextSibling)||!is(sep,'div.combat-séparation')||!versus(sep.textContent)||!visibleMarker(sep,root)||
       text?.nodeType!==3||!/^vitesse de pitiponk\s*:\s*\d+$/.test(key(text.data))||
       !is(foe,'strong.bestiaire-nom')||key(foe.textContent)!=='pitiponk'||!visibleMarker(foe,root)||
       !legacyTriplet(step(foe)))return;
    rememberChildren(root,frame);
    for(const n of extras)n.remove();
    pitiponkMirrors.add(name);
    saveRepair(root,()=>pitiponkMirrors.delete(name));
  }

  // La fin du quatrième pouvoir de Ma’ui contient parfois le butin et
  // toutes les invocations. Garder la première partie dans la liste.
  function repairTroupe(root){
    const lion=exactTurn(root,'saltimbanquesLion'),pitiponk=exactTurn(root,'pitiponk');
    if(!lion&&!pitiponk&&!exactTurn(root,'saltimbanques')||!newFormatAllowed(root))return;
    let frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector('blockquote,code,pre,form'))return;
    const extras=lion?[]:Array.from(frame.children).filter(e=>is(e,'strong.stat-bonus'));
    if(lion){
      // Les italiques englobent aussi des alliés. Descendre la branche
      // finale sans retirer les enveloppes ni déplacer les autres fiches.
      if(rawOpening.test(frame.textContent))return;
      while(is(frame.lastElementChild,'em')&&!frame.lastElementChild.attributes.length&&!step(frame.lastElementChild))
        frame=frame.lastElementChild;
    }else{
      if(extras.length!==2||extras.some(e=>e.childNodes.length||e.attributes.length!==1||!line(e.nextSibling)))return;
      const hp=extras[0].previousElementSibling,speed=extras[1].previousElementSibling;
      if(stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||key(hp.previousElementSibling?.textContent||'')!=='gealbhan'||
         !visibleMarker(hp,root)||!visibleMarker(speed,root)||step(step(extras[0]))!==speed)return;
      if(pitiponk)return preparePitiponk(root,frame,extras,hp.previousElementSibling);
    }
    const actors=Array.from(frame.children).filter(e=>is(e,'strong.abyssal'));
    const boss=lion?actors.at(-1):actors[0];
    if(!boss||!visibleMarker(boss,root)||key(boss.textContent)!=="ma'ui - l'arlequine maudite")return;
    const list=frame.lastElementChild;
    if(!is(list,'ul')||list.attributes.length||concealed(list,root,true)||list.querySelector('blockquote,code,pre,form')||
       ![4,5].includes(list.children.length)||!(boss.compareDocumentPosition(list)&4))return;
    const trap=list.children[3],head=list.querySelector(header),box=head?.parentElement;
    if(!is(trap,liSelector)||trap.querySelector(reservedZones)||!box||box.closest(reservedZones)||!/^piège\s*:/i.test(trap.textContent.trim())||
       !is(head,header)||trim(head.textContent)!=='butin'||head.children.length||!line(head.previousSibling)||
       !/^\s*:\s*1 fiole d['’]eau élémentaire /i.test(head.nextSibling?.data||'')||concealed(head,root,true))return;
    let owner=box;
    while(is(owner,'em')&&!owner.attributes.length&&owner===owner.parentElement.lastElementChild){
      if(lion&&step(owner))return;
      owner=owner.parentElement;
    }
    if(owner!==trap&&owner!==list||owner===list&&list.children.length!==5)return;
    const tail=range(head,box.lastChild);
    if(!tail.length||tail.some(n=>n.nodeType===1&&!is(n,'span,strong,br')))return;
    if(lion){
      if(owner!==trap||trap!==list.lastElementChild||!lionLoot(root,boss,list,head,tail))return;
    }else{
      const names=Array.from(box.querySelectorAll('strong.invocation'));
      if(![1,3,6].includes(names.length)||box.querySelectorAll(vital).length!==names.length||
         names.some((n,i)=>key(n.textContent)!=='chagrin sournois '+(i+1)||n.children.length||
           stat(step(n))!=='vitalité'||!/^(?:100|K\.O)$/.test(step(n).textContent.trim())))return;
    }
    rememberChildren(root,frame,box);
    for(const n of extras)n.remove();
    list.after(...tail);
  }

  // Le Lion est aussi cité dans la Télépathie. Seules les deux fiches
  // successives après le Butin sont des combattants, jamais les decks.
  function lionLoot(root,boss,list,head,tail){
    const sep=step(boss,'previousSibling'),row=legacyTriplet(step(boss)),label=step(row?.last);
    if(!is(sep,'div[align="center"]')||sep.childNodes.length!==1||!is(sep.firstChild,'div.titre2')||
       !versus(sep.textContent)||!visibleMarker(sep,root)||!abilityHeading(label)||!visibleMarker(label,root)||step(label)!==list||step(list)||
       !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&!concealed(n,root,true))||
       list.querySelectorAll(vital).length!==2||!line(head.nextSibling.nextSibling)||
       tail.some(n=>n.nodeType===1&&(n.children.length||n.attributes.length!==(line(n)?0:1)||concealed(n,root,true))))return false;
    let name=step(head.nextSibling);
    for(const [selector,identity] of [['strong.bestiaire','lion géant'],['strong.invocation','chagrin sournois 1']]){
      if(!is(name,selector)||key(name.textContent)!==identity||!line(name.previousSibling))return false;
      const actor=legacyTriplet(step(name)),heading=step(actor?.last),empty=step(heading);
      if(!abilityHeading(heading)||empty?.nodeType!==3||!marker(empty.data))return false;
      name=step(empty);
    }
    return !name;
  }

  function sandMirror(card){
    const root=card.closest('.postbody');
    const outer=step(card),bar=outer?.firstChild;
    const pitiponk=pitiponkMirrors.has(outer);
    if(!pitiponk&&!exactTurn(root,'saltimbanques',true))return false;
    const crossed=is(outer,'span')&&!outer.attributes.length&&outer.childNodes.length===1&&is(bar,'strike')&&
      !bar.attributes.length&&bar.childNodes.length===3;
    const name=crossed?bar.firstChild:outer,hp=name?.nextSibling?.nextSibling;
    if(!is(name,pitiponk?'strong.humain':'strong.invocation')||name.children.length||key(name.textContent)!=='mirage de gealbhan'||
       !/^\s*:\s*$/.test(name.nextSibling?.data||'')||!is(hp,'strong.vitalité')||hp.children.length||
       !(crossed?hp.textContent==='K.O':/^\d+$/.test(hp.textContent))||
       displayHidden(name)||displayHidden(hp)||unsafe([outer]))return false;
    const sep=step(crossed?outer:hp);
    const centered=is(sep,'div[align="center"]')&&sep.childNodes.length===1&&is(sep.firstChild,'div.titre2');
    if(!(centered||is(sep,'div.combat-séparation'))||!visibleMarker(sep,root)||!versus(sep.textContent))return false;
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed,health:{kind:'vitalité',val:hp,after:[]},
      fields:[],parents:crossed?[outer,bar]:[],nodes:crossed?[outer]:range(name,hp),none:true});
    return true;
  }
