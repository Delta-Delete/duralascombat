  // Les archives sont d'abord lues hors du message. Ne déplacer un lien
  // qu'une fois le groupe validé, sans chercher de correspondance par URL.
  const linkSources=new WeakMap();
  function archiveCopy(node){
    const copy=node.cloneNode(true);
    if(is(node,'a'))linkSources.set(copy,node);
    else if(node.childElementCount){
      const links=node.querySelectorAll('a');
      if(links.length)copy.querySelectorAll('a').forEach((a,i)=>linkSources.set(a,links[i]));
    }
    return copy;
  }
  function buildArchive(row){
    const card=build(row),state=originals.get(card);
    const parents=new Set();
    for(const copy of card.querySelectorAll('a')){
      const link=linkSources.get(copy);
      if(!link||card.contains(link)||!state.nodes.some(n=>n===link||n.contains(link)))continue;
      // Le lien peut être un nœud de premier niveau ou le descendant d'un
      // ancien italique. Dans le second cas, restaurer aussi son entourage.
      const parent=link.parentNode;
      if(parent&&!parents.has(parent)){
        state.saved.unshift([parent,Array.from(parent.childNodes)]);
        parents.add(parent);
      }
      copy.replaceWith(link);
    }
    return card;
  }
