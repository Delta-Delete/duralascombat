  function captureMarkers(root,allowed){
    const title=Array.from(root.querySelectorAll('div[align="center"]')).some(n=>allowed(n)&&
      n.firstChild?.nodeType===3&&/^\s*\[CAPTURE\]/i.test(n.firstChild.data)&&n.firstChild.data.length<=200);
    if(!title)return false;
    return Array.from(root.querySelectorAll('div')).some(n=>allowed(n)&&Array.from(n.childNodes).some(t=>t.nodeType===3&&
      /^\s*[-–—]{3,}\s*VERSUS\s*[-–—]{3,}\s*$/i.test(t.data)));
  }
  function captureCandidate(post){
    if(!post.querySelector('div.vitalité'))return false;
    const allowed=n=>!n.closest(excluded+',[hidden],[inert],[aria-hidden="true"]');
    return captureMarkers(post,allowed)&&['vitalité','vitesse','dégâts'].every(stat=>
      Array.from(post.querySelectorAll('div.'+stat)).filter(n=>allowed(n)&&!n.closest('li,ul,ol')).length===2);
  }
  // Préfiltre avant les requêtes. Le lecteur garde la décision finale,
  // notamment pour les anciens combattants imbriqués dans une capacité.
  function candidat(fiche){
    const interdit=reservedZones+',[hidden],[inert],[aria-hidden="true"],[data-fdc-ignore]';
    for(const post of document.querySelectorAll('.postbody')){
      if(post.closest(interdit)||post.parentElement.closest('.postbody'))continue;
      const contient=(selecteur,test)=>Array.from(post.querySelectorAll(selecteur))
        .some(n=>!n.closest(interdit)&&(!test||test(n)));
      if(fiche&&post.matches('div.postbody')&&contient('.titre'))return true;
      const vitalite=contient('strong.vitalité,span.vitalité');
      if(vitalite&&contient('.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe'))return true;
      if((vitalite||contient('strong[class]',n=>n.nextSibling?.nodeType===3&&/^\s*:\s*(?:mort(?:e)?|k\s*\.?\s*o\.?)\s*$/i.test(n.nextSibling.data)))&&
         contient('strong.vitesse,span.vitesse')&&
         contient('strong.dégâts,span.dégâts,strong.absorption,span.absorption,strong.soin,span.soin,strong.soins,span.soins'))return true;
      // Les anciennes archives écrivaient parfois les PV en couleur.
      if(contient('font[color]',n=>/^(?:green|#009900|#00cc00|#006600|#336600)$/i.test(n.getAttribute('color'))&&/^\s*\d/.test(n.textContent))&&
         /\b(?:combat|duel|capture|tour\s*\d+)\b/i.test(post.textContent)&&
         /vitesse\s*:/i.test(post.textContent)&&/dégâts?\s*:/i.test(post.textContent))return true;
      if(captureCandidate(post))return true;
    }
    return false;
  }
