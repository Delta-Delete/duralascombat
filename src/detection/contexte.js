  // La classe ajoutée par le thème ne change pas la mention de profil.
  function forumMention(mention,root){
    return is(mention,'a.mentiontag')&&visibleMarker(mention,root)&&!mention.children.length&&
      Array.from(mention.classList).every(c=>['mentiontag','tooltipstered'].includes(c))&&
      Array.from(mention.attributes).every(a=>['class','href','rel','data-id'].includes(a.name))&&
      /^@\S.{0,75}$/.test(mention.textContent.trim())&&/^\/u[1-9]\d*$/.test(mention.getAttribute('href')||'');
  }
  // Une seule lecture du fil d'Ariane par message, même sur les longs tours.
  // Une prévisualisation ultérieure peut appartenir à un autre forum.
  let currentForums;
  function withForumContext(root,read){
    const previous=currentForums;
    currentForums={document:root.ownerDocument,paths:filsAriane(root.ownerDocument)};
    try{return read()}
    finally{currentForums=previous}
  }
  const blockedSource=archiveBlockers+','+combatCards;
  function newFormatAllowed(n,rendered=false){
    if(n?.nodeType!==1||n.closest(rendered?archiveBlockers:blockedSource))return false;
    const paths=currentForums?.document===n.ownerDocument?currentForums.paths:filsAriane(n.ownerDocument);
    return !paths.some(fil=>fil.some(id=>/^(?:309|31[0-7]|337)$/.test(id)));
  }
