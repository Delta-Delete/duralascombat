  // Les éléments d'origine sont déplacés, sans recopier leurs attributs ou leur contenu.
  function replaceGroup(nodes,markerName,parents=[],tag='div'){
    const doc=nodes[0].ownerDocument,wrap=doc.createElement(tag);
    wrap.setAttribute(markerName,'1');
    const state={nodes,saved:parents.map(p=>[p,Array.from(p.childNodes)])};
    originals.set(wrap,state);
    nodes[0].before(wrap);
    nodes.forEach(n=>n.remove());
    return wrap;
  }
  function undo(wrap){
    const state=originals.get(wrap);
    if(!state||!wrap.parentNode)return;
    state.stopPortrait?.();
    state.restoreName?.();
    for(const row of state.extracted||[])row.source.prepend(...row.original);
    for(const [p,children] of state.saved)p.replaceChildren(...children);
    wrap.replaceWith(...state.nodes);
    if(state.trapped)state.trapped.listItem.append(...state.trapped.tail);
    originals.delete(wrap);
  }
  // Les pictos existent sur le forum. Garder les mêmes nœuds, leur ordre et leurs titres.
  function insignia(start){
    let first=start,n=start.previousSibling;
    while(n){
      if(is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!n.closest(excluded))first=n;
      else if(n.nodeType!==3||n.data.trim())break;
      n=n.previousSibling;
    }
    return first===start?[]:range(first,start.previousSibling);
  }
  // Isoler le commentaire du nombre sans interpréter le récit d'un joueur.
  // Une ancienne valeur barrée peut précéder la valeur courante. Un bonus
  // court (+20 %, -3/t) reste à sa place. Ne jamais couper une balise.
  const statPrefix=new RegExp('^\\s*(?:[+−-]?\\d[\\d\\s.,]*'+correctionArrow.source+
    '\\s*)?[+−-]?\\d+(?:[ \\u00a0\\u202f]\\d{3})*(?:[.,]\\d+)?%?','u');
  function statComment(v,children){
    const text=v.textContent;
    if(!/\p{L}/u.test(text)||text.length>2048)return;
    const match=statPrefix.exec(text);
    if(!match)return;
    const rest=text.slice(match[0].length);
    if((!/^[\s({\[]/u.test(rest)&&!correctionStart.test(rest))||!/[\p{L}]{2}/u.test(rest)||
       /^\s*(?:vies?|pv|points?|tours?|\([+−-]?[\d\s.,%]+\/\s*tour\))\s*$/i.test(rest))return;
    if(is(v,vital)&&zeroHealth(effective(v)))return;
    let offset=match[0].length;
    const value=[],note=[];
    for(const node of children){
      const size=node.textContent.length;
      if(!offset)note.push(node);
      else if(offset>=size){value.push(node);offset-=size}
      else{
        if(node.nodeType!==3)return;
        value.push(node.data.slice(0,offset));
        note.push(node.data.slice(offset));
        offset=0;
      }
    }
    return {value,note};
  }
  // Certains hébergeurs ont supprimé l'avatar du tournoi. Ne remplacer
  // que les images cassées et les trois vignettes de remplacement vérifiées.
  function medallion(wrap,name,media,profile){
    const doc=wrap.ownerDocument,original=doc.createElement('span');
    const image=is(media,'img')?media:media.firstElementChild,state=originals.get(wrap);
    const linked=is(media,'a'),label=Array.from(name.childNodes);
    let copy;
    original.className='fdc-original';
    original.append(media);name.prepend(original);
    function stop(){
      image.removeEventListener('load',inspect);
      image.removeEventListener('error',fallback);
      copy?.removeEventListener('load',stop);
      copy?.removeEventListener('error',withoutPortrait);
    }
    function withoutPortrait(){
      stop();
      copy?.remove();
      // Garder le lien du juge, y compris ses écouteurs. Le nom seul
      // devient cliquable, sans y inclure les insignes ajoutés par le HUD.
      original.className=linked?'fdc-name-link':'';
      original.removeAttribute('data-fdc-fallback');
      if(linked)media.append(...label);
      else original.hidden=true;
    }
    function fallback(){
      stop();
      // Ne pas modifier le src ou les attributs natifs, même temporairement.
      // La restauration du centre ou du lien reprend exactement cette image.
      if(media!==image)state.saved.push([media,[image]]);
      const hidden=doc.createElement('span');
      hidden.hidden=true;
      image.replaceWith(hidden);
      hidden.append(image);
      if(!profile?.src)return withoutPortrait();
      copy=doc.createElement('img');
      copy.alt=linked?image.getAttribute('alt')||name.textContent.trim():'';
      copy.draggable=false;
      copy.style.objectPosition=limit(profile.x,0,100)+'% '+limit(profile.y,0,100)+'%';
      copy.addEventListener('load',stop);
      copy.addEventListener('error',withoutPortrait);
      original.dataset.fdcFallback='1';
      hidden.before(copy);
      copy.src=profile.src;
    }
    function inspect(){
      const obsolete=/^https:\/\/2img\.net\/u\/2816\/72\/75\/34\/avatars\/(?:400-27|406-33|406-80)\.jpg(?:[?#]|$)/i;
      if(image.naturalWidth===0||image.naturalWidth===128&&image.naturalHeight===128&&
         obsolete.test(image.getAttribute('src')))fallback();
      else stop();
    }
    state.stopPortrait=stop;
    if(image.complete)inspect();
    else{
      image.addEventListener('load',inspect);
      image.addEventListener('error',fallback);
    }
  }

  function ownedCards(root){
    return Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
  }
