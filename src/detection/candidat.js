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
  // Même triplet minimal que dans le lecteur. La détection définitive appartient à enhancePost.
  function candidat(){
    for(const post of document.querySelectorAll('.postbody')){
      if(post.matches('div.postbody')&&post.querySelector('.titre')&&repertoireStats())return true;
      if((post.querySelector('strong.vitalité,span.vitalité')||Array.from(post.querySelectorAll('strong[class]')).some(n=>n.nextSibling?.nodeType===3&&/^\s*:\s*(?:mort(?:e)?|k\s*\.?\s*o\.?)\s*$/i.test(n.nextSibling.data)))&&
         post.querySelector('strong.vitesse,span.vitesse')&&
         post.querySelector('strong.dégâts,span.dégâts'))return true;
      // Older archived turns used coloured fonts instead of stat classes.
      // This inexpensive gate is only a candidate: the archive reader still validates the full triplets.
      if(post.querySelector('font[color]')&&
         Array.from(post.querySelectorAll('font[color]')).filter(n=>/^(?:green|#009900|#00cc00|#006600|#336600)$/i.test(n.getAttribute('color'))&&/^\s*\d/.test(n.textContent)).length>=1&&
         /\b(?:combat|duel|capture|tour\s*\d+)\b/i.test(post.textContent)&&
         /vitesse\s*:/i.test(post.textContent)&&/dégâts?\s*:/i.test(post.textContent))return true;
      if(captureCandidate(post))return true;
      if(post.querySelector('strong.vitalité,span.vitalité')&&
         post.querySelector('.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe'))return true;
    }
    return false;
  }
