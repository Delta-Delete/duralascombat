  function archiveSubset(root){
    if(!archiveProof(root)||!independentArchive(root))return 0;
    // Un groupe mal fermé reste natif. Seules les cartes indépendantes, entièrement lisibles, sont déplacées.
    const candidates=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root)&&!n.closest('li,ul,ol,s,del,strike'))
      .map(hp=>parse(hp,root)).filter(c=>c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
    if(candidates.length<2)return 0;
    const seenNodes=new Set();
    if(candidates.some(c=>c.nodes.some(n=>[...seenNodes].some(v=>v===n||v.contains(n)||n.contains(v)))||!c.nodes.every(n=>{seenNodes.add(n);return root.contains(n)})))return 0;
    try{
      partialArchives.add(root);
      const cards=candidates.map(build);
      recognizeZeroKO(cards,false);
      for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function enhancePostEstablished(root,options){
    const {fiche}=options;
    const count=enhancePostNative(root,options);
    if(count||fiche||!refused.has(root)||!root.matches('.postbody')||root.closest(excluded)||!independentArchive(root)||!archiveProof(root))return count;
    repairArchiveExtras(root);
    // Le second essai ne convertit que les cartes que le lecteur normal sait lire.
    // Deux triplets indépendants sont la preuve d'un combat, pas d'un inventaire.
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>archivedTriplet(n,root));
    if(heads.length<2)return reject(root);
    return enhancePostNative(root,{...options,legacyPartial:true})||readerResult(root,archiveSubset(root),'Fiches indépendantes d’archive');
  }

  function archivedTriplet(hp,root){
    // Un li de capacité non refermé peut envelopper une fiche complète.
    // Ne jamais prendre pour témoin un triplet masqué ou cité.
    if(hp.closest(untouched)||concealed(hp,root,true))return false;
    if(legacyTriplet(hp))return true;
    if(!active(hp))return false;
    const c=parse(hp,root);
    return !!(c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
  }
