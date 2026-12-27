  // Seul le double attesté avant la conversion peut garder la classe
  // humain de son porteur tout en étant lu comme une protection.
  const humanMirrors=new WeakSet();
  function prepareHumanMirror(root,frame,extras,owner,format){
    if(publishedBefore2024(root)||extras.some(e=>e.className!=='stat-bonus'||step(e.previousElementSibling)!==e))return;
    const desert=format==='mirageDesert',crabs=format==='mirageCrabes';
    const title=desert?frame.querySelector(':scope > div.titre'):frame.firstElementChild;
    // Deux titres de manche sont répétés. Seule la rayure du zéro atteste la défaite.
    const heading=desert?/^aventuriers contre groupe de zombie \[t[12]\]$/:
      crabs?/^gealbhan contre la famille des crabes géants(?: \[t[2-6]\])?$/:/^gealbhan contre pitiponk(?: \[t2\])?$/;
    const damage=step(step(extras[1])),label=step(damage),list=step(label);
    if(!is(title,'div.titre')||!visibleMarker(title,root)||!heading.test(key(title.textContent))||
       !is(owner,'strong.humain')||!visibleMarker(owner,root)||stat(damage)!=='dégâts'||!visibleMarker(damage,root)||
       !abilityHeading(label)||!visibleMarker(label,root)||!is(list,'ul')||list.attributes.length||displayHidden(list)||
       !Array.from(list.children).some(n=>is(n,liSelector)&&mirageAbility(n)&&!concealed(n,root,true)))return;
    const outer=step(list),mirror=sandMirrorParts(root,outer,true);
    if(!mirror||!is(mirror.sep,'div.combat-séparation')||mirror.crossed&&format==='pitiponk')return;
    const text=step(mirror.sep);
    if(text?.nodeType!==3)return;
    let foe,expected;
    if(desert){
      // La vitesse est publiée dans un élément séparé. Le premier
      // Zombie peut déjà être barré, indépendamment de l'état du Mirage.
      const speed=step(text);
      if(!/^vitesse de groupe de zombie\s*:$/.test(key(text.data))||!is(speed,'strong.vitesse')||
         !visibleMarker(speed,root)||!/^\d+$/.test(speed.textContent)||!line(speed.nextSibling))return;
      foe=step(speed);expected='zombie 1';
    }else if(crabs){
      // Les vitesses sont des textes du juge, y compris le zéro du dernier tour.
      const lead=step(owner,'previousSibling');
      if(frame.querySelector(reservedZones)||rawOpening.test(frame.textContent)||title.children.length||
         lead?.nodeType!==3||!/^vitesse de gealbhan\s*:\s*\d+$/.test(key(lead.data))||!line(lead.nextSibling)||
         mirror.sep.children.length||key(mirror.sep.textContent)!=='contre'||
         !/^vitesse des crabes géants\s*:\s*\d+$/.test(key(text.data))||!line(text.nextSibling))return;
      foe=step(text);expected='crabe géant';
    }else{
      if(!/^vitesse de pitiponk\s*:\s*\d+$/.test(key(text.data)))return;
      foe=step(text);expected='pitiponk';
    }
    if((desert||crabs)&&is(foe,'span')&&is(foe.firstChild,'strike'))foe=foe.firstChild.firstChild;
    if(!is(foe,'strong.bestiaire-nom')||key(foe.textContent)!==expected||
       !visibleMarker(foe,root)||!legacyTriplet(step(foe),desert||crabs))return;
    // Sans numéro de manche, le nom collectif du titre ne correspond pas
    // à la fiche du premier crabe. Le titre confirmé valide le second bandeau.
    if(crabs){
      questTitles.add(title);
      saveRepair(root,()=>questTitles.delete(title));
    }
    rememberChildren(root,frame);
    for(const n of extras)n.remove();
    humanMirrors.add(outer);
    saveRepair(root,()=>humanMirrors.delete(outer));
  }

  // La fin du quatrième pouvoir de Ma’ui contient parfois le butin et
  // toutes les invocations. Garder la première partie dans la liste.
  function repairTroupe(root){
    const lion=exactTurn(root,'saltimbanquesLion');
    const mirror=['pitiponk','mirageDesert','mirageCrabes'].find(rule=>exactTurn(root,rule));
    if(!lion&&!mirror&&!exactTurn(root,'saltimbanques')||!newFormatAllowed(root))return;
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
      if(mirror)return prepareHumanMirror(root,frame,extras,hp.previousElementSibling,mirror);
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

  function sandMirrorParts(root,outer,human){
    const bar=outer?.firstChild;
    // Chez les crabes, le retour terminal fait partie de la rayure. Garder
    // ses quatre nœuds ensemble pour la restauration, sans ouvrir les autres formes.
    const crabs=human&&archiveHas(root,'mirageCrabes');
    const crossed=is(outer,'span')&&!outer.attributes.length&&outer.childNodes.length===1&&is(bar,'strike')&&
      !bar.attributes.length&&(crabs?bar.childNodes.length===4&&line(bar.lastChild)&&!bar.lastChild.attributes.length:
        bar.childNodes.length===3);
    const name=crossed?bar.firstChild:outer,hp=name?.nextSibling?.nextSibling;
    if(!is(name,human?'strong.humain':'strong.invocation')||name.children.length||key(name.textContent)!=='mirage de gealbhan'||
       !/^\s*:\s*$/.test(name.nextSibling?.data||'')||!is(hp,'strong.vitalité')||hp.children.length||
       displayHidden(name)||displayHidden(hp)||unsafe([outer]))return;
    const end=crossed?outer:hp,sep=step(end);
    if(human){
      if(name.className!=='humain'||name.attributes.length!==1||!visibleMarker(name,root)||
         hp.className!=='vitalité'||hp.attributes.length!==1||!visibleMarker(hp,root)||!line(end.nextSibling)||
         !(crossed?hp.textContent==='0':/^[1-9]\d*$/.test(hp.textContent)))return;
    }else if(!(crossed?hp.textContent==='K.O':/^\d+$/.test(hp.textContent)))return;
    const centered=is(sep,'div[align="center"]')&&sep.childNodes.length===1&&is(sep.firstChild,'div.titre2');
    if(!(centered||is(sep,'div.combat-séparation'))||!visibleMarker(sep,root)||!versus(sep.textContent))return;
    return {name,hp,sep,crossed,bar};
  }
  function sandMirror(card){
    const root=card.closest('.postbody'),outer=step(card),human=humanMirrors.has(outer);
    if(!human&&!exactTurn(root,'saltimbanques',true))return false;
    const mirror=sandMirrorParts(root,outer,human);
    if(!mirror)return false;
    const {name,hp,crossed,bar}=mirror;
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed,health:{kind:'vitalité',val:hp,after:[]},
      fields:[],parents:crossed?[outer,bar]:[],nodes:crossed?[outer]:range(name,hp),none:true});
    return true;
  }
