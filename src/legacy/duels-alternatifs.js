  // Un VS en gras ne sert de séparation que si les deux fiches renvoient à
  // des profils ou à des entrées du règlement, avec des triplets complets.
  function repairProfileDuel(root){
    const rules=Array.from(root.querySelectorAll('strong:not([class])')).filter(n=>
      !n.attributes.length&&!n.children.length&&versus(n.textContent)&&line(n.nextSibling)&&
      visibleMarker(n,root)&&!n.closest('li,ol,ul')&&
      (line(n.previousSibling)||blank(n.previousSibling)&&line(n.previousSibling.previousSibling)));
    if(rules.length!==1)return;
    const sep=rules[0],actors=Array.from(root.querySelectorAll(vital));
    if(actors.length<2||actors.some(hp=>hp.parentNode!==sep.parentNode||!parse(hp,root)))return;
    const first=actors[0],second=actors[1];
    if(!range(first,sep).length||!range(sep,second).length||step(sep)!==second.previousElementSibling)return;
    for(const hp of [first,second]){
      const name=hp.previousElementSibling,link=name?.firstChild;
      if(!bareName(name)||name.childNodes.length!==1||!is(link,'a[href]')||link.children.length||
         !/^((?:https:\/\/www\.lemondededuralas\.org)?\/u\d+|https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\p{L}\w-]+)$/u.test(link.getAttribute('href')))return;
    }
    const rule=root.ownerDocument.createElement('div');rule.className='combat-séparation';
    rule.textContent=sep.textContent;
    saveRepair(root,()=>rule.replaceWith(sep));sep.replaceWith(rule);
  }

  // Le code à copier ou la note du juge borne le duel. Laisser ce bloc
  // entier hors des deux fiches, même si sa copie contient des chiffres.
  function prepareDuelEffects(root,heads,sep){
    const [left,right]=heads;
    if(step(sep)!==right.previousElementSibling||!heads.every(hp=>/\d/.test(hp.textContent)))return;
    function sequence(hp){
      const field=legacyTriplet(hp,true),label=step(field?.last);
      if(!abilityHeading(label)||!combatDetail(label)||!abilityText(label.nextSibling,/^:$/)||
         !range(field.name,field.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return;
      const rows=[];
      let n=label.nextSibling.nextSibling,last;
      while(plainEmphasis(n)&&!n.children.length&&rows.length<60){
        const entry=legacyTextEntry(n.textContent);
        if(!entry||entry.note||!visibleMarker(n,root)||!line(n.nextSibling))return;
        const {text,...flags}=entry;
        rows.push({parts:[n],...flags});
        last=n;
        do{n=n.nextSibling}while(neutralBreak(n));
      }
      if(rows.length)return {effects:{label,last,rows},next:n};
    }
    const b=sequence(right),tail=b?.next;
    if(!tail||displayHidden(tail)||publishedBefore2024(root))return;
    const code=is(tail,'code,pre,dl.codebox')&&!is(tail,'.spoiler,.quote')&&
      (!tail.attributes.length||tail.attributes.length===1&&tail.className==='codebox');
    const note=is(tail,'div')&&!tail.attributes.length&&!tail.children.length&&tail.textContent.trim()&&
      visibleMarker(tail,root)&&!step(tail);
    if(!code&&!note)return;
    const a=sequence(left);
    if(a?.next!==sep)return;
    for(const {effects} of [a,b]){
      preparedAbilityRows.set(effects.label,effects);
      saveRepair(root,()=>preparedAbilityRows.delete(effects.label));
    }
  }

  function repairDuelPair(root){
    const heads=Array.from(root.querySelectorAll(vital));
    if(heads.length===3)return repairMisspelledList(root,heads);
    if(heads.length!==2)return;
    const [left,right]=heads;
    const valid=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol')&&!unsafe([n]);
    const titled=Array.from(root.querySelectorAll('.titre')).find(n=>valid(n)&&
      /\bduel\b/i.test(n.textContent)&&(n.compareDocumentPosition(left)&4));
    if(!titled||!heads.every(hp=>valid(hp)&&bareName(hp.previousElementSibling)&&valid(hp.previousElementSibling)))return;
    const start=left.parentNode===right.parentNode?left:left.parentNode;
    const rules=Array.from(root.querySelectorAll(historical)).filter(n=>opposition(n)&&simpleRule(n)&&valid(n)&&
      (!n.textContent.trim()||versus(n.textContent))&&range(start,n).length&&range(n,right).length);
    if(rules.length!==1)return;
    const sep=rules[0];
    // Un div de titre refermé juste après les PV peut couper le premier
    // combattant en deux. Limiter la reprise à cette frontière exacte.
    const block=left.parentNode,name=left.previousElementSibling;
    if(block!==right.parentNode&&block.parentNode===right.parentNode&&
       is(block,'div')&&!block.attributes.length&&block.lastChild===left&&
       line(name.previousSibling)&&is(block.firstChild,'div.titre')&&valid(block.firstChild)&&
       is(block.nextSibling,header)&&trim(block.nextSibling.textContent)==='vitesse'&&
       /^\s*\d+\s*\/\s*\d+\s*$/.test(left.textContent)&&parse(right,root)){
      const members=range(name,left);
      if(members.length!==3||members[1].nodeType!==3||!/^\s*:\s*$/.test(members[1].data))return;
      const before=root.ownerDocument.createElement('br'),after=root.ownerDocument.createElement('br');
      block.after(before,...members,after);
      const cap=step(legacyTriplet(left)?.last),bar=step(cap);
      let list;
      if(is(cap,header)&&trim(cap.textContent)==='capacités spéciales'&&valid(cap)&&
         is(bar,'span')&&!bar.attributes.length&&bar.childNodes.length===1&&
         is(bar.firstChild,strike)&&!bar.firstChild.attributes.length&&!bar.firstChild.children.length&&
         bar.textContent.trim()&&bar.textContent.length<250&&step(bar)===sep&&line(bar.nextSibling)){
        list=root.ownerDocument.createElement('ul');
        const li=root.ownerDocument.createElement('li');
        bar.before(list);list.append(li);li.append(bar);
      }
      const undo=()=>{if(list)list.replaceWith(bar);before.remove();after.remove();block.append(...members)};
      if(!parse(left,root)){undo();return}
      saveRepair(root,undo);
      return;
    }
    if(heads.some(hp=>hp.parentNode!==sep.parentNode))return;
    prepareDuelEffects(root,heads,sep);
    // Deux anciens modèles placent les dégâts avant la vitesse ou réutilisent
    // par erreur la classe de vitesse. Vérifier les deux adversaires à la fois.
    const simple=n=>is(n,'span,strong')&&n.attributes.length===1&&!n.children.length&&valid(n);
    function pair(hp){
      if(!simple(hp)||integer(hp.textContent)===null)return;
      const end=readField(hp,null,'vitalité').end,a=step(end),one=step(a);
      if(!simple(one)||!line(end.nextSibling)||end.nextSibling.attributes.length||end.nextSibling.nextSibling!==a)return;
      const last=readField(one,a,stat(one)).end,b=step(last),two=step(b);
      if(![a,one,b,two].every(simple)||!is(a,header)||!is(b,header)||!line(last.nextSibling)||last.nextSibling.attributes.length||last.nextSibling.nextSibling!==b||
         [a,b].some(n=>n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==step(n))||
         [one,two].some(v=>integer(v.textContent)===null)||two.nextSibling&&(!line(two.nextSibling)||two.nextSibling.attributes.length))return;
      if(trim(a.textContent)==='dégâts'&&trim(b.textContent)==='vitesse'&&stat(one)==='dégâts'&&stat(two)==='vitesse')
        return {reverse:true,a,b,two};
      if(trim(a.textContent)==='vitesse'&&trim(b.textContent)==='dégâts'&&stat(one)==='vitesse'&&stat(two)==='vitesse'&&
         one.className===two.className&&two.className==='vitesse'&&one===last&&
         (hp===left?step(two)===sep:!step(two)||step(two).nodeType===3&&/^\s*\([^()\n]{1,140}\)\s*$/.test(step(two).data)&&!step(step(two))))
        return {reverse:false,two};
    }
    const pairings=heads.map(pair);
    if(pairings.every(Boolean)&&pairings[0].reverse===pairings[1].reverse){
      // Si les deux classes sont identiques, les deux noms et leur ordre
      // dans le titre doivent aussi confirmer cette structure de duel.
      if(!pairings[0].reverse){
        const names=heads.map(hp=>key(hp.previousElementSibling.textContent));
        const match=/^\[duel\] (.{1,100}) contre (.{1,100}?)\s*(?:- t\d{1,3})?$/.exec(key(titled.textContent));
        if(!match||names[0]===names[1]||names.some((n,i)=>n!==match[i+1]))return;
      }
      for(const row of pairings){
        if(row.reverse){
          const nodes=range(row.b,row.two),br=row.b.previousSibling,inserted=root.ownerDocument.createElement('br');
          if(line(row.two.nextSibling)){
            nodes.push(row.two.nextSibling);
            saveRepair(root,()=>br.after(...nodes));row.a.before(...nodes);
          }else{
            saveRepair(root,()=>{inserted.remove();br.after(...nodes)});
            row.a.before(...nodes,inserted);
          }
        }else{
          saveRepair(root,()=>row.two.className='vitesse');
          row.two.className='dégâts';
        }
      }
      return;
    }
    // Une liste de capacités sans en-tête accompagne parfois chaque adversaire.
    const lists=heads.map(hp=>step(legacyTriplet(hp)?.last));
    if(lists.every(ul=>is(ul,'ul')&&!ul.attributes.length&&ul.children.length&&visibleMarker(ul,root)&&!unsafe([ul])&&
      Array.from(ul.childNodes).every(n=>blank(n)||legacyPlainItem(n)&&is(n.firstChild,'em')&&
        !n.firstChild.attributes.length&&!n.firstChild.children.length&&n.firstChild.nextSibling?.nodeType===3&&
        /^\s*(?:\([^()]{1,70}\)\s*)?:\s*\S/.test(n.firstChild.nextSibling.data)))){
      for(const ul of lists){
        const title=root.ownerDocument.createElement('span');
        title.className='bestiaire-champ';title.textContent='Capacités spéciales';
        saveRepair(root,()=>title.remove());ul.before(title);
      }
    }
  }
  // Un guillemet final introduit par l’ancien éditeur invalide ici toutes
  // les classes de la liste. Une ligne de Mirage ne doit pas devenir un acteur.
  function repairMisspelledList(root,heads){
    const [left,hp,right]=heads,name=hp.previousElementSibling,sep=step(hp),block=name?.parentElement;
    if(!is(name,'span.bestiaire-name')||name.attributes.length!==1||name.children.length||
       !visibleMarker(name,root)||trim(name.textContent)!=='mirage'||!line(name.previousSibling)||
       name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
       hp.attributes.length!==1||hp.children.length||!line(hp.nextSibling)||
       !is(sep,'div.combat-séparation')||!versus(sep.textContent)||!simpleRule(sep)||!visibleMarker(sep,root)||
       !range(left,name).length||!range(sep,right).length||!heads.every(n=>visibleMarker(n,root)&&integer(n.textContent)!==null)||
       block.closest('ul,li,ol')||!is(block.firstChild,'div.titre')||!visibleMarker(block.firstChild,root)||
       !/\bduel\b/i.test(block.firstChild.textContent)||!legacyTriplet(left)||!legacyTriplet(right))return;
    const items=Array.from(block.querySelectorAll('li'));
    if(!items.length||items.some(item=>item.parentNode!==block||item.className!=='capacité_spéciale"'||
        item.attributes.length!==1||!visibleMarker(item,root)||!is(item.firstChild,'em')||unsafe([item]))||
       !items.some(n=>trim(n.firstChild.textContent)==='mirage'&&/^Mirage\s*:\s*Crée une image rémanente/i.test(n.textContent.trim())&&
                       range(left,n).length&&range(n,name).length))return;
    const effect=root.ownerDocument.createElement('strong');
    effect.className='bestiaire-nom';effect.textContent=name.textContent;
    const undo=()=>{effect.replaceWith(name);for(const n of items)n.className='capacité_spéciale"'};
    name.replaceWith(effect);for(const n of items)n.className='capacité_spéciale';
    if(!parse(left,root)||!parse(right,root)){undo();return}
    saveRepair(root,undo);
  }
