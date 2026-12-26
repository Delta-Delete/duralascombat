  // Forumactif signale les annonces dans le répertoire. Un titre ordinaire
  // ne contient que son lien, sans marque avant ou après, même dans le h2.
  function entreeOrdinaire(lien){
    const titre=lien.parentElement,bloc=titre?.parentElement;
    const seul=(parent,enfant)=>Array.from(parent.childNodes).every(n=>
      n===enfant||n.nodeType===8||n.nodeType===3&&!n.textContent.trim());
    return !!(lien.textContent.trim()&&titre?.matches('h2.topic-title')&&bloc?.matches('div.topictitle')&&
      seul(bloc,titre)&&seul(titre,lien));
  }
  async function ficheOrdinaire(signal){
    const idSujet=chemin=>/^\/t(\d+)(?:p\d+)?(?:[-/]|$)/.exec(chemin)?.[1];
    const sujet=idSujet(location.pathname);
    if(!sujet)return false;
    // Le Set ordonné inclut les pages suivantes découvertes au fil de la lecture.
    // Le délai du pilote porte sur l'ensemble des pages, sans requêtes parallèles.
    const maximum=16,pages=new Set(['/f332-fiche-de-statistiques']);
    let incomplet=false;
    for(const chemin of pages){
      if(signal.aborted)return false;
      const r=await fetch(chemin,{credentials:'same-origin',cache:'no-store',signal,redirect:'error'});
      if(!r.ok)return false;
      const page=new DOMParser().parseFromString(await r.text(),'text/html');
      const liens=Array.from(page.querySelectorAll('a.topictitle[href]')).filter(navigationLink);
      if(!liens.length||signal.aborted)return false;
      const trouves=liens.filter(lien=>idSujet(cheminInterne(lien))===sujet);
      if(trouves.length)return trouves.length===1&&entreeOrdinaire(trouves[0]);
      for(const lien of page.querySelectorAll('a[href]')){
        const suite=cheminInterne(lien);
        if(!/^\/f332p[1-9]\d*-fiche-de-statistiques$/.test(suite)||pages.has(suite))continue;
        if(!navigationLink(lien))continue;
        if(pages.size===maximum){incomplet=true;break}
        pages.add(suite);
      }
    }
    if(incomplet)console.warn('Dùralas • répertoire incomplet après '+maximum+' pages. Affichage original conservé.');
    return false;
  }
