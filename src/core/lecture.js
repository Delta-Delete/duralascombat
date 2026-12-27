  function enhancePost(root,options){
    if(displayHidden(root))return 0;
    return withForumContext(root,()=>withRawProtection(root,()=>readPost(root,options)));
  }
  function readPost(root,options){
    const {fiche}=options;
    const count=enhancePostEstablished(root,options);
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return vessels;
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return archived;
    return readRitournellePlayers(root)||scopedArchive(root);
  }

