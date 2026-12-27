  // La date est celle du bandeau de CE message. Le profil de l’auteur, le
  // contenu, la date d’édition et les autres tours du sujet ne font pas foi.
  function publishedBefore2024(root){
    const table=root.parentElement?.closest('table');
    if(!table||!is(table.parentElement?.parentElement,'tr.post[id]')||
       root.closest('.post')!==table.parentElement.parentElement)return false;
    const row=table.querySelector(':scope > tbody > tr, :scope > tr');
    const header=row?.firstElementChild;
    if(!is(header,'td')||header.contains(root))return false;
    const stamps=header.querySelectorAll(':scope > span.postdetails:not(.poster-profile)');
    const stamp=stamps[0],date=stamp?.lastChild;
    if(stamps.length!==1||date?.nodeType!==3||!is(date.previousSibling,'img')||
       !is(stamp.firstElementChild,'img')||stamp.firstElementChild===date.previousSibling)return false;
    const match=/^(Lun|Mar|Mer|Jeu|Ven|Sam|Dim) (\d{1,2}) (Jan|Fév|Mar|Avr|Mai|Juin|Juil|Aoû|Sep|Oct|Nov|Déc) (20\d\d) - (?:[01]?\d|2[0-3]):[0-5]\d$/.exec(date.data.trim());
    if(!match||+match[4]>=2024)return false;
    const month='Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc'.split(' ').indexOf(match[3]);
    const days=[31,+match[4]%4===0?29:28,31,30,31,30,31,31,30,31,30,31];
    return +match[2]>=1&&+match[2]<=days[month];
  }

  // Les avertissements d’état inconnu ou de vitesse ne suffisent pas à
  // disqualifier une lecture complète. Ne se fier ni aux textes ni aux
  // marqueurs de carte que pourrait avoir écrits l’auteur.
  function keepNativeArchive(root){
    if(!publishedBefore2024(root))return false;
    return partialArchives.has(root)||ownedCards(root).some(c=>c.dataset.partial)||
      unconvertedFighters(root).length>0||
      Array.from(root.querySelectorAll('[data-fdc-powers]')).some(n=>originals.has(n));
  }
