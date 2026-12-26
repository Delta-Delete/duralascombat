  // Un état « hors combat » ne prouve rien à lui seul. Ne retirer que
  // cette expression pour conserver un autre indice dans le même titre.
  const outsideWords=/hors(?:[\s\p{Pd}]+d[eu])?[\s\p{Pd}]+combat/u;
  const outsideCombat=new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])`+outsideWords.source+String.raw`(?![\p{L}\p{N}_])`,'giu');
  function isCombatTitle(text){
    return /(?:^|[^\p{L}\p{N}_])(?:combat|duel|vs|versus|tour\s*\d+|t\.?\s*\d+)(?![\p{L}\p{N}_])/iu.test(text.replace(outsideCombat,' '));
  }
  // La découverte et la lecture doivent accepter la même palette.
  const archiveColors={
    'vitalité':new Set(['green','#003300','#009900','#00cc00','#006600','#336600','#008000']),
    'vitesse':new Set(['orange','#ff9900','#ffcc00','#ff9933','#cc6600','#ffd700']),
    'dégâts':new Set(['red','#ff0000','#ff3300','#cc0000'])
  };
  // Un ancien modèle n’utilisait aucune balise pour le titre.
  const textDuelTitle=/^début du combat\s+([^<>:\[\]\n]{1,70})\s+vs\s+([^<>:\[\]\n]{1,70})$/i;
  function textDuelStart(n){
    return n?.nodeType===3&&n.parentElement?.localName==='div'&&n===n.parentNode.firstChild&&
      !rawProtected?.has(n)&&!n.parentNode.closest(excluded)&&!displayHidden(n.parentNode)&&
      n.nextSibling?.localName==='br'&&textDuelTitle.test(n.data.trim());
  }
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
       (contient(archiveTitleSelector,n=>visibleMarker(n,post)&&
         (isCombatTitle(n.textContent)||/\b(?:capture|jcj|pnj|entraînement)\b/i.test(n.textContent)))||textDuelStart(post.firstChild)||textDuelStart(post.firstChild?.firstChild))&&
       /vitess?e\s*[:;]/i.test(post.textContent)&&/dég[aâ]ts?\s*[:;]/i.test(post.textContent))return true;
    return captureCandidate(post);
  }
