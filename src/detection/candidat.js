  // La découverte et la lecture doivent accepter la même palette.
  const archiveColors={
    'vitalité':new Set(['green','#009900','#00cc00','#006600','#336600','#008000']),
    'vitesse':new Set(['orange','#ffcc00','#ff9933','#cc6600','#ffd700']),
    'dégâts':new Set(['red','#ff0000','#ff3300','#cc0000'])
  };
  function captureMarkers(root,allowed){
    const title=Array.from(root.querySelectorAll('div[align="center"]')).some(n=>allowed(n)&&
      n.firstChild?.nodeType===3&&/^\s*\[CAPTURE\]/i.test(n.firstChild.data)&&n.firstChild.data.length<=200);
    if(!title)return false;
    return Array.from(root.querySelectorAll('div')).some(n=>allowed(n)&&Array.from(n.childNodes).some(t=>t.nodeType===3&&
      /^\s*[-–—]{3,}\s*VERSUS\s*[-–—]{3,}\s*$/i.test(t.data)));
  }
  function captureCandidate(post){
    if(!post.querySelector('div.vitalité'))return false;
    const allowed=n=>!n.closest(excluded)&&!displayHidden(n);
    return captureMarkers(post,allowed)&&['vitalité','vitesse','dégâts'].every(stat=>
      Array.from(post.querySelectorAll('div.'+stat)).filter(n=>allowed(n)&&!n.closest('li,ul,ol')).length===2);
  }
  // Préfiltre avant les requêtes. Le lecteur garde la décision finale,
  // notamment pour les anciens combattants imbriqués dans une capacité.
  function candidat(fiche){
    for(const post of document.querySelectorAll('.postbody')){
      if(eligiblePost(post)&&withRawProtection(post,()=>candidatePost(post,fiche)))return true;
    }
    return false;
  }
  function candidatePost(post,fiche){
    const contient=(selecteur,test)=>Array.from(post.querySelectorAll(selecteur))
      .some(n=>!n.closest(untouched)&&!displayHidden(n)&&(!test||test(n)));
    if(fiche&&post.matches('div.postbody')&&contient('.titre'))return true;
    const vitalite=contient('strong.vitalité,span.vitalité');
    if(vitalite&&contient('.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe'))return true;
    if((vitalite||contient('strong[class]',n=>n.nextSibling?.nodeType===3&&/^\s*:\s*(?:mort(?:e)?|k\s*\.?\s*o\.?)\s*$/i.test(n.nextSibling.data)))&&
       contient('strong.vitesse,span.vitesse')&&
       contient('strong.dégâts,span.dégâts,strong.absorption,span.absorption,strong.soin,span.soin,strong.soins,span.soins'))return true;
    // Les anciennes archives écrivaient parfois les PV en couleur.
    if(contient('font[color]',n=>archiveColors['vitalité'].has(n.getAttribute('color').toLowerCase())&&/^\s*\d/.test(n.textContent))&&
       contient(archiveTitleSelector,n=>visibleMarker(n,post)&&
         /\b(?:combat|duel|capture|jcj|tour\s*\d+|t\.?\s*\d+|vs|versus|pnj|entraînement)\b/i.test(n.textContent))&&
       /vitesse\s*:/i.test(post.textContent)&&/dégâts?\s*:/i.test(post.textContent))return true;
    return captureCandidate(post);
  }
