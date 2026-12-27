  // Ne pas modifier le message pendant la recherche des indices. Les marqueurs
  // centrés sont réexaminés après conversion, entre deux cartes reconnues.
  function detectEncounter(root,fiche,preview){
    // Seuls les PV visibles constituent un indice. Le lecteur de chaque fiche
    // tranche ensuite le statut des valeurs révisées et des fragments masqués.
    const candidates=Array.from(root.querySelectorAll(vital)).filter(active);
    if(!candidates.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>active(n)&&deathText(n))){
      return null;
    }
    const heads=candidates.filter(n=>visibleMarker(n,root));
    // Les galeries de portraits créent ce repère directement dans l'aperçu.
    // Un message du forum ne doit jamais pouvoir s'en servir comme indice.
    const first=root.firstElementChild;
    const gallery=preview&&root.hasAttribute('aria-label')&&
      is(first,'span.titre[hidden]')&&!first.children.length&&first.textContent.trim()==='Combat';
    const proof=gallery||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      if(!visibleMarker(n,root))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return isCombatTitle(n.textContent)||(heads.length>=2&&(!fiche&&frostQuest(root,n)||dashedEncounter(n)||versusNames(n,root)));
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
    const allowed=fiche||expeditionProof(root,heads,separators)||proof||oldDuelProof(root,heads)||heads.length>=2&&captureProof(root)||legacyEncounter||
      centeredArchive||heads.length>=2&&centeredHunt(root);
    return allowed?{gallery,dividers:centeredArchive?separators:[]}:null;
  }
