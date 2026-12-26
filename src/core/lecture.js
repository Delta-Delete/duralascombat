  // Une seule lecture du fil d'Ariane par message, même sur les longs tours.
  // Une prévisualisation ultérieure peut appartenir à un autre forum.
  let currentForums;
  function enhancePost(root,options){
    if(displayHidden(root))return 0;
    const previous=currentForums;
    currentForums={document:root.ownerDocument,paths:filsAriane(root.ownerDocument)};
    try{return withRawProtection(root,()=>readPost(root,options))}
    finally{currentForums=previous}
  }
  function readPost(root,{fiche=false}={}){
    const count=enhancePostEstablished(root,{fiche});
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return vessels;
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return archived;
    return scopedArchive(root);
  }

