  // Repères communs au préfiltre et aux lecteurs des anciens tours.
  // Aucun camp ni combattant ne peut être déduit de ces seuls indices.
  const archiveMarkers=(()=>{
    const archiveTitleSelector='.titre,.titrerace,div[align="center"],center,font[color]';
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
    const knownColors=new Set(Object.values(archiveColors).flatMap(group=>[...group]));
    return Object.freeze({
      titleSelector:archiveTitleSelector,
      knownColor:value=>knownColors.has(value),
      hasColor:(kind,value)=>archiveColors[kind].has(value),
      startsDuel:textDuelStart,
      duelNames:text=>textDuelTitle.exec(text),
      isCapture:captureMarkers
    });
  })();
