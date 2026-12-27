  function repairCaptureTail(root){
    if(exactTurn(root,'captureVenin')&&newFormatAllowed(root)){
      const title=root.querySelector('.titre'),box=Array.from(root.querySelectorAll('div.sans_br')).at(-1);
      const label=box?.lastElementChild?.previousElementSibling,text=label?.nextSibling;
      // Forumactif retire les retours du conteneur sans_br avant le démarrage.
      // La liste et le libellé de capture restent deux enfants consécutifs.
      const list=label&&step(label,'previousSibling');
      if(!visibleMarker(title,root)||!/^\[capture\]\s+/i.test(title.textContent)||!is(label,header)||trim(label.textContent)!=='capture'||
         !visibleMarker(label,root)||!is(list,'ul')||!list.children.length||
         !range(list,label).slice(1,-1).every(n=>line(n)||n.nodeType===3&&!n.data.trim())||
         text?.nodeType!==3||!/^\s*:\s*en cas de victoire\b/i.test(text.data)||!is(text.nextSibling,'strong[class]')||
         text.nextSibling.nextSibling!==box.lastChild||box.lastChild.nodeType!==3||!visibleMarker(text.nextSibling,root)||unsafe([box]))return;
      rememberChildren(root,box.parentElement,box);
      box.after(...range(label,box.lastChild));
      return;
    }
    const opponent=sphinxCapture(root);
    if(!opponent)return;
    const label=step(opponent.last),first=step(label),bar=first?.firstChild;
    // Une rayure seule n’explique pas l’état de la capacité.
    if(!is(label,header)||trim(label.textContent)!=='bonus'||!visibleMarker(label,root)||!visibleMarker(first,root)||first.attributes.length)return;
    const crossed=is(first,'span')&&first.childNodes.length===1&&is(bar,'strike')&&!bar.attributes.length&&bar.childNodes.length===2;
    const skill=crossed?bar.firstChild:first,text=skill.nextSibling;
    if(!is(skill,'i')||skill.children.length||trim(skill.textContent)!=='sagesse'||text?.nodeType!==3||
       !/^\s*:\s*\S/.test(text.data)||step(crossed?first:text))return;
    const list=root.ownerDocument.createElement('ul'),li=root.ownerDocument.createElement('li');
    li.className='capacité_spéciale';li.dataset.fdcLegacyState='unknown';
    rememberChildren(root,first.parentElement);
    first.before(list);list.append(li);li.append(first);
    if(!crossed)li.append(text);
  }
