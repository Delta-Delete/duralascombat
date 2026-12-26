  // Commun au préfiltre, au lecteur courant et aux reprises d’archives.
  const customCards='.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.blur';
  const reservedZones = [customCards,
    'code','pre','blockquote','q','textarea','form','script','style','template',
    '[contenteditable]:not([contenteditable="false"])','.signature','.sig','.postprofile',
    '.quote','.quotecontent','.spoiler','.post-signature','.signature_div','.postprofile-info','.bestiaire-fiche','.fiche-personnage','.profil','.codebox','.code','.spoiler_content','.FdCCode',
  ].join(',');
  const untouched = [reservedZones,
    '.FdCBase','.FdCVahresh','.CV56','.dr56','[data-fdc]','[data-fdc-team]','[data-fdc-ignore]'
  ].join(',');
  const excluded = [untouched,
    '.capacité_spéciale','.capacité_spéciale_active','.capacité-spéciale'
  ].join(',');
  function displayHidden(el){
    for(let n=el;n;n=n.parentElement){
      if(n.hasAttribute('hidden')||n.hasAttribute('inert')||/^true$/i.test(n.getAttribute('aria-hidden')||'')||
         /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse))\s*(?:!\s*important\s*)?(?:;|$)/i.test(n.getAttribute('style')||''))return true;
    }
    return false;
  }
  // Un lien d’annuaire cité ou copié par un membre ne qualifie pas le sujet.
  const navigationLink=n=>!n.closest('.postbody,'+excluded)&&!displayHidden(n);
  // Même sélection avant les téléchargements et après le retour du réseau.
  const eligiblePost=n=>!n.parentElement.closest('.postbody')&&!n.closest(excluded)&&!displayHidden(n);
