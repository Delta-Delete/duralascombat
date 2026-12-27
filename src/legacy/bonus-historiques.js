  // Ces lignes n'ont pas d'état publié. Laisser les partitions dans
  // leur spoiler d'origine et ne pas lire la vitesse triple comme une stat.
  function historicalBonus(root,seq,index,safeSkill,capLabel,canList){
    const who=seq[index-3]?.text,first=seq[index],next=seq[index+1];
    if(!who||!first)return;
    const power=row=>({unknown:true,parts:row.nodes.map(archiveCopy)});
    let rows;
    if(/^Guivre géante :/.test(who)){
      if(archiveHas(root,'sauvetageTheodred')||archiveHas(root,'guivreColoree'))
        return historicalWyrm(seq,index,safeSkill,capLabel,canList)||
          {last:seq[index-1].nodes.at(-1),partial:true,none:true};
      return;
    }
    if(archiveHas(root,'purificateurs')&&!next?.text&&first.nodes.length===1&&first.nodes[0].nodeType===3&&
       (/^Harzhan :/.test(who)&&/^Demi-démon : tape et régénère 38% /.test(first.text)||
        /^Azura Khayla :/.test(who)&&/^Demi-démone : tape et régénère 23% /.test(first.text))&&first.text.length<=300)rows=[first];
    else if(archiveHas(root,'guivreColoree')&&/^@Ragnör Lüpusànghrën :/.test(who)&&!seq[index+3]?.text&&
       /^Coiffe dùralassienne :/.test(first.text)&&/^Projection d'eau bleutée :/.test(next?.text)&&
       /^Armure à pointes :/.test(seq[index+2]?.text))rows=seq.slice(index,index+3);
    else if(archiveHas(root,'duelStyx')&&/^Styx :/.test(who)&&first.text==='Bonus : Croupier'&&!next?.text)rows=[first];
    else if(archiveHas(root,'compagnonFaustus')&&/^Mage ivre fan de Selsya Asa :/.test(who)&&
       /^Pouvoir : "Lancer de neige" :/.test(first.text)&&!next?.text)rows=[first];
    else if(/^@Holy :/.test(who)&&archiveHas(root,'partitionHoly')){
      const box=next?.nodes.length===1&&next.nodes[0];
      if(!/^Bonus : Virtuose : peut activer une partition\/tour en cas de coup réussi\.$/.test(first.text)||
         !roundSpoiler(box)||trim(box.firstElementChild.textContent)!=='liste partition')return;
      rows=[first];
    }else if(archiveHas(root,'cartesAlrun')){
      if(/^Alrun :/.test(who)&&/^Bonus : \[FAMINE\] Les adversaires perdent 150 dégâts \/ tour$/.test(first.text)&&
         /^\[HETEROCLITE\] Les alliés et l'arlequin gagnent 450 stats \/ tour$/.test(next?.text))rows=[first,next,seq[index+2]];
      else if(/^(?:Jack|Lalwon) :/.test(who))rows=[first];
      else return;
      if(rows.at(-1)?.text!=='Vitesse triple : peut attaquer deux fois'||seq[index+rows.length]?.text)return;
    }else return;
    if(!rows.every(r=>r.nodes.every(safeSkill)))return;
    const result=rows.map(power),label=result[0].parts[0];
    if(label.nodeType===3)label.data=label.data.replace(/^Bonus : /,'');
    return {last:rows.at(-1).nodes.at(-1),rows:result,label:capLabel(),none:false};
  }
  // Les deux volets complètent chacun la capacité immédiatement précédente.
  // Garder les objets d'origine et arrêter la lecture avant le butin.
  function historicalWyrm(seq,index,safeSkill,capLabel,canList){
    const row=i=>seq[index+i],single=i=>row(i)?.nodes.length===1&&row(i).nodes[0];
    const listed=row(0).text==='Bonus :';
    const boxes=listed?[single(3),single(6)]:[single(1),single(4)];
    if(!boxes.every((box,i)=>roundSpoiler(box)&&trim(box.firstElementChild.textContent)===(i?'liste exclue':'spoiler')))return;
    let last,rows;
    if(listed){
      const lists=[single(1),single(4),single(7)];
      if(!row(0).nodes.every(safeSkill)||row(2)?.text||row(5)?.text||row(8)?.text||!/^Butin\s*:/.test(row(9)?.text)||
         !lists.every((ul,i)=>canList(ul)&&ul.children.length===1&&is(ul.firstChild,'li')&&
           is(ul.firstChild.firstChild,'em')&&ul.firstChild.firstChild.textContent===['Enfouissement','Faim insatiable','Célérité'][i]))return;
      rows=lists.map(ul=>({parts:Array.from(ul.firstChild.childNodes,archiveCopy),unknown:true}));
      if(/\[Imblocable\]$/.test(row(4).text))rows[1]={parts:rows[1].parts,imblocable:true};
      last=lists[2];
    }else{
      if(!/^Bonus : Enfouissement : .+\[Annulé par Equinoxe\]$/.test(row(0).text)||
         !/^Faim insatiable :/.test(row(2)?.text)||!/^De plus, si le joueur .+\[Imblocable\]$/.test(row(3)?.text)||
         !/^\[Mode hardcore :/.test(row(5)?.text)||!/^Rapidité\s*:/.test(row(6)?.text)||!/^Butin\s*:/.test(row(7)?.text)||
         ![0,2,3,5,6].every(i=>row(i).nodes.every(safeSkill))||row(0).nodes[0].nodeType!==3)return;
      const parts=i=>row(i).nodes.map(archiveCopy);
      rows=[{parts:parts(0),blocked:true},{parts:parts(2),imblocable:true},{parts:parts(6),unknown:true}];
      rows[0].parts[0].data=rows[0].parts[0].data.replace(/^Bonus : /,'');
      rows[1].parts.push(boxes[0].ownerDocument.createElement('br'),...parts(3),boxes[1],...parts(5));
      last=row(6).nodes.at(-1);
    }
    rows[0].parts.push(boxes[0]);
    if(listed)rows[1].parts.push(boxes[1]);
    return {last,none:false,rows,opaque:boxes,label:capLabel()};
  }
  // Le juge a laissé les sauts de ligne dans les couleurs des quatre
  // adversaires, puis a publié le duel suivant dans deux blocs justifiés.
  function repairStyxArchive(root){
    const duel=archiveHas(root,'duelStyx');
    if(!duel&&!archiveHas(root,'compagnonFaustus')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    if(duel){
      const [headline,br,section]=frame.childNodes,title=headline?.firstChild,body=section?.firstChild;
      if(frame.childNodes.length!==3||!line(br)||![headline,section].every(n=>is(n,'div[align="justify"]')&&
         n.attributes.length===1&&n.childNodes.length===1&&visibleMarker(n,root))||
         !is(title,'div[align="center"]')||title.attributes.length!==1||title.children.length||title.textContent!=='Combat Styx - Varel'||
         !is(body,'span[style]')||body.attributes.length!==1||body.getAttribute('style')!=='font-size: 12px; line-height: normal'||
         !visibleMarker(body,root)||body.querySelectorAll('font').length!==15||
         !Array.from(body.children).every(n=>is(n,'br,u,i,font')&&!n.children.length))return;
      rememberChildren(root,frame,headline,section,body);
      headline.replaceWith(title);section.replaceWith(...body.childNodes);
      return;
    }
    const names=Array.from(frame.children).filter(n=>is(n,'strong')&&/ ivre fan de /.test(n.textContent));
    if(names.length!==4||!is(step(names[0],'previousSibling'),'font[color="orange"]')||
       !Array.from(frame.children).some(n=>is(n,'div[align="center"]')&&n.textContent==='VERSUS'&&visibleMarker(n,root)))return;
    const fonts=Array.from(frame.children).filter(n=>is(n,'font')&&(names[0].compareDocumentPosition(n)&4));
    if(fonts.length!==12||fonts.some((f,i)=>f.attributes.length!==1||!visibleMarker(f,root)||
       f.getAttribute('color')!==['#009933','#ffcc00','#ff0000'][i%3]||!/^\d{1,5}$/.test(f.textContent)||
       f.firstChild?.nodeType!==3||f.children.length>2||!Array.from(f.childNodes).slice(1).every(n=>line(n)&&!n.attributes.length)||
       (i%3===0?f.previousSibling!==names[i/3]:f.previousSibling?.nodeType!==3||
        trim(f.previousSibling.data)!==(i%3===1?'vitesse':'dégâts'))))return;
    rememberChildren(root,frame,...fonts);
    for(const f of fonts)if(f.children.length)f.after(...f.children);
  }
  function confirmedRescue(rows,headings){
    const names=['Selsya Åsa','Grabuge','Théodred de Valdoré','Guivre géante'];
    if(rows.length!==4||headings.size!==1||rows.some((r,i)=>r.name.textContent!==names[i]||
       !r.health.typed||!r.fields.every(f=>f.typed)))return false;
    const gap=range(rows[2].nodes.at(-1),rows[3].nodes[0]);
    return gap.some(n=>is(n,'div')&&!n.children.length&&n.textContent==='Contre'&&!displayHidden(n));
  }
