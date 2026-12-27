  // Ces deux familles ne doivent pas déclencher une lecture partielle
  // sur un tour ancien, même si ce tour contient aussi un dé ou un compteur.
  function keepOriginalTurn(root){
    return (archiveHas(root,'manoir')||archiveHas(root,'taverne'))&&publishedBefore2024(root);
  }

  // Les lecteurs ciblés exigent le message intact. Ils interviennent avant
  // les réparations réversibles et uniquement pour les adresses prévues.
  function readTargetedTurn(root){
    if(archiveHas(root,'terrainMarin')){
      const count=readMarine(root);
      if(count)return readerResult(root,count,'Terrain marin');
    }
    if(archiveHas(root,'taverne'))return readerResult(root,readTavern(root),'Taverne');
    return 0;
  }

  // Un seul point d’entrée pour les corrections réversibles avant la détection.
  // Les enveloppes englobantes passent avant la lecture des puces et des fins de tour.
  // @include legacy/manoir.js
  function prepareArchive(root){
    // Sauter les groupes réservés aux adresses du registre. Chaque lecteur
    // ciblé vérifie encore sa propre règle et la structure exacte du tour.
    const targeted=archiveRules(root);
    if(targeted)prepareManor(root);
    if(targeted)repairMaritimeTurns(root);
    repairHybridNames(root);
    if(targeted){
      repairNorth(root);
      repairOldDoubles(root);
      repairTroupe(root);
      repairTarotAlly(root);
      repairAskafroa(root);
      repairArchers(root);
      repairTarotHearts(root);
      repairAfterimage(root);
      repairWrittenStats(root);
      repairCaptureTail(root);
    }
    repairPackLists(root);
    freeArenaSpoiler(root);
    repairAbilityTokens(root);
    if(targeted){
      repairFieldNames(root);
      repairFirstOpposition(root);
      repairOpenTurns(root);
      repairFjords(root);
      repairBookDuel(root);
      repairIsonade(root);
      repairPartitions(root);
    }
    repairFallenOracle(root);
    repairHistoricRoles(root);
    if(targeted){
      repairDuelNames(root);
      repairHistoricBattles(root);
      repairDuelClasses(root);
    }
    repairDuelForms(root);
    repairStrikeForms(root);
    if(targeted){
      repairScopedNestedArena(root);
      repairScopedDirectTail(root);
      repairArchivePack(root);
      repairArchiveGroups420(root);
    }
    normalizeArchiveFields(root);
    repairWrappedAbilities(root);
    repairArchiveActors(root);
    if(targeted)repairScopedPartialLists(root);
    repairCapture(root);
    repairArchiveExtras(root);
    repairLegacyWrapped(root);
    freeIllusion(root);
    repairOpponentTails(root);
    repairLegacyTerrain(root);
    repairAuraTail(root);
  }
