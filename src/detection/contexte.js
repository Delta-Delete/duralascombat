  // Une seule lecture du fil d'Ariane par message, même sur les longs tours.
  // Une prévisualisation ultérieure peut appartenir à un autre forum.
  let currentForums;
  function withForumContext(root,read){
    const previous=currentForums;
    currentForums={document:root.ownerDocument,paths:filsAriane(root.ownerDocument)};
    try{return read()}
    finally{currentForums=previous}
  }
  function newFormatAllowed(n,rendered=false){
    if(n?.nodeType!==1||n.closest(archiveBlockers)||!rendered&&n.closest(combatCards))return false;
    const paths=currentForums?.document===n.ownerDocument?currentForums.paths:filsAriane(n.ownerDocument);
    return !paths.some(fil=>fil.some(id=>/^(?:309|31[0-7]|337)$/.test(id)));
  }
