  function enhancePostNative(root,{fiche=false,legacyPartial=false}={}){

    if(!root.matches('.postbody')||root.closest(excluded)||fiche&&!root.matches('div.postbody'))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length){if(fiche)titresFiche(root);return done.length}
    if(!fiche){
      repairScopedNestedArena(root);
      repairScopedDirectTail(root);
      repairArchivePack(root);
      repairArchiveGroups420(root);
      normalizeArchiveFields(root);
      repairWrappedAbilities(root);
      repairArchiveActors(root);
      repairScopedPartialLists(root);
      repairCapture(root);
      repairArchiveExtras(root);
      repairLegacyWrapped(root);
      repairLegacyTerrain(root);
      repairAuraTail(root);
    }
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>!n.closest(excluded));
    if(!heads.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>!n.closest(excluded)&&deathText(n))){
      if(repairs.has(root))restore(root);
      if(fiche)titresFiche(root);return 0;
    }
    const proof=Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      // Les galeries de portraits utilisent un titre masqué comme repère de combat.
      if(n.closest(excluded)||concealed(n,root)&&!(root.hasAttribute('aria-label')&&n.matches('span.titre[hidden]')))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return combatTitle.test(n.textContent)||(heads.length>=2&&(dashedEncounter(n)||versusNames(n,root)));
      return n.textContent.length<128 && official.test(trim(n.textContent.split(':')[0]));
    })||heads.some(v=>{
      const name=v.previousElementSibling;
      if(!bareName(name))return false;
      const prior=step(name,'previousSibling');
      const match=prior?.nodeType===3&&prior.textContent.trim().match(plainTeam);
      return match && official.test(trim(match[1])) && (line(prior.previousSibling)||!prior.previousSibling);
    });
    const completeHeads=heads.filter(v=>active(v)&&!concealed(v,root)&&!v.closest('li,ul,ol')&&
      (legacyTriplet(v)||bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v&&
      is(step(v),header)&&trim(step(v).textContent)==='vitesse'&&stat(step(step(v)))==='vitesse'&&
      is(step(step(step(v))),header)&&['dégâts','dégât','absorption','soin','soins'].includes(trim(step(step(step(v))).textContent))&&
      ['dégâts','absorption','soin'].includes(stat(step(step(step(step(v))))))));
    const legacyEncounter=completeHeads.length>=2&&Array.from(root.querySelectorAll(legacyRule)).some(n=>
      active(n)&&is(n,'div')&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent))&&
      completeHeads.some(v=>v.compareDocumentPosition(n)&4)&&completeHeads.some(v=>v.compareDocumentPosition(n)&2));
    const centeredArchive=Array.from(root.querySelectorAll('div[align="center"]')).some(n=>
      active(n)&&n.attributes.length===1&&!n.children.length&&/^[-–—]{2,}\s*(?:contre|versus|vs\.?)\s*[-–—]{2,}$/i.test(n.textContent.trim())&&
      completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&4))&&completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&2)));
    if(!fiche&&!proof&&!(heads.length>=2&&captureProof(root))&&!legacyEncounter&&!centeredArchive&&!(heads.length>=2&&centeredHunt(root))){if(repairs.has(root))restore(root);return 0;}
    // Les galeries de portraits amorcent le rendu avec une fiche et un titre masqué.
    const gallery=root.hasAttribute('aria-label')&&root.querySelector('span.titre[hidden]');
    const count=enhance(root,{showLegend:!gallery,fiche,legacyPartial});
    if(!count&&!refused.has(root))restore(root);
    if(count&&centeredArchive)for(const n of root.querySelectorAll('div[align="center"]')){
      if(!active(n)||n.attributes.length!==1||n.children.length||!/^[-–—]{2,}\s*(?:contre|versus|vs\.?)\s*[-–—]{2,}$/i.test(n.textContent.trim()))continue;
      const peers=Array.from(n.parentElement.children).filter(v=>originals.has(v)&&v.matches('[data-fdc]'));
      if(peers.some(v=>v.compareDocumentPosition(n)&4)&&peers.some(v=>v.compareDocumentPosition(n)&2)){
        decorate(n,'data-fdc-versus');compactEdges(n);
      }
    }
    if(fiche)titresFiche(root);
    return count;
  }

