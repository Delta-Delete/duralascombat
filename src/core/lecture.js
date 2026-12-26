  function enhancePost(root,{fiche=false}={}){
    const count=enhancePostEstablished(root,{fiche});
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return vessels;
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return archived;
    return scopedArchive(root);
  }

