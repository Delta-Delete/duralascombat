  // Dans les anciens tours de faction, les noms collectifs ne sont pas
  // des combattants. Le titre seul ne suffit pas pour autoriser une reprise.
  function factionProof(title,root){
    if(!archiveHas(root,'guerreFaction')||!/\b(?:guerre|faction|garde|clan|armée)\b/i.test(title.textContent))return false;
    const sides=key(title.textContent).split(' contre ');
    if(sides.length!==2||sides.some(s=>!s||s.length>120)||sides[0]===sides[1]||/\bbestiaire\b/i.test(title.textContent))return false;
    const block=title.parentElement;
    const dividers=Array.from(block.querySelectorAll('div.bestiaire-séparation,div.combat-séparation')).filter(n=>
      n.parentElement===block&&visibleMarker(n,root)&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent)));
    if(!dividers.length)return false;
    const fighters=[];
    for(const hp of block.querySelectorAll(vital)){
      if(hp.closest('ul,ol,li')||!visibleMarker(hp,root)||!(title.compareDocumentPosition(hp)&4))continue;
      const row=legacyTriplet(hp);
      if(!row||siegeEngine(row.name.textContent))continue;
      if(range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))fighters.push(row);
    }
    return dividers.some(sep=>fighters.some(f=>f.last.compareDocumentPosition(sep)&4)&&
      fighters.some(f=>sep.compareDocumentPosition(f.name)&4));
  }
  function archiveProof(root){
    return Array.from(root.querySelectorAll('.titre,.titrerace,.combat-séparation,.convergence > h1')).some(n=>visibleMarker(n,root)&&
      (is(n,'.titre,.titrerace')?(isCombatTitle(n.textContent)&&!/\bbestiaire\b/i.test(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root)):
       is(n,'.convergence > h1')?/\(T\.?\s*\d{1,3}\)\s*$/i.test(n.textContent):versus(n.textContent)&&simpleRule(n)));
  }
