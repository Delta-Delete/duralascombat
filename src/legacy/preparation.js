  // Un seul point d’entrée pour les corrections réversibles avant la détection.
  // Les enveloppes englobantes passent avant la lecture des puces et des fins de tour.
  function prepareArchive(root){
    repairBookDuel(root);
    repairIsonade(root);
    repairPartitions(root);
    repairFallenOracle(root);
    repairHistoricRoles(root);
    repairDuelForms(root);
    repairStrikeForms(root);
    repairScopedNestedArena(root);
    repairScopedDirectTail(root);
    repairArchivePack(root);
    repairArchiveGroups420(root);
    normalizeArchiveFields(root);
    repairWrappedAbilities(root);
    repairArchiveActors(root);
    repairScopedPartialLists(root);
    repairCapture(root);
    repairArchiveExtras(root);
    repairLegacyWrapped(root);
    freeIllusion(root);
    repairOpponentTails(root);
    repairLegacyTerrain(root);
    repairAuraTail(root);
  }
