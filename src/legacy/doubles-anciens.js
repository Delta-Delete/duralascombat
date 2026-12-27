  // La disparition du double est notée de deux façons sur ces duels.
  // Une perte appartient à la ligne des PV et ne remplace jamais sa valeur.
  function recordProtectionNote(root,hp,notes){
    oldProtectionNotes.set(hp,notes);
    saveRepair(root,()=>oldProtectionNotes.delete(hp));
  }
  function repairOldDoubles(root){
    const rules=['mirageAvantContre','liberationKaina','duelDiv','invocationsHilda','doubleElijah',
      'noteEhawee','marqueVarnas'];
    const rule=rules.find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||title?.parentElement!==frame||title.children.length||
       !visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||rawOpening.test(frame.textContent))return;
    if(rule==='mirageAvantContre')return releaseFallenDouble(root,frame,key(title.textContent));
    if(rule==='liberationKaina')return repairLiberation(root,frame,key(title.textContent));
    if(rule==='duelDiv')return repairNestedPowers(root,frame,key(title.textContent));
    if(rule==='invocationsHilda')return repairHildaHeads(root,frame,key(title.textContent));
    if(rule==='doubleElijah')return repairElijahDouble(root,frame,key(title.textContent));
    if(key(title.textContent)!==(rule==='marqueVarnas'?'les pêcheurs fous contre mégalodon t.1':
       'la gentille garde zéphyr contre la garde zéphyr qui a peur du feu'))return;
    for(const hp of Array.from(frame.children).filter(el=>is(el,'strong.vitalité'))){
      const name=hp.previousElementSibling,first=hp.nextSibling;
      if(!visibleMarker(hp,root)||!visibleMarker(name,root)||hp.children.length||name.children.length||
         first?.nodeType!==3||!/^\d+$/.test(hp.textContent))continue;
      let end=first;
      if(rule==='marqueVarnas'){
        if(!is(name,'strong.vampire')||key(name.textContent)!=='constantïn'||
           !/^\s*⌫ \(protégé par Varnas\)\s*$/.test(first.data))continue;
      }else{
        const box=first.nextSibling,bar=box?.firstChild;
        if(!is(name,'strong.elfe')||key(name.textContent)!=='ehawee'||first.data.trim()||!is(box,'span')||box.attributes.length||
           box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||bar.children.length||
           !/^\(-\d+\/tour\)$/.test(bar.textContent)||!visibleMarker(box,root))continue;
        end=box;
      }
      const label=step(end);
      if(line(end.nextSibling)&&is(label,header)&&trim(label.textContent)==='vitesse'&&stat(step(label))==='vitesse')
        recordProtectionNote(root,hp,range(first,end));
    }
  }

  function protectionFields(start,speed,damage,root){
    const s=step(start),sv=step(s),d=step(sv),dv=step(d);
    if(!is(s,header)||trim(s.textContent)!=='vitesse'||stat(sv)!=='vitesse'||sv.textContent.trim()!==speed||
       !is(d,header)||trim(d.textContent)!=='dégâts'||stat(dv)!=='dégâts'||dv.textContent.trim()!==damage||
       !line(s.previousSibling)||!line(d.previousSibling)||[s,sv,d,dv].some(n=>n.children.length||
         n.attributes.length!==1||!visibleMarker(n,root))||[sv,dv].some(n=>n.previousSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(n.previousSibling.data)))return;
    return dv;
  }
  function zeroProtectionHead(name,hp){
    return is(name,'strong,span')&&name.attributes.length===1&&!name.children.length&&
      is(hp,'strong.vitalité')&&hp.attributes.length===1&&!hp.children.length&&hp.textContent==='0'&&
      name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&name.nextSibling.nextSibling===hp;
  }
  function repairHildaHeads(root,frame,title){
    if(title!=='[auto-duel] hilda contre melhyndil')return;
    const heads=Array.from(frame.children).filter(el=>is(el,'strike'));
    if(!heads.length||heads.length>2)return;
    for(const [i,bar] of heads.entries()){
      const name=bar.firstChild,hp=bar.lastChild;
      if(bar.attributes.length||!visibleMarker(bar,root)||!is(name,'strong.invocation')||!zeroProtectionHead(name,hp)||
         key(name.textContent)!==['teiwaz, ours gardien','is, marmotte gardienne'][i]||!line(bar.previousSibling))return;
      const damage=protectionFields(bar,'158','121',root),label=step(damage);
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||
         !line(label.previousSibling)||label.nextSibling?.nodeType!==3||!/^\s*:\s*\/\s*$/.test(label.nextSibling.data)||
         !line(label.nextSibling.nextSibling))return;
    }
    rememberChildren(root,frame,...heads);
    for(const bar of heads)bar.replaceWith(...bar.childNodes);
  }
  function repairElijahDouble(root,frame,title){
    const split=/^\[auto-duel\] alyena versus elijah \[tour [23]\]$/.test(title);
    if(!split&&title!=='[auto-duel] eyara contre elijah t3')return;
    const name=root.querySelector(split?'span.bestiaire-nom':'span.bestiaire-name'),hp=name?.nextElementSibling;
    if(!zeroProtectionHead(name,hp)||key(name.textContent)!=='mirage'||!visibleMarker(name,root)||
       root.querySelectorAll(split?'span.bestiaire-nom':'span.bestiaire-name').length!==1)return;
    const replace=()=>{
      const actor=root.ownerDocument.createElement('strong');
      actor.className='bestiaire-nom';actor.textContent=name.textContent;
      name.replaceWith(actor);
    };
    if(split){
      const bar=name.parentElement,first=bar.parentElement,loss=first.nextSibling,gap=loss?.nextSibling;
      const second=gap?.nextSibling,tail=second?.firstChild;
      if(![root,frame].includes(first.parentElement)||!line(first.previousSibling)||!line(gap)||loss?.nodeType!==3||
         !/^\s*-1000\s*$/.test(loss.data)||![first,second].every(box=>is(box,'span')&&!box.attributes.length&&
            box.childNodes.length===1&&is(box.firstChild,'strike')&&!box.firstChild.attributes.length&&visibleMarker(box,root))||
         bar.firstChild!==name||bar.lastChild!==hp||step(second))return;
      const fields=Array.from(tail.children);
      if(fields.length!==5||fields.some(n=>!visibleMarker(n,root))||!line(fields[2])||fields[0]!==tail.firstChild||fields[4]!==tail.lastChild||
         !is(fields[0],header)||trim(fields[0].textContent)!=='vitesse'||
         !is(fields[3],header)||trim(fields[3].textContent)!=='dégâts'||
         stat(fields[1])!=='vitesse'||stat(fields[4])!=='dégâts'||
         [fields[1],fields[4]].some(n=>n.textContent!=='0'||n.children.length||n.previousSibling?.nodeType!==3||
           !/^\s*:\s*$/.test(n.previousSibling.data)))return;
      rememberChildren(root,first.parentElement,bar,tail);
      first.replaceWith(...bar.childNodes);second.replaceWith(...tail.childNodes);
      recordProtectionNote(root,hp,[loss]);
    }else{
      const blank=hp.nextSibling,red=blank?.nextSibling;
      if(name.parentElement!==frame||!line(name.previousSibling)||blank?.nodeType!==3||blank.data.trim()||
         !is(red,'font[color="red"]')||red.attributes.length!==1||red.children.length||
         !/^-\d{1,5} -\d{1,5}$/.test(red.textContent)||!visibleMarker(red,root))return;
      const damage=protectionFields(red,'0','0',root);
      if(!damage||step(damage))return;
      rememberChildren(root,frame);
      recordProtectionNote(root,hp,[blank,red]);
    }
    replace();
  }

  function repairLiberation(root,frame,title){
    if(!/^\[quête spéciale 03\] combat de libération de kaïna - t[12]$/.test(title))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const [ara,hp]=heads.slice(1),name=hp?.previousElementSibling,sep=step(hp);
    if(heads.length!==5||heads.some(v=>!visibleMarker(v,root))||!legacyTriplet(ara)||
       key(ara.previousElementSibling.textContent)!=='dame ara'||hp.parentElement!==frame||
       !is(name,'strong')||name.attributes.length||name.children.length||name.textContent!=='Mirage'||
       !line(name.previousSibling)||step(name)!==hp||!is(sep,'div.bestiaire-séparation')||
       sep.attributes.length!==1||sep.childNodes.length||!visibleMarker(sep,root)||
       hp.children.length||hp.textContent!=='1000'||!visibleMarker(name,root))return;
    saveRepair(root,()=>name.removeAttribute('class'));
    name.className='bestiaire-nom';
    const b=heads[4],actor=b.previousElementSibling,bar=b.parentElement,box=bar.parentElement;
    if(!is(actor,'strong')||actor.attributes.length||actor.children.length||key(actor.textContent)!=="rongeur d'os b"||
       !is(bar,'strike')||bar.attributes.length||bar.firstChild!==actor||!is(box,'span')||box.attributes.length||
       box.childNodes.length!==1||box.parentElement!==frame||!line(box.previousSibling)||step(box)||
       b.children.length||b.textContent!=='400'||!visibleMarker(box,root)||!protectionFields(b,'600','200',root))return;
    saveRepair(root,()=>actor.removeAttribute('class'));
    actor.className='bestiaire-nom';
  }
  // La LI non fermée se termine avant l'image, juste avant le séparateur.
  // Le Totem inclus dans l'effet de terrain et le double cité à la fin
  // de la propre capacité Mirage gardent leur place dans leur description.
  function releaseFallenDouble(root,frame,title){
    const duel=title==='[duel] dame ara contre elijah [t4]';
    if(!duel&&title!=='[combat] dame ara contre rowtag [t2]')return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const [owner,hp,enemy]=heads.slice(duel?0:1),name=hp?.previousElementSibling;
    if(heads.length!==4||!zeroProtectionHead(name,hp)||!is(name,'strong.bestiaire-nom')||
       key(name.textContent)!=='mirage'||!legacyTriplet(owner)||!legacyTriplet(enemy,true)||
       key(owner.previousElementSibling.textContent)!==(duel?'dame ara':'dame de fer')||
       key(enemy.previousElementSibling.textContent)!==(duel?'elijah':'rowtag, la revanche'))return;
    const bar=name.parentElement,box=bar.parentElement,item=box.parentElement,divider=step(box);
    if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==name||step(hp)||
       hp.nextSibling&&(!blank(hp.nextSibling)||hp.nextSibling.nextSibling)||
       !is(box,'span')||box.attributes.length||box.childNodes.length!==1||!line(box.previousSibling)||
       !is(item,liSelector)||item.parentElement!==frame||unsafe([item])||item.querySelector('ul,li,ol,dl,blockquote,code,pre,q')||
       !is(item.firstElementChild,'em')||trim(item.firstElementChild.textContent)!==(duel?'rapidité':'régénération')||
       !is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       step(divider)!==enemy.previousElementSibling||[box,bar,hp,name,divider,enemy].some(n=>concealed(n,root,true)||n.closest(reservedZones)))return;
    if(duel){
      const damage=legacyTriplet(owner).last,open=damage.nextSibling,value=open?.nextSibling,end=value?.nextSibling;
      if(!is(damage,'strong.dégâts')||!damage.querySelector('span > strike')||open?.nodeType!==3||
         !/^\s*\($/.test(open.data)||!is(value,'strong')||value.attributes.length||value.children.length||
         !/^\d+$/.test(value.textContent)||end?.nodeType!==3||end.data!==' pour la prochaine attaque)'||
         !line(end.nextSibling)||!visibleMarker(value,root))return;
      recordProtectionNote(root,damage,[open,value,end]);
    }
    rememberChildren(root,frame,item,bar);
    if(hp.nextSibling)hp.nextSibling.remove();
    item.after(...range(box.previousSibling,item.lastChild));
  }

  function explorerMirage(card){
    const root=card.closest('.postbody');
    if(card.dataset.personnage!=='corbeau'||!newFormatAllowed(card,true))return;
    const capture=exactTurn(root,'captureCorbeau',true);
    if(!capture&&!exactTurn(root,'explorateurs',true))return;
    const name=step(card),actor=name?.firstElementChild,hp=step(name),next=step(hp);
    if(!is(name,'strong.invocation')||name.attributes.length!==1||!line(name.previousSibling)||
       name.childNodes.length!==2||name.firstChild.nodeType!==3||key(name.firstChild.data)!=='image rémanente de'||
       !is(actor,'span.humain')||actor.attributes.length!==1||actor.classList.length!==1||actor.children.length||key(actor.textContent)!=='corbeau'||
       name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
       !is(hp,vital)||hp.attributes.length!==1||hp.children.length||
       [name,actor,hp].some(n=>!visibleMarker(n,root))||unsafe([name,hp]))return;
    if(capture){
      const owner=card.querySelector('.fdc-head > strong.bestiaire-nom.humain');
      const creation=card.querySelector(':scope > ul > li.capacité_spéciale');
      if(!owner||owner.classList.length!==2||owner.children.length||!creation||
         name.classList.length!==1||hp.classList.length!==1||
         !is(creation.firstChild,'em')||trim(creation.firstChild.textContent)!=='mirage'||
         !/^Mirage\s*:\s*Crée une image rémanente\b/i.test(creation.textContent.trim())||
         !readableChildren(creation)||displayHidden(creation)||
         hp.textContent!=='1000'||next||hp.nextSibling&&!line(hp.nextSibling))return;
    }else if(hp.textContent!=='200'||!is(next,'[data-fdc]')||!originals.has(next)||
             next.dataset.personnage!=="mowgl'ia"||!line(hp.nextSibling))return;
    build({auxiliary:true,noPortrait:true,healthOnly:true,name,health:{kind:'vitalité',val:hp,after:[]},
      nodes:range(name,hp),fields:[],parents:[],none:true});
    return true;
  }
