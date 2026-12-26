  function enhancePostNative(root,{fiche=false,legacyPartial=false}={}){

    if(!root.matches('.postbody')||root.closest(excluded)||fiche&&!root.matches('div.postbody'))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length){if(fiche)titresFiche(root);return done.length}
    if(!fiche){
      repairDuelForms(root);
      repairStrikeForms(root);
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
      freeIllusion(root);
      repairOpponentTails(root);
      repairLegacyTerrain(root);
      repairAuraTail(root);
    }
    // Seuls les PV visibles constituent un indice. Le lecteur de chaque fiche
    // tranche ensuite le statut des valeurs révisées et des fragments masqués.
    const candidates=Array.from(root.querySelectorAll(vital)).filter(active);
    if(!candidates.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>active(n)&&deathText(n))){
      if(repairs.has(root))restore(root);
      if(fiche)titresFiche(root);return 0;
    }
    const heads=candidates.filter(n=>visibleMarker(n,root));
    // Les galeries de portraits créent ce repère directement dans l'aperçu.
    // Un message du forum ne doit jamais pouvoir s'en servir comme indice.
    const first=root.firstElementChild;
    const gallery=typeof script!=='undefined'&&script?.hasAttribute?.('data-simulateur')&&root.hasAttribute('aria-label')&&
      is(first,'span.titre[hidden]')&&!first.children.length&&first.textContent.trim()==='Combat';
    const proof=gallery||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      if(!visibleMarker(n,root))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return combatTitle.test(n.textContent)||(heads.length>=2&&(dashedEncounter(n)||versusNames(n,root)));
      return n.textContent.length<128 && official.test(trim(n.textContent.split(':')[0]));
    })||heads.some(v=>{
      const name=v.previousElementSibling;
      if(!bareName(name)||!visibleMarker(name,root))return false;
      const prior=step(name,'previousSibling');
      const match=prior?.nodeType===3&&prior.textContent.trim().match(plainTeam);
      return match && official.test(trim(match[1])) && (line(prior.previousSibling)||!prior.previousSibling);
    });
    // Les triplets complets ne servent qu'aux anciens séparateurs. En
    // l'absence de ces séparateurs, ne pas relire toutes les statistiques.
    const separators=Array.from(root.querySelectorAll('div[align="center"]')).filter(n=>
      n.attributes.length===1&&!n.children.length&&/^[-–—]{2,}\s*(?:contre|versus|vs\.?)\s*[-–—]{2,}$/i.test(n.textContent.trim())&&visibleMarker(n,root));
    const needLegacy=!fiche&&!proof&&heads.length>=2&&root.querySelector(legacyRule);
    const completeHeads=(!needLegacy&&!separators.length)?[]:heads.filter(v=>{
      const name=v.previousElementSibling;
      if(v.closest('li,ul,ol')||!bareName(name)||!visibleMarker(name,root)||step(name)!==v)return false;
      const row=legacyTriplet(v);
      if(row)return range(name,row.last).every(n=>n.nodeType!==1||is(n,'dl.codebox.spoiler')||visibleMarker(n,root));
      const sl=step(v),speed=step(sl),dl=step(speed),damage=step(dl);
      return is(sl,header)&&trim(sl.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
        is(dl,header)&&['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))&&
        ['dégâts','absorption','soin'].includes(stat(damage))&&
        [sl,speed,dl,damage].every(n=>visibleMarker(n,root));
    });
    const legacyEncounter=needLegacy&&completeHeads.length>=2&&Array.from(root.querySelectorAll(legacyRule)).some(n=>
      visibleMarker(n,root)&&is(n,'div')&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent))&&
      completeHeads.some(v=>v.compareDocumentPosition(n)&4)&&completeHeads.some(v=>v.compareDocumentPosition(n)&2));
    const centeredArchive=separators.some(n=>
      completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&4))&&completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&2)));
    if(!fiche&&!proof&&!(heads.length>=2&&captureProof(root))&&!legacyEncounter&&!centeredArchive&&!(heads.length>=2&&centeredHunt(root))){if(repairs.has(root))restore(root);return 0;}
    const count=enhance(root,{showLegend:!gallery,fiche,legacyPartial});
    if(!count&&!refused.has(root))restore(root);
    if(count&&centeredArchive)for(const n of separators){
      if(!visibleMarker(n,root))continue;
      const peers=Array.from(n.parentElement.children).filter(v=>originals.has(v)&&v.matches('[data-fdc]'));
      if(peers.some(v=>v.compareDocumentPosition(n)&4)&&peers.some(v=>v.compareDocumentPosition(n)&2)){
        decorate(n,'data-fdc-versus');compactEdges(n);
      }
    }
    if(fiche)titresFiche(root);
    return count;
  }

