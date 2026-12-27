  // Les avertissements d’état inconnu ou de vitesse ne suffisent pas à
  // disqualifier une lecture complète. Ne se fier ni aux textes ni aux
  // marqueurs de carte que pourrait avoir écrits l’auteur.
  function keepNativeArchive(root){
    if(!publishedBefore2024(root))return false;
    return partialArchives.has(root)||ownedCards(root).some(c=>c.dataset.partial)||
      unconvertedFighters(root).length>0||
      Array.from(root.querySelectorAll('[data-fdc-powers]')).some(n=>originals.has(n));
  }

  function enhancePost(root,options){
    if(displayHidden(root))return 0;
    return withArchiveRules(root,rules=>{
      // Le préfiltre de page décide du chargement. Ici, écarter seulement
      // les messages sans aucun indice, en gardant les couleurs et les K.O.
      if(!options.fiche&&!rules&&!root.querySelector('[data-fdc],.vitalité,strong[class],font[color],u,.titre,.titrerace,.combat-séparation,.bestiaire-séparation,.convergence > h1'))return 0;
      return beforeReading(root,options,readVisiblePost);
    });
  }
  function readVisiblePost(root,options){
    return withForumContext(root,()=>withRawProtection(root,()=>{
      const count=readPost(root,options);
      if(count&&!options.fiche&&keepNativeArchive(root))return reject(root,'earlyArchive');
      return count;
    }));
  }
  function readPost(root,options){
    const {fiche}=options;
    const count=enhancePostEstablished(root,options);
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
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
      readerResult(root,scopedArchive(root),'Archive ciblée')||
      readerResult(root,readStructuredTurns(root),'Duel ou apprivoisement');
  }

