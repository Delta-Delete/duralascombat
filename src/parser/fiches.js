  // La copie à destination de l'arbitre borne la fiche. Son contenu peut
  // provenir d'un autre personnage et ne sert jamais de source de valeurs.
  function profileCode(n){
    return is(n,'dl.codebox')&&n.className==='codebox'&&n.attributes.length===1&&!displayHidden(n)&&
      is(n.firstElementChild,'dt')&&is(n.lastElementChild,'dd.code');
  }
  // Avancer d'une ligne sans franchir de texte, de balise BBCode brute
  // ou de saut de ligne portant un attribut.
  function profileNext(node){
    let n=node.nextSibling;
    if(!line(n))return;
    while(line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim())n=n.nextSibling;
    return n;
  }
  // Une liste de tirets placée dans une seule italique. Valider toutes les
  // lignes avant d'extraire les titres et les valeurs colorées d'origine.
  function profileBullets(box){
    const rows=[];
    let n=box.firstChild;
    while(n&&rows.length<40){
      const name=n.nextSibling;
      if(!abilityText(n,/^[-–—]$/)||!is(name,'strong')||name.attributes.length||
         name.children.length||!description(name.nextSibling))return;
      const parts=[name];
      n=name.nextSibling;
      while(n&&!line(n)){
        if(parts.length>=30||n.nodeType!==3&&(!is(n,'font[color]')||n.children.length||
           n.attributes.length!==1||!/^#[0-9a-f]{6}$/i.test(n.getAttribute('color'))))return;
        parts.push(n);n=n.nextSibling;
      }
      const entry=legacyTextEntry(parts.map(p=>p.textContent).join(''));
      if(!entry||entry.note)return;
      const {text,...flags}=entry;
      rows.push({parts,...flags});
      if(n){
        if(n.attributes.length)return;
        n=n.nextSibling;
      }
    }
    if(!n&&rows.length>=2)return rows;
  }
  function profileAbilities(root,label,parents){
    if(!abilityHeading(label)||!line(label.previousSibling)||!combatDetail(label)||
       !visibleMarker(label,root)||label.closest('li,ul,ol'))return;
    const first=step(label);
    if(is(first,'i')&&!first.attributes.length&&visibleMarker(first,root)&&profileCode(profileNext(first))&&
       abilityText(label.nextSibling,/^:$/)&&profileNext(label.nextSibling)===first){
      const rows=profileBullets(first);
      if(!rows)return;
      parents.push(first);
      return {label,last:first,rows};
    }
    if(first!==label.nextSibling||!abilityText(first,/^:\s*\S/)||rawProtected?.has(first))return;
    const text=first.data.trim().replace(/^:\s*/,'');
    const next=profileNext(first);
    if(/^[-–—]\s*\/$/.test(text)&&profileCode(next))return {last:first,none:true};
    // Un dé est une précision. La capacité nommée qui suit conserve son
    // texte et, en l'absence de marqueur explicite, reste sans pictogramme.
    if(/^Peut utiliser le dé\s*[-–—]\s*[\p{L} ’'-]{1,60}\.(?: Peut également [^:\n\[\]]{1,150}\.)?$/iu.test(text)&&
       next?.nodeType===3&&!rawProtected?.has(next)&&profileCode(profileNext(next))){
      const entry=legacyTextEntry(next.data);
      if(entry&&!entry.note)return {label,last:next,rows:[{text,note:true},entry]};
    }
    // Une seconde rubrique annonce le livre de partitions. Laisser le
    // spoiler entier à sa place et ne lire aucun effet dans son contenu.
    if(!abilityHeading(next)||!combatDetail(next)||!visibleMarker(next,root))return;
    const note=next.nextSibling;
    if(!abilityText(note,/^:\s*Grand instrument à cordes?\s*\(\d{1,2} partitions?\)\s*;?$/i))return;
    const book=profileNext(note),heading=detailBlock(book),entry=legacyTextEntry(text);
    if(entry&&!entry.note&&heading&&/^partitions?$/.test(trim(heading.textContent))&&profileCode(profileNext(book)))
      return {label,last:note,rows:[entry,{text:note.data.trim().replace(/^:\s*/,''),note:true}]};
  }

  // Ne pas faire sortir une nouvelle fiche ou un extrait caché de la puce.
  // Après le bloc de code, seul le relevé d'équipement ordinaire est attendu.
  function profileEnd(code){
    if(!profileCode(code))return false;
    const title=step(code);
    if(title&&(!is(title,'div[align="center"]')||title.attributes.length!==1||
       title.childNodes.length!==1||!is(title.firstChild,'strong')||title.firstChild.attributes.length||
       title.firstChild.children.length||!/^[eé]quipements?$/.test(trim(title.textContent))))return false;
    for(let n=code.nextSibling;n;n=n.nextSibling){
      if(rawProtected?.has(n))return false;
      if(n===title||n.nodeType===3||line(n)&&!n.attributes.length||
         is(n,'strong')&&!n.attributes.length&&!n.children.length&&!rawOpening.test(n.textContent))continue;
      return false;
    }
    return true;
  }
  // La dernière puce peut avoir absorbé une invocation, le code à copier
  // et l'équipement. Ne la scinder qu'après une description, deux retours
  // et un triplet numérique complet. La copie et la suite restent hors HUD.
  function repairProfileInvocation(root){
    if(!archiveContext(root))return;
    for(const name of root.querySelectorAll('li.capacité_spéciale > strong.invocation')){
      const item=name.parentElement,block=item.parentElement;
      if(!is(block,'div')||!active(block)||block.closest('li,ol,ul')||step(item)||
         !newFormatAllowed(item)||item.className!=='capacité_spéciale'||item.attributes.length!==1||
         !oldDescription(item.firstChild,item.firstChild?.nextSibling)||displayHidden(item)||unsafe([item])||
         rawOpening.test(item.firstChild.textContent)||rawProtected?.has(item.firstChild.nextSibling))continue;
      const begin=item.firstChild.nextSibling.nextSibling;
      if(!line(begin)||begin.attributes.length||!line(begin.nextSibling)||begin.nextSibling.attributes.length||
         begin.nextSibling.nextSibling!==name||siegeEngine(name.textContent))continue;
      const hp=step(name),row=legacyTriplet(hp);
      if(!row||row.name!==name||!profileEnd(profileNext(row.last)))continue;
      const triplet=range(name,row.last);
      if(triplet.some(n=>line(n)?n.attributes.length:n.nodeType!==1&&!blank(n)))continue;
      const elements=triplet.filter(n=>n.nodeType===1&&!line(n));
      if(elements.length!==6||elements.some(n=>n.children.length||n.attributes.length!==1||
         n.classList.length!==1||displayHidden(n))||![hp,elements[3],row.last].every((n,i)=>
           stat(n)===['vitalité','vitesse','dégâts'][i]&&/^\d{1,8}$/.test(n.textContent.trim())))continue;
      let caption=step(item,'previousSibling');
      while(nativeContinuation(caption))caption=step(caption,'previousSibling');
      if(!abilityHeading(caption)||!visibleMarker(caption,root))continue;
      const damage=step(caption,'previousSibling');
      let owner=damage;
      for(let i=0;i<4;i++)owner=step(owner,'previousSibling');
      if(stat(damage)!=='dégâts'||stat(owner)!=='vitalité')continue;
      const tail=range(begin,item.lastChild);
      item.after(...tail);
      let accepted=false;
      try{
        const main=parse(owner,root,null,true),summon=parse(hp,root,null,true);
        accepted=!!(main?.label===caption&&main.loose?.at(-1)===item&&summon?.name===name&&
          summon.nodes.at(-1)===row.last&&summon.none&&!summon.partial);
      }finally{
        if(accepted)saveRepair(root,()=>item.append(...tail));
        else item.append(...tail);
      }
    }
  }
