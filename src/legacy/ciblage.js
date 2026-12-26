  function exactTurn(root,topic,pid,rendered=false){
    if(!root)return false;
    const path=root.ownerDocument.location?.pathname||'';
    return Number(/^\/t(\d+)(?:p\d+)?(?:[-/#?]|$)/.exec(path)?.[1])===topic&&
      root.closest('.post[id]')?.id==='p'+pid&&root.matches('.postbody')&&!root.closest(excluded)&&
      !root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.CV56,.dr56,.bestiaire-fiche,.blur,[data-fdc-ignore]')&&
      Array.from(root.querySelectorAll('.FdCBase,.FdCVahresh')).every(n=>rendered&&originals.has(n));
  }
