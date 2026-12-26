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
      if(/^\/t4451(?:p\d+)?(?:[-/]|$)/.test(location.pathname)&&post.closest('.post[id]')?.id==='p117850'&&
         post.querySelectorAll('div.vitalité').length===2&&post.querySelectorAll('div.vitesse').length===2&&post.querySelectorAll('div.dégâts').length===2)return true;
      if(post.querySelector('strong.vitalité,span.vitalité')&&
         post.querySelector('.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe'))return true;
    }
    return false;
  }
