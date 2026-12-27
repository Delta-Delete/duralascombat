  // Entre PV et vitesse, le Mirage est une annotation du porteur. Ne pas
  // confondre son zéro barré avec une défaite du combattant.
  function numericMirage(label,root,hp){
    const value=label.nextSibling;
    if(value?.nodeType!==3||!/^\s*:\s*\d{1,4}\s*$/.test(value.data)||!line(value.nextSibling)||
       !archiveHas(root,'mirageTexte')||label.attributes.length!==1||concealed(label,root,true)||
       !is(hp.previousElementSibling,'strong.humain')||key(hp.previousElementSibling.textContent)!=='elijah')return;
    if(label.children.length){
      const box=label.firstChild,bar=box?.firstChild;
      if(!/^\s*:\s*0\s*$/.test(value.data)||label.childNodes.length!==1||!is(box,'span')||box.attributes.length||
         box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||bar.children.length)return;
    }
    const next=step(value),speed=step(next);
    if(!is(next,header)||trim(next.textContent)!=='vitesse'||stat(speed)!=='vitesse'||!visibleMarker(speed,root))return;
    for(let n=speed.nextSibling;n;n=n.nextSibling){
      if(is(n,'.combat-séparation,.titre,.vitalité'))break;
      const title=is(n,liSelector)?n.firstElementChild:n;
      if(is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage (artefact)'&&
         !title.closest(reservedZones)&&!concealed(title,root,true))return value;
    }
  }

  // Sur d’autres tours, l’image est une fiche sans vitesse ni dégâts.
  // La fin de son unique effet doit précéder précisément le changement de camp.
  const afterimageRows=new WeakMap();
  function repairAfterimage(root){
    if(!archiveHas(root,'imageRemanente')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame]))return;
    const names=Array.from(frame.children).filter(el=>is(el,'strong.bestiaire-nom')&&trim(el.textContent)==='image rémanente');
    if(names.length!==1)return;
    const name=names[0],hp=step(name),effect=step(hp);
    if(!visibleMarker(name,root)||name.children.length||stat(hp)!=='vitalité'||!visibleMarker(hp,root)||
       hp.children.length||!/^\d{1,4}$/.test(hp.textContent)||!line(hp.nextSibling))return;
    const item=is(effect,liSelector),title=item?effect.firstChild:effect?.nextSibling;
    if(!item&&!star(effect)||!is(title,'em')||title.children.length||trim(title.textContent)!=='mirage'||
       concealed(title,root,true)||title.closest(reservedZones))return;
    const text=title.nextSibling;
    if(text?.nodeType!==3||!/^\s*:\s*(?:prends|subit) les dégâts à la place d['’](?:ara|ehawee)\.\s*$/i.test(text.data)||
       (item?text!==effect.lastChild:!line(text.nextSibling)))return;
    const divider=step(item?effect:text);
    if(!is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||!visibleMarker(divider,root))return;
    const headerNode=root.ownerDocument.createElement('span'),colon=root.ownerDocument.createTextNode(' : ');
    headerNode.className='bestiaire-champ';headerNode.textContent='Capacités spéciales';
    if(!item)afterimageRows.set(headerNode,{label:headerNode,last:text,rows:[{parts:[title,text],unknown:true}]});
    saveRepair(root,()=>{afterimageRows.delete(headerNode);headerNode.remove();colon.remove()});
    effect.before(headerNode,colon);
  }
