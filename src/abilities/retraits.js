  // La barre rouverte après le dernier pouvoir peut contenir une seule
  // puce. La remettre sur son texte, sans la qualifier d'utilisée.
  function finalCrossedPower(root,card,state,list,bar){
    const previous=list.lastElementChild;
    if(!is(bar,strike)||bar.attributes.length||displayHidden(bar)||step(bar)||
       bar.childNodes.length!==2||!line(bar.firstChild)||bar.firstChild.attributes.length||
       !is(previous,'li.capacité_spéciale.utilisée')||previous.childNodes.length!==1||
       !is(previous.firstChild,strike)||displayHidden(previous)||!struckPower(previous))return;
    const item=bar.lastChild;
    if(!nativeContinuation(item)||item.className!=='capacité_spéciale'||!simpleTitle(item.firstChild)||
       item.firstChild.attributes.length||item.childNodes.length!==2||!description(item.lastChild)||
       rawOpening.test(item.textContent)||/\[|\]/.test(item.lastChild.data))return;
    const children=Array.from(item.childNodes),original=Array.from(bar.childNodes);
    const anchor=root.ownerDocument.createComment('');
    saveRepair(root,()=>{
      item.replaceChildren(...children);bar.replaceChildren(...original);anchor.replaceWith(bar);
    });
    bar.replaceWith(anchor);bar.replaceChildren(...children);item.append(bar);
    state.resumedStates=new Map([[item,'unknown']]);
    list.append(item);
    return true;
  }
  // Deux rubriques entières après des statistiques barrées. Les puces
  // intermédiaires portent leur propre classe. Aucun état n'est déduit
  // du retrait du combattant ou des deux phrases sans balisage.
  function splitRetiredPowers(root,card,state,label){
    if(!card.dataset.empty||!abilityHeading(label)||!visibleMarker(label,root)||
       !retiredHeading(state)?.untitled||!line(label.previousSibling))return;
    const following=n=>{
      if(!line(n?.nextSibling))return;
      let p=n.nextSibling;
      while(neutralBreak(p))p=p.nextSibling;
      return p;
    };
    const effect=node=>{
      if(!description(node)||rawProtected?.has(node)||/[\[\]<>\n]/.test(node.data))return;
      const entry=legacyTextEntry(node.data);
      if(entry?.unknown&&!entry.note)return entry.text;
    };
    const first=label.nextSibling,head=effect(first);
    if(!head||!/^[^:]+:\s*Le (?:propriétaire|porteur|joueur) peut\b.+\bpar (?:combat|tour)\b/i.test(head))return;
    const a=following(first),b=following(a);
    for(const n of [a,b]){
      if(!is(n,'li.capacité_spéciale.utilisée')||n.attributes.length!==1||n.classList.length!==2||
         n.childNodes.length!==1||!description(n.firstChild)||displayHidden(n)||rawOpening.test(n.textContent)||
         !legacyTextEntry(n.textContent)?.imblocable)return;
    }
    const note=following(b),second=following(note);
    if(!abilityText(note,/^Compétences débloquées\s*:\s*(?:\.{2,}|…)$/i)||rawProtected?.has(note)||
       !abilityHeading(second)||trim(second.textContent)!==trim(label.textContent)||!visibleMarker(second,root))return;
    const end=second.nextSibling,tail=effect(end),next=following(end);
    if(!tail||!/^[^:]+:\s*(?:CC|CR|EC)\s*[+−-]\s*\d{1,3}%\.?$/i.test(tail)||
       !is(next,'[data-fdc]')||!originals.has(next)||displayHidden(next))return;
    const nodes=range(card.nextSibling,end);
    if(!nodes.length||unsafe(nodes)||!range(card,label).slice(1,-1).every(neutralBreak))return;
    const doc=root.ownerDocument,plain=text=>{
      const li=doc.createElement('li');li.dataset.fdcLegacyState='unknown';li.textContent=text;return li;
    };
    const before=doc.createElement('ul'),after=doc.createElement('ul'),info=doc.createElement('li');
    state.nodes.push(...nodes);
    for(const n of nodes)n.remove();
    info.dataset.fdcLegacyNote='1';info.append(note);
    before.append(plain(head),a,b,info);after.append(plain(tail));
    card.append(label,before,second,after);delete card.dataset.empty;
    return true;
  }
