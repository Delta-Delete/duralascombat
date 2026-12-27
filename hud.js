/* Dùralas • point d’entrée du lanceur Forumactif V2.6. */
(function(script){
  'use strict';
  if(!script)return;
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
  const navigationLink=n=>!n.closest('.postbody,'+excluded)&&!displayHidden(n);
  const eligiblePost=n=>!n.parentElement.closest('.postbody')&&!n.closest(excluded)&&!displayHidden(n);

  const active=n=>!n.closest(excluded)&&!displayHidden(n);
  function cheminInterne(lien){
    try{
      const url=new URL(lien.getAttribute('href'),location.origin);
      return url.origin===location.origin?url.pathname:'';
    }catch{return ''}
  }
  function filsAriane(doc){
    const fils=[];
    for(const nav of doc.querySelectorAll('span.nav')){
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
  function diagnosticRequested(){
    const values=new URLSearchParams(location.search).getAll('hud');
    if(values.length!==1||values[0]!=='diagnostic')return false;
    return !Array.from(document.querySelectorAll('span.nav a[href]')).some(a=>
      !a.closest('.postbody,'+excluded)&&/\bstaralas\b/.test(
        (a.textContent+' '+a.getAttribute('href')).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')));
  }
  const pageSujet=chemin=>/^(\/t\d+(?:p\d+)?)(?:-[^/]+)?\/?$/.exec(chemin)?.[1]||chemin;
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
    const fiches=fils.filter(fil=>fil.at(-1)==='332');
    if(!fiches.length)return 'combat';
    if(fiches.length===fils.length)return 'fiche';
  }
  const outsideCombat=(()=>{
    const outsideWords=/hors(?:[\s\p{Pd}]+d[eu])?[\s\p{Pd}]+combat/u;
    const expression=new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])`+outsideWords.source+String.raw`(?![\p{L}\p{N}_])`,'giu');
    return Object.freeze({
      words:outsideWords.source,
      strip:text=>text.replace(expression,' '),
      matches:text=>text.search(expression)!==-1
    });
  })();

  function isCombatTitle(text){
    return /(?:^|[^\p{L}\p{N}_])(?:combat|duel|vs|versus|tour\s*\d+|t\.?\s*\d+)(?![\p{L}\p{N}_])/iu.test(outsideCombat.strip(text));
  }

  const lootHeading=/^\s*butins?\s*(?:[?:]\s*)?(?:au choix\s*[:?]?)?\s*$/iu;
  const archiveMarkers=(()=>{
    const archiveTitleSelector='.titre,.titrerace,div[align="center"],center,font[color]';
    const archiveColors={
      'vitalité':new Set(['green','#003300','#009900','#00cc00','#006600','#336600','#008000']),
      'vitesse':new Set(['orange','#ff9900','#ffcc00','#ff9933','#cc6600','#ffd700']),
      'dégâts':new Set(['red','#ff0000','#ff3300','#cc0000'])
    };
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
  function captureCandidate(post){
    const allowed=n=>!n.closest(excluded)&&!displayHidden(n);
    if(!post.querySelector('div.vitalité')){
      const block=post.firstElementChild;
      if(!block?.querySelector('font[color="green"]')||!archiveMarkers.isCapture(post,allowed))return false;
      const fields=Array.from(block.querySelectorAll('font[color]'));
      return fields.length===6&&fields.every((n,i)=>n.parentElement===block&&allowed(n)&&!n.children.length&&
        archiveMarkers.hasColor(['vitalité','vitesse','dégâts'][i%3],n.getAttribute('color').toLowerCase())&&
        n.textContent.trim().toLowerCase()===['vitalité','vitesse','dégâts'][i%3]&&
        n.nextSibling?.nodeType===3&&/^\s*\d{1,8}\s*$/.test(n.nextSibling.data));
    }
    return archiveMarkers.isCapture(post,allowed)&&['vitalité','vitesse','dégâts'].every(stat=>
      Array.from(post.querySelectorAll('div.'+stat)).filter(n=>allowed(n)&&!n.closest('li,ul,ol')).length===2);
  }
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
    if(contient('font[color]',n=>archiveMarkers.hasColor('vitalité',n.getAttribute('color').toLowerCase())&&/^\s*\d/.test(n.textContent))&&
       (contient(archiveMarkers.titleSelector,n=>visibleMarker(n,post)&&
         (isCombatTitle(n.textContent)||/\b(?:capture|jcj|pnj|entraînement)\b/i.test(n.textContent)))||archiveMarkers.startsDuel(post.firstChild)||archiveMarkers.startsDuel(post.firstChild?.firstChild))&&
       /vitess?e\s*[:;]/i.test(post.textContent)&&/dég[aâ]ts?\s*[:;]/i.test(post.textContent))return true;
    return captureCandidate(post);
  }
  let pending=false;
  script.duralasStart=async function(base,revision){
    if(pending||typeof revision!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(revision))return false;
    const type=typePage(),diagnostic=diagnosticRequested();
    if(!type||(!diagnostic&&!candidat(type==='fiche')))return false;
    const original=pageSujet(location.pathname);
    pending=true;
    try{
      const source=new URL(script.src);
      if(source.protocol!=='https:'||source.username||source.password||
         source.href!==base+'hud.js?v='+revision||new URL('.',source).href!==base)return false;
      const engine=document.createElement('script');
      engine.async=true;
      engine.crossOrigin='anonymous';
      engine.referrerPolicy='no-referrer';
      engine.src=new URL('moteur.js?v='+revision,source).href;
      const loaded=await new Promise(resolve=>{
        const finish=ok=>{
          clearTimeout(timer);
          engine.onload=engine.onerror=null;
          engine.remove();
          resolve(ok);
        };
        const timer=setTimeout(()=>finish(false),8000);
        engine.onerror=()=>finish(false);
        engine.onload=()=>finish(true);
        try{document.head.appendChild(engine)}catch{finish(false)}
      });
      if(!loaded||typeof engine.duralasStart!=='function'||original!==pageSujet(location.pathname)||
         typePage()!==type||diagnostic!==diagnosticRequested())return false;
      return await engine.duralasStart(base,revision);
    }catch{return false}
    finally{pending=false}
  };
})(document.currentScript);
