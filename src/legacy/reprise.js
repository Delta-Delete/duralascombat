  function archiveSubset(root){
    if(!archiveProof(root)||root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.FdCBase,.FdCVahresh,.CV56,.dr56,.bestiaire-fiche,.blur'))return 0;
    // Un groupe mal fermé reste natif. Seules les cartes indépendantes, entièrement lisibles, sont déplacées.
    const candidates=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root)&&!n.closest('li,ul,ol,s,del,strike'))
      .map(hp=>parse(hp,root)).filter(c=>c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
    if(candidates.length<2)return 0;
    const seenNodes=new Set();
    if(candidates.some(c=>c.nodes.some(n=>[...seenNodes].some(v=>v===n||v.contains(n)||n.contains(v)))||!c.nodes.every(n=>{seenNodes.add(n);return root.contains(n)})))return 0;
    try{
      partialArchives.add(root);
      const cards=candidates.map(build);
      recognizeZeroKO(cards,false);
      for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
      const states=markAbilities(cards);
      legend(root,cards.at(-1),states,cards,false);
      refused.delete(root);
      return cards.length;
    }catch(error){restore(root);throw error}
  }
  function enhancePostEstablished(root,{fiche=false}={}){
    const count=enhancePostNative(root,{fiche});
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded)||!refused.has(root))return count;
    if(root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.FdCBase,.FdCVahresh,.CV56,.dr56,.bestiaire-fiche,.blur'))return 0;
    const known=archiveProof(root);
    if(!known)return 0;
    repairArchiveExtras(root);
    // Le second essai ne convertit que les cartes que le lecteur normal sait lire.
    // Deux triplets indépendants sont la preuve d'un combat, pas d'un inventaire.
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>!concealed(n,root)&&!n.closest('code,pre,blockquote,q,.quote,.codebox,.spoiler,.signature,.signature_div,[hidden],[inert]')&&
      archivedTriplet(n,root));
    if(heads.length<2){restore(root);refused.add(root);return 0;}
    return enhancePostNative(root,{fiche:false,legacyPartial:true})||archiveSubset(root);
  }

