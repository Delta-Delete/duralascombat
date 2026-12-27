  // La traque sépare le nom et les trois statistiques en deux rayures.
  // Le Renfort reste actif. Seul le récit du deuxième tour prouve la mort.
  function sharkArchive(hp,root,bar){
    const name=bar.previousSibling,box=name?.firstChild,mark=box?.firstChild;
    const frame=bar.parentElement,title=frame.querySelector('.titre');
    if(!is(frame,'div')||!exactTurn(root,'requinBarre',true)||!newFormatAllowed(hp)||publishedBefore2024(root)||
       frame.parentElement!==root||!is(title,'div.titre')||title.parentElement!==frame||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(title,root)||title.children.length||
       !/^Homme-requin contre Constantïn T[2-5]$/.test(title.textContent.trim())||
       !is(name,'strong.bestiaire')||name.attributes.length!==1||name.childNodes.length!==1||
       !is(box,'span')||box.attributes.length||box.childNodes.length!==1||
       !is(mark,'strike')||mark.attributes.length||mark.children.length||key(mark.textContent)!=='homme-requin'||
       !range(title,name).length||!visibleMarker(name,root)||bar.attributes.length||
       !visibleMarker(bar,root)||bar.childNodes.length!==10)return;
    const [colon,pv,br,speed,sep,v,br2,damage,sep2,d]=bar.childNodes;
    const caption=(n,text)=>is(n,'span.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&key(n.textContent)===text;
    const number=(n,kind)=>is(n,'strong')&&n.className===kind&&n.attributes.length===1&&
      !n.children.length&&/^[1-9]\d{0,7}$/.test(n.textContent.trim());
    const gap=bar.nextSibling,label=gap?.nextSibling,end=label?.nextSibling,space=end?.nextSibling;
    const list=space?.nextSibling,li=list?.firstChild;
    if(pv!==hp||![colon,sep,sep2,end].every(n=>abilityText(n,/^:$/))||
       ![br,br2,gap,space].every(n=>line(n)&&!n.attributes.length)||
       !number(hp,'vitalité')||!caption(speed,'vitesse')||!number(v,'vitesse')||
       !caption(damage,'dégâts')||!number(d,'dégâts')||!caption(label,'capacités spéciales')||
       !visibleMarker(label,root)||!is(list,'ul')||list.attributes.length||list.childNodes.length!==1||
       !is(li,'li')||li.className!=='capacité_spéciale imblocable'||li.attributes.length!==1||
       !visibleForHUD(li,true)||concealed(list,root,true)||rawOpening.test(list.textContent)||
       !is(li.firstChild,'em')||!/^Renfort\s*:\s*\S/.test(li.textContent.trim())||
       Array.from(li.querySelectorAll('*')).some(n=>!is(n,'em')||n.attributes.length))return;
    const nodes=range(name,list);
    if(!nodes.length||unsafe(nodes))return;
    const witness=root.ownerDocument.querySelector('#p156439.post .postbody');
    const start=witness?.querySelector('.titre'),proof=start&&step(start,'previousSibling');
    const out=!!(start&&start.parentElement.parentElement===witness&&visibleMarker(start,witness)&&
      start.textContent.trim()==='Homme-requin contre Constantïn T2'&&!publishedBefore2024(witness)&&
      abilityText(proof,/^Constantïn tue l['’]homme requin\.$/i));
    const field=(kind,val,label)=>({kind,val,label,after:[],crossed:root.ownerDocument.createElement('s')});
    return {name,out,health:field('vitalité',hp),fields:[field('vitesse',v,speed),field('dégâts',d,damage)],
      nodes,parents:[bar],label,list};
  }

  // Forumactif peut enfermer une fiche à zéro dans un bloc coloré ou
  // « combat-vaincu », ou rouvrir la rayure au titre puis dans la liste.
  // Exiger les trois valeurs et des limites nettes avant de déplacer le bloc.
  function crossedArchive(hp,root){
    const block=hp.parentElement,value=hp.textContent.trim();
    if(is(block,'strike')&&block.firstElementChild===hp&&archiveHas(root,'requinBarre'))return sharkArchive(hp,root,block);
    if(!block||!zeroEffect.test(value)||hp.children.length||stat(hp)!=='vitalité'||hp.closest('li,ul,ol'))return;
    // Un zéro annoté n'élargit pas les anciens formats sans liste sœur.
    const adjacent=is(block,strike)&&is(block.nextElementSibling,'ul')?block.nextElementSibling:null;
    if(value!=='0'&&!adjacent)return;
    const colored=is(block,'font[color]')&&/^#ff0000$/i.test(block.getAttribute('color'));
    const nested=colored||is(block,'div')&&block.className==='combat-vaincu';
    const bar=nested?block.parentElement:block,outer=bar?.parentElement;
    if(!is(bar,strike)||bar.attributes.length||!is(outer,'span')||outer.attributes.length||
       outer.firstChild!==bar||outer.closest(strike)||nested&&(block.attributes.length!==1||
       bar.firstChild!==block||bar.lastChild!==block||outer.lastChild!==bar)||
       !visibleMarker(hp,root)||!newFormatAllowed(hp)||!archiveContext(root,true)||
       !Array.from(root.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&/\b(?:contre|vs)\b/i.test(n.textContent)))return;
    const name=hp.previousElementSibling,mark=block.firstChild;
    if(!bareName(name)||name.children.length||!visibleMarker(name,root)||siegeEngine(name.textContent)||
       name.nextSibling?.nodeType!==3||name.nextSibling.nextSibling!==hp||
       !/^\s*:\s*$/.test(name.nextSibling.data)&&!(/:\s*$/.test(name.textContent)&&!name.nextSibling.data.trim()))return;
    const parents=[block];
    if(mark!==name){
      if(!is(mark,'i')||mark.className!=='icon boss'||mark.attributes.length!==2||mark.childNodes.length||
         mark.getAttribute('title')!=='{BOSS}'||!visibleMarker(mark,root)||mark.nextElementSibling!==name||
         !range(mark,name).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim()))return;
      parents.push(name);
    }
    const health=readField(hp,null,'vitalité'),fields=[];
    let prior=health;
    for(const kind of ['vitesse','dégâts']){
      const label=step(prior.end),val=step(label);
      if(!line(prior.end.nextSibling)||!is(label,header)||trim(label.textContent)!==kind||
         label.children.length||!visibleMarker(label,root)||label.nextSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==val||
         stat(val)!==kind||val.children.length||integer(val.textContent)===null||!visibleMarker(val,root))return;
      prior=readField(val,label,kind);
      fields.push(prior);
    }
    // Une condition ou un ralliement annoncé dans une note invalide ce format.
    if([health,...fields].some(f=>f.after.length&&!/^\s*\(\s*[-−]\s*\d+\s+par\s+tour\s*\)\s*$/i.test(f.after.map(n=>n.textContent).join(''))))return;
    let tail={none:true},nodes=[outer];
    const end=step(prior.end);
    if(adjacent){
      // La rayure peut s'arrêter après le libellé et reprendre sur quelques
      // puces. Le SPAN peut aussi contenir les combattants suivants.
      nodes=range(bar,adjacent);
      if(publishedBefore2024(root)||!is(end,header)||end.children.length||trim(end.textContent)!=='capacités spéciales'||
         !visibleMarker(end,root)||!line(prior.end.nextSibling)||step(end)||
         adjacent.attributes.length||concealed(adjacent,root,true)||adjacent.querySelector('ul,ol,li li')||
         rawOpening.test(adjacent.textContent)||
         nodes.slice(1,-1).some(n=>n.nodeType!==3||n.data.trim()))return;
      // Ne pas interpréter le contenu des volets de deck, masqués par le
      // thème. En dehors de ces volets, exiger des puces lisibles.
      if(Array.from(adjacent.querySelectorAll('*')).some(n=>!n.closest('dl.codebox.spoiler')&&
         concealed(n,n.parentElement,true)))return;
      const entry=n=>neutralBreak(n)||is(n,liSelector)&&visibleForHUD(n,true)&&n.textContent.trim();
      if(!Array.from(adjacent.childNodes).every(n=>entry(n)||is(n,strike)&&!n.attributes.length&&
         Array.from(n.childNodes).every(entry)))return;
      tail=readAbilityList(end,adjacent,trim(end.textContent),{combat:true,wrapped:true});
      if(!tail||tail.none||tail.partial||tail.last!==adjacent)return;
    }else if(colored){
      if(!is(end,header)||trim(end.textContent)!=='capacités spéciales'||!visibleMarker(end,root))return;
      tail=abilities(end,prior.end,true);
      if(!tail||tail.none||step(tail.last))return;
    }else if(end)return;
    if(!nested&&!adjacent){
      const box=bar.nextSibling;
      if(!is(box,'div')||box.className!=='sans_br'||box.attributes.length!==1)return;
      const title=box.firstChild,label=title?.firstChild,list=step(title);
      if(!is(title,strike)||title.attributes.length||!is(label,header)||label.children.length||
         trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||step(label)||
         !is(list,'ul')||list.attributes.length||step(list)||!is(list.firstChild,strike)||
         list.firstChild.attributes.length||!list.firstChild.querySelector(liSelector))return;
      // Le butin éventuel est une ligne native, en dehors de la rayure.
      const items=Array.from(list.childNodes).filter(n=>!neutralBreak(n));
      if(items.length>2||!Array.from(items[0].childNodes).every(n=>neutralBreak(n)||is(n,liSelector))||
         items[1]&&(!is(items[1],'li')||items[1].attributes.length||!is(items[1].firstChild,'u')||
         !/^butin\s*\?$/i.test(items[1].firstChild.textContent.trim())))return;
      tail=readAbilityList(label,list,trim(label.textContent),{combat:true,wrapped:true});
      if(!tail||tail.none||tail.last!==list)return;
      parents.push(title,box);
      // Une autre créature peut être dans le même SPAN après la liste.
      if(outer.lastChild!==box){
        const next=step(box);
        if(!line(box.nextSibling)||!bareName(next)||stat(step(next))!=='vitalité')return;
        nodes=[bar,box];
      }
    }
    if(unsafe(nodes))return;
    return {...tail,nodes,name,out:true,health,fields,parents,nameMark:mark!==name?mark:null,colored:colored?block:null};
  }
