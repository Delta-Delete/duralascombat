  // Vérifier le résultat sans corriger le DOM. Un message signalé comme
  // partiel peut conserver des éléments hors des cartes, jamais une chasse ambiguë.
  function conversionIssue(root,{count,cards,rules,hunt,fiche}){
    if(count&&!fiche&&rules.length&&narrativeRule(root,rules.at(-1)))rules=rules.slice(0,-1);
    if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return 'hunt';
    if(!fiche&&count&&!partialArchives.has(root)&&incomplete(root))return 'incomplete';
    if(rules.some(n=>!ornaments.has(n))&&!partialArchives.has(root))return 'divider';
    for(const card of cards){
      const divider=originals.get(card)?.emptyBefore;
      if(divider&&!ornaments.has(divider)&&!partialArchives.has(root))return 'divider';
    }
    if(rules.length&&!partialArchives.has(root)){
      let members=0;
      for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
        if(originals.has(n))members++;
        else if(rules.includes(n)){if(!members)return 'emptySide';members=0}
      }
      if(!members)return 'emptySide';
    }
  }
