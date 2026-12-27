  // Les lignes étaient entourées d’un span de présentation. Vérifier tout
  // le groupe avant d’ouvrir ces enveloppes, en restant hors des volets.
  function openTypeSpans(root){
    const frame=root.firstElementChild;
    if(!archiveContext(root)||!newFormatAllowed(root)||!is(frame,'div')||frame.attributes.length||unsafe([frame]))return;
    const title=frame.querySelector('div[align="center"]');
    if(!title||!visibleMarker(title,root)||!/(?:début du )?combat yuli, styx & hevoria - /i.test(title.textContent))return;
    const boxes=Array.from(frame.children).filter(el=>is(el,'span[style]')&&el.attributes.length===1&&
      /^font-size:\s*11px;\s*line-height:\s*normal;?$/i.test(el.getAttribute('style')));
    if(boxes.length<3||boxes.some(el=>!visibleMarker(el,root)&&!(el.childNodes.length===1&&is(el.firstChild,'dl.codebox.spoiler')&&!concealed(el,root,true))))return;
    rememberChildren(root,frame,...boxes);
    for(const box of boxes)box.replaceWith(...box.childNodes);
  }

  // Trois façons d’écrire le même triplet, avec des notes avant le saut
  // de ligne. Aucune valeur n’est cherchée au-delà de sa ligne.
  function formerField(node,kind,root){
    const caption=kind!=='vitalité',doc=root.ownerDocument;
    let value=node;
    if(caption){
      if(!node||trim(node.textContent)!==kind||
         node.nodeType!==3&&(!is(node,'u,'+header)||node.children.length||!visibleMarker(node,root)))return;
      value=step(node);
      if(!range(node,value).slice(1,-1).every(blank))return;
    }
    const colors={'vitalité':'green','vitesse':'orange','dégâts':'red'};
    if(value?.nodeType!==1||value.attributes.length!==1||value.children.length||
       !(is(value,'span,strong')&&value.className===kind||is(value,'font')&&value.getAttribute('color')===colors[kind])||
       !visibleMarker(value,root)||!/^[1-9]\d{0,6}$/.test(value.textContent.trim()))return;
    const after=[];
    let stop=value.nextSibling;
    while(stop&&!line(stop)&&after.length<6){
      if(stop.nodeType!==3&&!(is(stop,'span,em,strong')&&visibleMarker(stop,root)&&!stop.querySelector('a,img,br,ul,li,div')))return;
      after.push(stop);stop=stop.nextSibling;
    }
    const note=after.map(n=>n.textContent).join('').replace(/\s+/g,' ').trim();
    if(!line(stop)||note&&!/^(?:\{BOSS\}|\(invoqué\)|Invisible \([12] tours restants\)|-15\/tour|\([+-]\d+(?: de dégâts )?\/\s*tour\)|\(Avec la capacité spéciale de l'élémentaire\))$/i.test(note))return;
    // Les nombres en couleur n’ont pas de classe sémantique. Recopier le
    // nombre et garder le nœud original pour la restauration.
    const styled=is(value,'font');
    const val=styled?doc.createElement('span'):value;
    if(styled){val.className=kind;val.textContent=value.textContent}
    const label=caption?doc.createElement('span'):null;
    if(label){label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts'}
    return {kind,val,label,after,end:stop.previousSibling,next:step(stop)};
  }
  function formerPowers(card,node,index,mode,root){
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    const rows=[];
    let last;
    if(mode==='barde'){
      if(!is(node,'ul')||node.attributes.length||unsafe([node])||node.querySelector('ul,.vitalité,.vitesse,.dégâts')||
         !Array.from(node.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length)||
         node.children.length!==[2,1,3][index])return;
      // Les sept choix du volet appartiennent à une seule capacité.
      for(const [i,item] of Array.from(node.children).entries()){
        if(index===2&&i===2){
          const [name,old,current]=item.children;
          if(item.children.length!==3||!is(name,'em')||!visibleMarker(name,root)||
             !is(old,'span')||old.attributes.length!==1||old.children.length||
             !/^text-decoration:\s*line-through;?$/.test(old.getAttribute('style'))||
             !is(current,'strong')||!visibleMarker(current,root))return;
          continue;
        }
        if(index!==2||i!==1){if(!visibleMarker(item,root)||item.querySelector('ol'))return;continue}
        const detail=item.lastElementChild;
        if(!roundSpoiler(detail)||concealed(item,root,true)||concealed(detail,root,false)||
           !is(item.firstElementChild,'em')||!visibleMarker(item.firstElementChild,root)||
           item.children.length!==2||detail.querySelectorAll('ol>li').length!==7||
           detail.querySelector('blockquote,code,pre,form,dl'))return;
      }
      return {label,list:node,last:node,none:false,untyped:true};
    }
    if(mode==='bateau'){
      if([2,5,6].includes(index))return {none:true};
      if(index===4&&node?.nodeType===3&&/^butin\s*:/i.test(node.data))return {none:true};
      if(index===4&&is(node,'strong')&&key(node.textContent)==='teeban')return {none:true};
      last=step(node);
      if(node?.nodeType!==3||trim(node.data)!=='bonus'||!is(last,'div')||
         !/^padding:\s*0\s+30px;?$/.test(last.getAttribute('style')||'')||last.attributes.length!==1||
         !Array.from(last.childNodes).every(n=>neutralBreak(n)||is(n,'em')&&visibleMarker(n,root)&&n.textContent.includes(':')))return;
      card.parents.push(last);
      for(const effect of last.children)if(is(effect,'em'))rows.push({parts:[effect],unknown:true});
      if(!rows.length)return;
    }else if(mode==='songe'&&index<2){
      if(!index)return {none:true};
      last=step(node);
      if(!is(node,'u')||node.children.length||!visibleMarker(node,root)||trim(node.textContent)!=='capacité spéciale'||
         !roundSpoiler(last)||concealed(last,root)||trim(last.querySelector('dt')?.textContent)!=='effet du tarolex')return;
      return {label,rows:[{unknown:true,parts:[last]}],last,none:false};
    }else{
      if(!is(node,'u,'+header)||!visibleMarker(node,root)||!/^capacités? spéciales?$/.test(trim(node.textContent)))return;
      last=node;
      if(card.healthOnly){
        const copy=step(node);
        if(!is(copy,'li.capacité_spéciale')||copy.attributes.length!==1||concealed(copy,root,true)||
           !readableChildren(copy)||copy.children.length!==1||!is(copy.firstChild,'em')||
           trim(copy.firstChild.textContent)!=='mirage'||!/^mirage\s*:\s*(?:protège|prend les dégâts à la place de) corbeau\.?$/u.test(key(copy.textContent))||
           !is(step(copy),'hr')||!visibleMarker(step(copy),root))return;
        return {label,last:copy,loose:[copy],none:false};
      }
      const count=mode==='songe'?1:2;
      for(let j=0;j<count;j++){
        const title=step(last),detail=title?.nextSibling;
        if(!is(title,'em,i')||title.children.length||!visibleMarker(title,root)||detail?.nodeType!==3||
           !/^\s*:\s*\S/.test(detail.data)||!line(detail.nextSibling))return;
        rows.push({parts:[title,detail],unknown:true});last=detail;
      }
    }
    return {label,rows,last,none:false};
  }
  function historicValues(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector('blockquote,code,pre,form')||
       rawOpening.test(frame.textContent))return;
    const title=frame.querySelector('center,div.titrerace,div.titre,div[align="center"]');
    if(title?.parentElement!==frame||!visibleMarker(title,root))return;
    const text=key(title.textContent);
    let mode,names;
    if(/^(?:tour 2 - )?combat aventuriers du b[aâ]teau pas perdu vs monstres aquatiques$/.test(text)){
      mode='bateau';names=['dougal keane','yuli sibly','requin abyssal','shakti vhaweyar','kelpi des mers','teeban','requin abyssal'];
    }else if(text==='rencontre avec le barde monté sur un éléphant'){
      mode='barde';names=['dougal keane','shakti vhahweyar','barde monté sur éléphant'];
    }else if(text==="début du combat songe syrzyal & azriel vs elementaire d'air"){
      mode='songe';names=['songe syrzyal','azriel',"élementaire d'air"];
    }else if(text==='aventuriers de la guilde de magie - reine fée nordique'){
      mode='reine';names=['svetlana',"mowgl'ia",'corbeau','mirage','reine fée nordique'];
    }else return;
    const heads=Array.from(frame.children).filter(n=>is(n,'span.vitalité,strong.vitalité,font[color="green"]'));
    if(heads.length!==names.length)return;
    const group=[];
    for(const [index,hp] of heads.entries()){
      const name=step(hp,'previousSibling');
      if(!is(name,'strong')||key(name.textContent)!==names[index]||name.children.length||!visibleMarker(name,root)||
         !range(name,hp).slice(1,-1).every(n=>line(n)||blank(n)))return;
      const health=formerField(hp,'vitalité',root);
      if(!health)return;
      const card={name,health,fields:[],parents:[]};
      if(mode==='bateau'&&index===2){
        if(key(health.after.map(n=>n.textContent).join(''))!=='(invoqué)')return;
        card.noPortrait=true;
      }
      if(mode==='reine'&&index===3){
        card.healthOnly=true;card.noPortrait=true;card.auxiliary=true;
      }
      let end=health;
      if(!card.healthOnly)for(const kind of ['vitesse','dégâts']){
        end=formerField(end.next,kind,root);
        if(!end)return;
        card.fields.push(end);
      }
      const tail=formerPowers(card,end.next,index,mode,root);
      if(!tail)return;
      group.push({...card,...tail,nodes:range(name,tail.last||end.end)});
    }
    try{
      const cards=group.map(card=>{
        const wrap=build(card);
        if(card.untyped)originals.get(wrap).resumedStates=new Map(Array.from(card.list.children,n=>[n,'unknown']));
        if(card.healthOnly&&card.loose)originals.get(wrap).resumedStates=new Map(card.loose.map(n=>[n,'unknown']));
        return wrap;
      });
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
