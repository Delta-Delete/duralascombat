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
  // Un deuxième passage n'est justifié qu'après un refus explicite.
  // La voie ordinaire a déjà écarté les fiches de personnage.
  function retryIndependentArchive(root,options){
    if(!refused.has(root)||!independentArchive(root)||!archiveProof(root))return 0;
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

  // Après un échec du lecteur ordinaire, restaurer le message avant le
  // premier essai et après les éventuelles retouches des anciens chiffres.
  // Une réussite arrête la chaîne. Le libellé alimente le simulateur.
  function readArchiveFallbacks(root){
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return readerResult(root,vessels,'Vaisseaux');
    if(archiveHas(root,'valeursAnciennes')){const early=historicValues(root);if(early)return readerResult(root,early,'Valeurs anciennes')}
    if(archiveHas(root,'taillesAnciennes'))openTypeSpans(root);
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return readerResult(root,archived,'Archive en couleurs');
    if(repairs.has(root))restore(root);
    const managed=readSelfManaged(root);if(managed)return readerResult(root,managed,'Combat autogéré');
    const captains=readCaptains(root);
    if(captains)return readerResult(root,captains,'Duel de capitaines');
    return readerResult(root,readCapturePair(root),'Capture en duo')||
      readerResult(root,readCaptureGauges(root),'Capture avec jauges')||
      readerResult(root,captureWithColorLabels(root),'Capture en couleurs')||
      readerResult(root,repairFieldNames(root,true),'Duel avec libellés anciens')||
      readerResult(root,readRitournellePlayers(root),'Ritournelle')||
      readerResult(root,scopedArchive(root),'Archive ciblée');
  }
