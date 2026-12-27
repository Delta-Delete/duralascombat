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
      return withForumContext(root,()=>withRawProtection(root,()=>{
        const count=readPost(root,options);
        if(count&&!options.fiche&&keepNativeArchive(root))return reject(root);
        return count;
      }));
    });
  }
  function readPost(root,options){
    const {fiche}=options;
    const count=enhancePostEstablished(root,options);
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return vessels;
    if(archiveHas(root,'valeursAnciennes')){const early=historicValues(root);if(early)return early}
    if(archiveHas(root,'taillesAnciennes'))openTypeSpans(root);
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return archived;
    if(repairs.has(root))restore(root);
    const managed=readSelfManaged(root);if(managed)return managed;
    const captains=readCaptains(root);
    if(captains)return captains;
    return readCapturePair(root)||readCaptureGauges(root)||captureWithColorLabels(root)||
      repairFieldNames(root,true)||readRitournellePlayers(root)||scopedArchive(root);
  }

