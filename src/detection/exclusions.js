  // Commun au préfiltre, au lecteur courant et aux reprises d’archives.
  const tradingCards='.ny-carte-tcg,.ny-carte-front,.ny-carte-back';
  const customCards=tradingCards+',.blur';
  const combatCards='.FdCBase,.FdCVahresh';
  const archiveLayouts=customCards+',.CV56,.dr56,.bestiaire-fiche';
  const archiveBlockers=archiveLayouts+',[data-fdc-ignore]';
  const reservedZones = [customCards,
    'code','pre','blockquote','q','textarea','form','script','style','template',
    '[contenteditable]:not([contenteditable="false"])','.signature','.sig','.postprofile',
    '.quote','.quotecontent','.spoiler','.post-signature','.signature_div','.postprofile-info','.bestiaire-fiche','.fiche-personnage','.profil','.codebox','.code','.spoiler_content','.FdCCode',
  ].join(',');
  const untouched = [reservedZones,
    combatCards,'.CV56','.dr56','[data-fdc]','[data-fdc-team]','[data-fdc-ignore]'
  ].join(',');
  const excluded = [untouched,
    '.capacité_spéciale','.capacité_spéciale_active','.capacité-spéciale',
    '.capacité_spéciale_utilisée','.capacité_spéciale_imblocable'
  ].join(',');
  // Forumactif laisse parfois une balise de citation brute à côté d'un
  // combat valide. Repérer la seule plage citée, sans toucher au message.
  const rawOpening=/\[\s*(?:quote|spoiler|code)\s*(?:=[^\]]*)?\]/i;
  let rawProtected;
  function withRawProtection(post,read){
    const previous=rawProtected;
    rawProtected=undefined;
    try{
      if(rawOpening.test(post.textContent)){
        rawProtected=new WeakSet();
        const opened=[],pending=[post];
        while(pending.length){
          const n=pending.pop();
          if(n.nodeType===1&&n!==post&&n.matches(untouched))continue;
          if(opened.length)rawProtected.add(n);
          if(n.nodeType===3){
            for(const tag of n.data.matchAll(/\[\s*(\/?)\s*(quote|spoiler|code)\s*(?:=[^\]]*)?\]/gi)){
              const name=tag[2].toLowerCase();
              if(!tag[1]){opened.push(name);rawProtected.add(n)}
              else if(opened.at(-1)===name)opened.pop();
            }
          }else if(n.nodeType===1){
            for(let child=n.lastChild;child;child=child.previousSibling)pending.push(child);
          }
        }
      }
      return read();
    }finally{rawProtected=previous}
  }
  const archiveTitleSelector='.titre,.titrerace,div[align="center"],center,font[color]';
  // Partager le même test entre le préfiltre, les indices et les calculs.
  // Une ancienne valeur barrée peut rester lisible mais ne fait pas foi.
  const hiddenStyle=/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse))\s*(?:!\s*important\s*)?(?:;|$)/i;
  const invisibleStat=/(?:^|;)\s*(?:opacity\s*:\s*[+-]?(?:0+(?:\.0*)?|\.0+)%?|font-size\s*:\s*(?:0+(?:\.0*)?|\.0+)(?:[a-z]+|%)?)\s*(?:!\s*important\s*)?(?:;|$)/i;
  function hiddenElement(el,style){
    return rawProtected?.has(el)||el.hasAttribute('hidden')||el.hasAttribute('inert')||
      /^\s*true\s*$/i.test(el.getAttribute('aria-hidden')||'')||hiddenStyle.test(style)||invisibleStat.test(style);
  }
  function displayHidden(el){
    for(let n=el;n;n=n.parentElement){
      if(n.nodeType!==1)continue;
      const style=n.getAttribute('style')||'';
      if(hiddenElement(n,style))return true;
    }
    return false;
  }
  function concealed(n,root,statValue=false){
    for(let p=n;p&&p!==root;p=p.parentElement){
      if(p.nodeType!==1)continue;
      const style=p.getAttribute('style')||'';
      if(hiddenElement(p,style)||/line-through/i.test(style))return true;
      if(statValue&&p.matches(reservedZones))return true;
    }
    return false;
  }
  // textContent contient également le texte des spoilers et des descendants
  // masqués. Un libellé ambigu n'est pas une preuve de combat. Un pictogramme
  // décoratif vide ne retire pas sa valeur à un libellé par ailleurs lisible.
  function visibleMarker(n,root){
    if(n?.nodeType!==1||n.closest(excluded)||displayHidden(root)||concealed(n,root,true))return false;
    return !(rawProtected&&rawOpening.test(n.textContent))&&readableChildren(n);
  }
  function readableChildren(n){
    if(n.children.length)for(const child of n.querySelectorAll('*')){
      if((child.matches(excluded)||concealed(child,child.parentElement,true))&&child.textContent.trim())return false;
    }
    return true;
  }
  // Un lien d’annuaire cité ou copié par un membre ne qualifie pas le sujet.
  const navigationLink=n=>!n.closest('.postbody,'+excluded)&&!displayHidden(n);
  // Même sélection avant les téléchargements et après le retour du réseau.
  const eligiblePost=n=>!n.parentElement.closest('.postbody')&&!n.closest(excluded)&&!displayHidden(n);
