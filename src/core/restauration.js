  const refused=new WeakSet(),repairs=new WeakMap(),partialArchives=new WeakSet();
  const legends=new WeakSet();
  function saveRepair(root,revert){
    if(!repairs.has(root))repairs.set(root,[]);
    repairs.get(root).push(revert);
  }
  // Les modifications provisoires restent locales au message. Restaurer les
  // mêmes objets, y compris les nœuds texte et les liens déjà écoutés.
  function rememberChildren(root,...parents){
    const snapshots=parents.map(p=>[p,Array.from(p.childNodes)]);
    saveRepair(root,()=>{for(const [p,nodes] of snapshots)p.replaceChildren(...nodes)});
  }
  function restore(root){
    refused.delete(root);partialArchives.delete(root);
    root.querySelectorAll('[data-fdc-legend]').forEach(el=>{
      if(legends.has(el)){legends.delete(el);el.remove()}
    });
    root.querySelectorAll('[data-fdc-title],[data-fdc-lame],[data-fdc-gap],[data-fdc-versus],[data-fdc-camp],[data-fdc-rule],[data-fdc-state],[data-fdc-legacy-state],[data-fdc-effect],[data-fdc-loot-item],[data-fdc-rewards]').forEach(el=>{
      const state=ornaments.get(el);
      if(!state)return;
      for(const [piece,node] of state.replacements)piece.replaceWith(node);
      if(state.focus&&el.getAttribute('tabindex')==='0')el.removeAttribute('tabindex');
      if(state.description&&el.getAttribute('aria-description')===state.description)el.removeAttribute('aria-description');
      el.removeAttribute(state.attr);
      ornaments.delete(el);
    });
    root.querySelectorAll('[data-fdc-loot]').forEach(undo);
    root.querySelectorAll('[data-fdc],[data-fdc-team],[data-fdc-sep]').forEach(undo);
    for(const revert of (repairs.get(root)||[]).reverse())revert();
    repairs.delete(root);
  }

  function reject(root,reason=''){
    previewRejection(root,reason);
    restore(root);refused.add(root);
    return 0;
  }
