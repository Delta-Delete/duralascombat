  // Un fragment ignoré peut jouxter deux fiches autonomes. Ces lecteurs
  // vérifient chaque nœud séparément et laissent le fragment sur place.
  function independentArchive(root){
    return !root.querySelector(archiveLayouts+','+combatCards);
  }
  // Une fiche déjà produite par cette instance est permise lors de la
  // lecture des suites. Une classe identique écrite à la main ne suffit pas.
  function archiveContext(root,rendered=false){
    return !!root&&root.matches('.postbody')&&!root.closest(excluded)&&
      !root.querySelector(archiveBlockers)&&
      Array.from(root.querySelectorAll(combatCards)).every(n=>rendered&&originals.has(n));
  }
  function exactTurn(root,rule,rendered=false){
    return archiveHas(root,rule)&&archiveContext(root,rendered);
  }

  function combatDetail(label){
    const root=label.closest('.postbody');
    return archiveContext(root,true)&&active(label)&&!concealed(label,root)&&newFormatAllowed(label)&&
      !label.children.length&&label.attributes.length===1;
  }
