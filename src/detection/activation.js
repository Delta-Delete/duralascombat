  // Un lien de navigation, de sujet ou de pagination ne fait foi que sur ce forum.
  function cheminInterne(lien){
    try{
      const url=new URL(lien.getAttribute('href'),location.origin);
      return url.origin===location.origin?url.pathname:'';
    }catch{return ''}
  }
  function filsAriane(doc){
    const fils=[];
    for(const nav of doc.querySelectorAll('span.nav')){
      // Un thème mobile peut masquer le fil sans changer de section.
      if(nav.closest('.postbody,'+excluded))continue;
      const forums=[];
      for(const lien of nav.querySelectorAll('a[href]')){
        const id=/^\/f(\d+)(?:p\d+)?(?:[-/]|$)/.exec(cheminInterne(lien))?.[1];
        if(id)forums.push(id);
      }
      if(forums.length)fils.push(forums);
    }
    return fils;
  }
  const idSujet=chemin=>/^\/t(\d+)(?:p\d+)?(?:[-/]|$)/.exec(chemin)?.[1];
  // Le diagnostic est local à la page demandée. Un lien dans un message
  // ne peut ni l’activer ni classer le sujet dans une autre rubrique.
  function diagnosticRequested(){
    const values=new URLSearchParams(location.search).getAll('hud');
    if(values.length!==1||values[0]!=='diagnostic')return false;
    return !Array.from(document.querySelectorAll('span.nav a[href]')).some(a=>
      !a.closest('.postbody,'+excluded)&&/\bstaralas\b/.test(
        (a.textContent+' '+a.getAttribute('href')).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')));
  }
  // Après le début de la lecture, seule une normalisation du titre est
  // anodine. Conserver la pagination et tout chemin non standard.
  const pageSujet=chemin=>/^(\/t\d+(?:p\d+)?)(?:-[^/]+)?\/?$/.exec(chemin)?.[1]||chemin;
  // Le lanceur V2.6 autorise le sujet avant de télécharger ce script. Si un
  // autre script a modifié l’URL entre-temps, la navigation du document garde
  // le sujet de départ. Le titre et la pagination ne font pas partie de son ID.
  function memeSujet(){
    const actuel=idSujet(location.pathname);
    if(!actuel||actuel==='556')return false;
    try{
      const adresse=window.performance?.getEntriesByType?.('navigation')?.[0]?.name;
      if(adresse){
        const origine=new URL(adresse);
        if(origine.origin===location.origin)return idSujet(origine.pathname)===actuel;
      }
    }catch{ /* Le navigateur peut restreindre les mesures de navigation. */ }
    // Sans mesure, Forumactif donne l’adresse canonique dans l’en-tête.
    const lien=document.head.querySelector('link[rel~="canonical"][href]');
    const initial=lien&&idSujet(cheminInterne(lien));
    return !initial||initial===actuel;
  }
  function typePage(ownStyle){
    const installed=document.head.querySelectorAll('[data-duralas-pilote]');
    if(window.DuralasHUD||(ownStyle?installed.length!==1||installed[0]!==ownStyle:installed.length)||
       new URLSearchParams(location.search).get('hud')==='off'||!memeSujet())return;
    const fils=filsAriane(document);
    if(fils.some(fil=>fil.some(id=>['2','67','46','342'].includes(id))))return;
    // Un désaccord sur f332 ne doit pas convertir une annonce comme un combat.
    const fiches=fils.filter(fil=>fil.at(-1)==='332');
    if(!fiches.length)return 'combat';
    if(fiches.length===fils.length)return 'fiche';
  }
