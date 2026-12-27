  // Certains anciens titres ne portent aucun mot-clé de combat reconnu.
  // Le lecteur continue de contrôler chaque nom, triplet, ligne et couleur.
  function readMaritimeHeading(root){
    const rule=['ancienDoOon','brasCasses','pvDragnizzo','aquachalo','bonusStyx'].find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,heading=frame?.querySelector('div[align="center"]');
    if(!is(frame,'div')||frame.attributes.length||heading?.parentElement!==frame||
       heading.attributes.length!==1||!visibleMarker(heading,root)||unsafe([frame])||
       rawOpening.test(frame.textContent))return;
    const title=key(heading.textContent);
    if(rule==='bonusStyx'&&title==='combat styx & saigo vs ennemis'){
      const boxes=Array.from(frame.children).filter(el=>is(el,'span[style]')&&el.attributes.length===1&&
        /^font-size:\s*12px;\s*line-height:\s*normal;?$/i.test(el.getAttribute('style'))&&
        !el.children.length&&trim(el.textContent)==='bonus');
      if(boxes.length!==1||!visibleMarker(boxes[0],root)||!line(boxes[0].previousSibling)||
         !is(boxes[0].nextSibling,'i')||trim(boxes[0].nextSibling.textContent)!=='drôle de jeu')return;
      rememberChildren(root,frame);
      boxes[0].replaceWith(boxes[0].textContent);
      return heading;
    }
    if(heading.children.length)return;
    if(rule==='ancienDoOon'&&["suite du combat doöon, kiloë, arutha - ennemi",
       "début de l'attaque pirate doöon, kiloë, arutha - garzvorgh & cie"].includes(title))return heading;
    if(rule==='brasCasses'&&title==='début combat lesbraspascassés vs de la flotte à cheval'){
      rememberChildren(root,frame);
      for(const node of Array.from(frame.childNodes)){
        if(node.nodeType===3&&/^(?:Bonus|Malus) :\s*$/.test(node.data)&&line(node.previousSibling)&&line(node.nextSibling)){
          const empty=root.ownerDocument.createElement('div');empty.textContent=node.data;node.replaceWith(root.ownerDocument.createElement('br'),empty);continue;
        }
        if(!is(node,'font[color]')||node.children.length||node.attributes.length!==1||!visibleMarker(node,root)||!line(node.nextSibling))continue;
        const match=/^(\d+)( \(\+\s*(?:100|26)\/tours\))$/.exec(node.textContent);
        if(!match||!['red','green'].includes(node.getAttribute('color')))continue;
        const full=node.cloneNode(false);full.textContent=match[1];node.replaceWith(full,match[2]);
      }
      return heading;
    }
    if(rule==='pvDragnizzo'&&title==='combat dragnizzo, néoléo - ennemi'){
      const labels=Array.from(frame.childNodes).filter(n=>n.nodeType===3&&/^Dragnizzo : 8$/.test(n.data));
      const text=labels[0],hp=text?.nextSibling;
      if(labels.length!==1||!line(text.previousSibling)||!is(hp,'font[color="green"]')||
         hp.attributes.length!==1||hp.children.length||hp.textContent!=='65'||!visibleMarker(hp,root)||
         !line(hp.nextSibling))return;
      rememberChildren(root,frame);
      const full=hp.cloneNode(false);full.textContent='865';
      text.replaceWith('Dragnizzo : ');hp.replaceWith(full);
    }
    if(rule==='aquachalo'&&/^(?:début du )?combat olórin calen, equinoxe, garràn et athanasia darkan - kelpi a, kelpi b et élémentaire d'eau$/.test(title)){
      const notes=Array.from(frame.childNodes).filter(n=>n.nodeType===3&&
        /^Respirateur : Aquachalo \(\+200 ; v\+75\. Aqua-respirateur amélioré : [^<>]{1,120}\)$/.test(n.data));
      if(notes.length!==1||!line(notes[0].previousSibling)||!line(notes[0].nextSibling))return;
      rememberChildren(root,frame);
      const equipment=root.ownerDocument.createElement('i');equipment.textContent='Respirateur';
      notes[0].replaceWith(equipment,notes[0].data.slice('Respirateur'.length));
      return heading;
    }
  }

  function marineSuffix(root,kind,prefix,t){
    return archiveHas(root,'aquachalo')&&(kind==='vitesse'&&trim(prefix)==='vitesse'&&t==='(+75 par tour) (747 de base)'||
       kind==='vitalité'&&trim(prefix)==='kelpi b'&&t==='- 15 de vitalité/tour');
  }
  function repairMaritimeTurns(root){
    if(exactTurn(root,'posturesShaoni')&&newFormatAllowed(root))return repairShaoni(root);
    if(!exactTurn(root,'kelpisMarania')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||title?.parentElement!==frame||
       !visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const first=key(title.textContent)==='la bagarre avec un gros dada';
    if(!first&&key(title.textContent)!=='doemino, rowtag, marania - kelpis - t2')return;
    const names=['doemino','rowtag','marania','un dada pas content','un copain du dada pas content'];
    if(heads.length!==names.length||frame.querySelectorAll('div.bestiaire-séparation').length!==1)return;
    const divider=frame.querySelector('div.bestiaire-séparation'),item=divider.parentElement;
    const box=frame.querySelector('dl.codebox.spoiler'),ability=box?.parentElement;
    if(!is(item,liSelector)||item.parentElement!==frame||!is(item.firstChild,'i')||
       trim(item.firstChild.textContent)!=='télépathie'||!simpleRule(divider)||!versus(divider.textContent)||
       !line(divider.previousSibling)||item.querySelector('ul,li,ol,dl,blockquote,code,pre,q')||
       !is(ability,liSelector)||ability.parentElement!==frame||!is(ability.firstChild,'i')||
       trim(ability.firstChild.textContent)!=='virtuose'||!is(box.firstElementChild,'dt')||
       trim(box.firstElementChild.textContent)!=='liste des partitions magiques'||
       box.querySelector(vital)||frame.querySelectorAll('dl.codebox.spoiler').length!==1)return;
    const ranges=[];
    for(const [i,hp] of heads.entries()){
      const label=hp.previousElementSibling,name=first?step(label,'previousSibling'):label;
      if(hp.parentElement!==(i===3?item:frame)||!is(name,'strong')||name.children.length||
         key(name.textContent)!==names[i]||!line(name.previousSibling)||hp.previousSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(hp.previousSibling.data)||[hp,name,label].some(n=>n.closest(untouched)||concealed(n,root,true)))return;
      if(first){
        if(!is(label,header)||trim(label.textContent)!=='vitalité'||label.children.length||
           !line(name.nextSibling)||!line(name.nextSibling.nextSibling)||name.nextSibling.nextSibling.nextSibling!==label)return;
        ranges.push(range(name.nextSibling,label));
      }
    }
    const speed=heads[1].parentElement.querySelectorAll('strong.vitesse');
    const actions=Array.from(speed).filter(n=>n.nextSibling?.nodeType===3&&n.nextSibling.data.trim()==='[1638 au T1]');
    if(actions.length!==1||!visibleMarker(actions[0],root))return;
    const value=actions[0],note=value.nextSibling;
    if(!line(note.nextSibling))return;
    // Laisser les partitions masquées juste sous la fiche de Marania.
    // Les deux autres capacités sont ses propres lignes et précèdent le camp adverse.
    recordProtectionNote(root,value,[note]);
    rememberChildren(root,frame,item,ability);
    for(const nodes of ranges)for(const n of nodes)n.remove();
    item.after(box,...range(divider,item.lastChild));
  }

  function repairShaoni(root){
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||title?.parentElement!==frame||
       !visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent)||
       !/^Combat Aventuriers – Créatures aquatiques \(T[123]\)$/.test(title.textContent))return;
    const boxes=frame.querySelectorAll('dl.codebox.spoiler'),box=boxes[0];
    const punch=box?.previousElementSibling?.previousElementSibling,heal=box?.nextElementSibling;
    const owners=Array.from(frame.children).filter(el=>is(el,'strong.djöllfulin')&&key(el.textContent)==='shaoni drajoll');
    if(owners.length!==1||!visibleMarker(owners[0],root)||!legacyTriplet(owners[0].nextElementSibling)||
       boxes.length!==1||box.parentElement!==frame||trim(box.firstElementChild?.textContent||'')!=='les postures'||
       !is(punch,'em')||trim(punch.textContent)!=='pugiliste'||!is(heal,'em')||trim(heal.textContent)!=='maevn'||
       ![punch,heal].every(el=>visibleMarker(el,root)&&!el.children.length&&!el.attributes.length&&
         el.previousSibling?.nodeType===3&&el.previousSibling.data.trim()==='×'&&
         el.nextSibling?.nodeType===3&&/^\s*:\s*\S/.test(el.nextSibling.data)&&line(el.nextSibling.nextSibling)))return;
    const malus=step(heal.nextSibling);
    if(!is(malus,header)||trim(malus.textContent)!=='malus'||!visibleMarker(malus,root))return;
    rememberChildren(root,frame);
    malus.before(box,root.ownerDocument.createElement('br'));
    for(const action of [punch,heal]){
      const group=range(action.previousSibling,action.nextSibling),li=root.ownerDocument.createElement('li');
      li.className='capacité_spéciale';group[0].before(li);li.append(...group);
      resolvedAbilities.set(li,'unknown');saveRepair(root,()=>resolvedAbilities.delete(li));
    }
    const enemy=Array.from(frame.children).find(el=>is(el,'span.bestiaire-nom')&&key(el.textContent)==='kelpi a');
    if(!enemy||!visibleMarker(enemy,root)||enemy.nextSibling?.nodeType!==3||enemy.nextSibling.data!==' : MORT'||
       !line(enemy.previousSibling)||!line(enemy.nextSibling.nextSibling))return;
    const hp=root.ownerDocument.createElement('span');hp.className='vitalité';hp.textContent='MORT';
    enemy.nextSibling.replaceWith(' : ',hp);
  }
