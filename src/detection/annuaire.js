  // L'activation réservée aux fiches repose sur le dernier forum du fil d'Ariane.
  function repertoireStats(){
    const derniers=[];
    for(const nav of document.querySelectorAll('span.nav')){
      if(nav.closest('.postbody'))continue;
      const forums=Array.from(nav.querySelectorAll('a.nav[href]')).map(a=>{
        const u=new URL(a.getAttribute('href'),location.origin);
        return u.origin===location.origin&&/^\/f(\d+)(?:p\d+)?(?:[-/]|$)/.exec(u.pathname)?.[1];
      }).filter(Boolean);
      if(forums.length)derniers.push(forums.at(-1));
    }
    return derniers.length>0&&derniers.every(id=>id==='332');
  }
  // Forumactif affiche IMPORTANT / CRIÉE PUBLIQUE dans le répertoire, pas dans
  // le sujet lui-même. Une classification absente ou ambiguë ne doit rien activer.
  async function ficheOrdinaire(signal){
    const sujet=/^\/t(\d+)(?:p\d+)?(?:[-/]|$)/.exec(location.pathname)?.[1];
    if(!sujet)return false;
    const initial='/f332-fiche-de-statistiques',visites=new Set(),aLire=[initial];
    const idSujet=a=>{
      const u=new URL(a.getAttribute('href'),location.origin);
      return u.origin===location.origin&&/^\/t(\d+)(?:p\d+)?(?:[-/]|$)/.exec(u.pathname)?.[1];
    };
    while(aLire.length&&visites.size<12){
      const chemin=aLire.shift();if(visites.has(chemin))continue;
      visites.add(chemin);
      const r=await fetch(chemin,{credentials:'same-origin',cache:'no-store',signal,redirect:'error'});
      if(!r.ok)return false;
      const page=new DOMParser().parseFromString(await r.text(),'text/html');
      const liens=Array.from(page.querySelectorAll('a.topictitle[href]'));
      if(!liens.length)return false;
      const matches=liens.filter(a=>idSujet(a)===sujet);
      if(matches.length){
        if(matches.length!==1)return false;
        const a=matches[0],titre=a.parentElement,bloc=titre?.parentElement;
        return !!(titre?.matches('h2.topic-title')&&bloc?.matches('div.topictitle')&&
          Array.from(bloc.childNodes).every(n=>n===titre||n.nodeType===8||n.nodeType===3&&!n.textContent.trim()));
      }
      for(const a of page.querySelectorAll('a[href]')){
        const u=new URL(a.getAttribute('href'),location.origin);
        if(u.origin===location.origin&&/^\/f332(?:p\d+)?-fiche-de-statistiques$/.test(u.pathname)&&
           !visites.has(u.pathname)&&!aLire.includes(u.pathname))aLire.push(u.pathname);
      }
    }
    return false;
  }
