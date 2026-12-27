  function enhancePostNative(root,{fiche,preview,legacyPartial=false}){
    if(!root.matches('.postbody')||root.closest(excluded)||fiche&&!root.matches('div.postbody'))return 0;
    const done=ownedCards(root);
    if(done.length){if(fiche)titresFiche(root);return done.length}
    if(!fiche&&(archiveHas(root,'manoir')||archiveHas(root,'taverne'))&&publishedBefore2024(root))return 0;
    if(!fiche&&root.querySelector('div.combat-séparation')){
      const count=readCountdown(root)||readDiceTournament(root);
      if(count)return count;
    }
    if(!fiche&&archiveHas(root,'terrainMarin')){const marine=readMarine(root);if(marine)return marine}
    if(!fiche&&archiveHas(root,'taverne')){const count=readTavern(root);if(count)return count}
    if(!fiche)prepareArchive(root);
    const encounter=detectEncounter(root,fiche,preview);
    if(!encounter){
      if(repairs.has(root))restore(root);
      if(fiche)titresFiche(root);
      return 0;
    }
    const count=enhance(root,{showLegend:!encounter.gallery,fiche,legacyPartial},encounter);
    if(!count&&!refused.has(root))restore(root);
    if(count&&encounter.dividers.length)decorateCenteredDividers(root,encounter.dividers);
    if(fiche)titresFiche(root);
    return count;
  }

