  // Après le dernier combattant, le filet qui introduit le récit ne sépare
  // aucun camp. Garder le DIV d'origine, sans le décorer ni l'effacer.
  function narrativeRule(root,rule){
    if(!is(rule,'div.bestiaire-séparation')||rule.className!=='bestiaire-séparation'||
       rule.attributes.length!==1||rule.childNodes.length||!visibleMarker(rule,root)||
       !newFormatAllowed(rule)||!archiveContext(root,true)||publishedBefore2024(root))return false;
    const frame=rule.parentElement,prior=step(rule,'previousSibling'),story=profileNext(rule);
    const end=story&&profileNext(story);
    // En arène, le récit peut ne préciser que la police de caractères.
    const storyFont=is(story,'font[color]')||
      is(story,'font[face]')&&story.attributes.length===1&&story.getAttribute('face').trim();
    if(frame.parentElement!==root||!is(frame,'div')||!originals.has(prior)||
       !storyFont||!visibleMarker(story,root)||!story.textContent.trim()||
       !is(end,'hr')||!visibleMarker(end,root))return false;
    for(let n=frame.nextSibling;n;n=n.nextSibling){
      if(neutralBreak(n)||is(n,'.signature_div,.post-signature,.signature')||
         is(n,'div.clear')&&!n.children.length&&!n.textContent.trim())continue;
      return false;
    }
    const peers=Array.from(frame.children),split=peers.find(el=>
      ornaments.get(el)?.attr==='data-fdc-versus'&&versus(el.textContent));
    if(!split||!peers.some(el=>originals.has(el)&&el.compareDocumentPosition(split)&4)||
       !(split.compareDocumentPosition(prior)&4))return false;
    const marker=header+',.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,'+
      '[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,li,ul,ol';
    const tail=range(story,frame.lastChild);
    if(unsafe(tail)||tail.some(n=>n.nodeType===1&&(n.matches(marker)||n.querySelector(marker))))return false;
    // Le libellé et ses deux-points peuvent vivre dans deux nœuds distincts.
    const prose=tail.map(n=>is(n,'br,hr')?'\n':n.textContent).join('').normalize('NFC');
    return !/(?:vitesse|vitalité|dégâts?|aura|absorption|soins?|capacités?(?: spéciales?)?)(?![\p{L}\p{N}])[^:.\n]{0,40}:/iu.test(prose);
  }
