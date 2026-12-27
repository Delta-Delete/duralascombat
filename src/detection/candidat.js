  // @include core/libelles.js
  // @include detection/reperes.js
  function captureCandidate(post){
    const allowed=n=>!n.closest(excluded)&&!displayHidden(n);
    if(!post.querySelector('div.vitalité')){
      // Les six libellés, et non les quantités adjacentes, portent les couleurs.
      const block=post.firstElementChild;
      if(!block?.querySelector('font[color="green"]')||!archiveMarkers.isCapture(post,allowed))return false;
      const fields=Array.from(block.querySelectorAll('font[color]'));
      return fields.length===6&&fields.every((n,i)=>n.parentElement===block&&allowed(n)&&!n.children.length&&
        archiveMarkers.hasColor(['vitalité','vitesse','dégâts'][i%3],n.getAttribute('color').toLowerCase())&&
        n.textContent.trim().toLowerCase()===['vitalité','vitesse','dégâts'][i%3]&&
        n.nextSibling?.nodeType===3&&/^\s*\d{1,8}\s*$/.test(n.nextSibling.data));
    }
    return archiveMarkers.isCapture(post,allowed)&&['vitalité','vitesse','dégâts'].every(stat=>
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
    if(contient('font[color]',n=>archiveMarkers.hasColor('vitalité',n.getAttribute('color').toLowerCase())&&/^\s*\d/.test(n.textContent))&&
       (contient(archiveMarkers.titleSelector,n=>visibleMarker(n,post)&&
         (isCombatTitle(n.textContent)||/\b(?:capture|jcj|pnj|entraînement)\b/i.test(n.textContent)))||archiveMarkers.startsDuel(post.firstChild)||archiveMarkers.startsDuel(post.firstChild?.firstChild))&&
       /vitess?e\s*[:;]/i.test(post.textContent)&&/dég[aâ]ts?\s*[:;]/i.test(post.textContent))return true;
    return captureCandidate(post);
  }
