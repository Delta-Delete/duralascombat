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
  function typePage(){
    if(window.DuralasHUD||document.head.querySelector('[data-duralas-pilote]')||
       new URLSearchParams(location.search).get('hud')==='off'||/^\/t556(?:p\d+)?(?:[-/]|$)/.test(location.pathname))return;
    const fils=filsAriane(document);
    if(fils.some(fil=>fil.some(id=>['2','67','46','342'].includes(id))))return;
    // Un désaccord sur f332 ne doit pas convertir une annonce comme un combat.
    const fiches=fils.filter(fil=>fil.at(-1)==='332');
    if(!fiches.length)return 'combat';
    if(fiches.length===fils.length)return 'fiche';
  }
