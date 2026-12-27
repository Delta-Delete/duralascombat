  // Aucun signalement pour un titre seul ou des PV cités dans le récit.
  // Deux libellés différents peuvent en revanche révéler des PV absents.
  function forumEvidence(root,health,labels,visible){
    if(!health.length){
      const hints=new Set(labels.map(n=>trim(n.textContent)));
      return hints.has('vitesse')&&hints.size>1;
    }
    if(labels.length)return true;
    for(const hp of health){
      const name=hp.previousElementSibling;
      if(hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(hp.previousSibling.data)&&
         is(name,'strong[class]')&&visible(name)&&bareName(name))return true;
    }
    if(!health.some(hp=>!hp.previousSibling||line(hp.previousSibling)||blank(hp.previousSibling)||
      is(hp.previousSibling,'.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe')))return false;
    return Array.from(root.querySelectorAll('.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe')).some(n=>
      visible(n)&&(!is(n,'.titre')||isCombatTitle(n.textContent)));
  }

  // Numéroter les repères visibles avant la conversion. Un fragment cité,
  // masqué ou exclu ne doit même pas décaler les numéros du diagnostic.
  function forumMarkers(root){
    return withRawProtection(root,()=>{
      const masked=themeMask(root,true);
      const visible=n=>n.closest('.postbody')===root&&outsideCard(n,root)&&
        visibleMarker(n,root)&&!maskedField(n,masked);
      const health=Array.from(root.querySelectorAll('.vitalité')).filter(visible);
      const labels=Array.from(root.querySelectorAll(header)).filter(n=>visible(n)&&diagnosticLabel(n));
      return {health,labels,likely:forumEvidence(root,health,labels,visible)};
    });
  }

  function forumReport(root,count,convert,trace,{health,labels,likely}){
    if(!count&&!likely)return null;
    const declined=!count&&convert&&refused.has(root);
    // Les reprises peuvent déplacer ou remplacer des valeurs. Ne jamais
    // attribuer un repère créé par une reprise à la source du message.
    const left=n=>root.contains(n)&&outsideCard(n,root)&&!effect(n);
    const remaining=[];
    health.forEach((hp,i)=>{
      if(left(hp))remaining.push(diagnosticField(hp,i+1,trace));
    });
    const labelsLeft=labels.filter(left).length;
    const positions=[];
    if(count)ownedCards(root).forEach((card,i)=>{
      if(card.hasAttribute('data-partial'))positions.push(i+1);
    });
    const partial=positions.length;
    const warnings=count?[...new Set(trace.warnings)]:[];
    const incompleteTurn=partial||partialArchives.has(root)||warnings.includes('Fiche non convertie');
    const status=!count?(declined?'refused':'native'):incompleteTurn?'partial':
      warnings.length||labelsLeft||remaining.some(item=>item.reason)?'notice':'ok';
    const reason=count?'':!convert?'prefilter':declined?trace.reason||'unknown':
      trace.encounter===false?'context':'unknown';
    return {status,count,partial,positions,reader:count?trace.reader:'',reason,remaining,labelsLeft,warnings};
  }

  function diagnoseForum(root,fiche,convert){
    // La sélection d’origine décide seule de la lecture. Aucun essai
    // isolé, aucune seconde conversion ni restauration pour le diagnostic.
    const read=()=>convert?enhancePost(root,{fiche,preview:false}):0;
    let markers;
    try{
      if(eligiblePost(root)&&!publishedBefore2024(root))markers=forumMarkers(root);
    }catch{return {count:read(),report:null,unavailable:true}}
    if(!markers)return {count:read(),report:null};
    return traceReading(root,trace=>{
      const count=read();
      try{return {count,report:forumReport(root,count,convert,trace,markers)}}
      catch{return {count,report:null,unavailable:true}}
    });
  }
