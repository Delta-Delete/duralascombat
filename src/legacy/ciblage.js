  function archiveContext(root,rendered=false){
    return !!root&&root.matches('.postbody')&&!root.closest(excluded)&&
      !root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.CV56,.dr56,.bestiaire-fiche,.blur,[data-fdc-ignore]')&&
      Array.from(root.querySelectorAll('.FdCBase,.FdCVahresh')).every(n=>rendered&&originals.has(n));
  }
  function exactTurn(root,rule,rendered=false){
    return archiveHas(root,rule)&&archiveContext(root,rendered);
  }
