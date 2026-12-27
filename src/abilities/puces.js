  // Une puce sans signe égal peut annoncer une invocation. Exiger que la
  // description, le titre du spoiler et la carte désignent le même nom.
  function orphanSummon(root,item,desc){
    const match=/^\s*:\s*Invoque automatiquement une? ([\p{L} ’'-]{2,80}) au début du combat\.?\s*$/iu.exec(desc.data);
    const book=step(desc),heading=detailBlock(book);
    const name=heading&&/^Stats (?:du |de l['’]|de la )(.+?)\s*:?$/i.exec(heading.textContent.trim());
    if(!match||!name||key(name[1])!==key(match[1])||!range(desc,book).slice(1,-1).every(neutralBreak))return;
    const tail=range(book.nextSibling,item.lastChild),embedded=step(book),next=step(item);
    const matches=n=>is(n,'[data-fdc]')&&originals.has(n)&&n.dataset.personnage===key(match[1])&&
      is(n.querySelector('.fdc-head > strong'),'.invocation');
    if(!embedded)return matches(next);
    // Dégager la rubrique « Malus » du spoiler sans lui attribuer d'état.
    const malus=is(embedded,header)&&trim(embedded.textContent)==='malus'&&!embedded.children.length&&
      embedded.attributes.length===1&&!displayHidden(embedded)&&abilityText(embedded.nextSibling,/^:$/)&&
      nativeContinuation(next)&&matches(step(next));
    if(!tail.every(n=>neutralBreak(n)||n===embedded||malus&&n===embedded.nextSibling))return;
    if(!malus){
      const gift=is(next,liSelector)&&simpleTitle(next.firstChild)&&/^Don (?:du |de l['’]|de la )(.+)$/i.exec(next.firstChild.textContent.trim());
      if(!matches(embedded)||!embedded.dataset.empty||embedded.dataset.partial||!gift||
         key(gift[1])!==key(match[1])||!nativeContinuation(next)||!oldDescription(next.firstChild,next.firstChild.nextSibling)||
         !is(step(next),'[data-fdc]')||!originals.has(step(next)))return;
    }
    // Lors de la restauration, la carte imbriquée aura déjà rendu ses nœuds.
    const original=tail.flatMap(n=>originals.get(n)?.nodes.slice()||[n]);
    saveRepair(root,()=>item.append(...original));
    item.after(...tail);
    if(!malus){
      const caption=root.ownerDocument.createElement('span');
      caption.className='bestiaire-champ';caption.textContent='Capacités spéciales';
      addAbilityRun(root,embedded,originals.get(embedded),{caption});
    }
    return true;
  }
  function malformedLastPower(root,card,list,item){
    if(!is(item,'li')||item.attributes.length!==1||displayHidden(item)||!is(list.lastElementChild,liSelector)||
       !simpleTitle(item.firstChild)||item.firstChild.attributes.length||!description(item.firstChild.nextSibling)||
       rawOpening.test(item.firstChild.textContent)||rawProtected?.has(item.firstChild.nextSibling))return;
    const nodes=range(card.nextSibling,item);
    if(!nodes.every(n=>n===item||neutralBreak(n)))return;
    const attr=item.attributes[0],next=step(item);
    let penalty;
    if(/^class["']capacité_spéciale["']$/i.test(attr.name)&&!attr.value){
      if(!orphanSummon(root,item,item.firstChild.nextSibling))return;
      // Le titre seul reste hors carte. Le juge peut avoir marqué le malus
      // actif entre l'annonce et l'invocation concordante déjà vérifiées.
      const caption=step(item);
      if(is(caption,header)&&is(next,'li.capacité_spéciale.active')&&next.classList.length===2&&
         next.childNodes.length===2&&oldDescription(next.firstChild,next.lastChild)&&
         visibleMarker(caption,root)&&!publishedBefore2024(root))
        penalty={caption,after:caption.nextSibling};
    }else{
      // Des guillemets hétérogènes ne déterminent aucun état.
      const turn=is(next,'a.mentiontag')?next.nextSibling:next;
      if(attr.name!=='class'||!/^«\s+capacité_spéciale"$/i.test(attr.value)||item.childNodes.length!==2||
         !nativeContinuation(item,true)||!resumedEnd(next)&&
          !(line(item.nextSibling)&&abilityText(turn,/^[\p{L} ’'&-]{1,100} attaque en premier\.$/iu)&&!step(turn)))return;
    }
    originals.get(card).nodes.push(...nodes);
    for(const n of nodes)n.remove();
    decorate(item,'data-fdc-legacy-state','unknown');
    list.append(item);
    if(penalty)addAbilityRun(root,card,originals.get(card),penalty);
    return true;
  }

  // Un Oracle à zéro PV porte le nom de classe dans un attribut sans
  // signe égal. La carte suivante, son spoiler et le texte de l’invocation
  // doivent désigner le même arbre. Ne pas modifier le nom d’attribut illégal.
  function repairFallenOracle(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    for(const hp of root.querySelectorAll('strike > strong.vitalité')){
      const bar=hp.parentElement,shell=bar.parentElement;
      if(hp.textContent.trim()!=='0'||hp.children.length||bar.attributes.length||
         !is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         !bareName(bar.firstChild)||step(bar.firstChild)!==hp||!visibleMarker(hp,root)||
         !bar.querySelector(fast)||!bar.querySelector('.dégâts')||unsafe([bar]))continue;
      const penalty=bar.lastChild,item=penalty?.previousSibling;
      if(!is(penalty,'li.capacité_spéciale.active')||!is(item,'li')||item.attributes.length!==1||
         item.attributes[0].name!=='class"capacité_spéciale"'||item.attributes[0].value||
         !simpleTitle(item.firstChild)||trim(item.firstChild.textContent)!=='oracle naturel')continue;
      const desc=item.firstChild.nextSibling,box=step(desc),malus=step(box);
      if(!abilityText(desc,/^:\s*Invoque automatiquement un Arbre Vert au début du combat\.$/i)||
         !is(box,'dl.codebox.spoiler')||trim(box.querySelector('dt.spoiler_title')?.textContent||'')!=="stats de l'arbre vert"||
         !is(malus,header)||trim(malus.textContent)!=='malus'||!abilityText(malus.nextSibling,/^:$/)||
         step(malus)||!visibleMarker(malus,root))continue;
      const tree=step(shell)?.firstChild?.firstChild;
      if(!is(tree,'strong.invocation')||trim(tree.textContent)!=='arbre vert'||
         !is(tree.parentNode,strike)||stat(step(tree))!=='vitalité'||!visibleMarker(tree,root))continue;
      saveRepair(root,()=>item.removeAttribute('class'));
      item.className='capacité_spéciale';
      decorate(item,'data-fdc-legacy-state','unknown');
    }
  }
