  // Toute reprise ciblée exige à la fois une adresse connue et un contexte lisible.
  function exactTurn(root,rule,rendered=false){
    return archiveHas(root,rule)&&archiveContext(root,rendered);
  }
