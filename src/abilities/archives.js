  // La classe bloquée porte parfois, à elle seule, une invocation complète.
  // Sans prose préalable ce n'est pas une nouvelle fiche autonome. Conserver
  // la puce entière, son état et ses chiffres sans ajouter de vitesse au camp.
  function blockedSummon(item){
    if(!is(item,'li.capacité_spéciale.bloquée')||item.classList.length!==2||
       item.attributes.length!==1||displayHidden(item)||item.children.length!==8||
       !is(step(item),'.combat-séparation')||!versus(step(item).textContent)||displayHidden(step(item)))return false;
    const [name,hp,br1,s,speed,br2,d,damage]=item.children;
    const pair=(a,b)=>a.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(a.nextSibling.data)&&a.nextSibling.nextSibling===b;
    return item.firstChild===name&&is(name,'strong.invocation')&&name.textContent.trim()&&item.lastChild===damage&&
      [br1,br2].every(n=>line(n)&&!n.attributes.length)&&br1.nextSibling===s&&br2.nextSibling===d&&
      [name,hp,s,speed,d,damage].every(n=>n.attributes.length===1&&n.classList.length===1&&!n.children.length&&!displayHidden(n))&&
      [hp,speed,damage].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&/^\d{1,8}$/.test(n.textContent.trim()))&&
      step(hp)===s&&step(speed)===d&&pair(name,hp)&&pair(s,speed)&&pair(d,damage)&&
      is(s,header)&&trim(s.textContent)==='vitesse'&&is(d,header)&&trim(d.textContent)==='dégâts';
  }
  function archivedAbilityEnd(n){
    return !n||boundary(n)||is(n,header)&&lootHeading.test(n.textContent)||
      bareName(n)&&stat(step(n))==='vitalité'||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature');
  }
  // Certaines archives répètent le libellé à chaque ligne. Ne reconnaître
  // qu'une suite décrite de bout en bout, y compris les lignes barrées.
  function repeatedArchiveRows(label,first){
    if(!abilityText(first,/^:\s*\S/)||!line(first.nextSibling))return;
    const rows=[];
    let n=label,last;
    while(rows.length<40&&n){
      const cross=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
        !n.firstChild.attributes.length&&n.firstChild.childNodes.length===2;
      const title=cross?n.firstChild.firstChild:n;
      if(!abilityHeading(title)||trim(title.textContent)!==trim(label.textContent)||displayHidden(title))break;
      const part=title.nextSibling;
      if(!abilityText(part,/^:\s*\S/)||!cross&&part.nextSibling&&!line(part.nextSibling))return;
      const text=part.data.trim().replace(/^:\s*/,'');
      const roll=/^Utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(text);
      const music=/^Grand instrument à corde\s*\(\d{1,2} partitions?\)\s*;?$/i.test(text);
      const value=legacyTextEntry(text);
      if(!roll&&!music&&!value)return;
      if(cross)rows.push({parts:[n],unknown:true});
      else rows.push(roll||music?{note:true,text}:value);
      last=cross?n:part;n=step(last);
      if(music&&detailBlock(n)&&/^partitions?$/i.test(trim(n.firstElementChild.textContent))){
        rows[rows.length-1]={note:true,parts:[text,n]};last=n;n=step(last);
        if(is(n,'a.mentiontag')&&abilityText(n.nextSibling,/^est le plus rapide, il débute le combat\.?$/i)&&rows.length>=2)return {label,last,rows};
      }
    }
    if(rows.length<2||!archivedAbilityEnd(n))return;
    return {label,last,rows};
  }
  // Forumactif remplace parfois l’image d’une lame par son alt. Lire la
  // même notation dans les deux cas, sans fusionner les nœuds du message.
  const suitImage=n=>is(n,'img.emojione')&&/^[♠♥♦♣]$/u.test(n.alt)&&!displayHidden(n)&&
    Array.from(n.attributes).every(a=>/^(?:class|title|width|height|src|alt|loading)$/.test(a.name));
  const suitLine=nodes=>nodes.map(n=>is(n,'img')?n.alt:n.textContent).join('').trim();
  // Les étoiles introduisent une capacité, jamais un commentaire libre.
  // Une liste mal terminée reste entièrement native. La lecture se limite
  // aux nœuds de surface, sans lire les pouvoirs cachés dans les spoilers.
  function starredArchiveRows(label,first){
    if(!star(first))return;
    const rows=[];
    let cursor=first,last,variant=false;
    const name=n=>is(n,'span.invocation,strong[class]')&&n.attributes.length===1&&n.classList.length===1&&
      !stat(n)&&!n.matches(excluded+','+header+',.titre,.titre2,.combat-séparation,.bestiaire-séparation,.equipe')&&!n.children.length&&!displayHidden(n)&&n.textContent.trim();
    const completed=n=>abilityText(n,/^\[(?:fait|appliqué)\]$/i)||is(n,'font[color]')&&n.attributes.length===1&&
      !n.children.length&&/^\[(?:fait|appliqué)\]$/i.test(n.textContent.trim());
    while(rows.length<60&&star(cursor)){
      const title=cursor.nextSibling,desc=title?.nextSibling;
      if(!oldTitle(title)||title.children.length||desc?.nodeType!==3||desc.data.includes('\n'))return;
      const speed=/^vitesse$/i.test(trim(title.textContent));
      const parts=[title,desc];
      let end=desc,used=false;
      if(speed&&/^\s*:\s*attaque deux fois sur\s*:?\s*$/i.test(desc.data)){
        do{
          const target=end.nextSibling,stop=target?.nextSibling;
          if(!name(target)||!abilityText(stop,/^[.,]$/)||parts.length>42)return;
          parts.push(target,stop);end=stop;
        }while(end.data.trim()===',');
        variant=true;
      }else if(speed){
        // Sans effet publié, conserver le nom isolé comme texte sans état.
        if(!abilityText(desc,/^:$/)||!boundary(step(desc)))return;
        variant=true;
      }else if(abilityText(desc,/^:$/)){
        let next=desc.nextSibling;
        if(line(next)&&!next.attributes.length){
          const icon=next.nextSibling;
          if(rawProtected?.has(icon))return;
          if(abilityText(icon,/^[♠♥♦♣]\s*:$/u))parts.push(next,icon);
          else if((suitImage(icon)||abilityText(icon,/^[♠♥♦♣]$/u))&&
                  abilityText(icon.nextSibling,/^:$/)&&!rawProtected?.has(icon.nextSibling))
            parts.push(next,icon,icon.nextSibling);
          else return;
          next=parts.at(-1).nextSibling;
        }
        if(is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&
           !next.firstChild.attributes.length&&!next.firstChild.children.length&&next.firstChild.textContent.trim()){
          end=next.nextSibling;
          if(end?.nodeType===3&&!end.data.trim()){parts.push(next,end);end=end.nextSibling}
          else parts.push(next);
          if(!completed(end))return;
          parts.push(end);used=true;
        }else{
          for(let i=0;i<3&&is(next,'dl.codebox.spoiler');i++){
            const caption=detailBlock(next);
            if(!caption||!/^(?:spoiler|l['’]effet varie selon (?:le tour|la lame))$/i.test(trim(caption.textContent)))return;
            parts.push(next);end=next;next=next.nextSibling;
          }
          if(end===desc)return;
        }
        variant=true;
      }else if(abilityText(desc,/^CC\s*\+\d{1,3}%$/i))variant=true;
      else if(!oldDescription(title,desc))return;
      if(end.nextSibling&&!line(end.nextSibling)&&!(is(end,'dl')&&star(end.nextSibling)))return;
      rows.push(used?{parts,used:true}:is(end,'dl')?{parts,unknown:true}:oldFormattedRow(parts,true));
      last=end;cursor=step(last);
    }
    if(variant&&archivedAbilityEnd(cursor))return {label,last,rows};
  }

  // Dans ces tirages, les deux cœurs sont intégrés dans une phrase.
  // Restituer les images du forum, y compris leurs attributs, au démontage.
  function repairTarotHearts(root){
    if(!archiveHas(root,'coeursTarot')||!archiveContext(root)||!newFormatAllowed(root))return;
    const hearts=Array.from(root.querySelectorAll('img.emojione'));
    if(hearts.length!==2)return;
    for(const [i,heart] of hearts.entries()){
      const before=heart.previousSibling,title=before?.previousSibling,after=heart.nextSibling;
      if(!suitImage(heart)||heart.alt!=='♥'||!visibleMarker(heart,root)||!plainEmphasis(title)||
         key(title.textContent)!==['tarolex doré','tarot toro'][i]||!star(title.previousSibling)||
         before.nodeType!==3||!/^\s*:\s*si la lame piochée est\s*$/i.test(before.data)||
         after?.nodeType!==3||!/^, (?:les alliés perdent|invoque une) /i.test(after.data))return;
    }
    for(const icon of hearts){
      const glyph=root.ownerDocument.createTextNode(icon.alt);
      saveRepair(root,()=>glyph.replaceWith(icon));
      icon.replaceWith(glyph);
    }
  }
