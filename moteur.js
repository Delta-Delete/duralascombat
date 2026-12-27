/* Dùralas • moteur de lecture V2.6. Seul le lanceur déclenche le rendu. */
(function(script){
  'use strict';
  if(!script)return;
  let enCours=false;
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
  function entreeOrdinaire(lien){
    const titre=lien.parentElement,bloc=titre?.parentElement;
    const seul=(parent,enfant)=>Array.from(parent.childNodes).every(n=>
      n===enfant||n.nodeType===8||n.nodeType===3&&!n.textContent.trim());
    return !!(lien.textContent.trim()&&titre?.matches('h2.topic-title')&&bloc?.matches('div.topictitle')&&
      seul(bloc,titre)&&seul(titre,lien));
  }
  async function ficheOrdinaire(signal,memePage){
    const sujet=idSujet(location.pathname);
    if(!sujet)return false;
    const maximum=16,pages=new Set(['/f332-fiche-de-statistiques']);
    let incomplet=false;
    for(const chemin of pages){
      if(signal.aborted)return false;
      const r=await fetch(chemin,{credentials:'same-origin',cache:'no-store',signal,redirect:'error'});
      if(!r.ok)return false;
      const html=await r.text();
      if(signal.aborted||!memePage())return false;
      const page=new DOMParser().parseFromString(html,'text/html');
      const liens=Array.from(page.querySelectorAll('a.topictitle[href]')).filter(navigationLink);
      if(!liens.length)return false;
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
  function verifier(ok){
    if(!ok)throw new Error('Données du pilote invalides');
  }
  function https(url){
    verifier(typeof url==='string'&&/^https:\/\/[^\s\\]+$/i.test(url)&&!/[\u0000-\u001f\u007f]/.test(url));
    const parsed=new URL(url);
    verifier(parsed.protocol==='https:'&&parsed.hostname&&!parsed.username&&!parsed.password);
    return parsed;
  }
  function fichier(base,chemin,revision){
    const url=new URL(chemin,base);
    url.searchParams.set('v',revision);
    return url.href;
  }
  function lireRegistre(registre,base,revision){
    verifier(registre?.version===1&&Array.isArray(registre.portraits)&&registre.portraits.length<=5000);
    const ids=new Set(),noms=new Set(),portraits=[];
    function indexer(nom){
      verifier(typeof nom==='string' && nom.length<=150 && nom.trim() && !/[\u0000-\u001f\u007f]/.test(nom));
      const cle=nom.normalize('NFC').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('fr');
      verifier(!noms.has(cle));
      noms.add(cle);
    }
    const entre=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
    for(const p of registre.portraits){
      verifier(typeof p?.id==='string' && /^[a-z0-9_-]{1,80}$/i.test(p.id) && !ids.has(p.id.toLowerCase()));
      ids.add(p.id.toLowerCase());
      const {id,name,aliases=[],ratio,x,y,zoom,mirror=false,paper=false,overflow=false,portraitOpacity}=p;
      indexer(name);
      verifier(Array.isArray(aliases)&&aliases.length<=40);
      aliases.forEach(indexer);
      const profile={name,aliases,category:p.category};
      if(p.category==='joueur'&&/^[1-9]\d{0,8}$/.test(String(p.forumId)))profile.forumId=String(p.forumId);
      if(Number.isInteger(portraitOpacity)&&entre(portraitOpacity,0,100))profile.portraitOpacity=portraitOpacity;
      if(p.src===''){
        portraits.push({...profile,src:''});
        continue;
      }
      verifier(typeof p.src==='string'&&entre(ratio,.01,100)&&entre(x,0,100)&&entre(y,0,100)&&entre(zoom,45,230));
      verifier([mirror,paper,overflow].every(v=>typeof v==='boolean'));
      const chemin=p.src.match(/^(?:art|uploads)\/([a-z0-9_-]+)\.(?:png|webp|jpg)$/i) ||
        p.src.match(/^webp\/([a-z0-9_-]+)\.webp$/i);
      if(chemin)verifier(chemin[1]===id);
      const src=chemin?fichier(base,p.src,revision):https(p.src).href;
      portraits.push({...profile,src,ratio,x,y,zoom,mirror,paper,overflow});
    }
    return portraits;
  }
  const refusals=Object.freeze({
    markup:'Une balise de capacité semble mal fermée. Vérifie ses guillemets.',
    duel:'Les limites du duel sont ambiguës. Vérifie les deux fiches et leur séparation.',
    list:'Une liste ne permet pas de séparer les capacités des fiches.',
    group:'Le lecteur ne peut pas délimiter les groupes de combattants.',
    divider:'Le séparateur du bestiaire ne délimite pas correctement les deux camps.',
    emptySide:'Un côté du séparateur ne contient aucune fiche lisible.',
    earlyArchive:'Un tour antérieur à 2024 doit pouvoir être lu en entier pour recevoir le HUD.',
    vulture:'Le duel du Vautour exige trois fiches et les effets prévus pour chaque combattant.',
    hunt:'Des points de vie restent isolés dans le bloc de chasse.',
    incomplete:'Une ligne de statistiques reste sans fiche. Le HUD conserve le message entier.'
  });
  const hints=Object.freeze({
    tag:'Place la vitalité dans une balise strong ou span.',
    health:'Vérifie la valeur des PV et conserve une seule classe de statistique.',
    name:'Le nom avant les PV est illisible ou absent. Vérifie aussi les deux-points.',
    mismatch:'Le libellé et la classe de la statistique ne correspondent pas.',
    duplicate:'Une même statistique apparaît deux fois.',
    hidden:'Un libellé ou une valeur est masqué.',
    speed:'Vitesse non lue. Vérifie le libellé et la classe vitesse.',
    action:'Après la vitesse, vérifie les dégâts, les soins ou l’absorption.',
    order:'Place la vitesse avant les dégâts.',
    tail:'Vérifie la fin de la fiche et les capacités qui suivent les statistiques.'
  });
  const diagnosticTexts=Object.freeze({refusals,hints});
  function mountDiagnostic({entries,unavailable,cardAt},base,revision){
    const labels={ok:'Lu',partial:'Lecture partielle',refused:'Lecture refusée',
      native:'Format d’origine',notice:'À vérifier'};
    const context={
      prefilter:'Les indices visibles ne suffisent pas à déclencher le HUD sur cette page. Vérifie les balises des statistiques et le titre du combat.',
      context:'Le contexte du combat n’est pas confirmé. Vérifie le titre, la séparation des camps ou la vitesse d’équipe.',
      preserved:'Le lecteur conserve volontairement ce tour dans son format d’origine.',
      unknown:'Le lecteur n’a pas identifié la cause exacte. Vérifie la structure de ce message dans le simulateur.'
    };
    const advice={
      'Doublon':'Vérifie si le titre des capacités apparaît deux fois.',
      'Nom répété':'Vérifie si les combattants homonymes sont distincts.',
      'État contradictoire':'Compare le titre du groupe avec les états des capacités.',
      'État non renseigné':'Vérifie les classes d’état des capacités anciennes.',
      'Attribution non précisée':'Un bloc de capacités ne peut pas être rattaché à un seul combattant.',
      'Balise invalide':'Vérifie la balise de capacité. Les statistiques lisibles sont conservées.',
      'Fiche non convertie':'Un bloc de statistiques reste en dehors des fiches.',
      'Écart à vérifier':'Compare la vitesse publiée et la somme indiquée dans la légende du combat.',
      'Calcul indisponible':'La vitesse d’équipe ne peut pas être calculée avec certitude.'
    };
    const number=(n,unit)=>n+' '+unit+(n>1?'s':'');
    const review=entries.filter(e=>e.report.status!=='ok').length;
    const panel=document.createElement('aside');
    panel.setAttribute('data-fdc-diagnostic','');
    panel.setAttribute('aria-label','Diagnostic du HUD');
    function add(parent,tag,text,cls){
      const el=document.createElement(tag);
      if(cls)el.className=cls;
      if(text)el.textContent=text;
      parent.append(el);
      return el;
    }
    function button(parent,attr,text,action){
      const el=add(parent,'button',text);
      el.type='button';
      el.setAttribute('data-fdc-'+attr,'');
      el.addEventListener('click',action);
      return el;
    }
    const sheet=add(panel,'link');
    sheet.rel='stylesheet';
    sheet.referrerPolicy='no-referrer';
    sheet.crossOrigin='anonymous';
    sheet.href=fichier(base,'styles/diagnostic.css',revision);
    const head=add(panel,'div','','diag-bar');
    const toggle=button(head,'toggle','Diagnostic',()=>expand(body.hidden));
    const total=add(toggle,'span',review?review+' à vérifier':number(entries.length,'message'));
    if(review)total.className='diag-attention';
    const close=button(head,'dismiss','×',()=>{
      panel.remove();
      try{
        const url=new URL(location.href);
        if(url.searchParams.get('hud')==='diagnostic'){
          url.searchParams.delete('hud');
          window.history.replaceState(window.history.state,'',url.href);
        }
      }catch{ /* Une politique du navigateur peut interdire la réécriture. */ }
    });
    close.setAttribute('aria-label','Quitter le diagnostic');
    close.title='Quitter le diagnostic';
    const body=add(panel,'div','','diag-body');
    function expand(open){
      body.hidden=!open;
      toggle.setAttribute('aria-expanded',String(open));
      toggle.title=open?'Réduire le diagnostic':'Afficher le diagnostic';
    }
    expand(true);
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!body.hidden){
        e.stopPropagation();
        expand(false);
        toggle.focus();
      }
    });
    const bar=add(body,'div','','diag-controls');
    add(bar,'span','HUD '+revision+' · Cette page');
    const list=add(body,'div','','diag-list');
    if(unavailable)add(list,'p','Analyse indisponible pour '+number(unavailable,'message')+'.','diag-note');
    if(!entries.length&&!unavailable)add(list,'p','Aucun bloc de statistiques à examiner sur cette page. Les contenus protégés et les tours datés d’avant 2024 sont ignorés.','diag-note');
    for(const {post,number:index,report:r} of entries){
      const row=add(list,'section');
      row.setAttribute('data-fdc-result',r.status);
      const line=add(row,'div','','diag-row');
      add(line,'strong','Message '+index);
      add(line,'span',labels[r.status],'diag-status');
      function show(target,control){
        if(!target||!document.body.contains(target)){
          control.disabled=true;
          add(row,'p','Cet élément a quitté la page. Recharge le sujet pour actualiser le diagnostic.');
          return;
        }
        expand(false);
        toggle.focus({preventScroll:true});
        target.scrollIntoView({block:'start',behavior:'instant'});
        window.scrollBy?.(0,-72);
      }
      const locate=button(line,'locate','Voir',()=>show(post,locate));
      locate.setAttribute('aria-label','Voir le message '+index);
      if(r.count)add(row,'p',number(r.count,'fiche')+(r.reader?' · '+r.reader:''),'diag-details');
      function cause(code,text){
        add(row,'p',text).setAttribute('data-fdc-cause',code);
      }
      if(r.reason)cause(r.reason,refusals[r.reason]||context[r.reason]||context.unknown);
      if(r.status==='partial'){
        if(r.partial){
          cause('partial',number(r.partial,'fiche')+' à relire. Vérifie les capacités laissées dans le texte d’origine.');
          const targets=add(row,'div','','diag-targets');
          for(const position of r.positions){
            const link=button(targets,'card','Fiche '+position,()=>{
              const card=cardAt(post,position);
              show(card?.hasAttribute('data-partial')?card:null,link);
            });
            link.setAttribute('aria-label','Voir la fiche '+position+' du message '+index);
          }
        }
        else cause('partial','Des blocs restent dans leur format d’origine. Vérifie les limites des fiches et les statistiques isolées.');
      }
      for(const kind of r.warnings)if(advice[kind])add(row,'p',kind+' · '+advice[kind]);
      const fields=r.remaining.filter(v=>hints[v.reason]);
      for(const v of fields.slice(0,3))cause(v.reason,'Vitalité n° '+v.position+' · '+hints[v.reason]);
      if(fields.length>3)add(row,'p',number(fields.length-3,'repère')+' de plus à vérifier.');
      if(!r.remaining.length&&r.labelsLeft&&!r.count)add(row,'p','Vérifie le nom et les PV avant les lignes de statistiques.');
      if(r.count&&r.labelsLeft)add(row,'p',number(r.labelsLeft,'libellé')+' de statistique hors fiche.');
    }
    if(review&&review<entries.length){
      const filter=button(bar,'filter','À vérifier uniquement',()=>filterRows(filter.getAttribute('aria-pressed')!=='true'));
      function filterRows(on){
        filter.setAttribute('aria-pressed',String(on));
        for(const row of list.querySelectorAll('[data-fdc-result="ok"]'))row.hidden=on;
        list.scrollTop=0;
      }
      filterRows(true);
    }
    document.body.append(panel);
  }
  function moteur(portraits,initialOpacity,preview=false,diagnostic){
  const key = s => String(s).normalize('NFC').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const originals = new WeakMap();
  const stats=['vitalité','vitesse','dégâts','aura','absorption','soin','soins'];
  const header=':is(span,strong).bestiaire-champ', strike='s,strike,del';
  const readingBreak='img,.image-absente,i.icon,hr,svg,video,audio,canvas,object,embed,iframe,input,select,button,textarea';
  const is=(n,selector)=>n?.nodeType===1 && n.matches(selector);
  const line=n=>is(n,'br');
  const blank=n=>n?.nodeType===8 || (n?.nodeType===3 && /^[\s:]*$/.test(n.data));
  const trim=s=>key(s).replace(/\s*:\s*$/,'');
  const separator=n=>n?.nodeType===3 && /^\s*\[(?:\s*=){2,}\s*\]\s*$/.test(n.data);
  const bad=customCards+',[data-fdc-ignore],[contenteditable]:not([contenteditable="false"]),form,script,style,template,.signature,[data-fdc],.FdCBase,.FdCVahresh,.CV56';
  const vital='strong.vitalité,span.vitalité', fast='strong.vitesse,span.vitesse';
  function step(node,dir='nextSibling'){
    let n=node?.[dir];
    while(n && (line(n)||blank(n))) n=n[dir];
    return n;
  }
  function range(a,b){
    if(!a||!b||a.parentNode!==b.parentNode)return [];
    const nodes=[];
    for(let n=a;n;n=n.nextSibling){
      nodes.push(n);
      if(n===b)return nodes;
    }
    return [];
  }
  function unsafe(nodes){
    return nodes.some(n=>n.nodeType===1 && (n.matches(bad)||n.querySelector(bad)));
  }

  function stat(n){
    if(!is(n,'strong,span')||!n.textContent.trim())return '';
    const types=stats.filter(t=>n.classList.contains(t));
    if(types.length!==1)return '';
    return types[0]==='soins'?'soin':types[0];
  }
  function crossedAura(label,root,fiche){
    const valueOnly=is(label,header);
    if(valueOnly&&(fiche||trim(label.textContent)!=='aura'))return;
    const end=valueOnly?step(label):label;
    const wrapper=is(end,'span')&&!end.attributes.length&&end.childNodes.length===1?end:null;
    const crossed=wrapper?wrapper.firstChild:end;
    if(!is(crossed,strike)||crossed.attributes.length)return;
    const caption=valueOnly?label:crossed.firstElementChild,val=crossed.lastElementChild;
    if(!is(caption,header)||stat(val)!=='aura'||!visibleMarker(caption,root)||!visibleMarker(val,root))return;
    const colon=caption.nextSibling;
    if(valueOnly){
      if(crossed.children.length!==1||!Array.from(crossed.childNodes).every(n=>n===val||n.nodeType===3&&!n.data.trim())||
         colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.nextSibling!==end)return;
    }else{
      const text=trim(caption.textContent);
      if(text==='aura exaltée'&&wrapper&&!fiche&&newFormatAllowed(caption)&&!publishedBefore2024(root)){
        const note=val.nextSibling;
        if(crossed.firstChild!==caption||caption.children.length||caption.attributes.length!==1||
           !abilityText(colon,/^:$/)||colon.nextSibling!==val||!is(val,'strong.aura')||val.attributes.length!==1||
           val.classList.length!==1||val.children.length||val.textContent.trim()!=='0'||!line(wrapper.previousSibling)||
           !line(wrapper.nextSibling)||!abilityText(note,/^\(T1 avec le livre\)$/i)||note!==crossed.lastChild)return;
        return {kind:'aura',crossed,wrapper,val,label:caption,end,after:[note]};
      }
      if(text!=='aura'&&!(text==='aura solaire'&&newFormatAllowed(caption)))return;
      if(crossed.children.length!==2||crossed.firstChild!==caption||crossed.lastChild!==val||step(caption)!==val)return;
      if(!wrapper&&(colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.nextSibling!==val))return;
    }
    if((valueOnly||!wrapper)&&(val.children.length||integer(val.textContent)===null||
        end.nextSibling&&!line(end.nextSibling)&&!blank(end.nextSibling)))return;
    return {kind:'aura',crossed,wrapper,val,label:caption,end,after:[]};
  }
  function profileCode(n){
    return is(n,'dl.codebox')&&n.className==='codebox'&&n.attributes.length===1&&!displayHidden(n)&&
      is(n.firstElementChild,'dt')&&is(n.lastElementChild,'dd.code');
  }
  function profileNext(node){
    let n=node.nextSibling;
    if(!line(n))return;
    while(line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim())n=n.nextSibling;
    return n;
  }
  function profileBullets(box){
    const rows=[];
    let n=box.firstChild;
    while(n&&rows.length<40){
      const name=n.nextSibling;
      if(!abilityText(n,/^[-–—]$/)||!is(name,'strong')||name.attributes.length||
         name.children.length||!description(name.nextSibling))return;
      const parts=[name];
      n=name.nextSibling;
      while(n&&!line(n)){
        if(parts.length>=30||n.nodeType!==3&&(!is(n,'font[color]')||n.children.length||
           n.attributes.length!==1||!/^#[0-9a-f]{6}$/i.test(n.getAttribute('color'))))return;
        parts.push(n);n=n.nextSibling;
      }
      const entry=legacyTextEntry(parts.map(p=>p.textContent).join(''));
      if(!entry||entry.note)return;
      const {text,...flags}=entry;
      rows.push({parts,...flags});
      if(n){
        if(n.attributes.length)return;
        n=n.nextSibling;
      }
    }
    if(!n&&rows.length>=2)return rows;
  }
  function profileAbilities(root,label,parents){
    if(!abilityHeading(label)||!line(label.previousSibling)||!combatDetail(label)||
       !visibleMarker(label,root)||label.closest('li,ul,ol'))return;
    const first=step(label);
    if(is(first,'i')&&!first.attributes.length&&visibleMarker(first,root)&&profileCode(profileNext(first))&&
       abilityText(label.nextSibling,/^:$/)&&profileNext(label.nextSibling)===first){
      const rows=profileBullets(first);
      if(!rows)return;
      parents.push(first);
      return {label,last:first,rows};
    }
    if(first!==label.nextSibling||!abilityText(first,/^:\s*\S/)||rawProtected?.has(first))return;
    const text=first.data.trim().replace(/^:\s*/,'');
    const next=profileNext(first);
    if(/^[-–—]\s*\/$/.test(text)&&profileCode(next))return {last:first,none:true};
    if(/^Peut utiliser le dé\s*[-–—]\s*[\p{L} ’'-]{1,60}\.(?: Peut également [^:\n\[\]]{1,150}\.)?$/iu.test(text)&&
       next?.nodeType===3&&!rawProtected?.has(next)&&profileCode(profileNext(next))){
      const entry=legacyTextEntry(next.data);
      if(entry&&!entry.note)return {label,last:next,rows:[{text,note:true},entry]};
    }
    if(!abilityHeading(next)||!combatDetail(next)||!visibleMarker(next,root))return;
    const note=next.nextSibling;
    if(!abilityText(note,/^:\s*Grand instrument à cordes?\s*\(\d{1,2} partitions?\)\s*;?$/i))return;
    const book=profileNext(note),heading=detailBlock(book),entry=legacyTextEntry(text);
    if(entry&&!entry.note&&heading&&/^partitions?$/.test(trim(heading.textContent))&&profileCode(profileNext(book)))
      return {label,last:note,rows:[entry,{text:note.data.trim().replace(/^:\s*/,''),note:true}]};
  }

  function profileEnd(code){
    if(!profileCode(code))return false;
    const title=step(code);
    if(title&&(!is(title,'div[align="center"]')||title.attributes.length!==1||
       title.childNodes.length!==1||!is(title.firstChild,'strong')||title.firstChild.attributes.length||
       title.firstChild.children.length||!/^[eé]quipements?$/.test(trim(title.textContent))))return false;
    for(let n=code.nextSibling;n;n=n.nextSibling){
      if(rawProtected?.has(n))return false;
      if(n===title||n.nodeType===3||line(n)&&!n.attributes.length||
         is(n,'strong')&&!n.attributes.length&&!n.children.length&&!rawOpening.test(n.textContent))continue;
      return false;
    }
    return true;
  }
  function parse(hp,root,hunt,fiche=false,round=false){
    if(stat(hp)!=='vitalité'||hp.closest(excluded))return;
    if(concealed(hp,root))return;
    const head=heading(hp,root,hunt)||(!fiche&&(dungeonHeading(hp,root)||specializationHeading(hp,root)))||(round&&roundHead(hp,root));
    if(!head||!visibleMarker(head.name,root))return traceField(root,hp,'name');
    if(siegeEngine(head.name.textContent))return;
    if(head.role&&!visibleMarker(head.role,root))return;
    const health=readField(hp,null,'vitalité',fiche);
    const conditional=health.after.length&&conditionalDefeat(health.after,root);
    if(!fiche&&!conditional&&oldProtectionNotes.has(hp)&&hp.textContent==='0'&&key(head.name.textContent)==='mirage'){
      head.out=true;head.retired=false;head.auxiliary=true;
    }
    if(head.out&&conditional){
      head.out=false;
      head.retired=!!head.crossed;
    }
    if(!fiche&&attestedDefeat(hp,head.name,root)){head.out=true;head.retired=false;}
    if(head.crossed&&!conditional&&zeroEffect.test(effective(hp))){
      head.out=true;head.retired=false;
    }
    if(head.end===hp&&/^0(?:\s*pv|\s*\(\d{1,8}\s*[-−+]\s*\d{1,8}\))?$/i.test(effective(hp))){
      const tail=[];
      let n=hp.nextSibling;
      while(n&&tail.length<5&&(n.nodeType===3||
          (is(n,'em,i,b,strong,span,font')&&!n.children.length&&!n.attributes.length))){
        tail.push(n);n=n.nextSibling;
      }
      if(line(n)&&tail.length&&ko(tail.map(v=>v.textContent).join(''))){
        health.after=tail;health.end=tail.at(-1);head.out=true;head.retired=false;
      }
    }
    if(!fiche&&head.end===hp&&health.end===hp&&newFormatAllowed(hp)){
      const a=hp.nextSibling,b=a?.nextSibling,c=b?.nextSibling,notice=step(hp);
      if(a?.nodeType===3&&/^\s*\([−-]\s*$/.test(a.data)&&is(b,'strong.dégâts')&&b.attributes.length===1&&
         !b.children.length&&/^\d+$/.test(b.textContent)&&visibleMarker(b,root)&&c?.nodeType===3&&
         /^\s*\/\s*t(?:our)?\s*\(non concerné(?:e)? T\d+ [^()\n]{1,60}\)\)\s*$/i.test(c.data)&&
         line(c.nextSibling)&&is(step(c),header)){
        health.after=[a,b,c];health.end=c;
      }else if(head.crossed&&is(notice,'i')&&!notice.attributes.length&&!notice.children.length&&
         /^décédé(?:e)?$/i.test(notice.textContent.trim())&&visibleMarker(notice,root)&&
         !range(hp,notice).some(line)&&line(notice.nextSibling)&&is(step(notice),header)){
        health.end=notice;health.after=range(a,health.end);head.out=true;head.retired=false;
      }
    }
    if(round)roundHealth(root,head,health);
    if(!fiche&&!head.out&&!hp.children.length&&!health.after.length&&offlineStatus.test(hp.textContent.trim())&&
       is(head.name,'.invocation,.pnj,.bestiaire-nom,.bestiaire,.bestiaire-créature')&&
       /^(?:tourelle\b|[^()]+\(tourelle\b[^()]*\)$)/i.test(head.name.textContent.trim())){
      health.offline=true;
      head.retired=true;
    }
    let prior=head.end===hp?health.end:head.end;
    const fields=[];
    let label=step(prior);
    const interstitial=[];
    let legacyMirage=null;
    if(is(label,header)&&trim(label.textContent)==='mirage'){
      const value=step(label),next=step(value);
      if(is(value,'font[color]')&&value.attributes.length===1&&!value.children.length&&integer(value.textContent)!==null&&
         label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&label.nextSibling.nextSibling===value&&
         line(value.nextSibling)&&is(next,header)&&trim(next.textContent)==='vitesse'&&stat(step(next))==='vitesse'){
        legacyMirage=range(label,value);prior=value;label=next;
      }else if(!fiche){
        const note=numericMirage(label,root,hp);
        if(note){legacyMirage=[label,note];prior=note;label=step(note)}
      }
    }
    if(is(label,'dl.codebox.spoiler')&&label.parentNode===prior.parentNode&&
       /^apparence\s*:?$/i.test(label.querySelector(':scope > dt')?.textContent.trim()||'')&&
       !unsafe([label])&&is(step(label),header)&&/^(?:vitesse|aura)$/.test(trim(step(label).textContent))){
      interstitial.push(label);prior=label;label=step(prior);
    }
    if(is(label,'strong.aura,span.aura')&&stat(label)==='aura'&&/^\d[\d\s]*$/.test(label.textContent.trim())&&
       !label.children.length&&label.previousSibling?.nodeType===3&&!label.previousSibling.data.trim()&&
       label.previousSibling.previousSibling===prior){
      const field=readField(label,label.ownerDocument.createTextNode('Aura'),'aura');
      fields.push(field);prior=field.end;label=step(prior);
    }
    if(label?.nodeType===3 && /^\s*[-–—]?\s*(?:aura(?: exaltée)?|absorption)\s*:\s*$/i.test(label.data)){
      const val=step(label),kind=stat(val);
      if(!['aura','absorption'].includes(kind)||!key(label.data).includes(kind))return;
      const field=readField(val,label,kind);
      fields.push(field);prior=field.end;label=step(prior);
    }
    let adjacent=false;
    while(label){
      if(round&&is(label,'strong.bestiaire-champ')&&bareName(label)&&legacyTriplet(step(label))&&
         visibleMarker(label,root)&&visibleMarker(step(label),root)){
        adjacent=true;break;
      }
      const aura=crossedAura(label,root,fiche)||(round&&roundAura(label,root));
      if(aura){
        if(fields.some(f=>f.kind==='aura'))return;
        fields.push(aura);prior=aura.end;label=step(prior);continue;
      }
      if(!is(label,header)&&!(hunt?.contains(label)&&label.nodeType===3&&/^\s*(vitesse|dégâts?)\s*:\s*$/i.test(label.data)))break;
      const val=step(label),captionText=trim(label.textContent);let kind=stat(val);
      if((captionText==='aura exlatée'||captionText==='aura solaire'&&!fiche)&&!newFormatAllowed(label))return;
      if(kind==='dégâts'&&labels.absorption.test(captionText))kind='absorption';
      if(kind==='dégâts'&&labels.soin.test(captionText))kind='soin';
      if(!kind&&labels.aura.test(captionText)&&is(val,'font[color]')&&val.attributes.length===1&&
         /^(?:blue|dodgerblue|#0094de|#00b2ff|#0000ff)$/i.test(val.getAttribute('color'))&&
         !val.children.length&&integer(val.textContent)!==null&&newFormatAllowed(label)&&
         label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&
         label.nextSibling.nextSibling===val&&line(val.nextSibling)&&is(step(val),header)&&trim(step(val).textContent)==='vitesse'){
        const f=readField(val,label,'aura',fiche),copy=val.ownerDocument.createElement('strong');
        copy.className='aura';copy.append(val.cloneNode(true));f.val=copy;
        fields.push(f);prior=f.end;label=step(prior);continue;
      }
      if(!kind)break;
      if(!labels[kind]?.test(captionText)&&!(fiche&&kind==='aura'&&captionText==='aura solaire'))return traceField(root,hp,'mismatch');
      if(fields.some(f=>f.kind===kind))return traceField(root,hp,'duplicate');
      let caption=label;
      if(label.nodeType===3){
        caption=hp.ownerDocument.createElement('span');
        caption.className='bestiaire-champ';caption.textContent=label.textContent.trim();
      }
      const f=readField(val,caption,kind,fiche);
      fields.push(f);prior=f.end;label=step(prior);
    }
    if(fields.some(f=>!active(f.val)||f.label?.nodeType===1&&!visibleMarker(f.label,root)))return traceField(root,hp,'hidden');
    const core=fields.filter(f=>f.kind==='vitesse'||f.kind==='dégâts'||f.kind==='absorption'&&!fields.some(x=>x.kind==='dégâts')||f.kind==='soin'&&!fields.some(x=>['dégâts','absorption'].includes(x.kind)));
    if(core.length!==2)return traceField(root,hp,!core.some(f=>f.kind==='vitesse')?'speed':'action');
    if(core[0].kind!=='vitesse'){
      if(fiche||fields.length!==2||core[0].kind!=='dégâts'||core[1].kind!=='vitesse'||
         !newFormatAllowed(hp)||!exactTurn(root,'degatsAvantVitesse',true))return traceField(root,hp,'order');
      fields.reverse();
    }
    let note=null;
    if(is(label,'i,em')&&!label.attributes.length&&!label.children.length&&
       /^\s*\([^()]{1,150}\)\s*$/.test(label.textContent)&&is(step(label),header)){
      note=prior=label;label=step(prior);
    }
    let tail=adjacent?{none:true,last:prior}:
      (!fiche&&(armyRoles.get(hp)?.powers||sharkGaps.get(label)||skarnEffects(root,hp,prior,label)||oldDuelEffects(root,label)||
        partyPowers(root,head,label,fields)||enclosedDeck(root,head,label)||
        abilityHeading(label)&&isolatedItalicPowers(root,head,label,fields)))||abilities(label,prior,!fiche);
    if(!fiche&&tail?.partial)tail=dashedDuelRows(root,head,label,fields)||tail;
    if(fiche&&(!tail||tail.partial))tail=profileAbilities(root,label,head.parents)||tail;
    if(!tail&&!fiche&&is(label,'li[class="capacité_spéciale_"]')&&label.attributes.length===1&&
       simpleTitle(label.firstChild)&&description(label.firstChild.nextSibling)&&!step(label.firstChild.nextSibling)&&
       visibleMarker(label,root)&&line(label.previousSibling)&&is(step(label),'.combat-séparation')&&
       simpleRule(step(label))&&versus(step(label).textContent)&&newFormatAllowed(label)&&archiveContext(root,true)){
      const heading=hp.ownerDocument.createElement('span');
      heading.className='bestiaire-champ';heading.textContent='Capacités spéciales';
      head.parents.push(label);
      tail={label:heading,last:label,rows:[{unknown:true,parts:Array.from(label.childNodes)}]};
    }
    const capture=!tail&&!fiche&&lassoGauge(root,head.name,health,fields,label);
    if(capture)tail={last:label,list:label};
    if(!tail&&!fiche)tail=actorDetails(root,label,prior,interstitial);
    if(round&&(!tail||tail.none&&is(label,'u')))tail=roundDetails(root,head,label,prior,interstitial)||tail;
    if(!tail&&is(label,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(label.textContent))&&(fiche||legacyAbilityStart(step(label))))
      tail={last:prior,none:true,partial:true};
    if(!tail||tail.label?.nodeType===1&&!visibleMarker(tail.label,root))return traceField(root,hp,'tail');
    if([...fields.map(f=>f.label),tail.label].some(n=>n?.querySelector?.('a,img,svg,i.icon,button')))return;
    if(tail.implicit){
      if(![health,...fields].some(f=>f.after.some(n=>is(n,'span.récompense'))))return;
      tail.label=hp.ownerDocument.createElement('span');
      tail.label.className='bestiaire-champ';tail.label.textContent='Bonus';
    }
    if(!fiche&&tail.rows&&clanLabels.has(tail.label))tail.rows=clanStatuses(tail.rows);
    if(!fiche&&key(head.name.textContent)==='vynotyx primaire'&&tail.rows&&
       exactTurn(root,'vynotyx',true)){
      tail.rows=tail.rows.map(row=>{
        if(row.note||row.unknown||row.used||row.inactive||row.blocked||row.stolen||row.active||row.imblocable)return row;
        const text=(row.text||row.parts?.map(n=>n.textContent).join('')||'').trim();
        const flags=legacyTextEntry(text);
        if(flags){const {text:ignored,...state}=flags;return {...row,...state};}
        return {...row,unknown:true};
      });
    }
    let nodes=range(head.start,tail.last);
    if(!nodes.length||unsafe(nodes))return;
    if(head.crossed){
      const content=new Set(nodes),outer=head.crossed.parentElement;
      const rest=Array.from(head.crossed.childNodes).filter(n=>!content.has(n)&&!line(n)&&!blank(n));
      if(rest.length){
        if(!rest.every(n=>is(n,'dl.codebox.spoiler')&&(tail.last.compareDocumentPosition(n)&4)&&
          !n.querySelector('form,script,style,[data-fdc]')))return;
        head.trailingSpoilers=rest;
      }
      head.parents.push(outer,head.crossed);
      nodes=[outer];
      const next=step(outer);
      if(tail.none&&!tail.partial&&untitledList(next)){
        nodes=range(outer,next);
        tail=abilities(next,outer,!fiche);
      }
    }
    const rate=capture||!fiche&&tameRate(root,head.name,health,fields);
    return {...head,...tail,health:rate||health,fields,nodes,note,interstitial,legacyMirage};
  }

  function actorDetails(root,label,prior,extra){
    if(!is(label,header)||!newFormatAllowed(label)||!active(label)||!archiveContext(root,true)||
       unsafe([label])||label.attributes.length!==1)return;
    const topic=n=>is(n,header)&&combatDetail(n)&&trim(n.textContent)==='capacités spéciales';
    const next=step(label);
    if(trim(label.textContent)==='stockage danselame'&&combatDetail(label)){
      const defense=next?.nextElementSibling,end=defense?.nextSibling;
      if(!is(next,'i')||!is(defense,'i')||next.attributes.length||defense.attributes.length||
         next.children.length||defense.children.length||!visibleMarker(next,root)||!visibleMarker(defense,root)||
         !/^offensive$/i.test(next.textContent)||!/^défensive$/i.test(defense.textContent)||
         next.nextSibling?.nextSibling!==defense||next.nextSibling.nodeType!==3||end?.nodeType!==3||
         !/^\s*:\s*-?\d+%\s*\(\d+%? Max\)\s*\/\s*$/i.test(next.nextSibling.data)||
         !/^\s*:\s*-?\d+%\s*\(-?\d+%? Max\)\.?$/i.test(end.data)||!line(end.nextSibling)||!topic(step(end)))return;
      const tail=abilities(step(end),end,true);
      if(!tail?.list)return;
      extra.push(...range(label,end));return tail;
    }
    const box=label.firstChild;
    if(label.childNodes.length===1&&is(box,'dl.codebox.spoiler')&&!concealed(label,root,true)&&
       is(box.firstElementChild,'dt.spoiler_title')&&trim(box.firstElementChild.textContent)==='capacités spéciales'&&
       box.querySelector(':scope > dd > .spoiler_content')&&is(next,'.bestiaire-séparation')&&simpleRule(next)){
      extra.push(label);return {last:label,none:true};
    }
    if(!topic(label))return;
    if(is(next,'div[align="center"]')&&next.attributes.length===1&&next.childNodes.length===1&&
       is(next.firstChild,'div.titre2')&&versus(next.textContent)&&simpleRule(next.firstChild)&&
       visibleMarker(next,root)&&range(label,next).some(line)&&legacyTriplet(step(step(next))))
      return {last:prior,none:true};
    if(is(next,'ul')&&!next.attributes.length&&next.childNodes.length===1&&next.firstChild.nodeType===3&&
       /^utilise le dé naga\.?$/i.test(next.textContent.trim())&&visibleMarker(next,root))
      return {label,last:next,rows:[{text:next.textContent,note:true}]};
    const potion=is(next,'span[style]')&&next.attributes.length===1&&/^potion [^:\n]{1,70}:/i.test(next.textContent.trim())&&
      /^font-size:\s*13px;\s*line-height:\s*normal;?$/i.test(next.getAttribute('style'));
    if(!potion&&!is(next,'i'))return;
    const rows=[];let n=next,last;
    while(rows.length<30&&(potion?n===next:is(n,'i')&&!n.attributes.length)&&!n.children.length&&visibleMarker(n,root)){
      const entry=legacyTextEntry(n.textContent);
      if(!entry||!n.textContent.includes(':')||n.nextSibling&&!line(n.nextSibling))return;
      const {text,...flags}=entry;
      rows.push({...flags,parts:[n]});last=n;n=step(last);
    }
    const nextBar=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&bareName(n.firstChild.firstChild)&&is(step(n.firstChild.firstChild),vital);
    if(!rows.length||n&&!boundary(n)&&!nextBar)return;
    return {label,last,rows};
  }

  function dashedDuelRows(root,head,label,fields){
    if(!abilityHeading(label)||!line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||label.closest('li,ul,ol')||
       !combatDetail(label)||publishedBefore2024(root)||head.name.parentElement!==label.parentElement)return;
    const block=label.parentElement,first=step(label),title=block.querySelector('div.titre');
    const sep=block.querySelector('div.bestiaire-séparation');
    if(!title||title.parentElement!==block||!visibleMarker(title,root)||!/^\[duel\].+\bT\d{1,3}$/i.test(title.textContent.trim())||
       !sep||sep.parentElement!==block||sep.childNodes.length||!visibleMarker(sep,root)||
       !line(first?.previousSibling)||!range(title,head.name).length)return;
    if(is(first,'i,em')&&visibleMarker(first,root)){
      const notes=step(first),equipment=step(notes),potion=step(equipment);
      if(!abilityText(notes,/^[aà] noter\s*:$/i)||!abilityText(equipment,/^[eé]quipement\s*:\s*\S/i)||
         !line(equipment.nextSibling)||!abilityText(potion,/^consommable\s*:\s*\S/i)||
         !line(sep.previousSibling)||!range(potion,sep).length||[notes,equipment,potion].some(n=>rawProtected?.has(n)))return;
      const other=legacyTriplet(step(step(sep)));
      if(!other||step(sep)!==other.name||range(other.name,other.last).some(n=>n.nodeType===1&&!visibleMarker(n,root)))return;
      let end=potion;
      if(is(end.nextSibling,'font[color]')){
        const color=end.nextSibling;
        if(color.attributes.length!==1||color.childNodes.length!==1||!is(color.firstChild,'strong')||
           color.firstChild.attributes.length||color.firstChild.children.length||!visibleMarker(color,root)||
           color.nextSibling?.nodeType!==3)return;
        end=color.nextSibling;
      }
      if(step(end)!==sep)return;
      return archiveExplicitRows(label,first,trim(label.textContent),false,notes);
    }
    if(step(sep)!==head.name||!fields.some(f=>f.kind==='aura')||
       !range(title,sep).some(n=>is(n,'[data-fdc]')&&originals.has(n))||
       !abilityText(first,/^[-–—]\s+Affaiblissement\s*:\s*\S/i))return;
    const middle=step(first),last=step(middle),bar=step(last);
    if(!abilityText(middle,/^[-–—]\s+Cumul de dégâts\s*:\s*Les dégâts .+dans l['’]aura\b/i)||
       !abilityText(last,/^[-–—]\s+Compte à rebours\s*:\s*\S/i)||
       ![first,middle,last].every(n=>line(n.previousSibling)&&!n.previousSibling.attributes.length&&
         !rawProtected?.has(n)&&n.data.length<=1600&&!n.data.includes('\n'))||
       bar&&(!abilityText(bar,/^_{3,}$/)||!line(bar.previousSibling)||step(bar)))return;
    return {label,last,rows:[first,middle,last].map(n=>({parts:[n],...legacyStateFlags(n.data)}))};
  }
  const nagaTopics=new Map([
    ['6203','naga primitif du nord'],
    ['6204',"naga primitif de l'ouest"],
    ['6205','naga primitif du centre'],
    ['6206','naga primitif du sud'],
    ['6207',"naga primitif de l'est"]
  ]);
  const nagaNames=new Set(nagaTopics.values());

  const presets=new Map(), aliases=new Map(), variants=new Map(), profiles=new Map();
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae')
    .replace(/[‐‑‒–—−]/g,'-').replace(/ *(['-]) */g,'$1');
  const joiner=/(\p{L})['-](?=\p{L})/gu;
  const words=s=>s.replace(joiner,'$1 ');
  function index(map,label,id){
    if(label)map.set(label,map.has(label)&&map.get(label)!==id?null:id);
  }
  function lookup(name){
    if(presets.has(name)||profiles.has(name))return name;
    if(aliases.has(name))return aliases.get(name);
    return variants.get(words(fold(name)));
  }
  const summonedSpecies=new Set(['renard','démon de glace','askafroas','gjengangers',"rongeurs d'os"]);
  const extras=new Set(['pnj','invocation','familier','compagnon']);
  const prefix=/^(?:(pnj|invocation|familier|compagnon) *: *|\[ *(pnj|invocation|familier|compagnon) *\] *)/;
  const suffix=/(?:\( *(pnj|invocation|familier|compagnon) *\)|\[ *(pnj|invocation|familier|compagnon) *\])$/;
  const rally=/\( *ralliement *\)$/;
  const tower=/\( *(tour (?:blanche|noire)) *\)$/;
  const numbered=/(?: (\d{1,3})|(?:#|№|n[°º]) *(\d{1,3})|\( *(\d{1,3}) *\)|\[ *(\d{1,3}) *\])(?: [-–—] (\p{L}[\p{L}\p{M}' -]{0,49}))?$/u;
  function identify(s){
    const name=key(s);
    if(!name||name.length>240)return name;
    const direct=lookup(name);
    if(direct!==undefined)return direct||name;
    let base=name,role='',hasIndex=false,hasLetter=false,hasRally=false;
    for(let i=0;i<3;i++){
      const start=prefix.exec(base),tag=start||suffix.exec(base);
      if(tag&&!role){
        role=tag[1]||tag[2];
        base=(start?base.slice(tag[0].length):base.slice(0,tag.index)).trim();
      }else if(!hasRally&&rally.test(base)){
        hasRally=true;
        base=base.replace(rally,'').trim();
      }else if(!hasIndex){
        const location=tower.exec(base);
        const stem=location?base.slice(0,location.index).trim():base;
        const number=numbered.exec(stem);
        const index=number||/ [a-z]$/.exec(stem);
        if(!index)return name;
        if(number&&!Number(number[1]||number[2]||number[3]||number[4]))return name;
        if(number?.[5]&&lookup(number[5])!==undefined)return name;
        hasIndex=true;
        hasLetter=!number;
        base=stem.slice(0,index.index).trim()+(location?' ('+location[1]+')':'');
      }else return name;
      const id=lookup(base);
      if(id===undefined)continue;
      const category=presets.get(id)?.category;
      if(category==='pnj'&&nagaNames.has(id))return name;
      if(hasLetter&&category!=='pnj'&&category!=='bestiaire')return name;
      if(hasRally&&category!=='pnj')return name;
      if(category==='bestiaire'&&role!=='pnj'&&!(role&&summonedSpecies.has(id)))return id;
      return extras.has(category)&&(!role||role===category)?id:name;
    }
    return name;
  }
  const toneDefaults=Object.freeze({opacity:38,saturation:22});
  const validOpacity=value=>Number.isInteger(value)&&value>=0&&value<=100;
  const opacity=(value,fallback=toneDefaults.opacity)=>validOpacity(value)?value:fallback;
  const tone={...toneDefaults};
  function loadPortraits(portraits,initialOpacity){
    tone.opacity=opacity(initialOpacity);
    for(const p of portraits){
      const id=key(p.name);
      presets.set(id,p);
      for(const label of [id,...(p.aliases||[]).map(key)]){
        if(label!==id)index(aliases,label,id);
        const simple=fold(label);
        index(variants,words(simple),id);
        index(variants,simple.replace(joiner,'$1'),id);
      }
    }
  }
  function getProfile(name){
    const id=identify(name), profile=profiles.get(id)||presets.get(id);
    return profile && {...profile,...tone,opacity:opacity(profile.portraitOpacity,tone.opacity)};
  }
  const duelMentions=new WeakMap();
  const scopeRules=new Map([
    ['corbeau',{joueur:'corbeau (joueur)',race:'humain',bestiaire:'corbeau'}],
    ['spectre',{joueur:'spectre (joueur)',race:'stryge-noir',bestiaire:'spectre (bestiaire)'}],
    ['sous-fifre',{bestiaire:'sous-fifre (cirque de l’éclipse)',invocation:'sous-fifre'}],
    ['seigneur des marais',{bestiaire:'seigneur des marais',invocation:'seigneur des marais (crapaud géant)'}],
    ['wyrm',{bestiaire:'wyrm'}],
    ['ronge os',{invocation:'ronge os (invocation)'}],
    ['warg',{invocation:'warg (invocation)'}],
    ['styx',{}]
  ]);
  const scopeCreature=new Set(['bestiaire-nom','bestiaire-créature','créature','creature','monstre','boss']);
  const regionalNames=new Set([
    'arànien','hydroie','pigeon','citoyen (pnj)','voleur','cambrioleur','multi-élémentaire',
    'guerrier du clan rektimus','bulette','thrynn, dit « le frappé glacé »',
    'élémentaire de feu','cuirassé de basalte','soldat spectral'
  ]);
  function regionalCreature(card,id,species){
    const {name,health,fields,rows}=card;
    if(card.role||card.ownership||card.auxiliary||card.archiveKey||name.querySelector('a,.mentiontag'))return false;
    const labels=Array.from(name.classList,key);
    if(labels.some(c=>extras.has(c)||scopeRaces.has(c)||c==='mentiontag'))return false;
    if(labels.some(c=>scopeCreature.has(c)))return true;
    if(species==='soldat spectral'&&id===species&&name.className==='convergence'&&
       health?.kind==='jauge'&&is(health.val,'b[data-fdc-gauge="duree"]'))return true;
    const thief=species==='voleur';
    if(!thief&&species!=='cambrioleur'||id!==species||card.partial||!card.archiveHeading||
       health.lead?.length!==1||health.lead[0].nodeType!==3||trim(health.lead[0].data)!==id||
       rows?.length!==1||!rows[0].parts||rows[0].crossed||fields.length!==2)return false;
    const [speed,damage]=fields;
    if(speed.kind!=='vitesse'||damage.kind!=='dégâts'||fields.some(f=>!f.typed||f.mismatch||f.after?.length)||
       speed.val.textContent!==(thief?'400':'500')||damage.val.textContent!==(thief?'175':'200'))return false;
    const effect=key(rows[0].parts.map(n=>n.textContent).join(''));
    return effect==="vol : si vous perdez le combat, le "+species+" vous prendra "+(thief?30:40)+" pièces d'or chacun.";
  }
  const scopeRaces=new Set(['humain','humaine','elfe','géant','géante','djöllfulin','djöllfuline','thérianthrope','entomothrope','stryge','stryge-blanc','stryge-noir','vampire','nain','hybride','orc','peau-verte','abyssal','naga','lycanthrope','loup-garou','satyre','minotaure','demi-orc','tréorc','demi-elfe','haut-elfe','elfe-noir']);
  function numberedCreaturePortrait(card,id){
    const {name,health}=card;
    if(!id.endsWith(':')||card.archiveKey||card.role||card.ownership||card.auxiliary||
       !is(name,'strong')||name.className!=='bestiaire-nom'||name.attributes.length!==1||name.children.length)return;
    const gap=name.nextSibling;
    if(gap!==health.val&&!(gap?.nodeType===3&&!gap.data.trim()&&gap.nextSibling===health.val))return;
    const base=/^([^:]+) [1-9]\d{0,2} ?:$/u.exec(id)?.[1];
    if(!base||scopeRules.has(base)||presets.get(base)?.category!=='bestiaire'||
       lookup(id)!==undefined||lookup(id.slice(0,-1).trimEnd())!==undefined)return;
    const profile=getProfile(base);
    if(profile?.src)return {profile,scoped:true,selected:base};
  }
  function conflictingMention(name,profile){
    if(!profile.forumId)return false;
    const links=name.querySelectorAll('a.mentiontag');
    if(!links.length)return false;
    const link=links[0],href=link.getAttribute('href')||'';
    const forumId=/^(?:https:\/\/www\.lemondededuralas\.org)?\/u([1-9]\d*)(?:rpg)?(?:[?#]|$)/i.exec(href)?.[1];
    return links.length!==1||forumId!==profile.forumId||
      (link.hasAttribute('data-id')&&link.getAttribute('data-id')!==forumId);
  }
  const historicalRaces=new Map([['voyageur','humain'],['sobek elpoemer grey','vampire']]);
  function conflictingPlayerAlias(name,id,profile){
    if(conflictingMention(name,profile))return true;
    const classes=Array.from(name.classList,key);
    if(classes.some(c=>scopeCreature.has(c)))return true;
    const race=historicalRaces.get(id);
    return !!race&&(classes.some(c=>c==='bestiaire'||c==='créature-bestiaire'||scopeRaces.has(c)&&c!==race)||
      !classes.includes(race)&&!(profile.forumId&&name.querySelector('a.mentiontag')));
  }
  function summonedPortrait(card,id){
    const fox=id==='renard (invocation)'||id==='renard'&&card.name.classList.contains('invocation');
    const ice=id==='démon de glace';
    if(!fox&&!ice)return;
    const start=card.nodes[0],spells=[];
    let prev=step(start,'previousSibling');
    if(ice&&!prev&&is(start.parentElement,'.combat-vaincu'))
      prev=step(start.parentElement,'previousSibling');
    while(ice&&spells.length<4&&is(prev,'i')){
      spells.push(prev);
      prev=step(prev,'previousSibling');
    }
    if(!originals.has(prev))return;
    const owner=prev.dataset.personnage;
    const announced=pattern=>spells.concat(Array.from(prev.querySelectorAll('li'))).some(el=>
      !concealed(el,prev.parentElement,true)&&readableChildren(el)&&pattern.test(fold(key(el.textContent))));
    if(fox&&owner==='lune (compagnon)'&&!card.ownership&&!card.role&&
       announced(/^abyssal *: *invoque une creature aleatoire du bestiaire de baldorheim pour laquelle la vitesse est inferieure a la moitie de celle de lune\b/)){
      const selected='renard {invocation de lune}',profile=getProfile(selected);
      if(profile?.category==='invocation')return {profile,scoped:true,selected};
    }
    if(ice&&['eldariàn','@eldariàn'].includes(owner)&&
       announced(/^(?:[*:] )?(?:th?elepathie(?: \(race\))?|abyssal) *: *(?:\{bloquable\} |lance le de "attaque-abyssal" et )?invoque un demon des? glaces?\b/))
      return {profile:null,scoped:true};
  }
  function ravenCapture(name){
    const root=name.closest('.postbody');
    if(!exactTurn(root,'captureCorbeau',true)||!newFormatAllowed(name)||!visibleMarker(name,root)||
       !is(name,'strong.bestiaire-nom.humain')||name.classList.length!==2||name.attributes.length!==1||
       name.children.length||key(name.textContent)!=='corbeau')return false;
    const divider=step(name,'previousSibling'),rival=step(divider,'previousSibling');
    return is(divider,'div.combat-séparation')&&visibleMarker(divider,root)&&versus(divider.textContent)&&
      originals.has(rival)&&rival.dataset.personnage==='bulette'&&
      is(rival.querySelector('.fdc-head > strong'),'strong.bestiaire-nom');
  }
  function scopedPortrait(card){
    const name=card.name,id=card.archiveKey||key(name.textContent);
    const mention=duelMentions.get(name);
    if(mention){
      const profile=getProfile(mention);
      if(profile?.category==='joueur'&&profile.forumId==='406'&&!conflictingMention(name,profile))
        return {profile,scoped:true,selected:mention};
      return {profile:null,scoped:true};
    }
    if(id==='naga primitif'){
      const selected=nagaTopics.get(idSujet(name.ownerDocument.location?.pathname));
      if(!selected||card.role||card.ownership||card.auxiliary||card.archiveKey||
         !is(name,'strong')||name.className!=='naga'||name.children.length)return {profile:null,scoped:true};
      const profile=getProfile(selected);
      if(profile?.category==='pnj'&&key(profile.name)===selected)return {profile,scoped:true,selected};
      return {profile:null,scoped:true};
    }
    let base=id;
    if(/^sous-fifre (?:[a-z]|[1-9]\d{0,2})$/u.test(base))base='sous-fifre';
    const rule=scopeRules.get(base);
    if(!rule){
      const special=numberedCreaturePortrait(card,id)||summonedPortrait(card,id);
      if(special)return special;
      const profile=getProfile(id);
      if(profile?.category==='pnj'&&nagaNames.has(key(profile.name))&&
         (idSujet(name.ownerDocument.location?.pathname)||id!==key(profile.name)||name.className!=='pnj'||name.children.length))
        return {profile:null,scoped:true};
      if(profile?.category==='bestiaire'&&/^(?:archer|eclaireur) rabclaw(?: |$)/.test(fold(id))&&
         (card.role||card.ownership||!is(name,'.bestiaire-nom,.bestiole')||name.classList.length!==1||
          name.querySelector('a,.mentiontag,.invocation,.compagnon,.familier,.pnj')))return {profile:null,scoped:true};
      if(profile?.category==='bestiaire'&&regionalNames.has(key(profile.name))&&
         !regionalCreature(card,id,key(profile.name)))return {profile:null,scoped:true};
      const playerAlias=profile?.category==='joueur'&&(key(profile.name)!==id||
        card.archiveKey&&profile.aliases.some(alias=>key(alias)===key(name.textContent)));
      if(playerAlias||profile?.category==='bestiaire'&&summonedSpecies.has(key(profile.name))){
        const role=card.role||card.ownership||Array.from(name.classList).some(c=>extras.has(key(c)))||
          name.querySelector('.invocation,.compagnon,.familier,.pnj');
        if(role||playerAlias&&conflictingPlayerAlias(name,id,profile))
          return {profile:null,scoped:true};
      }
      return {profile,scoped:false};
    }
    const classes=new Set(Array.from(name.classList,key));
    const explicitRole=key(card.role?.textContent||'');
    const roles=['pnj','invocation','compagnon','familier'].filter(c=>classes.has(c));
    if(extras.has(explicitRole)&&!roles.includes(explicitRole))roles.push(explicitRole);
    if(card.ownership){
      const ownership=/^\s*(compagnon|invocation)\b/i.exec(card.ownership.textContent||'')?.[1]?.toLowerCase();
      if(ownership&&!roles.includes(ownership))roles.push(ownership);
    }
    const creature=Array.from(classes).some(c=>scopeCreature.has(c));
    let category,selected;
    if(!roles.length&&id==='corbeau'&&!card.role&&!card.ownership&&!card.auxiliary&&
       ravenCapture(name)&&getProfile(rule.joueur)?.forumId==='689'){category='joueur';selected=rule.joueur}
    else if(roles.length===1&&!creature&&rule[roles[0]]){category=roles[0];selected=rule[category]}
    else if(!roles.length&&creature&&rule.bestiaire&&!(rule.race&&classes.has(rule.race))){category='bestiaire';selected=rule.bestiaire}
    else if(!roles.length&&!creature&&rule.joueur&&rule.race&&classes.has(rule.race)&&Array.from(classes).filter(c=>scopeRaces.has(c)).length===1){category='joueur';selected=rule.joueur}
    if(!selected)return {scoped:true,profile:null};
    const profile=getProfile(selected);
    return {scoped:true,profile:profile?.category===category?profile:null,selected:key(selected)};
  }
  const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
  function displayArt(art,p){
    const style=art.style;
    const x=limit(p.x,0,100), y=limit(p.y,0,100), zoom=limit(p.zoom,45,230);
    const roof=Math.max(2,zoom*p.ratio*y/100);
    style.setProperty('--crop-x',-(p.mirror?100-x:x)+'%');
    style.setProperty('--crop-y',-y+'%');
    style.setProperty('--crop-zoom',zoom+'%');
    style.setProperty('--crop-roof',roof.toFixed(3)+'cqw');
    style.setProperty('--crop-dir',p.mirror?'-1':'1');
    style.setProperty('--crop-opacity',String(p.opacity/100));
    style.setProperty('--crop-color',tone.saturation+'%');
    style.setProperty('--crop-over',p.overflow?'18px':'0px');
    style.setProperty('--crop-flip',p.paper?'invert(1) hue-rotate(180deg)':'invert(0)');
    style.setProperty('--crop-line',p.paper?'60%':'47%');
  }
  function illustration(wrap,p){
    const art=wrap.ownerDocument.createElement('span'), img=wrap.ownerDocument.createElement('img');
    art.className='fdc-art';
    art.setAttribute('aria-hidden','true');
    img.setAttribute('alt','');
    img.setAttribute('draggable','false');
    img.setAttribute('decoding','async');
    img.setAttribute('referrerpolicy','no-referrer');
    if(p.category==='bestiaire'||extras.has(p.category)||(p.category==='joueur'&&key(p.name)!=='vahresh')){
      img.style.setProperty('aspect-ratio','auto 1 / '+p.ratio);
      img.setAttribute('loading','lazy');
    }
    img.onerror=()=>art.remove();
    img.src=p.src;
    displayArt(art,p);
    art.append(img);
    wrap.append(art);
  }
  function tune(root,name,settings){
    const id=identify(name), p=profiles.get(id)||presets.get(id);
    if(!p) return;
    const next={...p};
    const shared=Number.isFinite(settings.opacity)||Number.isFinite(settings.saturation);
    if(Number.isFinite(settings.opacity))tone.opacity=opacity(settings.opacity);
    if(validOpacity(settings.portraitOpacity))next.portraitOpacity=settings.portraitOpacity;
    else if(settings.portraitOpacity!==undefined)delete next.portraitOpacity;
    if(Number.isFinite(settings.saturation))tone.saturation=limit(settings.saturation,0,100);
    for(const option of ['x','y','zoom'])
      if(Number.isFinite(settings[option])) next[option]=settings[option];
    for(const option of ['mirror','overflow','paper'])
      if(typeof settings[option]==='boolean') next[option]=settings[option];
    profiles.set(id,next);
    root.querySelectorAll('[data-fdc]>.fdc-art').forEach(art=>{
      const current=art.parentElement.dataset.fdcPortrait||identify(art.parentElement.dataset.personnage);
      if(current===id||shared){
        const profile=getProfile(current);
        if(profile)displayArt(art,profile);
      }
    });
  }
  function portrait(name,url,ratio=1.5) {
    const id=identify(name);
    if(!id) return;
    if(url && !/^(?:blob:[^"()\s]+|https:\/\/[^"()\s]+|data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/.test(url)) return;
    if(!url) profiles.delete(id);
    else{
      const {category,portraitOpacity}=profiles.get(id)||presets.get(id)||{};
      profiles.set(id,{name,src:url,ratio:limit(ratio,.01,100),x:50,y:28,zoom:100,category,portraitOpacity});
    }
  }
  const integer=s=>{
    if(!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(s.trim()))return null;
    const v=Number(s.replace(/\s+/g,''));
    return Number.isSafeInteger(v)?v:null;
  };
  function afterZero(text){
    const zero=/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*/i.exec(text);
    return zero?text.slice(zero[0].length):null;
  }
  function zeroHealth(text){
    const rest=afterZero(text);
    if(rest===null)return false;
    if(!rest||rest==='✟')return true;
    const ratio=/^\/\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*✟?$/i.exec(rest);
    return !!ratio&&integer(ratio[1])>0;
  }
  function postedZero(text){
    if(text.length>160)return false;
    const loss=/^0(?:\s*pv)?\s*\(\s*[-−]\s*([\d \u00a0\u202f]{1,21})\s*(?:pv)?\s*\)$/i.exec(text);
    if(loss)return integer(loss[1])>0;
    const note=/^0(?:\s*pv)?\s*\(([^()]+)\)$/i.exec(text);
    const equation=/^([\d +−\u00a0\u202f-]+)=\s*0(?:\s*pv)?$/i.exec(note?note[1].trim():text);
    if(!equation)return false;
    const terms=equation[1].split(/[+−-]/);
    return terms.length>=2&&terms.length<=9&&terms.every(part=>integer(part)!==null);
  }
  function postedDefeat(text){
    if(text.length>110)return false;
    const report=/^(?:0\s+k\.?\s*o\.?|k\.?\s*o\.?\s*;\s*0)\s*\(\s*[-−]\s*([\d \u00a0\u202f]{1,21})\s*(?:hit|c\.?[rc]\.?)\s*\)(?:\s+jet de ralliement\.?)?$/i.exec(text);
    return !!report&&integer(report[1])>0;
  }
  function reportedLosses(hp){
    const value=hp.querySelector(':scope > .fdc-reading'),note=value?.lastChild;
    if(!is(note,'.fdc-note')||!note.children.length||value.childNodes.length!==2||
       value.firstChild.nodeType!==3||value.firstChild.data.trim()!=='0'||concealed(value,hp.parentElement,true))return false;
    return Array.from(note.childNodes).every(n=>n.nodeType===3?!n.data.trim():
      is(n,'font[color]')&&!n.children.length&&/^(?:red|#ff0000)$/i.test(n.getAttribute('color'))&&
      /^\s*[-−]\d{1,8}\s*$/.test(n.textContent)&&!concealed(n,value,true));
  }
  const downLabel=String.raw`^(?:k\s*\.?\s*o\.?|morte?|`+outsideCombat.words+')';
  const downState=new RegExp(downLabel+String.raw`(?:\s+(?:(?:depuis(?:\s+le)?|le|au)\s+)?t(?:our)?\s*\d+)?$`,'iu');
  const offlineLabel=/^hors(?:\s+|\s*[-‐‑]\s*)service\b/i;
  const offlineStatus=new RegExp(offlineLabel.source+'$','i');
  const downWithNote=new RegExp(downLabel+String.raw`\s*(?:\(([^()]{1,62})\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$`,'iu');
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  function downNote(value){
    if(zeroHealth(value)||/^(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*(?:\/\s*t(?:our)?|%))$/i.test(value))return true;
    const amount=/^([−-])?\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie))?(\s+de\s+base)?$/i.exec(value);
    if(!amount||integer(amount[2])===null)return false;
    const [,loss,,base]=amount;
    return loss?!base:!!base;
  }
  function ko(text){
    if(postedDefeat(text.trim()))return true;
    const s=text.trim().replace(/^0(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*(?:[-–—]\s*)?/i,'')
      .replace(/✟$/,'').trimEnd().replace(/!+$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    const annotated=downWithNote.exec(s);
    return !!annotated&&(!annotated[1]||downNote(annotated[1].trim()));
  }

  function conditionalDefeat(after,root){
    if(after.some(n=>n.nodeType!==3&&!visibleMarker(n,root)))return false;
    const note=after.map(n=>n.textContent).join('').trim();
    return /^(?:\([^()]{1,85}\)|\{[^{}]{1,65}\}|\[[^\[\]\n]{1,70}\])$/u.test(note)&&
      /(?:^|[^\p{L}])(?:si|s['’]ils?|en\s+cas|prochain(?:es?|s|ement)?|conditions?|chances?|risques?|potentiellement)(?!\p{L})/iu.test(note);
  }

  const correctionArrow=/(?:[➽➤➜→⇒»⟶⟹➔➡>]\uFE0F?|[-=]>)/u;
  const correctionStart=new RegExp('^'+correctionArrow.source+'\\s*','u');
  function oldHealth(bar){
    const text=bar.textContent.trim();
    if(text.length>240)return false;
    const old=/^([\d \u00a0\u202f]+)(?:\s*(?:pv|points? de vie|vies?))?(?:\s*(?:\([^()\n]{1,85}\)|\[[^\[\]\n]{1,85}\]|\{[^{}\n]{1,85}\})){0,3}$/iu.exec(text);
    if(!old||integer(old[1])===null)return false;
    return !bar.children.length||Array.from(bar.querySelectorAll('*')).every(n=>
      !is(n,'br,sub,sup,'+readingBreak)&&!concealed(n,bar,true));
  }

  function missingHealth(text){
    const wrapped=/^\(([^()]+)\)$|^\[([^\[\]]+)\]$/.exec(text);
    if(wrapped)text=(wrapped[1]||wrapped[2]).trim();
    if(/^[−–—-]\s*\d/.test(text))return true;
    if(!text||/^[\s\p{P}\p{S}\uFE0F]+$/u.test(text))return true;
    if(/^(?:[([]\s*)?(?:[?？…⋯]|\.{2}|[-−–—]+(?=\s*(?:pv|vies?|points?|\/)))/iu.test(text))return true;
    return /^(?:[aà] calculer|inconnue?)(?:\s*(?:pv|vies?|points?\s+de\s+vie))?(?:\s*\/|$)/i.test(text);
  }
  function healthResult(text,hidden=false,field){
    const arrow=correctionArrow.exec(text);
    const correction=arrow&&integer(text.slice(0,arrow.index).replace(/(?:pv|vies?|points?\s+de\s+vie)\s*$/i,''))!==null;
    const rest=afterZero(text)||'';
    const ambiguousZero=/^(?:%|[−–—-]\s*\d)/.test(rest);
    const pendingResult=/^[\d +−\u00a0\u202f-]{1,140}=\s*(?:[?…]+|0\s*%)?$/u.test(text);
    const uncertain=pendingResult||ambiguousZero&&!postedZero(text)&&!(field&&reportedLosses(field))||missingHealth(text)||
      hidden&&(postedDefeat(text)||!ko(text))||
      correction&&missingHealth(text.slice(arrow.index+arrow[0].length).trim())||
      rest.startsWith('/')&&!zeroHealth(text);
    return {text:uncertain?'':text,uncertain};
  }
  function healthReading(hp){
    if(concealed(hp,hp.parentElement,true))return {text:'',uncertain:true};
    if(!hp.children.length)return healthResult(hp.textContent.trim());
    const parts=[''],pending=[hp];
    let crossed=null,started=false,hidden=false;
    while(pending.length){
      const n=pending.pop();
      if(n.nodeType===3){
        if(n.data.trim())started=true;
        parts[parts.length-1]+=n.data;
      }
      else if(n.nodeType===1){
        if(!pending.length&&is(n,'dl.codebox.spoiler')&&n.children.length===2&&
           is(n.firstElementChild,'dt.spoiler_title')&&is(n.lastElementChild,'dd')&&
           /^calc\s*:?$/i.test(n.firstElementChild.textContent.trim())&&
           (postedZero(parts[0].trim())||postedDefeat(parts[0].trim())))continue;
        if(n!==hp&&concealed(n,n.parentElement,true)){
          if(n.textContent.trim()){hidden=true;parts.push('')}
        }else if(is(n,'sub,sup')&&n.textContent.trim()){
          return {text:'',uncertain:true};
        }else if(is(n,strike)){
          if(n.textContent.trim()){
            if(!started)crossed=n;
            parts.push('');
          }
        }else if(is(n,'br,'+readingBreak)){
          if(n.textContent.trim())hidden=true;
          parts.push('');
        }else{
          for(let c=n.lastChild;c;c=c.previousSibling)pending.push(c);
        }
      }
    }
    const visible=parts.map(s=>s.trim()).filter(Boolean);
    let text=visible.length===1?visible[0]:'';
    if(crossed&&correctionStart.test(text))
      text=oldHealth(crossed)?text.replace(correctionStart,''):'';
    return healthResult(text,hidden,hp);
  }

  function effective(el){
    if(is(el,vital))return healthReading(el).text;
    if(!el.querySelector(strike))return el.textContent.trim();
    const clone=el.cloneNode(true);
    clone.querySelectorAll(strike).forEach(n=>n.remove());
    return clone.textContent.trim();
  }

  function healthOnlyValue(text){
    const t=text.trim();
    if(ko(t))return true;
    const wrapped=/^\{\s*([^{}]+?)\s*\}$|^\(\s*([^()]+?)\s*\)$/.exec(t);
    const value=(wrapped?(wrapped[1]||wrapped[2]):t).trim();
    const match=/^(\d+(?:[ \u00a0\u202f]\d{3})*)(?:\s*(pv|points? de vie|vies?)(?:\s+restantes?)?)?$/iu.exec(value);
    return !!match&&integer(match[1])!==null;
  }
  const labels={
    vitesse:/^vitesse$/, 'dégâts':/^dégâts?$/, aura:/^aura(?: exaltée| exlatée| gardienne| solaire)?$/, absorption:/^absorption(?: de dégâts)?$/, soin:/^soins?$/
  };
  function statAside(n){
    if(!is(n,'span')||n.hasAttribute('class')||n.textContent.length>90)return false;
    if(!n.children.length&&/^\s*\([+\-−]\s*\d+[^()]*\)\s*$/.test(n.textContent))return true;
    return /^\s*-\{\s*[^{}]{1,70}\s*\}-\s*$/.test(n.textContent)&&n.children.length<=1&&
      (!n.children.length||(is(n.firstElementChild,'a,span')&&!n.firstElementChild.children.length));
  }
  function notes(value){
    const nodes=[];
    for(let n=value.nextSibling;n&&nodes.length<7;n=n.nextSibling){
      if(n.nodeType!==3 && !is(n,'font,.stat-bonus,.stat-malus,em,i,b')&&
         !(is(n,'span.récompense')&&!n.children.length&&/^\s*\d[\d\s]*%?\s*$/.test(n.textContent))&&!statAside(n))break;
      const coloredDelta=is(n,'i,em')&&!n.attributes.length&&n.children.length===1&&
        is(n.firstElementChild,'strong.dégâts,strong.vitalité,strong.vitesse')&&n.firstElementChild.attributes.length===1&&
        !n.firstElementChild.children.length&&/^\d+$/.test(n.firstElementChild.textContent.trim())&&
        /^\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\)\s*$/i.test(n.textContent);
      if(!coloredDelta&&(is(n,'i.icon')||is(n,'*')&&n.querySelector('.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,.bestiaire-champ,br,hr,ul,li,div')))break;
      nodes.push(n);
      const s=nodes.map(t=>t.textContent).join('').trim();
      if(s.length>100)break;
      if(/^(?:[+\-−]\s*[\d .,]+%?(?:\s*\/\s*t(?:our)?)?|\([^()]{1,85}\)|\{[^{}]{1,65}\})$/i.test(s)||statAside(n)){
        const space=n.nextSibling,tag=space?.nodeType===3&&!space.data.trim()?space.nextSibling:space;
        if(statAside(tag)&&/^\s*-\{/.test(tag.textContent))nodes.push(...range(space,tag));
        return nodes;
      }
    }
    return [];
  }
  function pairedStatNotes(val){
    const open=val.nextSibling;
    if(open?.nodeType!==3||!/^\s*\(\s*\+/.test(open.data))return;
    if(line(open.nextSibling)&&/^\s*\(\+\d{1,8}\/tour\s*\(\d{1,8}\s*[-−]\s*\d{1,8}\)\)\s*$/i.test(open.data))return [open];
    const gain=open.nextSibling,join=gain?.nextSibling,second=join?.nextSibling,end=second?.nextSibling;
    const value=(n,selector)=>is(n,selector)&&n.attributes.length===1&&n.classList.length===1&&!n.children.length&&
      /^\d{1,8}$/.test(n.textContent)&&!displayHidden(n);
    if(!/^\s*\(\s*\+\s*$/.test(open.data)||!value(gain,'span.stat-bonus')||join?.nodeType!==3||
       !/^\s*\/tour\)\s*\(\s*[+−-]\s*$/i.test(join.data)||
       !value(second,join.data.includes('+')?'span.stat-bonus':'span.stat-malus,span.feu')||
       end?.nodeType!==3||!/^\s*\/tour\)\s*$/i.test(end.data)||!line(end.nextSibling))return;
    return [open,gain,join,second,end];
  }

  const oldProtectionNotes=new WeakMap();
  function readField(val,label,kind,fiche=false){
    if(!fiche&&oldProtectionNotes.has(val)){
      const after=oldProtectionNotes.get(val);
      return {val,label,kind,after,end:after.at(-1)};
    }
    let allowed;
    const allowedHere=()=>allowed??=newFormatAllowed(val);
    const after=notes(val);
    if(!fiche&&!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const extra=pairedStatNotes(val)||consecutiveNotes(val,kind);
      if(extra)after.push(...extra);
    }
    if(!fiche&&!after.length){
      const details=partitionVariation(val,kind)||discipleNote(val,kind)||(kind==='vitalité'&&captureAnnotation(val));
      if(details)after.push(...details);
    }
    if(!fiche&&!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&end?.nodeType===3&&line(end.nextSibling)&&
         amount?.nodeType===1&&amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)){
        const loss=is(amount,'strong')&&amount.className===kind&&/^\s*\(\s*[-−]\s*$/.test(open.data)&&
          /^\s+par\s+tour\s*\)\s*$/i.test(end.data);
        const gain=kind!=='vitalité'&&is(amount,'span')&&amount.className==='stats-bonus'&&
          /^\s*\(\s*\+\s*$/.test(open.data)&&/^\s*\/\s*tour\s*\)\s*$/i.test(end.data);
        if((loss||gain)&&visibleMarker(amount,val.closest('.postbody'))&&allowedHere())after.push(open,amount,end);
      }
    }
    if(!after.length&&kind==='vitalité'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.bonus-stat')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&trim(step(end).textContent)==='vitesse'&&stat(step(step(end)))==='vitesse'&&
         visibleMarker(amount,val.closest('.postbody'))&&allowedHere())after.push(open,amount,end);
    }
    if(!after.length&&kind==='vitesse'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.stat-bonus')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&labels['dégâts'].test(trim(step(end).textContent))&&stat(step(step(end)))==='dégâts')
        after.push(open,amount,end);
    }
    if(!fiche&&!after.length&&kind==='vitalité'){
      const fx=step(val);
      if(is(fx,'font[color]')&&fx.attributes.length===1&&!fx.children.length&&!displayHidden(fx)&&
         line(fx.nextSibling)&&range(val,fx).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         /^(?:\([+−-]\d{1,8}\/tour(?: jusqu['’]au T\d{1,3})?\)\s*){2}$/i.test(fx.textContent.trim()))
        after.push(...range(val.nextSibling,fx));
    }
    if(!fiche&&!after.length&&kind==='vitesse'&&val.nextSibling?.nodeType===3&&
       /^\s*\(\d{1,8} au T\d{1,3}\]\s*$/i.test(val.nextSibling.data)&&line(val.nextSibling.nextSibling)&&
       is(step(val.nextSibling),header)&&trim(step(val.nextSibling).textContent)==='dégâts')after.push(val.nextSibling);
    if(!fiche&&allowedHere()){
      const end=after.at(-1)||val,tag=step(end);
      if(tag&&line(tag.nextSibling)&&range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         (kind==='vitalité'&&(is(tag,'font[color]')&&tag.attributes.length===1&&!tag.children.length&&
           /^non paralysée?$/i.test(tag.textContent.trim())&&visibleMarker(tag,val.closest('.postbody'))||
           tag.nodeType===3&&/^\s*\[paralysée?\]\s*$/i.test(tag.data))||
          !after.length&&is(tag,'strong[class]')&&tag.attributes.length===1&&!tag.children.length&&!stat(tag)&&
           /^[+−-]\d{1,6}\/tour$/i.test(tag.textContent.trim())&&visibleMarker(tag,val.closest('.postbody'))))
        after.push(...range(end.nextSibling,tag));
    }
    if(!after.length&&kind==='vitalité'){
      const fx=step(val);
      if(is(fx,'font,span')&&!fx.children.length&&line(fx.nextSibling)&&
         /^[+−-]\s*\d{1,8}\s*\{\s*[\p{L} !?'-]{2,45}\}$/u.test(fx.textContent.trim())&&
         !range(val,fx).some(line)&&!concealed(fx,val.parentElement))
        after.push(...range(val.nextSibling,fx));
    }
    if(kind==='vitalité'&&!after.length){
      let tag=val.nextSibling;
      while(tag?.nodeType===3&&!tag.data.trim())tag=tag.nextSibling;
      if(tag?.nodeType===3&&/^\s*\[[^\[\]\n]{1,70}\]\s*$/.test(tag.data)&&!separator(tag)&&
         line(tag.nextSibling))after.push(...range(val.nextSibling,tag));
    }
    if(fiche&&!after.length){
      const n=val.nextSibling,tag=n?.nodeType===3&&!n.data.trim()?n.nextSibling:n;
      if(is(tag,'strong.stat-bonus')&&tag.attributes.length===1&&!tag.children.length&&
         !tag.textContent.trim()&&line(tag.nextSibling))after.push(...range(n,tag));
      else if(n?.nodeType===3&&line(n.nextSibling)&&
         /^\s*[àa] partir du t(?:our)?\s*\d{1,3}\s*\([^()]{1,60}\)\s*\d[\d\s]*$/iu.test(n.data))after.push(n);
    }
    if(kind==='vitalité'&&after.length){
      const end=after.at(-1),tag=step(end);
      const quote=is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.children.length===1&&is(tag.firstElementChild,'a[href]')&&
        /^\s*\([^()]{1,60}\)\s*$/.test(tag.textContent)&&range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim());
      const posture=step(quote?tag:end),weapon=posture?.nextSibling,close=weapon?.nextSibling;
      if(posture?.nodeType===3&&/^\s*(?:corps à corps|à distance)\s*\(\s*$/i.test(posture.data)&&
         is(weapon,'font[color]')&&weapon.attributes.length===1&&!weapon.children.length&&weapon.textContent.length<=100&&
         close?.nodeType===3&&/^\s*\)\s*$/.test(close.data)&&line(close.nextSibling)&&is(step(close),header)&&trim(step(close).textContent)==='vitesse')
        after.push(...range(end.nextSibling,close));
    }
    if(!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const a=val.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
      if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.vitesse,strong.dégâts')&&b.attributes.length===1&&!b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\/\s*t(?:our)?\s*\)\s*$/i.test(c.data)&&(!c.nextSibling||line(c.nextSibling)))
        after.push(a,b,c);
    }
    if(['vitalité','vitesse','dégâts','absorption','soin','aura'].includes(kind)){
      for(let i=0;i<3;i++){
        const end=after.at(-1)||val,tag=step(end);
        const adjacent=range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim());
        const linked=is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.attributes.length===1&&tag.children.length===1&&
          is(tag.firstElementChild,'a[href]')&&!tag.firstElementChild.children.length&&/^https:\/\/www\.lemondededuralas\.org\//i.test(tag.firstElementChild.getAttribute('href')||'')&&
          /^\s*\([\p{L} ’'-]{1,60}\)\s*$/u.test(tag.textContent);
        const plain=(is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.attributes.length===1||is(tag,'font[color]')&&tag.attributes.length===1)&&!tag.children.length&&
          /^\s*\([+−-]\s*\d[^()]{0,60}\)\s*$/u.test(tag.textContent);
        const text=tag?.nodeType===3&&/^\s*(?:\((?:[+−-]\s*\d[^()]{0,50}|\d{1,8} au T\d{1,3})\)\s*){1,3}$/iu.test(tag.data);
        if(!adjacent||!(linked||plain||text)||!tag||concealed(tag,val.parentElement))break;
        after.push(...range(end.nextSibling,tag));
      }
    }
    if(!after.length&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const tag=step(val);
      if(is(tag,'strong.elfe,strong.vampire')&&tag.attributes.length===1&&!tag.children.length&&
         /^\s*\([+−-]\s*\d{1,8}%?\s*\/\s*t(?:our)?\)\s*$/i.test(tag.textContent)&&
         range(val,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&((line(tag.nextSibling)&&is(step(tag),header))||kind==='dégâts'&&!fiche&&active(val)&&(!step(tag)||boundary(step(tag)))))
        after.push(...range(val.nextSibling,tag));
    }
    if(['vitalité','vitesse','dégâts'].includes(kind)){
      const end=after.at(-1)||val,delta=step(end);
      if(stat(delta)===kind&&delta.attributes.length===1&&!delta.children.length&&
         /^[+−-]\d+[\d .,]*%?\s*\/\s*t(?:our)?\s*$/i.test(delta.textContent.trim())&&
         range(end,delta).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         is(step(delta),header))after.push(...range(end.nextSibling,delta));
    }
    if(['vitesse','dégâts','absorption','soin','vitalité'].includes(kind)){
      const end=after.at(-1)||val;
      const n=end.nextSibling;
      if(n?.nodeType===3&&/^\s*(?:\{(?:Swap|[+−-]\d{1,8}%?)\}\s*){1,3}$/i.test(n.data)&&line(n.nextSibling))
        after.push(n);
    }
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(kind==='vitalité'&&n?.nodeType===3&&/^\s*\[Archi-boss\]\s*$/i.test(n.data)&&line(n.nextSibling)&&
         is(step(n),header)&&trim(step(n).textContent)==='vitesse')after.push(n);
      const suffix=[];let cursor=after.at(-1)||val;
      for(let j=0;j<4;j++){
        const a=step(cursor);
        if(!a||!range(cursor,a).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())||
           !is(a,'font[color]')||a.attributes.length!==1||
           !/^(?:green|red|#009900|#00ff00|#ff0000)$/i.test(a.getAttribute('color'))||
           !/^\s*[+−-]\s*\d{1,8}%?\s*$/u.test(a.textContent)||
           !Array.from(a.childNodes).every(n=>n.nodeType===3||line(n)&&n===a.lastChild&&!n.attributes.length))break;
        suffix.push(...range(cursor.nextSibling,a));cursor=a;
      }
      if(suffix.length&&(line(cursor.nextSibling)||line(cursor.lastChild))&&is(step(cursor),header)&&
         /^(?:vitesse|dégâts?|capacités?(?: spéciales?)?)$/.test(trim(step(cursor).textContent)))after.push(...suffix);
      if(!after.length&&kind==='vitalité'){
        const a=val.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
        if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.dégâts')&&b.attributes.length===1&&
           !b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\)\s*$/.test(c.data)&&
           line(c.nextSibling)&&is(step(c),header)&&trim(step(c).textContent)==='vitesse')after.push(a,b,c);
      }
    }
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(n?.nodeType===3&&line(n.nextSibling)&&is(step(n),header)&&
         /^(?:vitesse|dégâts?|capacités?(?: spéciales?)?)$/.test(trim(step(n).textContent))&&
         (/^\s*[+−-]\d{1,8}\s*\/\s*t(?:our)?\s*\(ronces\)\s*$/i.test(n.data)||
          kind==='vitalité'&&/^\s*\([+−-]\d{1,8}\s*\/\s*t(?:our)?\)\s*\[Archi-boss\]\s*$/i.test(n.data)))after.push(n);
    }
    return {val,label,kind,after,end:after[after.length-1]||val};
  }

  function partitionVariation(value,kind){
    if(kind!=='vitesse'&&kind!=='dégâts')return;
    const open=value.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
    if(open?.nodeType!==3||open.data.trim()!=='('||stat(amount)!==kind||amount.attributes.length!==1||amount.children.length||
       !/^\d+$/.test(amount.textContent)||end?.nodeType!==3||!/^jusqu'au T[59](?: inclut)?\)$/i.test(end.data.trim())||!line(end.nextSibling))return;
    const root=value.closest('.postbody');
    if(exactTurn(root,'partitionsHoly',true)&&visibleMarker(amount,root)&&newFormatAllowed(amount))
      return [open,amount,end];
  }

  function discipleNote(value,kind){
    const text=value.nextSibling;
    if(text?.nodeType!==3||!/^\s*[+(]/.test(text.data)||!exactTurn(value.closest('.postbody'),'auraNeivin',true)||!newFormatAllowed(value))return;
    if(kind==='vitalité'&&text.data.trim()==='+'&&is(text.nextSibling,header)&&
       trim(text.nextSibling.textContent)==='aura'&&stat(step(text.nextSibling))==='aura')return [text];
    if(!line(text.nextSibling))return;
    if(kind==='vitalité'&&/^\(\d+\+\d+\*\(\d+\+\d+\)\)$/.test(text.data.trim())||
       kind==='vitesse'&&/^\(1\+moyenne\(\d+,\d+\), \*2 avec la posture du serpent\)$/.test(text.data.trim()))
      return [text];
  }
  function crossedZeroLosses(name,hp){
    if(!is(name,'.invocation'))return false;
    const bar=name.querySelector(strike);
    if(!bar||bar.children.length||concealed(bar,name.parentElement,true)||
       !bar.textContent.trim()||name.textContent.trim()!==bar.textContent.trim())return false;
    return reportedLosses(hp);
  }
  function zeroAction(value){
    if(is(value.firstChild,'.fdc-absorption-label')){
      value=value.cloneNode(true);
      value.firstChild.remove();
    }
    return effective(value)==='0';
  }
  function recognizeZeroKO(cards,fiche){
    if(fiche)return;
    for(const card of cards){
      if(card.dataset.ko||card.closest(tradingCards))continue;
      const name=card.querySelector('.fdc-head > strong'),hp=card.querySelector('.fdc-stats > .vitalité');
      if(!name||!hp)continue;
      const losses=crossedZeroLosses(name,hp);
      const value=effective(hp);
      if(!losses&&!postedZero(value)&&(!zeroHealth(value)||hp.querySelector('.fdc-note')?.textContent.trim()))continue;
      const explicit=!!name.querySelector(strike)||card.dataset.retired==='1';
      const action=Array.from(card.querySelectorAll('.fdc-stats > :is(.vitesse,.dégâts,.absorption,.soin,.soins)'));
      const full=action.length>=2;
      const allZero=full&&action.every(zeroAction);
      const profile=getProfile(card.dataset.personnage);
      const invocation=name.matches('.invocation')||profile?.category==='invocation';
      const invulnerable=invocation&&allZero&&(/^(?:abigaël|abigael)$/.test(key(name.textContent))||
        /(?:arme|épée|entité) (?:magique )?intouchable/i.test(card.textContent));
      const creature=card.dataset.healthOnly==='1'&&(name.matches('.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.animal')||profile?.category==='bestiaire');
      if(losses&&(!full||invulnerable))continue;
      if(!explicit&&(invulnerable||!full&&!creature))continue;
      card.dataset.ko='1';delete card.dataset.retired;
    }
  }
  function captureAnnotation(hp){
    const text=hp.nextSibling;
    if(text?.nodeType!==3||!/^\s*(?:\(-|PARALYSE)/.test(text.data))return;
    const root=hp.closest('.postbody');
    if(!root||!newFormatAllowed(hp)||!visibleMarker(hp,root))return;
    const closed=n=>line(n.nextSibling)&&is(step(n),header)&&trim(step(n).textContent)==='vitesse'&&stat(step(step(n)))==='vitesse';
    if(/^PARALYSE(?:S CE TOUR)?$/.test(text.data.trim())&&closed(text)&&
       (exactTurn(root,'paralysie',true)||exactTurn(root,'captureSphinx',true)))return [text];
    if(!/^\s*\(-$/.test(text.data)||!exactTurn(root,'captureVenin',true))return;
    const amount=text.nextSibling,end=amount?.nextSibling;
    if(is(amount,'span.venin')&&amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
       visibleMarker(amount,root)&&end?.nodeType===3&&/^\/tour\)\s*$/.test(end.data)&&closed(end))return [text,amount,end];
  }
  function captureGauge(source,type,label,compact=false){
    const val=source.ownerDocument.createElement('b');
    val.dataset.fdcGauge=type;
    const text=label+' '+source.textContent;
    val.textContent=compact?source.textContent:text;
    if(compact)val.setAttribute('aria-label',text);
    return {val,kind:'jauge',after:[]};
  }
  function lassoGauge(root,name,health,fields,list){
    const hp=health.val,frame=hp.parentElement;
    if(!is(list,'ul')||list.attributes.length||step(list)||!is(hp,'strong.vitalité')||
       hp.attributes.length!==1||hp.children.length||health.after.length||!/^(?:1 vie|2 vies)$/.test(key(hp.textContent))||
       !is(name,'strong.bestiaire-nom')||name.attributes.length!==1||name.children.length||key(name.textContent)!=='panthère'||
       frame.parentElement!==root||!newFormatAllowed(hp)||!archiveContext(root,true)||publishedBefore2024(root)||
       !visibleMarker(hp,root)||concealed(list,root,true)||unsafe([list])||rawOpening.test(list.textContent))return;
    const title=frame.firstElementChild,lasso=step(title),divider=frame.querySelector(legacyRule);
    const player=frame.querySelector('[data-fdc]');
    if(!is(title,'div.titre')||title.children.length||!visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||
       !is(lasso,'font[color]')||lasso.attributes.length!==1||lasso.children.length||!visibleMarker(lasso,root)||
       key(lasso.textContent)!=='utilisation du lasso amélioré'||!originals.has(player)||
       key(title.textContent).replace(/ t\d{1,3}$/,'')!==player.dataset.personnage+' - panthère'||
       !is(divider,'div.bestiaire-séparation')||!simpleRule(divider)||divider.textContent.trim()||
       !visibleMarker(divider,root)||frame.querySelectorAll(legacyRule).length!==1||
       !range(lasso,player).length||!range(player,divider).length||!range(divider,name).length)return;
    const damage=fields[1]?.val;
    if(fields.length!==2||fields[0].kind!=='vitesse'||fields[1].kind!=='dégâts'||
       fields.some(f=>!is(f.label,header)||f.label.children.length||f.label.attributes.length!==1||
         !is(f.val,'strong')||f.val.attributes.length!==1||f.val.className!==f.kind||!visibleMarker(f.val,root)||
         f.val.children.length||f.after.length||!/^\d{1,8}$/.test(f.val.textContent.trim()))||
       legacyTriplet(hp)?.last!==damage||!line(damage.nextSibling)||damage.nextSibling.attributes.length||
       damage.nextSibling.nextSibling!==list)return;
    const [item,mark]=list.childNodes;
    if(list.childNodes.length!==2||!is(item,'li.capacité_spéciale.annulée')||item.classList.length!==2||
       item.attributes.length!==1||item.childNodes.length!==2||!simpleTitle(item.firstChild)||item.firstChild.attributes.length||
       key(item.firstChild.textContent)!=='approche furtive'||!description(item.lastChild)||
       !is(mark,'font[color]')||mark.attributes.length!==1||mark.children.length||!visibleMarker(mark,root)||
       key(mark.textContent)!=='(volée)')return;
    return captureGauge(hp,'capture','Compteur de capture :',true);
  }
  function tameRate(root,name,health,fields){
    const hp=health.val;
    if(!is(hp,'strong.vitalité')||hp.attributes.length!==1||hp.children.length||health.after.length||
       !/^(?:100|[1-9]?\d)\s*%$/.test(hp.textContent.trim())||!is(name,'strong.invocation')||
       name.parentElement!==hp.parentElement||!newFormatAllowed(hp)||!archiveContext(root,true))return;
    const block=hp.parentElement;
    if(block!==root&&block.parentElement!==root)return;
    const titles=Array.from(block.children).filter(n=>is(n,'div.titre')&&visibleMarker(n,root));
    const [title,divider]=titles;
    if(titles.length!==2||!/^\[apprivoisement\]\s/i.test(title.textContent.trim())||
       !versus(divider.textContent)||step(divider)!==name||fields.at(-1)?.kind!=='dégâts')return;
    const label=step(fields.at(-1).end),skill=step(label);
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!is(skill,'em')||
       skill.children.length||skill.attributes.length||!visibleMarker(skill,root)||
       !/^capture\s*\/\s*apprivoisement\s*:?$/i.test(skill.textContent.trim()))return;
    return captureGauge(hp,'apprivoisement','Taux d’apprivoisement :');
  }
  const noSkills=/^\s*:?\s*(?:aucun(?:e|es)?(?:\s+(?:capacit[ée]s?(?:\s+spéciales?)?|bonus))?|néant)\s*\.?\s*$/iu;
  const marker=t=>noSkills.test(t)||/^\s*:?\s*\/(?:\s*\/)+\s*$/.test(t)||/^\s*:?\s*(?:\.{2,}|…|\/|[-–—]|aucune\.?)\s*(?::\s*(?:\.{2,}|…|\/)?)?\s*$/i.test(t);
  const liSelector='li.capacité_spéciale,li.capacité_spéciale_active,li.capacité-spéciale,li.capacité_spéciale_utilisée,li.capacité_spéciale_imblocable';
  const duplicateLabels=new WeakMap();
  const preparedAbilityRows=new WeakMap();
  const legacyTag=n=>is(n,'span.fdc-legacy-line')||/^li=(["'])capacité-spéciale\1$/iu.test(n?.localName||'');
  const star=n=>n?.nodeType===3&&/^\s*\*\s*$/.test(n.data);
  const simpleTitle=n=>is(n,'em')&&!n.children.length&&!!n.textContent.trim();
  const description=n=>n?.nodeType===3&&/^\s*:\s*\S/.test(n.data);
  const abilityHeading=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
    /^capacités? spéciales?$/.test(trim(n.textContent));
  const abilityText=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
  function mirageAbility(li){
    const title=li.firstElementChild;
    return is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage'&&
      !displayHidden(title)&&!title.closest('.spoiler,.spoiler_content,blockquote,[data-fdc-ignore]');
  }
  const powerClasses=new Map([
    ['normal','active'],['used','utilisée'],['inactive','inactive'],
    ['shield','imblocable'],['shield-used','imblocable utilisée'],
    ['shield-inactive','imblocable inactive'],['blocked','bloquée'],['stolen','volée']
  ]);
  const powerTokens=new Map([
    ['active','normal'],['actif','normal'],['capacité_spéciale_active','normal'],
    ['imblocable','shield'],['capacité_spéciale_imblocable','shield'],
    ['utilisée','used'],['utilisé','used'],['capacité_spéciale_utilisée','used'],
    ['inactive','inactive'],['inactif','inactive'],
    ['bloquée','blocked'],['bloqué','blocked'],['annulée','blocked'],['annulé','blocked'],
    ['volée','stolen'],['volé','stolen']
  ]);
  function explicitPower(classes){
    const tokens=new Set();
    for(const word of classes){
      const token=powerTokens.get(word.normalize('NFC').toLowerCase());
      if(token)tokens.add(token);
    }
    const action=['stolen','blocked','used','inactive','normal'].find(t=>tokens.has(t));
    return {action,shield:tokens.has('shield')};
  }
  function markedPower(flags){
    if(flags.stolen)return 'stolen';
    if(flags.blocked)return 'blocked';
    if(flags.used)return 'used';
    if(flags.inactive)return 'inactive';
    if(flags.active)return 'normal';
  }
  function powerState(classes,flags,rally=false){
    const {action,shield}=explicitPower(classes);
    const state=action||markedPower(flags)||'normal';
    if(state==='stolen'||state==='blocked'||!(shield||flags.imblocable||rally))return state;
    return state==='normal'?'shield':'shield-'+state;
  }
  function legacyStateFlags(text){
    const end=text.normalize('NFC').trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const guard=/(?:\[imblocable\]|\(imblocable\)|\{imblocable\})$/iu;
    const suffix=/\[(utilis[ée]e?|inacti(?:f|ve)|acti(?:f|ve)|bloqu[ée]e?|annul[ée]e?|vol[ée]e?)\]$/iu;
    const without=match=>end.slice(0,match.index).trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const last=guard.exec(end);
    const token=suffix.exec(last?without(last):end);
    const shield=!!last||/\[imblocable\]\s*[.;]?\s*(?:\([^()]{1,120}\)\s*[.;]?\s*){1,2}$/iu.test(end)||
      !!token&&guard.test(without(token));
    const label=token?.[1]||'';
    const blocked=/^(?:bloqu|annul)/i.test(label),stolen=/^vol/i.test(label);
    const used=/^utilis/i.test(label),inactive=/^inact/i.test(label),on=/^act/i.test(label);
    return {imblocable:shield,blocked,stolen,used,inactive,active:on,unknown:!(shield||token)};
  }
  function legacyStateClass(entry){
    if(!entry.imblocable&&!markedPower(entry))return '';
    return 'capacité_spéciale '+powerClasses.get(powerState([],entry));
  }
  function abilityClasses(className,text=''){
    const list=String(className||'').trim().split(/\s+/);
    return powerClasses.get(powerState(list,legacyStateFlags(String(text||''))));
  }
  const duelUnmarked=new WeakSet();
  function oldTitle(n){
    return is(n,'em,i')&&!n.attributes.length&&n.textContent.trim().length>0&&n.textContent.trim().length<=180&&
      Array.from(n.querySelectorAll('*')).every(v=>is(v,'em,i,b,strong,u,span')&&!v.attributes.length);
  }
  function oldDescription(head,desc){
    return oldTitle(head)&&(description(desc)||/:\s*$/.test(head.textContent)&&desc?.nodeType===3&&/^\s*\S/.test(desc.data));
  }
  function oldRow(head){
    const first=head?.nextSibling;
    if(!oldDescription(head,first))return;
    const parts=[head,first];
    for(let n=first.nextSibling;n&&!line(n);n=n.nextSibling){
      if(parts.length>=20||n.nodeType!==3&&(!is(n,'i,em,b,strong,u,span')||n.attributes.length||
        n.querySelector('[class],br,div,ul,ol,li,blockquote,code,pre,dl,img,a')))return;
      if(n.nodeType===3&&n.data.includes('\n'))return;
      parts.push(n);
    }
    return parts;
  }
  function oldFormattedRow(parts,unknown=false){
    const value=legacyTextEntry(parts.map(n=>n.textContent).join(''));
    if(!value||value.unknown||value.note)return {parts,unknown};
    const {text,...flags}=value;
    return {parts,...flags};
  }
  function oldList(label,first,title){
    const text=first?.nodeType===3?first.data.trim().replace(/^:\s*/,''):'';
    const rows=[];
    let last=label;
    if(title==='bonus'&&/^utilise le dé\s*[-–—]\s*[\p{L} ’'-]{1,60}$/iu.test(text)){
      const list=step(first);
      if(!is(list,'ul,ol')||!list.children.length||list.querySelector('.combat-séparation,.vitalité,.vitesse,.dégâts')||
         !Array.from(list.children).every(li=>is(li,'li')&&is(li.firstElementChild,'em')))return;
      return {label,last:list,list,rows:[{text}]};
    }
    if(star(first)){
      for(let mark=first;star(mark);mark=step(last)){
        const head=mark.nextSibling,desc=head?.nextSibling;
        const plain=oldRow(head);
        const struck=is(head,'span')&&head.childNodes.length===1&&is(head.firstChild,strike)&&
          head.firstChild.childNodes.length===2&&simpleTitle(head.firstChild.firstChild)&&
          description(head.firstChild.lastChild)&&desc?.nodeType===3&&/^\s*\[utilisé(?:e)?\]\s*[.;]?\s*$/i.test(desc.data);
        if((!plain&&!struck)||(struck&&desc.nextSibling&&!line(desc.nextSibling))||rows.length>=60)return;
        const parts=plain||[head,desc];
        last=parts.at(-1);
        rows.push(struck?{parts,used:true}:oldFormattedRow(parts,duelUnmarked.has(label)));
      }
      const next=step(last);
      if(next?.nodeType===3&&/^\s*\*\s*Livre magique\s*$/i.test(next.data)&&oldBonusSpoiler(step(next)))return;
      return {label,last,rows};
    }
    if(oldDescription(first,first?.nextSibling)){
      let tag=first;
      while(oldDescription(tag,tag?.nextSibling)&&rows.length<60){
        const parts=oldRow(tag);if(!parts)break;
        rows.push(oldFormattedRow(parts,duelUnmarked.has(label)));last=parts.at(-1);tag=step(last);
      }
      if(rows.length&&tag?.nodeType===3&&/^\s*[-–—]{3,}\s*VERSUS\s*[-–—]{3,}\s*$/i.test(tag.data)&&
         line(tag.previousSibling)&&line(tag.nextSibling)&&captureProof(label.closest('.postbody'))&&
         rows.every(r=>r.parts.length===2&&r.parts[1]?.nodeType===3&&/^\s*:\s*\S/.test(r.parts[1].data))){
        return {label,last,rows:rows.map(r=>oldFormattedRow(r.parts,true))};
      }
      const nextActor=bareName(tag)&&stat(step(tag))==='vitalité';
      if(rows.length&&(!tag||nextActor||boundary(tag)||is(tag,header)&&lootHeading.test(tag.textContent)||is(tag,'.clear,.signature_div')))
        return {label,last,rows};
      rows.length=0;last=label;
    }
    if(is(first,'i,em')&&!first.attributes.length&&!first.children.length&&/^[^:]{1,90}:\s*\S/.test(first.textContent)){
      let n=first;
      while(is(n,'i,em')&&!n.attributes.length&&!n.children.length&&/^[^:]{1,90}:\s*\S/.test(n.textContent)&&
            (!n.nextSibling||line(n.nextSibling))&&rows.length<60){
        rows.push(oldFormattedRow([n]));last=n;n=step(n);
      }
      if(rows.length&&(!n||bareName(n)||boundary(n)||is(n,header)&&lootHeading.test(n.textContent)||is(n,'.clear,.signature_div')))
        return {label,last,rows};
      rows.length=0;last=label;
    }
    let tag=first;
    if(/^vitesse sur [\p{L} ’'-]{2,70}\.?$/iu.test(text)&&line(first.nextSibling)){
      rows.push({text});last=first;tag=step(first);
    }
    if(legacyTag(tag))last=tag.previousSibling;
    while(legacyTag(tag)){
      const head=tag.firstChild,desc=head?.nextSibling;
      if(tag.closest(excluded)||!simpleTitle(head)||!description(desc)||unsafe([head])||
         (desc.nextSibling&&!line(desc.nextSibling))||rows.length>=60)return;
      const parts=[head,desc];
      let next=desc.nextSibling;
      while(line(next)){parts.push(next);next=next.nextSibling}
      rows.push({parts:parts.slice(0,2),source:tag,original:parts});
      tag=next;
    }
    if(rows.length)return {label,last,rows};
  }
  function untitledList(list){
    function allowed(n){
      if(is(n,liSelector)||line(n)||blank(n))return true;
      return is(n,'em,i,b,span')&&!n.attributes.length&&n.childNodes.length>0&&Array.from(n.childNodes).every(allowed);
    }
    return is(list,'ul,ol')&&!list.attributes.length&&list.children.length&&
      Array.from(list.childNodes).every(allowed)&&
      list.querySelector(liSelector)&&!list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')&&
      !unsafe([list]);
  }
  function legacyPlainItem(n){
    return is(n,'li')&&!n.attributes.length&&n.textContent.trim()&&
      !Array.from(n.querySelectorAll('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,blockquote,q,code,pre')).some(v=>!v.closest('dl.codebox.spoiler'))&&
      !unsafe([n]);
  }
  function legacyTextEntry(value){
    const text=value.trim().replace(/^:\s*/,''),placeholder=/^compétences?\s*:\s*(\/|\.{2,}|…|[-–—])\s*$/i.exec(text);
    if(placeholder)return {text,unknown:placeholder[1]!=='/',note:true,empty:placeholder[1]==='/'};
    if(!/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–—-]{0,88}\s*:\s*\S.{1,1500}$/u.test(text)||text.includes('\n')||/^[^:]*\b(?:vitalité|vitesse|dégâts?)\s*:/iu.test(text))return;
    return {text,...legacyStateFlags(text)};
  }
  function archiveTextRows(label,first,title){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||
       first?.nodeType!==3||first.previousSibling!==label)return;
    const rows=[];let last=label,tag=label;
    for(let i=0;i<60;i++){
      const value=tag.nextSibling;
      if(value?.nodeType!==3||!line(value.nextSibling)&&value.nextSibling)return;
      const a=legacyTextEntry(value.data);if(!a)return;
      rows.push(a);last=value;
      let next=step(last);
      if(next?.nodeType===3&&/^\s*compétences? débloquées?\s*:\s*(?:\.{2,}|…)?\s*$/i.test(next.data)&&line(next.nextSibling)&&is(step(next),header)&&trim(step(next).textContent)===title){
        rows.push({text:next.data.trim(),note:true});last=next;next=step(last);
      }
      if(is(next,header)&&trim(next.textContent)===title){tag=next;continue;}
      const peer=bareName(next)&&stat(step(next))==='vitalité';
      const end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||
        rows.length===1&&rows[0].note&&is(next,'dl.codebox')&&!is(next,'.spoiler')||is(next,header)&&lootHeading.test(next.textContent);
      if(!end||!rows.length)return;
      if(rows.length===1&&rows[0].empty)return {label,last,none:true};
      return {label,last,rows:rows.map(({empty,...r})=>r),none:false,legacyText:true};
    }
  }
  function archiveMixedRows(label,first,title,readNative){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||!first)return;
    function inline(n){
      if(n.nodeType===3)return !n.data.includes('\n');
      if(!is(n,'i,em,b,strong,span,font,s,strike,del,u')||n.closest('[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||
         !Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
           a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value)))return false;
      return Array.from(n.childNodes).every(inline);
    }
    function row(start){
      const parts=[];for(let n=start;n&&!line(n);n=n.nextSibling){if(parts.length>=35||!inline(n))return;parts.push(n);}
      if(!parts.length)return;
      const plain=parts.map(n=>n.textContent).join('').trim(),clean=plain.replace(/^:\s*/,'').replace(/^(?:\*|[-–—])\s+/,'');
      const value=legacyTextEntry(clean);if(!value||value.empty)return;
      const copies=parts.map(n=>n.cloneNode(true));
      if(copies[0].nodeType===3){copies[0].data=copies[0].data.replace(/^\s*:\s*/,'').replace(/^\s*(?:\*|[-–—])\s+/,'');if(!copies[0].data.trim())copies.shift()}
      const {text,...entry}=value;entry.parts=copies;
      return {entry,last:parts.at(-1),formatted:parts.some(n=>n.nodeType===1)||/^(?:\*|[-–—])\s+/.test(plain)};
    }
    let next=first,last=label,formatted=false;const rows=[];
    for(let i=0;i<60&&next;i++){
      const r=row(next);if(!r)return;rows.push(r.entry);formatted=formatted||r.formatted;last=r.last;next=step(last);
      if(is(next,header)&&trim(next.textContent)===title){next=step(next);continue;}
      if(is(next,liSelector)&&formatted){
        const native=readNative(next,last);
        if(native&&!native.partial&&!native.none&&native.loose&&!native.rows&&!native.preface&&native.last&&
           Array.from(native.loose.filter(n=>is(n,liSelector))).every(n=>!n.querySelector(vital+','+fast+',.dégâts,.bestiaire-champ')))return {...native,label,rows};
        return;
      }
      const peer=bareName(next)&&stat(step(next))==='vitalité',end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||is(next,header)&&lootHeading.test(next.textContent);
      if(end)return formatted?{label,last,rows,none:false}:undefined;
    }
  }
  const retiredBoundaries=new WeakSet();
  function archiveExplicitRows(label,first,title,extended=false,notes=null){
    let before=label.previousSibling;
    if(extended)while(before?.nodeType===3&&!before.data.trim())before=before.previousSibling;
    const priorLine=line(before);
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!priorLine||!first)return;
    const doc=label.ownerDocument,ul=doc.createElement('ul');
    const textOf=ns=>ns.map(n=>n.textContent).join('').trim();
    const styleOK=n=>Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
      a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value));
    const inline=n=>is(n,'i,em,b,strong,span,font,s,strike,del,u')&&(styleOK(n)||extended&&is(n,'strong[class],span[class]')&&n.attributes.length===1&&!!stat(n)&&/^\s*\([\d.,% PV+-]{1,50}\)\s*$/i.test(n.textContent)&&!n.children.length);
    const safeNative=n=>is(n,liSelector)&&!n.querySelector('li,ul,ol,dl,div,blockquote,q,code,pre,.titre,.bestiaire-champ,.combat-séparation,.bestiaire-séparation,.spoiler,.blur,[hidden],[inert]')&&
      !unsafe([n])&&Array.from(n.attributes).every(a=>a.name==='class')&&Array.from(n.querySelectorAll('*')).every(v=>inline(v)||line(v)&&!v.attributes.length||
        is(v,'strong[class],span[class]')&&v.attributes.length===1&&!!stat(v)&&/^\s*\([\d.,% PV+-]{1,50}\)\s*$/i.test(v.textContent)&&!v.children.length);
    function makeRow(parts,continuation=false){
      const raw=textOf(parts).replace(/^:\s*/,'');
      const round=/^•\s+/.test(raw);
      const clean=raw.replace(/^(?:[\*–—×-]\s*|[x•]\s+)/i,'').replace(/^(?:[×*]\s*|x\s+)/i,prefix=>extended?'':prefix).trim();
      if(!clean)return null;
      if(round){
        const first=parts.find(n=>n.nodeType===1);
        const heading=is(first,'i,em')?first:first?.querySelector('i,em');
        if(!heading||!clean.includes(':')||trim(heading.textContent)!==trim(clean.split(':',1)[0]))return null;
      }
      if(/^\/(?:\s*\.)?$/.test(clean))return {none:true};
      const note=/^(?:\/?\s*\(?n['’]utilise pas de dé\)?\.?|compétences? débloquées?\s*:\s*(?:\.{2,}|…)|grand instrument à corde\s*\(\d{1,2} partitions?\)\s*;?)$/i.test(clean);
      const roll=extended&&/^utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(clean);
      const seal=extended&&/^Sceau (?:de l['’]aventurier|de (?:vitalité|vitesse|dégâts)(?: niveau [IVX]+)?)\s*\([+\d,v %/-]+\)\s*(?:\[Imblocable\]|\(activé\))?\s*$/iu.test(clean);
      const slash=extended&&/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–— /-]{0,88}\s*:\s*\S.{1,1500}$/u.test(clean)&&clean.includes('/')?legacyTextEntry(clean.replace(/^(.*?)\s*:\s*/u,(_,h)=>h.replace(/\//g,'–')+' : ')):null;
      const eau=extended&&/^Eau de Jouvence\s*\+\d{1,3}% de vitalité\/tour\s*\[Imblocable\]\s*\(\d{1,8}\)$/i.test(clean);
      const speedSkill=extended&&(/^Vitesse\s*:\s*(?:Peut (?:attaquer|lancer|taper)|Attaque|Tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(clean)||
        round&&/^Vitesse\s*:\s*Peut lancer un dé supplémentaire par tour\.?$/i.test(clean));
      const deckLine=extended&&/^Tour [1-9]\d?\s*:\s*(?:invoque|retour au tour)\b/i.test(clean);
      const lower=extended&&/^protecteur\s*:/i.test(clean)?legacyTextEntry(clean[0].toUpperCase()+clean.slice(1)):null;
      const entry=note||roll?{note:true}:eau?{imblocable:true}:speedSkill?{unknown:true}:deckLine?{unknown:true}:seal?{imblocable:/\[imblocable\]/i.test(clean),active:/\(activé\)/i.test(clean),unknown:!/(?:\[imblocable\]|\(activé\))/i.test(clean)}:legacyTextEntry(clean)||slash||lower;
      if(!entry||entry.empty)return null;
      const li=doc.createElement('li');
      if(entry.note)li.dataset.fdcLegacyNote='1';
      if(entry.unknown)li.dataset.fdcLegacyState='unknown';
      const classes=legacyStateClass(entry);
      if(classes)li.className=classes;
      li.append(...parts);
      return {li,legacy:true};
    }
    function scan(ns,wrapped=false){
      const rows=[];let parts=[],invalid=false;
      const flush=()=>{if(parts.length&&textOf(parts))rows.push({parts});parts=[];};
      function visit(n,chain=[]){
        if(invalid)return;
        if(n.nodeType===3){
          if(n.data.includes('\n')){invalid=true;return;}
          if(!n.data)return;
          let copy=n.cloneNode(true);
          for(let i=chain.length-1;i>=0;i--){const el=chain[i].cloneNode(false);el.append(copy);copy=el;}
          parts.push(copy);return;
        }
        if(line(n)&&!n.attributes.length){flush();return;}
        if(safeNative(n)&&chain.every(a=>is(a,extended?'i,em,b,span,s,strike,del':'i,em,b,span')&&!a.attributes.length)){
          flush();const copy=n.cloneNode(true);
          if(extended&&chain.some(a=>is(a,strike))){
            const strikeCopy=doc.createElement('s');strikeCopy.append(...copy.childNodes);copy.append(strikeCopy);
            const {action,shield}=explicitPower(copy.classList);
            if(!action&&!shield)copy.dataset.fdcLegacyState='unknown';
          }
          rows.push({native:copy});return;
        }
        if(!inline(n)||n.closest('.blur,[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||chain.length>(extended?40:8)){invalid=true;return;}
        for(const c of n.childNodes)visit(c,chain.concat(n));
      }
      for(const n of ns)visit(n);flush();if(invalid||rows.length>60)return;
      if(!wrapped&&rows.length===1&&rows[0].parts&&/^\s*:?\s*•\s+/.test(textOf(ns)))
        rows[0].parts=ns.map(archiveCopy);
      const out=[];
      for(const r of rows){
        if(r.native){out.push({li:r.native});continue;}
        const raw=textOf(r.parts);
        if(!raw||/^[:\s]+$/.test(raw))continue;
        if(wrapped&&(/^De plus,\s+\S/i.test(raw)||extended&&/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(raw))&&out.at(-1)?.legacy&&out.at(-1)?.li){
          out.at(-1).li.append(doc.createElement('br'),...r.parts);continue;
        }
        const v=makeRow(r.parts);if(!v)return;out.push(v);
      }
      return out;
    }
    function terminal(n){
      if(extended&&retiredBoundaries.has(n)||is(n,'strong.bestiaire-nom')&&armyRoles.has(n.nextSibling?.nextSibling))return true;
      if(extended&&is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!displayHidden(n)&&bareName(step(n))&&stat(step(step(n)))==='vitalité')return true;
      if(!n||bareName(n)&&stat(step(n))==='vitalité'||extended&&bareName(n)&&is(step(n),'i.icon[class]')&&stat(step(step(n)))==='vitalité'||boundary(n)||is(n,'div[align="center"]')&&simpleRule(n)&&versus(n.textContent)||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature,.titre')||is(n,header)&&lootHeading.test(n.textContent))return true;
      if(is(n,extended?'i,em,span,s,strike,del':'i,em')&&!n.attributes.length&&n.querySelector(vital)&&n.querySelector(fast)&&n.querySelector('.dégâts')){
        let q=n;for(let i=0;i<8;i++){const c=Array.from(q.childNodes).find(v=>!line(v)&&!blank(v));if(!c)return false;if(boundary(c)||bareName(c)&&stat(step(c))==='vitalité'||extended&&is(c,'i.icon')&&bareName(step(c))&&stat(step(step(c)))==='vitalité'||extended&&bareName(c)&&is(step(c),'i.icon[class]')&&stat(step(step(c)))==='vitalité')return true;if(!is(c,extended?'i,em,span,s,strike,del':'i,em')||c.attributes.length)return false;q=c;}
      }
      return false;
    }
    let at=first,last=label,rows=[],proof=false;
    for(let i=0;i<60&&at;i++){
      if(is(at,header)&&trim(at.textContent)===title){proof=true;at=step(at);continue;}
      if(is(at,'dl.codebox.spoiler')){
        if(rows.length&&terminal(step(at)))break;
        return;
      }
      if(safeNative(at)){rows.push({native:at});last=at;proof=true;at=step(at);if(terminal(at))break;continue;}
      const targets=rapidityLine(label,at);
      if(targets){
        const row=makeRow(targets.map(archiveCopy));
        if(!row)return;
        rows.push(row);last=targets.at(-1);at=step(last);proof=true;
        if(terminal(at))break;
        continue;
      }
      const ns=[];let n=at;
      while(n&&!line(n)){
        if(ns.length>40)return;
        if(n!==at&&(is(n,header)||safeNative(n)||extended&&terminal(n)))break;
        if(n.nodeType!==3&&!inline(n))return;
        ns.push(n);n=n.nextSibling;
      }
      if(!ns.length)return;
      const wrapped=ns.some(n=>n.nodeType===1&&n.querySelector('br,li'));
      const rawLine=textOf(ns);
      if(extended&&rows.at(-1)?.legacy&&/Deck d['’]invocation/i.test(rows.at(-1).li.textContent)&&combatDetail(label)&&
         /^(?:Tour [1-9]\d?\s*:\s*(?:invoque|retour au tour)\b|10 (?:Sous-fifres|Robots sournois) maximum en même temps\.(?: Les invocations disparaissent si l['’]Arlequin est K\.O\.\)?)?$)/i.test(rawLine)&&ns.every(v=>v.nodeType===3||inline(v)&&[...v.querySelectorAll('*')].every(inline))){
         rows.at(-1).li.append(doc.createElement('br'),...ns.map(n=>n.cloneNode(true)));last=ns.at(-1);at=step(last);if(terminal(at))break;continue;
      }
      if(extended&&/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(rawLine)&&
         rows.at(-1)?.legacy&&/guide de l['’]apprenti alchimiste/i.test(rows.at(-1).li.textContent)&&ns.every(v=>v.nodeType===3||inline(v)&&[...v.querySelectorAll('*')].every(inline))){
        rows.at(-1).li.append(doc.createElement('br'),...ns.map(n=>n.cloneNode(true)));last=ns.at(-1);at=step(last);if(terminal(at))break;continue;
      }
      const r=scan(ns,wrapped);
      if(!r?.length)return;
      const raw=textOf(ns);
      if(wrapped||/^(?:\s*:\s*)?(?:\*|[-–—×•]|x)\s+/i.test(raw)||r.some(v=>v.none||v.li?.dataset.fdcLegacyNote)||extended&&ns.some(n=>is(n,'i,em')&&!n.attributes.length||is(n,'span,s,strike,del')&&!n.attributes.length&&n.querySelector('i,em'))&&r.every(v=>v.li))proof=true;
      rows.push(...r);last=ns.at(-1);at=step(last);
      if(terminal(at)||wrapped&&ns.length===1&&dashedTeamEnd(label,last,r,at,notes))break;
      if(wrapped&&is(at,'font[color]')&&!at.querySelector('br,li')&&!/^\s*[-–—*×x]\s+/i.test(at.textContent))break;
      if(!at)break;
    }
    if(!proof||!rows.length||rows.length>60||!last||rows.some(r=>r.none)&&rows.length!==1)return;
    if(rows[0].none)return {label,last,none:true};
    if(rows.every(r=>r.native))return;
    if(rows.some(r=>r.native))return {label,last,rows:rows.map(r=>({native:r.native||r.li})),none:false};
    ul.append(...rows.map(r=>r.li));
    return {label,last,list:ul,none:false};
  }
  function oldBonusEntry(text,allowEmpty=false){
    const t=text.trim().replace(/^:\s*/,'').replace(/^(?:[\*–—×-]\s*|x\s+)/i,'').trim();
    if(/^\/?\s*\(?n['’]utilise pas de dé\)?[.]?$|^utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(t))return {note:true};
    if(allowEmpty&&/^(?:Livre magique|Litanies du sacrifice)\s*:?$/i.test(t))return {unknown:true};
    if(allowEmpty&&/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–—-]{0,88}\s*:\s*$/u.test(t))return {unknown:true};
    const speed=/^Vitesse\s*:\s*(?:Peut (?:attaquer|lancer|taper)|Attaque|Tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(t);
    const e=legacyTextEntry(t)|| (speed?{unknown:true}:null);if(!e||e.empty)return;
    if(e.unknown){
      if(/\(imblocable\)\s*[.]?$/i.test(t))return {imblocable:true};
      if(/\(utilisée?\)\s*[.]?$/i.test(t))return {used:true};
      if(/\[activée?\]\s*[.]?$/i.test(t))return {active:true};
      if(/Capacité bloquée[.]?$/i.test(t))return {blocked:true};
    }
    const {text:ignored,...flags}=e;return flags;
  }
  function oldBonusSpoiler(n){
    return is(n,'dl.codebox.spoiler')&&!n.closest('[hidden],[inert],blockquote,q,.quote,.spoiler_content,.signature_div')&&
      n.children.length===2&&is(n.firstElementChild,'dt')&&is(n.lastElementChild,'dd')&&
      /^(?:apparence(?: de [^:]{1,120})?|rapidité|(?:liste des )?partitions(?: de (?:Holy|Lune))?|(?:liste des )?effets?(?: du livre| des litanies)?|l['’]effet dépend du tour[.]?)\s*[:]*$/i.test(n.firstElementChild.textContent.trim());
  }
  function archiveSpoilerRows(label,first,title){
    if(!is(label,header)||!newFormatAllowed(label)||!/^capacités?(?: spéciales?)?$|^bonus$/.test(title)||!first||
       !line(label.previousSibling)&&!(label.previousSibling?.nodeType===3&&/^\s*$/.test(label.previousSibling.data)&&line(label.previousSibling.previousSibling)))return;
    const inline=n=>n.nodeType===3&&!n.data.includes('\n')||is(n,'i,em,b,strong,span,font,s,strike,del,u')&&
      (Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
         a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value)))&&
      !n.closest('[hidden],[inert],.spoiler,.codebox,.quote,blockquote,q,[data-fdc-ignore]')&&Array.from(n.childNodes).every(inline);
    const end=n=>!n||boundary(n)||is(n,'.titre,.clear,.signature_div,.post-signature,.gensmall')||is(n,header)&&lootHeading.test(n.textContent)||
      bareName(n)&&stat(step(n))==='vitalité'||bareName(n)&&is(step(n),'i.icon[class]')&&stat(step(step(n)))==='vitalité';
    const validSpoiler=n=>is(n,'dl.codebox.spoiler')&&!displayHidden(n)&&!unsafe([n])&&
      (oldBonusSpoiler(n)||n.children.length===2&&is(n.firstElementChild,'dt')&&/^spoiler\s*:?$/i.test(n.firstElementChild.textContent.trim())&&is(n.lastElementChild,'dd')&&!n.closest('[hidden],[inert],.spoiler_content,.quote,blockquote,q'));
    let last=label,cursor=first,proof=false;const rows=[];
    for(let i=0;i<60&&cursor;i++){
      if(validSpoiler(cursor)){
        if(/^apparence/i.test(cursor.firstElementChild.textContent.trim()))return;
        if(!rows.length){
          if(!/^(?:partitions(?: de (?:Holy|Lune))?|liste des partitions)\s*:?$/i.test(cursor.firstElementChild.textContent.trim()))return;
          rows.push({note:true,parts:[cursor]});last=cursor;proof=true;cursor=step(last);if(end(cursor))break;continue;
        }
        if(/^rapidité/i.test(cursor.firstElementChild.textContent.trim()))rows.push({note:true,parts:[cursor]});
        else if(rows.at(-1).parts)rows.at(-1).parts.push(cursor);
        else rows.push({note:true,parts:[cursor]});
        last=cursor;proof=true;cursor=step(last);if(end(cursor))break;continue;
      }
      if(proof&&is(cursor,liSelector)&&cursor.attributes.length===1&&!unsafe([cursor])&&!cursor.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,blockquote,code')){
        rows.push({native:cursor});last=cursor;cursor=step(last);if(end(cursor))break;continue;
      }
      const targets=rapidityLine(label,cursor),parts=targets||[];
      if(!targets)for(let n=cursor;n&&!line(n)&&!validSpoiler(n);n=n.nextSibling){if(!inline(n)||parts.length>=40)return;parts.push(n);}
      if(!parts.length)return;
      const raw=parts.map(n=>n.textContent).join('').trim(),following=step(parts.at(-1)),hasSpoiler=validSpoiler(following);
      if(!/^[:\s]*(?:(?:[\*–—-]|x|×)\s+|[x×]:\s+)/i.test(raw)&&!(hasSpoiler&&/^(?::\s*)?\*Livre magique\s*$/i.test(raw))&&!parts.some(n=>is(n,'i,em')&&!n.attributes.length||is(n,'span,s,strike,del')&&!n.attributes.length&&n.querySelector('i,em')))return;
      if(/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(raw)&&rows.at(-1)?.parts&&/guide de l['’]apprenti alchimiste/i.test(rows.at(-1).parts.map(n=>n.textContent).join(''))){
        rows.at(-1).parts.push(label.ownerDocument.createElement('br'),...parts.map(n=>n.cloneNode(true)));last=parts.at(-1);cursor=following;if(end(cursor))break;continue;
      }
      const flags=oldBonusEntry(raw,hasSpoiler);if(!flags)return;
      rows.push({...flags,parts:parts.map(n=>n.cloneNode(true))});last=parts.at(-1);cursor=following;
      if(end(cursor))break;
    }
    if(!proof||!rows.length||!end(cursor))return;
    return {label,last,rows,none:false};
  }

  function dashedTeamEnd(label,box,entries,bar,notes){
    if((notes?bar!==notes:!abilityText(bar,/^_{3,}$/))||!line(bar.previousSibling)||!line(bar.nextSibling)||
       !is(box,'i,em')||box.attributes.length||!line(box.previousSibling)||!line(box.nextSibling)||
       !abilityHeading(label)||!combatDetail(label)||!entries.every(r=>r.legacy&&r.li))return false;
    if(!notes){
      const announcement=step(bar),opponent=step(announcement);
      if(!abilityText(announcement,/^contre (?:la |l['’])?(?:team|équipe) [\p{L} ’'-]{1,60}$/iu)||
         !line(announcement.nextSibling)||!bareName(opponent)||!legacyTriplet(step(opponent)))return false;
    }
    const lines=[''];
    for(const n of box.childNodes){
      if(line(n)&&!n.attributes.length)lines.push('');
      else if(n.nodeType===3||is(n,'font[color]')&&!n.children.length&&n.attributes.length===1)lines[lines.length-1]+=n.textContent;
      else return false;
    }
    return lines.length>=2&&lines.length===entries.length&&lines.every(s=>
      /^\s*[-–—]\s+[\p{Lu}][\p{L} ’'-]{0,88}\s*:\s*\S/u.test(s)&&
      !/^\s*[-–—]\s+(?:note|récit|butin|tour|condition|suite|exemple)\s*:/iu.test(s));
  }

  function rapidityLine(label,heading){
    if(!is(heading,'i,em')||heading.attributes.length||heading.children.length||trim(heading.textContent)!=='rapidité'||
       !abilityText(heading.nextSibling,/^:\s*peut lancer deux attaques sur$/i)||
       !abilityHeading(label)||!combatDetail(label)||displayHidden(heading))return;
    const parts=[heading,heading.nextSibling];
    let actor=heading.nextSibling.nextSibling;
    while(parts.length<40&&is(actor,'strong[class]')&&actor.attributes.length===1&&!actor.children.length&&
          (scopeRaces.has(actor.className)||['bestiaire-nom','invocation'].includes(actor.className))&&
          /^[\p{L}][\p{L}\p{M}\d ’'{}-]{0,100}$/u.test(actor.textContent.trim())){
      const punctuation=actor.nextSibling;
      parts.push(actor,punctuation);
      if(abilityText(punctuation,/^\.$/)&&(!punctuation.nextSibling||line(punctuation.nextSibling)))return parts;
      if(!abilityText(punctuation,/^,$/))return;
      actor=punctuation.nextSibling;
    }
  }
  function blockedSummon(item){
    if(!is(item,'li.capacité_spéciale.bloquée')||item.classList.length!==2||
       item.attributes.length!==1||displayHidden(item)||item.children.length!==8||
       !is(step(item),'.combat-séparation')||!versus(step(item).textContent)||displayHidden(step(item)))return false;
    const [name,hp,br1,s,speed,br2,d,damage]=item.children;
    const pair=(a,b)=>a.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(a.nextSibling.data)&&a.nextSibling.nextSibling===b;
    return item.firstChild===name&&is(name,'strong.invocation')&&name.textContent.trim()&&item.lastChild===damage&&
      [br1,br2].every(n=>line(n)&&!n.attributes.length)&&br1.nextSibling===s&&br2.nextSibling===d&&
      [name,hp,s,speed,d,damage].every(n=>n.attributes.length===1&&n.classList.length===1&&!n.children.length&&!displayHidden(n))&&
      [hp,speed,damage].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&/^\d{1,8}$/.test(n.textContent.trim()))&&
      step(hp)===s&&step(speed)===d&&pair(name,hp)&&pair(s,speed)&&pair(d,damage)&&
      is(s,header)&&trim(s.textContent)==='vitesse'&&is(d,header)&&trim(d.textContent)==='dégâts';
  }
  function archivedAbilityEnd(n){
    return !n||boundary(n)||is(n,header)&&lootHeading.test(n.textContent)||
      bareName(n)&&stat(step(n))==='vitalité'||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature');
  }
  function repeatedArchiveRows(label,first){
    if(!abilityText(first,/^:\s*\S/)||!line(first.nextSibling))return;
    const rows=[];
    let n=label,last;
    while(rows.length<40&&n){
      const cross=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
        !n.firstChild.attributes.length&&n.firstChild.childNodes.length===2;
      const title=cross?n.firstChild.firstChild:n;
      if(!abilityHeading(title)||trim(title.textContent)!==trim(label.textContent)||displayHidden(title))break;
      const part=title.nextSibling;
      if(!abilityText(part,/^:\s*\S/)||!cross&&part.nextSibling&&!line(part.nextSibling))return;
      const text=part.data.trim().replace(/^:\s*/,'');
      const roll=/^Utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(text);
      const music=/^Grand instrument à corde\s*\(\d{1,2} partitions?\)\s*;?$/i.test(text);
      const value=legacyTextEntry(text);
      if(!roll&&!music&&!value)return;
      if(cross)rows.push({parts:[n],unknown:true});
      else rows.push(roll||music?{note:true,text}:value);
      last=cross?n:part;n=step(last);
      if(music&&detailBlock(n)&&/^partitions?$/i.test(trim(n.firstElementChild.textContent))){
        rows[rows.length-1]={note:true,parts:[text,n]};last=n;n=step(last);
        if(is(n,'a.mentiontag')&&abilityText(n.nextSibling,/^est le plus rapide, il débute le combat\.?$/i)&&rows.length>=2)return {label,last,rows};
      }
    }
    if(rows.length<2||!archivedAbilityEnd(n))return;
    return {label,last,rows};
  }
  const suitImage=n=>is(n,'img.emojione')&&/^[♠♥♦♣]$/u.test(n.alt)&&!displayHidden(n)&&
    Array.from(n.attributes).every(a=>/^(?:class|title|width|height|src|alt|loading)$/.test(a.name));
  const suitLine=nodes=>nodes.map(n=>is(n,'img')?n.alt:n.textContent).join('').trim();
  function starredArchiveRows(label,first){
    if(!star(first))return;
    const rows=[];
    let cursor=first,last,variant=false;
    const name=n=>is(n,'span.invocation,strong[class]')&&n.attributes.length===1&&n.classList.length===1&&
      !stat(n)&&!n.matches(excluded+','+header+',.titre,.titre2,.combat-séparation,.bestiaire-séparation,.equipe')&&!n.children.length&&!displayHidden(n)&&n.textContent.trim();
    const completed=n=>abilityText(n,/^\[(?:fait|appliqué)\]$/i)||is(n,'font[color]')&&n.attributes.length===1&&
      !n.children.length&&/^\[(?:fait|appliqué)\]$/i.test(n.textContent.trim());
    while(rows.length<60&&star(cursor)){
      const title=cursor.nextSibling,desc=title?.nextSibling;
      if(!oldTitle(title)||title.children.length||desc?.nodeType!==3||desc.data.includes('\n'))return;
      const speed=/^vitesse$/i.test(trim(title.textContent));
      const parts=[title,desc];
      let end=desc,used=false;
      if(speed&&/^\s*:\s*attaque deux fois sur\s*:?\s*$/i.test(desc.data)){
        do{
          const target=end.nextSibling,stop=target?.nextSibling;
          if(!name(target)||!abilityText(stop,/^[.,]$/)||parts.length>42)return;
          parts.push(target,stop);end=stop;
        }while(end.data.trim()===',');
        variant=true;
      }else if(speed){
        if(!abilityText(desc,/^:$/)||!boundary(step(desc)))return;
        variant=true;
      }else if(abilityText(desc,/^:$/)){
        let next=desc.nextSibling;
        if(line(next)&&!next.attributes.length){
          const icon=next.nextSibling;
          if(rawProtected?.has(icon))return;
          if(abilityText(icon,/^[♠♥♦♣]\s*:$/u))parts.push(next,icon);
          else if((suitImage(icon)||abilityText(icon,/^[♠♥♦♣]$/u))&&
                  abilityText(icon.nextSibling,/^:$/)&&!rawProtected?.has(icon.nextSibling))
            parts.push(next,icon,icon.nextSibling);
          else return;
          next=parts.at(-1).nextSibling;
        }
        if(is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&
           !next.firstChild.attributes.length&&!next.firstChild.children.length&&next.firstChild.textContent.trim()){
          end=next.nextSibling;
          if(end?.nodeType===3&&!end.data.trim()){parts.push(next,end);end=end.nextSibling}
          else parts.push(next);
          if(!completed(end))return;
          parts.push(end);used=true;
        }else{
          for(let i=0;i<3&&is(next,'dl.codebox.spoiler');i++){
            const caption=detailBlock(next);
            if(!caption||!/^(?:spoiler|l['’]effet varie selon (?:le tour|la lame))$/i.test(trim(caption.textContent)))return;
            parts.push(next);end=next;next=next.nextSibling;
          }
          if(end===desc)return;
        }
        variant=true;
      }else if(abilityText(desc,/^CC\s*\+\d{1,3}%$/i))variant=true;
      else if(!oldDescription(title,desc))return;
      if(end.nextSibling&&!line(end.nextSibling)&&!(is(end,'dl')&&star(end.nextSibling)))return;
      rows.push(used?{parts,used:true}:is(end,'dl')?{parts,unknown:true}:oldFormattedRow(parts,true));
      last=end;cursor=step(last);
    }
    if(variant&&archivedAbilityEnd(cursor))return {label,last,rows};
  }

  function repairTarotHearts(root){
    if(!archiveHas(root,'coeursTarot')||!archiveContext(root)||!newFormatAllowed(root))return;
    const hearts=Array.from(root.querySelectorAll('img.emojione'));
    if(hearts.length!==2)return;
    for(const [i,heart] of hearts.entries()){
      const before=heart.previousSibling,title=before?.previousSibling,after=heart.nextSibling;
      if(!suitImage(heart)||heart.alt!=='♥'||!visibleMarker(heart,root)||!plainEmphasis(title)||
         key(title.textContent)!==['tarolex doré','tarot toro'][i]||!star(title.previousSibling)||
         before.nodeType!==3||!/^\s*:\s*si la lame piochée est\s*$/i.test(before.data)||
         after?.nodeType!==3||!/^, (?:les alliés perdent|invoque une) /i.test(after.data))return;
    }
    for(const icon of hearts){
      const glyph=root.ownerDocument.createTextNode(icon.alt);
      saveRepair(root,()=>glyph.replaceWith(icon));
      icon.replaceWith(glyph);
    }
  }
  function endOfOldPowers(n){
    if(archivedAbilityEnd(n)||is(n,'[data-fdc]')&&originals.has(n))return true;
    if(is(n,'div.combat-vaincu')&&n.attributes.length===1)n=firstAfterBreaks(n);
    else if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
            !n.firstChild.attributes.length)n=firstAfterBreaks(n.firstChild);
    return is(n,'strong[class],span.bestiaire-nom')&&!stat(n)&&!n.children.length&&
      !!n.textContent.trim()&&!displayHidden(n)&&stat(step(n))==='vitalité';
  }
  function isolatedItalicPowers(root,head,label,fields){
    const first=step(label),name=head.name;
    const infected=is(first,'em')&&first.className==='hardcore'&&first.attributes.length===1;
    if(!infected&&(!is(first,'i')||first.attributes.length))return;
    if(!line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||
       !combatDetail(label)||!visibleMarker(first,root)||publishedBefore2024(root)||label.closest('li,ul,ol')||
       name.parentElement!==label.parentElement||name.children.length||name.attributes.length!==1||
       fields.length!==2||fields[0].kind!=='vitesse'||fields[1].kind!=='dégâts'||
       legacyTriplet(step(name),true)?.last!==fields[1].val)return;
    function nextActor(after){
      if(!line(after.nextSibling))return;
      const actor=step(after),row=legacyTriplet(step(actor));
      if(row&&row.name===actor&&!actor.children.length&&actor.attributes.length===1&&
         range(actor,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return actor;
    }
    if(infected){
      const dot=first.nextSibling,bar=head.crossed,after=bar?bar.parentElement:dot,hp=step(name);
      if(!is(name,'strong.bestiaire-nom')||name.classList.length!==1||!bar&&integer(hp.textContent)===0||
         ![hp,fields[0].val,fields[1].val].every(n=>!n.children.length&&integer(n.textContent)!==null)||
         label.className!=='bestiaire-champ'||trim(label.textContent)!=='capacités spéciales'||
         label.nextSibling.nextSibling!==first||first.childNodes.length!==1||!abilityText(first.firstChild,/^infecté$/i)||
         !abilityText(dot,/^[.]$/)||rawProtected?.has(dot)||bar&&bar.lastChild!==dot)return;
      const next=profileNext(after);
      const divider=is(next,'div.combat-séparation')&&next.attributes.length===1&&!next.childNodes.length&&visibleMarker(next,root);
      if(!divider&&!(is(next,'strong.bestiaire-nom')&&nextActor(after)===next))return;
      return {label,last:dot,rows:[{parts:[first,dot],unknown:true}]};
    }
    if(is(name,'strong.bestiaire-nom')&&key(name.textContent)==='phacochère'){
      const desc=first.nextSibling,bar=head.crossed,after=bar?bar.parentElement:desc;
      if(label.nextSibling.nextSibling!==first||first.children.length||key(first.textContent)!=='charge'||
         desc?.nodeType!==3||rawProtected?.has(desc))return;
      const sentence=/^ +La première attaque inflige \d{1,8} de dégâts\.([\s\S]*)$/i.exec(desc.data);
      if(!sentence)return;
      if(sentence[1].trim()||desc.nextSibling&&!line(desc.nextSibling))
        return {none:true,last:fields[1].val,partial:true};
      if(bar&&bar.lastChild!==desc||!is(nextActor(after),'strong.bestiaire-nom'))return;
      return {label,last:desc,rows:[{parts:[first,desc],unknown:true}]};
    }
    if(!is(name,'strong.humain')||key(name.textContent)!=="seigneur de guerre swen'jah"||head.crossed||
       !line(first.previousSibling)||!line(first.nextSibling)||
       !abilityText(first.firstChild,/^[-–—]\s+Ralliement Swen['’]gah\s*:\s*\S/iu)||
       !abilityText(first.querySelector('br')?.nextSibling,/^[-–—]\s+Pluie de flèches\s*:\s*\S/iu))return;
    const target=first.nextSibling.nextSibling,frame=name.parentElement;
    if(!abilityText(target,/^Cible [\p{L} ’'-]{1,60}$/iu)||rawProtected?.has(target))return;
    const foe=key(target.data.trim().slice(6)),reinforcement=nextActor(target);
    if(!is(reinforcement,'strong.humain')||!/^pillard swen'jah \d+ \(ralliement\)$/.test(key(reinforcement.textContent))||
       !Array.from(frame.children).some(n=>is(n,'[data-fdc]')&&originals.has(n)&&n.dataset.personnage===foe))return;
    const result=archiveExplicitRows(label,first,trim(label.textContent),false,target);
    if(result?.last!==first||result.list?.children.length!==2)return;
    const [rally,arrows]=result.list.children;
    const stats=/\(vie\s*:\s*\d{1,8}\s*;\s*dégâts\s*:\s*\d{1,8}\s*;\s*vitesse\s*:\s*\d{1,8}\)/i;
    const single=text=>/^[^:]+:[^:]+$/.test(text)&&!/\s[-–—]\s/.test(text.trim());
    if(single(rally.textContent.replace(stats,''))&&single(arrows.textContent))return result;
  }

  function italicArchiveRows(label,first){
    if(!archiveHas(label.closest('.postbody'),'capacitesItaliques')||!combatDetail(label)||
       !line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==first)return;
    function afterLine(n){
      let next=n.nextSibling;
      if(!line(next))return;
      while(neutralBreak(next))next=next.nextSibling;
      return next;
    }
    const bar=label.parentElement,crossed=is(bar,strike),rows=[];
    let title=first,last;
    while(plainEmphasis(title)&&rows.length<60){
      const desc=title.nextSibling;
      if(title.children.length||title.textContent.includes(':')||!description(desc)||
         rawProtected?.has(desc)||desc.data.includes('\n'))return;
      const parts=[title,desc],tag=desc.nextSibling;
      if(is(tag,'font[color]')){
        if(tag.attributes.length!==1||tag.children.length||!active(tag)||
           !/^\[activée?\]$/iu.test(tag.textContent.trim()))return;
        parts.push(tag);
      }
      const value=legacyTextEntry(parts.map(n=>n.textContent).join('').replace(/\[activée?\]\s*$/iu,'[active]'));
      if(!value||value.note)return;
      const {text,...flags}=value;
      rows.push({parts,crossed,...flags});
      last=parts.at(-1);
      title=afterLine(last);
    }
    if(crossed){
      const shell=bar.parentElement;
      if(last.nextSibling||bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1)return;
      title=afterLine(shell);
    }
    if(!abilityText(title,/^---$/)||rawProtected?.has(title))return;
    const next=afterLine(title);
    if(!bareName(next)||!legacyTriplet(step(next)))return;
    return {label,last,rows};
  }
  function oldPowerNote(label,first){
    if(is(first,'i')){
      const root=label.closest('.postbody'),text=first.nextSibling;
      if(!root||publishedBefore2024(root)||trim(label.textContent)!=='capacités spéciales'||
         !abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==first||
         !visibleMarker(first,root)||first.attributes.length||first.children.length||
         !/^[\p{L}][\p{L} ’'-]{0,59}$/u.test(first.textContent.trim())||
         !abilityText(text,/^n['’]utilise pas de dé\.?$/i)||rawProtected?.has(text))return;
      const end=profileNext(text);
      if(!abilityText(end,/^\[\/i\]\[\/i\]$/i)||rawProtected?.has(end))return;
      const box=profileNext(end);
      if(!profileCode(box)||displayHidden(box.lastElementChild)||!box.lastElementChild.textContent.trim()||
         !/^code\b/i.test(box.firstElementChild.textContent.trim())||
         Array.from(box.querySelectorAll('code')).some(displayHidden))return;
      const peers=Array.from(label.parentElement.children);
      if(!peers.some(divider=>opposition(divider)&&simpleRule(divider)&&visibleMarker(divider,root)&&
         (versus(divider.textContent)||is(divider,'div.bestiaire-séparation')&&!divider.childNodes.length)&&
         peers.some(n=>originals.has(n)&&n.compareDocumentPosition(divider)&4)&&
         peers.some(n=>is(n,vital)&&divider.compareDocumentPosition(n)&4&&n.compareDocumentPosition(label)&4)))return;
      return {label,last:text,rows:[{parts:[first,text],note:true}],partial:true};
    }
    if(first.nodeType!==3||rawProtected?.has(first)||first.previousSibling!==label||first.nextSibling&&!line(first.nextSibling))return;
    const value=first.data.trim().replace(/^:\s*/,'');
    const next=step(first);
    if(/^(?:non\.?|\/\/)$/i.test(value)){
      const initiative=abilityText(next,/^[^:\n]{1,125}\b(?:démarre le combat|encha[iî]ne),? étant (?:le|la) plus rapide\.$/i)&&
        !step(next)&&range(first,next).filter(line).length>1;
      if(initiative||archivedAbilityEnd(next))return {last:first,none:true};
    }
    if(/^vitesse\s*:\s*attaque deux fois sur [\p{L} ,’'-]{1,80}\.?$/iu.test(value)&&archivedAbilityEnd(next))
      return {label,last:first,rows:[{text:value,unknown:true}]};
    if(/^utilise les partitions magiques\.?$/i.test(value)){
      const heading=detailBlock(next);
      if(heading&&/^(?:liste des )?partitions magiques$/i.test(trim(heading.textContent))&&archivedAbilityEnd(step(next)))
        return {label,last:next,rows:[{parts:[value,next],note:true}]};
    }
    if(/^le corrompu gagne \d{1,3}% de vitalité par tour\. en contrepartie, il perd \d{1,3}% de vitesse\/tour\.$/i.test(value)&&
       abilityText(next,/^vitesse macabre\s*:\s*\S[^\n]{1,400}$/i)&&(!next.nextSibling||line(next.nextSibling))&&archivedAbilityEnd(step(next)))
      return {label,last:next,rows:[{text:value,note:true},{parts:[next],unknown:true}]};
  }
  const oldEquipment=/^(?:\([\p{L}0-9 ’'-]{1,72}\)|\[panoplie\])\s*:/iu;
  function markedOldPowers(label,first){
    const bullet=n=>(abilityText(n,/^:?\s*[×*]$/u)||abilityText(n,/^:?\s*x$/u)&&
      plainEmphasis(n.nextSibling)&&abilityText(n.nextSibling.nextSibling,oldEquipment))&&!rawProtected?.has(n);
    const text=nodes=>nodes.map(n=>n.textContent).join('').trim();
    const crossed=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
      is(n.firstChild,strike)&&!n.firstChild.attributes.length;
    function simple(n){
      if(n.nodeType===3)return !n.data.includes('\n')&&!rawProtected?.has(n);
      if(rawProtected?.has(n))return false;
      if(suitImage(n)&&n.classList.length===1&&/^https:\/\//i.test(n.getAttribute('src')||''))return true;
      if(is(n,'span.poison')&&n.attributes.length===1&&!n.children.length&&/^\d{1,8}$/.test(n.textContent))return true;
      if(is(n,'font[color]')&&n.attributes.length===1&&/^\d{1,8}$/.test(n.textContent)&&!n.children.length&&
         /^(?:red|green|#[0-9a-f]{6})$/i.test(n.getAttribute('color')))return true;
      return is(n,'strong,b,span,i,em,s,strike,del')&&!n.attributes.length&&n.textContent.trim()&&
        Array.from(n.querySelectorAll('*')).every(e=>is(e,'strong,b,span,i,em,s,strike,del')&&!e.attributes.length);
    }
    function run(start){
      const parts=[];
      for(let n=start;n&&!line(n)&&!is(n,'dl');n=n.nextSibling){
        if(!simple(n)||parts.length>=32)return;
        parts.push(n);
      }
      if(parts.length&&text(parts).length<=1800)return parts;
    }
    function continuation(parts,patterns){
      for(const pattern of patterns){
        const br=parts.at(-1).nextSibling;
        if(!line(br)||br.attributes.length)return false;
        const lineParts=run(br.nextSibling);
        if(!lineParts||!pattern.test(suitLine(lineParts)))return false;
        parts.push(br,...lineParts);
      }
      return true;
    }
    const rows=[],marked=!plainEmphasis(first);
    let cursor=first,last,source=false;
    while(rows.length<60){
      if(marked&&crossed(cursor)){
        const bar=cursor.firstChild;
        const tag=cursor.nextSibling;
        const used=abilityText(tag,/^\[utilisée?\]$/iu)&&!rawProtected?.has(tag)&&line(tag.nextSibling);
        if(!bullet(bar.firstChild)||bar.childNodes.length!==3||bar.children.length!==1||!oldDescription(bar.children[0],bar.lastChild)||
           bar.children[0].children.length||!used&&!line(tag)||!simple(cursor))return;
        rows.push(used?{parts:[cursor,tag],used:true}:{parts:[cursor],unknown:true});
        last=used?tag:cursor;cursor=step(last);continue;
      }
      if(marked?!bullet(cursor):!plainEmphasis(cursor))break;
      const head=marked?cursor.nextSibling:cursor;
      if(legacyPlainItem(head)&&head.childNodes.length===2&&oldDescription(head.firstChild,head.lastChild)&&
         !head.firstChild.children.length&&(!head.nextSibling||line(head.nextSibling))){
        rows.push({native:head});last=head;cursor=step(last);continue;
      }
      const full=crossed(head),title=full?head.firstChild.firstChild:head;
      if(!is(title,'em,i')||title.attributes.length||!title.textContent.trim()||title.textContent.length>180)return;
      const parts=run(head);
      if(!parts)return;
      const content=text(parts),rest=content.slice(title.textContent.trim().length).trim();
      const whole=title.childNodes.length===1&&crossed(title.firstChild)&&/^(?:\[appliquée?\]|\{(?:appliquée?|dissipée?)\})$/iu.test(rest);
      const colon=/:\s*$/.test(title.textContent),origin=oldEquipment.test(rest);
      if(!whole&&(title.children.length||!colon&&!rest.startsWith(':')&&!origin))return;
      if(origin)source=true;
      const body=rest.replace(oldEquipment,'').replace(/^:\s*/,'').trim();
      if(!body&&!whole){
        const next=step(parts.at(-1)),heading=detailBlock(next);
        if(heading&&/^(?:spoiler|effet)$/i.test(trim(heading.textContent))){
          parts.push(...range(parts.at(-1).nextSibling,next));
        }else if(!continuation(parts,[/^-?\s*[♠♥♦♣]\s*:\s*\S.+$/u]))return;
        if(abilityText(step(parts.at(-1)),/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i)&&
           !continuation(parts,[/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i]))return;
      }else if(/^tour 1\s*:\s*invoque\b/i.test(body)&&/deck d['’]invocation/i.test(title.textContent)){
        if(!continuation(parts,[2,3,4].map(i=>new RegExp('^Tour '+i+' *: *invoque .+$','i')).concat(
          /^\d{1,2} [\p{L} -]{1,36} maximum en même temps\.(?: Les invocations disparaissent si l['’]Arlequin est K\.O\.\)?)?$/iu)))return;
      }else if(/enlèvent\s*:\s*$/i.test(body)){
        if(!continuation(parts,['vitalité','vitesse','dégâts'].map(k=>new RegExp('^- *[0-9]{1,8}/tour en '+k+' [(]max [0-9]{1,8}[)][.]$','i'))
          .concat(/^De plus les effets des potions .{1,140}\.$/i)))return;
      }
      const following=step(parts.at(-1)),heading=detailBlock(following);
      if(marked&&/\bpartitions?\b/i.test(body)&&heading&&/^partitions?\s*:?$/i.test(heading.textContent.trim())){
        parts.push(...range(parts.at(-1).nextSibling,following));
      }
      const suffix=/^\.?\s*(?:\[appliquée?\]|\{(?:appliquée?|utilisée?|bloquée?)\})$/i;
      const prefix=head.nextSibling;
      const struck=whole||full&&suffix.test(text(parts.slice(1)))||
        (abilityText(prefix,colon?/^$/:/^:$/)||origin&&abilityText(prefix,oldEquipment)&&/:\s*$/.test(prefix.data))&&
        crossed(prefix.nextSibling)&&suffix.test(text(parts.slice(3)));
      const flags=legacyStateFlags(content);
      if(struck&&/\{bloquée?\}$/i.test(content))rows.push({parts,blocked:true});
      else if(struck&&/(?:\[appliquée?\]|\{(?:appliquée?|utilisée?)\})$/i.test(content))rows.push({parts,used:true});
      else rows.push({parts,...flags});
      last=parts.at(-1);cursor=step(last);
      if(last===following&&heading&&abilityText(cursor,/^\[break\]\s*\*$/i)){
        const name=cursor.nextSibling,desc=name?.nextSibling;
        if(!plainEmphasis(name)||!oldDescription(name,desc)||!abilityText(desc,/^:\s*[^\[\]\n]{1,600}\[\/break\]$/iu)||
           !line(desc.nextSibling)||![cursor,name,desc].every(simple)||rows.length>=60)return;
        rows.push({parts:[cursor,name,desc],unknown:true});
        last=desc;cursor=step(last);
      }
    }
    if(!marked&&!is(cursor,'span,div.combat-vaincu')&&!(source&&rows.length>=2))return;
    if(rows.length&&endOfOldPowers(cursor))return {label,last,rows};
  }
  function spanAbilities(label,box){
    if(!is(box,'span')||box.attributes.length||!abilityHeading(label)||!combatDetail(label)||
       !line(box.previousSibling)||!endOfOldPowers(step(box))||unsafe([box])||
       box.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,ul,ol,blockquote,code,pre,q'))return;
    const loose=[];
    for(const n of box.childNodes){
      if(neutralBreak(n)||is(n,'strike')&&!n.attributes.length&&!n.childNodes.length)continue;
      if(!is(n,liSelector)||n.attributes.length!==1||displayHidden(n)||n.querySelector('li')||
         !Array.from(n.querySelectorAll('dl')).every(roundSpoiler))return;
      const title=is(n.firstChild,'strike')?n.firstChild.firstChild:n.firstChild;
      if(!simpleTitle(title)||displayHidden(title)||!description(title.nextSibling))return;
      loose.push(n);
    }
    if(loose.length)return {label,last:box,listWrapper:box,loose};
  }
  function exposedContent(container,selector){
    return Array.from(container.querySelectorAll(selector)).filter(n=>!n.closest(reservedZones));
  }
  function adjacentAbilities(label,last,formatted=false){
    const following=[],first=step(last);
    const same=n=>is(n,header)&&trim(n.textContent)===trim(label.textContent);
    if((!is(first,'ul,ol,dl.codebox.spoiler,'+liSelector)&&!same(first))||!combatDetail(label))return {};
    const native=n=>is(n,liSelector)&&!displayHidden(n)&&!n.matches(reservedZones)&&!unsafe([n])&&n.textContent.trim()&&
      !n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,'+reservedZones);
    const plain=n=>is(n,'ul')&&!n.attributes.length&&n.children.length&&
      Array.from(n.childNodes).every(v=>is(v,'br')||v.nodeType===3&&!v.data.trim()||native(v))&&!unsafe([n]);
    let cursor=first,repeated=false;
    if(is(last,liSelector)&&blockedSummon(first))return {following:[first],last:first};
    if(formatted||plain(last)||native(last)){
      while(following.length<60){
        const duplicate=same(cursor)&&combatDetail(cursor);
        const next=duplicate?step(cursor):cursor;
        if(!plain(next)&&!native(next))break;
        if(duplicate)repeated=true;
        following.push(next);
        cursor=step(next);
      }
    }
    if(same(cursor)&&!displayHidden(cursor))cursor=step(cursor);
    for(let i=0;i<8&&is(cursor,'dl.codebox.spoiler');i++)cursor=step(cursor);
    const partial=cursor?.nodeType===1&&!displayHidden(cursor)&&(is(cursor,liSelector)||
      is(cursor,'ul,ol')&&Array.from(cursor.children).some(n=>is(n,liSelector)&&!displayHidden(n)));
    return following.length?{following,last:following.at(-1),partial,repeated}:{partial};
  }
  function wrappedAmounts(list){
    const amounts=exposedContent(list,'.vitalité,.vitesse,.dégâts');
    if(amounts.length===2){
      const [damage,speed]=amounts,item=damage.parentElement,join=damage.nextSibling;
      return is(item,liSelector)&&item.parentElement===list&&!displayHidden(item)&&
        is(item.firstElementChild,'em')&&trim(item.firstElementChild.textContent)==='seigneur et maître'&&
        item.children.length===3&&is(damage,'span.dégâts')&&is(speed,'span.vitesse')&&
        [damage,speed].every(n=>!n.children.length&&n.attributes.length===1&&!displayHidden(n)&&/^\d{1,6}$/.test(n.textContent))&&
        damage.previousSibling?.nodeType===3&&/\bgagne\s*$/i.test(damage.previousSibling.data)&&
        join?.nodeType===3&&join.nextSibling===speed&&/^\s*dégâts\/tour et\s*$/i.test(join.data)&&
        speed.nextSibling?.nodeType===3&&/^\s*vitesse\/tour\b/i.test(speed.nextSibling.data);
    }
    if(amounts.length%3)return false;
    const pipe=n=>n?.nodeType===3&&/^\s*\|\s*$/.test(n.data);
    for(let i=0;i<amounts.length;i+=3){
      const [hp,speed,damage]=amounts.slice(i,i+3);
      if(!is(hp.parentElement,liSelector)||displayHidden(hp.parentElement)||
         ![hp,speed,damage].every((n,j)=>is(n,'span')&&n.className===['vitalité','vitesse','dégâts'][j]&&
           n.attributes.length===1&&!n.children.length&&/^\s*\d{1,8}\s*$/.test(n.textContent))||
         hp.previousSibling?.nodeType!==3||!/\(\s*$/.test(hp.previousSibling.data)||
         !pipe(hp.nextSibling)||hp.nextSibling.nextSibling!==speed||
         !pipe(speed.nextSibling)||speed.nextSibling.nextSibling!==damage||
         damage.nextSibling?.nodeType!==3||!/^\s*\)/.test(damage.nextSibling.data))return false;
    }
    return true;
  }
  function readAbilityList(label,first,title,{combat,ambiguousHeading,wrapped}){
    const items=Array.from(first.querySelectorAll('li')).filter(el=>{
      let parent=el.parentElement;
      while(parent!==first){
        if(!is(parent,'span,em,i,b,s,strike,del')||parent.attributes.length)return false;
        parent=parent.parentElement;
      }
      return true;
    });
    const hasMedia=first.querySelector('img,svg,video,audio,a,button,object,iframe,[role],[title],[aria-label],[style],i[class]');
    const none=!hasMedia&&(!first.textContent.trim() || (items.length===1&&marker(first.textContent)));
    if(!none && (!items.length||(!items.some(el=>el.matches(liSelector))&&title!=='bonus'&&!items.every(el=>!el.attributes.length&&el.textContent.trim()&&!el.querySelector('ul,ol,li,blockquote,q,code,pre,.spoiler,.bestiaire-champ,.vitalité,.vitesse,.dégâts')))))return;
    if(exposedContent(first,'.combat-séparation,.bestiaire-séparation,.titre2,.titrerace').length||
       exposedContent(first,vital).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v))return;
    if(wrapped){
      if(exposedContent(first,'.bestiaire-champ,.titre').length||!wrappedAmounts(first))return;
    }else if([vital,fast,'strong.dégâts,span.dégâts'].every(q=>exposedContent(first,q).some(v=>/\d/.test(v.textContent)))){
      if(!combat||title!=='capacités spéciales'||first.attributes.length||
         first.querySelector('.bestiaire-champ,.titre,ul,ol,'+reservedZones)||
         !Array.from(first.childNodes).every(n=>neutralBreak(n)||is(n,liSelector))||
         !wrappedAmounts(first))return;
    }
    const continuation=combat&&!none&&title!=='bonus'?adjacentAbilities(label,first):{};
    return {label,last:first,none,list:first,ambiguousHeading,...continuation};
  }
  function wrappedAbilities(box,prior){
    const heading=box.firstElementChild,root=box.closest('.postbody');
    if(!is(heading,header)||!/^(?:capacités? spéciales?|capacités spéciales et malus)$/.test(trim(heading.textContent))||
       !combatDetail(heading)||!visibleMarker(heading,root))return {last:prior,none:true};
    const partial={last:prior,none:true,partial:true};
    const list=step(heading);
    if(abilityText(list,/^:\s*\/$/)&&!unsafe([box])){
      const reward=step(list),title=reward?.firstChild;
      if(is(reward,'li')&&!reward.attributes.length&&reward.childNodes.length===2&&!step(reward)&&
         is(title,'u')&&!title.attributes.length&&!title.children.length&&/^butin\s*\?$/i.test(title.textContent.trim())&&
         reward.lastChild.nodeType===3&&/^\s*x\d+\s+\S/.test(reward.lastChild.data)&&visibleMarker(reward,root))
        return {last:prior,none:true};
    }
    if(!is(list,'ul,ol')||list.attributes.length||unsafe([box])||
       !range(box.firstChild,heading).every(n=>n===heading||line(n)||blank(n)))return partial;
    if(trim(heading.textContent)==='capacités spéciales et malus'&&
       (!list.querySelector(liSelector)||!Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector))))return partial;
    const field=step(list);
    let appendix;
    if(field&&is(field,header)&&trim(field.textContent)==='malus'){
      const value=step(field);
      if(field.className!=='bestiaire-champ'||!combatDetail(field)||!is(value,'ul')||value.attributes.length||step(value)||
         !abilityText(field.nextSibling,/^:$/)||field.nextSibling.nextSibling!==value||unsafe([value])||
         !value.querySelector(liSelector)||!Array.from(value.childNodes).every(n=>neutralBreak(n)||
          is(n,liSelector)&&n.attributes.length===1&&!displayHidden(n)&&n.textContent.trim()&&
          !n.querySelector('ul,ol,li,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,'+reservedZones)))return partial;
      appendix=range(field,value);
    }else if(field){
      const value=step(field);
      if(!is(field,header)||field.className!=='bestiaire-champ'||trim(field.textContent)!=='capture'||
         field.children.length||field.attributes.length!==1||!is(value,'span')||value.className!=='capture'||
         value.attributes.length!==1||value.children.length||!value.textContent.trim()||
         !visibleMarker(field,root)||!visibleMarker(value,root)||step(value)||
         !range(list,field).some(line)||!/^\s*:\s*$/.test(range(field,value).slice(1,-1).map(n=>n.textContent).join('')))return partial;
      appendix=range(field,value);
    }
    const tail=readAbilityList(heading,list,trim(heading.textContent),{wrapped:true});
    if(!tail||tail.none&&appendix)return partial;
    return {...tail,last:box,listWrapper:box,appendix};
  }
  function pointBeforeCode(label,point){
    if(!is(label,'span')||label.className!=='bestiaire-champ'||key(label.textContent)!=='capacités spéciales'||
       label.closest('li,ul,ol')||point.previousSibling!==label||!abilityText(point,/^:\s*\.$/)||
       rawProtected?.has(point)||publishedBefore2024(label.closest('.postbody')))return false;
    const box=profileNext(point);
    if(!profileCode(box)||box.children.length!==2||box.querySelector('blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content'))return false;
    const [title,body]=box.children,copy=body.firstElementChild;
    return /^code(?:\s*:|$)/i.test(title.textContent.trim())&&!displayHidden(title)&&readableChildren(title)&&
      body.children.length===1&&is(copy,'code,div.cont_code')&&!displayHidden(copy)&&readableChildren(copy)&&
      copy.textContent.trim()!=='';
  }
  function abilities(label,prior,combat=false){
    if(combat&&is(label,'div.sans_br')&&label.attributes.length===1)return wrappedAbilities(label,prior);
    if(combat&&captureOutcome(label,prior))return {last:prior,none:true};
    if(is(label,header)&&/^butins?\s*[?:]?$/i.test(label.textContent.trim()))return {last:prior,none:true};
    const direct=(is(label,liSelector)||legacyPlainItem(label))&&range(prior,label).some(line);
    if(!direct&&!is(label,header)){
      if(untitledList(label)){
        const title=label.ownerDocument.createElement('span');
        title.className='bestiaire-champ';title.textContent='Capacités spéciales';
        return {label:title,last:label,list:label};
      }
      if(is(label,'ul')&&!label.attributes.length&&label.children.length&&
         Array.from(label.childNodes).every(n=>blank(n)||line(n)||(is(n,'li')&&
           simpleTitle(n.firstChild)&&description(n.firstChild.nextSibling)))&&
         !label.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')){
        return {last:label,list:label,implicit:true};
      }
      if(is(label,'ul,ol,li')||stat(label))return;
      return {last:prior,none:true};
    }
    if(preparedAbilityRows.has(label))return preparedAbilityRows.get(label);
    let first=direct?label:step(label);
    if(!direct&&combat&&is(label,header)&&/^capacités? spéciales?$/.test(trim(label.textContent))&&is(first,"div[style]")&&inlineRule(first)&&versus(first.textContent)&&simpleRule(first)&&line(first.previousSibling)&&combatDetail(label))return {last:first.previousSibling,none:true};
    if(direct){
      label=first.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    }
    let title=trim(label.textContent),ambiguousHeading=false;
    if(title==='capacités spéciales bloquée'&&exactTurn(label.closest('.postbody'),'titreBloque',true)){
      title='capacités spéciales';ambiguousHeading=true;
    }
    if(!/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(title))return;
    const empty=n=>is(n,'span,s,strike,del,em,i,b')&&!n.textContent.trim()&&
      Array.from(n.querySelectorAll('*')).every(v=>is(v,'span,s,strike,del,em,i,b')&&!v.attributes.length)&&!n.attributes.length;
    while(empty(first))first=step(first);
    let preface=null;
    if(!direct&&combat&&title==='capacités spéciales'&&first?.nodeType===3){
      const effect=effectsAfterSlash(label,first);
      if(effect)return effect;
    }
    if(!direct&&first?.nodeType===3&&/^\s*:\s*À chaque tour, une capacité différente s'active dans l'ordre suivant\s*:\s*$/i.test(first.data)&&
       is(step(first),liSelector)){preface=first;first=step(first)}
    let duplicates=0;
    while(!direct&&is(first,header)&&trim(first.textContent)===title&&!first.children.length&&
          first.attributes.length===1&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)||is(n,header))){
      duplicates++;first=step(first);
    }
    if(duplicates&&(!first||!is(first,'ul,ol,li')&&!marker(first.textContent)))return;
    if(duplicates)duplicateLabels.set(label,duplicates);
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&bareName(first)&&stat(step(first))==='vitalité'&&
       legacyTriplet(step(first))&&combatDetail(label)&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)))
      return {last:first.previousSibling,none:true};
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&(!first.nextSibling||line(first.nextSibling))){
      const value=first.data.trim().replace(/^:\s*/,'');
      const merc=/^\/?\s*\(?n['’]utilise pas de dé\)?[.]?$/i.test(value);
      const ice=/^Disparaît si l['’]Abyssal est K\.?O\.?[.]?$/i.test(value);
      const remark=/^aime (?:les? |la |l[’']|des |un[e]? )[\p{L} ’'-]{2,100}[.]$/iu.test(value)&&archivedAbilityEnd(step(first));
      if((merc||ice||remark)&&combatDetail(label))return {label,last:first,rows:[{text:value,note:true}],none:false};
    }
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&
       (!first.nextSibling||line(first.nextSibling))){
      const val=first.data.trim().replace(/^:\s*/,'');
      const next=step(first);
      if(val==='.'&&combatDetail(label)&&pointBeforeCode(label,first))return {last:prior,none:true};
      if((val==='.'||val==='/['||val==='/.')&&combatDetail(label)&&(!next||boundary(next)||is(next,'.clear')||bareName(next)&&stat(step(next))==='vitalité'))
        return {last:first,none:true};
      if(/^Utilise le dé Thérianthrope[.]?$/i.test(val)&&is(next,header)&&combatDetail(label)&&
         !next.children.length&&trim(next.textContent)==='spécialisation'&&active(next)){
        const t=next.nextSibling;
        if(t?.nodeType===3&&/^\s*:\s*Maîtrise parfaite\s*:\s*\S/i.test(t.data)&&line(t.nextSibling))
          return {label,last:t,rows:[{text:val,note:true},{parts:[next.cloneNode(true),t.cloneNode(true)],unknown:true}],none:false};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&combatDetail(label)&&is(next,'li')&&!next.children.length&&
         /^vitesse\s*:\s*joue en premier[.]?$/i.test(next.textContent.trim())&&line(next.previousSibling)&&
         line(next.nextSibling)&&visibleMarker(next,label.closest('.postbody'))&&
         is(step(next),'div.combat-séparation')&&versus(step(next).textContent)&&simpleRule(step(next))){
        const used=next.attributes.length===2&&next.getAttribute('capacité_spéciale')===''&&next.getAttribute('utilisée')==='';
        if(!next.attributes.length||used)return {label,last:next,rows:[
          {text:val,note:true},{text:next.textContent.trim(),used,unknown:!used}
        ]};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&combatDetail(label)&&next?.nodeType===3&&
         /^Vitesse\s*:\s*attaque deux fois sur [^<>\n]{1,70}[.]?$/i.test(next.data.trim())&&(!next.nextSibling||line(next.nextSibling)))
        return {label,last:next,rows:[{text:val,note:true},{text:next.data.trim(),unknown:true}],none:false};
    }
    if(!first)return {last:label.nextSibling&&blank(label.nextSibling)?label.nextSibling:label,none:true};
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&is(first,'strong.entomothrope')&&first.attributes.length===1&&!first.children.length&&
       /^entomothrope$/i.test(first.textContent.trim())&&combatDetail(label)&&active(first)&&!concealed(first,label.closest('.postbody'))&&
       line(first.nextSibling)&&is(step(first),liSelector)){
      const item=step(first);
      if(concealed(item,label.closest('.postbody'))||unsafe([item]))return;
      const a=abilities(item,first);
      if(a&&!a.partial&&!a.none)return {...a,label,preface:first};
    }
    if(is(first,'div.combat-séparation,div.titre2,div.bestiaire-séparation')&&simpleRule(first)&&
       (versus(first.textContent)||!first.textContent.trim())&&range(label,first).some(line))
      return {last:first.previousSibling,none:true,emptyBefore:first};
    if(!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       is(first,'i,em,span,s,strike,del')&&/^ralliement$/i.test(first.textContent.trim())&&newFormatAllowed(first)&&
       (!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling))){
      const chain=[first,...first.querySelectorAll('*')];
      const safe=chain.length<=5&&chain.every(n=>is(n,'i,em,span,s,strike,del')&&
        (!n.attributes.length||n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||''))&&n.children.length<=1);
      if(safe&&!unsafe([first])){
        const used=chain.some(n=>is(n,strike)||/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||''));
        return {label,last:first,rows:[{parts:[first],imblocable:true,used}]};
      }
    }
    if(combat&&!direct&&plainEmphasis(first)&&abilityHeading(label)){
      const italic=italicArchiveRows(label,first);
      if(italic)return italic;
    }
    if(combat&&!direct&&star(first)&&(exactTurn(label.closest('.postbody'),'gnomesFjords',true)||
       exactTurn(label.closest('.postbody'),'mirageTexte',true))){
      const rows=archiveExplicitRows(label,first,title,true);
      if(rows)return rows;
    }
    if(combat&&!direct&&/^capacités? spéciales?$/.test(title)){
      const answer=spanAbilities(label,first)||archiveAnswer(label,first);
      if(answer)return answer;
    }
    const written=archiveTextRows(label,first,title);
    if(written)return written;
    const old=oldList(label,first,title);
    if(old){
      if(combat&&title!=='bonus'&&old.rows&&!old.list&&!old.rows.some(r=>r.source))
        return {...old,...adjacentAbilities(label,old.last,true)};
      return old;
    }
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       (abilityText(first,/^:?\s*×$/u)||plainEmphasis(first)&&abilityText(first.nextSibling,oldEquipment))&&combatDetail(label)){
      const equipped=markedOldPowers(label,first);
      if(equipped)return equipped;
    }
    const mixed=archiveMixedRows(label,first,title,abilities);
    if(mixed)return mixed;
    const explicitArchive=archiveExplicitRows(label,first,title)||archiveExplicitRows(label,first,title,true);
    if(explicitArchive){
      if(combat&&!direct&&star(first)&&plainEmphasis(first.nextSibling)&&/^lame\s/i.test(trim(first.nextSibling.textContent))&&
         /Tarot Toro\s*:\s*[♠♥♦♣]\s*:/iu.test(explicitArchive.list?.textContent)&&combatDetail(label))
        return markedOldPowers(label,first)||explicitArchive;
      return explicitArchive;
    }
    const spoilerArchive=archiveSpoilerRows(label,first,title);
    if(spoilerArchive)return spoilerArchive;
    if(combat&&!direct&&(first?.nodeType===3||plainEmphasis(first)||is(first,'span')&&is(first.firstChild,strike))&&combatDetail(label)){
      if(first.nodeType===3&&abilityHeading(label)){
        const grouped=repeatedArchiveRows(label,first)||starredArchiveRows(label,first);
        if(grouped)return grouped;
      }
      if(/^capacités?(?: spéciales?)?$/.test(title)){
        const legacy=oldPowerNote(label,first)||markedOldPowers(label,first);
        if(legacy)return legacy;
      }
    }
    if(legacyTag(first))
      return {last:prior,none:true,partial:true};
    if(first?.nodeType===3&&marker(first.data)&&(!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling)))
      return {last:first,none:true};
    if(is(first,'em,i,b,span')&&!first.attributes.length&&!first.children.length&&
       (!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling))&&marker(first.textContent))
      return {last:first,none:true};
    if(is(first,'em,i')&&!first.attributes.length&&!first.children.length&&
       /^\s*(?:aucune?(?: capacité(?: spéciale)?)?|néant|\.{2,}|…|\/)\s*[(\[]/iu.test(first.textContent))
      return {last:prior,none:true,partial:true};
    if(is(first,'li')&&first.attributes.length===1&&/^[“”"']capacité_spéciale[“”"']$/u.test(first.className)&&
       marker(first.textContent)&&Array.from(first.querySelectorAll('*')).every(n=>is(n,'em,i,b,span,br')&&!n.attributes.length)&&
       !unsafe([first]))return {last:first,none:true};
    if(is(first,'div.sans_br')&&first.attributes.length===1&&newFormatAllowed(first)&&
       /^capacités?(?: spéciales?)?$/.test(title)){
      const list=Array.from(first.children).filter(n=>is(n,'ul,ol'));
      if(list.length===1&&Array.from(first.childNodes).every(n=>n===list[0]||line(n)||blank(n))&&
         !list[0].attributes.length&&Array.from(list[0].childNodes).every(n=>is(n,'li')||line(n)||blank(n))&&
         list[0].children.length&&Array.from(list[0].querySelectorAll('li')).every(n=>!n.querySelector('li,ul,ol,dl,div,blockquote,q,code,pre,.titre,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.spoiler,.blur,[hidden],[inert]')&&
           !unsafe([n])&&(is(n,liSelector)||!n.attributes.length))){
        return {label,last:first,list:list[0],listWrapper:first,unclassifiedItems:true,none:false};
      }
    }
    if(is(first,'ul,ol'))return readAbilityList(label,first,title,{combat,ambiguousHeading});
    if(is(first,liSelector)||legacyPlainItem(first)){
      const simple=n=>is(n,liSelector)||legacyPlainItem(n);
      let last=first;
      const blockedActor=n=>is(n,'li.bloquée')&&bareName(n.firstElementChild)&&
        is(step(n.firstElementChild),vital)&&n.querySelector(fast)&&n.querySelector('.dégâts');
      if(blockedActor(first))return {last:prior,none:true,partial:true};
      while(simple(step(last))&&!blockedActor(step(last)))last=step(last);
      const loose=range(first,last);
      if(loose.some(n=>n.nodeType===1&&(exposedContent(n,'.combat-séparation,.bestiaire-séparation,.titre2,.titrerace').length||
         exposedContent(n,vital).length&&exposedContent(n,fast).length)))return;
      if(direct&&loose.some(n=>is(n,liSelector)&&(!n.textContent.trim()||
         exposedContent(n,'.bestiaire-champ,.vitalité,.vitesse,.dégâts,li,.titre').length)))return;
      const end=step(last);
      if(is(end,'em,i')&&!end.attributes.length&&end.querySelector(liSelector)&&
         Array.from(end.childNodes).every(n=>is(n,liSelector)||line(n)||blank(n))&&
         !end.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation,.titre2,.titrerace')){
        loose.push(...range(last.nextSibling,end));last=end;
      }
      const continuation=combat&&!direct&&title!=='bonus'?adjacentAbilities(label,last):{};
      return {label,last,loose,none:false,preface,...continuation};
    }
    if((first?.nodeType===3 && first.data.trim() && !marker(first.data))||
       (is(first,'i,em')&&/^\s*[-–—]\s*\S/.test(first.textContent)&&!first.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation')))
      return {last:prior,none:true,partial:true};
  }
  function legacyAbilityStart(n){
    const crossedItem=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&n.firstChild.children.length===1&&is(n.firstChild.firstElementChild,liSelector)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,ul,ol')&&!unsafe([n]);
    return crossedItem||n?.nodeType===3&&(/^\s*\*\s*$/.test(n.data)||/^\s*:\s*\S/.test(n.data))||
      is(n,'em,i')&&!n.attributes.length&&oldDescription(n,n.nextSibling)||
      is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,li,ul,ol')&&
      !!n.firstChild.querySelector('i,em');
  }
  function crossedZero(item,hp){
    const bar=hp.parentElement,shell=bar?.parentElement,name=bar?.firstChild;
    return is(hp,vital)&&hp.attributes.length===1&&!hp.children.length&&hp.textContent.trim()==='0'&&
      is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&
      item.lastChild===shell&&line(shell.previousSibling)&&is(name,'strong.bestiaire-nom')&&name.attributes.length===1&&
      !name.children.length&&!!name.textContent.trim()&&name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&
      name.nextSibling.nextSibling===hp&&!step(hp)&&bar.children.length===2&&!displayHidden(hp);
  }
  function nativeContinuation(item,malformed=false){
    if(!malformed&&!is(item,liSelector)||item.attributes.length!==1||!item.textContent.trim()||
       displayHidden(item)||unsafe([item])||item.matches(reservedZones))return false;
    const forbidden=reservedZones+',.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.bestiaire-champ,'+
      '.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,.equipe,ul,ol,li,[hidden],[inert],[aria-hidden="true"]';
    for(const node of item.querySelectorAll(forbidden))if(!node.closest('dl.codebox.spoiler')&&!crossedZero(item,node))return false;
    return is(item.firstElementChild,'em,i')&&!displayHidden(item.firstElementChild)&&
      !!item.firstElementChild.textContent.trim();
  }
  function continuationList(list){
    return is(list,'ul')&&!list.attributes.length&&list.children.length<=100&&
      Array.from(list.childNodes).every(n=>blank(n)||line(n)&&!n.attributes.length||nativeContinuation(n))&&
      list.querySelector(':scope > li');
  }
  function detailBlock(spoiler){
    if(!is(spoiler,'dl.codebox.spoiler')||spoiler.classList.length!==2||spoiler.attributes.length!==1||
       displayHidden(spoiler)||unsafe([spoiler])||spoiler.children.length!==2)return false;
    const title=spoiler.firstElementChild,body=spoiler.lastElementChild;
    if(!is(title,'dt.spoiler_title')||displayHidden(title)||!is(body,'dd')||body.children.length!==1||
       !is(body.firstElementChild,'div.spoiler_content')||!readableChildren(title)||
       spoiler.querySelector('blockquote,q,pre,code,li,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation'))return false;
    return title;
  }
  function abilityBreak(node){
    if(abilityText(node,/^(?:<|\(malus de terrain réduit à [-−]\d{1,3}%\))$/i)||
       is(node,'font[color]')&&node.attributes.length===1&&!node.children.length&&/^\(volée?\)$/i.test(node.textContent.trim()))
      return {annotation:[node],after:node};
    if(is(node,'li')&&node.attributes.length===1&&/^class["']capacité_spéciale["']$/i.test(node.attributes[0].name)&&
       !node.attributes[0].value&&oldDescription(node.firstChild,node.firstChild?.nextSibling)&&nativeContinuation(node,true))
      return {orphan:node,after:node};
  }
  function abilityRun(first){
    const result=[],accept=is(first,'ul')?continuationList:nativeContinuation;
    for(let n=first;result.length<100&&accept(n);n=step(n))result.push(n);
    return result;
  }
  function italicPrefix(root,group){
    let n=step(group.at(-1));
    while(is(n,'em,i')&&!n.attributes.length){
      n=n.firstChild;
      while(line(n)&&!n.attributes.length||blank(n))n=n.nextSibling;
    }
    if(!nativeContinuation(n))return;
    const inner=n.parentElement,items=abilityRun(n),prefix=range(inner.firstChild,items.at(-1));
    if(prefix.some(v=>line(v)&&v.attributes.length))return;
    saveRepair(root,()=>inner.prepend(...prefix));
    for(const node of prefix)node.remove();
    group.push(...items);
  }
  function addAbilityRun(root,card,state,{base=card,after=base,annotation,caption,detail,orphan}){
    const next=step(after),group=abilityRun(next);
    if(!group.length){
      if(is(next,liSelector)||is(next,'ul')&&next.querySelector(liSelector))card.dataset.partial='1';
      return;
    }
    const end=group.at(-1),nodes=range(base.nextSibling,end),rest=step(end);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length))return;
    if(base===card)state.nodes.push(...nodes);
    else{
      const anchor=root.ownerDocument.createComment('');
      saveRepair(root,()=>anchor.replaceWith(...nodes));
      base.after(anchor);
      if(!is(next,'ul'))italicPrefix(root,group);
    }
    for(const node of nodes)node.remove();
    if(annotation){
      const note=root.ownerDocument.createElement('span');
      note.className='fdc-note';note.append(...annotation);card.append(note);
    }
    if(caption){card.append(caption);delete card.dataset.empty}
    if(detail){card.append(detail);delete card.dataset.partial}
    if(is(next,'ul'))card.append(...group);
    else{
      const extra=root.ownerDocument.createElement('ul');
      if(orphan){decorate(orphan,'data-fdc-legacy-state','unknown');extra.append(orphan)}
      extra.append(...group);card.append(extra);
    }
    if(is(rest,liSelector)||is(rest,'ul')&&rest.querySelector(liSelector))card.dataset.partial='1';
    return base===card&&abilityBreak(rest);
  }
  function finalCrossedPower(root,card,state,list,bar){
    const previous=list.lastElementChild;
    if(!is(bar,strike)||bar.attributes.length||displayHidden(bar)||step(bar)||
       bar.childNodes.length!==2||!line(bar.firstChild)||bar.firstChild.attributes.length||
       !is(previous,'li.capacité_spéciale.utilisée')||previous.childNodes.length!==1||
       !is(previous.firstChild,strike)||displayHidden(previous)||!struckPower(previous))return;
    const item=bar.lastChild;
    if(!nativeContinuation(item)||item.className!=='capacité_spéciale'||!simpleTitle(item.firstChild)||
       item.firstChild.attributes.length||item.childNodes.length!==2||!description(item.lastChild)||
       rawOpening.test(item.textContent)||/\[|\]/.test(item.lastChild.data))return;
    const children=Array.from(item.childNodes),original=Array.from(bar.childNodes);
    const anchor=root.ownerDocument.createComment('');
    saveRepair(root,()=>{
      item.replaceChildren(...children);bar.replaceChildren(...original);anchor.replaceWith(bar);
    });
    bar.replaceWith(anchor);bar.replaceChildren(...children);item.append(bar);
    state.resumedStates=new Map([[item,'unknown']]);
    list.append(item);
    return true;
  }
  function splitRetiredPowers(root,card,state,label){
    if(!card.dataset.empty||!abilityHeading(label)||!visibleMarker(label,root)||
       !retiredHeading(state)?.untitled||!line(label.previousSibling))return;
    const following=n=>{
      if(!line(n?.nextSibling))return;
      let p=n.nextSibling;
      while(neutralBreak(p))p=p.nextSibling;
      return p;
    };
    const effect=node=>{
      if(!description(node)||rawProtected?.has(node)||/[\[\]<>\n]/.test(node.data))return;
      const entry=legacyTextEntry(node.data);
      if(entry?.unknown&&!entry.note)return entry.text;
    };
    const first=label.nextSibling,head=effect(first);
    if(!head||!/^[^:]+:\s*Le (?:propriétaire|porteur|joueur) peut\b.+\bpar (?:combat|tour)\b/i.test(head))return;
    const a=following(first),b=following(a);
    for(const n of [a,b]){
      if(!is(n,'li.capacité_spéciale.utilisée')||n.attributes.length!==1||n.classList.length!==2||
         n.childNodes.length!==1||!description(n.firstChild)||displayHidden(n)||rawOpening.test(n.textContent)||
         !legacyTextEntry(n.textContent)?.imblocable)return;
    }
    const note=following(b),second=following(note);
    if(!abilityText(note,/^Compétences débloquées\s*:\s*(?:\.{2,}|…)$/i)||rawProtected?.has(note)||
       !abilityHeading(second)||trim(second.textContent)!==trim(label.textContent)||!visibleMarker(second,root))return;
    const end=second.nextSibling,tail=effect(end),next=following(end);
    if(!tail||!/^[^:]+:\s*(?:CC|CR|EC)\s*[+−-]\s*\d{1,3}%\.?$/i.test(tail)||
       !is(next,'[data-fdc]')||!originals.has(next)||displayHidden(next))return;
    const nodes=range(card.nextSibling,end);
    if(!nodes.length||unsafe(nodes)||!range(card,label).slice(1,-1).every(neutralBreak))return;
    const doc=root.ownerDocument,plain=text=>{
      const li=doc.createElement('li');li.dataset.fdcLegacyState='unknown';li.textContent=text;return li;
    };
    const before=doc.createElement('ul'),after=doc.createElement('ul'),info=doc.createElement('li');
    state.nodes.push(...nodes);
    for(const n of nodes)n.remove();
    info.dataset.fdcLegacyNote='1';info.append(note);
    before.append(plain(head),a,b,info);after.append(plain(tail));
    card.append(label,before,second,after);delete card.dataset.empty;
    return true;
  }
  const neutralBreak=n=>line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim();
  function firstAfterBreaks(parent){
    let node=parent.firstChild;
    while(neutralBreak(node))node=node.nextSibling;
    return node;
  }
  function resumedEnd(n){
    if(!n||is(n,'[data-fdc]')&&originals.has(n))return true;
    if(abilityText(n,/^\[\/quote\]$/i)&&!step(n)&&!rawProtected?.has(n))return true;
    if(!is(n,'div')||displayHidden(n))return false;
    return is(n,'.combat-séparation,.bestiaire-séparation')&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent))||
      is(n,'[align="center"]')&&n.attributes.length===1&&!n.children.length&&/^[-–—]\s*contre\s*[-–—]$/i.test(n.textContent.trim());
  }
  function plainEmphasis(n){
    return is(n,'i,em')&&!n.attributes.length&&!displayHidden(n);
  }
  function emphasisStart(n){
    for(let i=0;i<5&&plainEmphasis(n)&&!step(n);i++)n=firstAfterBreaks(n);
    return n;
  }
  function actionDetails(item,detail){
    if(!is(detail,'ul')||detail.attributes.length||detail.children.length<2||detail.children.length>12||
       !is(item,'.imblocable')||!/^action de boss\s*:\s*$/i.test(item.textContent.trim())||
       !is(step(detail),'.combat-séparation')||!resumedEnd(step(detail))||!readableChildren(detail))return false;
    return Array.from(detail.childNodes).every(n=>neutralBreak(n)||
      is(n,'li')&&!n.attributes.length&&/^frappe\s+/i.test(n.textContent.trim())&&
      Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,span,strike,s,del,u')&&!el.attributes.length));
  }
  function resumeItalic(root,list,outer){
    const previous=list.lastElementChild;
    if(!plainEmphasis(outer)||!is(previous,liSelector)||previous.childNodes.length!==1||
       !plainEmphasis(previous.firstChild)||!/:\s*\S/.test(previous.textContent)||!nativeContinuation(previous))return;
    for(let i=0;i<4&&outer.childNodes.length===1&&plainEmphasis(outer.firstChild);i++)outer=outer.firstChild;
    const first=firstAfterBreaks(outer);
    if(!line(outer.firstChild)||!nativeContinuation(first))return;
    const group=abilityRun(first),last=group.at(-1),prefix=range(outer.firstChild,last);
    if(!prefix.every(n=>neutralBreak(n)||group.includes(n))||
       group.some(li=>li.querySelector('dl')||!readableChildren(li)))return;
    const end=emphasisStart(step(last));
    if(group.length===1&&actionDetails(first,end)){
      const anchor=root.ownerDocument.createComment('');
      saveRepair(root,()=>anchor.replaceWith(end));
      end.replaceWith(anchor);first.append(end);
    }else if(!resumedEnd(end)||group.some(li=>!/:\s*\S/.test(li.textContent)))return;
    saveRepair(root,()=>outer.prepend(...prefix));
    for(const n of prefix)n.remove();
    list.append(...group);
    return true;
  }
  function retiredHeading(state){
    if(state.nodes.length!==1||!is(state.nodes[0],'span'))return;
    for(const [bar,nodes] of state.saved){
      if(!is(bar,strike)||bar.attributes.length)continue;
      const end=nodes.filter(n=>!neutralBreak(n));
      if(stat(end.at(-1))==='dégâts')return {untitled:true};
      const label=end.at(-2);
      if(abilityHeading(label)&&abilityText(end.at(-1),/^:$/)&&stat(end.at(-3))==='dégâts'&&!displayHidden(label))return {label};
    }
  }
  function emptyBar(n){
    return is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&!n.firstChild.childNodes.length&&!displayHidden(n);
  }
  function struckPower(item,marks){
    const bar=item.firstChild;
    if(!is(bar,strike)||bar.attributes.length||!oldDescription(bar.firstChild,bar.firstChild?.nextSibling)||
       !Array.from(bar.childNodes).slice(2).every(neutralBreak))return false;
    const rest=Array.from(item.childNodes).slice(1).filter(n=>!neutralBreak(n));
    if(marks){
      if(item.className!=='capacité_spéciale'||rest.length>1)return false;
      if(abilityText(rest[0],/^\[bloquée? par le totem\]$/i))marks.push([item,'blocked']);
      else if((!rest.length||emptyBar(rest[0]))&&abilityText(bar.firstChild.nextSibling,/^:\s*inutilisable\.?$/i))
        marks.push([item,'unknown']);
      else return false;
      return true;
    }
    if(!rest.length)return true;
    const [label,text]=rest;
    return rest.length===2&&line(bar.nextSibling)&&is(label,header)&&label.attributes.length===1&&!label.children.length&&
      lootHeading.test(label.textContent)&&abilityText(text,/^:\s*[x×]?\d{1,5}\s+\S/);
  }
  function resumeRetired(card,state,first){
    if(!card.dataset.empty)return;
    const gap=emptyBar(first)&&stat(state.nodes.at(-1))==='dégâts'&&line(first.previousSibling)?first:null;
    if(gap)first=gap.nextSibling;
    if(!is(first,liSelector)||!gap&&!card.dataset.retired&&!card.dataset.ko)return;
    const caption=gap?{untitled:true}:retiredHeading(state);
    if(!caption)return;
    const group=[],marks=gap?[]:null;
    let n=first;
    while(group.length<40&&is(n,liSelector)){
      if(n.attributes.length!==1||n.matches(reservedZones)||unsafe([n])||displayHidden(n)||!readableChildren(n))return;
      if(!struckPower(n,marks)&&!(gap&&group.length&&nativeContinuation(n)&&
         oldDescription(n.firstChild,n.firstChild.nextSibling))&&!(caption.untitled&&!gap&&n===first&&nativeContinuation(n)&&
         oldDescription(n.firstChild,n.firstChild.nextSibling)&&n.childNodes.length===2&&
         line(n.previousSibling)&&is(step(n),'.bestiaire-séparation,.combat-séparation')))return;
      group.push(n);n=step(n);
    }
    const nodes=range(card.nextSibling,group.at(-1));
    if(!resumedEnd(n)||!nodes.every(v=>neutralBreak(v)||v===gap||group.includes(v)))return;
    if(gap){
      if(group.length<2||marks[0]?.[1]!=='unknown'||n&&!is(n,'.combat-séparation,.bestiaire-séparation'))return;
      state.resumedStates=new Map(marks);
    }
    state.nodes.push(...nodes);
    for(const node of nodes)node.remove();
    const label=caption.label||card.ownerDocument.createElement('span');
    if(caption.untitled){label.className='bestiaire-champ';label.textContent='Capacités spéciales'}
    const list=card.ownerDocument.createElement('ul');
    list.append(...group);card.append(label,list);delete card.dataset.empty;
    return true;
  }
  function orphanSummon(root,item,desc){
    const match=/^\s*:\s*Invoque automatiquement une? ([\p{L} ’'-]{2,80}) au début du combat\.?\s*$/iu.exec(desc.data);
    const book=step(desc),heading=detailBlock(book);
    const name=heading&&/^Stats (?:du |de l['’]|de la )(.+?)\s*:?$/i.exec(heading.textContent.trim());
    if(!match||!name||key(name[1])!==key(match[1])||!range(desc,book).slice(1,-1).every(neutralBreak))return;
    const tail=range(book.nextSibling,item.lastChild),embedded=step(book),next=step(item);
    const matches=n=>is(n,'[data-fdc]')&&originals.has(n)&&n.dataset.personnage===key(match[1])&&
      is(n.querySelector('.fdc-head > strong'),'.invocation');
    if(!embedded)return matches(next);
    const malus=is(embedded,header)&&trim(embedded.textContent)==='malus'&&!embedded.children.length&&
      embedded.attributes.length===1&&!displayHidden(embedded)&&abilityText(embedded.nextSibling,/^:$/)&&
      nativeContinuation(next)&&matches(step(next));
    if(!tail.every(n=>neutralBreak(n)||n===embedded||malus&&n===embedded.nextSibling))return;
    if(!malus){
      const gift=is(next,liSelector)&&simpleTitle(next.firstChild)&&/^Don (?:du |de l['’]|de la )(.+)$/i.exec(next.firstChild.textContent.trim());
      if(!matches(embedded)||!embedded.dataset.empty||embedded.dataset.partial||!gift||
         key(gift[1])!==key(match[1])||!nativeContinuation(next)||!oldDescription(next.firstChild,next.firstChild.nextSibling)||
         !is(step(next),'[data-fdc]')||!originals.has(step(next)))return;
    }
    const original=tail.flatMap(n=>originals.get(n)?.nodes.slice()||[n]);
    saveRepair(root,()=>item.append(...original));
    item.after(...tail);
    if(!malus){
      const caption=root.ownerDocument.createElement('span');
      caption.className='bestiaire-champ';caption.textContent='Capacités spéciales';
      addAbilityRun(root,embedded,originals.get(embedded),{caption});
    }
    return true;
  }
  function malformedLastPower(root,card,list,item){
    if(!is(item,'li')||item.attributes.length!==1||displayHidden(item)||!is(list.lastElementChild,liSelector)||
       !simpleTitle(item.firstChild)||item.firstChild.attributes.length||!description(item.firstChild.nextSibling)||
       rawOpening.test(item.firstChild.textContent)||rawProtected?.has(item.firstChild.nextSibling))return;
    const nodes=range(card.nextSibling,item);
    if(!nodes.every(n=>n===item||neutralBreak(n)))return;
    const attr=item.attributes[0],next=step(item);
    let penalty;
    if(/^class["']capacité_spéciale["']$/i.test(attr.name)&&!attr.value){
      if(!orphanSummon(root,item,item.firstChild.nextSibling))return;
      const caption=step(item);
      if(is(caption,header)&&is(next,'li.capacité_spéciale.active')&&next.classList.length===2&&
         next.childNodes.length===2&&oldDescription(next.firstChild,next.lastChild)&&
         visibleMarker(caption,root)&&!publishedBefore2024(root))
        penalty={caption,after:caption.nextSibling};
    }else{
      const turn=is(next,'a.mentiontag')?next.nextSibling:next;
      if(attr.name!=='class'||!/^«\s+capacité_spéciale"$/i.test(attr.value)||item.childNodes.length!==2||
         !nativeContinuation(item,true)||!resumedEnd(next)&&
          !(line(item.nextSibling)&&abilityText(turn,/^[\p{L} ’'&-]{1,100} attaque en premier\.$/iu)&&!step(turn)))return;
    }
    originals.get(card).nodes.push(...nodes);
    for(const n of nodes)n.remove();
    decorate(item,'data-fdc-legacy-state','unknown');
    list.append(item);
    if(penalty)addAbilityRun(root,card,originals.get(card),penalty);
    return true;
  }

  function repairFallenOracle(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    for(const hp of root.querySelectorAll('strike > strong.vitalité')){
      const bar=hp.parentElement,shell=bar.parentElement;
      if(hp.textContent.trim()!=='0'||hp.children.length||bar.attributes.length||
         !is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         !bareName(bar.firstChild)||step(bar.firstChild)!==hp||!visibleMarker(hp,root)||
         !bar.querySelector(fast)||!bar.querySelector('.dégâts')||unsafe([bar]))continue;
      const penalty=bar.lastChild,item=penalty?.previousSibling;
      if(!is(penalty,'li.capacité_spéciale.active')||!is(item,'li')||item.attributes.length!==1||
         item.attributes[0].name!=='class"capacité_spéciale"'||item.attributes[0].value||
         !simpleTitle(item.firstChild)||trim(item.firstChild.textContent)!=='oracle naturel')continue;
      const desc=item.firstChild.nextSibling,box=step(desc),malus=step(box);
      if(!abilityText(desc,/^:\s*Invoque automatiquement un Arbre Vert au début du combat\.$/i)||
         !is(box,'dl.codebox.spoiler')||trim(box.querySelector('dt.spoiler_title')?.textContent||'')!=="stats de l'arbre vert"||
         !is(malus,header)||trim(malus.textContent)!=='malus'||!abilityText(malus.nextSibling,/^:$/)||
         step(malus)||!visibleMarker(malus,root))continue;
      const tree=step(shell)?.firstChild?.firstChild;
      if(!is(tree,'strong.invocation')||trim(tree.textContent)!=='arbre vert'||
         !is(tree.parentNode,strike)||stat(step(tree))!=='vitalité'||!visibleMarker(tree,root))continue;
      saveRepair(root,()=>item.removeAttribute('class'));
      item.className='capacité_spéciale';
      decorate(item,'data-fdc-legacy-state','unknown');
    }
  }
  function nestedAbilityRows(card,list){
    const parent=list.lastElementChild,sub=parent?.lastElementChild;
    if(!is(parent,liSelector)||parent.attributes.length!==1||!is(sub,'ul')||
       !line(sub.previousSibling)||step(sub)||!oldDescription(parent.firstChild,parent.firstChild.nextSibling)||
       parent.children.length!==3||!continuationList(sub))return;
    const rows=Array.from(sub.children).filter(n=>is(n,liSelector));
    if(rows.length<2)return;
    for(const item of rows)nestedAbilities.set(item,card);
  }
  function abilityDetail(spoiler,previous,next){
    const title=detailBlock(spoiler);
    if(!title||!is(previous,liSelector)||!is(previous.firstElementChild,'em,i')||
       !continuationList(next)||!continuationList(step(next)))return false;
    const words=n=>trim(n.textContent).match(/\p{L}{4,}/gu)||[];
    const name=words(previous.firstElementChild);
    return words(title).some(w=>name.includes(w)&&!/^(?:avec|pour|dans|cette|tous|tour|effet|bonus|malus|attaque|combat|capacité|spéciale)$/.test(w));
  }
  function detachedHeading(card,root,state){
    const last=state.nodes.at(-1),prior=state.nodes.at(-2);
    let next=step(card),annotation;
    if(abilityHeading(prior)){
      if(abilityText(last,/^:?\s*\/$/))return {caption:prior};
      if(!abilityText(last,/^:$/)||next)return;
      let base=card;
      while(!step(base)&&is(base.parentElement,'em,i')&&!base.parentElement.attributes.length)base=base.parentElement;
      if(base!==card&&is(base.parentElement,'div')&&!base.parentElement.closest(excluded))return {caption:prior,base};
      return;
    }
    const number=next?.nextSibling;
    if(abilityText(next,/^\[[\p{L}-]+\s+[-+−]\d{1,3}%\]$/u))annotation=[next];
    else if(abilityText(next,/^\($/)&&is(number,'strong')&&!number.attributes.length&&
       !number.children.length&&/^\d{1,8}$/.test(number.textContent)&&abilityText(number.nextSibling,/^pour la prochaine attaque\)$/i))
      annotation=[next,number,number.nextSibling];
    if(annotation)next=step(annotation.at(-1));
    else if(!is(last,'span')||!state.saved.some(([n])=>is(n,strike)))return;
    if(abilityHeading(next)&&visibleMarker(next,root))return {caption:next,annotation,after:next};
  }
  function profileEffects(card,list,state){
    if(card.dataset.partial||!nativeContinuation(list.lastElementChild))return false;
    const blocks=[];
    let next=step(card),end;
    while(blocks.length<40&&detailBlock(next)){
      const detail=next;
      const group=abilityRun(step(detail));
      if(!group.length||!is(group[0],liSelector))return false;
      end=group.at(-1);next=step(end);
      blocks.push({detail,group});
    }
    if(!blocks.length)return false;
    if(is(next,liSelector)&&next.attributes.length===1&&next.children.length===2&&
       next.childNodes.length===3&&simpleTitle(next.firstChild)&&abilityText(next.firstChild.nextSibling,/^:$/)&&
       is(next.lastChild,vital)&&!displayHidden(next)&&
       next.lastChild.attributes.length===1&&!next.lastChild.children.length&&/^\d+$/.test(next.lastChild.textContent)&&
       !displayHidden(next.lastChild)&&is(step(next),'[data-fdc]')&&originals.has(step(next))&&
       step(next).querySelector('.fdc-head > .invocation')){
      blocks.at(-1).group.push(next);end=next;next=step(end);
    }
    if(!is(next,'hr')&&!(is(next,'[data-fdc]')&&originals.has(next)))return false;
    const nodes=range(card.nextSibling,end);
    if(unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length||n.nodeType===3&&n.data.trim()))return false;
    state.nodes.push(...nodes);
    for(const n of nodes)n.remove();
    for(const {detail,group} of blocks){
      const ul=card.ownerDocument.createElement('ul');
      ul.append(...group);card.append(detail,ul);
    }
    return true;
  }
  function crossedTail(card,first,state){
    const cross=first.firstChild;
    if(first.attributes.length||first.childNodes.length!==1||!is(cross,strike)||
       cross.attributes.length||cross.childNodes.length!==1||!nativeContinuation(cross.firstChild))return false;
    let next=step(first),target;
    for(let i=0;i<20&&abilityText(next,/^[-–—]$/);i++){
      const label=next.nextSibling,description=label?.nextSibling;
      const match=description?.nodeType===3&&/^\s*:\s*\S.{1,450}\(volée? à ([^()]{1,70})\)\s*$/iu.exec(description.data);
      if(!is(label,'i,em')||label.attributes.length||label.children.length||!label.textContent.trim()||
         !line(next.previousSibling)||!match||!line(description.nextSibling)||target&&target!==key(match[1]))return false;
      target=key(match[1]);next=step(description);
    }
    if(target&&!nativeContinuation(next))return false;
    const sep=target?step(next):next,other=step(sep);
    if(!is(sep,'.bestiaire-séparation,.combat-séparation')||!simpleRule(sep)||displayHidden(sep)||
       sep.textContent.trim()&&!versus(sep.textContent)||!is(other,'[data-fdc]')||!originals.has(other)||
       target&&other.dataset.personnage!==target)return false;
    const nodes=range(card.nextSibling,target?next:first);
    if(unsafe(nodes)||nodes.some(n=>line(n)&&n.attributes.length))return false;
    state.nodes.push(...nodes);
    if(!target){
      for(const node of nodes)node.remove();
      card.append(first);
      return true;
    }
    const list=card.ownerDocument.createElement('ul'),notes=card.ownerDocument.createElement('div');
    card.append(notes,list);
    notes.append(...nodes.slice(0,-1));
    list.append(next);
    return true;
  }
  function detachedAbilities(root,cards,fiche){
    if(!archiveContext(root,true))return;
    for(const card of cards){
      if(card.dataset.healthOnly||card.dataset.fdcEffect||!newFormatAllowed(card,true)||displayHidden(card))continue;
      const state=originals.get(card),list=card.lastElementChild,next=step(card);
      const listed=is(list,'ul,ol')&&abilityHeading(list.previousElementSibling);
      if(!next&&outsideAbilities(root,card,state,fiche,listed,list))continue;
      if(listed&&!fiche)nestedAbilityRows(card,list);
      if(!fiche&&!card.dataset.partial&&card.dataset.retired&&(listed?
         finalCrossedPower(root,card,state,list,next):splitRetiredPowers(root,card,state,next)))continue;
      if(listed&&!fiche&&!card.dataset.partial&&malformedLastPower(root,card,list,next))continue;
      if(!fiche&&!card.dataset.partial&&(listed?resumeItalic(root,list,next):resumeRetired(card,state,next)))continue;
      let start;
      if(listed&&is(next,'dl.codebox.spoiler')){
        if(fiche&&profileEffects(card,list,state))continue;
        const rest=step(next);
        if(fiche||!card.dataset.partial||!abilityDetail(next,list.lastElementChild,rest)){
          if(is(rest,liSelector)||is(rest,'ul,ol')&&rest.querySelector(liSelector))card.dataset.partial='1';
          continue;
        }
        start={detail:next,after:next};
      }else if(fiche||card.dataset.partial)continue;
      else if(card.dataset.empty)start=detachedHeading(card,root,state);
      else if(listed){
        if(is(next,'span')&&is(next.firstElementChild,strike)&&is(next.firstElementChild.firstElementChild,liSelector)){
          if(!crossedTail(card,next,state))card.dataset.partial='1';
          continue;
        }
        start=abilityBreak(next);
      }
      for(let i=0;i<8&&start;i++)start=addAbilityRun(root,card,state,start);
      if(listed&&!fiche&&!card.dataset.partial&&list!==card.lastElementChild&&is(card.lastElementChild,'ul'))
        malformedLastPower(root,card,card.lastElementChild,step(card));
    }
  }
  function outsideAbilities(root,card,state,fiche,listed,list){
    const base=card.parentElement;
    if(base===root||!is(base,'div')||base.lastChild!==card||card.dataset.partial)return;
    const next=step(base);
    if(fiche){
      if(!card.dataset.empty||!is(base,'[align="center" i]')||base.attributes.length!==1||
         base.firstChild!==card||!profileCode(step(base,'previousSibling'))||
         !abilityHeading(next)||base.nextSibling!==next||!visibleMarker(next,root))return;
      const stats=card.querySelectorAll('.fdc-stats > :is(.vitalité,.vitesse,.dégâts)');
      if(stats.length!==3||!Array.from(stats).every(n=>!n.children.length&&/^[aà] calculer$/i.test(n.textContent.trim())))return;
      const colon=next.nextSibling,powers=colon?.nextSibling;
      if(!abilityText(colon,/^:$/)||!continuationList(powers)||step(powers)||
         !Array.from(powers.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&
           oldDescription(n.firstChild,n.firstChild?.nextSibling)&&readableChildren(n)))return;
      addAbilityRun(root,card,state,{base,caption:next,after:next});
    }else{
      if(!listed||base.attributes.length||!line(base.nextSibling)||!nativeContinuation(next)||
         !simpleTitle(next.firstChild)||trim(next.firstChild.textContent)!=='rapidité'||
         !abilityText(next.firstChild.nextSibling,/^:\s*bonus de vitesse si attaque sur [\p{L} ’'-]{1,65}\.$/iu)||
         !Array.from(next.childNodes).slice(2).every(neutralBreak)||!readableChildren(next)||
         !is(list.lastElementChild?.lastElementChild,'dl.codebox.spoiler')||
         !is(step(next),'.combat-séparation')||!resumedEnd(step(next))||
         !range(base,next).slice(1,-1).every(neutralBreak))return;
      addAbilityRun(root,card,state,{base});
    }
    return true;
  }
  function turnDetails(root,cards){
    if(!archiveContext(root,true))return;
    for(const card of cards){
      const list=card.lastElementChild,last=list?.lastElementChild;
      if(card.dataset.partial||card.dataset.empty||card.dataset.fdcEffect||
         !is(list,'ul')||!abilityHeading(list.previousElementSibling)||!is(last,'li')||
         !is(last.firstChild,'em,i')||last.firstChild.attributes.length||last.firstChild.children.length||
         last.querySelector('a,img,dl,ul,ol,li'))continue;
      const title=key(last.firstChild.textContent);
      const choice=title==='appel de la nature'&&/compétences au choix\s*:\s*$/i.test(last.textContent);
      const guide=title==="petit guide de l'apprenti alchimiste"&&/effets des potions doublés?\.?\s*$/i.test(last.textContent);
      const deck=title==="légions - deck d'invocation"&&/effet varie selon le tour\.?\s*$/i.test(last.textContent);
      const speed=title==='rapidité'&&star(step(card));
      if(!(choice||guide||deck||speed)||!newFormatAllowed(card,true)||displayHidden(card)||!readableChildren(last))continue;
      const groups=readTurnDetails(card,{choice,guide,deck,speed});
      if(!groups)continue;
      const nodes=range(card.nextSibling,groups.at(-1).parts.at(-1));
      if(!nodes.length||unsafe(nodes)||nodes.some(node=>rawProtected?.has(node)))continue;
      originals.get(card).nodes.push(...nodes);
      for(const node of nodes)node.remove();
      const ul=card.ownerDocument.createElement('ul');
      for(const {parts,note,used} of groups){
        const li=card.ownerDocument.createElement('li');
        if(note)li.dataset.fdcLegacyNote='1';
        else if(used)li.className='capacité_spéciale utilisée';
        else li.dataset.fdcLegacyState='unknown';
        li.append(...parts);ul.append(li);
      }
      card.append(ul);
    }
  }
  function readTurnDetails(card,{choice,guide,deck,speed}){
    const groups=[];
    let next=card.nextSibling;
    function skipLines(){
      while(line(next)&&!next.attributes.length||next?.nodeType===3&&!next.data.trim())next=next.nextSibling;
    }
    function spoiler(caption){
      const title=detailBlock(next);
      if(!title||trim(title.textContent)!==caption||next.querySelector('a,img,button,table'))return false;
      groups.push({parts:[next],note:true});
      next=next.nextSibling;skipLines();return true;
    }
    function take(pattern,bullet=false){
      if(bullet){
        if(!star(next)||!simpleTitle(next.nextSibling)||next.nextSibling.attributes.length||
           !abilityText(next.nextSibling.nextSibling,/^[:(]/))return;
        next=next.nextSibling;
      }
      const parts=[];
      for(;next&&!line(next);next=next.nextSibling){
        if(parts.length>=10||rawProtected?.has(next))return;
        if(next.nodeType!==3){
          const color=is(next,'font[color]')&&next.attributes.length===1&&!next.children.length&&
            /^(?:blue|green)$/i.test(next.getAttribute('color'));
          const bold=is(next,'strong')&&!next.attributes.length&&!next.children.length;
          const crossed=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&
            is(next.firstChild,strike)&&!next.firstChild.attributes.length&&!next.firstChild.children.length;
          if(!(bullet&&!parts.length||color||bold||crossed||suitImage(next))||displayHidden(next)||!readableChildren(next))return;
        }
        parts.push(next);
      }
      const text=suitLine(parts);
      if(!next||text.length>1200||!pattern.test(text))return;
      skipLines();
      return parts;
    }
    function add(pattern,used=false){
      const parts=take(pattern,true);
      if(!parts||used&&!parts.some(n=>is(n,'span')&&is(n.firstChild,strike)))return false;
      groups.push({parts,used});return true;
    }
    function series(kind){
      const start=next;
      let end;
      for(let i=1;i<=4;i++){
        const prefix=kind==='deck'?'Tour '+i+' *: *invoque ':'T'+i+' *: *';
        end=take(new RegExp('^'+prefix+'\\S.+$','iu'))?.at(-1);
        if(!end)return false;
      }
      if(kind==='deck')end=take(/^10 Sous-fifres maximum en même temps\..+$/iu)?.at(-1);
      if(!end)return false;
      groups.push({parts:range(start,end),note:true});return true;
    }
    skipLines();
    if(choice){
      if(!spoiler('spoiler')||!add(/^Mirage\s*:\s*Crée une image rémanente .+$/iu)||
         !add(/^Rapidité\s*:\s*Peut attaquer deux fois .+$/iu))return;
    }else if(guide){
      const detail=take(/^-\s*Augmente les stats de \d+% en début de combat\.\s*\[Appliqué\]$/iu);
      if(!detail)return;
      groups.push({parts:detail,note:true});
      const book=take(/^Livre magique\s*:\s*- Tour 1\s*:\s*Bouclier\s*:\s*\S.+$/iu,true);
      if(!book)return;
      let end;
      for(let i=2;i<=5;i++){
        const row=take(new RegExp('^- Tour '+i+' *: *[^:]{1,60}: *\\S.+$','iu'));
        if(!row)return;
        end=row.at(-1);
      }
      groups.push({parts:range(book[0],end)});
    }else{
      const hidden=speed||is(next,'dl');
      if(speed&&(!add(/^Bluff\s*:\s*L['’]Arlequin .+$/iu)||
         !add(/^Légions - Oracle Naturel\s*:\s*Invoque .+$/iu)||
         !add(/^Légions - Deck d['’]invocation\s*:\s*L['’]effet varie selon le tour\.$/iu)))return;
      if(!(hidden?spoiler('effet'):series('deck')))return;
      if(deck&&!add(/^Légions - Tarot Toro(?: \(Trèfles\))?\s*:\s*(?:carte à tirer|[♠♥♦♣]?\s*-?\s*L['’]arlequin invoque .+)$/iu))return;
      if(!add(/^Deckecleon\s*:\s*L['’]effet dépend du tour\.$/iu)||!(hidden?spoiler('effet'):series('turn')))return;
      if(star(next)){
        if(!add(/^Vive le Roi\s*:\s*\+\d+% de dégâts\.\s*\[Appliqué\]$/iu,true)||
           !add(/^Longue vie au Roi\s*:\s*\+\d+% dégâts\/tour .+$/iu))return;
      }
    }
    const end=speed&&nativeContinuation(next)&&trim(next.firstChild.textContent)==='consommable utilisé'?step(next):next;
    if(is(end,'[data-fdc]')&&originals.has(end)||
       is(end,'.combat-séparation')&&simpleRule(end)&&versus(end.textContent)&&!displayHidden(end))return groups;
  }
  const nestedAbilities=new WeakMap();
  const stateNames=[
    ['normal','Actif'],['shield','Imblocable'],['inactive','Inactif'],['shield-inactive','Imblocable inactif'],
    ['used','Utilisé'],['shield-used','Imblocable utilisé'],['blocked','Bloqué'],['stolen','Volé']
  ];
  const stateLabels=new Map(stateNames);
  const statNames=[['v','Vitalité'],['s','Vitesse'],['d','Dégâts']];
  const wardNames=[['open','Anti-malus'],['upper','Anti-bonus'],['closed','Anti-malus et anti-bonus']];
  function visibleForHUD(node,marker=false){
    return !displayHidden(node)&&(!node.isConnected||!node.checkVisibility||
      node.checkVisibility({visibilityProperty:true,opacityProperty:marker}));
  }
  function visibleAbility(item,card){
    return (item.closest('ul,ol')?.parentElement===card||nestedAbilities.get(item)===card)&&
      !item.closest(reservedZones+',[data-fdc-ignore]')&&visibleForHUD(item);
  }
  function hasTabStop(item){
    const controls='a[href],button,input,select,textarea,details > summary:first-of-type';
    return Array.from(item.querySelectorAll(controls+',[tabindex]')).some(el=>{
      if(el.matches('input[type="hidden" i],button[disabled],input[disabled],select[disabled],textarea[disabled]')||
         el.closest('fieldset[disabled]')||!visibleForHUD(el))return false;
      const index=Number.parseInt(el.getAttribute('tabindex'),10);
      return Number.isInteger(index)?index>=0:el.matches(controls);
    });
  }
  function ownFlags(item){
    if(!/[\[({]/.test(item.textContent))return {};
    let text='',previous;
    for(const n of item.childNodes){
      if(n.nodeType===8)continue;
      if(is(n,'ul,ol')||is(n,'dl.codebox')&&line(previous)){
        if(step(n))return {};
        break;
      }
      const pending=[n];
      while(pending.length){
        const part=pending.pop();
        if(rawProtected?.has(part)){text='';continue}
        if(part.nodeType===3){text+=part.data;continue}
        if(part.nodeType!==1)continue;
        if(line(part)){text+=' ';continue}
        if(part.matches('a,ul,ol,li,'+readingBreak+','+excluded)||!visibleForHUD(part,true)){
          text='';
          continue;
        }
        for(let child=part.lastChild;child;child=child.previousSibling)pending.push(child);
      }
      if(n.nodeType!==3||n.textContent.trim())previous=n;
    }
    return legacyStateFlags(text);
  }
  function usedBrace(item,whole=false){
    if(item.attributes.length||!/\{utilisée?\}\s*$/i.test(item.textContent))return false;
    const label=item.firstChild,colon=label?.nextSibling;
    if(!is(label,'em')||label.attributes.length||label.children.length||!label.textContent.trim()||
       colon?.nodeType!==3||!/^\s*:\s*/.test(colon.data))return false;
    const before=item.textContent.replace(/\{utilisée?\}\s*$/i,'');
    if(/[\[\]{}]|(?:^|[\s(])(imblocable|inacti[\p{L}]*|acti(?:f|ve|vée?)|bloquée?|volée?|utilisée?)(?!\p{L})/iu.test(before))return false;
    if(whole)return item.lastChild===colon&&/^\s*:\s*\S.+\{utilisée?\}\s*$/i.test(colon.data);
    const body=colon.nextSibling,mark=body?.nextSibling;
    if(!/^\s*:\s*$/.test(colon.data)||!is(body,'span')||!body.textContent.trim()||mark?.nodeType!==3)return false;
    const crossed=body.attributes.length===1&&!body.children.length&&
      /^\s*text-decoration(?:-line)?\s*:\s*line-through\s*;?\s*$/i.test(body.getAttribute('style')||'')||
      !body.attributes.length&&body.childNodes.length===1&&is(body.firstChild,strike)&&
      !body.firstChild.attributes.length&&!body.firstChild.children.length;
    if(!crossed)return false;
    if(mark===item.lastChild)return /^\s*\.?\s*\{utilisée?\}\s*$/i.test(mark.data);
    const tail=mark.nextSibling;
    return /^\s*\.?\s*$/.test(mark.data)&&tail===item.lastChild&&is(tail,'strong,b')&&
      !tail.attributes.length&&!tail.children.length&&/^\s*\{utilisée?\}\s*$/i.test(tail.textContent);
  }
  function spentActivation(nodes){
    const end=nodes[nodes.length-1];
    if(end?.nodeType!==3||!/^\s*\.?\s*\[activée?\]\s*\.?\s*$/iu.test(end.data))return false;
    let text='';
    function read(node,barred){
      if(node.nodeType===3){
        if(!barred&&node.data.trim())return false;
        text+=node.data;return true;
      }
      if(!is(node,'span,em,i,s,strike,del')||node.attributes.length||!visibleForHUD(node,true))return false;
      return Array.from(node.childNodes).every(child=>read(child,barred||is(node,strike)));
    }
    const start=nodes[0].nodeType===3&&/^\s*spécialisation\s*:\s*$/i.test(nodes[0].data)?1:0;
    for(let i=start;i<nodes.length-1;i++)if(!read(nodes[i],false))return false;
    const effect=key(text);
    return /^faveur de lagmarù\s*:\s*si la (?:vie|vitalité)(?=\s)[^:;[\]{}]{1,250}\b(?:entièrement régénérée|régénérée une fois)\.?$/u.test(effect)||
      /^maîtrise parfaite\s*:\s*la première attaque réussie gagne \d{1,3}\s*% de dégâts\.?(?:\s*\([^:;[\]{}]{1,420}\))?$/u.test(effect);
  }
  const resolvedAbilities=new WeakMap();
  function setAbilityClasses(item,classes){
    if(!is(item,'li'))throw TypeError('Ligne de capacité attendue');
    for(const [state,name] of powerClasses){
      if(name===classes){resolvedAbilities.set(item,state);return}
    }
    throw TypeError('État de capacité inconnu');
  }
  function abilityState(item){
    if(resolvedAbilities.has(item))return resolvedAbilities.get(item);
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    if(usedBrace(item)||!item.attributes.length&&spentActivation(item.childNodes))return 'used';
    const flags=ownFlags(item);
    const rall=/^ralliement$/i.test(item.textContent.trim())&&
      newFormatAllowed(item,true)&&
      [...item.querySelectorAll('*')].every(n=>is(n,'i,em,span,s,strike,del')&&(!n.attributes.length||
        n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')));
    if(rall&&[...item.querySelectorAll('*')].some(n=>is(n,strike)||
       /^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')))flags.used=true;
    return powerState(item.classList,flags,rall);
  }
  function emptyAbility(item){
    if(item.attributes.length!==1||!is(item,liSelector)||!/^(?:\s*|\s*\/\s*(?::\s*\.{3}\s*)?)$/.test(item.textContent))return false;
    return Array.from(item.querySelectorAll('*')).every(n=>is(n,'em,i,b,span,br,s,del,strike')&&!n.attributes.length);
  }
  function markAbilities(cards){
    const brief=new Set(),pending=[];
    for(const card of cards){
      for(const item of card.querySelectorAll('li')){
        if(!visibleAbility(item,card))continue;
        if(!is(item,liSelector)&&!legacyPlainItem(item))continue;
        if(item.hasAttribute('data-fdc-loot-item')||item.hasAttribute('data-fdc-legacy-state')||item.hasAttribute('data-fdc-legacy-note'))continue;
        if(emptyAbility(item)){
          pending.push({item,state:'empty'});
          continue;
        }
        if(originals.get(card)?.unclassifiedItems&&!is(item,liSelector)){
          pending.push({item,state:'unknown'});
          continue;
        }
        const state=originals.get(card)?.resumedStates?.get(item)??abilityState(item);
        if(!state)continue;
        const focus=(state==='used'||state==='shield-used')&&item.matches(':is(.utilisée,.utilisé,.capacité_spéciale_utilisée):not(.inactive,.inactif)')&&
          !item.hasAttribute('tabindex')&&!hasTabStop(item);
        pending.push({item,state,focus});
      }
    }
    for(const {item,state,focus} of pending){
      if(state==='unknown'||state==='empty'){
        decorate(item,'data-fdc-legacy-state',state);
        continue;
      }
      if(!decorate(item,'data-fdc-state',state))continue;
      const added=ornaments.get(item);
      if(!item.matches('[aria-description],[aria-describedby],[aria-label],[aria-labelledby]')){
        added.description=stateLabels.get(state);
        item.setAttribute('aria-description',added.description);
      }
      if(focus){
        item.setAttribute('tabindex','0');
        added.focus=true;
      }
      brief.add(state==='shield-used'?'used':state);
    }
    return brief;
  }
  const armyRoles=new WeakMap();
  const siegeEngine=name=>/\b(?:engin|si[eè]ge|tr[ée]buchet|catapulte|baliste)s?\b/i.test(name);
  function bareName(n){
    const oldName=is(n,'strong.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&
      n.textContent.trim().length<=100&&!/^(?:vitalité|vitesse|dégâts?|aura|absorption|soin|capacités? spéciales?|bonus|butins?)$/i.test(trim(n.textContent))&&
      n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data)&&stat(step(n))==='vitalité'&&
      is(step(readField(step(n),null,'vitalité').end),header)&&trim(step(readField(step(n),null,'vitalité').end).textContent)==='vitesse';
    return is(n,'strong[class]') && key(n.textContent) && !stats.some(s=>n.classList.contains(s)) && !is(n,'.equipe')&&(!is(n,'.bestiaire-champ')||oldName);
  }
  function tournamentHeading(hp,label){
    if(trim(label.textContent)!=='vitalité'||label.children.length||!active(hp)||!active(label)||
       label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==hp)return;
    const center=step(label,'previousSibling');
    if(!is(center,'div,center')||!active(center)||center.closest('li,ul,ol,s,del,strike')||
       (center.attributes.length&&!(is(center,'div[align="center"]')&&center.attributes.length===1))||
       !range(center,label).slice(1,-1).every(n=>line(n)||(n.nodeType===3&&!n.data.trim())))return;
    const block=center.parentElement;
    if(!Array.from(block.children).some(n=>is(n,'.titre')&&active(n))||
       !Array.from(block.children).some(n=>is(n,'.bestiaire-séparation,.combat-séparation')&&active(n)&&
         simpleRule(n)&&versus(n.textContent)))return;
    const entries=Array.from(center.childNodes).filter(n=>!line(n)&&!(n.nodeType===3&&!n.data.trim()));
    if(entries[0]?.nodeType===3&&/^\s*[-–—]{3,}\s*$/.test(entries[0].data))entries.shift();
    const [name,media]=entries;
    if(entries.length!==2||!bareName(name)||name.children.length||!active(name)||!is(media,'a,span,img')||!active(media))return;
    const image=is(media,'a,span')&&media.childNodes.length===1?media.firstChild:media;
    if(!is(image,'img')||!active(image)||!/^https:\/\//i.test(image.getAttribute('src')||'')||
       (is(media,'a')&&!/^https:\/\//i.test(media.getAttribute('href')||''))||
       [media,image].some(n=>Array.from(n.attributes).some(a=>/^on/i.test(a.name))))return;
    return {start:center,end:hp,name,media,out:ko(effective(hp)),parents:[center,name]};
  }
  function heading(hp,root,hunt){
    let qualifier;
    let start=hp.previousElementSibling, end=hp, name=start, role=null,ownership=null,nameMark=null;
    if(!start)return;
    if(is(start,header)&&!bareName(start))return tournamentHeading(hp,start);
    if(line(start)){
      const prev=start.previousElementSibling;
      if(start.attributes.length||!bareName(prev)||step(prev)!==hp||
         !/^\s*:\s*$/.test(range(prev,hp).slice(1,-1).map(n=>n.textContent).join('')))return;
      name=start=prev;
    }
    if(is(start,'font[color]')&&start.attributes.length===1&&!start.children.length&&
       /^(?:blue|yellow|#0000ff|#ffff00)$/i.test(start.getAttribute('color'))&&/^\*+$/.test(start.textContent.trim())&&newFormatAllowed(start)&&
       bareName(start.previousElementSibling)&&start.previousElementSibling.nextSibling===start&&
       start.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(start.nextSibling.data)&&start.nextSibling.nextSibling===hp){
      nameMark=start;name=start=start.previousElementSibling;
    }
    if(is(start,'i.icon.alt-sprst')&&!start.children.length&&!start.textContent.trim()&&start.attributes.length===2&&
       /^\{créature superstitieuse\}$/i.test(start.getAttribute('title')||'')&&bareName(start.previousElementSibling)&&
       range(start.previousElementSibling,start).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
       start.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(start.nextSibling.data)&&start.nextSibling.nextSibling===hp&&newFormatAllowed(start)){
      nameMark=start;name=start=start.previousElementSibling;
    }
    if(is(start,'strong,em')&&!start.children.length&&/^(PNJ|Invocation)$/i.test(start.textContent.trim())&&
       start.previousSibling?.nodeType===3&&/^\s*\{\s*$/.test(start.previousSibling.data)&&
       start.nextSibling?.nodeType===3&&/^\s*\}\s*:\s*$/.test(start.nextSibling.data)&&
       start.previousSibling.previousSibling===start.previousElementSibling&&start.nextSibling.nextSibling===hp){
      role=start;
      name=start=start.previousElementSibling;
      if(!is(name,'strong')||!key(name.textContent)||stat(name)||is(name,'.equipe,.bestiaire-champ'))return;
    }else if(armyRoles.has(hp)){
      qualifier=armyRoles.get(hp).qualifier;
    }else if(frostCompanion(start,hp,root)){
      qualifier='{Compagnon}';
    }else if(!nameMark&&step(start)!==hp){
      const owner=start.nextSibling;
      if(!bareName(start)||owner?.nodeType!==3||owner.nextSibling!==hp||
         !/^\s*(?:compagnon|invocation)\s+d(?:e |['’])[^:<>\n]{1,60}\s*:\s*$/iu.test(owner.data)||
         !(line(start.previousSibling)||is(start.parentElement,strike)&&start.parentElement.firstChild===start&&start.parentElement.querySelector(fast)))return;
      ownership=owner;
    }
    const plain=!role&&is(name,'strong')&&!name.attributes.length&&!name.children.length&&
      name.textContent.trim().length>0&&name.textContent.length<=100&&
      name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&name.nextSibling.nextSibling===hp&&
      (hunt?.contains(name)||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe')).some(n=>visibleMarker(n,root))||
       Array.from(name.parentElement.querySelectorAll('div.titrerace')).filter(n=>visibleMarker(n,root)).length>=2&&
       Array.from(name.parentElement.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&isCombatTitle(n.textContent)));
    const out=ko(effective(hp));
    const parents=[];
    const colored=is(name,'font[color]')&&name.attributes.length===1&&
      /^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(name.getAttribute('color'))&&
      name.children.length===1&&is(name.firstElementChild,'strong')&&
      !name.firstElementChild.attributes.length&&!name.firstElementChild.children.length&&
      key(name.firstElementChild.textContent)&&name.textContent.length<=100&&
      Array.from(name.childNodes).every(n=>n===name.firstElementChild||blank(n));
    if(colored){parents.push(name);name=name.firstElementChild;}

    if(!role&&!plain&&!colored&&!bareName(name)){
      if(!out)return;
      while(is(name,'span,strike,s,del') && name.children.length===1 &&
          Array.from(name.childNodes).every(n=>n.nodeType===1||blank(n))){
        parents.push(name);name=name.firstElementChild;
      }
    }
    if((!role&&!plain&&!colored&&!bareName(name))||name.closest(excluded))return;
    const crossed=start.parentElement;
    if(is(crossed,strike)&&is(crossed.parentElement,'span')&&!crossed.attributes.length&&!crossed.parentElement.attributes.length&&
       !crossed.parentElement.closest(strike)&&crossed.parentElement.children.length===1&&crossed.firstElementChild!==start&&
       is(crossed.firstElementChild,'i.icon.archi-boss')&&crossed.firstElementChild.attributes.length===2&&
       /^\{archi-boss\}$/i.test(crossed.firstElementChild.getAttribute('title')||'')&&!crossed.firstElementChild.children.length&&
       crossed.firstElementChild.nextElementSibling===start&&range(crossed.firstElementChild,start).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
       crossed.querySelector(fast)&&newFormatAllowed(name)){
      const down=out||zeroEffect.test(effective(hp));return {start:crossed.firstElementChild,end,name,out:down,retired:!down,role,ownership,parents,crossed,nameMark:crossed.firstElementChild};
    }
    if(is(crossed,strike)&&is(crossed.parentElement,'span')&&!crossed.attributes.length&&
       !crossed.parentElement.attributes.length&&crossed.parentElement!==root&&
       !crossed.parentElement.closest(strike)&&crossed.firstElementChild===start&&
       crossed.parentElement.children.length===1&&
       Array.from(crossed.parentElement.childNodes).every(n=>n===crossed||blank(n))&&
       crossed.querySelector(fast)){
      const down=out||zeroEffect.test(effective(hp));
      return {start,end,name,out:down,retired:!down,role,ownership,qualifier,parents,crossed,nameMark};
    }
    while(end.parentElement && end.parentElement!==root &&
      is(end.parentElement,'s,strike,del,span') &&
      end.parentElement.firstElementChild===start && end.parentElement.lastElementChild===end &&
      Array.from(end.parentElement.childNodes).every(n=>n===start||n===end||blank(n))){
      start=end=end.parentElement;
      parents.push(start);
    }
    const partialStrike=!out&&start===end&&parents.some(el=>is(el,strike))&&
      is(start,'span')&&!start.attributes.length&&start.childNodes.length===1&&is(start.firstChild,strike)&&
      !start.firstChild.attributes.length&&start.firstChild.childNodes.length===3&&
      bareName(start.firstChild.firstChild)&&start.firstChild.lastChild===hp&&
      is(step(start),header)&&trim(step(start).textContent)==='vitesse';
    if(start.parentElement?.closest(strike)||(!out&&parents.some(el=>is(el,strike))&&!partialStrike))return;
    return {start,end,name,out,parents,role,ownership,qualifier,colored:colored?start:null,partialStrike,nameMark};
  }
  function repairProfileInvocation(root){
    if(!archiveContext(root))return;
    for(const name of root.querySelectorAll('li.capacité_spéciale > strong.invocation')){
      const item=name.parentElement,block=item.parentElement;
      if(!is(block,'div')||!active(block)||block.closest('li,ol,ul')||step(item)||
         !newFormatAllowed(item)||item.className!=='capacité_spéciale'||item.attributes.length!==1||
         !oldDescription(item.firstChild,item.firstChild?.nextSibling)||displayHidden(item)||unsafe([item])||
         rawOpening.test(item.firstChild.textContent)||rawProtected?.has(item.firstChild.nextSibling))continue;
      const begin=item.firstChild.nextSibling.nextSibling;
      if(!line(begin)||begin.attributes.length||!line(begin.nextSibling)||begin.nextSibling.attributes.length||
         begin.nextSibling.nextSibling!==name||siegeEngine(name.textContent))continue;
      const hp=step(name),row=legacyTriplet(hp);
      if(!row||row.name!==name||!profileEnd(profileNext(row.last)))continue;
      const triplet=range(name,row.last);
      if(triplet.some(n=>line(n)?n.attributes.length:n.nodeType!==1&&!blank(n)))continue;
      const elements=triplet.filter(n=>n.nodeType===1&&!line(n));
      if(elements.length!==6||elements.some(n=>n.children.length||n.attributes.length!==1||
         n.classList.length!==1||displayHidden(n))||![hp,elements[3],row.last].every((n,i)=>
           stat(n)===['vitalité','vitesse','dégâts'][i]&&/^\d{1,8}$/.test(n.textContent.trim())))continue;
      let caption=step(item,'previousSibling');
      while(nativeContinuation(caption))caption=step(caption,'previousSibling');
      if(!abilityHeading(caption)||!visibleMarker(caption,root))continue;
      const damage=step(caption,'previousSibling');
      let owner=damage;
      for(let i=0;i<4;i++)owner=step(owner,'previousSibling');
      if(stat(damage)!=='dégâts'||stat(owner)!=='vitalité')continue;
      const tail=range(begin,item.lastChild);
      item.after(...tail);
      let accepted=false;
      try{
        const main=parse(owner,root,null,true),summon=parse(hp,root,null,true);
        accepted=!!(main?.label===caption&&main.loose?.at(-1)===item&&summon?.name===name&&
          summon.nodes.at(-1)===row.last&&summon.none&&!summon.partial);
      }finally{
        if(accepted)saveRepair(root,()=>item.append(...tail));
        else item.append(...tail);
      }
    }
  }
  const effect=n=>ornaments.get(n)?.attr==='data-fdc-effect'||
    (originals.has(n)&&n.dataset?.fdcEffect==='auxiliaire');
  function hasMirage(card){
    for(const li of card.querySelectorAll(liSelector)){
      if(li.parentElement?.parentElement===card&&is(li.parentElement,'ol,ul')&&mirageAbility(li))return true;
    }
    return false;
  }
  function namedMirage(card,name,hp,owner){
    if(owner!==card.dataset.personnage||!hasMirage(card))return;
    const value=hp.textContent.trim(),list=step(hp);
    const shield={auxiliary:true,name,health:{kind:'vitalité',val:hp,after:[]},fields:[],parents:[]};
    if(!list||boundary(list)||(is(list,'[data-fdc]')&&originals.has(list))){
      if(integer(value)!==null)build({...shield,nodes:range(name,hp),none:true});
      return;
    }
    if(!/^\d+(?:\s*\(\d+[-−+]\d+\))?$/.test(value)||!untitledList(list)||
       list.children.length!==1||!mirageAbility(list.firstElementChild)||
       list.querySelector('ul,ol,blockquote,q,.quote,.spoiler,.spoiler_content,[hidden],[inert]'))return;
    const sep=step(list),rival=step(sep);
    const ruled=sep?.nodeType===3&&/^_{8,}$/.test(sep.data.trim())&&
      is(rival,'[data-fdc]')&&originals.has(rival);
    if(!ruled&&!boundary(sep))return;
    const copy=build({...shield,nodes:range(name,list),...abilities(list,hp)});
    if(ruled)originals.get(copy).mirageEnd=sep;
  }
  function mirageTeamSpeed(label,root){
    if(label?.nodeType!==3||!line(label.previousSibling)||!/^\s*vitesse des [^:]+:\s*$/i.test(label.data)||
       !root?.querySelector('.titre')||publishedBefore2024(root)||!groupLabel(label.data,false,root))return;
    const speed=label.nextSibling;
    if(!is(speed,'strong.vitesse')||speed.attributes.length!==1||speed.classList.length!==1||
       speed.children.length||speed.textContent.length>48||integer(speed.textContent)===null||
       !visibleMarker(speed,root)||!line(speed.nextSibling))return;
    return speed;
  }
  function mirageDivider(sep,root){
    if(sep.nodeType===3)return !rawProtected?.has(sep)&&/^_{8,}$/.test(sep.data.trim());
    return is(sep,'div.combat-séparation')&&sep.attributes.length===1&&!sep.children.length&&
      visibleMarker(sep,root)&&versus(sep.textContent);
  }
  const mirageOwner=name=>/^(?:mirage|image) d(?:e |')(.+)$/.exec(key(name.textContent))?.[1];
  const mirageDescription=/^Mirage\s*:\s*subit (?:toutes )?les attaques à l['’]encontre de son porteur\b/i;
  function strictMirageLine(li){
    if(!is(li,liSelector)||!mirageAbility(li)||displayHidden(li)||!readableChildren(li)||
       li.querySelector('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,'+untouched))return false;
    const br=li.querySelector('br');
    return (!br||br.parentElement===li&&range(br,li.lastChild).every(neutralBreak))&&
      mirageDescription.test(li.textContent.trim())&&li.textContent.indexOf(':')===li.textContent.lastIndexOf(':');
  }
  function lastMirageLine(li,root){
    const frame=li.parentElement,clear=step(frame);
    return is(frame,'div')&&!frame.attributes.length&&frame.parentElement===root&&
      (!clear||is(clear,'div.clear')&&!clear.childNodes.length&&!step(clear));
  }
  function directNamedMirage(card,vulture){
    const name=step(card),colon=name?.nextSibling,hp=colon?.nextSibling;
    if(!is(name,'strong.invocation')||name.attributes.length!==1||!active(name)||!newFormatAllowed(name)||!hasMirage(card)||
       !line(name.previousSibling)||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(hp,vital)||hp.attributes.length!==1||hp.children.length||
       !active(hp))return false;
    if(mirageOwner(name)!==card.dataset.personnage)return false;
    const value=hp.textContent.trim(),loss=/^(\d{1,8})\s*\(\s*\d{1,8}\s*[-−]\s*\d{1,8}\s*\)$/.exec(value);
    if(!loss&&!healthOnlyValue(value))return false;
    const zero=(loss?.[1]||value)==='0';
    const crossed=name.children.length>0;
    if(crossed&&!(name.childNodes.length===1&&is(name.firstChild,'span')&&!name.firstChild.attributes.length&&
       name.firstChild.childNodes.length===1&&is(name.firstChild.firstChild,strike)&&!name.firstChild.firstChild.attributes.length&&
       !name.firstChild.firstChild.children.length&&zero))return false;
    let end=hp,out=ko(value);
    const root=card.closest('.postbody'),suffix=hp.nextSibling;
    const marker=neutralBreak(suffix)&&!line(suffix)?suffix.nextSibling:suffix;
    const strongKO=crossed&&value==='0'&&is(marker,'strong')&&!marker.attributes.length&&!marker.children.length&&
      /^k\.?\s*o\.?$/i.test(marker.textContent.trim())&&visibleMarker(marker,root)&&!publishedBefore2024(root);
    if(strongKO){end=marker;out=true}
    if(suffix?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(suffix.data)&&zero&&line(suffix.nextSibling)){end=suffix;out=true;}
    if(!line(end.nextSibling)||loss&&zero&&!out&&!crossed)return false;
    const li=step(end);
    if(vulture?.mirror===hp&&vulture.divider===li){
      const rival=step(li),nodes=range(name,end);
      if(!originals.has(rival)||effect(rival)||!rival.querySelector('[data-fdc-gauge="vies"]')||!nodes.length||unsafe(nodes))return false;
      const copy=build({name,healthOnly:true,auxiliary:true,noPortrait:true,out:out||crossed,
        health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,none:true});
      originals.get(copy).mirageEnd=li;
      return true;
    }
    if(!is(li,liSelector)||!mirageAbility(li)||li.querySelector('ul,ol,li,blockquote,q,.quote,.spoiler,.spoiler_content,[hidden],[inert],.bestiaire-champ,.vitalité,.vitesse,.dégâts')||!line(li.nextSibling)&&li.nextSibling)return false;
    const sep=step(li),next=step(sep);
    const centered=is(sep,'div[align="center"]')&&sep.attributes.length===1&&!sep.children.length&&
      visibleMarker(sep,root);
    const ruled=(sep?.nodeType===3||centered)&&/^_{8,}$/.test(sep.textContent.trim());
    const team=ruled&&!centered&&mirageTeamSpeed(next,root);
    const rival=team?step(team):next;
    const rule=ruled&&is(rival,'[data-fdc]')&&originals.has(rival)&&
      (!team||rival.querySelector('.fdc-head > .fdc-stats > .vitesse'));
    const terminal=loss&&!zero&&!sep&&!publishedBefore2024(root)&&li.classList.contains('active')&&
      lastMirageLine(li,root);
    if(strongKO||terminal){
      if(strongKO&&(!rule||effect(rival)))return false;
      if(!archiveContext(root,true)||name.classList.length!==1||hp.classList.length!==1||
         !visibleMarker(name,root)||!visibleMarker(hp,root)||rawOpening.test(li.textContent)||!strictMirageLine(li))return false;
    }else if((centered||loss||team)&&(!rule||effect(rival)||name.classList.length!==1||hp.classList.length!==1||
       !readableChildren(li)||displayHidden(li)||
       !mirageDescription.test(li.textContent.trim())))return false;
    const peer=is(sep,'[data-fdc]')&&originals.has(sep);
    if(sep&&!boundary(sep)&&!rule&&!peer)return false;
    const tail=abilities(li,end);if(!tail||tail.partial||tail.last!==li)return false;
    const nodes=range(name,li);if(!nodes.length||unsafe(nodes))return false;
    const copy=build({name,healthOnly:true,auxiliary:true,noPortrait:true,out:out||crossed,health:{kind:'vitalité',val:hp,after:range(hp,end).slice(1)},fields:[],parents:[],nodes,...tail});
    if(rule)originals.get(copy).mirageEnd=sep;
    return true;
  }
  function archiveMirage(card){
    const root=card.closest('.postbody');
    const owner=card.dataset.personnage;
    const rule=owner==='dame ara'?'mirageAra':owner==='ehawee'?'mirageEhawee':null;
    const lune=owner==='lune'&&archiveContext(root,true)&&hasMirage(card);
    if(!lune&&(!rule||!exactTurn(root,rule,true))||!newFormatAllowed(card,true))return false;
    const abyss=owner==='dame ara'&&idSujet(root.ownerDocument.location?.pathname)==='5912';
    let n=step(card);
    if(lune&&is(n,'i,em')&&!n.attributes.length){
      const first=Array.from(n.childNodes).find(v=>!line(v)&&!blank(v));
      if(is(first,'strong.bestiaire-nom')&&key(first.textContent)==='mirage'||
         is(first,'span')&&!first.attributes.length&&/^Mirage\s*:\s*0$/i.test(first.textContent.trim()))n=first;
    }
    if(owner==='ehawee'&&is(n,'dl.codebox.spoiler')){
      let q=step(n);for(const label of ['mirage','rapidité']){
        if(q?.nodeType!==3||!/^\s*\*\s*$/.test(q.data)||!is(q.nextSibling,'em')||trim(q.nextSibling.textContent)!==label||q.nextSibling.nextSibling?.nodeType!==3||!/^\s*:\s*\S/.test(q.nextSibling.nextSibling.data)||!line(q.nextSibling.nextSibling.nextSibling))return false;
        q=step(q.nextSibling.nextSibling);
      }n=q;
    }
    const crossed=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&!n.firstChild.attributes.length;
    const bar=crossed?n.firstChild:null,name=crossed?bar.firstChild:n,colon=name?.nextSibling,hp=colon?.nextSibling;
    const writtenKO=abyss&&is(hp,'strong.vitalité')&&hp.textContent.trim()==='K.O';
    if(!is(name,'strong.bestiaire-nom,strong.invocation')||name.attributes.length!==1||name.children.length||
       !/^(?:Mirage(?: d['’]Ehawee)?|Image rémanente)$/i.test(name.textContent.trim())||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       !is(hp,vital)||hp.attributes.length!==1||hp.children.length||integer(hp.textContent)===null&&!writtenKO||
       crossed&&(bar.childNodes.length!==3||hp.textContent.trim()!=='0'))return false;
    if(owner!=='ehawee'&&/^Mirage d['’]Ehawee$/i.test(name.textContent.trim()))return false;
    let last=crossed?n:hp,rows=null,next=step(last);
    if(!crossed&&/^Image rémanente$/i.test(name.textContent.trim())){
      if(owner!=='ehawee'||next?.nodeType!==3||!/^\s*\*\s*$/.test(next.data)||!is(next.nextSibling,'em')||next.nextSibling.attributes.length||
         trim(next.nextSibling.textContent)!=='mirage'||next.nextSibling.nextSibling?.nodeType!==3||
         !/^\s*:\s*Subit les dégâts à la place d['’]Ehawee\.\s*$/i.test(next.nextSibling.nextSibling.data))return false;
      last=next.nextSibling.nextSibling;rows=[{parts:range(next,last).map(v=>v.cloneNode(true)),unknown:true}];next=step(last);
    }
    if(next&&!boundary(next)&&!is(next,'[data-fdc]')&&!(is(next,'div[align="center"]')&&/^[-–—]{3,}$/.test(next.textContent.trim())&&!next.children.length))return false;
    if(owner==='dame ara'&&(abyss||nagaTopics.has(idSujet(root.ownerDocument.location?.pathname)))){
      const rival=abyss?next:step(next);
      if(publishedBefore2024(root)||crossed||!is(name,'strong.bestiaire-nom')||name.classList.length!==1||
         key(name.textContent)!=='mirage'||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         hp.className!=='vitalité'||hp.textContent.trim()!=='1000'&&!writtenKO||
         abyss&&(!is(hp,'strong.vitalité')||!is(next,'[data-fdc]')||!next.querySelector('.fdc-stats .vitesse')||
           !next.querySelector('.fdc-stats .dégâts'))||
         !abyss&&(!is(next,'div.combat-séparation')||!mirageDivider(next,root))||!originals.has(rival)||
         rival.dataset.personnage!==(abyss?'urua':'naga primitif')||!Array.from(card.querySelectorAll(':scope > ul > li')).some(li=>
           !displayHidden(li)&&readableChildren(li)&&is(li.firstElementChild,'em')&&
           trim(li.firstElementChild.textContent)==='avatar de la guerrière de magnésie'&&
           /:\s*Crée une image rémanente du personnage qui possède 50% de la vitalité \(maximum 1000\) de son porteur\./i.test(li.textContent)))return false;
    }
    const nodes=crossed?[n]:range(name,last);if(!nodes.length||unsafe(nodes))return false;
    const label=name.ownerDocument.createElement('span');label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed||hp.textContent.trim()==='0'||writtenKO,health:{kind:'vitalité',val:hp,after:[]},fields:[],parents:crossed?[n,bar]:[],nodes,none:!rows,label,rows});
    return true;
  }
  function readProtections(card,vulture){
    if(!originals.has(card)||card.closest('[hidden],[inert],li,ul,ol,s,del,strike'))return;
    if(card.dataset.personnage==='gealbhan'&&hasMirage(card)&&sandMirror(card))return;
    if(directNamedMirage(card,vulture)||partyMirage(card))return;
    if(archiveMirage(card)||explorerMirage(card))return;
    const rows=[];
    let name=step(card);
    if(is(name,'span')&&!name.attributes.length&&name.childNodes.length===1&&is(name.firstChild,strike)&&
       !name.firstChild.attributes.length&&name.firstChild.childNodes.length===3&&hasMirage(card)){
      const bar=name.firstChild,actor=bar.firstChild,hp=bar.lastChild;
      const after=step(name);
      if(bareName(actor)&&active(actor)&&readableChildren(actor)&&is(actor,'.bestiaire-nom,.invocation')&&actor.textContent.trim().match(/^(?:image rémanente|mirage)$/i)&&
         bar.childNodes[1].nodeType===3&&/^\s*:\s*$/.test(bar.childNodes[1].data)&&
         is(hp,vital)&&active(hp)&&!hp.children.length&&zeroEffect.test(hp.textContent.trim())&&
         (!after||boundary(after)||is(after,'[data-fdc]'))){
        build({auxiliary:true,name:actor,out:true,healthOnly:true,health:{kind:'vitalité',val:hp,after:[]},
          fields:[],parents:[name,bar],nodes:[name],none:true});return;
      }
    }
    while(is(name,'strong')&&line(name.previousSibling)){
      const label=key(name.textContent),colon=name.nextSibling,hp=colon?.nextSibling;
      if(!active(name)||!label||siegeEngine(label)||label.length>100||name.children.length||
         (name.attributes.length&&!bareName(name))||name.hasAttribute('data-fdc-effect')||
         !/^\s*:\s*$/.test(colon?.data||'')||colon.nodeType!==3||
         !is(hp,vital)||!active(hp)||hp.children.length||stat(hp)!=='vitalité'||
         (hp.nextSibling&&!line(hp.nextSibling))||hp.hasAttribute('data-fdc-effect'))return;
      const named=label.match(/^(?:mirage|image) d(?:e |')(.+)$/);
      if(named&&is(name,'.invocation')){
        if(!rows.length)namedMirage(card,name,hp,named[1]);
        return;
      }
      if(integer(hp.textContent)===null)return;
      const next=step(hp),between=is(next,'[data-fdc]')&&originals.has(next);
      if(label==='mirage'){
        if(rows.length||!is(name,'.bestiaire-nom')||!hasMirage(card)||
           (next&&!boundary(next)&&!between))return;
        decorate(name,'data-fdc-effect','mirage');
        decorate(hp,'data-fdc-effect','mirage');
        return;
      }
      rows.push({auxiliary:true,name,health:{kind:'vitalité',val:hp,after:[]},
        fields:[],parents:[],nodes:[name,colon,hp],none:true});
      name=next;
      if(!name||boundary(name)||between){
        if(!between&&(hasMirage(card)||rows.some(row=>{
          const id=key(row.name.textContent);
          return id.startsWith('image de ')&&id.slice(9)!==card.dataset.personnage;
        })))return;
        for(const row of rows)build(row);
        return;
      }
    }
  }
  function totemInitiative(mention,root){
    if(!forumMention(mention,root)||!line(mention.previousSibling)||
       !archiveContext(root,true)||!newFormatAllowed(mention)||!archiveProof(root))return false;
    const text=mention.nextSibling;
    if(text?.nodeType!==3||rawProtected?.has(text)||!/^(?:reprend la main et commence le tour\s*!|commence le tour\.)$/i.test(text.data.trim())||
       !line(text.nextSibling))return false;
    let card=step(text);
    if(card?.nodeType===3&&/^vitesse de l['’]équipe\s*:\s*$/i.test(card.data.trim())){
      const value=card.nextSibling;
      if(!is(value,fast)||!visibleMarker(value,root)||value.children.length||value.attributes.length!==1||
         !/^\d{1,8}$/.test(value.textContent.trim())||!line(value.nextSibling))return false;
      card=step(value);
    }
    return is(card,'[data-fdc]')&&originals.has(card)&&!!card.querySelector('.fdc-head .fdc-stats > .vitesse');
  }
  function fallenInvocation(root,hp,fiche){
    if(fiche||!is(hp.parentElement,strike)||hp.closest('ul,li,ol')||!active(hp)||concealed(hp,root)||!newFormatAllowed(hp))return;
    const bar=hp.parentElement,shell=bar?.parentElement,name=hp.previousElementSibling,colon=hp.previousSibling;
    if(bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
       !bareName(name)||!visibleMarker(name,root)||key(name.textContent)!=='diablotine d'||bar.firstChild!==name||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       !ko(hp.textContent)||hp.children.length||hp.nextSibling?.nodeType!==3||!/^\s*\(\+50\/t\)\s*$/.test(hp.nextSibling.data)||hp.nextSibling!==bar.lastChild||!archiveProof(root))return;
    return {name,healthOnly:true,auxiliary:true,out:true,health:{kind:'vitalité',val:hp,after:[hp.nextSibling]},fields:[],parents:[shell,bar],nodes:[shell],none:true};
  }
  function readHealthOnly(root,hp,fiche=false){
    if(!active(hp)||concealed(hp,root)||hp.closest('li,ul,ol,s,del,strike')||
       hp.children.length||stat(hp)!=='vitalité')return;
    const unknown=!fiche&&/^\?{2,3}$/.test(hp.textContent.trim())&&newFormatAllowed(hp)&&archiveContext(root,true)&&
      is(hp.previousElementSibling,'strong.bestiaire-nom')&&root.querySelector('[data-fdc] .fdc-stats > .vitesse');
    if(!healthOnlyValue(hp.textContent)&&!unknown)return;
    const name=hp.previousElementSibling,colon=hp.previousSibling;
    if(!bareName(name)||!active(name)||concealed(name,root)||name.children.length||
       colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.previousSibling!==name||
       name.textContent.trim().length>150||!name.textContent.trim())return;
    const id=key(name.textContent),profile=getProfile(id);
    const mirror=/^(?:mirage|image) d(?:e |')(.+)$/.exec(id);
    const owner=step(name,'previousSibling');
    const protection=fiche&&is(owner,'[data-fdc]')&&originals.has(owner)&&hasMirage(owner)&&
      (id==='image rémanente'||mirror&&mirror[1]===owner.dataset.personnage);
    if(siegeEngine(id)||
       (!protection&&/^(?:mirage|image)(?:$| d(?:e |'))/.test(id))||profile?.category==='joueur')return;
    if(!protection&&!is(name,'.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.invocation,.familier,.compagnon,.pnj,.animal')&&
       !['bestiaire','invocation','familier','compagnon','pnj'].includes(profile?.category))return;
    let end=hp;
    const unit=hp.nextSibling;
    if(integer(hp.textContent)!==null&&unit?.nodeType===3&&
       /^\s*(?:pv|points? de vie|vies?)(?:\s+restantes?)?\s*$/iu.test(unit.data)&&
       (!unit.nextSibling||line(unit.nextSibling)))end=unit;
    if(!line(end.nextSibling)&&end.nextSibling)return;
    if(name.previousSibling&&!line(name.previousSibling)&&!blank(name.previousSibling)&&
       !boundary(name.previousSibling)&&!is(name.previousSibling,'.titre,[data-fdc]'))return;
    const prior=step(end),label=is(prior,header)&&/^(?:capacités? spéciales?|bonus)$/.test(trim(prior.textContent));
    if(is(prior,header)&&!label&&!lootHeading.test(prior.textContent))return;
    const totem=newFormatAllowed(name)&&is(name,'.bestiaire-nom')&&/^totem(?:\s*\{[^{}]{1,60}\})?$/i.test(id)&&
      /^(?:[({]\s*)?\d+\s+vies?\s*(?:[)}])?$/i.test(hp.textContent.trim())&&is(prior,liSelector+' ,ul,ol');
    const tail=label||protection&&is(prior,liSelector)||totem?abilities(prior,end):{last:end,none:true};
    if(!tail||tail.partial||tail.implicit||tail.emptyBefore||
       (label&&!tail.label&&!tail.none))return;
    const next=step(tail.last);
    const sibling=bareName(next)&&stat(step(next))==='vitalité';
    const limit=!next||boundary(next)||is(next,'[data-fdc],.clear,.edited,.gensmall,.signature_div,.post-signature')||
      fiche&&is(next,'.codebox,.titre,.titre2,.titrerace,.spoiler,blockquote')||
      is(next,'span[style],font')&&concealed(next,root)||
      is(next,header)&&lootHeading.test(next.textContent)||
      (next?.nodeType===3&&/^\s*butins?\s*[?:]/i.test(next.data));
    const teamAfter=totem&&((is(next,'span,em,i')&&newFormatAllowed(next)&&next.textContent.length<110&&
      /^vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:\s*\d[\d\s]*$/i.test(next.textContent.trim())&&
      next.querySelector('strong.vitesse,span.vitesse')&&!next.querySelector('.vitalité,.dégâts,.bestiaire-champ'))||
      (next?.nodeType===3&&/^\s*vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:\s*$/i.test(next.data)&&is(step(next),'strong.vitesse,span.vitesse'))||
      (is(next,'em,i,span')&&/^vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:?$/i.test(next.textContent.trim())&&is(step(next),'strong.vitesse,span.vitesse')));
    const mentions=unknown&&is(next,'span[style]')&&next.attributes.length===1&&
      /^font-size:\s*1px;\s*line-height:\s*normal;?$/i.test(next.getAttribute('style'))&&
      next.children.length&&Array.from(next.childNodes).every(n=>blank(n)||is(n,'a.mentiontag')&&!n.children.length&&
        /^@\S/.test(n.textContent))&&!step(next);
    if(unknown&&(!is(owner,'.combat-séparation,.bestiaire-séparation')||!simpleRule(owner)||!visibleMarker(owner,root)||
      next&&!mentions))return;
    if(!sibling&&!limit&&!teamAfter&&!mentions&&!(totem&&!fiche&&totemInitiative(next,root)))return;
    const nodes=range(name,tail.last);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n!==hp&&
       (n.querySelector('.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')||
        Array.from(n.querySelectorAll(vital)).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v))))return;
    return {name,healthOnly:true,auxiliary:true,noPortrait:!!totem,out:ko(hp.textContent),health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,...tail};
  }

  function readAuxiliaries(root,fiche){
    const attested=Array.from(root.querySelectorAll('[data-fdc],.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe')).some(n=>
      originals.has(n)||active(n)&&!concealed(n,root)&&(!is(n,'.titre')||isCombatTitle(n.textContent)));
    if(attested)for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=readHealthOnly(root,hp,fiche)||fallenInvocation(root,hp,fiche);
      if(card)build(card);
    }
  }
  function deathText(name){
    const t=name.nextSibling;
    return t?.nodeType===3 && /^\s*:\s*(mort(?:e)?|k\s*\.?\s*o\.?)\s*$/i.exec(t.data);
  }
  function readDeaths(root){
    for(const name of root.querySelectorAll('strong[class]')){
      const match=deathText(name);
      if(!match||!bareName(name)||!visibleMarker(name,root)||name.closest(strike))continue;
      const text=name.nextSibling,label=step(text),parent=text.parentNode;
      if(!is(label,header)||trim(label.textContent)!=='vitesse')continue;
      const hp=root.ownerDocument.createElement('span');
      hp.className='vitalité';hp.textContent=match[1];
      text.replaceWith(hp);
      try{
        const card=parse(hp,root);
        if(!card||card.nodes[1]!==hp)continue;
        const group=build(card);
        const original=originals.get(group).nodes;
        original[original.indexOf(hp)]=text;
      }finally{if(hp.parentNode===parent)hp.replaceWith(text)}
    }
  }
  function readTrapped(root){
    for(const item of root.querySelectorAll(liSelector)){
      if(displayHidden(item)||!is(item.parentElement,'div')||item.parentElement.closest(excluded)||
         item.closest('ul,ol')||!is(step(item),liSelector))continue;
      const hp=item.querySelector(vital),name=hp?.previousElementSibling;
      if(!hp||hp.parentElement!==item||!bareName(name)||item.querySelectorAll(vital).length!==1)continue;
      const intro=step(name,'previousSibling');
      if(!is(intro,'em,i')||displayHidden(intro)||!readableChildren(intro)||!/\bcommenc(?:e|ent)\s+le\s+combat[.!]?\s*$/i.test(intro.textContent))continue;
      let last=item.lastElementChild;
      while(line(last))last=last.previousElementSibling;
      if(!is(last,header)||!/^capacités? spéciales?$/.test(trim(last.textContent))||step(last))continue;
      const tail=range(name,item.lastChild);
      if(!tail.length||unsafe(tail))continue;
      item.after(...tail);
      let group;
      try{
        const card=parse(hp,root);
        if(!card?.loose)continue;
        group=build(card);
        originals.get(group).trapped={listItem:item,tail};
      }finally{if(!group)item.append(...tail)}
    }
  }

  function readSpecialFighters(root){
    if(root.querySelector('li.capacité_spéciale .vitalité'))readTrapped(root);
    if(Array.from(root.querySelectorAll('strong[class]')).some(n=>deathText(n)))readDeaths(root);
  }
  function sharkArchive(hp,root,bar){
    const name=bar.previousSibling,box=name?.firstChild,mark=box?.firstChild;
    const frame=bar.parentElement,title=frame.querySelector('.titre');
    if(!is(frame,'div')||!exactTurn(root,'requinBarre',true)||!newFormatAllowed(hp)||publishedBefore2024(root)||
       frame.parentElement!==root||!is(title,'div.titre')||title.parentElement!==frame||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(title,root)||title.children.length||
       !/^Homme-requin contre Constantïn T[2-5]$/.test(title.textContent.trim())||
       !is(name,'strong.bestiaire')||name.attributes.length!==1||name.childNodes.length!==1||
       !is(box,'span')||box.attributes.length||box.childNodes.length!==1||
       !is(mark,'strike')||mark.attributes.length||mark.children.length||key(mark.textContent)!=='homme-requin'||
       !range(title,name).length||!visibleMarker(name,root)||bar.attributes.length||
       !visibleMarker(bar,root)||bar.childNodes.length!==10)return;
    const [colon,pv,br,speed,sep,v,br2,damage,sep2,d]=bar.childNodes;
    const caption=(n,text)=>is(n,'span.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&key(n.textContent)===text;
    const number=(n,kind)=>is(n,'strong')&&n.className===kind&&n.attributes.length===1&&
      !n.children.length&&/^[1-9]\d{0,7}$/.test(n.textContent.trim());
    const gap=bar.nextSibling,label=gap?.nextSibling,end=label?.nextSibling,space=end?.nextSibling;
    const list=space?.nextSibling,li=list?.firstChild;
    if(pv!==hp||![colon,sep,sep2,end].every(n=>abilityText(n,/^:$/))||
       ![br,br2,gap,space].every(n=>line(n)&&!n.attributes.length)||
       !number(hp,'vitalité')||!caption(speed,'vitesse')||!number(v,'vitesse')||
       !caption(damage,'dégâts')||!number(d,'dégâts')||!caption(label,'capacités spéciales')||
       !visibleMarker(label,root)||!is(list,'ul')||list.attributes.length||list.childNodes.length!==1||
       !is(li,'li')||li.className!=='capacité_spéciale imblocable'||li.attributes.length!==1||
       !visibleForHUD(li,true)||concealed(list,root,true)||rawOpening.test(list.textContent)||
       !is(li.firstChild,'em')||!/^Renfort\s*:\s*\S/.test(li.textContent.trim())||
       Array.from(li.querySelectorAll('*')).some(n=>!is(n,'em')||n.attributes.length))return;
    const nodes=range(name,list);
    if(!nodes.length||unsafe(nodes))return;
    const witness=root.ownerDocument.querySelector('#p156439.post .postbody');
    const start=witness?.querySelector('.titre'),proof=start&&step(start,'previousSibling');
    const out=!!(start&&start.parentElement.parentElement===witness&&visibleMarker(start,witness)&&
      start.textContent.trim()==='Homme-requin contre Constantïn T2'&&!publishedBefore2024(witness)&&
      abilityText(proof,/^Constantïn tue l['’]homme requin\.$/i));
    const field=(kind,val,label)=>({kind,val,label,after:[],crossed:root.ownerDocument.createElement('s')});
    return {name,out,health:field('vitalité',hp),fields:[field('vitesse',v,speed),field('dégâts',d,damage)],
      nodes,parents:[bar],label,list};
  }

  function crossedArchive(hp,root){
    const block=hp.parentElement,value=hp.textContent.trim();
    if(is(block,'strike')&&block.firstElementChild===hp&&archiveHas(root,'requinBarre'))return sharkArchive(hp,root,block);
    if(!block||!zeroEffect.test(value)||hp.children.length||stat(hp)!=='vitalité'||hp.closest('li,ul,ol'))return;
    const adjacent=is(block,strike)&&is(block.nextElementSibling,'ul')?block.nextElementSibling:null;
    if(value!=='0'&&!adjacent)return;
    const colored=is(block,'font[color]')&&/^#ff0000$/i.test(block.getAttribute('color'));
    const nested=colored||is(block,'div')&&block.className==='combat-vaincu';
    const bar=nested?block.parentElement:block,outer=bar?.parentElement;
    if(!is(bar,strike)||bar.attributes.length||!is(outer,'span')||outer.attributes.length||
       outer.firstChild!==bar||outer.closest(strike)||nested&&(block.attributes.length!==1||
       bar.firstChild!==block||bar.lastChild!==block||outer.lastChild!==bar)||
       !visibleMarker(hp,root)||!newFormatAllowed(hp)||!archiveContext(root,true)||
       !Array.from(root.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&/\b(?:contre|vs)\b/i.test(n.textContent)))return;
    const name=hp.previousElementSibling,mark=block.firstChild;
    if(!bareName(name)||name.children.length||!visibleMarker(name,root)||siegeEngine(name.textContent)||
       name.nextSibling?.nodeType!==3||name.nextSibling.nextSibling!==hp||
       !/^\s*:\s*$/.test(name.nextSibling.data)&&!(/:\s*$/.test(name.textContent)&&!name.nextSibling.data.trim()))return;
    const parents=[block];
    if(mark!==name){
      if(!is(mark,'i')||mark.className!=='icon boss'||mark.attributes.length!==2||mark.childNodes.length||
         mark.getAttribute('title')!=='{BOSS}'||!visibleMarker(mark,root)||mark.nextElementSibling!==name||
         !range(mark,name).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim()))return;
      parents.push(name);
    }
    const health=readField(hp,null,'vitalité'),fields=[];
    let prior=health;
    for(const kind of ['vitesse','dégâts']){
      const label=step(prior.end),val=step(label);
      if(!line(prior.end.nextSibling)||!is(label,header)||trim(label.textContent)!==kind||
         label.children.length||!visibleMarker(label,root)||label.nextSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==val||
         stat(val)!==kind||val.children.length||integer(val.textContent)===null||!visibleMarker(val,root))return;
      prior=readField(val,label,kind);
      fields.push(prior);
    }
    if([health,...fields].some(f=>f.after.length&&!/^\s*\(\s*[-−]\s*\d+\s+par\s+tour\s*\)\s*$/i.test(f.after.map(n=>n.textContent).join(''))))return;
    let tail={none:true},nodes=[outer];
    const end=step(prior.end);
    if(adjacent){
      nodes=range(bar,adjacent);
      if(publishedBefore2024(root)||!is(end,header)||end.children.length||trim(end.textContent)!=='capacités spéciales'||
         !visibleMarker(end,root)||!line(prior.end.nextSibling)||step(end)||
         adjacent.attributes.length||concealed(adjacent,root,true)||adjacent.querySelector('ul,ol,li li')||
         rawOpening.test(adjacent.textContent)||
         nodes.slice(1,-1).some(n=>n.nodeType!==3||n.data.trim()))return;
      if(Array.from(adjacent.querySelectorAll('*')).some(n=>!n.closest('dl.codebox.spoiler')&&
         concealed(n,n.parentElement,true)))return;
      const entry=n=>neutralBreak(n)||is(n,liSelector)&&visibleForHUD(n,true)&&n.textContent.trim();
      if(!Array.from(adjacent.childNodes).every(n=>entry(n)||is(n,strike)&&!n.attributes.length&&
         Array.from(n.childNodes).every(entry)))return;
      tail=readAbilityList(end,adjacent,trim(end.textContent),{combat:true,wrapped:true});
      if(!tail||tail.none||tail.partial||tail.last!==adjacent)return;
    }else if(colored){
      if(!is(end,header)||trim(end.textContent)!=='capacités spéciales'||!visibleMarker(end,root))return;
      tail=abilities(end,prior.end,true);
      if(!tail||tail.none||step(tail.last))return;
    }else if(end)return;
    if(!nested&&!adjacent){
      const box=bar.nextSibling;
      if(!is(box,'div')||box.className!=='sans_br'||box.attributes.length!==1)return;
      const title=box.firstChild,label=title?.firstChild,list=step(title);
      if(!is(title,strike)||title.attributes.length||!is(label,header)||label.children.length||
         trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||step(label)||
         !is(list,'ul')||list.attributes.length||step(list)||!is(list.firstChild,strike)||
         list.firstChild.attributes.length||!list.firstChild.querySelector(liSelector))return;
      const items=Array.from(list.childNodes).filter(n=>!neutralBreak(n));
      if(items.length>2||!Array.from(items[0].childNodes).every(n=>neutralBreak(n)||is(n,liSelector))||
         items[1]&&(!is(items[1],'li')||items[1].attributes.length||!is(items[1].firstChild,'u')||
         !/^butin\s*\?$/i.test(items[1].firstChild.textContent.trim())))return;
      tail=readAbilityList(label,list,trim(label.textContent),{combat:true,wrapped:true});
      if(!tail||tail.none||tail.last!==list)return;
      parents.push(title,box);
      if(outer.lastChild!==box){
        const next=step(box);
        if(!line(box.nextSibling)||!bareName(next)||stat(step(next))!=='vitalité')return;
        nodes=[bar,box];
      }
    }
    if(unsafe(nodes))return;
    return {...tail,nodes,name,out:true,health,fields,parents,nameMark:mark!==name?mark:null,colored:colored?block:null};
  }
  function buildRoster(root,{block,fiche,round,vulture}){
    if(fiche)repairProfileInvocation(root);
    const expedition=expeditions.get(root);
    if(!expedition)readSpecialFighters(root);
    for(const hp of expedition?.actors||Array.from(root.querySelectorAll(vital))){
      const card=manorCards.get(hp)||parse(hp,root,block,fiche,round)||(!fiche&&crossedArchive(hp,root));
      if(card&&vulture?.counter===hp)card.health=captureGauge(hp,'vies','Vies :',true);
      if(card)build(card);
    }
    if(expedition){
      if(!expedition.skarn)completeDungeon(root);
      if(Array.from(expedition.actors).some(hp=>!hp.closest('[data-fdc]')))partialArchives.add(root);
      return ownedCards(root);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readPlainCamp(card);
    readAuxiliaries(root,fiche);
    for(const card of root.querySelectorAll('[data-fdc]'))readProtections(card,vulture);
    if(!fiche)isolatedMirages(root);
    if(round)roundProtections(root);
    if(!fiche&&specializations.has(root)&&archiveHas(root,'specialisationsKashay')&&
       (incomplete(root)||root.querySelector('[data-fdc][data-partial]')||
       Array.from(root.querySelectorAll(header)).some(n=>active(n)&&/^(capacités spéciales|bonus|malus)$/.test(trim(n.textContent)))))
      partialArchives.add(root);
    return ownedCards(root);
  }
  const official=/^vitesse(?: totale)? (?:de l'|d'|de |)équipe$/i;
  const plainTeam=/^(vitesse[^:\n]{1,80}\s*:\s*)(\d[\d \u00a0\u202f]*|auto)$/i;
  const named=/^(?:[Vv]itesse|VITESSE) (?:des? |du |de la |de l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u;
  const sideSpeed=/^vitesse(?: totale)? (?:du (?:joueur|groupe)|des (?:joueurs|ennemis|alliés|adversaires)|de la (?:gargoulue|meute)|(?:de l'|d')équipe(?: ennemie| adverse| alliée| des (?:joueurs|ennemis|alliés|adversaires)))$/i;
  function groupLabel(text,explicit,combat){
    const t=text.trim().replace(/\s*:\s*$/,'');
    if(!t||t.length>90)return false;
    if(explicit||official.test(trim(t)))return true;
    if(!combat)return false;
    if(/^(?:vitesse totale des lunatiques|vitesse totale des dé-non-pouillés méchants mobs)$/.test(trim(t))&&
       archiveHas(combat,'manoir')&&!publishedBefore2024(combat))return true;
    if(named.test(t)||sideSpeed.test(trim(t))||/^vitesse tt de l'équipe$/i.test(trim(t))||
       /^[Vv]itesse de la team [A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u.test(t))return true;
    const lower=/^vitesse des ([\p{L}][\p{L}\d’' .-]{1,60})$/iu.exec(t);
    if(!lower)return false;
    const label=' '+key(lower[1])+' ';
    return Array.from(combat.querySelectorAll('[data-fdc-title]')).some(el=>
      ornaments.has(el)&&(' '+key(el.textContent).replace(/[\[\]():,;!?]+/g,' ')+' ').includes(label));
  }
  function pairedTotals(value,combat){
    const block=value.parentElement,title=block.firstElementChild;
    if(!combat||!is(title,'div.titre:not([data-fdc-title])')||title.children.length||title.textContent.length>180||
       !visibleMarker(title,combat)||block.closest('li,ul,ol,s,del,strike'))return false;
    const sides=key(title.textContent).split(' contre ').map(s=>
      /^les ([\p{L}'-]{2,36})(?: (?:de |des |du |d')[\p{L} '’-]+)?$/u.exec(s)?.[1]);
    if(sides.length!==2||!sides[0]||!sides[1]||sides[0]===sides[1])return false;
    const children=Array.from(block.children);
    const rows=children.filter(n=>is(n,fast+',[data-fdc-team]'));
    const dividers=children.filter(n=>is(n,'.combat-séparation,.bestiaire-séparation,.titre2,hr,[data-fdc-versus]'));
    if(children.some(n=>n!==title&&is(n,'.titre'))||rows.length!==2||!rows.includes(value)||dividers.length!==1||
       ornaments.get(dividers[0])?.attr!=='data-fdc-versus'||
       step(rows[0])!==children.find(n=>is(n,'[data-fdc]'))||
       children.indexOf(rows[0])>children.indexOf(dividers[0]))return false;
    const automatic=key(value.textContent)==='auto';
    for(const [i,row] of rows.entries()){
      const state=originals.get(row);
      const speed=state?.value||row,label=state?.nodes[0]||row.previousSibling;
      const start=state?row:label,next=step(row);
      if(!is(speed,fast)||stat(speed)!=='vitesse'||speed.children.length||speed.textContent.length>48||
         (automatic?key(speed.textContent)!=='auto':integer(speed.textContent)===null)||
         (state?state.root!==combat:!visibleMarker(speed,combat))||
         label?.nodeType!==3||trim(label.data)!=='vitesse des '+sides[i]||!/:\s*$/.test(label.data)||
         !line(start.previousSibling)||i===1&&step(start,'previousSibling')!==dividers[0]||
         !line(row.nextSibling)||!is(next,'[data-fdc]')||!originals.has(next)||
         !next.querySelector('.fdc-head > .fdc-stats > .vitesse'))return false;
    }
    return true;
  }
  function historicalTotal(value,label,combat){
    if(!combat||label?.nodeType!==3||value.children.length||value.textContent.length>48||
       (key(value.textContent)!=='auto'&&integer(value.textContent)===null)||
       value.closest('li,ul,ol,blockquote,code,pre')||label.data.length>90||!/:\s*$/.test(label.data))return;
    let text=label.data;
    while(label.previousSibling?.nodeType===3&&text.length<=90){
      label=label.previousSibling;
      text=label.data+text;
    }
    if(!line(label.previousSibling)||text.length>90)return;
    const suffix=value.nextSibling;
    const end=suffix?.nodeType===3&&/^\s*\.?\s*$/.test(suffix.data)?suffix:value;
    const card=step(end);
    if(!line(end.nextSibling)||!is(card,'[data-fdc]')||!originals.has(card)||
       !card.querySelector('.fdc-head > .fdc-stats > .vitesse'))return;
    const caption=trim(text);
    const team=/^vitesse (?:de l'équipe technologique|de équipe_[ab]|cumulée de l'équipe [\p{L}][\p{L}'-]{1,35})$/u.test(caption);
    const company=/^vitesse d'([\p{L}][\p{L}' -]{1,46}) & co$/u.exec(caption);
    const solo=caption==='vitesse de la fille'&&card.dataset.personnage==='ehawee'&&
      integer(value.textContent)!==null&&archiveHas(value.closest('.postbody'),'noteEhawee');
    if(!team&&!solo&&(!company||company[1]!==card.dataset.personnage))return;
    if(Array.from(combat.querySelectorAll('[data-fdc-versus]')).some(el=>ornaments.get(el)?.attr==='data-fdc-versus'))
      return {label,period:end!==value&&end.data.trim()==='.'?end:null};
  }
  function teamLine(value,root,combat){
    if(stat(value)!=='vitesse'||value.closest(strike)||!visibleMarker(value,root))return;
    const el=value.parentElement;
    if(!el)return;
    const explicit=el.matches('.vitesse-equipe')||value.matches('.vitesse-equipe');
    let nodes, split=false, period=null;
    const prefix=Array.from(el.childNodes).slice(0,Array.from(el.childNodes).indexOf(value));
    if(el!==root && el.matches('em,i,span,div,p,b,.vitesse-equipe') &&
        el.querySelectorAll(fast).length===1 && !el.querySelector('br,ul,ol,div,hr,img,.vitalité,.dégâts,code,blockquote') &&
        el.textContent.trim().endsWith(value.textContent.trim()) && !value.nextElementSibling &&
        groupLabel(prefix.map(n=>n.textContent).join(''),explicit,combat)){
      nodes=[el];
    }else{
      let label=step(value,'previousSibling');
      const heading=combat&&is(label,header)&&!label.children.length&&
        (groupLabel(label.textContent,false,combat)||
         /^[Vv]itesse (?:du|des) [\p{L}’' -]{2,45} de (?:la |l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}’' -]{1,35}$/u.test(label.textContent.trim())||
         /^vitesse des [\p{L}’'-]{2,36}$/iu.test(trim(label.textContent)));
      if(!heading){
        if(!label||!(is(label,'em,i,b,.vitesse-equipe')||label.nodeType===3))return;
        const marked=is(label,'.vitesse-equipe')||value.matches('.vitesse-equipe');
        if(!groupLabel(label.textContent,marked,combat)&&
           !(label.nodeType===3&&key(label.data).startsWith('vitesse des ')&&pairedTotals(value,combat))){
          const old=historicalTotal(value,label,combat);
          if(!old)return;
          ({label,period}=old);
        }
      }
      nodes=range(label,value);
      if(nodes.some(line))return;
      split=true;
    }
    if(!nodes.length||unsafe(nodes)||value.textContent.length>48)return;
    const caption=split?nodes.slice(0,-1):prefix;
    if(caption.some(n=>n.nodeType===1&&(!visibleMarker(n,root)||is(n,strike)||n.querySelector(strike))))return;
    const note=split&&trim(nodes[0].textContent)==='vitesse du groupe'&&value.nextSibling;
    const suffix=note?.nodeType===3&&/^\s*\([+−-]\d+%?(?:\/t(?:our)?)?\)\s*$/i.test(note.data)&&
      line(note.nextSibling)&&integer(value.textContent)!==null?note:period;
    return banner(root,nodes,split,value,null,suffix);
  }
  function banner(root,nodes,split,value,plain,suffix){
    const wrap=replaceGroup(suffix?[...nodes,suffix]:nodes,'data-fdc-team');
    const data=originals.get(wrap);
    data.root=root;
    const doc=wrap.ownerDocument;
    if(split){
      const row=doc.createElement('span');
      if(plain){
        const v=doc.createElement('strong');
        v.className='vitesse';v.textContent=plain[2];
        if(nodes.length===2)row.append(nodes[0]);
        row.append(plain[1],v);value=v;
      }else{
        const caption=doc.createElement('span');
        caption.append(...nodes.slice(0,-1));
        row.append(caption,value);
        if(suffix)row.append(suffix);
      }
      wrap.append(row);
    }else wrap.append(...nodes);
    data.value=value;
    data.published=value.textContent.trim();
    return wrap;
  }
  function* following(node,root){
    let n=node;
    while(n && n!==root){
      if(!n.nextSibling){n=n.parentNode;continue}
      n=n.nextSibling;
      while(is(n,'em,i,b,span') && !is(n,'[data-fdc-sep],.combat-séparation') &&
          !is(n,excluded) && n.querySelector('[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,[data-fdc-versus],[data-fdc-camp]') && n.firstChild)n=n.firstChild;
      yield n;
    }
  }

  function teamBanners(root,cards){
    const combat=cards.length>=2&&root.querySelector('.combat-séparation,[data-fdc-versus],[data-fdc-rule],[data-fdc] + hr,.titre')?root:null;
    const fresh=[];
    for(const speed of Array.from(root.querySelectorAll(fast))){
      if(speed.closest('[data-fdc]'))continue;
      const t=teamLine(speed,root,combat);
      if(t)fresh.push(t);
    }
    if(cards.length)for(const e of root.querySelectorAll('em,i,.vitesse-equipe')){
      if(e.children.length||e.closest('[data-fdc]')||!active(e)||e.closest(strike)||concealed(e,root))continue;
      const tail=e.nextSibling;
      if(tail?.nodeType===3&&(!e.previousSibling||line(e.previousSibling)||
         is(e.previousSibling,'.titre,[data-fdc-title],[data-fdc],[data-fdc-camp],[data-fdc-versus],.combat-séparation,.bestiaire-séparation,hr'))&&line(tail.nextSibling)&&
         groupLabel(e.textContent,e.matches('.vitesse-equipe'),combat)){
        const pair=/^(\s*:\s*)(\d[\d \u00a0\u202f]*|auto)\s*$/i.exec(tail.data);
        if(pair&&(integer(pair[2])!==null||key(pair[2])==='auto')){
          fresh.push(banner(root,[e,tail],true,null,pair));continue;
        }
      }
      const match=e.textContent.trim().match(plainTeam);
      if(!match||!groupLabel(match[1],e.matches('.vitesse-equipe'),combat))continue;
      fresh.push(banner(root,[e],true,null,match));
    }
    return {combat,fresh};
  }
  function teamBeforeCard(root,card,{combat,fresh}){
    compactAfterRule(card);
    const prior=step(card,'previousSibling');
    if(prior?.nodeType===3&&!concealed(card,root)&&(line(prior.previousSibling)||!prior.previousSibling)){
      const plain=prior.textContent.trim().match(plainTeam);
      if(plain&&groupLabel(plain[1],false,combat))fresh.push(banner(root,[prior],true,null,plain));
    }
  }
  const teamLoot=n=>isLoot(n);
  const inlineDivider=n=>is(n,'div[align="center"]')&&!n.children.length&&
    n.attributes.length===1&&/^\s*[-–—]{3,}\s*$/.test(n.textContent);
  const skip=n=>line(n)||blank(n)||separator(n)||effect(n)||legends.has(n)||teamLoot(n)||inlineDivider(n)||
    (is(n,'[data-fdc-sep]')&&originals.has(n))||
    (is(n,'img[data-fdc-lame]')&&ornaments.has(n))||
    (is(n,'div.clear')&&!n.children.length&&!n.textContent.trim());
  function teamScope(team,root){
    for(let n=team.parentElement;n&&n!==root;n=n.parentElement){
      if(is(n,'div,p,section,article,li,td,th,fieldset,aside,center,dd')&&n.querySelector('[data-fdc]'))return n;
    }
    return root;
  }
  function calculationScope(team,scope,root){
    if(scope===root||!is(scope,'div'))return scope;
    const title=scope.querySelector(':scope > [data-fdc-title]')||
      (is(scope,'.convergence')&&scope.querySelector(':scope > h1'));
    if(!title||!(title.compareDocumentPosition(team)&4)||
       !(ornaments.get(title)?.attr==='data-fdc-title'||is(title,'h1')&&visibleMarker(title,root)))return scope;
    for(const n of following(scope,root)){
      if(boundary(n))return is(n,'u,b')||ambiguousBoundary(n,root)?root:scope;
      if(n.nodeType===1&&(is(n,'[data-fdc],'+vital)||n.querySelector('[data-fdc],'+vital)))return root;
    }
    return scope;
  }
  function penaltyList(label,root){
    if(!is(label,'span.bestiaire-champ')||boundary(label)||label.children.length||trim(label.textContent)!=='malus'||
       !visibleMarker(label,root))return;
    const colon=label.nextSibling,box=colon?.nextSibling;
    if(colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(box,'div.sans_br')||
       !visibleMarker(box,root)||box.className!=='sans_br'||box.attributes.length!==1||box.children.length!==1)return;
    const list=box.firstElementChild;
    if(!is(list,'ul')||list.attributes.length||!list.querySelector('li.malus')||
       ![box,list].every(parent=>Array.from(parent.childNodes).every(n=>n.nodeType===1||blank(n))))return;
    for(const n of list.querySelectorAll('*')){
      if(line(n)&&!n.attributes.length)continue;
      if(is(n,'li.malus')&&n.className==='malus'&&n.attributes.length===1&&n.parentElement===list&&
         n.textContent.trim()&&!versus(n.textContent))continue;
      if(is(n,'em')&&is(n.parentElement,'li.malus')&&(!n.attributes.length||
         n.attributes.length===1&&n.className==='convergence-color')&&!versus(n.textContent))continue;
      return;
    }
    return box;
  }
  function simpleSpeed(speed){
    if(speed.matches('.stat-bonus,.stat-malus,.récompense')||
       speed.querySelector('s,del,strike,.fdc-note,.stat-bonus,.stat-malus,.récompense,br,img,.image-absente,sub,sup'))return false;
    let layer=speed;
    while(layer.nodeType===1){
      const parts=Array.from(layer.childNodes).filter(n=>n.nodeType===3?n.data.trim():
        n.nodeType===1&&!(is(n,'.fdc-ward')&&!n.childNodes.length));
      if(parts.every(n=>n.nodeType===3))return true;
      if(parts.length!==1||!is(parts[0],'strong,span,font,b,i,em,u,small')||concealed(parts[0],layer,true))return false;
      layer=parts[0];
    }
    return true;
  }
  function ambiguousBoundary(n,root){
    if(n?.nodeType===3)return !root.contains(n)||concealed(n,root,true)||
      !!n.parentElement.closest(excluded+','+strike);
    if(n?.nodeType!==1||is(n,'.signature,.post-signature,.signature_div'))return false;
    if(is(n,'[data-fdc-team]')&&!originals.has(n))return true;
    if(is(n,'[data-fdc-camp],[data-fdc-versus]')&&!ornaments.has(n))return true;
    if(concealed(n,root,true)||n.closest('[data-fdc-ignore],s,strike,del'))return true;
    return Array.from(n.querySelectorAll('*')).some(child=>
      concealed(child,n,true)||is(child,'[data-fdc-ignore],s,strike,del'));
  }
  function internalPlayerDivider(n,team,scope){
    if(!is(n,'div.bestiaire-séparation[data-fdc-rule]')||n.textContent.trim()||!ornaments.has(n)||
       !/^vitesse des (?:joueurs|aventuriers)\s*:/i.test(key(team.textContent)))return false;
    let members=0;
    for(const after of following(n,scope)){
      if(is(after,'[data-fdc-team]'))return false;
      if(is(after,'div.bestiaire-séparation[data-fdc-rule]')&&!after.textContent.trim()&&ornaments.has(after))continue;
      if(opposition(after)&&versus(after.textContent)&&ornaments.has(after))return members>0;
      if(boundary(after))return false;
      if(is(after,'[data-fdc][data-health-only]')&&originals.has(after))return null;
      if(skip(after))continue;
      if(!is(after,'[data-fdc]')||!originals.has(after))return false;
      const actor=after.querySelector('.fdc-head > strong'),profile=getProfile(after.dataset.personnage);
      if(is(actor,'.invocation'))return null;
      if(after.dataset.fdcEffect||!after.querySelector('.fdc-head > .fdc-stats > .vitesse'))return false;
      if(!actor||is(actor,'.bestiaire,.bestiaire-nom,.bestiaire-créature,.créature,.creature,.monstre,.boss,.pnj')||
         profile&&profile.category!=='joueur'&&!extraActor(profile.category))return false;
      members++;
    }
    return false;
  }
  function extraActor(category){return category==='compagnon'||category==='familier'}
  function compare(team){
    const state=originals.get(team);
    const published=state?.published??team.querySelector(fast)?.textContent.trim()??'';
    const members=[];
    const result=(total,reason='')=>({published,members,total,reason,automatic:key(published)==='auto'});
    if(!state?.root||!state.root.contains(team))return result(null,'groupe');
    if(partialArchives.has(state.root))return result(null,'lecture partielle');
    const masked=themeMask(state.root);
    if(maskedField(team,masked))return result(null,'groupe');
    let uncertain='',sum=0;
    let trailingLoot=false;
    const block=teamScope(team,state.root),scope=calculationScope(team,block,state.root);
    let penaltyEnd;
    for(const n of following(team,scope)){
      if(penaltyEnd){if(n===penaltyEnd)penaltyEnd=null;continue}
      if(members.length&&is(n,'span.bestiaire-champ')){
        penaltyEnd=penaltyList(n,state.root);
        if(penaltyEnd)continue;
      }
      if(teamLoot(n)){trailingLoot=true;continue}
      if(is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim())){
        for(const after of following(n,scope)){
          if(is(after,'[data-fdc]')){uncertain='limite';break}
          if(boundary(after)&&!is(after,'u,b')){
            if(ambiguousBoundary(after,state.root))uncertain='limite';
            break;
          }
        }
        break;
      }
      if(boundary(n)){
        if(ambiguousBoundary(n,state.root)||maskedField(n,masked)){uncertain='limite';break}
        if(block.contains(n)){
          const internal=internalPlayerDivider(n,team,block);
          if(internal)continue;
          if(internal===null)uncertain='limite';
        }
        break;
      }
      if(trailingLoot&&is(n,'div[align="right"]')&&!n.textContent.trim()&&
         n.children.length===1&&is(n.firstElementChild,'img'))continue;
      if(skip(n))continue;
      if(!is(n,'[data-fdc]')||!originals.has(n)){uncertain='limite';break}
      trailingLoot=false;
      const speed=n.querySelector('.fdc-head > .fdc-stats > .vitesse');
      const name=n.querySelector('.fdc-head > strong');
      if(!speed||!name){uncertain='fiche';break}
      const s=speed.textContent.trim(),v=integer(s);
      const hp=n.querySelector('.fdc-head > .fdc-stats > .vitalité');
      const health=hp&&healthReading(hp);
      const offline=n.dataset.fdcOffline==='1'&&offlineStatus.test(health?.text);
      const out=n.dataset.ko==='1'||offline;
      if(maskedField(speed,masked)||maskedField(name,masked)||
         concealed(speed,state.root,true)||concealed(name,n,true))uncertain='modificateur';
      else if(!hp||maskedField(hp,masked)||health.uncertain||!offline&&offlineLabel.test(health.text))uncertain='vitalité';
      else if(n.dataset.retired==='1'&&!offline)uncertain='retrait';
      else if(!out){
        if(v===null||!simpleSpeed(speed))uncertain='modificateur';
        else sum+=v;
      }
      const member={name:name.textContent.trim(),out,speed:s};
      if(offline)member.offline=true;
      members.push(member);
    }
    if(!members.length)return result(null,'groupe');
    if(!Number.isSafeInteger(sum))uncertain='valeur';
    return uncertain?result(null,uncertain):result(sum);
  }

  function separateTeamCards(root,card){
    let sep=step(card);
    while(blade(sep)){
      decorate(sep,'data-fdc-lame');
      sep=step(sep);
    }
    if(!separator(sep))return;
    const next=following(card,root);
    let neighbor;
    for(const n of next){if(!skip(n)){neighbor=n;break}}
    if(!is(neighbor,'[data-fdc]')||!originals.has(neighbor))return;
    const marker=sep.ownerDocument.createElement('span');
    marker.dataset.fdcSep='1';originals.set(marker,{nodes:[sep],saved:[]});
    sep.before(marker);marker.append(sep);
  }
  function applyTeamTotals(fresh,fiche){
    for(const b of fresh){
      compactAfterRule(b);
      const s=originals.get(b);
      if(fiche||!s||key(s.published)!=='auto')continue;
      const r=compare(b);
      if(r.total===null||s.value.children.length){
        b.dataset.calcul='indisponible';continue;
      }
      s.saved.push([s.value,Array.from(s.value.childNodes)]);
      s.value.textContent=String(r.total);
      b.dataset.calcul='auto';
    }
  }
  const versus=s=>/^(contre|versus|vs\.?)\s*:?$/i.test((s||'').trim());
  const legacyRule='.bestiaire-séparation';
  const inlineRule=n=>is(n,'div[style],center[style]')&&
    /(?:^|;)\s*border-bottom\s*:\s*\d+(?:\.\d+)?px\s+solid\b/i.test(n.getAttribute('style'))&&versus(n.textContent);
  const simpleRule=n=>Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,center,div[align],div:not([class])')&&
    Array.from(el.attributes).every(a=>a.name==='align'||a.name==='style'));
  const opposition=n=>is(n,'div.titre2,div.combat-séparation,div.bestiaire-séparation')||inlineRule(n);
  const historical='div.titre2,div.combat-séparation,div.bestiaire-séparation,div[style],center[style]';
  const boundary=n=>is(n,'.combat-séparation,.bestiaire-séparation,[data-fdc-camp],[data-fdc-versus],hr,[data-fdc-team],.signature,.post-signature,.signature_div') ||
    ((n?.nodeType===3||is(n,'div[align="center"]'))&&originals.get(step(n,'previousSibling'))?.mirageEnd===n)||
    (is(n,'.titre2')&&versus(n.textContent))||inlineRule(n)||
    (is(n,'img')&&(versus(n.getAttribute('alt'))||versus(n.getAttribute('title')))) ||
    ((n?.nodeType===3||is(n,'em,b,i,strong,span'))&&versus(n.textContent)) ||
    (is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim()));
  function forumMention(mention,root){
    return is(mention,'a.mentiontag')&&visibleMarker(mention,root)&&!mention.children.length&&
      Array.from(mention.classList).every(c=>['mentiontag','tooltipstered'].includes(c))&&
      Array.from(mention.attributes).every(a=>['class','href','rel','data-id'].includes(a.name))&&
      /^@\S.{0,75}$/.test(mention.textContent.trim())&&/^\/u[1-9]\d*$/.test(mention.getAttribute('href')||'');
  }
  let currentForums;
  function withForumContext(root,read){
    const previous=currentForums;
    currentForums={document:root.ownerDocument,paths:filsAriane(root.ownerDocument)};
    try{return read()}
    finally{currentForums=previous}
  }
  const blockedSource=archiveBlockers+','+combatCards;
  function newFormatAllowed(n,rendered=false){
    if(n?.nodeType!==1||n.closest(rendered?archiveBlockers:blockedSource))return false;
    const paths=currentForums?.document===n.ownerDocument?currentForums.paths:filsAriane(n.ownerDocument);
    return !paths.some(fil=>fil.some(id=>/^(?:309|31[0-7]|337)$/.test(id)));
  }
  function attestedDefeat(hp,name,root){
    if(!name||!root||!/^atomisé(?:e)?$/i.test(hp.textContent.trim())||
       !hp.querySelector(strike)||name.textContent.trim().length>100)return false;
    const prefix=key(name.textContent)+' est ko';
    if(!Array.from(root.querySelectorAll('.titre,.titrerace')).some(n=>visibleMarker(n,root)&&isCombatTitle(n.textContent)))return false;
    return [root,...root.querySelectorAll('*')].some(n=>active(n)&&Array.from(n.childNodes).some(t=>
      t.nodeType===3&&!rawProtected?.has(t)&&key(t.data).includes(prefix)));
  }
  function legacyTriplet(hp,enclosed=false){
    if(!is(hp,vital))return;
    const name=hp.previousElementSibling;
    const unknown=enclosed&&is(name,'.bestiaire-nom')&&!hp.children.length&&/^\?{2,3}$/.test(hp.textContent.trim());
    const barred=enclosed&&is(name,'.bestiaire-nom')&&is(name.parentElement,strike)&&
      !hp.children.length&&/^[\p{L} ’'-]{1,48}$/u.test(hp.textContent.trim());
    const atomized=enclosed&&hp.querySelector(strike)&&/^atomisé(?:e)?$/i.test(hp.textContent.trim());
    if(!bareName(name)||displayHidden(name)||displayHidden(hp)||name.textContent.trim().length>150||hp.previousSibling?.nodeType!==3||
       !/^\s*:\s*$/.test(hp.previousSibling.data)||step(name)!==hp||!line(name.previousSibling)&&
       !(enclosed&&(!name.previousSibling&&is(name.parentElement,strike)||
         blank(name.previousSibling)&&line(name.previousSibling.previousSibling)))||
       !unknown&&!barred&&!atomized&&!/\d/.test(hp.textContent)&&!ko(hp.textContent)&&!attestedDefeat(hp,name,hp.closest('.postbody')))return;
    let last=readField(hp,null,'vitalité').end,label=step(last),speed=false,damage=false;
    const frame=name.parentElement;
    if(enclosed&&!label&&is(frame,strike)&&!frame.attributes.length&&frame.firstChild===name&&frame.lastChild===hp&&
       is(frame.parentElement,'span')&&!frame.parentElement.attributes.length&&frame.parentElement.childNodes.length===1){
      last=frame.parentElement;label=step(last);
    }
    if(is(label,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(label.querySelector(':scope > dt')?.textContent.trim()||'')&&
       !unsafe([label])){last=label;label=step(last)}
    for(let i=0;i<5&&is(label,header);i++){
      const val=step(label),kind=stat(val),caption=trim(label.textContent);
      if(!kind||displayHidden(label)||displayHidden(val)||!range(last,label).some(line)&&!is(last,'dl.codebox.spoiler')||
         !/^\s*:\s*$/.test(range(label,val).slice(1,-1).map(n=>n.textContent).join(''))||
         !(/\d/.test(val.textContent)||unknown&&!val.children.length&&/^\?{2,3}$/.test(val.textContent.trim())||kind==='aura'&&/^(?:brisée|épuisée|dissipée|bloquée)$/i.test(val.textContent.trim())))break;
      if(kind==='aura'&&labels.aura.test(caption)&&!speed&&!damage){}
      else if(kind==='vitesse'&&caption==='vitesse'&&!speed&&!damage)speed=true;
      else if((kind==='dégâts'&&/^(dégâts?|absorption|soins?)$/.test(caption)||kind==='absorption'&&caption==='absorption')&&speed&&!damage)damage=true;
      else break;
      last=readField(val,label,kind).end;label=step(last);
    }
    return speed&&damage?{name,last}:null;
  }
  function independentArchive(root){
    return !root.querySelector(archiveLayouts+','+combatCards);
  }
  function archiveContext(root,rendered=false){
    return !!root&&root.matches('.postbody')&&!root.closest(excluded)&&
      !root.querySelector(archiveBlockers)&&
      Array.from(root.querySelectorAll(combatCards)).every(n=>rendered&&originals.has(n));
  }

  function combatDetail(label){
    const root=label.closest('.postbody');
    return archiveContext(root,true)&&active(label)&&!concealed(label,root)&&newFormatAllowed(label)&&
      !label.children.length&&label.attributes.length===1;
  }
  function vultureDuel(root,[owner,mirror,counter]){
    const block=owner.parentElement;
    if(!is(block,'div')||block.attributes.length||block.parentElement!==root||
       ![owner,mirror,counter].every(n=>n.parentElement===block&&is(n,'strong.vitalité')&&
         n.attributes.length===1&&n.classList.length===1&&!n.children.length)||
       !/^(?:1 vie|2 vies)$/.test(counter.textContent.trim())||!newFormatAllowed(root)||
       !archiveContext(root)||publishedBefore2024(root))return;
    const player=legacyTriplet(owner),bird=legacyTriplet(counter),copy=mirror.previousElementSibling;
    if(!player||!bird||!is(bird.name,'strong.bestiole')||key(bird.name.textContent)!=='vautour géant'||
       !is(copy,'strong.invocation')||copy.classList.length!==1||!visibleMarker(copy,root)||
       ![player,bird].every(row=>range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root))))return;
    const title=step(player.name,'previousSibling'),divider=step(bird.name,'previousSibling');
    const call=step(bird.last),end=step(call);
    if(![title,divider,end].every(n=>is(n,'div[align="center"]')&&n.attributes.length===1&&
       !n.children.length&&visibleMarker(n,root))||!/^_{8,}$/.test(divider.textContent.trim())||
       divider.textContent!==end.textContent)return;
    const turn=/^(.+) - vautour \/ t[12]$/.exec(key(title.textContent));
    if(!turn||turn[1]!==key(player.name.textContent)||!is(call,'li.capacité_spéciale.bloquée')||
       !simpleTitle(call.firstChild)||key(call.firstChild.textContent)!=='appel charognard'||
       !description(call.firstChild.nextSibling)||displayHidden(call)||!readableChildren(call))return;
    const heading=step(player.last),rows=range(heading,copy).slice(1,-1).filter(n=>!blank(n)&&!line(n));
    if(!abilityHeading(heading)||!visibleMarker(heading,root)||!rows.every(n=>is(n,liSelector)&&
       !displayHidden(n)&&readableChildren(n))||!rows.some(mirageAbility)||unsafe(range(title,end)))return;
    const value=mirror.textContent.trim(),suffix=mirror.nextSibling;
    if(value==='0'){
      if(!copy.children.length||!abilityText(suffix,/^KO$/)||step(suffix)!==divider)return;
    }else if(copy.children.length||!/^[1-9]\d{0,7}$/.test(value)||step(mirror)!==divider)return;
    return {mirror,counter,divider,effects:rows.length};
  }
  function detectEncounter(root,fiche,preview){
    const candidates=Array.from(root.querySelectorAll(vital)).filter(active);
    if(!candidates.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>active(n)&&deathText(n))){
      return null;
    }
    const heads=candidates.filter(n=>visibleMarker(n,root));
    const first=root.firstElementChild;
    const gallery=preview&&root.hasAttribute('aria-label')&&
      is(first,'span.titre[hidden]')&&!first.children.length&&first.textContent.trim()==='Combat';
    const proof=gallery||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      if(!visibleMarker(n,root))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return isCombatTitle(n.textContent)||(heads.length>=2&&(!fiche&&frostQuest(root,n)||dashedEncounter(n)||versusNames(n,root)));
      return n.textContent.length<128 && official.test(trim(n.textContent.split(':')[0]));
    })||heads.some(v=>{
      const name=v.previousElementSibling;
      if(!bareName(name)||!visibleMarker(name,root))return false;
      const prior=step(name,'previousSibling');
      const match=prior?.nodeType===3&&prior.textContent.trim().match(plainTeam);
      return match && official.test(trim(match[1])) && (line(prior.previousSibling)||!prior.previousSibling);
    });
    const separators=Array.from(root.querySelectorAll('div[align="center"]')).filter(n=>
      n.attributes.length===1&&!n.children.length&&/^[-–—]{2,}\s*(?:contre|versus|vs\.?)\s*[-–—]{2,}$/i.test(n.textContent.trim())&&visibleMarker(n,root));
    const needLegacy=!fiche&&!proof&&heads.length>=2&&root.querySelector(legacyRule);
    const completeHeads=(!needLegacy&&!separators.length)?[]:heads.filter(v=>{
      const name=v.previousElementSibling;
      if(v.closest('li,ul,ol')||!bareName(name)||!visibleMarker(name,root)||step(name)!==v)return false;
      const row=legacyTriplet(v);
      if(row)return range(name,row.last).every(n=>n.nodeType!==1||is(n,'dl.codebox.spoiler')||visibleMarker(n,root));
      const sl=step(v),speed=step(sl),dl=step(speed),damage=step(dl);
      return is(sl,header)&&trim(sl.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
        is(dl,header)&&['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))&&
        ['dégâts','absorption','soin'].includes(stat(damage))&&
        [sl,speed,dl,damage].every(n=>visibleMarker(n,root));
    });
    const legacyEncounter=needLegacy&&completeHeads.length>=2&&Array.from(root.querySelectorAll(legacyRule)).some(n=>
      visibleMarker(n,root)&&is(n,'div')&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent))&&
      completeHeads.some(v=>v.compareDocumentPosition(n)&4)&&completeHeads.some(v=>v.compareDocumentPosition(n)&2));
    const centeredArchive=separators.some(n=>
      completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&4))&&completeHeads.some(v=>v.parentNode===n.parentNode&&(v.compareDocumentPosition(n)&2)));
    const allowed=fiche||expeditionProof(root,heads,separators)||proof||oldDuelProof(root,heads)||heads.length>=2&&captureProof(root)||legacyEncounter||
      centeredArchive||heads.length>=2&&centeredHunt(root);
    if(allowed)return {gallery,dividers:centeredArchive?separators:[]};
    const vulture=heads.length===3&&candidates.length===3&&vultureDuel(root,heads);
    return vulture?{gallery,dividers:[],vulture}:null;
  }
  function narrativeRule(root,rule){
    if(!is(rule,'div.bestiaire-séparation')||rule.className!=='bestiaire-séparation'||
       rule.attributes.length!==1||rule.childNodes.length||!visibleMarker(rule,root)||
       !newFormatAllowed(rule)||!archiveContext(root,true)||publishedBefore2024(root))return false;
    const frame=rule.parentElement,prior=step(rule,'previousSibling'),story=profileNext(rule);
    const end=story&&profileNext(story);
    const storyFont=is(story,'font[color]')||
      is(story,'font[face]')&&story.attributes.length===1&&story.getAttribute('face').trim();
    if(frame.parentElement!==root||!is(frame,'div')||!originals.has(prior)||
       !storyFont||!visibleMarker(story,root)||!story.textContent.trim()||
       !is(end,'hr')||!visibleMarker(end,root))return false;
    for(let n=frame.nextSibling;n;n=n.nextSibling){
      if(neutralBreak(n)||is(n,'.signature_div,.post-signature,.signature')||
         is(n,'div.clear')&&!n.children.length&&!n.textContent.trim())continue;
      return false;
    }
    const peers=Array.from(frame.children),split=peers.find(el=>
      ornaments.get(el)?.attr==='data-fdc-versus'&&versus(el.textContent));
    if(!split||!peers.some(el=>originals.has(el)&&el.compareDocumentPosition(split)&4)||
       !(split.compareDocumentPosition(prior)&4))return false;
    const marker=header+',.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,'+
      '[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,li,ul,ol';
    const tail=range(story,frame.lastChild);
    if(unsafe(tail)||tail.some(n=>n.nodeType===1&&(n.matches(marker)||n.querySelector(marker))))return false;
    const prose=tail.map(n=>is(n,'br,hr')?'\n':n.textContent).join('').normalize('NFC');
    return !/(?:vitesse|vitalité|dégâts?|aura|absorption|soins?|capacités?(?: spéciales?)?)(?![\p{L}\p{N}])[^:.\n]{0,40}:/iu.test(prose);
  }
  function defeatedBlock(box){
    if(!is(box,'div.combat-vaincu')||box.attributes.length!==1||box.classList.length!==1)return false;
    const name=box.firstElementChild,hp=name?.nextElementSibling;
    const speedLabel=hp&&step(hp),speed=speedLabel&&step(speedLabel),damageLabel=speed&&step(speed);
    const marine=is(name,'strong')&&!name.attributes.length&&/^Blergh [A-D]$/.test(name.textContent.trim())&&
      archiveHas(box.closest('.postbody'),'terrainMarin');
    const clan=is(name,'span.bestiaire-nom')&&name.attributes.length===1&&name.classList.length===1&&
      archiveHas(box.closest('.postbody'),'clanAccromentules')&&/^(Accromentule|Golem Asstèk)$/.test(name.textContent.trim());
    const hybrid=is(name,'span.bestiaire-nom,b')&&is(hp,'strong.vitalité')&&
      hybridNames(box.closest('.postbody'))?.includes(name);
    const fallen=(marine||clan)&&is(hp,'strong.vitalité')&&!hp.children.length&&hp.textContent.trim()==='0'&&
      is(speedLabel,header)&&trim(speedLabel.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
      is(damageLabel,header)&&trim(damageLabel.textContent)==='dégâts'&&stat(step(damageLabel))==='dégâts';
    return (fallen||hybrid||is(name,'strong[class]'))&&!name.children.length&&!!name.textContent.trim()&&
      is(hp,vital)&&name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&
      name.nextSibling.nextSibling===hp&&box.querySelectorAll(vital).length===1&&
      !box.querySelector('.titre,.combat-séparation,.vitesse-equipe,.combat-vaincu');
  }
  function lossesBlock(box){
    if(!is(box,'div.sans_br.combat-vaincu')||box.classList.length!==2||box.attributes.length!==1)return false;
    const list=box.firstElementChild;
    const padding=n=>line(n)||n.nodeType===3&&!n.data.trim();
    if(!is(list,'ul')||list.attributes.length||!list.querySelector('li')||
       !Array.from(box.childNodes).every(n=>n===list||padding(n)))return false;
    return Array.from(list.childNodes).every(item=>{
      if(padding(item))return true;
      if(!is(item,'li')||item.attributes.length||item.childNodes.length!==3)return false;
      const [name,colon,hp]=item.childNodes;
      return is(name,'strong[class]')&&!name.children.length&&name.textContent.trim()&&
        colon.nodeType===3&&/^\s*:\s*$/.test(colon.data)&&is(hp,'strong.vitalité')&&
        !hp.children.length&&hp.textContent.trim()==='0'&&/^[1-9]\d*$/.test(hp.getAttribute('data-base'));
    });
  }
  function stateDecoration(box){
    if(defeatedBlock(box)||lossesBlock(box))return true;
    if(is(box,'div.combat-vaincu')&&archiveHas(box.closest('.postbody'),'zeroBrut')&&rawDefeat(box))return true;
    if(!is(box,'li.capacité_spéciale:is(.utilisée,.annulée,.bloquée,.non_applicable,.non_réalisable)')||
       box.attributes.length!==1||box.closest('ul,ol')||box.querySelector('.titre,.combat-séparation,.vitesse-equipe'))return false;
    if(box.classList.length!==2&&!(box.classList.length===3&&is(box,'.imblocable,.active,.partition')))return false;
    const values=box.querySelectorAll(vital);
    return values.length===1||values.length>1&&Array.from(values).every(hp=>!bareName(hp.previousElementSibling));
  }
  function themeMask(root,source=false){
    const doc=root?.ownerDocument,view=doc?.defaultView;
    if(!root?.isConnected||!view?.getComputedStyle)return;
    if(!view.matchMedia&&!doc.querySelector('style:not([data-duralas-pilote]),link[rel~="stylesheet"]'))return;
    const cache=new WeakMap();
    return function masked(node){
      const path=[];
      let hidden=false;
      for(let n=node;n;n=n.parentElement){
        if(cache.has(n)){hidden=cache.get(n);break}
        path.push(n);
        const css=view.getComputedStyle(n);
        const crossed=css.textDecorationLine?.includes('line-through')&&
          !is(n,strike)&&!/line-through/i.test(n.getAttribute('style')||'')&&
          (source?!stateDecoration(n):n.closest('.vitesse')&&!n.closest('[data-retired]'));
        if(crossed||css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse'||
           css.contentVisibility==='hidden'||css.opacity==='0'||css.fontSize==='0px'){
          hidden=true;
          break;
        }
      }
      for(const n of path)cache.set(n,hidden);
      return hidden;
    };
  }
  const themeFields=['strong[class]','font[color]',header,...stats.map(t=>'span.'+t),
    '.titre','.titre2','.titrerace','.vitesse-equipe','.combat-séparation','.bestiaire-séparation','hr'].join(',');
  function themeCandidate(el){
    if(el.matches(themeFields)||is(step(el),vital))return true;
    if(is(el,'img'))return boundary(el);
    if(is(el,'u'))return /^(?:vitesse|dégâts?|aura(?: exaltée)?)$/i.test(trim(el.textContent));
    const text=el.textContent.trim();
    return text.length<=160&&(/^(?:vitesse\b|[-–—]{2,}\s*(?:contre|versus|vs\.?))/i.test(text)||versus(text));
  }
  function outsideReading(el){
    const zone=el.closest(excluded);
    if(!zone)return false;
    return !is(zone,liSelector)||zone.closest('ul,ol,'+untouched)||!zone.querySelector(vital);
  }
  function beforeReading(root,options,read){
    const masked=themeMask(root,true);
    if(!masked||root.closest(excluded)||Array.from(root.querySelectorAll('[data-fdc]')).some(el=>originals.has(el)))
      return read(root,options);
    if(masked(root))return 0;
    const details=[];
    for(const n of root.querySelectorAll(themeFields+',span,em,i,b,strong,img,u,center,div[align],div[style]')){
      if(!themeCandidate(n)||outsideReading(n)||displayHidden(n))continue;
      if(masked(n))return 0;
      for(const child of n.querySelectorAll('*')){
        if(!child.textContent.trim()||displayHidden(child)||outsideReading(child)||!masked(child))continue;
        if(child.closest('.Yeux-Juge .texte-cache'))details.push(child);
        else return 0;
      }
    }
    const count=read(root,options);
    if(details.length){
      const after=themeMask(root);
      if(details.some(node=>!root.contains(node)||!after(node)))return reject(root);
    }
    return count;
  }
  function maskedField(el,masked){
    if(!masked||!el)return false;
    if(el.nodeType===3)return !el.parentElement||masked(el.parentElement);
    if(masked(el))return true;
    for(const child of el.querySelectorAll('*')){
      if(child.textContent.trim()&&masked(child))return true;
    }
    return false;
  }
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
  function readPlainCamp(card){
    const sep=step(card);
    if(!is(sep,'div.combat-séparation,div[align="center"]')||!originals.has(card)||!active(sep)||
       card.closest('li,ul,ol,s,del,strike')||!card.querySelector('.fdc-stats > .vitesse')||
       !card.querySelector('.fdc-stats > .dégâts')||!versus(sep.textContent)||
       !Array.from(sep.childNodes).every(n=>n.nodeType===3||
        (is(n,'br,strong,b')&&!n.attributes.length&&!n.children.length)))return;
    const team=step(sep),speed=team?.nodeType===3&&team.data.trim().match(plainTeam);
    if(!speed||!line(team.previousSibling)||!official.test(trim(speed[1]))||
       (key(speed[2])!=='auto'&&integer(speed[2])===null))return;
    const br=n=>line(n)&&!n.attributes.length;
    const doc=card.ownerDocument,rows=[];
    const tag=(css,text,kind='strong')=>{
      const el=doc.createElement(kind);
      el.className=css;el.textContent=text;return el;
    };
    const field=(title,kind,text)=>({kind,val:tag(kind,text),label:tag('bestiaire-champ',title,'span'),after:[]});
    let cursor=team.nextSibling;
    while(br(cursor)){
      while(br(cursor)||(cursor?.nodeType===3&&!cursor.data.trim()))cursor=cursor.nextSibling;
      if(!cursor||is(cursor,'.signature_div,.post-signature,.signature,.clear,.edited'))break;
      const frame=is(cursor,'span')&&!cursor.attributes.length&&cursor.childNodes.length===1?cursor.firstChild:cursor;
      const crossed=is(frame,strike)&&!frame.attributes.length;
      const start=crossed?frame.firstChild:cursor;
      const values=[];
      let end=start;
      for(let i=0;i<4;i++){
        if(i){if(!br(end.nextSibling))return;end=end.nextSibling.nextSibling}
        if(end?.nodeType!==3||end.data.length>150||/[\r\n]/.test(end.data.trim()))return;
        values.push(end.data.trim());
      }
      if(crossed&&end.nextSibling)return;
      const head=/^([\p{L}][\p{L}\p{M}\d ’'–-]{0,89})\s*:\s*(.+)$/u.exec(values[0]);
      const fast=/^vitesse\s*:\s*(.+)$/i.exec(values[1]);
      const hit=/^dégâts?\s*:\s*(.+)$/i.exec(values[2]);
      if(!head||!fast||!hit||siegeEngine(head[1])||
         (!ko(head[2])&&integer(head[2])===null)||integer(fast[1])===null||integer(hit[1])===null||
         !/^capacités? spéciales?\s*:\s*(?:\/|\.{2,}|…|[-–—]|aucune(?: capacité spéciale)?\.?)$/i.test(values[3]))return;
      const out=ko(head[2])||(crossed&&integer(head[2])===0);
      rows.push({name:tag('bestiaire-nom',head[1].trim()),out,retired:crossed&&!out,
        health:{kind:'vitalité',val:tag('vitalité',head[2]),after:[]},
        fields:[field('Vitesse','vitesse',fast[1]),field('Dégâts','dégâts',hit[1])],
        nodes:crossed?[cursor]:range(start,end),parents:[],none:true});
      cursor=(crossed?cursor:end).nextSibling;
    }
    if(!rows.length||cursor&&!is(cursor,'.signature_div,.post-signature,.signature,.clear,.edited'))return;
    for(const row of rows)build(row);
    if(decorate(sep,'data-fdc-versus'))compactEdges(sep);
  }
  function roundHead(hp,root){
    const name=hp.previousElementSibling,colon=hp.previousSibling;
    if(!name||name.children.length>1||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       colon.previousSibling!==name||hp.children.length||!visibleMarker(hp,root))return;
    const bar=name.parentElement,shell=bar.parentElement;
    if(is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&
       shell.childNodes.length===1&&bar.childNodes.length===3&&bareName(name)&&!name.children.length&&
       line(shell.previousSibling)&&!shell.closest('li,ul,ol,'+strike)&&hp.textContent.trim()==='0'&&
       shell.nextSibling?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(shell.nextSibling.data)&&
       line(shell.nextSibling.nextSibling)&&is(step(shell.nextSibling),header))
      return {name,start:shell,end:shell.nextSibling,parents:[shell,bar],out:true};
    if(is(name,'strong')&&!name.attributes.length&&name.childNodes.length===1&&
       is(name.firstChild,'span.invocation')&&name.firstChild.attributes.length===1&&!name.firstChild.children.length&&
       name.textContent.trim()&&name.textContent.length<=100&&line(name.previousSibling)&&
       !name.closest('li,ul,ol,'+strike)&&integer(hp.textContent)!==null)
      return {name,start:name,end:hp,parents:[],out:ko(hp.textContent)};
  }
  function roundHealth(root,head,health){
    const hp=health.val;
    if(head.end!==hp){
      if(head.out&&head.end.nodeType===3&&head.end.previousSibling===head.start)health.after=[head.end];
      return;
    }
    if(health.after.length||hp.children.length||integer(hp.textContent)===null)return;
    const tag=step(hp),a=hp.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
    let end;
    if(is(tag,'font[color]')&&tag.attributes.length===1&&!tag.children.length&&visibleMarker(tag,root)&&
       /^(?:paralysée?|\[paralysée?\])$/i.test(tag.textContent.trim())&&
       range(hp,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim()))end=tag;
    if(a?.nodeType===3&&/^\s*\([−-]\s*$/.test(a.data)&&is(b,'span.poison')&&
       b.attributes.length===1&&!b.children.length&&visibleMarker(b,root)&&integer(b.textContent)!==null&&
       c?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\s*$/i.test(c.data))end=c;
    if(!end||!line(end.nextSibling)||!is(step(end),header)||trim(step(end).textContent)!=='vitesse')return;
    health.after=range(hp.nextSibling,end);health.end=end;
  }
  function roundAura(wrapper,root){
    if(!is(wrapper,'span')||wrapper.attributes.length||wrapper.childNodes.length!==1)return;
    const crossed=wrapper.firstChild;
    if(!is(crossed,strike)||crossed.attributes.length||crossed.childNodes.length!==3)return;
    const [label,colon,value]=crossed.childNodes;
    if(!is(label,header)||label.attributes.length!==1||label.children.length||trim(label.textContent)!=='aura exaltée'||
       colon.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(value,'font[color]')||value.attributes.length!==1||
       !/^(?:#0094de|#00b2ff|blue|dodgerblue|#0000ff)$/i.test(value.getAttribute('color'))||value.children.length||
       value.textContent.trim()!=='0'||!visibleMarker(wrapper,root)||!line(wrapper.nextSibling)||
       !is(step(wrapper),header)||trim(step(wrapper).textContent)!=='vitesse')return;
    const val=value.ownerDocument.createElement('strong');
    val.className='aura';val.append(value.cloneNode(true));
    return {kind:'aura',crossed,wrapper,val,label,end:wrapper,after:[]};
  }
  function roundDetails(root,head,label,prior,extra){
    const cap=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
      /^capacités? spéciales?$/.test(trim(n.textContent))&&visibleMarker(n,root);
    const first=cap(label)?step(label):label;
    if(head.crossed&&cap(label)&&roundSpoiler(first)&&!step(first)&&line(first.previousSibling)&&
       range(prior,label).some(line)&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n))){
      extra.push(...range(label,first));return {last:first,none:true};
    }
    if(!first||!range(prior,first).some(line)||unsafe([first])||concealed(first,root,true))return;
    const end=n=>!n||is(n,'div.combat-séparation,div.bestiaire-séparation')&&simpleRule(n)&&visibleMarker(n,root)&&
      (!n.textContent.trim()||versus(n.textContent));
    if(is(label,'span.bestiaire-champ')&&label.attributes.length===1&&label.childNodes.length===1&&
       is(label.firstChild,'dl.codebox.spoiler')&&end(step(label))&&
       /^capacités? spéciales?\s*:?$/i.test(label.firstChild.querySelector(':scope > dt.spoiler_title')?.textContent.trim()||'')&&
       label.firstChild.querySelector(':scope > dd > .spoiler_content')){
      extra.push(label);return {last:label,none:true};
    }
    const make=()=>{const title=prior.ownerDocument.createElement('span');title.className='bestiaire-champ';title.textContent='Capacités spéciales';return title};
    if(is(first,'li')&&first.className==='capacité_spéciale"'){
      let li=first;const rows=[],items=[];
      while(is(li,'li')&&li.className==='capacité_spéciale"'&&rows.length<32){
        const title=li.firstChild,desc=title?.nextSibling;
        if(li.attributes.length!==1||!is(title,'em,i')||title.attributes.length||title.children.length||
           !title.textContent.trim()||desc?.nodeType!==3||!/^\s*:\s*\S/.test(desc.data)||
           !Array.from(li.childNodes).slice(2).every(line)||!visibleMarker(li,root)||unsafe([li]))return;
        rows.push({parts:Array.from(li.childNodes),...legacyStateFlags(li.textContent)});
        items.push(li);
        if(!is(step(li),'li'))break;
        li=step(li);
      }
      if(items.at(-1)===li&&end(step(li))){
        head.parents.push(...items);
        return {label:cap(label)?label:make(),last:li,rows};
      }
      return;
    }
    if(!cap(label)&&!(is(label,'u')&&!label.attributes.length&&!label.children.length&&
       trim(label.textContent)==='capacités spéciales'&&visibleMarker(label,root)))return;
    const item=step(label);
    if(item?.nodeType!==1||unsafe([item])||concealed(item,root,true)||!readableChildren(item))return;
    if(is(item,'span')&&!item.attributes.length&&item.childNodes.length===1&&is(item.firstChild,strike)&&
       !item.firstChild.attributes.length&&!item.firstChild.children.length&&end(step(item))&&
       /:\s*$/.test(label.textContent)&&/^[+−-]\s*\d{1,3}% de dégâts\s+[^:\n]{1,140}$/i.test(item.textContent.trim()))
      return {label,last:item,rows:[{parts:[item],unknown:true}]};
    if(is(item,'i')&&!item.attributes.length&&item.childNodes.length===3&&item.firstChild.nodeType===3&&
       line(item.childNodes[1])&&!item.childNodes[1].attributes.length&&item.lastChild.nodeType===3&&
       /^de plus,\s*\S/i.test(item.lastChild.data.trim())&&line(item.nextSibling)&&
       trim(label.textContent)==='capacité spéciale'){
      const entry=legacyTextEntry(item.firstChild.data);
      if(entry)return {label,last:item,rows:[{parts:[item],...legacyStateFlags(item.firstChild.data)}]};
    }
    if(is(item,'i')&&!item.attributes.length&&!item.children.length&&item.nextSibling?.nodeType===3&&end(step(item.nextSibling))){
      const text=item.nextSibling,combined=item.textContent+text.textContent;
      if(/^\s*n['’]utilise pas de dé\.?\s*$/i.test(text.data)&&key(head.name.textContent).startsWith(key(item.textContent)+' - '))
        return {label,last:text,rows:[{parts:[item,text],note:true}]};
      if(is(label,'u')&&legacyTextEntry(combined)&&line(text.nextSibling))
        return {label:make(),last:text,rows:[{parts:[item,text],...legacyStateFlags(combined)}]};
    }
    if(is(item,'div')&&item.className==='capacité_spéciale utilisée'&&item.attributes.length===1&&item.childNodes.length===3&&
       item.firstChild.nodeType===3&&/^\s*\*\s*$/.test(item.firstChild.data)&&simpleTitle(item.childNodes[1])&&
       description(item.lastChild)&&end(step(item))){
      head.parents.push(item);
      return {label,last:item,rows:[{parts:Array.from(item.childNodes),used:true}]};
    }
  }
  function roundSpoiler(box){
    if(!is(box,'dl.codebox.spoiler')||displayHidden(box)||unsafe([box])||box.children.length!==2||
       !is(box.lastElementChild,'dd'))return false;
    const caption=box.firstElementChild,body=box.lastElementChild;
    if(is(caption,'dt.spoiler_title'))return is(body.firstElementChild,'.spoiler_content');
    return is(caption,'strike')&&!caption.attributes.length&&caption.childNodes.length===1&&
      is(caption.firstChild,'dt.spoiler_title')&&body.childNodes.length===2&&is(body.firstChild,'strike')&&
      !body.firstChild.attributes.length&&!body.firstChild.childNodes.length&&is(body.lastChild,'.spoiler_content');
  }
  function repairRoundLists(root){
    for(const box of root.querySelectorAll('span > strike + dl.codebox.spoiler')){
      const frame=box.parentElement,bar=box.previousSibling,sep=step(box);
      if(!roundSpoiler(box)||!is(bar,'strike')||frame.attributes.length||bar.attributes.length||
         frame.firstChild!==bar||frame.closest('li,ul,ol,'+strike)||!active(bar)||
         !is(sep,'div.combat-séparation')||!visibleMarker(sep,root)||!versus(sep.textContent)||!simpleRule(sep)||
         !abilityHeading(bar.lastElementChild.previousElementSibling)||!line(bar.lastChild)||
         !legacyTriplet(step(bar.firstChild),true)||unsafe([bar]))continue;
      rememberChildren(root,frame.parentNode,frame,bar);
      const tail=range(box.nextSibling,frame.lastChild);
      bar.append(box);frame.after(...tail);
    }
    for(const box of root.querySelectorAll('li.capacité_spéciale > dl.codebox.spoiler,li.capacité_spéciale > strike > dl.codebox.spoiler')){
      const holder=box.parentElement,dead=is(holder,'strike'),li=dead?holder.parentElement:holder;
      if(!roundSpoiler(box)||!/^\s*(?:liste des )?partitions\b/i.test(box.firstElementChild.textContent)||
         li.attributes.length!==1||li.className!=='capacité_spéciale'||li.parentElement.closest('li,ul,ol,'+excluded+','+strike)||
         concealed(li,root,true)||unsafe([li])||!simpleTitle(holder.firstChild)||
         dead&&(holder.attributes.length||li.childNodes.length!==1))continue;
      const name=step(box),hp=step(name),triplet=legacyTriplet(hp);
      if(!triplet||name!==triplet.name||!line(name.previousSibling)||name.children.length||hp.children.length||
         !range(name,triplet.last).every(n=>n.nodeType===3||n.nodeType===1&&
          !concealed(n,root,true)&&readableChildren(n)&&!n.matches(excluded)))continue;
      const label=step(triplet.last);
      if(!dead&&!label){
        rememberChildren(root,li.parentNode,li);
        li.after(...range(name,li.lastChild));
      }else if(dead&&abilityHeading(label)&&!step(label)&&hp.textContent.trim()==='0'){
        const item=step(li),bar=item?.firstChild;
        if(!is(item,liSelector)||item.attributes.length!==1||item.childNodes.length!==1||!is(bar,'strike')||
           bar.attributes.length||bar.childNodes.length!==2||!simpleTitle(bar.firstChild)||!description(bar.lastChild)||
           !readableChildren(item)||unsafe([item])||concealed(item,root,true))continue;
        rememberChildren(root,li.parentNode,li,holder);
        const frame=root.ownerDocument.createElement('span'),copy=holder.cloneNode(false);
        copy.append(...range(name,holder.lastChild),item);frame.append(copy);li.after(frame);
      }
    }
    for(const sep of root.querySelectorAll('ul > div.combat-séparation')){
      const list=sep.parentElement,label=step(list,'previousSibling');
      if(list.attributes.length||list.parentElement.closest('li,ul,ol,'+strike)||!active(list)||unsafe([list])||
         !abilityHeading(label)||!visibleMarker(label,root)||!is(step(label,'previousSibling'),'strong.dégâts')||
         !visibleMarker(sep,root)||!simpleRule(sep)||!versus(sep.textContent))continue;
      const before=range(list.firstChild,sep).slice(0,-1),after=range(sep,list.lastChild);
      const heads=after.filter(n=>is(n,vital));
      if(!before.some(n=>is(n,liSelector))||!before.every(n=>line(n)||blank(n)||is(n,liSelector)&&
          !concealed(n,root,true)&&!n.querySelector('li,ul,ol,.vitalité,.combat-séparation'))||
         heads.length!==1||!legacyTriplet(heads[0])||!visibleMarker(heads[0],root)||
         !visibleMarker(heads[0].previousElementSibling,root))continue;
      rememberChildren(root,list.parentNode,list);
      list.after(...after);
    }
    for(const bar of root.querySelectorAll('span > strike')){
      const box=bar.parentElement,label=step(box,'previousSibling');
      if(box.attributes.length||bar.attributes.length||box.childNodes.length!==1||!active(bar)||
         box.closest('li,ul,ol,'+strike)||!abilityHeading(label)||!visibleMarker(label,root)||
         !is(step(label,'previousSibling'),'strong.dégâts')||!is(step(box),liSelector)||unsafe([box]))continue;
      const items=Array.from(bar.children).filter(n=>is(n,liSelector));
      if(!items.length||items.length>32||!Array.from(bar.childNodes).every(n=>blank(n)||line(n)||items.includes(n))||
         !items.every(n=>n.attributes.length===1&&n.className==='capacité_spéciale'&&n.childNodes.length===2&&
           simpleTitle(n.firstChild)&&description(n.lastChild)&&readableChildren(n)))continue;
      rememberChildren(root,box.parentNode,box,bar,...items);
      for(const item of items){
        const crossed=bar.cloneNode(false);
        crossed.append(...item.childNodes);item.append(crossed);
      }
      box.replaceWith(...bar.childNodes);
    }
  }
  function roundProtections(root){
    for(const name of root.querySelectorAll('strong.bestiaire-nom')){
      if(!active(name)||!visibleMarker(name,root)||name.closest('li,ol,ul')||name.attributes.length!==1||
         name.children.length||!['mirage','image rémanente'].includes(key(name.textContent)))continue;
      const hp=step(name),bar=name.parentElement,dead=is(bar,strike),start=dead?bar.parentElement:name;
      if(name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(hp,vital)||hp.attributes.length!==1||hp.children.length||!visibleMarker(hp,root)||integer(hp.textContent)===null||
         dead&&(bar.attributes.length||bar.firstChild!==name||!is(start,'span')||start.attributes.length||
           start.childNodes.length!==1||hp.textContent.trim()!=='0')||!line(start.previousSibling))continue;
      const actor=step(start,'previousSibling');
      if(!is(actor,'[data-fdc]')||!originals.has(actor)||actor.dataset.fdcEffect||
         !Array.from(actor.querySelectorAll('li')).some(li=>!li.closest(reservedZones)&&!displayHidden(li)&&
           readableChildren(li)&&/^(?:[*×]\s*){0,2}Mirage\s*:\s*:?\s*Crée une image rémanente/i.test(li.textContent.trim())))continue;
      let next=step(hp),last=hp,label,loose,rows;
      if(is(next,header)&&next.attributes.length===1&&trim(next.textContent)==='capacités spéciales'&&visibleMarker(next,root)){
        label=next;next=step(label);
      }
      if(is(next,liSelector)||is(next,'em')){
        const li=is(next,liSelector),title=li?next.firstChild:next,desc=title?.nextSibling;
        if(!simpleTitle(title)||title.attributes.length||key(title.textContent)!=='mirage'||desc?.nodeType!==3||
           li&&(next.attributes.length!==1||next.childNodes.length!==2)||!line(next.previousSibling)||
           concealed(next,root,true)||unsafe([next])||!readableChildren(next))continue;
        const target=/^\s*:\s*(?:Subit|Se prend) les dég[âê]ts à la place d(?:e |['’])([^.:\n]{1,90})\.?\s*$/i.exec(desc.data);
        if(!target||!(actor.dataset.personnage+' ').startsWith(key(target[1])+' '))continue;
        if(!label){
          label=name.ownerDocument.createElement('span');label.className='bestiaire-champ';label.textContent='Capacités spéciales';
        }
        if(li){loose=[next];last=next}
        else {rows=[{parts:[title,desc],unknown:true}];last=desc}
      }else if(label||dead||key(name.textContent)!=='mirage')continue;
      if(dead&&step(last))continue;
      const end=step(dead?start:last),nodes=dead?[start]:range(name,last);
      if(end&&!(is(end,'.combat-séparation')&&visibleMarker(end,root)&&versus(end.textContent))||unsafe(nodes))continue;
      build({name,nodes,parents:dead?[start,bar]:[],health:{kind:'vitalité',val:hp,after:[]},fields:[],auxiliary:true,
        noPortrait:true,healthOnly:true,out:hp.textContent.trim()==='0',label,loose,rows,none:!label});
    }
  }

  function allowPartialRound(root){
    return archiveContext(root)&&newFormatAllowed(root)&&!rawOpening.test(root.textContent);
  }
  function readCaptains(root){
    if(!root.querySelector('div.combat-séparation')||!archiveContext(root)||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild,title=frame?.firstChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div.titre')||
       !visibleMarker(title,root)||!isCombatTitle(title.textContent)||!frame.textContent.includes('CAPITAINE')||
       rawOpening.test(frame.textContent)||unsafe([frame])||frame.querySelector(reservedZones+','+strike)||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll('.combat-séparation').length!==1||
       frame.querySelectorAll('ul,ol').length!==2||Array.from(frame.querySelectorAll(vital)).filter(n=>!n.closest('li')||bareName(n.previousElementSibling)).length!==2)return 0;
    const sep=frame.querySelector('.combat-séparation');
    if(!is(sep,'div')||sep.attributes.length!==1||sep.children.length||!versus(sep.textContent)||concealed(sep,root))return 0;
    const shown=n=>n?.nodeType===1&&!n.children.length&&n.attributes.length===1&&n.classList.length===1&&!concealed(n,root,true);
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data);
    function note(n){
      if(!is(n,'div[align="center"]')||n.attributes.length!==1||n.children.length||
         n.textContent.length>180||concealed(n,root,true))return false;
      const text=key(n.textContent);
      return /\b(?:tour|initiative|combat)\b/i.test(text)||
        [a,b].some(row=>text.startsWith(key(row.name.textContent)+' commence '));
    }
    const intro=step(title),centered=is(intro,'div[align="center"]');
    if(centered&&(intro.attributes.length!==1||!visibleMarker(intro,root)||
       intro.querySelector('ul,ol,.bestiaire-champ,.combat-séparation')||intro.textContent.length>650))return 0;
    function teamStart(n){
      if(n?.nodeType!==3||!/^vitesse de l['’]équipe\s*:\s*$/i.test(n.data.trim()))return;
      const speed=n.nextSibling;
      if(is(speed,'strong.vitesse')&&shown(speed)&&/^\d{1,8}$/.test(speed.textContent.trim())&&line(speed.nextSibling))return step(speed);
    }
    const start=centered?step(intro):intro,first=teamStart(start),second=teamStart(step(sep));
    if(!!first!==!!second||centered&&!first)return 0;
    function officer(name){
      if(!bareName(name)||!shown(name)||!/^CAPITAINE\s+[\p{L}][\p{L} ’'-]{0,80}$/u.test(name.textContent.trim()))return;
      const hp=step(name),sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage),list=step(label);
      if(![hp,speed,damage].every(n=>shown(n)&&colon(n.previousSibling)&&line(n.nextSibling))||
         stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         ![hp,speed].every(n=>/^\d{1,8}$/.test(n.textContent.trim()))||damage.textContent.trim()!=='-'||
         ![sl,dl,label].every(n=>is(n,header)&&shown(n))||trim(sl.textContent)!=='vitesse'||trim(dl.textContent)!=='dégâts'||
         trim(label.textContent)!=='capacités de capitaine'||!is(list,'ul')||list.attributes.length||concealed(list,root))return;
      return {name,list,label,health:readField(hp,null,'vitalité'),
        fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')],parents:[],noPortrait:true};
    }
    function duelTitle(){
      if(!title.children.length)return true;
      const parts=Array.from(title.childNodes).filter(n=>n.nodeType!==3||n.data.trim());
      if(!first||parts.length!==5)return false;
      const [opening,left,middle,right,round]=parts;
      if(![opening,middle,round].every(n=>n.nodeType===3)||key(opening.data)!=='combat'||
         !versus(middle.data)||!/^t\.[1-9]\d*$/i.test(round.data.trim()))return false;
      const links=[left,right];
      if(!links.every(n=>forumMention(n,root)&&(!n.hasAttribute('data-id')||
         n.getAttribute('data-id')===n.getAttribute('href').slice(2)))||left.getAttribute('href')===right.getAttribute('href'))return false;
      const names=links.map(n=>key('capitaine '+n.textContent.trim().slice(1)));
      return [a,b].every(row=>names.includes(key(row.name.textContent)));
    }
    function orderTitle(n){
      if(!is(n,'em,i')||!n.textContent.trim()||concealed(n,root,true))return false;
      if(!n.children.length)return true;
      if(!first||n.attributes.length||n.children.length!==1||n.textContent.length>180)return false;
      const bold=n.firstElementChild,word=bold.firstElementChild||bold;
      if(!is(bold,'strong')||bold.children.length>1||concealed(bold,root,true)||
         bold!==word&&bold.attributes.length)return false;
      return is(word,'strong')&&!word.children.length&&!!word.textContent.trim()&&!concealed(word,root,true)&&
        (!word.attributes.length&&bold===word||word.attributes.length===1&&scopeRaces.has(word.className));
    }
    function detail(n){
      if(concealed(n,root,true))return false;
      if(is(n,'em,i,br,strong.vitesse,strong.dégâts'))return true;
      if(!first||!is(n,'strong')||n.children.length||n.attributes.length>1)return false;
      if(is(n,vital))return /^[+−-]?\d{1,8}%?$/.test(n.textContent.trim());
      return (!n.attributes.length||scopeRaces.has(n.className))&&n.textContent.trim().length<=100;
    }
    function maneuvers(list){
      const rows=Array.from(list.childNodes).filter(n=>!neutralBreak(n));
      return !!rows.length&&rows.every(n=>is(n,liSelector)&&n.attributes.length===1&&!concealed(n,root)&&
        orderTitle(n.firstChild)&&
        n.firstChild.nextSibling?.nodeType===3&&/^\s*:/.test(n.firstChild.nextSibling.data)&&/:\s*\S/.test(n.textContent)&&
        !n.querySelector('ul,ol,li,div,.bestiaire-champ,.combat-séparation,.titre')&&
        Array.from(n.querySelectorAll('*')).every(child=>n.firstChild.contains(child)||detail(child)));
    }
    const a=officer(first||start),b=officer(second||step(sep));
    if(!a||!b||key(a.name.textContent)===key(b.name.textContent)||step(b.list)||!duelTitle())return 0;
    const holder=sep.parentElement;
    if(holder!==frame){
      const inList=holder===a.list&&is(step(sep,'previousSibling'),liSelector);
      const inItem=is(holder,liSelector)&&holder.parentElement===a.list&&holder===a.list.lastElementChild&&
        is(holder.firstChild,'em,i')&&(line(sep.previousSibling)||is(sep.previousSibling,'strong.vitesse,strong.dégâts'));
      if((!inList&&!inItem)||a.list!==frame.lastElementChild||!range(sep,b.list).length||step(a.list))return 0;
      rememberChildren(root,frame,holder);
      a.list.after(...range(sep,b.list));
    }
    const end=b.list.lastElementChild;
    if(first&&note(end)&&!step(end)){
      rememberChildren(root,frame,b.list);
      b.list.after(end);
    }
    if(step(a.list)!==sep||!maneuvers(a.list)||!maneuvers(b.list)){restore(root);return 0}
    try{
      const cards=[a,b].map(row=>build({...row,nodes:range(row.name,row.list)}));
      decorate(sep,'data-fdc-versus');
      recognizeZeroKO(cards,false);
      if(first)teamBanners(root,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function readDiceTournament(root){
    const frame=root.firstElementChild,title=frame?.querySelector('div.titre');
    if(!is(frame,'div')||frame.attributes.length||!title||title.parentElement!==frame||
       !/^\[(?:tour \d{1,2}|quart de finale \d{1,2}|demi[ -]finale \d{1,2}|finale)\] [^<>]{1,90} - [^<>]{1,110}$/u.test(key(title.textContent)))return;
    if(!archiveContext(root)||!newFormatAllowed(root)||publishedBefore2024(root)||unsafe([frame])||
       frame.querySelector(reservedZones)||rawOpening.test(frame.textContent)||!visibleMarker(frame,root))return;
    const dividers=frame.querySelectorAll('.combat-séparation'),divider=dividers[0];
    const centers=frame.querySelectorAll('div[align="center"]');
    if(title.children.length||frame.querySelectorAll('.titre').length!==1||centers.length!==2||
       dividers.length!==1||!is(divider,'div')||divider.parentElement!==frame||divider.children.length||
       key(divider.textContent)!=='versus'||frame.querySelectorAll('.bestiaire-champ').length!==6||
       frame.querySelectorAll('.vitalité,.vitesse,.dégâts').length!==6)return;
    const intro=range(title,centers[0]).slice(1,-1);
    if(!/(?:débute le tour(?:\/combat)?|attaque en première)\b/u.test(key(intro.map(n=>n.textContent).join(' '))))return;
    const rows=Array.from(centers,diceFighter);
    if(rows.some(row=>!row))return;
    function gap(a,b){
      const nodes=range(a,b);
      return nodes.length>2&&nodes.slice(1,-1).every(n=>line(n)||(n.nodeType===3&&!n.data.trim()));
    }
    if(!gap(rows[0].nodes.at(-1),divider)||!gap(divider,centers[1]))return;
    try{
      const cards=rows.map(build);
      recognizeZeroKO(cards,false);
      decorateTitle(title,cards);
      decorate(divider,'data-fdc-versus');
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

  function diceFighter(center){
    const media=center.firstChild;
    if(center.attributes.length!==1||center.childNodes.length!==1||!is(media,'img')||!active(media)||
       !/^https:\/\//i.test(media.getAttribute('src')||'')||Array.from(media.attributes).some(a=>/^on/i.test(a.name)))return;
    let cursor=center.nextSibling;
    function take(){const n=cursor;cursor=n?.nextSibling;return n}
    function colon(n){return n?.nodeType===3&&/^\s*:\s*$/.test(n.data)}
    function label(n,type){
      return is(n,'span.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&key(n.textContent)===type;
    }
    if(!line(take()))return;
    const name=take();
    if(!is(name,'strong')||name.children.length||!key(name.textContent)||name.textContent.length>100||
       (name.attributes.length&&!(name.attributes.length===1&&scopeRaces.has(name.className)))||!colon(take()))return;
    const hp=take();
    if(!is(hp,'strong.vitalité')||hp.attributes.length!==1||!diceHealth(hp))return;
    const health={kind:'vitalité',val:hp,after:[]},fields=[];
    if(cursor?.nodeType===3&&/^\s*[-−]\s*\d{1,8}\s*$/.test(cursor.data))health.after.push(take());
    for(const kind of ['vitesse','dégâts']){
      if(!line(take()))return;
      const field=take();
      if(!label(field,kind)||!colon(take()))return;
      const val=take();
      if(!is(val,'strong.'+kind)||val.attributes.length!==1||val.children.length||!/^\d{1,8}$/.test(key(val.textContent)))return;
      fields.push({kind,label:field,val,after:[]});
    }
    if(!line(take()))return;
    const die=take(),value=take();
    if(!label(die,'dé utilisé')||value?.nodeType!==3||!/^\s*:\s*\p{L}[\p{L} ’'-]{0,49}$/u.test(value.data)||
       (cursor&&!line(cursor)))return;
    return {name,media,parents:[center,name],noPortrait:true,nodes:range(center,value),
      health,fields,die:[die,value],none:true};
  }

  function diceHealth(hp){
    if(!hp.children.length)return /^\d{1,8}(?:\s*[-−]\s*\d{1,8}(?:\s*[*×]\s*\d{1,3}(?:[.,]\d{1,3})?)?\s*=\s*\d{1,8}){0,2}$/.test(key(hp.textContent));
    const [old,current]=hp.childNodes;
    return hp.childNodes.length===2&&is(old,'span')&&!old.attributes.length&&old.childNodes.length===1&&
      is(old.firstChild,'strike')&&!old.firstChild.attributes.length&&!old.firstChild.children.length&&
      /^\d{1,8}$/.test(key(old.textContent))&&current.nodeType===3&&/^\d{1,8}$/.test(key(current.data));
  }
  function turnElement(n,tag,cls=''){
    return is(n,tag)&&n.className===cls&&n.attributes.length===Number(!!cls)&&!n.children.length;
  }
  function turnNext(n){
    let next=n?.nextSibling;
    if(!line(next))return;
    while(neutralBreak(next))next=next.nextSibling;
    return next;
  }
  function turnLabel(n,kind,cls='bestiaire-champ'){
    return turnElement(n,cls==='fiche-champ'?'strong':'span',cls)&&key(n.textContent)===kind;
  }
  function turnRule(n,text=''){
    return turnElement(n,'div',text?'combat-séparation':'bestiaire-séparation')&&key(n.textContent)===text;
  }
  function turnFighter(hp,{plain,rate,profile,typo,health=/^\d{1,8}$/,damage=/^\d{1,8}$/}={}){
    const colon=n=>abilityText(n,/^:$/);
    let first=hp.previousSibling,name;
    if(plain){
      const match=first?.nodeType===3&&/^([\p{L} ’'-]{2,60})\s*:$/u.exec(first.data.trim());
      if(!match)return;
      name=hp.ownerDocument.createElement('strong');
      name.className='bestiaire-nom';name.textContent=match[1].trim();
    }else{
      if(!colon(first))return;
      first=first.previousSibling;
      if(rate){
        if(!turnLabel(first,'taux de vitalité')||!colon(first.previousSibling))return;
        first=first.previousSibling.previousSibling;
      }
      name=first;
      if(!is(name,'strong')||!turnElement(name,'strong',name.className)||
         !/^[\p{L}][\p{L} ’'-]{0,59}$/u.test(name.textContent.trim())||
         !scopeRaces.has(key(name.className))&&!['bestiaire-nom','droïde'].includes(name.className))return;
    }
    if(!line(first.previousSibling)||siegeEngine(name.textContent)||!health.test(key(hp.textContent)))return;
    const fields=[];
    let last=hp;
    for(const kind of ['vitesse','dégâts']){
      const label=turnNext(last),sep=label?.nextSibling,val=sep?.nextSibling;
      const cls=profile?'fiche-champ':typo&&kind==='vitesse'?'bestiaire-chamap':'bestiaire-champ';
      if(!turnLabel(label,kind,cls)||!colon(sep)||!turnElement(val,'strong',kind)||
         !(kind==='vitesse'?/^\d{1,8}$/:damage).test(key(val.textContent)))return;
      fields.push({label,kind,val,after:[]});last=val;
    }
    return {name,first,last,fields,health:{val:hp,kind:'vitalité',after:[]},parents:[],nodes:range(first,last),none:true};
  }
  function turnSkill(item,cls='capacité_spéciale'){
    const title=item?.firstChild,body=title?.nextSibling,end=body?.nextSibling;
    return is(item,'li')&&item.className===cls&&item.attributes.length===1&&
      simpleTitle(title)&&!title.attributes.length&&abilityText(body,/^:\s*\S/)&&
      (!end||line(end)&&!end.attributes.length&&!end.nextSibling);
  }
  function turnSkills(row,count){
    const label=turnNext(row.last),colon=label?.nextSibling,list=turnNext(colon)||colon?.nextSibling;
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!is(list,'ul')||list.attributes.length||
       list.querySelectorAll('li').length!==count||!Array.from(list.childNodes).every(n=>neutralBreak(n)||turnSkill(n)))return;
    return {...row,label,list,last:list,nodes:range(row.first,list),none:false};
  }
  function unmarkedOpponent(title,heading,[a,b]){
    const left=turnFighter(a),right=turnFighter(b,{plain:true,health:/^(?:\d{1,8}|0\. k\.o\.)$/});
    if(!left||!right||title.previousSibling||turnNext(title)!==left.first)return;
    const player=key(left.name.textContent),opponent=key(right.name.textContent);
    if(player===opponent||heading!=='[duel] '+player+' contre '+opponent)return;
    for(const row of [left,right]){
      const label=turnNext(row.last),end=label?.nextSibling;
      if(!turnLabel(label,'capacités spéciales')||!abilityText(end,row===left?/^:\s*-?$/:/^:$/))return;
      row.last=end;row.nodes=range(row.first,end);
    }
    const divider=turnNext(left.last),note=turnNext(right.last);
    if(!turnRule(divider)||turnNext(divider)!==right.first)return;
    if(right.last.nextSibling&&!(note?.nodeType===3&&!note.nextSibling&&opponent.startsWith('la fée ')&&
       key(note.data)==='le 1er dé est pour '+player+' et le 2eme pour la fée'))return;
    right.out=key(b.textContent)==='0. k.o.';
    return {rows:[left,right],divider};
  }

  function misspelledSpeed(title,heading,[a,b]){
    const before=title.previousSibling,start=turnNext(title),speedA=turnNext(start);
    if(!is(before,'hr')||before.attributes.length||!turnElement(start,'em'))return;
    const one=turnFighter(a),two=turnFighter(b,{typo:true,health:/^\d{1,8} \(\+\d{1,3}%\)$/,damage:/^\d{1,8}(?: \(\+\d{1,3}%\))?$/});
    const left=one&&turnSkills(one,1),right=two&&turnSkills(two,2);
    if(!left||!right||right.last.nextSibling)return;
    const player=key(left.name.textContent),opponent=key(right.name.textContent);
    const divider=turnNext(left.last),speedB=turnNext(divider);
    if(player===opponent||heading.replace(/ \[t\d{1,3}\]$/,'')!==player+' contre '+opponent||
       key(start.textContent)!==player+' commence le combat'||!turnRule(divider,'contre'))return;
    for(const [row,speed] of [[left,speedA],[right,speedB]]){
      if(speed?.nodeType!==3||!plainTeam.test(speed.data.trim())||turnNext(speed)!==row.first||
         key(speed.data)!=='vitesse de '+key(row.name.textContent)+' : '+row.fields[0].val.textContent.trim())return;
    }
    return {rows:[left,right],divider,teams:[speedA,speedB]};
  }

  function bracedCapture(title,heading,[a,b]){
    if(title.previousSibling||!/^\[auto-duel\] .+ vs panthère t\d{1,3}(?: - fin du combat)?$/.test(heading))return;
    const left=turnFighter(a,{damage:/^\d{1,8}\(\d{1,3}%\)$/}),right=turnFighter(b,{profile:true,health:/^\{[0-9] vies?\}$/});
    if(!left||!right||right.name.className!=='droïde'||key(right.name.textContent)!=='panthère'||
       heading.replace(/ t\d{1,3}(?: - fin du combat)?$/,'')!=='[auto-duel] '+key(left.name.textContent)+' vs panthère')return;
    const intro=turnNext(title),result=turnNext(left.last),lasso=abilityText(result,/^x1 Lasso utilisé$/);
    const divider=lasso?turnNext(result):result,note=turnNext(divider);
    if(intro!==left.first&&!(abilityText(intro,/^La Panthère commence, avantage vitesse$/)&&turnNext(intro)===left.first)||
       !turnRule(divider)||note!==right.first&&!(abilityText(note,/^Ne prend aucun dommage ce tour-ci grâce [aà] "Approche furtive"$/)&&
       turnNext(note)===right.first))return;
    const label=turnNext(right.last),skill=label?.nextSibling,tail=turnNext(skill);
    if(!turnLabel(label,'capacités spéciales','fiche-champ')||
       !abilityText(skill,/^Approche furtive\s*:\s*[^:]{1,260}\(capture ou apprivoisement\)[^:]{0,260}$/i))return;
    const final=heading.endsWith(' - fin du combat');
    if(final!==lasso||final!==/^\{0 vies?\}$/.test(key(b.textContent))||
       (final?skill.nextSibling:!turnRule(tail)||!is(turnNext(tail),'link[rel="stylesheet"],div.BDY')))return;
    right.none=false;right.label=label;right.nodes=range(right.first,skill);
    right.rows=[{unknown:true,parts:[skill]}];
    right.health=captureGauge(b,'capture','Compteur de capture :',true);
    right.gauge={source:b,prefix:[]};
    return {rows:[left,right],divider};
  }
  function labelledTaming(title,heading,[a,b]){
    if(title.previousSibling)return;
    const animal=turnFighter(a,{rate:true,health:/^(?:100|[1-9]?\d)%$/}),player=turnFighter(b);
    const tamer=player&&turnSkills(player,3);
    if(!animal||!tamer||tamer.last.nextSibling||animal.name.className!=='bestiaire-nom')return;
    const beast=key(animal.name.textContent),human=key(tamer.name.textContent),start=step(animal.name,'previousSibling');
    if(human===beast||heading.replace(/ t\d{1,3}$/,'')!=='[apprivoisement - auto géré] '+beast+' face à '+human||
       !turnElement(start,'em')||key(start.textContent)!==beast+" commence l'affrontement."||
       !range(title,start).length||turnNext(start)!==animal.name)return;
    const label=turnNext(animal.last),colon=label?.nextSibling,skill=turnNext(colon),divider=turnNext(skill);
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!turnSkill(skill)||
       key(skill.firstChild.textContent)!=='apprivoisement'||!key(skill.textContent).includes("taux d'apprivoisement")||
       !turnRule(divider,'face à')||turnNext(divider)!==tamer.name)return;
    animal.label=label;animal.nodes=range(animal.name,skill);animal.loose=[skill];animal.none=false;
    const caption=a.previousSibling.previousSibling;
    animal.health=captureGauge(a,'apprivoisement',caption.textContent+' :');
    animal.gauge={source:a,prefix:[caption.textContent,a.previousSibling]};
    return {rows:[animal,tamer],divider};
  }

  function companionTaming(title,heading,[a,b,c]){
    const start=turnNext(title);
    if(title.previousSibling||!turnElement(start,'em')||key(start.textContent)!=='le duo commence le tour')return;
    const animal=turnFighter(a,{health:/^[1-9]\d? vies? taux d'apprivoisement : (?:100|[1-9]?\d)%$/});
    const tamer=turnFighter(b),companion=turnFighter(c);
    if(!animal||!tamer||!companion||animal.name.className!=='bestiaire-nom'||turnNext(start)!==animal.name)return;
    const beast=key(animal.name.textContent),human=key(tamer.name.textContent),ally=key(companion.name.textContent);
    if(new Set([beast,human,ally]).size!==3||heading!=='[auto-domptage] '+human+' contre '+beast)return;
    const empty=turnNext(animal.last),slash=empty?.nextSibling,team=turnNext(slash);
    if(!turnLabel(empty,'capacités spéciales')||!abilityText(slash,/^:\s*\/$/)||!turnElement(team,'em')||
       !/^vitesse de l'équipe : \d{1,8}$/.test(key(team.textContent))||!plainTeam.test(team.textContent.trim())||
       turnNext(team)!==tamer.name)return;
    const label=turnNext(tamer.last),colon=label?.nextSibling,list=colon?.nextSibling;
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!is(list,'ul')||list.attributes.length||
       list.nextSibling||list!==c.parentElement||!turnSkill(list.firstChild,'capacité_spéciale inactive'))return;
    const marker=list.firstChild.nextSibling;
    const end=abilityText(marker,/^\/ul$/)&&abilityText(marker.nextSibling,/^>$/)?marker.nextSibling:marker;
    const role=turnNext(end),rule=turnNext(companion.last),report=turnNext(rule);
    if(end===marker&&!abilityText(marker,/^\/ul>$/)||!abilityText(role,/^Compagnon\s*:$/)||turnNext(role)!==companion.name||
       !is(rule,'hr')||rule.attributes.length||report?.nodeType!==3||report.nextSibling||
       key(report.data)!==beast+' attaque '+human+' et lui fait '+animal.fields[1].val.textContent.trim()+' dégâts.')return;
    animal.nodes=range(animal.name,slash);
    animal.health=captureGauge(a,'apprivoisement','Capture et apprivoisement :',true);
    animal.gauge={source:a,prefix:[]};
    tamer.nodes=range(tamer.name,list);tamer.label=label;tamer.list=list;tamer.none=false;
    companion.nodes=range(role,companion.last);companion.ownership=role;
    return {rows:[animal,tamer,companion],teams:[team],release(){
      rememberChildren(title.closest('.postbody'),list);
      list.after(...range(end.nextSibling,report));
      for(const token of range(marker,end))token.remove();
    }};
  }
  function readStructuredTurns(root){
    const block=root.firstElementChild;
    if(!is(block,'div')||block.attributes.length)return 0;
    const title=block.querySelector('div.titre');
    if(!title||title.parentElement!==block||!turnElement(title,'div','titre')||
       title.textContent.length>180||!visibleMarker(title,root))return 0;
    const heading=key(title.textContent);
    let read;
    if(heading.startsWith('[duel] '))read=unmarkedOpponent;
    else if(heading.startsWith('[auto-duel] '))read=bracedCapture;
    else if(heading.startsWith('[auto-domptage] '))read=companionTaming;
    else if(heading.startsWith('[apprivoisement - auto géré] '))read=labelledTaming;
    else if(heading.includes(' contre ')&&block.querySelector('span.bestiaire-chamap'))read=misspelledSpeed;
    if(!read||!archiveContext(root)||!newFormatAllowed(root)||publishedBefore2024(root)||
       unsafe([block])||block.querySelector(reservedZones)||rawOpening.test(block.textContent)||
       block.querySelectorAll('.titre').length!==1)return 0;
    const hp=Array.from(block.querySelectorAll('.vitalité')),count=read===companionTaming?3:2;
    if(hp.length!==count||block.querySelectorAll('.vitesse,.dégâts').length!==count*2||
       hp.some(n=>!turnElement(n,'strong','vitalité')||!visibleMarker(n,root))||
       !Array.from(root.childNodes).every(n=>n===block||neutralBreak(n)||
         is(n,'.clear,.signature_div,.post-signature,.gensmall,.edited')))return 0;
    const turn=read(title,heading,hp);
    if(!turn)return 0;
    try{
      turn.release?.();
      const cards=turn.rows.map(row=>{
        for(const label of [row.label,...row.fields.map(f=>f.label)]){
          if(!label||label.className==='bestiaire-champ')continue;
          const original=label.className;
          saveRepair(root,()=>{label.className=original});
          label.className='bestiaire-champ';
        }
        const card=build(row);
        if(row.gauge){
          const {source,prefix}=row.gauge;
          saveRepair(root,()=>{source.className='vitalité'});
          source.removeAttribute('class');
          row.health.val.replaceChildren(...prefix,source);
        }
        return card;
      });
      recognizeZeroKO(cards,false);
      decorateTitle(title,cards);
      if(turn.divider)decorate(turn.divider,'data-fdc-versus');
      for(const team of turn.teams||[])banner(root,[team],true,null,team.textContent.trim().match(plainTeam));
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  const archiveTargets=[
    [447,[11383],'pvDragnizzo'],
    [832,[26464,26822],'cartesAlrun'],
    [1325,[50047,50436],'compagnonFaustus'],
    [1325,[52946],'duelStyx'],
    [1418,[43556,43723],'ancienDoOon'],
    [1420,[43721],'bonusStyx'],
    [1658,[52957,53510,54119],'taillesAnciennes'],
    [1658,[56213,56819],'partitionsYuli'],
    [1804,[53822,55430,56559,58827],'bonusBataille'],
    [1918,[65995,68594],'valeursAnciennes'],
    [1932,[61514,62142,63534],'daimsMorts'],
    [1974,[61517,62150,62490],'purificateurs'],
    [2039,[62820,63078,65055,65401,65739,67167],'bonusDartiques'],
    [2242,[66562,66577],'duelEnveloppe'],
    [2247,[66906,66946,67164],'umaRepetee'],
    [2249,[66734],'tourellesArretees'],
    [2392,[71359,72073],'guivreColoree'],
    [2422,[76216],'valeursAnciennes'],
    [2431,[72180],'sauvetageTheodred'],
    [2445,[71147,71366,71578],'bonusKhali'],
    [2458,[71599,72109,73142],'aquachalo'],
    [2488,[72488,72746],'bonusKhali'],
    [2798,[80676,81213],'duelRabclawSobek'],
    [2819,[82635],'joueursRitournelle'],
    [2819,[84698,86154],'duelRitournelle'],
    [2819,[88692,89308,90189],'clanAccromentules'],
    [2828,[81321,83188,83991,84609,85250,86138,88638,89482],'duelRabclawLonann'],
    [2895,[93609,93645,93653,100410,100820],'terrainMarin'],
    [2947,[86247],'valeursAnciennes'],
    [3006,[86255,87511,87837,88118],'duelUrua'],
    [3030,[88009,88608,89820],'posturesShaoni'],
    [3032,[89499,91349,96775,100330,115303,115306,115318],'donjonTempete'],
    [3041,[86808,86903],'degatsAvantVitesse','duelVs'],
    [3054,[87283],'captureLibelles'],
    [3080,[87629,87989],'duelEquinoxe'],
    [3094,[87991,92060,92391],'degatsAvantVitesse'],
    [3127,[88764,89311,89483,92040],'duelMelas'],
    [3153,[89492],'duelLonann'],
    [3155,[89494],'partitionHoly'],
    [3155,[89729,92588,92683,92819,92842],'duelHoly'],
    [3161,[92035],'duelGarran'],
    [3210,[90558,90563,90591,90671,90727],'vaguesSkarniennes'],
    [3211,[155183],'duoNord'],
    [3229,[91473],'captureTexte'],
    [3253,[92047,92385],'degatsAvantVitesse'],
    [3336,[94448,95152],'coeursTarot'],
    [3393,[96687,96691,96830,97504],'captureFamilier'],
    [3412,[98193],'bonusUrua','paquetsAnciens'],
    [3493,[99081],'separationNain'],
    [3518,[97902],'champsSaigo'],
    [3519,[99164,99357],'champsGreil'],
    [3548,[103474],'zeroBrut'],
    [3579,[100046],'captureVictoire'],
    [3588,[100045,100414],'captureVenin'],
    [3649,[101314],'paralysie'],
    [3650,[103856],'brasCasses'],
    [3707,[102540,103144],'captureSphinx'],
    [3708,[102542,103269],'lectureFinale','captureFilet'],
    [3709,[102544,103264,103510,103533],'captureSphinx'],
    [3732,[103854,104378],'auraNeivin'],
    [3734,[115084,129477,140893],'donjonTempete'],
    [3765,[104094],'lectureFinale'],
    [3767,[103576],'lamesAnciennes'],
    [3772,[103740],'lectureFinale'],
    [3796,[104262],'lectureFinale'],
    [3912,[107206,107213,107270,107279],'lectureFinale'],
    [4007,[108892],'duelsSansTour'],
    [4068,[114020,115021],'imageRemanente'],
    [4098,[114023],'vynotyx','mirageEhawee'],
    [4098,[115023,115629,116192,116316],'vynotyx'],
    [4105,[111830,114037],'paquetsAnciens'],
    [4141,[113074,115631],'contratKelpis'],
    [4169,[115101,115261,116858,118562,119057,119881,129479,140894,166931],'donjonTempete'],
    [4212,[112522,113819,114988],'diablotins'],
    [4212,[115550],'lectureFinale','fosse','atomise'],
    [4238,[114010],'captureCorbeau'],
    [4255,[113454,113761],'imageRemanente'],
    [4266,[113779,114051],'imageRemanente'],
    [4269,[114038,114394],'explorateurs'],
    [4291,[114407],'valeursAnciennes'],
    [4309,[114738],'noteEhawee'],
    [4317,[118040,118199,119047,119391],'gnomesFjords'],
    [4338,[117612,117804,117945,118019],'libellesIsonade'],
    [4344,[115896,116072,116149,116846,117138,117438],'partitionsHoly'],
    [4350,[115985,116509,117725],'rongeurs'],
    [4410,[118039,118207,119052],'mirageEhawee'],
    [4413,[117192,117246],'duelAeden'],
    [4447,[117740,117930],'mirageAra','liberationKaina'],
    [4448,[120495,123156],'kelpisMarania'],
    [4473,[118101],'mirageAra'],
    [4473,[119569],'mirageAra','mirageAvantContre'],
    [4493,[118227,118311],'duelDiv'],
    [4496,[118255,118783],'duelDiv'],
    [4510,[123531],'discipleMirage','mirageEhawee'],
    [4510,[127552,132643,133031,134061],'mirageEhawee'],
    [4545,[123878,124096,125875,128649,129484],'queteGlaciale'],
    [4584,[119350],'captureCompagnon'],
    [4612,[119575],'duelsSansTour'],
    [4622,[121148],'mirageAvantContre'],
    [4622,[123274],'lectureFinale'],
    [4626,[119919],'rejetonsImbriques','finRejetons'],
    [4626,[120045,120240,122970],'rejetons'],
    [4632,[119986],'lectureFinale'],
    [4707,[123537,124427,127096],'specialisationsKashay'],
    [4771,[123269,123357,123851],'jeunesDiablotins'],
    [4834,[126795],'listesIsonade'],
    [4837,[125841,126635,130770],'pierreCarnivore'],
    [4840,[124496],'mirageEhawee','guerreFaction'],
    [4879,[125316,125439,126172,126916,127262],'lectureFinale'],
    [4883,[125614,126092,126898],'mirageAra'],
    [4888,[125615],'mirageAra'],
    [4894,[125327,126965],'lectureFinale'],
    [4898,[126614,128017],'trollsGlaces','mirageEhawee'],
    [5092,[130213,133108,135987,137116,139825],'mirageAra'],
    [5127,[158091],'kelpis'],
    [5164,[128912,128947,129087],'mirageTexte'],
    [5165,[128927,128985,129047],'duelAlyenaToz'],
    [5166,[128928],'duelJackToz'],
    [5181,[129198,129432,130976,133943,133947],'lectureFinale'],
    [5220,[130073],'doubleElijah'],
    [5258,[131146,132321],'capacitesItaliques'],
    [5306,[131023,131119,131407,131521,131559],'duelLivre'],
    [5428,[132994,132996,132998,133000,133002],'defiHildegarda'],
    [5445,[133373,133472,133693,134825],'lectureFinale'],
    [5454,[134036,134164],'poupeesCarmina'],
    [5486,[134097,134129],'invocationsHilda'],
    [5578,[135401],'lectureFinale','invocationPartielle'],
    [5581,[135440],'lectureFinale'],
    [5731,[138863,139032,139076,139181,139299,140066,140100,140658,143483,143486],'manoir'],
    [5732,[138864,139185,139767,141049,142002,142006,143344],'manoir'],
    [5733,[138973,139105,139215,139854,140253,141440,143225],'manoir'],
    [5735,[139758],'manoir'],
    [5736,[138999,139521,141533,143195,143313],'manoir'],
    [5750,[139425,139487],'manoir'],
    [5797,[140324,141526],'doubleElijah'],
    [5898,[142181,142184,142186,142188],'apprivoisement'],
    [5912,[145951,152555,155698],'mirageAra'],
    [6088,[145492,145518,145524],'effetEdouard'],
    [6142,[161803],'rucheMimics'],
    [6154,[151425],'finGig'],
    [6158,[146878,146905,146962,146970,146981],'lectureFinale'],
    [6207,[147823,150776,152526],'mirageAra'],
    [6221,[148050,148225],'lectureFinale'],
    [6244,[148581,148935,149035,149990,149995,150005],'lectureFinale','ficheCentree'],
    [6291,[149706,149776,149787],'captureManta'],
    [6295,[149760,149844],'taverne'],
    [6303,[149841,149853,149887,149918],'taverne'],
    [6350,[150438],'libellesFiche'],
    [6373,[158664,160798],'baseEtBonus'],
    [6454,[151658,153523,154468],'listeCrepuscule'],
    [6464,[151835,151839,151843,151847,151852,151856,151859],'askafroa'],
    [6483,[152203],'marqueVarnas'],
    [6502,[152504,154472,155295],'invocationBloquee'],
    [6598,[154216,154219,154222],'captureCompteur'],
    [6606,[154429,154440,154529,154532],'chasseGnome'],
    [6619,[154920,154923],'archers'],
    [6726,[156439,156442,156445,156448],'requinBarre'],
    [6822,[160627],'saltimbanquesLion'],
    [6870,[160629,161896,162404],'saltimbanques'],
    [6952,[161223,161804,163569],'mirageDesert'],
    [6957,[160279,161581,162909,163584],'listeAlyena'],
    [6960,[166930,167591,168434],'antreLiche'],
    [7024,[162468,162783],'listeGuivres'],
    [7067,[162276,162284,162287,162290,162293,162296,162299],'mirageCrabes'],
    [7124,[163183],'guivresAir'],
    [7173,[163862,163864],'pitiponk'],
    [7198,[164363,164523],'effetsApresBarre'],
    [7212,[164384,164730,164758,164938,165084,165098],'effetsApresBarre'],
    [7260,[166660],'arene'],
    [7287,[165846,165849],'chichigas'],
    [7288,[165770,165773,165776,165781,165784],'apprivoisement'],
    [7289,[165788,165792,165795,165798,165802,165805,165817],'apprivoisement'],
    [7344,[167005,167199],'listeDuel'],
    [7349,[167080,169316],'listeClique'],
    [7364,[167305],'titreBloque'],
    [7377,[167696],'vaisseaux']
  ];
  const archiveIndex=new Map();
  for(const [topic,posts,...rules] of archiveTargets){
    for(const id of posts)archiveIndex.set(topic+'/p'+id,rules);
  }
  let currentArchive;
  function archiveRules(root){
    if(!root)return;
    if(currentArchive?.root===root)return currentArchive.rules;
    const topic=/^\/t([1-9]\d*)(?:p\d+)?(?:[-/#?]|$)/.exec(root.ownerDocument.location?.pathname||'')?.[1];
    if(!topic)return;
    const post=root.closest('.post[id]')?.id;
    return archiveIndex.get(topic+'/'+post);
  }
  function withArchiveRules(root,read){
    const previous=currentArchive;
    currentArchive={root,rules:archiveRules(root)};
    try{return read(currentArchive.rules)}
    finally{currentArchive=previous}
  }
  function archiveHas(root,rule){
    return archiveRules(root)?.includes(rule)===true;
  }
  function exactTurn(root,rule,rendered=false){
    return archiveHas(root,rule)&&archiveContext(root,rendered);
  }
  function repairWrappedAbilities(root){
    if(!root.querySelector('strong.naga')||!archiveProof(root))return;
    const names=Array.from(root.querySelectorAll('strong.naga'))
      .filter(n=>key(n.textContent)==='shelzee'&&active(n)&&!concealed(n,root));
    const [name]=names;
    if(names.length!==1||!newFormatAllowed(name)||name.closest('li,ul,ol'))return;
    const hp=step(name),actor=stat(hp)==='vitalité'&&legacyTriplet(hp);
    if(!actor)return;
    const label=step(actor.last),first=step(label);
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!active(label)||
       !is(first,'ul,span')||first.attributes.length||first.parentElement!==name.parentElement||unsafe([first]))return;
    const divider=n=>is(n,'.combat-séparation')&&active(n)&&simpleRule(n)&&versus(n.textContent);
    if(is(first,'ul')){
      const list=first,kids=Array.from(list.childNodes);
      const sep=kids.find(divider),last=kids.findLastIndex(n=>is(n,liSelector));
      if(last<0||!sep||kids.indexOf(sep)<last||
         !kids.slice(0,last+1).every(n=>is(n,liSelector)||blank(n)||line(n)))return;
      const tail=kids.slice(last+1);
      if(!tail.every(n=>n===sep||blank(n)||line(n)||is(n,'dl.codebox.spoiler')&&
         /^dég[aâ]ts?\s*:?$/i.test(n.firstElementChild?.textContent.trim()||'')))return;
      saveRepair(root,()=>list.replaceChildren(...kids));
      list.after(...tail);
      return;
    }

    const shell=first,children=Array.from(shell.children);
    const lists=children.filter(n=>is(n,'ul')),seps=children.filter(divider);
    if(lists.length!==1||lists[0].attributes.length||seps.length!==1||
       children.indexOf(lists[0])>=children.indexOf(seps[0]))return;
    const list=lists[0],visibleHP=Array.from(shell.querySelectorAll(vital));
    if(visibleHP.length!==2||visibleHP.some(n=>!active(n)||concealed(n,root)||!(seps[0].compareDocumentPosition(n)&4))||
       visibleHP.map(n=>key(n.previousElementSibling?.textContent||'')).join('|')!=='sylhsilscesth|izzirszaaz')return;
    const saved=new Map(),flat=[];
    const remember=n=>saved.set(n,Array.from(n.childNodes));
    const emptyBar=n=>is(n,strike)&&!n.attributes.length&&!n.textContent.trim()&&!n.children.length;
    function flatten(n,depth=0){
      if(depth>8)return false;
      remember(n);
      for(const q of n.childNodes){
        if(line(q)||blank(q)){flat.push(q);continue}
        if(emptyBar(q))continue;
        if(is(q,liSelector)&&!displayHidden(q)&&
           !q.querySelector('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,'+reservedZones)){
          flat.push(q);
          continue;
        }
        if(!is(q,'span')||q.attributes.length||!flatten(q,depth+1))return false;
      }
      return true;
    }
    if(!flatten(list))return;
    const items=flat.filter(n=>is(n,liSelector)),shellKids=Array.from(shell.childNodes),pos=shellKids.indexOf(list);
    if(items.length!==6||!shellKids.slice(0,pos).every(n=>blank(n)||emptyBar(n)))return;
    remember(shell);
    remember(shell.parentElement);
    saveRepair(root,()=>{
      for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);
    });
    list.replaceChildren(...flat);
    shell.replaceWith(list,...shellKids.slice(pos+1));
  }
  function repairOpenTurns(root){
    const rule=['rongeurs','guivresAir','trollsGlaces','poupeesCarmina','explorateurs'].find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital)),block=heads[0]?.parentElement;
    if(!block||block!==root&&block.parentElement!==root)return;
    const names=heads.map(hp=>hp.previousElementSibling);
    if(heads.some((hp,i)=>!names[i]||!is(names[i],'strong')||hp.closest(untouched)||names[i].closest(untouched)||
       concealed(hp,root,true)||concealed(names[i],root,true)||!line(names[i].previousSibling)&&
       !(is(hp.parentElement,'strike')&&hp.parentElement.firstChild===names[i])))return;
    const ids=names.map(n=>key(n.textContent));
    const mob='gnome des fjords a|gnome des fjords b|gobelin a|gobelin b|gobelin c|gobelin d';
    const forms={
      rongeurs:"kaïna garnet|unda selach|rongeur d'os a|rongeur d'os b",
      guivresAir:"kahunaruku|esprit de kähan|guivre|guivre|élémentaire d'air",
      trollsGlaces:'saigo|ehawee|mirage|troll des glaces|troll des glaces',
      poupeesCarmina:'carmina von darken|baalumeth|'+(heads.length===10?'poupée de carmina|prudence de carmina|':
        'prudence de carmina|poupée de carmina|poupée de carmina|poupée de carmina|')+mob,
      explorateurs:"corbeau|image rémanente de corbeau|mowgl'ia|lana"
    };
    if(ids.join('|')!==forms[rule])return;
    if(rule==='explorateurs')return aquaticTeams(root,block,heads);
    if(rule==='rongeurs')return rodentHeadings(root,block,heads,names);
    const dividers=block.querySelectorAll('div.combat-séparation,div.bestiaire-séparation'),divider=dividers[0];
    if(dividers.length!==1||!is(divider.parentElement,liSelector)||divider.children.length||
       divider.attributes.length!==1||concealed(divider,root,true)||
       (rule==='guivresAir'?divider.textContent.trim():!versus(divider.textContent)))return;
    const groups=new Map();
    for(const [i,hp] of heads.entries()){
      const item=hp.closest('li');
      if(!item)continue;
      if(!is(item,liSelector)||item.parentElement!==block||item.attributes.length!==1||unsafe([item])||
         item.querySelector('li:not(ul > li),ol,blockquote,code,pre,dl,q')||concealed(item,root,true))return;
      let start=names[i];
      if(ids[i]==='mirage'){
        if(!is(start,'strong.invocation')||step(start)!==hp||step(hp)!==divider||!/^\d+$/.test(hp.textContent))return;
      }else if(!legacyTriplet(hp,true))return;
      if(start.parentElement!==item){
        const bar=hp.parentElement;
        if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==start||!is(bar.parentElement,'span')||
           bar.parentElement.attributes.length||bar.parentElement.childNodes.length!==1||
           bar.parentElement.parentElement!==item||hp.textContent!=='0'||ids[i]!=='troll des glaces')return;
        start=bar.parentElement;
      }
      if(divider.parentElement===item&&(divider.compareDocumentPosition(start)&4))start=divider;
      if(!groups.has(item))groups.set(item,start);
    }
    const expected=rule==='guivresAir'?['enfouissement','enfouissement']:
      rule==='trollsGlaces'?["la plume noire millénaire d'asmodéa",'rapidité','pet de glace']:
      heads.length===10?['/','lame de coeur']:['lame de coeur','/','/','/'];
    if(groups.size!==expected.length)return;
    const plans=[];
    for(const [item,start] of groups){
      const title=item.firstElementChild,parts=range(start,item.lastChild);
      if(!is(title,'em,i')||title.attributes.length||trim(title.textContent)!==expected[plans.length]||
         !line(start.previousSibling)||actorExample(range(item.firstChild,start))||!parts.length||
         parts.some(n=>n.nodeType===1&&(!is(n,'strong,span,br,div,u,ul')||concealed(n,root,true))))return;
      if(item.querySelector('ul')&&(rule!=='guivresAir'||start!==divider||item.querySelectorAll('ul').length!==1||
         !is(item.lastElementChild,'ul')||item.lastElementChild.querySelector(vital)))return;
      plans.push({item,parts});
    }
    for(const {item,parts} of plans){
      saveRepair(root,()=>item.append(...parts));item.after(...parts);
    }
    if(rule==='poupeesCarmina'){
      if(heads.length!==10&&!fallenGoblins(root,block,heads.slice(-2)))partialArchives.add(root);
      goblinAbilities(root,heads.slice(-4));
    }
  }

  function rodentHeadings(root,block,heads,names){
    const [first,ally,a,b]=heads,left=ally.parentElement,right=b.parentElement;
    const divider=block.querySelectorAll('div.bestiaire-séparation');
    if(!archiveProof(root)||!legacyTriplet(first)||!legacyTriplet(ally)||!is(left,liSelector)||!is(right,liSelector)||
       a.parentElement!==left||left.parentElement!==block||right.parentElement!==block||step(left)!==right||
       divider.length!==1||divider[0].parentElement!==left||divider[0].childNodes.length||
       !(ally.compareDocumentPosition(divider[0])&4)||!(divider[0].compareDocumentPosition(a)&4)||
       [left,right].some(n=>unsafe([n])||n.querySelector('li,ul,ol,dl,blockquote,code,pre,q'))||
       !is(left.firstElementChild,'em')||trim(left.firstElementChild.textContent)!=='calebasse piñata'||
       !is(right.firstElementChild,'em')||trim(right.firstElementChild.textContent)!=='rapidité')return;
    for(const hp of [a,b]){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      if(name.attributes.length||name.children.length||step(name)!==hp||!is(sl,header)||trim(sl.textContent)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent)||concealed(n,root,true)))return;
    }
    for(const name of names.slice(2)){
      saveRepair(root,()=>name.removeAttribute('class'));name.className='bestiaire-nom';
    }
  }

  function fallenGoblins(root,block,heads){
    const pairs=[];
    for(const hp of heads){
      const bar=hp.parentElement,shell=bar.parentElement,first=bar.lastChild,second=bar.nextSibling;
      const row=legacyTriplet(hp,true),label=step(row?.last);
      if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==hp.previousElementSibling||
         !is(shell,'span')||shell.attributes.length||shell.firstChild!==bar||!line(shell.previousSibling)||
         shell.parentElement!==(pairs.length?pairs[0].shell:block)||!row||hp.textContent!=='0'||hp.children.length||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)!==first||
         ![first,second].every(n=>is(n,'li')&&n.className==='”capacité_spéciale”'&&n.attributes.length===1&&
           !unsafe([n])&&!n.querySelector('li,ul,ol,dl,blockquote,code,pre,.vitalité,.dégâts,.vitesse')&&
           !concealed(n,root,true)&&readableChildren(n))||
         !is(first.firstChild,'em')||trim(first.firstChild.textContent)!=='hordes grouillantes'||
         !is(second.firstChild,'strike')||!is(second.firstChild.firstChild,'em')||
         trim(second.firstChild.firstChild.textContent)!=='initiative')return false;
      pairs.push({bar,shell,second});
    }
    const [c,d]=pairs;
    if(step(c.second)!==d.shell||c.shell.lastChild!==d.shell||d.shell.lastChild!==d.second)return false;
    rememberChildren(root,block,c.shell,c.bar,d.shell,d.bar);
    for(const {bar,shell} of pairs.reverse())shell.replaceWith(...bar.childNodes,...Array.from(shell.childNodes).slice(1));
    return true;
  }

  function goblinAbilities(root,heads){
    for(const hp of heads){
      const row=legacyTriplet(hp),label=step(row?.last),a=step(label),b=step(a);
      if(!row||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||hp.closest('strike,li')||
         ![a,b].every((n,i)=>is(n,'li')&&n.className==='”capacité_spéciale”'&&n.attributes.length===1&&
           !unsafe([n])&&!n.querySelector('li,ul,ol,dl,blockquote,code,pre,.vitalité,.dégâts,.vitesse')&&
           (is(n.firstElementChild,'em')&&trim(n.firstElementChild.textContent)===['hordes grouillantes','initiative'][i]||
            i===1&&is(n.firstChild,'strike')&&is(n.firstChild.firstChild,'em')&&trim(n.firstChild.firstChild.textContent)==='initiative')))continue;
      for(const item of [a,b]){
        saveRepair(root,()=>{item.className='”capacité_spéciale”';resolvedAbilities.delete(item);});
        item.className='capacité_spéciale';resolvedAbilities.set(item,'unknown');
      }
    }
  }

  function aquaticTeams(root,block,heads){
    const teams=Array.from(block.children).filter(n=>is(n,'u'));
    const [players,enemy]=teams,title=block.firstElementChild;
    if(!is(title,'div[align="center"]')||!visibleMarker(title,root)||
       trim(title.textContent)!=="trio d'explorateurs - créatures aquatiques"||
       teams.length!==2||!teams.every(n=>!n.attributes.length&&!n.children.length&&visibleMarker(n,root))||
       trim(players.textContent)!=="équipe d'explorateurs"||trim(enemy.textContent)!=='équipe aquatique'||
       ![heads[0],heads[2],heads[3]].every(hp=>hp.parentElement===block&&legacyTriplet(hp)&&
          (players.compareDocumentPosition(hp)&4)&&(hp.compareDocumentPosition(enemy)&4)))return;
    const sep=root.ownerDocument.createElement('div');sep.className='combat-séparation';
    saveRepair(root,()=>sep.remove());enemy.before(sep);
    if(!readAquaticEnemy(root,block,enemy))partialArchives.add(root);
  }

  function readAquaticEnemy(root,block,enemy){
    const labels=["vitesse cumulée de l'équipe aquatique",'isonade','vitesse','dégâts'];
    const colors=['orange','green','orange','red'],rows=[];
    let cursor=enemy;
    for(const [i,label] of labels.entries()){
      const text=step(cursor),font=text?.nextSibling;
      if(text?.nodeType!==3||!line(text.previousSibling)||trim(text.data)!==label||!/:\s*$/.test(text.data)||
         !is(font,'font')||font.attributes.length!==1||font.getAttribute('color')!==colors[i]||font.children.length||
         !visibleMarker(font,root)||!/^\d{1,5}$/.test(font.textContent)||!line(font.nextSibling))return false;
      rows.push({text,font});cursor=font;
    }
    const box=step(cursor),bar=box?.firstChild,mark=box?.nextSibling,storm=step(mark),detail=storm?.nextSibling,loot=step(detail);
    if(!is(box,'span')||box.attributes.length||box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
       bar.children.length!==1||!is(bar.firstChild,'em')||trim(bar.firstChild.textContent)!=='caché sous les vagues'||
       mark?.nodeType!==3||mark.data.trim()!=='[Imblocable]'||!line(mark.nextSibling)||
       !is(storm,'em')||storm.attributes.length||storm.children.length||trim(storm.textContent)!=='avis de tempête'||
       detail?.nodeType!==3||!/^\s*:\s*\S/.test(detail.data)||!line(detail.nextSibling)||
       !is(loot,'em')||loot.children.length||trim(loot.textContent)!=='butin'||
       loot.nextSibling?.nodeType!==3||!/^\s*:\s*\S/.test(loot.nextSibling.data)||
       [box,storm,loot].some(n=>!visibleMarker(n,root))||unsafe(range(enemy,loot)))return false;
    rememberChildren(root,block);
    const prize=root.ownerDocument.createElement('div');
    loot.before(prize);prize.append(loot,loot.nextSibling);
    for(const [i,{text,font}] of rows.entries()){
      if(i===0)continue;
      const label=root.ownerDocument.createElement(i===1?'strong':'span');
      label.className=i===1?'créature':'bestiaire-champ';label.textContent=text.data.split(':')[0].trim();
      const value=root.ownerDocument.createElement('strong');
      value.className=['','vitalité','vitesse','dégâts'][i];value.textContent=font.textContent;
      text.replaceWith(label,' : ');font.replaceWith(value);
    }
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    box.before(label,' : ',root.ownerDocument.createElement('br'));
    for(const parts of [[box,mark],[storm,detail]]){
      const li=root.ownerDocument.createElement('li');
      li.className='capacité_spéciale';parts[0].before(li);li.append(...parts);
      resolvedAbilities.set(li,'unknown');saveRepair(root,()=>resolvedAbilities.delete(li));
    }
    return true;
  }
  function factionProof(title,root){
    if(!archiveHas(root,'guerreFaction')||!/\b(?:guerre|faction|garde|clan|armée)\b/i.test(title.textContent))return false;
    const sides=key(title.textContent).split(' contre ');
    if(sides.length!==2||sides.some(s=>!s||s.length>120)||sides[0]===sides[1]||/\bbestiaire\b/i.test(title.textContent))return false;
    const block=title.parentElement;
    const dividers=Array.from(block.querySelectorAll('div.bestiaire-séparation,div.combat-séparation')).filter(n=>
      n.parentElement===block&&visibleMarker(n,root)&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent)));
    if(!dividers.length)return false;
    const fighters=[];
    for(const hp of block.querySelectorAll(vital)){
      if(hp.closest('ul,ol,li')||!visibleMarker(hp,root)||!(title.compareDocumentPosition(hp)&4))continue;
      const row=legacyTriplet(hp);
      if(!row||siegeEngine(row.name.textContent))continue;
      if(range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))fighters.push(row);
    }
    return dividers.some(sep=>fighters.some(f=>f.last.compareDocumentPosition(sep)&4)&&
      fighters.some(f=>sep.compareDocumentPosition(f.name)&4));
  }
  function archiveProof(root){
    return Array.from(root.querySelectorAll('.titre,.titrerace,.combat-séparation,.convergence > h1')).some(n=>visibleMarker(n,root)&&
      (is(n,'.titre,.titrerace')?(isCombatTitle(n.textContent)&&!/\bbestiaire\b/i.test(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root)):
       is(n,'.convergence > h1')?/\(T\.?\s*\d{1,3}\)\s*$/i.test(n.textContent):versus(n.textContent)&&simpleRule(n)));
  }
  function underlinedDuel(root){
    if(!root.querySelector('u')||!archiveContext(root))return;
    const visible=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol');
    const dividers=Array.from(root.querySelectorAll('div[style],center[style]'))
      .filter(n=>inlineRule(n)&&simpleRule(n)&&visible(n));
    if(dividers.length!==1)return;
    const sep=dividers[0],block=sep.parentElement;
    const heads=Array.from(block.children).filter(n=>is(n,vital)&&visible(n));
    if(heads.length!==2)return;
    const [left,right]=heads;
    const names=heads.map(n=>n.previousElementSibling);
    if(!names.every(visible)||!(left.compareDocumentPosition(sep)&4)||!(sep.compareDocumentPosition(names[1])&4))return;
    const titles=Array.from(block.children).filter(n=>is(n,'.titre')&&visible(n));
    if(titles.length!==1||!(titles[0].compareDocumentPosition(names[0])&4))return;
    const sides=duelTitleNames(titles[0]);
    if(sides.length!==2||sides[0]===sides[1]||sides.some((s,i)=>s!==key(names[i].textContent)))return;
    const index=names.findIndex(n=>is(n,'strong')&&!n.attributes.length);
    if(index<0)return;
    const other=legacyTriplet(heads[1-index]);
    if(!other||!range(other.name,other.last).every(n=>n.nodeType!==1||visible(n)))return;
    return heads[index];
  }

  function normalizeArchiveFields(root){
    if(!root.querySelector('span.bestiaire-nom,u'))return;
    const known=archiveProof(root),isolated=!known&&underlinedDuel(root);
    if(!known&&!isolated)return;
    const label=(n,re)=>n&&is(n,'u,'+header)&&!n.children.length&&re.test(trim(n.textContent))&&
      (!is(n,'u')||!n.attributes.length)&&active(n)&&!concealed(n,root);
    const colon=n=>n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data);
    function replace(n,tag,cls){
      const copy=root.ownerDocument.createElement(tag);
      copy.className=cls;copy.textContent=n.textContent;
      saveRepair(root,()=>copy.replaceWith(n));n.replaceWith(copy);
    }
    for(const hp of isolated?[isolated]:Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling;
      if(!active(hp)||!newFormatAllowed(hp)||concealed(hp,root)||hp.closest('li,ul,ol')||
         !name||!active(name)||!colon(name)||name.nextSibling.nextSibling!==hp||!name.textContent.trim()||
         name.textContent.length>100||name.children.length||stat(hp)!=='vitalité'||
         !/^\d/.test(effective(hp))&&!ko(effective(hp)))continue;
      const span=is(name,'span.bestiaire-nom')&&name.attributes.length===1;
      const unnamed=is(name,'strong')&&!name.attributes.length;
      if(!span&&!unnamed&&!bareName(name))continue;
      let sl=step(hp),aura=null;
      if(label(sl,/^aura(?: exaltée)?$/)&&is(sl,'u')&&colon(sl)){
        const val=step(sl);
        if(!is(val,'font[color]')||val.attributes.length!==1||val.children.length||
           !/^(?:#0094de|#00b2ff|blue|dodgerblue|#0000ff)$/i.test(val.getAttribute('color'))||
           integer(val.textContent)===null||!line(val.nextSibling))continue;
        aura=sl;sl=step(val);
      }
      if(!label(sl,/^vitesse$/)||!colon(sl)||!line(sl.previousSibling))continue;
      const speed=step(sl),dl=step(speed),damage=step(dl);
      if(stat(speed)!=='vitesse'||!label(dl,/^dégâts?$/)||!colon(dl)||!line(dl.previousSibling)||
         stat(damage)!=='dégâts'||[speed,damage].some(n=>!active(n)||concealed(n,root)||!/\d/.test(n.textContent)))continue;
      const old=is(sl,'u')&&is(dl,'u');
      if(!old&&(is(sl,'u')||is(dl,'u')||!aura&&!span))continue;
      if(isolated&&(!old||aura||!line(name.previousSibling)||
        [hp,speed,damage].some(n=>n.children.length||integer(n.textContent)===null&&!(n===hp&&ko(n.textContent)))))continue;
      if(span||unnamed&&old)replace(name,'strong',span?'bestiaire-nom':'personnage');
      if(aura)replace(aura,'span','bestiaire-champ');
      if(old){replace(sl,'span','bestiaire-champ');replace(dl,'span','bestiaire-champ');}
    }
  }

  const actorExample=prefix=>/\b(?:exemples?|illustrations?|modèles?|simulations?)\b/i.test(
    prefix.map(n=>n.textContent).join(' '));
  function separateBlockedSummon(root,item){
    if(!archiveHas(root,'invocationBloquee')||!is(item,'li.capacité_spéciale.bloquée')||
       item.classList.length!==2||item.attributes.length!==1||!line(item.previousSibling)||
       !readableChildren(item)||concealed(item,root,true)||item.children.length!==8)return;
    const divider=step(item);
    const [name,hp,br1,s,speed,br2,d,damage]=item.children;
    if(!is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       !is(name,'strong.invocation')||name!==item.firstChild||key(name.textContent)!=='sponk, le bébé teeban'||
       !line(br1)||!line(br2)||!is(s,header)||trim(s.textContent)!=='vitesse'||!is(d,header)||trim(d.textContent)!=='dégâts'||
       stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||item.lastChild!==damage||
       [hp,speed,damage].some(n=>!/^\d+$/.test(n.textContent)||n.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.previousSibling.data))||
       Array.from(item.children).some(n=>n.children.length)||
       Array.from(item.childNodes).some(n=>n.nodeType===3&&!blank(n)))return;
    const nodes=Array.from(item.childNodes),label=root.ownerDocument.createElement('em');
    label.textContent='Invocation de Sponk';
    const gap=root.ownerDocument.createElement('br');
    saveRepair(root,()=>{gap.remove();item.replaceChildren(...nodes)});
    item.replaceChildren(label);
    item.after(gap,...nodes);
  }
  function repairArchiveActors(root){
    if(!root.querySelector('li.capacité_spéciale .vitalité')||!archiveProof(root))return;
    const plans=[];
    for(const item of root.querySelectorAll(liSelector)){
      const parent=item.parentElement;
      if(!is(parent,'div')||!active(parent)||parent.closest('li,ol,ul')||displayHidden(item)||
         !newFormatAllowed(item)||item.querySelector(reservedZones)||unsafe([item]))continue;
      const heads=item.querySelectorAll(vital);if(heads.length!==1)continue;
      const hp=heads[0],name=hp.previousElementSibling;
      if(hp.parentElement!==item||!bareName(name)||name.children.length||concealed(hp,root)||
         !is(name,'.invocation,.bestiaire-nom,.bestiaire-créature,.compagnon,.familier,.pnj')&&
         !/^(?:invocations à gogo !|robe interplanaire)$/.test(trim(item.firstElementChild?.textContent||'')))continue;
      if(name===item.firstChild){separateBlockedSummon(root,item);continue}
      const actor=legacyTriplet(hp);
      if(!actor||step(actor.last)||!line(name.previousSibling))continue;
      let start=name;
      const sep=Array.from(item.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent)&&
        (n.compareDocumentPosition(name)&4)).at(-1);
      if(sep&&step(sep)===name)start=sep;
      while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const prefix=range(item.firstChild,start).slice(0,-1);
      if(!prefix.some(n=>n.textContent.trim())||actorExample(prefix)||!line(name.previousSibling))continue;
      const tail=range(start,item.lastChild);
      if(!tail.length||!tail.includes(actor.last)||unsafe(tail)||
         tail.some(n=>n.nodeType===1&&(n.matches(reservedZones)||displayHidden(n))))continue;
      plans.push({item,tail});
    }
    for(const {item,tail} of plans){
      saveRepair(root,()=>item.append(...tail));
      item.after(...tail);
    }
  }

  function tieredGroupTail(root,item,row,validRows){
    const bar=item.parentElement,shell=bar.parentElement;
    if(!is(bar,'strike')||bar.attributes.length||!is(shell,'span')||shell.attributes.length||
       shell.childNodes.length!==1||shell.parentElement!==root.firstElementChild||
       !is(item,liSelector)||!description(item.firstChild?.nextSibling)||!simpleTitle(item.firstChild)||
       !is(step(item),liSelector)||!simpleTitle(step(item).firstChild)||item.querySelector(untouched+',ul,ol,li')||
       !readableChildren(item)||rawOpening.test(bar.textContent)||publishedBefore2024(root))return false;
    const damage=step(item,'previousSibling');
    if(!is(damage,'strong.dégâts')||damage.children.length||!line(item.previousSibling)||
       !Array.from(validRows).some(([hp,actor])=>hp.parentElement===bar&&actor.last===damage&&integer(hp.textContent)>0)||
       !/^\d+%\s*\(\d+\)(?:\s*\/\s*x\d+\s*\(\d+%,\s*\d+\)){2,}$/i.test(damage.textContent.trim()))return false;
    return row.name.parentElement===item&&line(row.name.previousSibling)&&line(row.name.previousSibling.previousSibling)&&
      line(row.last.nextSibling)&&!step(row.last)&&integer(step(row.name).textContent)>0;
  }
  function repairActorBlocks(root){
    if(archiveHas(root,"lectureFinale"))return;
    if(!root.querySelector('li .vitalité,ul .vitalité,span>strike .vitalité,span>strike>.bestiaire-champ:first-child,span>ul,span.bestiaire-champ>span.bestiaire-champ')||
       !archiveContext(root)||!newFormatAllowed(root)||!archiveProof(root))return;
    const visible=n=>n?.nodeType===1&&!n.closest(untouched)&&!concealed(n,root,true);
    const heading=n=>is(n,header)&&!n.children.length&&trim(n.textContent)==='capacités spéciales'&&visible(n);
    const gap=n=>blank(n)||line(n)&&!n.attributes.length;
    const bar=n=>is(n,strike)&&!n.attributes.length;
    const shell=n=>is(n,'span')&&!n.attributes.length;
    const crossed=n=>shell(n)&&n.childNodes.length===1&&bar(n.firstChild);
    const rule=n=>is(n,'.combat-séparation,.bestiaire-séparation,div.titre2')&&visible(n)&&simpleRule(n)&&
      (versus(n.textContent)||!n.textContent.trim());
    const centered=n=>is(n,'div[align="center"]')&&n.attributes.length===1&&visible(n)&&
      (n.childNodes.length===1&&rule(n.firstChild)||!n.children.length&&/^\s*-\s*contre\s*-\s*$/i.test(n.textContent));
    const readable=n=>readableChildren(n)||stat(n)&&n.childNodes.length===2&&
      n.firstChild.nodeType===3&&/^\d+$/.test(n.firstChild.data.trim())&&
      is(n.lastChild,'dl.codebox.spoiler')&&trim(n.lastChild.firstElementChild?.textContent||'')==='calc';
    const validRows=new Map();
    for(const hp of root.querySelectorAll(vital)){
      if(!visible(hp)||stat(hp)!=='vitalité'||!readable(hp))continue;
      const row=legacyTriplet(hp,true);
      if(!row||!visible(row.name)||siegeEngine(row.name.textContent)||!readableChildren(row.name))continue;
      const fields=range(row.name,row.last);
      if(!fields.length&&crossed(row.name.parentNode.parentNode))fields.push(...range(row.name.parentNode.parentNode,row.last));
      if(!fields.length||unsafe(fields)||fields.some(n=>n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&
         (!visible(n)||!readable(n)||is(n,'li,ul,ol,div'))))continue;
      validRows.set(hp,row);
    }
    if(validRows.size<2)return;
    const pair=Array.from(validRows.keys());
    if(!pair.some(n=>!n.closest('li,ul,ol'))){
      const [a,b]=pair.map(n=>n.parentElement),intro=step(pair[0].previousElementSibling,'previousSibling');
      if(pair.length!==2||!is(a,liSelector)||!is(b,'li[class="capacité_spéciale_"]')||step(a)!==b||
         !is(a.parentElement,'div')||!is(intro,'em')||!visible(intro)||!intro.querySelector('a.mentiontag')||
         !/\bcommence le combat[.!]?$/i.test(intro.textContent.trim())||
         !rule(step(pair[1].previousElementSibling,'previousSibling')))return;
    }
    function unwrapList(frame){
      const parts=[],saved=[],empty=n=>bar(n)&&!n.childNodes.length;
      const list=Array.from(frame.children).find(n=>is(n,'ul'));
      if(!list||list.attributes.length||!empty(frame.firstChild)||unsafe([frame])||
         !Array.from(frame.childNodes).slice(0,Array.from(frame.childNodes).indexOf(list)).every(n=>empty(n)||gap(n)))return;
      function flatten(parent,depth){
        if(depth>10)return false;
        saved.push(parent);
        for(const n of parent.childNodes){
          if(empty(n))continue;
          if(gap(n)||is(n,liSelector)&&visible(n)&&!n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.combat-séparation')){
            parts.push(n);continue;
          }
          if(!shell(n)||!flatten(n,depth+1))return false;
        }
        return true;
      }
      if(!flatten(list,0)||!parts.some(n=>is(n,liSelector)))return;
      const next=step(list);
      if(next&&!rule(next))return;
      rememberChildren(root,frame.parentNode,frame,...saved);
      list.replaceChildren(...parts);
      frame.replaceWith(...Array.from(frame.childNodes).slice(Array.from(frame.childNodes).indexOf(list)));
    }
    for(const {last} of validRows.values()){
      const cap=step(last),first=step(cap);
      if(!is(cap,header)||!visible(cap)||cap.closest('li,ul,ol'))continue;
      if(heading(cap)&&shell(first))unwrapList(first);
      else if(cap.className==='bestiaire-champ'&&cap.attributes.length===1&&heading(cap.firstChild)&&
        cap.children.length===3&&line(cap.children[1])&&is(cap.lastChild,liSelector)&&!unsafe([cap])&&
        !cap.querySelector(vital+','+fast+',.dégâts')){
        rememberChildren(root,cap.parentNode,cap);cap.replaceWith(...cap.childNodes);
      }
    }
    for(const list of root.querySelectorAll('ul')){
      if(!visible(list)||list.attributes.length||list.parentElement.closest('li,ul,ol')||
         !heading(step(list,'previousSibling'))||unsafe([list])||!list.querySelector(vital))continue;
      const cut=Array.from(list.childNodes).find(n=>rule(n)||centered(n)||
        n.nodeType===3&&/^\s*compagnon\s*:\s*$/i.test(n.data)&&line(n.previousSibling)&&line(n.nextSibling));
      if(!cut||!validRows.has(step(step(cut)))||!range(list.firstChild,cut).slice(0,-1).every(n=>
         gap(n)||is(n,liSelector)&&!n.querySelector(vital+','+fast+',.dégâts'))||
         !is(step(cut,'previousSibling'),liSelector))continue;
      rememberChildren(root,list.parentNode,list);list.after(...range(cut,list.lastChild));
    }
    const tieredBars=new Set();
    for(const item of Array.from(root.querySelectorAll(liSelector+',li.capacité_spéciale_'))){
      if(!item.querySelector(vital)||!visible(item)||item.closest('ul,ol')||item.parentElement.closest('li')||
         !is(item.parentElement,'div,span,strike,s,del')||unsafe([item]))continue;
      let box=item;
      if(is(item.firstChild,'em')&&!item.firstChild.attributes.length&&item.firstChild.querySelector(vital)&&
         is(item.firstChild.firstChild,'em')&&!step(item.firstChild))box=item.firstChild;
      const lead=box.firstElementChild;
      if(!is(lead,'em,i')&&!(bar(lead)&&lead.querySelector('em,i')))continue;
      const heads=Array.from(box.querySelectorAll(vital)).filter(n=>validRows.has(n));
      if(!heads.length||heads.length>30)continue;
      let start=validRows.get(heads[0]).name;
      if(start.parentElement!==box){
        const outer=start.parentElement.parentElement;
        if(!crossed(outer)||outer.parentElement!==box||start.parentElement.firstChild!==start)continue;
        start=outer;
      }
      if(!range(box.firstChild,start).some(line))continue;
      const before=step(start,'previousSibling');
      const divider=Array.from(box.children).find(n=>(rule(n)||centered(n))&&(n.compareDocumentPosition(start)&4));
      const intro=is(before,'em,i')&&/\b(?:commenc(?:e|ent)|début(?:e|ent))\b/i.test(before.textContent);
      const next=step(item),last=step(validRows.get(heads.at(-1)).last);
      const continuation=heading(last)&&!step(last)&&is(next,liSelector)&&visible(next);
      const companion=is(validRows.get(heads[0]).name,'.invocation,.compagnon,.familier,.bestiaire-nom,.bestiaire-champ')||
        validRows.has(step(next))||is(start,'strong[class=""]')&&is(step(item,'previousSibling'),liSelector)&&
          range(lead,start).filter(line).length>=2;
      const tiered=bar(item.parentElement)&&heads.length===1&&tieredGroupTail(root,item,validRows.get(heads[0]),validRows);
      if(!tiered&&!divider&&!intro&&!continuation&&!companion&&!(heads.length>=2&&heading(last))&&!rule(step(start))&&!box.querySelector('.combat-séparation'))continue;
      if(divider)start=divider;
      else if(intro)start=before;
      const prefix=range(box.firstChild,start).slice(0,-1);
      if(!prefix.includes(lead)||!prefix.some(n=>n.textContent.trim())||actorExample(prefix))continue;
      if(!line(start.previousSibling)&&!(blank(start.previousSibling)&&line(start.previousSibling.previousSibling)))continue;
      const tail=range(start,box.lastChild);
      if(!tail.length||tail.some(n=>n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&
        (!visible(n)||is(n,'form,script,style,pre,code,blockquote,.titre')||n.querySelector('form,script,style,pre,blockquote,.titre'))))continue;
      const empty=heading(last)&&step(last)?.nodeType===3&&/^\s*:\s*\/\s*$/.test(step(last).data)&&is(step(step(last)),header)&&
        trim(step(step(last)).textContent)==='butin';
      if(last&&!heading(last)&&!is(last,'ul,ol')&&!rule(last)&&!centered(last)&&
         !(last.nodeType===3&&/^\s*\[Ensablé -\d+%\]\s*$/i.test(last.data)))continue;
      if(!empty&&heading(last)&&step(last)&&!is(step(last),'ul,ol')&&!rule(step(last))&&!centered(step(last)))continue;
      if(is(lead,'em')&&trim(lead.textContent)==='utilise les partitions magiques.'&&
         (!is(before,'dl.codebox.spoiler')||!continuation||!Array.from(root.querySelectorAll('.combat-séparation')).some(rule)))continue;
      if(tiered)tieredBars.add(item.parentElement);
      rememberChildren(root,item.parentNode,box);
      item.after(...tail);
    }
    repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule,tieredBars});
  }

  function repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule,tieredBars}){
    const names=new Set(Array.from(validRows.values(),r=>r.name));
    for(const first of root.querySelectorAll('span > :is(s,strike,del):first-child')){
      const frame=first.parentElement;
      if(!shell(frame)||!root.contains(frame)||!bar(frame.firstChild)||!visible(frame)||frame.closest('li,ul,ol,'+strike)||unsafe([frame]))continue;
      const inner=frame.firstChild,raw=Array.from(inner.childNodes);
      const item=inner.nextSibling;
      if(names.has(inner.firstChild)&&is(item,liSelector)&&bar(item.firstChild)&&Array.from(item.childNodes).slice(1).every(gap)&&
         !item.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li')&&names.has(step(item))&&
         visible(item)&&visible(item.firstChild)&&item.firstChild.querySelector('em')){
        rememberChildren(root,frame.parentNode,frame,inner);
        inner.append(item);frame.after(...Array.from(frame.childNodes).slice(1));continue;
      }
      if(!crossed(frame))continue;
      const hp=step(frame,'previousSibling');
      if(is(hp,vital)&&bareName(hp.previousElementSibling)&&!hp.children.length&&visible(hp)&&
         /^[\p{L} ’'-]{4,48}$/u.test(hp.textContent.trim())&&hp.nextSibling===frame.previousSibling&&line(hp.nextSibling)&&
         is(raw[0],header)&&trim(raw[0].textContent)==='vitesse'&&is(step(frame),'dl.codebox.spoiler')){
        const [sl,sep1,s,v1,br1,dl,sep2,d,v2,br2,cap,sep3]=raw;
        if(raw.length!==12||![sep1,sep2,sep3].every(n=>n.nodeType===3&&/^\s*:\s*$/.test(n.data))||
           ![v1,v2].every(n=>n.nodeType===3&&/^\s*\([+−-]\d+\/t(?:our)?\)\s*$/i.test(n.data))||
           ![br1,br2].every(line)||!is(dl,header)||trim(dl.textContent)!=='dégâts'||!heading(cap)||
           stat(s)!=='vitesse'||stat(d)!=='dégâts'||![sl,s,dl,d].every(n=>visibleMarker(n,root)&&!n.children.length)||
           ![s,d].every(n=>/^\d+$/.test(n.textContent))||hp.previousSibling?.nodeType!==3||
           !/^\s*:\s*$/.test(hp.previousSibling.data)||step(hp.previousElementSibling)!==hp)continue;
        rememberChildren(root,frame.parentNode,inner,s,d);
        for(const [stat,bonus] of [[s,v1],[d,v2]]){
          const crossed=inner.cloneNode(false);crossed.append(...stat.childNodes,bonus);stat.append(crossed);
        }
        frame.before(sl,sep1,s,br1,dl,sep2,d,br2);continue;
      }
      const note=step(frame),stats=step(note);
      if(raw.length===3&&bareName(raw[0])&&raw[1].nodeType===3&&/^\s*:\s*$/.test(raw[1].data)&&
         is(raw[2],vital)&&!raw[2].children.length&&is(note,'i')&&!note.attributes.length&&!note.children.length&&
         /^décédé(?:e)?$/i.test(note.textContent.trim())&&visible(note)&&line(note.nextSibling)&&
         crossed(stats)&&visible(stats)&&!unsafe([stats])&&is(stats.firstChild.firstChild,header)&&
         trim(stats.firstChild.firstChild.textContent)==='vitesse'&&!stats.querySelector(vital)){
        const after=Array.from(stats.firstChild.childNodes),saved=range(frame,stats),parent=frame.parentNode;
        const before=Array.from(parent.childNodes);
        const reset=()=>{parent.replaceChildren(...before);inner.replaceChildren(...raw);stats.firstChild.replaceChildren(...after)};
        inner.append(...saved.slice(1,-1),...after);stats.remove();
        const card=parse(raw[2],root);
        if(!card?.crossed||!card.out||card.partial)reset();else saveRepair(root,reset);
        continue;
      }
      const nested=n=>crossed(n)&&names.has(n.firstChild.firstChild);
      const start=n=>names.has(n)||nested(n);
      const rows=raw.filter(start);
      if(rows.length<2||rows.length>40||!tieredBars.has(inner)&&!inner.querySelector('.spoiler,.combat-séparation')&&!is(raw[0],'em'))continue;
      const groups=[];
      for(const node of raw){
        if(!groups.length||start(node)||rule(node))groups.push([]);
        groups.at(-1).push(node);
      }
      const separate=nodes=>{
        const parts=nodes.filter(n=>!gap(n));
        if(rule(parts[0]))parts.shift();
        if(!parts.length)return true;
        const [caption,speed]=parts;
        return is(caption,'em')&&visible(caption)&&!caption.attributes.length&&!caption.children.length&&
          (parts.length===1&&/^vitesse (?:totale )?de l['’]équipe\s*:\s*\d+$/i.test(caption.textContent.trim())||
           parts.length===2&&official.test(trim(caption.textContent))&&is(speed,fast)&&visible(speed)&&!speed.children.length&&integer(speed.textContent)!==null);
      };
      if(groups.some(g=>nested(g[0])?!g.slice(1).every(gap):!start(g[0])&&!separate(g)))continue;
      const parent=frame.parentNode,before=Array.from(parent.childNodes),result=[],shells=[];
      const reset=()=>{parent.replaceChildren(...before);inner.replaceChildren(...raw)};
      for(const g of groups){
        if(nested(g[0])){result.push(...g);shells.push(g[0]);continue}
        const span=frame.cloneNode(false),wrapped=inner.cloneNode(false);
        wrapped.append(...g);span.append(wrapped);result.push(span);
        if(start(g[0]))shells.push(span);
      }
      frame.replaceWith(...result);
      if(shells.every(s=>{
        const hp=s.querySelector(vital),card=hp&&parse(hp,root);
        return card?.crossed&&!card.partial&&card.nodes.length===1&&card.nodes[0]===s;
      }))saveRepair(root,reset);
      else reset();
    }
  }
  const compactLootGaps=new WeakSet();
  function visibleModelItem(n,root){
    return is(n,'li.capacité_spéciale')&&n.parentElement&&!n.parentElement.closest(excluded)&&
      !concealed(n,root,true)&&!rawOpening.test(n.textContent)&&readableChildren(n);
  }
  function repairDuelClasses(root){
    const rule=['duelUrua','champsSaigo','champsGreil','duelAlyenaToz','duelJackToz'].find(r=>archiveHas(root,r));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const actors={
      duelUrua:['urua','mercenaire rabclaw'],
      champsSaigo:['saigo','ehawee','arkos'],
      champsGreil:['greil','ehawee','holy'],
      duelAlyenaToz:['alyena ombrenuit','toz'],
      duelJackToz:['jack moinow','toz']
    }[rule];
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==actors.length)return;
    const races=actors.length===3,rows=[];
    const visible=n=>visibleMarker(n,root)||actors[1]==='toz'&&is(n,'strong,span')&&
      visibleModelItem(n.parentElement,root)&&!concealed(n,root,true);
    const colon=t=>t?.nodeType===3&&!rawProtected?.has(t)&&/^\s*:\s*$/.test(t.data);
    for(const [i,pv] of hp.entries()){
      const name=pv.previousElementSibling,sl=step(pv),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      if(!is(name,'strong')||name.attributes.length!==1||!visible(name)||!line(name.previousSibling)||
         key(name.textContent)!==actors[i]||!colon(name.nextSibling)||name.nextSibling.nextSibling!==pv||
         rule!=='duelUrua'&&name.children.length)return;
      const cls=races?name.className:'bestiaire-champ';
      for(const [n,title] of [[sl,'vitesse'],[dl,'dégâts'],[label,'capacités spéciales']]){
        if(!is(n,'span')||!visible(n)||n.children.length||n.attributes.length!==1||n.className!==cls||
           trim(n.textContent)!==title||!line(n.previousSibling)||n!==label&&!colon(n.nextSibling))return;
      }
      if(sl.nextSibling.nextSibling!==speed||dl.nextSibling.nextSibling!==damage)return;
      for(const [n,field] of [[pv,'vitalité'],[speed,'vitesse'],[damage,'dégâts']]){
        if(!is(n,'strong')||n.children.length||n.attributes.length!==1||stat(n)!==field||!visible(n)||
           !/^[-(]?\d/.test(n.textContent.trim())||!line(n.nextSibling)&&
           !(n.nextSibling?.nodeType===3&&!n.nextSibling.data.trim()&&line(n.nextSibling.nextSibling)))return;
      }
      rows.push({name,sl,dl,label});
    }
    const parent=hp[0].parentElement,block=races&&is(parent,'em')?parent.parentElement:parent;
    if(block!==root&&(!is(block,'div')||block.attributes.length||block.parentElement!==root))return;
    if(!races&&rule!=='duelUrua')return repairTozLists(root,block,rows,rule==='duelJackToz');
    const titles=block.querySelectorAll('div.titre');
    if(titles.length!==1||!visible(titles[0])||titles[0].children.length||titles[0].parentElement!==block||
       !(titles[0].compareDocumentPosition(hp[0])&4)||hp.some(v=>v.parentElement!==parent))return;
    const title=key(titles[0].textContent);
    const seps=Array.from(parent.children).filter(n=>is(n,'div')&&key(n.textContent)==='contre');
    const sep=seps[0];
    if(seps.length!==1||!visible(sep)||sep.children.length||!(rows[0].label.compareDocumentPosition(sep)&4)||
       !(sep.compareDocumentPosition(hp[1])&4))return;
    if(!races){
      const [a,b]=rows;
      const link=(name,url)=>name.childNodes.length===1&&is(name.firstChild,'a')&&!name.firstChild.children.length&&
        name.firstChild.getAttribute('href')==='https://www.lemondededuralas.org/'+url&&
        Array.from(name.firstChild.attributes).every(attr=>['href','class'].includes(attr.name));
      const loot=step(b.label),value=loot?.nextSibling;
      if(title!=='[pnj] urua contre mercenaire rabclaw'||a.name.className!=='thérianthrope'||
         b.name.className!=='RACE_PARTICIPANT_B'||!link(a.name,'rpg_sheet_edit?u=536')||
         !link(b.name,'t173-types-de-combats#rabclaw')||!inlineRule(sep)||sep.attributes.length!==1||!colon(b.label.nextSibling)||
         !is(loot,header)||trim(loot.textContent)!=='butin'||!visible(loot)||!line(loot.previousSibling)||
         value?.nodeType!==3||rawProtected?.has(value)||!/^\s*:\s*10po\s*$/.test(value.data)||step(value))return;
      const original=b.name.className;
      compactLootGaps.add(b.label);
      saveRepair(root,()=>{compactLootGaps.delete(b.label);b.name.className=original;sep.removeAttribute('class')});
      b.name.className='pnj';sep.className='combat-séparation';
      return;
    }
    const saigo=rule==='champsSaigo';
    if(!is(sep,'div.combat-séparation')||parent!==block&&parent.attributes.length||
       !(saigo?title==='[duel] arkos et ehawee contre saigo':/^\[duel\] greil contre ehawee et holy t[34]$/.test(title)))return;
    const classes=saigo?['strygenoir','elfe','humain']:['humain','elfe','theriantrope'];
    if(rows.some(({name},i)=>name.className!==classes[i]))return;
    for(const {sl,dl,label} of rows){
      for(const n of [sl,dl,label]){
        const original=n.className;
        saveRepair(root,()=>{n.className=original;duelUnmarked.delete(n)});
        n.classList.add('bestiaire-champ');
      }
      duelUnmarked.add(label);
    }
  }

  function repairTozLists(root,block,rows,jack){
    const [a,b]=rows,title=block.firstChild,frame=b.name.parentElement;
    const expected=jack?'jack moinow vs toz':'alyena ombrenuit vs toz';
    if(!is(title,'i')||title.attributes.length||!visibleMarker(title,root)||!readableChildren(title)||
       title.firstChild?.nodeType!==3||key(title.firstChild.data).replace(/ - tour [23]$/,'')!==expected||
       Array.from(title.children).some(n=>!line(n)||n.attributes.length)||
       !line(title.firstChild.nextSibling)||!is(frame,'li.capacité_spéciale')||frame.parentElement!==block||
       rows.some(({name})=>name.className!=='RACE JOUEUR')||!line(b.name.previousSibling.previousSibling)||
       step(b.label)||root.querySelector('div.combat-séparation,div.bestiaire-séparation'))return;
    const items=Array.from(block.querySelectorAll('li')),cut=jack?4:2;
    if(items.length!==cut+3||items[cut-1]!==frame||step(a.label)!==items[0]||
       step(items.at(-1))||items.some(n=>n.querySelector('ul,ol,dl,table,blockquote,code,.spoiler,[hidden]'))||
       items.some((n,i)=>n.parentElement!==block||!is(n,'li.capacité_spéciale')||n.attributes.length!==1||
         !visibleModelItem(n,root)||!is(n.firstChild,'em')||
         n.firstChild.textContent!=='NOM CAPACITE SPECIALE '+(1+(i<cut?i:i-cut))||
         i>0&&step(items[i-1])!==n))return;
    for(const list of [items.slice(0,cut),items.slice(cut)]){
      if(!list.some(n=>range(n.firstChild,n===frame?b.name.previousSibling:n.lastChild)
         .slice(1).some(t=>t.nodeType===3&&t.data.trim().length>5&&!/^:\s*Description$/i.test(t.data.trim()))))return;
    }
    rememberChildren(root,block,frame);
    const divider=root.ownerDocument.createElement('div');
    divider.className='combat-séparation';
    frame.after(divider,...range(b.name,frame.lastChild));
    for(const item of items){
      if(resolvedAbilities.has(item)||abilityState(item)!=='normal')continue;
      const blank=/^NOM CAPACITE SPECIALE \d+\s*:\s*Description$/i.test(item.textContent.trim());
      if(!blank&&!legacyStateFlags(item.textContent).unknown)continue;
      resolvedAbilities.set(item,blank?'empty':'unknown');
      saveRepair(root,()=>resolvedAbilities.delete(item));
    }
    for(const {name} of rows){
      const original=name.className;saveRepair(root,()=>name.className=original);
      name.className='joueur';
    }
  }
  function repairDuels(root){
    const doc=root.ownerDocument;
    function replace(node,tag,css,text){
      const el=doc.createElement(tag);
      el.className=css;
      el.textContent=text;
      node.replaceWith(el);
      saveRepair(root,()=>el.replaceWith(node));
      return el;
    }
    function lines(label,tag){
      const rows=[];
      let head=step(label);
      while(is(head,tag)){
        const desc=head.nextSibling;
        if(head.attributes.length||head.children.length||!description(desc)||rows.length>=60||
           (desc.nextSibling&&!line(desc.nextSibling)))return;
        const text=head.textContent.trim();
        if(!text||text.length>180||(tag==='em'&&!/^\*\s*\S/.test(text)))return;
        rows.push({head,desc,text:text.replace(/^\*\s*/,'')});
        head=step(desc);
      }
      if(head&&!(bareName(head)&&stat(step(head))==='vitalité')&&
         !is(head,'div.combat-séparation,div.bestiaire-séparation,div.titre'))return;
      return rows.length?rows:null;
    }
    function list(rows){
      for(const {head,desc,text} of rows){
        const li=doc.createElement('li'),em=doc.createElement('em');
        li.className='capacité_spéciale';
        em.textContent=text;
        head.replaceWith(li);
        saveRepair(root,()=>li.replaceWith(head,desc));
        li.append(em,desc);
      }
    }
    const clean=n=>n.nodeType!==1||(active(n)&&!n.children.length&&
      !Array.from(n.attributes).some(a=>/^on/i.test(a.name)));
    const field=(n,text)=>is(n,'strong.fiche-champ,strong.personnage')&&
      n.attributes.length===1&&clean(n)&&trim(n.textContent)===text;
    for(const title of root.querySelectorAll('.titre')){
      if(!active(title)||title.closest('li,ul,ol')||!isCombatTitle(title.textContent)||
         /\bbestiaire\b/i.test(title.textContent))continue;
      const heads=[];
      for(let n=title.nextElementSibling;n&&!is(n,'.titre');n=n.nextElementSibling)
        if(is(n,vital)&&active(n))heads.push(n);
      if(heads.length<2||!heads.some(n=>bareName(n.previousElementSibling)&&
         active(n.previousElementSibling)&&step(n.previousElementSibling)===n&&is(step(n),header)))continue;
      for(const hp of heads){
        const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
        if(!name||!clean(name)||!name.textContent.trim()||name.textContent.length>100||
           name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
           stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||!range(hp,sl).some(line)||
           !range(speed,dl).some(line)||!range(name,damage).every(clean))continue;
        const cap=step(damage);
        const grey=!name.attributes.length||(name.attributes.length===1&&/^gr[ae]y$/i.test(name.getAttribute('color')));
        const plain=grey&&is(name,'font')&&sl.nodeType===3&&dl.nodeType===3&&
          /^\s*vitesse\s*:\s*$/i.test(sl.data)&&/^\s*dégâts\s*:\s*$/i.test(dl.data);
        const bold=grey&&is(name,'strong')&&is(sl,'strong.bestiaire-champ')&&trim(sl.textContent)==='vitesse'&&
          field(dl,'dégâts')&&field(cap,'capacités spéciales');
        if(plain||bold){
          const rows=bold&&lines(cap,'i');
          if(bold&&!rows)continue;
          const actor=replace(name,'strong','personnage','');
          actor.append(name);
          replace(sl,'span','bestiaire-champ','Vitesse');
          replace(dl,'span','bestiaire-champ','Dégâts');
          if(rows){
            replace(cap,'span','bestiaire-champ','Capacités spéciales');
            list(rows);
          }
        }else{
          if(!bareName(name)||!is(sl,header)||!is(dl,header)||!is(cap,'span.bestiaire-champ,u')||
             !clean(cap)||trim(cap.textContent)!=='capacités spéciales')continue;
          if(is(cap,'u')&&!cap.attributes.length&&is(step(cap),liSelector))
            replace(cap,'span','bestiaire-champ','Capacités spéciales');
          else{
            const rows=is(cap,header)&&lines(cap,'em');
            if(!rows)continue;
            list(rows);
          }
        }
        if(!parse(hp,root))return false;
      }
    }
    return true;
  }
  function repairProfileDuel(root){
    const rules=Array.from(root.querySelectorAll('strong:not([class])')).filter(n=>
      !n.attributes.length&&!n.children.length&&versus(n.textContent)&&line(n.nextSibling)&&
      visibleMarker(n,root)&&!n.closest('li,ol,ul')&&
      (line(n.previousSibling)||blank(n.previousSibling)&&line(n.previousSibling.previousSibling)));
    if(rules.length!==1)return;
    const sep=rules[0],actors=Array.from(root.querySelectorAll(vital));
    if(actors.length<2||actors.some(hp=>hp.parentNode!==sep.parentNode||!parse(hp,root)))return;
    const first=actors[0],second=actors[1];
    if(!range(first,sep).length||!range(sep,second).length||step(sep)!==second.previousElementSibling)return;
    for(const hp of [first,second]){
      const name=hp.previousElementSibling,link=name?.firstChild;
      if(!bareName(name)||name.childNodes.length!==1||!is(link,'a[href]')||link.children.length||
         !/^((?:https:\/\/www\.lemondededuralas\.org)?\/u\d+|https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\p{L}\w-]+)$/u.test(link.getAttribute('href')))return;
    }
    const rule=root.ownerDocument.createElement('div');rule.className='combat-séparation';
    rule.textContent=sep.textContent;
    saveRepair(root,()=>rule.replaceWith(sep));sep.replaceWith(rule);
  }

  function prepareDuelEffects(root,heads,sep){
    const [left,right]=heads;
    if(step(sep)!==right.previousElementSibling||!heads.every(hp=>/\d/.test(hp.textContent)))return;
    function sequence(hp){
      const field=legacyTriplet(hp,true),label=step(field?.last);
      if(!abilityHeading(label)||!combatDetail(label)||!abilityText(label.nextSibling,/^:$/)||
         !range(field.name,field.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return;
      const rows=[];
      let n=label.nextSibling.nextSibling,last;
      while(plainEmphasis(n)&&!n.children.length&&rows.length<60){
        const entry=legacyTextEntry(n.textContent);
        if(!entry||entry.note||!visibleMarker(n,root)||!line(n.nextSibling))return;
        const {text,...flags}=entry;
        rows.push({parts:[n],...flags});
        last=n;
        do{n=n.nextSibling}while(neutralBreak(n));
      }
      if(rows.length)return {effects:{label,last,rows},next:n};
    }
    const b=sequence(right),tail=b?.next;
    if(!tail||displayHidden(tail)||publishedBefore2024(root))return;
    const code=is(tail,'code,pre,dl.codebox')&&!is(tail,'.spoiler,.quote')&&
      (!tail.attributes.length||tail.attributes.length===1&&tail.className==='codebox');
    const note=is(tail,'div')&&!tail.attributes.length&&!tail.children.length&&tail.textContent.trim()&&
      visibleMarker(tail,root)&&!step(tail);
    if(!code&&!note)return;
    const a=sequence(left);
    if(a?.next!==sep)return;
    for(const {effects} of [a,b]){
      preparedAbilityRows.set(effects.label,effects);
      saveRepair(root,()=>preparedAbilityRows.delete(effects.label));
    }
  }

  function repairDuelPair(root){
    const heads=Array.from(root.querySelectorAll(vital));
    if(heads.length===3)return repairMisspelledList(root,heads);
    if(heads.length!==2)return;
    const [left,right]=heads;
    const valid=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol')&&!unsafe([n]);
    const titled=Array.from(root.querySelectorAll('.titre')).find(n=>valid(n)&&
      /\bduel\b/i.test(n.textContent)&&(n.compareDocumentPosition(left)&4));
    if(!titled||!heads.every(hp=>valid(hp)&&bareName(hp.previousElementSibling)&&valid(hp.previousElementSibling)))return;
    const start=left.parentNode===right.parentNode?left:left.parentNode;
    const rules=Array.from(root.querySelectorAll(historical)).filter(n=>opposition(n)&&simpleRule(n)&&valid(n)&&
      (!n.textContent.trim()||versus(n.textContent))&&range(start,n).length&&range(n,right).length);
    if(rules.length!==1)return;
    const sep=rules[0];
    const block=left.parentNode,name=left.previousElementSibling;
    if(block!==right.parentNode&&block.parentNode===right.parentNode&&
       is(block,'div')&&!block.attributes.length&&block.lastChild===left&&
       line(name.previousSibling)&&is(block.firstChild,'div.titre')&&valid(block.firstChild)&&
       is(block.nextSibling,header)&&trim(block.nextSibling.textContent)==='vitesse'&&
       /^\s*\d+\s*\/\s*\d+\s*$/.test(left.textContent)&&parse(right,root)){
      const members=range(name,left);
      if(members.length!==3||members[1].nodeType!==3||!/^\s*:\s*$/.test(members[1].data))return;
      const before=root.ownerDocument.createElement('br'),after=root.ownerDocument.createElement('br');
      block.after(before,...members,after);
      const cap=step(legacyTriplet(left)?.last),bar=step(cap);
      let list;
      if(is(cap,header)&&trim(cap.textContent)==='capacités spéciales'&&valid(cap)&&
         is(bar,'span')&&!bar.attributes.length&&bar.childNodes.length===1&&
         is(bar.firstChild,strike)&&!bar.firstChild.attributes.length&&!bar.firstChild.children.length&&
         bar.textContent.trim()&&bar.textContent.length<250&&step(bar)===sep&&line(bar.nextSibling)){
        list=root.ownerDocument.createElement('ul');
        const li=root.ownerDocument.createElement('li');
        bar.before(list);list.append(li);li.append(bar);
      }
      const undo=()=>{if(list)list.replaceWith(bar);before.remove();after.remove();block.append(...members)};
      if(!parse(left,root)){undo();return}
      saveRepair(root,undo);
      return;
    }
    if(heads.some(hp=>hp.parentNode!==sep.parentNode))return;
    prepareDuelEffects(root,heads,sep);
    const simple=n=>is(n,'span,strong')&&n.attributes.length===1&&!n.children.length&&valid(n);
    function pair(hp){
      if(!simple(hp)||integer(hp.textContent)===null)return;
      const end=readField(hp,null,'vitalité').end,a=step(end),one=step(a);
      if(!simple(one)||!line(end.nextSibling)||end.nextSibling.attributes.length||end.nextSibling.nextSibling!==a)return;
      const last=readField(one,a,stat(one)).end,b=step(last),two=step(b);
      if(![a,one,b,two].every(simple)||!is(a,header)||!is(b,header)||!line(last.nextSibling)||last.nextSibling.attributes.length||last.nextSibling.nextSibling!==b||
         [a,b].some(n=>n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==step(n))||
         [one,two].some(v=>integer(v.textContent)===null)||two.nextSibling&&(!line(two.nextSibling)||two.nextSibling.attributes.length))return;
      if(trim(a.textContent)==='dégâts'&&trim(b.textContent)==='vitesse'&&stat(one)==='dégâts'&&stat(two)==='vitesse')
        return {reverse:true,a,b,two};
      if(trim(a.textContent)==='vitesse'&&trim(b.textContent)==='dégâts'&&stat(one)==='vitesse'&&stat(two)==='vitesse'&&
         one.className===two.className&&two.className==='vitesse'&&one===last&&
         (hp===left?step(two)===sep:!step(two)||step(two).nodeType===3&&/^\s*\([^()\n]{1,140}\)\s*$/.test(step(two).data)&&!step(step(two))))
        return {reverse:false,two};
    }
    const pairings=heads.map(pair);
    if(pairings.every(Boolean)&&pairings[0].reverse===pairings[1].reverse){
      if(!pairings[0].reverse){
        const names=heads.map(hp=>key(hp.previousElementSibling.textContent));
        const match=/^\[duel\] (.{1,100}) contre (.{1,100}?)\s*(?:- t\d{1,3})?$/.exec(key(titled.textContent));
        if(!match||names[0]===names[1]||names.some((n,i)=>n!==match[i+1]))return;
      }
      for(const row of pairings){
        if(row.reverse){
          const nodes=range(row.b,row.two),br=row.b.previousSibling,inserted=root.ownerDocument.createElement('br');
          if(line(row.two.nextSibling)){
            nodes.push(row.two.nextSibling);
            saveRepair(root,()=>br.after(...nodes));row.a.before(...nodes);
          }else{
            saveRepair(root,()=>{inserted.remove();br.after(...nodes)});
            row.a.before(...nodes,inserted);
          }
        }else{
          saveRepair(root,()=>row.two.className='vitesse');
          row.two.className='dégâts';
        }
      }
      return;
    }
    const lists=heads.map(hp=>step(legacyTriplet(hp)?.last));
    if(lists.every(ul=>is(ul,'ul')&&!ul.attributes.length&&ul.children.length&&visibleMarker(ul,root)&&!unsafe([ul])&&
      Array.from(ul.childNodes).every(n=>blank(n)||legacyPlainItem(n)&&is(n.firstChild,'em')&&
        !n.firstChild.attributes.length&&!n.firstChild.children.length&&n.firstChild.nextSibling?.nodeType===3&&
        /^\s*(?:\([^()]{1,70}\)\s*)?:\s*\S/.test(n.firstChild.nextSibling.data)))){
      for(const ul of lists){
        const title=root.ownerDocument.createElement('span');
        title.className='bestiaire-champ';title.textContent='Capacités spéciales';
        saveRepair(root,()=>title.remove());ul.before(title);
      }
    }
  }
  function repairMisspelledList(root,heads){
    const [left,hp,right]=heads,name=hp.previousElementSibling,sep=step(hp),block=name?.parentElement;
    if(!is(name,'span.bestiaire-name')||name.attributes.length!==1||name.children.length||
       !visibleMarker(name,root)||trim(name.textContent)!=='mirage'||!line(name.previousSibling)||
       name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
       hp.attributes.length!==1||hp.children.length||!line(hp.nextSibling)||
       !is(sep,'div.combat-séparation')||!versus(sep.textContent)||!simpleRule(sep)||!visibleMarker(sep,root)||
       !range(left,name).length||!range(sep,right).length||!heads.every(n=>visibleMarker(n,root)&&integer(n.textContent)!==null)||
       block.closest('ul,li,ol')||!is(block.firstChild,'div.titre')||!visibleMarker(block.firstChild,root)||
       !/\bduel\b/i.test(block.firstChild.textContent)||!legacyTriplet(left)||!legacyTriplet(right))return;
    const items=Array.from(block.querySelectorAll('li'));
    if(!items.length||items.some(item=>item.parentNode!==block||item.className!=='capacité_spéciale"'||
        item.attributes.length!==1||!visibleMarker(item,root)||!is(item.firstChild,'em')||unsafe([item]))||
       !items.some(n=>trim(n.firstChild.textContent)==='mirage'&&/^Mirage\s*:\s*Crée une image rémanente/i.test(n.textContent.trim())&&
                       range(left,n).length&&range(n,name).length))return;
    const effect=root.ownerDocument.createElement('strong');
    effect.className='bestiaire-nom';effect.textContent=name.textContent;
    const undo=()=>{effect.replaceWith(name);for(const n of items)n.className='capacité_spéciale"'};
    name.replaceWith(effect);for(const n of items)n.className='capacité_spéciale';
    if(!parse(left,root)||!parse(right,root)){undo();return}
    saveRepair(root,undo);
  }
  function opposingForm(root,name,hp,label,speed,damageLabel,damage){
    const block=hp.parentElement,team=step(name,'previousSibling'),divider=step(team,'previousSibling');
    if(block!==root&&block.parentElement!==root||!line(name.previousSibling)||
       !scopeRaces.has(name.className)&&!is(name,'.bestiaire-nom,.invocation,.pnj')||
       !is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       !visibleMarker(divider,root)||!is(team,'em,i')||team.attributes.length||team.childNodes.length!==2||
       team.firstChild.nodeType!==3||!official.test(trim(team.firstChild.data))||stat(team.lastChild)!=='vitesse'||
       !/^\d+$/.test(team.lastChild.textContent)||!visibleMarker(team,root))return;
    const cap=step(damage),answer=cap?.nextSibling;
    if(![label,damageLabel,cap].every(n=>is(n,'strong')&&n.className==='fiche-champ')||
       !line(cap.previousSibling)||trim(cap.textContent)!=='capacités spéciales'||!abilityText(answer,/^:\s*\/$/)||
       step(answer)||!bareName(name)||siegeEngine(name.textContent)||stat(hp)!=='vitalité'||
       [hp,speed,damage].some(n=>!/^\d+$/.test(n.textContent))||
       label.nextSibling.nextSibling!==speed||damageLabel.nextSibling.nextSibling!==damage||
       !range(name,cap).every(n=>n.nodeType===3||n.nodeType===1&&!n.children.length&&
         n.attributes.length===(line(n)?0:1)&&visibleMarker(n,root)))return;
    for(const node of block.children){
      if(node===divider)break;
      if(!is(node,vital))continue;
      const other=legacyTriplet(node);
      if(other&&range(other.name,other.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return cap;
    }
  }
  function repairDuelForms(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    if(!archiveProof(root)){
      repairProfileDuel(root);
      if(!archiveProof(root))return;
    }
    repairDuelPair(root);
    const valid=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol')&&!unsafe([n]);
    const colon=n=>n?.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data);
    const wrap=(n,cls)=>{
      const tag=root.ownerDocument.createElement('strong');
      tag.className=cls;
      saveRepair(root,()=>tag.replaceWith(n));
      n.before(tag);tag.append(n);
    };
    for(const hp of root.querySelectorAll(vital)){
      if(!valid(hp)||!healthOnlyValue(hp.textContent))continue;
      const name=hp.previousElementSibling;
      if(!valid(name)||!colon(name)||name.nextSibling.nextSibling!==hp||name.children.length||
         !name.textContent.trim()||name.textContent.length>100)continue;
      const label=step(readField(hp,null,'vitalité').end),speed=step(label),damageLabel=step(speed),damage=step(damageLabel);
      if(bareName(name)&&is(label,header)&&trim(label.textContent)==='vitesse'&&is(speed,'strong.vitesse')&&
         !speed.childNodes.length&&speed.attributes.length===1&&valid(speed)&&valid(label)&&colon(label)&&
         speed.nextSibling?.nodeType===3&&/^\s*\([-−]\d+\/tour\)\s*$/i.test(speed.nextSibling.data)&&
         line(speed.nextSibling.nextSibling)&&is(step(speed.nextSibling),header)&&trim(step(speed.nextSibling).textContent)==='dégâts'&&
         stat(step(step(speed.nextSibling)))==='dégâts'&&valid(step(speed.nextSibling))&&valid(step(step(speed.nextSibling)))){
        const unknown=root.ownerDocument.createElement('span');
        unknown.textContent='?';unknown.setAttribute('aria-label','Vitesse non renseignée');
        saveRepair(root,()=>unknown.remove());speed.append(unknown);
        continue;
      }
      const standard=is(label,header)&&is(damageLabel,header);
      if(standard&&!is(name,'span.bestiaire-nom[id],a[href]'))continue;
      if(![label,speed,damageLabel,damage].every(valid)||!colon(label)||!colon(damageLabel)||
         !line(label.previousSibling)||!line(damageLabel.previousSibling)||!/^vitesse$/i.test(trim(label.textContent))||
         !/^dégâts?$/i.test(trim(damageLabel.textContent))||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !/^\d/.test(speed.textContent.trim())||!/^\d/.test(damage.textContent.trim()))continue;
      if(standard){
        if(is(name,'span.bestiaire-nom[id]')&&name.attributes.length===2&&/^[a-z][\w-]{0,60}$/i.test(name.id)||
           is(name,'a[href]')&&name.attributes.length===1&&/^https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\w-]+$/i.test(name.getAttribute('href')))
          wrap(name,'bestiaire-nom');
        continue;
      }
      if(is(label,'strong.fiche-champ')&&!publishedBefore2024(root)){
        const cap=opposingForm(root,name,hp,label,speed,damageLabel,damage);
        if(cap)for(const n of [label,damageLabel,cap]){
          const copy=root.ownerDocument.createElement('strong');
          copy.className='bestiaire-champ';copy.textContent=n.textContent;
          saveRepair(root,()=>copy.replaceWith(n));n.replaceWith(copy);
        }
        continue;
      }
      const legacy=n=>is(n,'span,strong')&&!n.children.length&&(
        !n.attributes.length&&is(n,'strong')||n.attributes.length===1&&n.className.toLowerCase()===name.className.toLowerCase()&&name.classList.length===1);
      if(!bareName(name)||!legacy(label)||!legacy(damageLabel))continue;
      const cap=step(damage);
      for(const n of [label,damageLabel,...(legacy(cap)&&/^capacités? spéciales?$/.test(trim(cap.textContent))&&valid(cap)?[cap]:[])]){
        const original=n.getAttribute('class');
        saveRepair(root,()=>original===null?n.removeAttribute('class'):n.setAttribute('class',original));
        n.className='bestiaire-champ';
      }
    }
  }
  function openingRule(root,rules){
    const first=rules[0];
    if(rules.length!==2||!is(first,'div.bestiaire-séparation')||first.childNodes.length||first.attributes.length!==1||
       !visibleMarker(first,root)||!newFormatAllowed(first)||!visibleMarker(rules[1],root)||!simpleRule(rules[1])||
       !Array.from(root.querySelectorAll('.titre,.titrerace')).some(n=>visibleMarker(n,root)&&(isCombatTitle(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root))&&
          n.compareDocumentPosition(first)&4))return;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root,true)&&!n.closest('li,ol,ul')&&
      (visibleMarker(n,root)||n.childNodes.length===2&&n.firstChild.nodeType===3&&/^\d+$/.test(n.firstChild.data.trim())&&
        is(n.lastChild,'dl.codebox.spoiler')&&trim(n.lastChild.firstElementChild?.textContent||'')==='calc')&&legacyTriplet(n,true));
    if(heads.some(n=>n.compareDocumentPosition(first)&4)||!heads.some(n=>n.compareDocumentPosition(rules[1])&4)||
       !heads.some(n=>rules[1].compareDocumentPosition(n)&4))return;
    if(decorate(first,'data-fdc-rule'))rules.shift();
  }
  function repairGroups(root,dividers){
    const doc=root.ownerDocument;
    const skip=n=>line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim();
    const separators=Array.from(root.querySelectorAll('div.combat-séparation,div.bestiaire-séparation')).filter(n=>active(n)&&!n.closest('li,ul,ol'));
    const centered=!separators.length&&dividers.length===1&&dividers[0];
    if(!separators.length&&(!centered||!/^---contre---$/i.test(centered.textContent.trim())||
       !newFormatAllowed(root)||!archiveContext(root)||publishedBefore2024(root)))return;
    const [rule,between]=separators;
    if(between&&is(rule,legacyRule)&&is(between,legacyRule)&&rule.attributes.length===1&&
       !rule.childNodes.length&&rule.parentNode===between.parentNode){
      const name=step(rule),hp=step(name);
      const intro=step(rule,'previousSibling'),b=step(intro,'previousSibling'),a=step(b,'previousSibling');
      const title=step(a,'previousSibling');
      if([intro,a,b].every(n=>n?.nodeType===3&&n.data.length<=150)&&
         [a,b].every(n=>/^vitesse\s+.+?\s*:\s*\d/i.test(n.data.trim()))&&
         /\ben 1er\b/i.test(intro.data)&&is(title,'.titre')&&active(title)&&dashedEncounter(title)&&
         bareName(name)&&stat(hp)==='vitalité'&&parse(hp,root)&&range(hp,between).length){
        const anchor=doc.createComment('');
        saveRepair(root,()=>anchor.replaceWith(rule));
        rule.replaceWith(anchor);
      }
    }
    const clean=n=>is(n,strike)&&!n.attributes.length;
    const enclosed=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&clean(n.firstChild);
    const marked=n=>is(n,liSelector)&&n.childNodes.length===1&&clean(n.firstChild)&&
      n.textContent.trim()&&!n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li');
    const gap=n=>clean(n)&&n.childNodes.length&&Array.from(n.childNodes).every(skip);
    const starts=n=>bareName(n)&&stat(step(n))==='vitalité';
    const reward=n=>n?.nodeType===3?/^\s*butins?\s*[?:]/iu.test(n.data):
      is(n,'u,span.bestiaire-champ,b,strong')&&!n.children.length&&lootHeading.test(n.textContent);
    for(const bar of root.querySelectorAll(strike)){
      if(!root.contains(bar)||!clean(bar)||!active(bar)||bar.parentElement.closest(strike+',ul,ol,li')||
         !bar.querySelector(vital)||!bar.querySelector(fast))continue;
      const frame=enclosed(bar.parentElement)?bar.parentElement:bar;
      let end=frame;
      while(marked(end.nextSibling)||gap(end.nextSibling)&&marked(end.nextSibling.nextSibling))end=end.nextSibling;
      const source=range(frame,end),flat=[],saved=[];
      const second=end===frame&&!centered&&secondFallenActor(root,bar,separators);
      function collect(n){
        if(enclosed(n)&&n.firstChild.querySelector(vital)&&n.firstChild.querySelector(fast)){
          const children=Array.from(n.firstChild.childNodes);
          saved.push([n.firstChild,children]);flat.push(...children);
        }else if(n===second||gap(n)){
          const children=Array.from(n.childNodes);
          saved.push([n,children]);flat.push(...children);
        }else flat.push(n);
      }
      const raw=Array.from(bar.childNodes);
      raw.forEach(collect);source.slice(1).forEach(collect);
      const names=flat.filter(starts);
      if(centered){
        const hp=names.length===1&&step(names[0]);
        if(frame.parentElement!==centered.parentElement||!(centered.compareDocumentPosition(frame)&4)||
           end!==frame||saved.length||!hp||hp.children.length||hp.textContent.trim()!=='0'||!legacyTriplet(hp,true))continue;
      }
      if(!names.length||names.length===1&&end===frame&&!saved.length&&
         !flat.some(reward))continue;
      if(names.length>80||unsafe(source)||frame===root||
         source.some(n=>n.querySelector('[hidden],[inert],blockquote,q,.spoiler,.quote,.signature_div,pre,code,.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation')))return false;
      const rows=[],out=[],shells=[];
      for(const node of flat){
        if(starts(node))rows.push([]);
        if(rows.length)rows.at(-1).push(node);
        else if(skip(node))out.push(node);
        else return false;
      }
      const anchor=doc.createComment('');
      frame.before(anchor);
      saveRepair(root,()=>{
        for(const n of out)n.remove();
        bar.replaceChildren(...raw);
        for(const [el,children] of saved)el.replaceChildren(...children);
        anchor.replaceWith(...source);
      });
      source.forEach(n=>n.remove());
      function wrap(nodes){
        const span=doc.createElement('span'),inner=doc.createElement(bar.localName);
        inner.append(...nodes);span.append(inner);out.push(span);
        return span;
      }
      for(const row of rows){
        const loot=row.findIndex(reward);
        if(loot>=0){
          let last=loot;
          while(last+1<row.length&&!line(row[last+1]))last++;
          if(!line(row[loot-1])||row.slice(loot+1,last+1).some(n=>n.nodeType!==3&&!is(n,'a,b,i,em,font,span,strong,u,img'))||
             !row.slice(last+1).every(skip))return false;
          shells.push(wrap(row.slice(0,loot-1)));
          out.push(row[loot-1]);wrap(row.slice(loot,last+1));out.push(...row.slice(last+1));
        }else shells.push(wrap(row));
      }
      anchor.after(...out);
      for(const shell of shells){
        const hp=shell.querySelector(vital),card=hp&&parse(hp,root);
        if(!card?.crossed||card.partial||card.nodes[0]!==shell||card.nodes.length!==1||
           shell.querySelectorAll(vital).length!==1)return false;
      }
    }
  }
  function hybridNames(root){
    if(!root?.querySelector('span.hybride')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,heading=frame?.querySelector('div.titre');
    if(!is(frame,'div')||frame.attributes.length||!heading||heading.parentElement!==frame||
       !visibleMarker(heading,root)||heading.children.length||frame.querySelectorAll('.titre').length!==1||
       unsafe([frame])||rawOpening.test(frame.textContent))return;
    const title=key(heading.textContent);
    const clan=/^(?:\[intervention faction\]\s*)?début du combat hybrides - skarniens$/.test(title);
    if(!clan&&!/^(?:début du )?combat hybrides contre lapinous(?: \(t[23]\))?$/.test(title))return;
    const divider=frame.querySelector('div.bestiaire-séparation');
    if(!divider||divider.parentElement!==frame||!visibleMarker(divider,root)||divider.textContent.trim()||
       frame.querySelectorAll(legacyRule).length!==1)return;
    const names=[],seen=new Set(),heads=Array.from(frame.querySelectorAll(vital));
    if(heads.length!==(clan?6:8))return;
    const roster=clan?/^guerrier du clan rektimus [a-d]$/:/^(?:archer rabclaw [ab]|[ée]claireur rabclaw [a-d])$/;
    for(const [index,hp] of heads.entries()){
      const player=index<2,name=hp.previousElementSibling,sep=hp.previousSibling;
      const fallen=is(hp.parentElement,'div.combat-vaincu')&&hp.parentElement.parentElement===frame;
      if(!name||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         !(heading.compareDocumentPosition(name)&4)||!!(name.compareDocumentPosition(divider)&4)!==player||
         !fallen&&hp.parentElement!==frame||fallen&&(player||hp.parentElement.attributes.length!==1||hp.parentElement.classList.length!==1)||
         sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data)||name.nextSibling!==sep||
         !/^\d{1,8}$/.test(hp.textContent.trim())||hp.children.length)return;
      const id=key(name.textContent);
      if(!id||seen.has(id)||id.length>80)return;
      if(player){
        if(!is(name,'span.hybride')||name.attributes.length!==1||name.classList.length!==1)return;
      }else if(!roster.test(id)||!(is(name,'b')&&!name.attributes.length||
          is(name,'span.bestiaire-nom')&&name.attributes.length===1&&name.classList.length===1))return;
      let end=readField(hp,null,'vitalité').end;
      for(const kind of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!line(end.nextSibling)||!is(label,header)||trim(label.textContent)!==kind||
           !visibleMarker(label,root)||!is(value,'strong')||stat(value)!==kind||value.children.length||
           !visibleMarker(value,root)||!/^\d{1,8}$/.test(value.textContent.trim())||
           label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==value)return;
        end=value;
      }
      names.push(name);seen.add(id);
    }
    return names;
  }
  function repairHybridNames(root){
    const names=hybridNames(root);
    if(!names)return;
    for(const source of names){
      const name=root.ownerDocument.createElement('strong');
      name.className=source.className||'bestiaire-nom';name.textContent=source.textContent;
      saveRepair(root,()=>name.replaceWith(source));
      source.replaceWith(name);
    }
  }
  function freeMirageDuel(root,list,foe,hp,name,item){
    const frame=list.parentElement,title=frame.querySelector(':scope > div.titre');
    const clear=frame.nextSibling,signature=clear?.nextSibling;
    const signed=frame===root.firstChild&&!list.nextSibling&&is(clear,'div[class="clear"]')&&
      clear.attributes.length===1&&!clear.firstChild&&is(signature,'div[class="signature_div"]')&&
      signature.attributes.length===1&&!signature.nextSibling;
    if(!visibleMarker(title,root)||!isCombatTitle(title.textContent)||!range(title,foe).length||
       list.lastChild!==item||step(list)||!signed&&!lastMirageLine(list,root)||!nativeContinuation(item)||
       !is(item,'li.capacité_spéciale.active,li.capacité_spéciale.inactive')||item.classList.length!==2)return;
    const owner=legacyTriplet(hp);
    if(!owner||mirageOwner(name)!==key(owner.name.textContent)||!is(owner.last,'strong.dégâts'))return;
    const sep=step(owner.name,'previousSibling'),last=step(sep,'previousSibling'),heading=step(owner.last);
    if(sep?.nodeType!==3||!mirageDivider(sep,root)||!line(sep.previousSibling)||!line(sep.nextSibling)||
       !is(last,liSelector)||!range(last,owner.name).slice(1,-1).every(n=>n===sep||neutralBreak(n))||
       !abilityHeading(heading)||!visibleMarker(heading,root)||!abilityText(heading.nextSibling,/^:$/)||
       !line(heading.nextSibling.nextSibling))return;
    const prefix=range(list.firstChild,last),effects=range(heading.nextSibling.nextSibling,name).slice(0,-1);
    const native=n=>neutralBreak(n)||nativeContinuation(n);
    if(!prefix.every(native)||!effects.every(native)||actorExample(effects)||
       !effects.some(n=>is(n,liSelector)&&mirageAbility(n))||
       !range(owner.name,heading).every(n=>neutralBreak(n)||abilityText(n,/^:$/)||
         is(n,'strong,span.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root)))return;
    const complete=card=>card&&!card.partial&&card.fields.length===2&&
      [card.health,...card.fields].every(f=>!f.val.children.length&&integer(f.val.textContent)!==null&&!f.after.length);
    const tail=range(last.nextSibling,item),undo=()=>list.append(...tail);
    let valid=false;
    try{
      list.after(...tail);
      const rival=parse(foe,root),carrier=parse(hp,root);
      valid=complete(rival)&&rival.list===list&&complete(carrier)&&carrier.name===owner.name&&
        carrier.label===heading&&carrier.last===step(name,'previousSibling');
      if(valid)saveRepair(root,undo);
    }finally{if(!valid)undo()}
  }
  function freeNamedMirage(root,name){
    const list=name.parentElement,frame=list.parentElement,caption=step(list,'previousSibling');
    if(list.attributes.length||!is(frame,'div')||frame.attributes.length||frame.parentElement!==root||
       !abilityHeading(caption)||!visibleMarker(caption,root)||!newFormatAllowed(list)||publishedBefore2024(root)||
       !archiveContext(root)||unsafe([list])||displayHidden(list)||rawOpening.test(list.textContent))return;
    const damage=step(caption,'previousSibling');
    if(!is(damage,'strong.dégâts'))return;
    let hp=damage.previousElementSibling;
    while(hp&&!is(hp,vital))hp=hp.previousElementSibling;
    const first=legacyTriplet(hp);
    if(first?.last!==damage||!visibleMarker(first.name,root)||name.children.length||name.classList.length!==1||
       name.attributes.length!==1||!visibleMarker(name,root)||!line(name.previousSibling))return;
    const colon=name.nextSibling,value=colon?.nextSibling,lineItem=step(value);
    if(!abilityText(colon,/^:$/)||!is(value,'strong.vitalité')||value.children.length||
       value.attributes.length!==1||value.classList.length!==1||!visibleMarker(value,root)||
       !/^[1-9]\d{0,7}$/.test(value.textContent.trim())||!line(value.nextSibling)||
       !strictMirageLine(lineItem)||!range(value,lineItem).slice(1,-1).every(neutralBreak))return;
    const inner=list.querySelector(':scope > strong.vitalité');
    if(inner!==value)return freeMirageDuel(root,list,hp,inner,name,lineItem);
    if(mirageOwner(name)!==key(first.name.textContent)||
       list.querySelector('li li,ul,ol,[style],[hidden],[inert],[aria-hidden],'+untouched))return;
    const before=range(list.firstChild,name).slice(0,-1);
    if(!before.some(n=>is(n,liSelector)&&mirageAbility(n))||actorExample(before)||
       !before.every(n=>neutralBreak(n)||is(n,liSelector)&&n.attributes.length===1&&n.textContent.trim()&&
         !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation')))return;
    const after=step(lineItem),sep=after||step(list);
    if(sep){
      const rival=step(sep);
      if(!mirageDivider(sep,root)||!visibleMarker(rival,root)||!legacyTriplet(step(rival)))return;
    }else if(!lastMirageLine(list,root))return;
    let start=name;
    while(neutralBreak(start.previousSibling))start=start.previousSibling;
    const nodes=range(start,list.lastChild);
    saveRepair(root,()=>list.append(...nodes));
    list.after(...nodes);
  }
  function freeIllusion(root){
    for(const name of root.querySelectorAll('ul > strong.invocation'))freeNamedMirage(root,name);
    if(!root.querySelector('li > div.combat-séparation')||!archiveContext(root)||!archiveProof(root)||!newFormatAllowed(root))return;
    for(const hp of root.querySelectorAll('strong.bestiaire-nom + strong.vitalité')){
      const name=hp.previousElementSibling,holder=name.parentElement,label=step(hp);
      if(name.textContent.trim()!=='Mirage'||name.children.length||hp.children.length||integer(hp.textContent)===null||
         !/^\s*:\s*$/.test(hp.previousSibling?.data||'')||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
         step(label)||!line(label.previousSibling)||[hp,name,label].some(n=>concealed(n,root,true)||unsafe([n]))||
         holder.closest(reservedZones)||unsafe([holder]))continue;
      const knocked=is(holder,strike)&&!holder.attributes.length&&holder.firstChild===name&&hp.textContent.trim()==='0';
      const box=knocked?holder.parentElement:holder,fx=step(holder),sep=fx?.querySelector?.(':scope > div.combat-séparation');
      if(!is(box.parentElement,'div')||!is(fx,liSelector)||!sep||!versus(sep.textContent)||!readableChildren(fx)||concealed(fx,root,true)||
         !/^Mirage\s*:\s*Subit les dégâts à la place d(?:e |['’])/i.test(fx.textContent.trim())||
         !is(step(box,'previousSibling'),liSelector)||!active(box.parentElement)||box.parentElement.closest('li,ul,ol')||
         !range(name,holder.lastChild).every(n=>[name,hp,label].includes(n)||blank(n)||line(n)))continue;
      if(knocked){
        if(!is(box,'span')||box.attributes.length||box.firstChild!==holder||!is(fx.firstChild,strike)||
           !Array.from(box.childNodes).every(n=>n===holder||line(n)||blank(n)||is(n,liSelector)))continue;
        rememberChildren(root,box.parentElement,box,holder);
        box.replaceWith(...holder.childNodes,...Array.from(box.childNodes).slice(1));
      }else if(is(holder,liSelector)&&line(name.previousSibling)&&mirageAbility(holder)){
        const nodes=range(name,holder.lastChild);
        saveRepair(root,()=>holder.append(...nodes));holder.after(...nodes);
      }
    }
  }
  function isolatedMirages(root){
    if(!archiveContext(root,true)||!newFormatAllowed(root)||!root.querySelector('[data-fdc]'))return;
    for(const name of root.querySelectorAll('strong.bestiaire-nom')){
      if(!active(name)||!visibleMarker(name,root)||name.closest('li,ol,ul')||name.children.length||key(name.textContent)!=='mirage')continue;
      const hp=step(name),bar=name.parentElement,dead=is(bar,strike),shell=dead?bar.parentElement:null;
      if(name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(hp,vital)||hp.children.length||!visibleMarker(hp,root)||integer(hp.textContent)===null||
         dead&&(bar.attributes.length||bar.childNodes.length!==3||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||hp.textContent.trim()!=='0'))continue;
      let first=dead?shell:name,last=dead?shell:hp,next=step(last),label,loose;
      if(!dead&&is(next,header)&&trim(next.textContent)==='capacités spéciales'&&visibleMarker(next,root)){
        const item=step(next);
        if(!is(item,liSelector)||concealed(item,root,true)||unsafe([item])||!readableChildren(item)||item.querySelector('.vitalité,.combat-séparation,li,ul,ol')||
           !/^Mirage\s*:\s*Subit les dégâts à la place d(?:e |['’])[^:]{1,90}\.?$/i.test(item.textContent.trim()))continue;
        label=next;last=item;loose=[item];next=step(item);
      }
      const terminal=!next;
      if(terminal){
        if(dead||loose||!integer(hp.textContent)||!effect(name)||!effect(hp))continue;
        if(bar!==root){
          const end=step(bar);
          if(!is(bar,'div')||bar.attributes.length||bar.parentElement!==root||
             end&&(!is(end,'div.clear')||end.childNodes.length||step(end)))continue;
        }
      }else if(!is(next,'.combat-séparation,[data-fdc]')||(!originals.has(next)&&!(visibleMarker(next,root)&&versus(next.textContent))))continue;
      let prev=step(first,'previousSibling');
      if(!prev&&is(first.parentElement,'em')&&!first.parentElement.attributes.length)prev=step(first.parentElement,'previousSibling');
      if(!is(prev,'[data-fdc]')||!originals.has(prev)||!line(first.previousSibling)&&!loose)continue;
      if(!loose){
        let found=false,actor=prev;
        while(is(actor,'[data-fdc]')&&originals.has(actor)){
          if(Array.from(actor.querySelectorAll('li')).some(li=>!li.closest(reservedZones)&&!displayHidden(li)&&readableChildren(li)&&
             (!terminal||mirageAbility(li))&&/^Mirage\s*:\s*Crée une image rémanente/i.test(li.textContent.trim()))){found=true;break}
          if(terminal)break;
          const before=step(actor,'previousSibling');
          actor=!before&&is(actor.parentElement,'em')&&!actor.parentElement.attributes.length?
            step(actor.parentElement,'previousSibling'):before;
        }
        if(!found)continue;
      }
      const nodes=range(first,last);
      if(!nodes.length||unsafe(nodes))continue;
      build({name,nodes,parents:dead?[shell,bar]:[],health:{kind:'vitalité',val:hp,after:[]},fields:[],auxiliary:true,
        noPortrait:true,healthOnly:true,out:hp.textContent.trim()==='0',label,loose,none:!loose});
    }
  }
  function freeCrossedDuel(root,item,sep,team){
    const first=item.nextSibling,group=first?.nextSibling;
    const shell=step(team),bar=shell?.firstElementChild,speed=team.lastElementChild;
    const caption=step(item,'previousSibling');
    const blocked='[hidden],[inert],blockquote,q,.spoiler,.spoiler_content,.quote,.signature_div,.post-signature,ul,ol,code,pre';
    if(!is(caption,header)||!active(caption)||!/^capacités? spéciales?$/.test(trim(caption.textContent))||
       !is(item.firstElementChild,'em')||!is(first,liSelector)||first.childNodes.length!==1||
       !is(first.firstChild,strike)||!is(group,strike)||group.attributes.length||
       team.attributes.length||team.childNodes.length!==2||team.firstChild.nodeType!==3||
       !official.test(trim(team.firstChild.data))||stat(speed)!=='vitesse'||speed.children.length||
       integer(speed.textContent)===null||shell!==item.lastChild||!is(shell,'span')||
       shell.attributes.length||shell.childNodes.length!==1||!is(bar,strike)||bar.attributes.length||
       bar.querySelectorAll(vital).length!==1||!line(bar.lastChild)||
       unsafe([item,first,group])||[item,first,group].some(n=>n.matches(blocked)||n.querySelector(blocked)))return false;
    let begin=sep;
    while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
    const tail=range(begin,shell);
    if(!tail.every(n=>n===sep||n===team||n===shell||line(n)||blank(n)))return false;
    const raw=Array.from(group.childNodes),leading=[],rows=[],shells=[];
    for(const n of raw){
      if(bareName(n)&&stat(step(n))==='vitalité')rows.push([]);
      if(rows.length)rows.at(-1).push(n);
      else if(line(n)||blank(n))leading.push(n);
      else return false;
    }
    if(rows.length<2||rows.length!==group.querySelectorAll(vital).length)return false;
    saveRepair(root,()=>{
      group.replaceChildren(...raw);
      for(const node of shells)node.remove();
      item.after(first,group);
      item.append(...tail);
    });
    item.after(...tail);
    bar.append(first);
    for(const nodes of rows){
      const outer=root.ownerDocument.createElement('span'),inner=root.ownerDocument.createElement(group.localName);
      outer.append(inner);inner.append(...nodes);
      shells.push(outer);
    }
    group.replaceWith(...leading,...shells);
    for(const outer of [shell,...shells]){
      const card=parse(outer.querySelector(vital),root);
      if(!card?.crossed||card.partial||outer.querySelectorAll(header).length!==3||card.nodes.length!==1||
         (outer===shell&&!card.loose?.includes(first)))return false;
    }
    return true;
  }
  function freeDuel(root,sep){
    const item=sep.parentElement;
    if(!is(item,liSelector)||!is(item.parentElement,'div')||!active(item.parentElement)||
       item.closest('ul,ol')||!is(step(item),liSelector)||!line(sep.previousSibling))return;
    const name=step(sep),hp=step(name);
    if(is(name,'em'))return freeCrossedDuel(root,item,sep,name);
    if(!bareName(name)||stat(hp)!=='vitalité')return;
    let end=item.lastElementChild;
    while(line(end))end=end.previousElementSibling;
    if(!is(end,header)||!/^capacités? spéciales?$/.test(trim(end.textContent))||step(end))return;
    let begin=sep;
    while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
    const tail=range(begin,item.lastChild);
    if(!tail.length||unsafe(tail)||tail.filter(n=>is(n,vital)).length!==1||
       tail.filter(n=>is(n,header)).length!==3||!tail.every(n=>n.nodeType===3||is(n,'br,strong,span')||n===sep))return;
    saveRepair(root,()=>item.append(...tail));
    item.after(...tail);
  }
  function numericMirage(label,root,hp){
    const value=label.nextSibling;
    if(value?.nodeType!==3||!/^\s*:\s*\d{1,4}\s*$/.test(value.data)||!line(value.nextSibling)||
       !archiveHas(root,'mirageTexte')||label.attributes.length!==1||concealed(label,root,true)||
       !is(hp.previousElementSibling,'strong.humain')||key(hp.previousElementSibling.textContent)!=='elijah')return;
    if(label.children.length){
      const box=label.firstChild,bar=box?.firstChild;
      if(!/^\s*:\s*0\s*$/.test(value.data)||label.childNodes.length!==1||!is(box,'span')||box.attributes.length||
         box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||bar.children.length)return;
    }
    const next=step(value),speed=step(next);
    if(!is(next,header)||trim(next.textContent)!=='vitesse'||stat(speed)!=='vitesse'||!visibleMarker(speed,root))return;
    for(let n=speed.nextSibling;n;n=n.nextSibling){
      if(is(n,'.combat-séparation,.titre,.vitalité'))break;
      const title=is(n,liSelector)?n.firstElementChild:n;
      if(is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage (artefact)'&&
         !title.closest(reservedZones)&&!concealed(title,root,true))return value;
    }
  }

  function repairAfterimage(root){
    if(!archiveHas(root,'imageRemanente')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame]))return;
    const names=Array.from(frame.children).filter(el=>is(el,'strong.bestiaire-nom')&&trim(el.textContent)==='image rémanente');
    if(names.length!==1)return;
    const name=names[0],hp=step(name),effect=step(hp);
    if(!visibleMarker(name,root)||name.children.length||stat(hp)!=='vitalité'||!visibleMarker(hp,root)||
       hp.children.length||!/^\d{1,4}$/.test(hp.textContent)||!line(hp.nextSibling))return;
    const item=is(effect,liSelector),title=item?effect.firstChild:effect?.nextSibling;
    if(!item&&!star(effect)||!is(title,'em')||title.children.length||trim(title.textContent)!=='mirage'||
       concealed(title,root,true)||title.closest(reservedZones))return;
    const text=title.nextSibling;
    if(text?.nodeType!==3||!/^\s*:\s*(?:prends|subit) les dégâts à la place d['’](?:ara|ehawee)\.\s*$/i.test(text.data)||
       (item?text!==effect.lastChild:!line(text.nextSibling)))return;
    const divider=step(item?effect:text);
    if(!is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||!visibleMarker(divider,root))return;
    const headerNode=root.ownerDocument.createElement('span'),colon=root.ownerDocument.createTextNode(' : ');
    headerNode.className='bestiaire-champ';headerNode.textContent='Capacités spéciales';
    if(!item)preparedAbilityRows.set(headerNode,{label:headerNode,last:text,rows:[{parts:[title,text],unknown:true}]});
    saveRepair(root,()=>{preparedAbilityRows.delete(headerNode);headerNode.remove();colon.remove()});
    effect.before(headerNode,colon);
  }
  function repairDuelNames(root){
    const rule=['duelRabclawSobek','duelRabclawLonann','duelMelas','duelLonann','duelHoly','duelGarran','duelAeden']
      .find(name=>archiveHas(root,name));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    if(rule==='duelGarran')return repairTeamNames(root);
    const robot='G.L.A.D.I.A.T.O.R',merc='Mercenaire Rabclaw',lonann='Lonann Alhazred';
    const [left,right,pattern]={
      duelRabclawSobek:[merc,'Sobek Elpoemer',/^\[PNJ\] Mercenaire Rabclaw CONTRE Sobek Elpoemer$/],
      duelRabclawLonann:[merc,lonann,/^Mercenaire Rabclaw CONTRE Lonann Alhazred$/],
      duelMelas:['Mélaskholés',robot,/^(?:Début du combat|Combat) Mélaskholés vs G\.L\.A\.D\.I\.A\.T\.O\.R$/],
      duelLonann:[lonann,robot,/^\[Joueur vs PNJ\] Lonann Alhazred vs G\.L\.A\.D\.I\.A\.T\.O\.R$/],
      duelHoly:['@Holy',merc,/^Combat Holy - Mercenaire Rabclaw - T[1-5]$/],
      duelAeden:[robot,'Aeden',/^\[PNJ\] G\.L\.A\.D\.I\.A\.T\.O\.R vs Aeden$/]
    }[rule];
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==2)return;
    const block=hp[0].parentElement,doc=root.ownerDocument;
    if(hp[1].parentElement!==block||block!==root&&(!is(block,'div')||block.attributes.length||block.parentElement!==root))return;
    const divs=Array.from(block.children).filter(n=>is(n,'div'));
    const titles=divs.filter(n=>pattern.test(n.textContent.trim()));
    const seps=divs.filter(n=>n.textContent.trim()===(rule==='duelMelas'?'--VERSUS--':'Contre'));
    const title=titles[0],sep=seps[0];
    if(titles.length!==1||seps.length!==1||title.children.length||!is(title,'.titre,[align="center"]')||
       !visibleMarker(title,root)||!visibleMarker(sep,root)||!readableChildren(sep)||
       (rule==='duelMelas'?(!is(sep,'div[align="center"]')||sep.childNodes.length!==1||!is(sep.firstChild,'strong')||
          sep.firstChild.children.length||sep.firstChild.attributes.length):sep.children.length!==0)||
       !(title.compareDocumentPosition(hp[0])&4)||!(hp[0].compareDocumentPosition(sep)&4)||
       !(sep.compareDocumentPosition(hp[1])&4))return;
    const raw=rule==='duelMelas'||rule==='duelLonann',heads=[];
    for(const [i,pv] of hp.entries()){
      const text=pv.previousSibling,label=i?right:left;
      if(text?.nodeType!==3||rawProtected?.has(text)||!visibleMarker(pv,root))return;
      const name=raw?text:text.previousSibling;
      if(!line(name?.previousSibling))return;
      if(raw){
        if(!/\s*:\s*$/.test(text.data)||text.data.replace(/\s*:\s*$/,'').trim()!==label)return;
      }else{
        if(!/^\s*:\s*$/.test(text.data)||!visibleMarker(name,root)||!readableChildren(name)||name.textContent.trim()!==label)return;
        if(!i){
          if(name.children.length)return;
          if(rule==='duelAeden'){
            if(!is(name,'a[href="bestiaire-nom"]')||name.attributes.length!==1)return;
          }else if(rule==='duelHoly'){
            if(!is(name,'a.mentiontag[href="/u406"][data-id="406"]')||
               Array.from(name.attributes).some(a=>!/^(?:href|rel|title|class|data-id)$/.test(a.name)))return;
          }else if(!is(name,'strong')||name.attributes.length)return;
        }else if(!bareName(name))return;
      }
      heads.push(name);
    }
    const original=Array.from(block.childNodes);
    const undo=()=>block.replaceChildren(...original);
    const wrap=(tag,cls)=>{const n=doc.createElement(tag);n.className=cls;return n};
    if(raw){
      heads.forEach((head,i)=>{
        const strong=wrap('strong',i?'pnj':'joueur');
        strong.textContent=i?right:left;
        head.replaceWith(strong,doc.createTextNode(head.data.slice(head.data.lastIndexOf(':'))));
      });
    }else{
      const strong=wrap('strong',rule==='duelHoly'?'joueur':'pnj');
      heads[0].replaceWith(strong);
      if(rule==='duelHoly')duelMentions.set(strong,'holy');
      if(is(heads[0],'a'))strong.append(heads[0]);
      else strong.textContent=left;
    }
    let divider=sep;
    if(!sep.classList.contains('combat-séparation')){
      divider=sep.cloneNode(true);divider.classList.add('combat-séparation');sep.replaceWith(divider);
    }
    if(rule==='duelHoly'){
      const token=hp[0].nextElementSibling;
      if(is(token,'span.bonus-stat')&&token.attributes.length===1&&!token.children.length&&/^\d+$/.test(token.textContent)){
        const val=wrap('span','stat-bonus');val.textContent=token.textContent;token.replaceWith(val);
      }
    }
    for(const pv of hp){
      const row=legacyTriplet(pv);
      if(!row||pv===hp[0]&&!(row.last.compareDocumentPosition(divider)&4)||!range(pv,row.last).every(n=>n.nodeType===3?!rawProtected?.has(n):visibleMarker(n,root))){undo();return}
      const bonus=step(row.last);
      if(rule==='duelAeden'&&pv===hp[1]&&is(bonus,header)){
        duelUnmarked.add(bonus);
        saveRepair(root,()=>duelUnmarked.delete(bonus));
      }
      if(rule==='duelHoly'&&pv===hp[0]&&is(bonus,'span.bestiaire-champ')&&visibleMarker(bonus,root)&&
         !bonus.children.length&&bonus.textContent==='Bonus'&&is(step(bonus),'em')&&step(bonus).textContent==='Virtuose'){
        const label=wrap('span','bestiaire-champ');label.textContent='Capacités spéciales';duelUnmarked.add(label);bonus.replaceWith(label);
      }
    }
    saveRepair(root,undo);
  }
  function repairTeamNames(root){
    const teams=Array.from(root.querySelectorAll('u')).filter(n=>visibleMarker(n,root));
    if(teams.length!==4||root.querySelector(vital))return;
    const block=teams[0].parentElement,doc=root.ownerDocument;
    if(block!==root&&(!is(block,'div')||block.parentElement!==root||block.attributes.length))return;
    const title=block.firstChild,names=['Garràn','Songe Syrzyal'];
    if(!is(title,'div[align="center"]')||!visibleMarker(title,root)||!readableChildren(title)||
       title.textContent.trim()!=='Combat Garràn VS Songe Syrzyal')return;
    const bar=step(teams[2],'previousSibling');
    if(!is(bar,'strong')||bar.attributes.length||bar.children.length||!/^[-]{10,50}$/.test(bar.textContent)||
       !visibleMarker(bar,root)||!line(bar.nextSibling))return;
    const rows=[];
    for(const [i,name] of names.entries()){
      const team=teams[2*i],powers=teams[2*i+1];
      if([team,powers].some(n=>n.parentElement!==block||n.children.length||n.attributes.length||!visibleMarker(n,root))||
         team.textContent.trim()!=='Equipe '+(i?'B':'A')+' : '+name||trim(powers.textContent)!=='capacités spéciales')return;
      const pv=step(team),speed=pv?.nextSibling?.nextSibling;
      const velocity=speed?.nextSibling,damage=velocity?.nextSibling?.nextSibling;
      const hit=damage?.nextSibling;
      if(speed?.nodeType!==3||damage?.nodeType!==3||rawProtected?.has(speed)||rawProtected?.has(damage)||speed.data.trim()!=='Vitesse :'||damage.data.trim()!=='Dégâts :'||
         ![pv,velocity,hit].every((v,k)=>is(v,'font')&&v.attributes.length===1&&v.getAttribute('color')===['green','orange','red'][k]&&
           !v.children.length&&/^\d+$/.test(v.textContent)&&line(v.nextSibling)&&visibleMarker(v,root))||
         step(hit)!==powers||!is(step(powers),'i')||!visibleMarker(step(powers),root))return;
      rows.push({name,pv,speed,velocity,damage,hit,powers});
    }
    const make=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;n.textContent=text;return n};
    rememberChildren(root,block);
    bar.replaceWith(make('div','combat-séparation',bar.textContent));
    for(const {name,pv,speed,velocity,damage,hit,powers} of rows){
      pv.replaceWith(make('strong','joueur',name),doc.createTextNode(' : '),make('strong','vitalité',pv.textContent));
      for(const [caption,value,kind] of [[speed,velocity,'Vitesse'],[damage,hit,'Dégâts']]){
        caption.replaceWith(make('span','bestiaire-champ',kind),doc.createTextNode(' : '));
        value.replaceWith(make('strong',key(kind),value.textContent));
      }
      const label=make('span','bestiaire-champ','Capacités spéciales');
      duelUnmarked.add(label);
      if(powers.textContent.trim().endsWith(':'))powers.replaceWith(label,doc.createTextNode(' : '));
      else powers.replaceWith(label);
    }
  }
  function repairFirstOpposition(root){
    if(archiveHas(root,'duelsSansTour'))return openFirstDuel(root);
    if(archiveHas(root,'separationNain')||archiveHas(root,'discipleMirage'))repairHistoricDivider(root);
  }

  function openFirstDuel(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const dividers=root.querySelectorAll('div.combat-séparation,div.bestiaire-séparation');
    const sep=dividers[0],item=sep?.parentElement,block=item?.parentElement,title=block?.firstElementChild;
    if(dividers.length!==1||!is(item,'li.capacité_spéciale')||item.attributes.length!==1||
       !is(block,'div')||block!==root&&block.parentElement!==root||block.closest(untouched)||
       !is(title,'div.titre')||title.children.length||!visibleMarker(title,root)||
       !is(sep,'div.combat-séparation')||sep.attributes.length!==1||sep.children.length||trim(sep.textContent)!=='contre'||
       !line(sep.previousSibling)||!line(sep.nextSibling)||unsafe([item])||item.querySelector('li,ul,ol,'+reservedZones))return;
    const prefix=range(item.firstChild,sep).slice(0,-1),effect=item.firstElementChild;
    if(!is(effect,'em')||effect!==item.firstChild||effect.attributes.length||effect.children.length||actorExample(prefix)||
       !prefix.every(n=>n===effect||n.nodeType===3||line(n)&&!n.attributes.length)||
       !prefix.some(n=>n.nodeType===3&&/\p{L}/u.test(n.data)))return;
    const left=block.querySelector(vital),right=step(step(sep)),heads=[left,right];
    const rows=heads.map(hp=>legacyTriplet(hp,true));
    if(!rows.every(Boolean)||left.parentElement!==block||right.parentElement!==item||step(sep)!==rows[1].name)return;
    const [a,b]=rows.map(r=>key(r.name.textContent)),orion=b==='orion';
    if(key(title.textContent)!=='[pnj] '+a+' contre '+b||
       (orion?a!=='saigo'||trim(effect.textContent)!=='rapidité':
         a!=='rowtag'||b!=='g.l.a.d.i.a.t.o.r.'||trim(effect.textContent)!=='vitesse macabre'))return;
    const labels=rows.map(r=>step(r.last));
    if(!labels.every(n=>is(n,header)&&trim(n.textContent)==='capacités spéciales')||
       step(labels[0])!==block.querySelector('li')||!is(step(item,'previousSibling'),liSelector))return;
    const end=step(labels[1]);
    if(orion?end||!is(step(item),liSelector):end?.nodeType!==3||!/^\s*:\s*\/\.\s*$/.test(end.data)||step(end)||step(item))return;
    const nodes=range(sep,item.lastChild);
    if(!nodes.every(n=>n===sep||n.nodeType===3||line(n)&&!n.attributes.length||
       is(n,'strong,span')&&n.attributes.length===1&&!n.children.length))return;
    let valid=false;
    const undo=()=>item.append(...nodes);
    try{
      item.after(...nodes);
      valid=nodes.every(n=>n.nodeType!==1||visibleMarker(n,root))&&heads.every(hp=>{
        const card=parse(hp,root);
        return card&&!card.partial&&card.fields.length===2&&card.fields.every(f=>integer(f.val.textContent)!==null);
      });
      if(valid)saveRepair(root,undo);
    }finally{if(!valid)undo()}
  }

  function repairHistoricDivider(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const dwarf=archiveHas(root,'separationNain');
    const rules=root.querySelectorAll('div.combat-sérapation,div.combat-séparation,div.bestiaire-séparation');
    const rule=rules[0],block=rule?.parentElement,title=block?.querySelector('div.titre');
    if(rules.length!==1||!is(block,'div')||block!==root&&block.parentElement!==root||!visibleMarker(title,root)||
       !visibleMarker(rule,root)||rule.attributes.length!==1||rule.children.length||!line(rule.previousSibling)||
       !line(rule.nextSibling)||!(title.compareDocumentPosition(rule)&4))return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(dwarf){
      if(rule.className!=='combat-sérapation'||trim(rule.textContent)!=='contre'||
         key(title.textContent)!=='[pnj] thauthaudarmafur contre eldariàn'||heads.length!==11||
         trim(heads[0].previousElementSibling?.textContent)!=='eldariàn'||trim(heads[2].previousElementSibling?.textContent)!=='thauthaudarmafur'||
         ![heads[0],heads[2]].every(n=>n.parentElement===block&&visibleMarker(n,root))||!legacyTriplet(heads[2])||
         !(rule.compareDocumentPosition(heads[2])&4))return;
      const retired=heads[1].parentElement,first=heads[0],opening=first.nextSibling;
      const poison=opening?.nextSibling,end=poison?.nextSibling;
      if(!defeatedBlock(retired)||retired.parentElement!==block||step(retired)!==rule||
         trim(retired.firstElementChild.textContent)!=='giscard'||retired.querySelectorAll(header).length!==3||
         ![heads[1],step(step(heads[1])),retired.lastElementChild].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&
           !n.children.length&&integer(n.textContent)!==null&&visibleMarker(n,root))||
         opening?.nodeType!==3||!/^\s*\(\s*[−-]\s*$/.test(opening.data)||!is(poison,'span.poison')||
         poison.attributes.length!==1||poison.className!=='poison'||poison.children.length||
         !visibleMarker(poison,root)||!/^\d+$/.test(poison.textContent)||end?.nodeType!==3||
         !/^\s*\/\s*tour\)\s*$/i.test(end.data)||!line(end.nextSibling))return;
      poison.classList.add('stat-malus');
      if(!legacyTriplet(first)){poison.className='poison';return;}
      retiredBoundaries.add(retired);
      saveRepair(root,()=>{retiredBoundaries.delete(retired);poison.className='poison';});
    }else{
      if(rule.className!=='bestiaire-séparation'||trim(rule.textContent)!=='versus'||
         key(title.textContent)!=='les aventurières contre le disciple'||heads.length!==4||
         heads.map(n=>key(n.previousElementSibling?.textContent)).join('|')!=='talya|ehawee|mirage|disciple du maître'||
         !heads.every(n=>n.parentElement===block&&visibleMarker(n,root))||
         step(heads[2])!==rule||step(rule)!==heads[3].previousElementSibling||
         ![heads[0],heads[1],heads[3]].every(n=>legacyTriplet(n)))return;
    }
    const original=rule.className;
    saveRepair(root,()=>rule.className=original);rule.className='combat-séparation';
  }
  function swarmGroup(root,shell,bar){
    const frame=shell.parentElement,speed=step(shell,'previousSibling'),team=speed?.previousSibling;
    const divider=step(team,'previousSibling'),title=frame.querySelector('.titre');
    if(frame.parentElement!==root||!is(title,'div.titre')||title.parentElement!==frame||title.children.length||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(title,root)||
       !/^\[combat pve\] le duo naga contre essaim de guêpes \[t\d{1,3}\]$/.test(key(title.textContent))||
       !is(divider,'div.combat-séparation')||!visibleMarker(divider,root)||!versus(divider.textContent)||
       divider.children.length||frame.querySelectorAll('.combat-séparation').length!==1||
       !abilityText(team,/^vitesse des ennemis\s*:$/i)||!line(team.previousSibling)||
       !is(speed,'strong.vitesse')||!visibleMarker(speed,root)||speed.children.length||
       !/^\d{1,8}$/.test(speed.textContent.trim())||!line(speed.nextSibling))return;
    const actor=legacyTriplet(frame.querySelector(vital));
    if(!actor||!is(actor.name,'strong.naga')||!visibleMarker(actor.name,root)||
       !range(title,actor.name).length||!range(actor.last,divider).length)return;
    const heads=Array.from(bar.querySelectorAll(vital));
    const all=heads.concat(range(shell,frame.lastChild).filter(n=>is(n,vital)));
    if(all.length!==10||heads.length<2)return;
    for(const [i,hp] of all.entries()){
      const font=hp.previousElementSibling,name=font?.firstChild;
      if(hp.parentElement!==(i<heads.length?bar:frame)||!visibleMarker(hp,root)||
         !is(font,'font[color="white"]')||font.attributes.length!==1||font.childNodes.length!==1||
         !is(name,'strong')||name.attributes.length||name.children.length||!visibleMarker(name,root)||
         key(name.textContent)!==(i<2?'reine des guêpes géante':'guêpe géante')||
         !abilityText(font.nextSibling,/^:$/)||font.nextSibling.nextSibling!==hp||
         i<2&&hp.textContent.trim()!=='0')return;
    }
    return heads;
  }
  function dartiqueGroup(root,shell,bar){
    const frame=shell.parentElement,divider=step(shell,'previousSibling');
    if(!is(divider,'div.bestiaire-séparation')||!simpleRule(divider)||
       divider.textContent.trim()||!visibleMarker(divider,root))return;
    const title=frame.querySelector('.titre'),heads=Array.from(frame.querySelectorAll(vital));
    if(!title||title.parentElement!==frame||title.children.length||!visibleMarker(title,root)||heads.length!==10||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll(legacyRule).length!==1||
       !(title.compareDocumentPosition(divider)&4))return;
    const duel=/^\[auto-duel\] reines dartique et dartiques - (.{1,80}) t\d{1,3}$/.exec(key(title.textContent));
    const actor=legacyTriplet(heads.shift());
    if(!duel||!actor||actor.name.parentElement!==frame||!visibleMarker(actor.name,root)||
       !range(title,actor.name).length||!range(actor.last,divider).length||key(actor.name.textContent)!==duel[1])return;
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling;
      if(hp.parentElement!==bar&&hp.parentElement!==frame||!visibleMarker(hp,root)||
         !is(name,'strong')||name.attributes.length||name.children.length||!visibleMarker(name,root)||
         key(name.textContent)!==(i<3?'reine dartique':'dartique'))return;
    }
    return heads;
  }

  function splitRetiredGroup(root,shell,bar,swarm){
    if(bar!==shell.lastChild||publishedBefore2024(root)||rawOpening.test(bar.textContent))return;
    const heads=swarm?swarmGroup(root,shell,bar):dartiqueGroup(root,shell,bar);
    if(!heads)return;
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data);
    const label=(n,kind,empty=false)=>is(n,'span.bestiaire-champ')&&n.attributes.length===1&&n.classList.length===1&&
      !n.children.length&&key(n.textContent)===kind&&(empty?abilityText(n.nextSibling,/^:\s*\/$/):colon(n.nextSibling));
    const value=(n,kind)=>is(n,'strong')&&n.attributes.length===1&&n.className===kind&&
      !n.children.length&&/^\d{1,8}$/.test(n.textContent.trim())&&line(n.nextSibling)&&!n.nextSibling.attributes.length;
    const rows=[];
    let name=bar.firstChild;
    while(name){
      if(!colon(name.nextSibling)||name.nextSibling.nextSibling!==heads[rows.length])return;
      let field=name.nextSibling.nextSibling;
      if(!value(field,'vitalité'))return;
      for(const kind of ['vitesse','dégâts']){
        const caption=field.nextSibling.nextSibling;
        if(!label(caption,kind)||!value(caption.nextSibling.nextSibling,kind))return;
        field=caption.nextSibling.nextSibling;
      }
      const powers=field.nextSibling.nextSibling;
      const count=swarm?(rows.length<2?1:0):(rows.length<3?2:1);
      if(!label(powers,'capacités spéciales',count===0))return;
      let end=powers.nextSibling;
      for(let i=0;i<count;i++){
        if(!line(end.nextSibling)||end.nextSibling.attributes.length)return;
        end=end.nextSibling.nextSibling;
        if(!is(end,'li')||end.attributes.length!==1||end.className!==(swarm?'capacité_spéciale bloquée':'capacité_spéciale')||
           !is(end.firstChild,'em')||end.firstChild.attributes.length||end.firstChild.children.length||
           !end.firstChild.textContent.trim()||end.childNodes.length!==2||end.lastChild.nodeType!==3||
           !/^\s*:\s*\S/.test(end.lastChild.data)||swarm&&key(end.firstChild.textContent)!==key(name.textContent))return;
      }
      const gap=[];
      for(let n=end.nextSibling;neutralBreak(n);n=n.nextSibling)gap.push(n);
      rows.push({nodes:range(name,end),gap});
      name=gap.length?gap.at(-1).nextSibling:end.nextSibling;
      if(name&&!gap.some(line))return;
    }
    if(rows.length<2)return;
    const parts=[];
    rememberChildren(root,shell.parentElement,bar);
    for(const {nodes,gap} of rows){
      const name=nodes[0],box=root.ownerDocument.createElement('span'),cross=root.ownerDocument.createElement('strike');
      if(!swarm){
        saveRepair(root,()=>name.removeAttribute('class'));
        name.className='bestiaire-nom';
      }
      cross.append(...nodes);box.append(cross);parts.push(box,...gap);
    }
    shell.replaceWith(...parts);
    return true;
  }

  function repairHive(root){
    const title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!frame||frame.parentElement!==root||root.querySelectorAll('.titre').length!==1||
       !visibleMarker(title,root)||title.children.length||key(title.textContent)!=='les explorateurs contre la ruche t.3')return;
    const field=(n,tag,kind,text)=>is(n,tag)&&n.className===kind&&n.attributes.length===1&&
      !n.children.length&&n.textContent.trim()===text;
    const head=(name,colon,hp,label,value)=>field(name,'strong','bestiaire-nom',label)&&
      abilityText(colon,/^:$/)&&field(hp,'strong','vitalité',value);
    const shell=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
      is(n.firstChild,'strike')&&!n.firstChild.attributes.length;
    const br=n=>line(n)&&!n.attributes.length;
    const tail=([a,s,b,v,c,d,e,w,f,l,g,...extra])=>!extra.length&&[a,c,f].every(br)&&
      field(s,'span','bestiaire-champ','Vitesse')&&abilityText(b,/^:$/)&&field(v,'strong','vitesse','200')&&
      field(d,'span','bestiaire-champ','Dégâts')&&abilityText(e,/^:$/)&&field(w,'strong','dégâts','200')&&
      field(l,'span','bestiaire-champ','Capacités spéciales')&&abilityText(g,/^:\s*\/$/);
    for(const box of frame.querySelectorAll(':scope > span,:scope > em > span')){
      const parent=box.parentElement;
      if(parent!==frame&&parent.attributes.length||!shell(box)||!visibleMarker(box,root)||unsafe([box])||
         !range(title,parent===frame?box:parent).length)continue;
      const bar=box.firstChild,parts=Array.from(bar.childNodes);
      const [icon,name,colon,hp]=parts;
      if(parts.length===4&&is(icon,'i.icon')&&icon.className==='icon boss'&&icon.attributes.length===2&&
         icon.title==='{BOSS}'&&!icon.childNodes.length&&!concealed(icon,root,true)&&
         head(name,colon,hp,'Brötleksia, Reine de la Ruche','O')&&br(box.nextSibling)&&
         field(box.nextSibling.nextSibling,'span','bestiaire-champ','Vitesse')){
        rememberChildren(root,parent,bar);
        box.before(icon);
        continue;
      }
      const inner=parts[16];
      if(parts.length!==28||!head(parts[0],parts[1],parts[2],'1. Mimic','0')||!tail(parts.slice(3,14))||
         !br(parts[14])||!br(parts[15])||!shell(inner)||inner.firstChild.childNodes.length!==3||
         !head(...inner.firstChild.childNodes,'2. Mimic','0')||!tail(parts.slice(17)))continue;
      rememberChildren(root,parent,bar,inner.firstChild);
      inner.firstChild.append(...parts.slice(17));
      box.after(parts[14],parts[15],inner);
    }
  }

  function repairStrikeForms(root){
    if(!root.querySelector('strike,s,del')||!archiveContext(root)||!archiveProof(root)||!newFormatAllowed(root))return;
    if(archiveHas(root,'rucheMimics')&&!publishedBefore2024(root))repairHive(root);
    for(const bar of root.querySelectorAll(strike)){
      const shell=bar.parentElement;
      if(bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.closest('li,ol,ul,s,strike,del')||
         !active(bar)||concealed(bar,root,true)||unsafe([bar])||shell.firstChild!==bar)continue;
      const name=bar.firstChild,sep=name?.nextSibling;
      const swarm=is(name,'font[color="white"]')&&key(name.textContent)==='reine des guêpes géante';
      if((swarm||is(name,'strong')&&!name.attributes.length&&key(name.textContent)==='reine dartique')&&
         splitRetiredGroup(root,shell,bar,swarm))continue;
      let hp=sep?.nextSibling;
      if(!is(name,'strong,span')||name.children.length||!visibleMarker(name,root)||!name.textContent.trim()||
         name.textContent.length>100||siegeEngine(name.textContent)||sep?.nodeType!==3||!hp||hp!==bar.lastChild&&!is(hp,vital))continue;
      const wrongTag=hp.localName==='strongclass="vitalité"'&&!hp.attributes.length;
      const first=hp.firstChild,second=first?.nextSibling;
      const split=first?.data==='0/strong'&&second?.nodeType===3&&second.data==='>';
      const badZero=is(hp,vital)&&hp.attributes.length===1&&(first?.data==='0/strong>'||split);
      const end=split?second:first;
      if((wrongTag&&hp.firstChild?.data==='0'||badZero)&&bareName(name)&&/^\s*:\s*$/.test(sep.data)&&
         hp===bar.lastChild&&shell.lastChild===bar&&line(end.nextSibling)&&visibleMarker(hp.firstElementChild,root)){
        const sl=step(end),speed=step(sl),dl=step(speed),damage=step(dl);
        if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
           !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
           ![sl,speed,dl,damage].every(n=>visibleMarker(n,root))||!/^\d+$/.test(speed.textContent)||!/^\d+$/.test(damage.textContent))continue;
        const zero=root.ownerDocument.createElement('strong');zero.className='vitalité';zero.textContent='0';
        const children=Array.from(hp.childNodes),source=hp;
        const undo=()=>{source.replaceChildren(...children);zero.replaceWith(source)};
        source.replaceWith(zero,...children.slice(split?2:1));
        try{
          const checked=parse(zero,root);
          if(!checked?.crossed||!checked.out||checked.partial){undo();continue}
          saveRepair(root,undo);hp=zero;
        }catch(error){undo();throw error}
      }
      if(!is(hp,vital)||!visibleMarker(hp,root)||hp.children.length)continue;
      if(bareName(name)&&ko(hp.textContent)&&/^\s*:\s*$/.test(sep.data)&&hp.nextSibling===bar.lastChild&&
         hp.nextSibling?.nodeType===3&&hp.nextSibling.data.trim().startsWith('(')&&ko(hp.textContent+hp.nextSibling.data)&&
         shell.lastChild===bar&&line(shell.nextSibling)&&is(step(shell),header)&&trim(step(shell).textContent)==='vitesse'&&stat(step(step(shell)))==='vitesse'){
        rememberChildren(root,hp,bar);hp.append(hp.nextSibling);continue;
      }
      if(!bar.querySelector(fast))continue;
      const box=bar.nextSibling;
      if(box&&is(box,'div.sans_br')&&box.attributes.length===1&&box.childNodes.length===2&&
         is(box.firstChild,strike)&&!box.firstChild.attributes.length&&is(box.lastChild,'ul')&&!box.lastChild.attributes.length&&
         is(box.lastChild.firstChild,strike)&&!box.lastChild.firstChild.attributes.length&&
         is(box.firstChild.firstChild,header)&&trim(box.firstChild.firstChild.textContent)==='capacités spéciales'&&
         box.firstChild.children.length===1&&is(name,'.bestiaire-nom')&&hp.textContent.trim()==='0'&&
         !box.querySelector('.vitalité,.vitesse,.dégâts,.combat-séparation')&&!unsafe([box])&&!concealed(box,root,true)){
        const title=box.firstChild,list=box.lastChild,items=list.firstChild;
        const skills=Array.from(items.childNodes),rest=Array.from(list.childNodes).slice(1);
        if(!skills.some(n=>is(n,liSelector))||!skills.every(n=>is(n,liSelector)||line(n)||blank(n))||
           !rest.every(n=>line(n)||blank(n)||is(n,'li')&&/^butin\b/i.test(n.textContent.trim())))continue;
        rememberChildren(root,shell,bar,title,items,box,list);
        const block=root.ownerDocument.createElement('span'),ul=root.ownerDocument.createElement('ul');
        ul.append(...skills,...rest);bar.append(...title.childNodes,ul);block.append(bar);box.replaceWith(block);
      }
      if(shell.childNodes.length===1&&is(name,'strong')&&!name.attributes.length&&!sep.data.trim()&&
         /^ombre\s*\(\d+\)$/i.test(name.textContent.trim())&&is(step(hp),header)&&stat(step(step(hp)))==='vitesse'){
        saveRepair(root,()=>name.removeAttribute('class'));name.className='invocation';
      }
      if(is(name,'span.bestiaire-name')&&name.attributes.length===1&&key(name.textContent)==='mirage'&&/^\s*:\s*$/.test(sep.data)){
        const alias=root.ownerDocument.createElement('strong');alias.className='bestiaire-nom';alias.textContent=name.textContent;
        saveRepair(root,()=>alias.replaceWith(name));name.replaceWith(alias);
      }
      const last=bar.lastChild;
      if(is(last,'em')&&is(last.previousSibling,liSelector)&&hp.textContent.trim()==='0'&&
         /^\s*\[[^\[\]]{1,160}\]\s*Butin\s*[?:]/i.test(last.textContent)&&
         Array.from(last.querySelectorAll('*')).every(n=>is(n,'em,br,u')&&!n.attributes.length)&&!last.attributes.length&&
         shell.lastChild===bar){
        const note=root.ownerDocument.createElement('strike');
        saveRepair(root,()=>{bar.append(last);note.remove()});note.append(last);shell.after(note);
      }
    }
  }
  const specializations=new WeakMap();
  function partySection(root){
    const temple=archiveHas(root,'specialisationsKashay');
    if(!temple&&!archiveHas(root,'contratKelpis'))return;
    if(!archiveContext(root,true)||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre,div.titrerace'),t=titles[0];
    if(titles.length!==1||!visibleMarker(t,root)||t.children.length||
       t.parentElement!==root&&t.parentElement.parentElement!==root)return;
    const title=key(t.textContent);
    if(temple)return specializations.has(root)&&title.startsWith('[temple kashay]')?'temple':undefined;
    if(/^\[contrat s\] cthonyak chathoth, .* - sobek e\. grey, saigo - tour 1$/.test(title))return 'contrat';
    if(/^début du combat dame ara, cthonyak chathoth, .* - famille kelpi - t1$/.test(title))return 'kelpis';
  }
  function prepareContract(root){
    if(partySection(root)!=='contrat')return;
    const block=root.querySelector('div.titre')?.parentElement;
    if(!block)return;
    const heads=Array.from(block.children).filter(n=>is(n,vital));
    const named=(hp,name)=>is(hp,vital)&&bareName(hp.previousElementSibling)&&
      key(hp.previousElementSibling.textContent)===name&&visibleMarker(hp,root)&&visibleMarker(hp.previousElementSibling,root);
    const [owner,a,b]=heads;
    const summons=[a,b];
    if(named(owner,'cthonyak chathoth')&&legacyTriplet(owner)&&
       named(a,'mort-vivant débile')&&named(b,'zombie abruti')&&summons.every(hp=>{
         const name=hp.previousElementSibling,tag=name.nextSibling;
         return name.className==='perrack'&&name.attributes.length===1&&!name.children.length&&
           tag?.nodeType===3&&tag.nextSibling===hp&&/^\s*\{Invocation de Cthonyak\}\s*:\s*$/.test(tag.data)&&
           line(name.previousSibling)&&!hp.children.length&&/^\d+$/.test(hp.textContent.trim());
       })){
      specializations.set(root,new Set(summons));
      saveRepair(root,()=>specializations.delete(root));
    }
    const hp=heads.at(-1),label=step(hp),val=step(label),font=val?.firstChild;
    if(named(hp,'sobek e. grey')&&is(label,header)&&trim(label.textContent)==='aura exaltée'&&
       label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&label.nextSibling.nextSibling===val&&
       is(val,'strong')&&!val.attributes.length&&val.childNodes.length===1&&is(font,'font[color="dodgerblue"]')&&
       font.attributes.length===1&&!font.children.length&&/^\d+$/.test(font.textContent.trim())&&
       visibleMarker(label,root)&&visibleMarker(val,root)&&line(val.nextSibling)&&trim(step(val)?.textContent)==='vitesse'){
      saveRepair(root,()=>val.removeAttribute('class'));
      val.className='aura';
    }
  }
  function partyPowers(root,head,label,fields){
    const section=partySection(root);
    if(!section)return;
    const name=key(head.name.textContent),damage=fields.at(-1);
    const note=label?.nodeType===3&&name==='disciple du maître'&&section==='temple'&&
      damage.kind==='dégâts'&&damage.val.nextSibling===label&&!rawProtected?.has(label)&&
      /^\s*\(\d+-\d+%\) \(Gagne 1 point de dégât tous les 10 points de vie perdus\)\s*$/.test(label.data)&&line(label.nextSibling)&&label;
    if(note)label=step(note);
    if(!is(label,header)||!visibleMarker(label,root)||label.children.length||label.attributes.length!==1)return;
    if(label.parentElement!==root.querySelector('div.titre,div.titrerace').parentElement||
       trim(label.textContent)!==(section==='temple'?'capacités spéciales':'bonus'))return;
    const sets={
      contrat:{
        'cthonyak chathoth':"animiste|robe de l'archi-mage|dé du destin|férocité [vautour]",
        'mort-vivant débile':'ralliement','zombie abruti':'ralliement',
        'sobek e. grey':'machiavel [panoplie]|rapidité|exorcisme|foudre|livre de guthemberg',
        'saigo':"menpō|pugiliste|robe de l'archi-mage|un pour tous|rapidité|un pour tous|rapidité|dissuasion"
      },
      kelpis:{
        'dame ara':'protectrice|armes asiatiques|rhi kantoné|mirage',
        'elijah arturson':'corrompu|mirage|hydro cyno',
        'cthonyak chathoth':"animiste|robe l'archi-mage|dé du destin|férocité|fracture",
        'maman kelpi pas contente':'renfort hippique|rapidité'
      },
      temple:{
        'disciple du maître':'pugiliste|rapidité',
        'kaïna garnet':"nunchaku|kimono|boussole d'exploration",
        'cthonyak chathoth':"animiste|robe de l'archi-mage|dé du destin"
      }
    };
    if(!Object.hasOwn(sets[section],name))return;
    const expected=sets[section][name].split('|'),rows=[];
    let last=label;
    for(const title of expected){
      const start=step(last),parts=[];
      for(let n=start;n&&!line(n)&&parts.length<10;n=n.nextSibling)parts.push(n);
      last=parts.at(-1);
      if(!last||last.nextSibling&&!line(last.nextSibling))return;
      const inline=[];
      for(const part of parts){
        if(part.nodeType===3){if(rawProtected?.has(part))return;continue}
        if(part.nodeType!==1)return;
        for(const el of [part,...part.querySelectorAll('*')]){
          const deck=el.closest('dl.codebox.spoiler');
          if(deck){
            if(title!=='pugiliste'||!is(deck.parentElement,'strike')||unsafe([deck]))return;
            continue;
          }
          if(line(el)&&!el.attributes.length&&title==='pugiliste'&&is(el.nextSibling,'dl.codebox.spoiler'))continue;
          if(is(el,'i,em'))inline.push(el);
          if(is(el,header)&&title==='fracture'&&trim(el.textContent)==='malus'&&el===parts[0]&&visibleMarker(el,root))continue;
          if(!is(el,'i,em,span,strike,strong')||el.attributes.length||is(el,'strong')&&!/^\d+$/.test(el.textContent))return;
        }
      }
      if(inline.length!==1||inline[0].children.length||trim(inline[0].textContent)!==title)return;
      const content=n=>n.nodeType===3?n.data:is(n,'dl.codebox.spoiler')?'':Array.from(n.childNodes,content).join('');
      const text=parts.map(content).join('').trim();
      if(text.length<=inline[0].textContent.trim().length+2)return;
      const flags=legacyStateFlags(text);
      if(title==='ralliement'){
        flags.imblocable=true;flags.unknown=false;
        if(inline[0].closest('strike'))flags.used=true;
      }
      if(section==='temple'&&title==='pugiliste'){
        const deck=step(last);
        if(!is(deck,'dl.codebox.spoiler')||unsafe([deck])||!is(deck.firstElementChild,'dt.spoiler_title')||
           trim(deck.firstElementChild.textContent)!=='postures'||!deck.querySelector(':scope > dd > .spoiler_content'))return;
        parts.push(deck);last=deck;
      }
      rows.push({...flags,parts});
      if(section==='temple'&&title==='dé du destin'&&is(step(last),'span')&&!is(step(last),header))
        expected.push('férocité');
    }
    const after=step(last);
    if(section==='contrat'&&name==='sobek e. grey'&&is(after,'dl.codebox.spoiler')&&
       !step(after)&&is(after.firstElementChild,'dt.spoiler_title')&&trim(after.firstElementChild.textContent)==='spoiler'&&
       after.querySelector(':scope > dd > .spoiler_content')&&!unsafe([after]))
      return {label,rows,last:after,trailingSpoilers:[after]};
    if(after&&!(is(after,'div.bestiaire-séparation,div.combat-séparation')&&simpleRule(after))&&!(bareName(after)&&is(after.nextElementSibling,vital))&&
       !(is(after,header)&&/^(butin|malus|bonus)$/.test(trim(after.textContent))))return;
    if(section==='temple'&&name==='cthonyak chathoth'&&is(after,header)){
      const appendix=[after];
      let val=after.nextSibling;
      while(val?.nodeType===3&&appendix.length<5&&!rawProtected?.has(val)){appendix.push(val);val=val.nextSibling}
      if(!visibleMarker(after,root)||after.children.length||after.attributes.length!==1||!line(val)||
         !/^malus : \+25% de dégâts subis ce tour-ci\.$|^bonus : -25% de dégâts subis pendant deux tours\.$/.test(key(appendix.map(n=>n.textContent).join(''))))return;
      return {label,rows,last:appendix.at(-1),appendix};
    }
    if(note)damage.after.push(note);
    return {label,rows,last};
  }
  function partyMirage(card){
    const name=step(card),gap=name?.nextSibling,hp=gap?.nextSibling;
    if(!is(name,'strong.invocation')||name.children.length||!line(name.previousSibling)||
       gap?.nodeType!==3||!/^\s*:\s*$/.test(gap.data)||!is(hp,vital)||hp.children.length||
       hp.attributes.length!==1||!/^\d+$/.test(hp.textContent.trim())||!line(hp.nextSibling))return;
    const root=card.closest('.postbody'),section=partySection(root),owner=card.dataset.personnage;
    if(!section||!visibleMarker(name,root)||!visibleMarker(hp,root)||card.dataset.partial)return;
    const target=key(name.textContent),next=step(hp);
    if(section==='temple'){
      const role=trim(card.querySelector('.fdc-role')?.textContent);
      if(!is(next,'div.bestiaire-séparation')||name.attributes.length!==1||
         !(owner==='elijah arturson'&&role==='[spéciale]'&&target==="mirage d'elijah"||owner==='dame ara'&&role==='[aventurière]'&&target==="mirage d'ara"))return;
    }else{
      if(section!=='kelpis'||target!=='mirage'||!originals.has(next)||!next.hasAttribute('data-fdc')||
         Array.from(name.attributes).some(a=>a.name!=='class'&&!(a.name==='"'&&!a.value)))return;
      const effects=Array.from(card.querySelectorAll(':scope > ul > li > span > strike > i')).filter(n=>trim(n.textContent)==='mirage');
      if(effects.length!==1)return;
      const proof=key(effects[0].parentElement.textContent);
      if(!(owner==='dame ara'&&/^mirage : subit les dégâts à la place d'ara\.$/.test(proof)||
           owner==='elijah arturson'&&/^mirage : crée une image rémanente du personnage qui possède 50% de la vitalité \(maximum 1000\) de son porteur\./.test(proof)))return;
    }
    build({auxiliary:true,noPortrait:true,healthOnly:true,name,health:{kind:'vitalité',val:hp,after:[]},
      nodes:[name,gap,hp],fields:[],parents:[],none:true});
    return true;
  }
  function specializationHeading(hp,root){
    if(!specializations.get(root)?.has(hp))return;
    const name=hp.previousElementSibling,qualifier=hp.previousSibling;
    if(name?.nextSibling!==qualifier||qualifier?.nodeType!==3)return;
    return {start:name,name,end:hp,parents:[],out:ko(effective(hp)),qualifier};
  }
  const sharkGaps=new WeakMap();
  function sharkPowers(root,foes,names){
    if(names.join('|')!=="kelpi 1|kelpi 2|requin habit sale|élémentaire d'eau")return false;
    const [,,hp,water]=foes;
    const plain=n=>n?.nodeType===1&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data)&&!rawProtected?.has(n);
    const br=n=>line(n)&&!n.attributes.length;
    const title=(n,value)=>plain(n)&&is(n,header)&&trim(n.textContent)===value;
    for(const life of [hp,water]){
      const name=life.previousElementSibling;
      if(!plain(name)||name.className!=='bestiaire'||!colon(name.nextSibling)||name.nextSibling.nextSibling!==life||
         !plain(life)||!/^\d+$/.test(life.textContent.trim()))return false;
      let end=life;
      for(const field of ['vitesse','dégâts']){
        const label=end.nextSibling?.nextSibling,gap=label?.nextSibling,val=gap?.nextSibling;
        if(!br(end.nextSibling)||!title(label,field)||!colon(gap)||!plain(val)||
           stat(val)!==field||!/^\d+$/.test(val.textContent.trim()))return false;
        end=val;
      }
      if(!br(end.nextSibling)||!title(end.nextSibling.nextSibling,'capacités spéciales'))return false;
    }
    const label=step(legacyTriplet(hp).last),punct=label?.nextSibling,loot=step(label),value=loot?.nextSibling;
    if(!colon(punct)||!br(punct.nextSibling)||!br(punct.nextSibling.nextSibling)||
       punct.nextSibling.nextSibling.nextSibling!==loot||!title(loot,'butin')||
       value?.nodeType!==3||rawProtected?.has(value)||!/^\s*:\s*1 aileron maléfique\s*$/i.test(value.data))return false;
    const list=step(step(legacyTriplet(water).last));
    if(!is(list,'ul')||list.attributes.length||!list.children.length||unsafe([list])||
       !Array.from(list.children).every(n=>is(n,liSelector)&&!concealed(n,root,true)&&n.textContent.trim()&&
         !n.querySelector(vital+',li,ul,ol,'+reservedZones)))return false;
    const next=water.previousElementSibling,between=range(value,next).slice(1,-1);
    if(between.length<2||between.length>5||!between.every(br))return false;
    sharkGaps.set(label,{none:true,last:punct});
    saveRepair(root,()=>sharkGaps.delete(label));
    return true;
  }
  function prepareArmy(root){
    const title=root.querySelector('div.titre');
    if(!title||!/^\[Bataille\] L['’]Armée de Koross - Les Dùralassiens - T[123]$/i.test(title.textContent.trim())||
       title.children.length||!visibleMarker(title,root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=title.parentElement;
    if(frame!==root&&frame.parentElement!==root||frame.querySelectorAll('div.titre').length!==1)return;
    const heads=Array.from(frame.querySelectorAll('strong.bestiaire-nom')).filter(n=>
      abilityText(n.nextSibling,/^\{Classe (magique|aventurière)\} :$/));
    if(heads.length!==2)return;
    const officers=[];
    for(const [i,name] of heads.entries()){
      const rank=name.nextSibling,hp=rank.nextSibling,parent=name.parentElement;
      const barred=!i&&is(parent,'strike')&&!parent.attributes.length&&is(parent.parentElement,'span')&&
        parent.parentElement.parentElement===frame&&!parent.parentElement.attributes.length&&
        parent.parentElement.childNodes.length===1&&parent.firstChild===name;
      if(!barred&&(parent!==frame||!line(name.previousSibling))||name.attributes.length!==1||
         key(name.textContent)!==['sous-général','koross, le général aventurier'][i]||
         rank.data.trim()!==['{Classe magique} :','{Classe aventurière} :'][i]||rawProtected?.has(rank)||
         !visibleMarker(name,root)||!is(hp,'strong.vitalité')||!visibleMarker(hp,root)||hp.children.length||
         !/^\d{1,8}$/.test(hp.textContent)||barred&&hp.textContent!=='0')return;
      if(i?name.children.length!==1||!is(name.firstChild,'span.icon.boss')||name.firstChild.childNodes.length||
         name.firstChild.attributes.length!==2||name.firstChild.getAttribute('title')!=='{Boss}':name.children.length)return;
      let end=hp;
      for(const field of ['vitesse','dégâts']){
        const label=step(readField(end,null,stat(end)).end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||label.children.length||!visibleMarker(label,root)||
           stat(value)!==field||value.children.length||!visibleMarker(value,root)||!/^\d{1,8}$/.test(value.textContent))return;
        end=value;
      }
      const label=step(readField(end,null,'dégâts').end);
      if(!abilityHeading(label)||!combatDetail(label))return;
      officers.push([hp,{qualifier:rank.data.trim().slice(0,-2),label}]);
    }
    const boss=officers[1][1];
    boss.powers=commanderPowers(boss.label);
    for(const [hp,role] of officers){
      armyRoles.set(hp,role);
      saveRepair(root,()=>armyRoles.delete(hp));
    }
    for(const name of frame.querySelectorAll('strong.invocation')){
      const colon=name.nextSibling,hp=colon?.nextSibling,gap=hp?.nextSibling;
      if(name.parentElement!==frame||name.children.length||name.textContent!=='Mirage {Ehawee}'||
         !line(name.previousSibling)||!abilityText(colon,/^:$/)||!is(hp,'strong.vitalité')||
         hp.children.length||hp.textContent!=='1000'||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         gap?.nodeType!==3||gap.data.trim()||!line(gap.nextSibling)||!is(step(gap),'div.bestiaire-séparation'))continue;
      const preceding=Array.from(frame.children).filter(n=>is(n,'strong.vitalité')&&n.compareDocumentPosition(name)&4).at(-1);
      const owner=preceding&&legacyTriplet(preceding)?.name;
      if(!is(owner,'strong.elfe')||owner.textContent!=='Ehawee'||!visibleMarker(owner,root))continue;
      saveRepair(root,()=>hp.after(gap));
      gap.remove();
    }
  }

  function commanderPowers(label){
    const rows=[];
    let next=step(label);
    for(const expected of ['Protection','Colossal','Anti-furtif','Koross V2']){
      const crossed=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&
        is(next.firstChild,'strike')&&!next.firstChild.attributes.length;
      const head=crossed?next.firstChild.firstChild:next,desc=head?.nextSibling;
      if(!is(head,'i')||head.attributes.length||head.textContent!==expected||!description(desc)||
         rawProtected?.has(desc)||crossed&&desc.nextSibling)return;
      if(expected==='Koross V2'){
        const link=head.firstChild;
        if(head.childNodes.length!==1||!is(link,'a.postlink')||link.children.length||
           !/^https:\/\/i\.pinimg\.com\/originals\/[a-f0-9/]+\.jpg$/i.test(link.getAttribute('href')||'')||
           Array.from(link.attributes).some(a=>!['href','target','rel','class'].includes(a.name))||
           link.getAttribute('target')!=='_blank'||link.className!=='postlink')return;
      }else if(head.children.length)return;
      const parts=crossed?[next]:[head,desc];
      if(crossed&&abilityText(next.nextSibling,/^\[Imblocable\]$/))parts.push(next.nextSibling);
      if(!line(parts.at(-1).nextSibling))return;
      rows.push({parts,...legacyStateFlags(parts.map(n=>n.textContent).join(''))});
      next=step(parts.at(-1));
    }
    if(abilityHeading(next)&&combatDetail(next))next=step(next);
    const targets=rapidityLine(label,next);
    if(!targets||step(targets.at(-1)))return;
    rows.push({parts:targets,unknown:true});
    return {label,rows,last:targets.at(-1)};
  }
  const brokenCryptAbilities=new WeakSet(),cryptLoot=new WeakSet();
  function prepareCrypt(root){
    if(publishedBefore2024(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div.titre')||title.children.length||
       key(title.textContent)!=="l'antre de la liche"||!visibleMarker(title,root))return;
    const dividers=frame.querySelectorAll('div.combat-séparation'),divider=dividers[0];
    if(dividers.length!==1||divider.parentElement!==frame||!visibleMarker(divider,root)||
       !simpleRule(divider)||!versus(divider.textContent))return;
    const br=n=>line(n)&&!n.attributes.length;
    const text=(n,re)=>abilityText(n,re)&&!rawProtected?.has(n);
    const plain=(n,selector)=>is(n,selector)&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    const team=step(divider),speed=team?.lastChild;
    if(!is(team,'em')||team.attributes.length||team.childNodes.length!==2||
       !text(team.firstChild,/^Vitesse de l['’]équipe\s*:$/i)||!plain(speed,'strong.vitesse')||
       integer(speed.textContent)===null||!range(title,divider).some(n=>is(n,vital)&&legacyTriplet(n)))return;
    function foe(name,down){
      if(!plain(name,'strong')||name.classList.length!==1)return;
      const id=key(name.textContent);
      const boss=name.className==='bestiaire-nom'&&id==='la liche'&&!down;
      const zombie=name.className==='invocation'&&/^zombie [a-f]$/.test(id);
      const fairy=name.className==='bestiaire-nom'&&id==='fée zombifiée de la crypte';
      const grave=name.className==='bestiaire-nom'&&id==='undergrave de la crypte';
      if(!boss&&!zombie&&!fairy&&!grave)return;
      const rank=name.nextSibling,hp=rank?.nextSibling,gap=hp?.nextSibling,mark=gap?.nextSibling;
      const role=boss?'{BOSS}':zombie?'{Invocation de Liche}':'';
      if(rank?.nodeType!==3||rawProtected?.has(rank)||rank.data.trim()!==(role?role+' :':':')||
         !plain(hp,'strong.vitalité')||!(down?hp.textContent==='0':/^[1-9]\d*$/.test(hp.textContent))||
         !text(gap,/^$/)||!plain(mark,'font[color="purple"]')||mark.textContent!=='[Invisible]'||!br(mark.nextSibling))return;
      let end=mark;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),number=step(label);
        if(!plain(label,'span.bestiaire-champ')||trim(label.textContent)!==field||!text(label.nextSibling,/^:$/)||
           label.nextSibling.nextSibling!==number||!plain(number,'strong.'+field)||integer(number.textContent)===null||
           !br(label.previousSibling))return;
        end=number;
      }
      const label=step(end),colon=label?.nextSibling;
      if(!abilityHeading(label)||!combatDetail(label)||!br(label.previousSibling)||
         !text(colon,grave?/^:\s*\/$/:/^:$/)||!br(colon.nextSibling))return;
      const item=step(label);
      let last=colon,powers,loot;
      if(fairy){
        loot=down?name.parentElement.nextSibling:item;
        const title=loot?.querySelector?.(':scope > div.titre2');
        const prize=loot?.firstChild;
        if(!is(loot,'li.capacité_spéciale')||concealed(loot,root,true)||
           !loot.className.startsWith('capacité_spéciale imblocable><em>')||
           !loot.className.endsWith('</li><br /><span class=')||
           down&&(!is(prize,'strike')||prize.attributes.length||prize.childNodes.length!==1)||
           !text(down?prize.firstChild:prize,/^Butin\s*:\s*\S/i)||
           !is(title,'div')||title.children.length||key(title.textContent)!=='butins'||
           loot.querySelector('li,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation')||
           displayHidden(title)||down&&item)return;
        powers={last,none:true,partial:true};
      }else if(zombie){
        if(!is(item,liSelector)||concealed(item,root,true)||!item.textContent.trim()||
           item.querySelector('li,ul,ol,.vitalité,.bestiaire-champ,.titre2'))return;
        last=item;
      }else if(boss&&(!is(item,'ul')||!item.querySelector(liSelector)))return;
      return {name,hp,gap,mark,role,powers,last,loot};
    }
    function register(row){
      const {name,hp,gap,mark,role,powers,loot}=row;
      recordProtectionNote(root,hp,[gap,mark]);
      if(role||powers){
        armyRoles.set(hp,{qualifier:role,powers});
        saveRepair(root,()=>armyRoles.delete(hp));
      }
      if(powers){
        cryptLoot.add(loot);
        saveRepair(root,()=>cryptLoot.delete(loot));
        brokenCryptAbilities.add(name);
        saveRepair(root,()=>brokenCryptAbilities.delete(name));
      }
    }
    const leader=step(team),boss=foe(leader,false);
    if(boss?.role!=='{BOSS}'||!br(leader.previousSibling))return;
    register(boss);
    for(const node of range(leader.nextSibling,frame.lastChild)){
      if(is(node,'strong')&&br(node.previousSibling)){
        const row=foe(node,false);
        if(row)register(row);
        continue;
      }
      const bar=node.firstChild;
      if(!is(node,'span')||node.attributes.length||!is(bar,'strike')||bar.attributes.length||
         concealed(bar,root,true)||unsafe([bar]))continue;
      const first=foe(bar.firstChild,true);
      if(!first)continue;
      const dash=step(first.last),rows=[first];
      if(text(dash,/^---$/)&&br(dash.previousSibling)&&br(dash.nextSibling)){
        const second=foe(step(dash),true);
        if(!second||step(second.last))continue;
        const names=key(first.name.textContent)+'|'+key(second.name.textContent);
        if(names!=='zombie b|zombie c'&&names!=='undergrave de la crypte|fée zombifiée de la crypte')continue;
        rows.push(second);
      }else if(dash||!first.powers)continue;
      if(node.childNodes.length!==(rows.at(-1).powers?2:1))continue;
      rememberChildren(root,frame,node,bar);
      for(const row of rows){
        const shell=node.cloneNode(false),cross=bar.cloneNode(false);
        shell.append(cross);
        cross.append(...range(row.name,row.last));
        if(row===first)node.before(shell);
        else bar.after(shell);
        register(row);
      }
    }
  }
  function prepareAvatar(root){
    const frame=root.firstElementChild,title=frame?.firstElementChild;
    if(!is(title,'div.titre')||title.textContent!=='Contre le Dieu Djöllfulin'||title.children.length||title.attributes.length!==1||
       !is(frame,'div')||frame.attributes.length||!visibleMarker(title,root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const divider=frame.querySelector('div.combat-séparation'),name=step(divider);
    const plain=n=>n?.nodeType===1&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    if(!plain(divider)||divider.parentElement!==frame||divider.textContent!=='Contre'||!plain(name)||
       !is(name,'strong.bestiaire-nom')||name.textContent!=='Avatar de Lagmarù'||!line(name.previousSibling))return;
    const fields=[];
    let label=name;
    for(const [kind,next] of [['vitalité','Vitesse'],['vitesse','Dégâts'],['dégâts','Capacités spéciales']]){
      const colon=label.nextSibling,val=colon?.nextSibling;
      if(!abilityText(colon,/^:$/)||rawProtected?.has(colon)||!plain(val)||!is(val,'strong.'+kind)||
         !/^[1-9]\d{0,7}$/.test(val.textContent))return;
      const tags=kind==='vitalité'?[['#fa0000','{Boss}'],['red','-280']]:[];
      let end=val;
      for(const [color,text] of [...tags,['green','+150/tour']]){
        const gap=end.nextSibling,tag=gap?.nextSibling;
        if(!abilityText(gap,/^$/)||!plain(tag)||!is(tag,'font')||tag.getAttribute('color')!==color||tag.textContent!==text)return;
        end=tag;
      }
      label=step(end);
      if(!line(end.nextSibling)||!plain(label)||!is(label,header)||label.textContent!==next)return;
      fields.push([val,range(val.nextSibling,end)]);
    }
    if(!abilityText(label.nextSibling,/^:$/)||!line(label.nextSibling.nextSibling))return;
    for(let i=0;i<5;i++){
      const item=step(label),head=item?.firstChild,desc=head?.nextSibling;
      if(!is(item,'li')||item.attributes.length!==1||item.className!==(i?'capacité_spéciale':'capacité_spéciale active')||
         !simpleTitle(head)||head.attributes.length||displayHidden(head)||!description(desc)||rawProtected?.has(desc)||
         desc.nextSibling&&(!line(desc.nextSibling)||desc.nextSibling.attributes.length||desc.nextSibling.nextSibling))return;
      label=item;
    }
    if(step(label))return;
    for(const [val,notes] of fields)recordProtectionNote(root,val,notes);
  }
  function repairHistoricRoles(root){
    prepareAvatar(root);
    prepareArmy(root);
    if(exactTurn(root,'antreLiche'))return prepareCrypt(root);
    if(exactTurn(root,'contratKelpis'))return prepareContract(root);
    if(exactTurn(root,'captureManta'))return splitCaptureOpponent(root);
    const temple=exactTurn(root,'specialisationsKashay');
    if((!temple&&!exactTurn(root,'kelpis'))||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre,div.titrerace'),title=titles[0],block=title?.parentElement;
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||
       block!==root&&block.parentElement!==root)return;
    const dividers=Array.from(block.children).filter(n=>temple?
      is(n,'div.bestiaire-séparation')&&n.textContent.trim():
      is(n,'div[align="center"]')&&n.attributes.length===1&&n.childNodes.length===1&&is(n.firstChild,'div.titre2'));
    const divider=dividers[0],rule=temple?divider:divider?.firstChild;
    if(dividers.length!==1||rule.children.length||rule.attributes.length!==1||!versus(rule.textContent)||
       !visibleMarker(rule,root)||!(title.compareDocumentPosition(divider)&4))return;
    const heads=Array.from(block.children).filter(n=>is(n,vital)&&bareName(n.previousElementSibling)&&
      visibleMarker(n,root)&&visibleMarker(n.previousElementSibling,root)&&(title.compareDocumentPosition(n)&4));
    const allies=heads.filter(n=>n.compareDocumentPosition(divider)&4);
    const foes=heads.filter(n=>divider.compareDocumentPosition(n)&4).filter(n=>legacyTriplet(n));
    if(!foes.length||!allies.length)return;
    if(temple){
      if(!is(title,'div.titrerace')||!/^\[temple kashay\]/i.test(title.textContent.trim())||
         !allies.some(n=>is(n.previousElementSibling,'strong.invocation')&&/^mirage d['’]/i.test(n.previousElementSibling.textContent)))return;
      const roles=allies.filter(n=>{
        const name=n.previousElementSibling,t=name.nextSibling;
        if(!line(name.previousSibling)||name.children.length||name.attributes.length!==1||
           t?.nodeType!==3||t.nextSibling!==n||!/^\s*\[(?:Furtive|Spéciale|Magique|Aventurière)\]\s*:\s*$/.test(t.data)||
           n.children.length||!/^\d+$/.test(n.textContent.trim()))return false;
        const sl=step(readField(n,null,'vitalité').end),speed=step(sl),dl=step(speed),damage=step(dl);
        return is(sl,header)&&trim(sl.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
          is(dl,header)&&trim(dl.textContent)==='dégâts'&&stat(damage)==='dégâts'&&
          [sl,speed,dl,damage].every(v=>visibleMarker(v,root));
      });
      if(roles.length!==4||new Set(roles.map(n=>trim(n.previousSibling.data))).size!==4)return;
      specializations.set(root,new Set(roles));
    }else{
      const names=foes.map(n=>key(n.previousElementSibling.textContent));
      if(!is(title,'div.titre')||!allies.some(n=>legacyTriplet(n))||
         !['kelpi 1','kelpi 2','requin habit sale'].every(name=>names.includes(name)))return;
      if(foes.length!==heads.length-allies.length||!sharkPowers(root,foes,names))partialArchives.add(root);
    }
    saveRepair(root,()=>specializations.delete(root));
  }
  function splitCaptureOpponent(root){
    if(!newFormatAllowed(root))return;
    const heads=root.querySelectorAll(vital),[lives,hp]=heads;
    if(heads.length!==2)return;
    const first=legacyTriplet(lives),second=legacyTriplet(hp);
    if(!first||!second||!visibleMarker(first.name,root)||!visibleMarker(lives,root)||
       key(first.name.textContent)!=='raie-manta'||key(second.name.textContent)!=='marania'||
       !/^([1-3]) vies? \(\1 CR à réussir\)$/i.test(lives.textContent.trim()))return;
    const item=hp.parentElement,block=lives.parentElement,caption=step(first.last),end=step(second.last);
    const label=n=>is(n,header)&&trim(n.textContent)==='capacités spéciales';
    if(!is(item,liSelector)||item.parentElement!==block||block!==root&&block.parentElement!==root||
       !label(caption)||step(caption)!==item||!label(end)||step(end)||!is(step(item),liSelector)||
       !is(item.firstElementChild,'em')||trim(item.firstElementChild.textContent)!=='vitesse'||
       item.querySelector('ul,ol,li,'+untouched)||unsafe([item])||concealed(item,root,true))return;
    const dividers=item.querySelectorAll('div.combat-séparation'),divider=dividers[0];
    if(dividers.length!==1||divider.parentElement!==item||divider.attributes.length!==1||divider.children.length||
       !versus(divider.textContent)||step(divider)!==second.name||!line(divider.previousSibling))return;
    const tail=range(divider,item.lastChild);
    const sl=step(hp),speed=step(sl),dl=step(speed);
    const expected=[divider,second.name,hp,sl,speed,dl,second.last,end];
    const fields=tail.filter(n=>!line(n)&&!blank(n));
    if(fields.length!==expected.length||fields.some((n,i)=>n!==expected[i]||n.nodeType!==1||
       n.children.length||n.attributes.length!==1||concealed(n,root,true))||
       tail.some(n=>line(n)&&n.attributes.length))return;
    saveRepair(root,()=>item.append(...tail));
    item.after(...tail);
  }
  function repairFighterTails(root){
    const heads=root.querySelectorAll('li.capacité_spéciale > strong.vitalité');
    if(!heads.length||publishedBefore2024(root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||rawOpening.test(frame.textContent))return;
    const gap=n=>line(n)&&!n.attributes.length;
    const plain=n=>is(n,liSelector)&&n.attributes.length===1&&simpleTitle(n.firstChild)&&
      !concealed(n,root,true)&&!unsafe([n])&&!n.querySelector(untouched+',ul,ol,li')&&readableChildren(n);
    const team=n=>is(n,'em')&&!n.attributes.length&&n.childNodes.length===2&&
      abilityText(n.firstChild,/^vitesse de l['’]équipe\s*:$/i)&&is(n.lastChild,'strong.vitesse')&&
      !n.lastChild.children.length&&integer(n.lastChild.textContent)!==null&&!concealed(n,root,true)&&readableChildren(n);
    function split(hp,begin){
      const item=hp.parentElement,next=step(item);
      if(!plain(item)||!plain(next)||!gap(begin?.previousSibling)||!gap(begin.previousSibling.previousSibling)||
         !gap(item.lastChild)||item.querySelectorAll(vital).length!==1||!range(begin,item.lastChild).length)return;
      while(gap(begin.previousSibling))begin=begin.previousSibling;
      const prefix=range(item.firstChild,begin).slice(0,-1);
      if(!prefix.some(n=>n.nodeType===3&&n.data.trim())||actorExample(prefix))return;
      return {item,next,hp,nodes:range(begin,item.lastChild)};
    }
    function apply(owner,plans,icon){
      const undo=()=>{for(const p of plans)p.item.append(...p.nodes)};
      let valid=false;
      try{
        for(const p of plans)p.item.after(...p.nodes);
        if(icon)icon.previousSibling.before(icon);
        let prior=parse(owner,root);
        for(const {item,next,hp} of plans){
          const actor=parse(hp,root);
          if(!prior||prior.partial||prior.last!==item||!prior.loose?.includes(item)||
             !actor||actor.partial||actor.loose?.[0]!==next||actor.fields.length!==2||
             !actor.fields.every(f=>integer(f.val.textContent)!==null))return;
          prior=actor;
        }
        saveRepair(root,undo);
        valid=true;
      }finally{if(!valid)undo()}
    }
    const proof=archiveProof(root);
    for(const hp of heads){
      const item=hp.parentElement;
      if(item.parentElement!==frame||!description(item.firstChild?.nextSibling))continue;
      let first=item;
      while(plain(step(first,'previousSibling')))first=step(first,'previousSibling');
      const damage=step(first,'previousSibling');
      if(!gap(first.previousSibling)||!is(damage,'strong.dégâts'))continue;
      const row=legacyTriplet(hp);
      if(!row||step(row.last)||integer(hp.textContent)===null||hp.children.length||row.name.children.length||
         !is(row.last,'strong.dégâts')||!gap(row.last.nextSibling))continue;
      const plan=split(hp,row.name);
      if(!plan)continue;
      const owner=Array.from(frame.children).find(n=>is(n,vital)&&legacyTriplet(n)?.last===damage);
      if(!owner)continue;
      if(!proof){
        const bands=Array.from(frame.children).filter(team),divider=step(bands[1],'previousSibling');
        if(bands.length!==2||!is(divider,'div.bestiaire-séparation')||divider.attributes.length!==1||
           divider.childNodes.length||!visibleMarker(divider,root)||!range(bands[0],divider).length||
           !legacyTriplet(step(step(bands[0])))||step(bands[1])!==owner.previousElementSibling)continue;
      }
      apply(owner,[plan]);
    }
    if(!proof||heads.length!==2)return;
    const [ally,foe]=heads,a=ally.parentElement,b=foe.parentElement,box=a.parentElement;
    if(!is(box,'em')||box.attributes.length||box.parentElement!==frame||b.parentElement!==box||
       !plain(a)||!plain(b)||key(a.firstChild.textContent)!=='machiavel'||key(b.firstChild.textContent)!=='deus irae')return;
    const owner=box.querySelector(':scope > strong.vitalité'),row=legacyTriplet(ally),label=step(row?.last);
    if(!owner||!legacyTriplet(owner)||!row||!abilityHeading(label)||step(label)||integer(ally.textContent)===null||
       !is(row.name,'strong.vampire')||!/^faust, majordome infernal$/i.test(row.name.textContent.trim())||
       !/compagnon\s*:\s*invoque\b/i.test(a.textContent))return;
    const divider=b.querySelector(':scope > div.combat-séparation'),band=step(divider),name=step(band),icon=name?.nextSibling;
    if(!divider||concealed(divider,root,true)||divider.attributes.length!==1||divider.children.length||!versus(divider.textContent)||!team(band)||
       !is(name,'strong.bestiaire-nom')||key(name.textContent)!=='spinosaure'||!is(icon,'i.icon.blessure')||
       icon.attributes.length!==2||icon.classList.length!==2||icon.childNodes.length||!is(foe,'strong.vitalité')||
       integer(foe.textContent)===null||foe.children.length||concealed(icon,root,true)||
       icon.title!=='Blessure en cas de défaite'||!abilityText(icon.nextSibling,/^:$/)||icon.nextSibling.nextSibling!==foe)return;
    const first=split(ally,row.name),second=split(foe,divider);
    if(first&&second)apply(owner,[first,second],icon);
  }

  function repairOpponentTails(root){
    repairFighterTails(root);
    if(!root.querySelector('li > div.combat-séparation')||!archiveContext(root)||!archiveProof(root))return;
    const iconless=n=>n.attributes.length===1&&!n.children.length&&!displayHidden(n);
    const allowed=n=>n.nodeType===3||line(n)&&!n.attributes.length||
      is(n,'span[class],strong[class]')&&iconless(n)&&n.classList.length===1&&!n.matches(reservedZones)||
      is(n,'font[color]')&&n.attributes.length===1&&!displayHidden(n)&&
        !/[^0-9a-z#]/i.test(n.getAttribute('color'))&&Array.from(n.querySelectorAll('*')).every(v=>is(v,'span,s,strike,del')&&!v.attributes.length);
    function triplet(name){
      if(!bareName(name)||!line(name.previousSibling)||name.nextSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(name.nextSibling.data))return;
      const hp=name.nextSibling.nextSibling;
      if(stat(hp)!=='vitalité'||integer(hp.textContent)===null)return;
      let end=readField(hp,null,'vitalité').end;
      const aura=step(end);
      if(stat(aura)==='aura'&&!range(end,aura).some(line))end=readField(aura,null,'aura').end;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||!line(label.previousSibling)||
           stat(value)!==field||integer(value.textContent)===null||value.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(value.previousSibling.data)||
           label.nextSibling!==value.previousSibling)return;
        end=readField(value,label,field).end;
      }
      if(!range(name,end).every(allowed))return;
      return {hp,end};
    }
    function pack(last){
      const box=Array.from(last.children).find(n=>is(n,'dl.codebox.spoiler')&&
        /^partitions?\b/i.test(n.firstElementChild?.textContent.trim()||''));
      if(!box||last.closest(reservedZones)||displayHidden(box)||unsafe([last])||box.children.length!==2||
         !is(box.firstElementChild,'dt')||!is(box.lastElementChild,'dd')||!line(box.nextSibling))return;
      const heads=[];
      let member=step(box);
      while(member&&heads.length<40){
        const row=triplet(member);if(!row)return;
        heads.push(row.hp);member=step(row.end);
      }
      const nodes=range(box.nextSibling,last.lastChild);
      if(!member&&heads.length>=2&&nodes.every(allowed))return {item:last,nodes,heads};
    }
    for(const sep of root.querySelectorAll('li > div.combat-séparation')){
      const item=sep.parentElement,parent=item.parentElement,first=step(item);
      if(!is(item,liSelector)||item.attributes.length!==1||!is(parent,'div')||!active(parent)||parent.closest('li,ul,ol')||
         !is(first,liSelector)||!is(step(item,'previousSibling'),liSelector)||!newFormatAllowed(item)||
         !line(sep.previousSibling)||!iconless(sep)||!versus(sep.textContent)||unsafe([item])||
         item.closest(reservedZones)||item.querySelector(reservedZones)||displayHidden(first)||
         range(item.firstChild,sep).some(n=>is(n,vital)||n.querySelector?.(vital))||
         !range(item.firstChild,sep).slice(0,-1).some(n=>n.textContent.trim())||
         !Array.from(parent.children).some(n=>is(n,vital)&&active(n)&&n.compareDocumentPosition(item)&4&&legacyTriplet(n)))continue;
      let name=step(sep),team;
      if(is(name,'em,i')&&!name.attributes.length&&!name.children.length&&trim(name.textContent)==='vitesse de la meute'){
        const speed=step(name);
        if(!is(speed,fast)||!iconless(speed)||displayHidden(name)||range(name,speed).some(line)||
           integer(speed.textContent)===null&&key(speed.textContent)!=='auto')continue;
        team=name;name=step(speed);
      }
      const row=triplet(name);
      if(!row)continue;
      const title=step(row.end);
      if(title&&(!abilityHeading(title)||step(title)))continue;
      let begin=sep;
      while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
      const nodes=range(begin,item.lastChild);
      if(!nodes.every(n=>n===sep||n===team||allowed(n)))continue;
      const plans=[{item,nodes,heads:[row.hp]}];
      if(team){
        let last=first;
        while(is(step(last),liSelector))last=step(last);
        const summons=pack(last);
        if(!summons)continue;
        plans.push(summons);
      }
      const undo=()=>{for(const p of plans)p.item.append(...p.nodes)};
      let valid=false;
      try{
        for(const p of plans)p.item.after(...p.nodes);
        valid=plans.every(p=>p.heads.every(hp=>{
          const card=parse(hp,root);
          return card&&!card.partial&&card.fields.some(f=>f.kind==='vitesse')&&card.fields.some(f=>f.kind==='dégâts');
        }));
        if(valid)saveRepair(root,undo);
      }finally{if(!valid)undo()}
    }
  }
  function repairAuraTail(root){
    if(!/exlatée/i.test(root.textContent)||!archiveProof(root)||!independentArchive(root))return;
    for(const auraLabel of root.querySelectorAll(header)){
      if(trim(auraLabel.textContent)!=='aura exlatée'||!newFormatAllowed(auraLabel)||!active(auraLabel)||concealed(auraLabel,root))continue;
      const val=step(auraLabel),sl=step(val),speed=step(sl),dl=step(speed),damage=step(dl),cl=step(damage),list=step(cl);
      if(stat(val)!=='aura'||!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||!is(cl,header)||
         !/^capacités?(?: spéciales?)?$/.test(trim(cl.textContent))||!is(list,'ul,ol')||list.attributes.length||
         list.parentElement!==auraLabel.parentElement||concealed(list,root))continue;
      const kids=Array.from(list.childNodes),items=kids.filter(n=>is(n,liSelector)),last=items.at(-1),i=kids.indexOf(last);
      if(!last||items.length<2||kids.slice(0,i+1).some(n=>!is(n,liSelector)&&!line(n)&&!blank(n)))continue;
      const tail=kids.slice(i+1);
      if(!tail.some(n=>n.textContent.trim())||!tail.every(n=>n.nodeType===3||n.nodeType===8||line(n)||
         is(n,'font,em,i,b,strong,span,u,s,strike,del')&&!n.querySelector('[class],br,div,ul,li,blockquote,code,pre,dl,img,a')&&
         !n.matches('[class]')&&[...n.attributes].every(a=>a.name==='color'||a.name==='style')))continue;
      if(unsafe(tail)||tail.some(n=>n.nodeType===1&&n.closest('[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')))continue;
      const parent=list.parentElement,original=Array.from(parent.childNodes);
      saveRepair(root,()=>{list.replaceChildren(...kids);parent.replaceChildren(...original)});
      list.after(...tail);
    }
  }
  function coloredBonuses({doc,safeSkill,title,capLabel,capPrefix,isCap,canList,oldAbilityTail,archiveHealth}){
    function listedEffects(seq,index,main){
      const labelRow=seq[index],row=seq[index+1],list=row?.nodes.length===1&&row.nodes[0];
      if(!labelRow||!/^effets?\s*:$/i.test(labelRow.text)||!labelRow.nodes.every(safeSkill)||
         !is(labelRow.nodes[0],'u')||!canList(list)||!list.children.length)return;
      const label=capLabel();
      if(!main){
        label.textContent=labelRow.text.replace(/\s*:$/,'');
        return {last:list,none:false,label,list};
      }
      const merged=archiveCopy(main),note=doc.createElement('li');
      note.dataset.fdcLegacyNote='1';
      note.append(...labelRow.nodes.map(archiveCopy));
      merged.append(note,...Array.from(list.childNodes).map(archiveCopy));
      return {last:list,none:false,label,list:merged};
    }
    function literalBonus(seq,index){
      const rows=[];
      let last;
      for(let j=index;j<seq.length&&rows.length<=24;j++){
        const row=seq[j];
        if(row.nodes.length!==1||row.nodes[0].nodeType!==3||!safeSkill(row.nodes[0]))return;
        if(/^\[\/list\]$/i.test(row.text)){last=row.nodes[0];break}
        if(!/^\[\*\]/.test(row.text))return;
        const text=row.text.slice(3).trim();
        const entry=legacyTextEntry(text);
        if(!entry||entry.empty)return;
        rows.push({...entry,text});last=row.nodes[0];
      }
      if(!rows.length||rows.length>24)return;
      return {last,none:false,label:capLabel(),rows};
    }
    function extraBonus(seq,index){
      const first=seq[index],next=seq[index+1];
      if(!first?.text)return;
      const box=first.nodes.length===1&&first.nodes[0];
      if(isCap(first)&&!first.text.replace(capPrefix,'').trim()&&first.nodes.every(safeSkill)&&
         next?.nodes.length===1&&next.nodes[0].nodeType===3&&safeSkill(next.nodes[0])&&/^\[list\]$/i.test(next.text))
        return literalBonus(seq,index+2);
      const main=canList(box)?box:null;
      const following=main?index+1:index;
      const effects=listedEffects(seq,main&&next&&!next.nodes.length?following+1:following,main);
      if(effects)return effects;
      if(is(box,'dl.codebox.spoiler')&&!displayHidden(box)&&!unsafe([box])&&box.children.length===2&&
         is(box.firstElementChild,'dt')&&!displayHidden(box.firstElementChild)&&readableChildren(box.firstElementChild)&&
         /^decks?\s*:?$/i.test(box.firstElementChild.textContent.trim())&&is(box.lastElementChild,'dd')&&
         box.lastElementChild.querySelector(':scope > .spoiler_content')){
        const kept={opaque:[box],interstitial:[box]};
        if(!next?.text)return {...kept,last:box,none:true};
        if(isCap(next)){
          const tail=oldAbilityTail(seq,index+1,box);
          if(!tail.partial&&tail.last!==box)return {...tail,...kept};
        }
        const attached=listedEffects(seq,index+1);
        if(attached)return {...kept,...attached};
        return;
      }
      if(isCap(first)&&!first.text.replace(capPrefix,'').trim()&&first.nodes.every(safeSkill)&&next?.nodes.length===1){
        const list=next.nodes[0];
        if(is(list,'ul,ol')&&!list.attributes.length&&list.querySelector(':scope > span > :is(strike,s,del) > li')){
          const ul=doc.createElement(list.localName);
          const valid=n=>legacyPlainItem(n)&&Array.from(n.childNodes).every(safeSkill);
          function addItem(n,bar){
            const li=archiveCopy(n);
            if(bar){
              const wrap=doc.createElement(bar.localName);
              wrap.append(...Array.from(li.childNodes));li.append(wrap);
            }
            if(bar&&usedBrace(n,true))li.className='capacité_spéciale utilisée';
            else if(bar)li.dataset.fdcLegacyState='unknown';
            ul.append(li);
          }
          for(const n of list.childNodes){
            if(blank(n)||line(n)){ul.append(archiveCopy(n));continue}
            if(valid(n)){addItem(n);continue}
            if(!is(n,'span')||n.attributes.length||!is(n.firstChild,strike)||n.firstChild.attributes.length||
               n.firstChild.childNodes.length!==1||!valid(n.firstChild.firstChild))return;
            addItem(n.firstChild.firstChild,n.firstChild);
            for(const other of Array.from(n.childNodes).slice(1)){
              if(!valid(other))return;
              addItem(other);
            }
          }
          return {last:list,none:false,label:capLabel(),list:ul};
        }
      }
      if(!first.nodes.every(safeSkill)||first.text.length>1000)return;
      if(index>=3&&first.nodes.length===1&&first.nodes[0].nodeType===3&&newFormatAllowed(first.block)&&
         /^dé de ralliement\s*:\s*\d{1,2}(?:\s*\(\+\d{1,2}\s+[^():\[\]{}<>]{1,100}\))?\.?$/i.test(first.text)&&
         next?.nodes.length===1&&next.nodes[0].nodeType===3&&safeSkill(next.nodes[0])&&/^butin\s*:\s*\S/i.test(next.text)&&
         seq.slice(index-3,index).every(row=>row.nodes.length===2&&row.nodes[0].nodeType===3&&is(row.nodes[1],'font[color]')&&
           row.nodes[1].attributes.length===1&&!row.nodes[1].children.length&&row.nodes.every(safeSkill))&&
         /^vitesse\s*:\s*\d+$/i.test(seq[index-2].text)&&/^dégâts\s*:\s*\d+$/i.test(seq[index-1].text)&&
         !seq.slice(index+2).some(row=>row.text)){
        return {last:first.nodes[0],none:false,label:capLabel(),rows:[{unknown:true,parts:first.nodes.map(archiveCopy)}]};
      }
      const own=first.text,rows=[];
      const add=row=>{
        const flags=spentActivation(row.nodes)?{used:true}:oldBonusEntry(row.text)||legacyStateFlags(row.text);
        rows.push({...flags,parts:row.nodes.map(archiveCopy)});
      };
      if(/^spécialisation\s*:\s*[^:]{1,65}\s*:\s*\S/i.test(own)&&
         /^capacités? spéciales?\s*:\s*utilise le dé [\p{L}’' -]{1,55}\.?$/iu.test(next?.text)&&next.nodes.every(safeSkill)){
        add(first);add(next);
      }else if(/^capacités?\s*:\s*(?:utilise le [nd]é [\p{L}’' -]{1,60}|peut bloquer un pouvoir ennemi)\.?$/iu.test(own)){
        add(first);
        if(/^[\p{L}’' -]{2,70}\s*\([+−-]\d{1,6}\s*(?:pv|% de vitesse)\s*\/\s*tour\)$/iu.test(next?.text)&&
           next.nodes.every(safeSkill))add(next);
      }else if(/^[\p{L}’' -]{2,70}\s*:\s*[+−-]\s*\d{1,3}%\s+aux? (?:cc|dégâts des? coups? critiques?)\.?$/iu.test(own)){
        add(first);
      }else return;
      const limit=seq[index+rows.length];
      if(limit?.text&&!title(limit)&&!archiveHealth(limit)&&!/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(limit.text))return;
      return {last:seq[index+rows.length-1].nodes.at(-1),rows,none:false,label:capLabel()};
    }
    return extraBonus;
  }
  function historicalBonus(root,seq,index,safeSkill,capLabel,canList){
    const who=seq[index-3]?.text,first=seq[index],next=seq[index+1];
    if(!who||!first)return;
    const power=row=>({unknown:true,parts:row.nodes.map(archiveCopy)});
    let rows;
    if(/^Guivre géante :/.test(who)){
      if(archiveHas(root,'sauvetageTheodred')||archiveHas(root,'guivreColoree'))
        return historicalWyrm(seq,index,safeSkill,capLabel,canList)||
          {last:seq[index-1].nodes.at(-1),partial:true,none:true};
      return;
    }
    if(archiveHas(root,'purificateurs')&&!next?.text&&first.nodes.length===1&&first.nodes[0].nodeType===3&&
       (/^Harzhan :/.test(who)&&/^Demi-démon : tape et régénère 38% /.test(first.text)||
        /^Azura Khayla :/.test(who)&&/^Demi-démone : tape et régénère 23% /.test(first.text))&&first.text.length<=300)rows=[first];
    else if(archiveHas(root,'guivreColoree')&&/^@Ragnör Lüpusànghrën :/.test(who)&&!seq[index+3]?.text&&
       /^Coiffe dùralassienne :/.test(first.text)&&/^Projection d'eau bleutée :/.test(next?.text)&&
       /^Armure à pointes :/.test(seq[index+2]?.text))rows=seq.slice(index,index+3);
    else if(archiveHas(root,'duelStyx')&&/^Styx :/.test(who)&&first.text==='Bonus : Croupier'&&!next?.text)rows=[first];
    else if(archiveHas(root,'compagnonFaustus')&&/^Mage ivre fan de Selsya Asa :/.test(who)&&
       /^Pouvoir : "Lancer de neige" :/.test(first.text)&&!next?.text)rows=[first];
    else if(/^@Holy :/.test(who)&&archiveHas(root,'partitionHoly')){
      const box=next?.nodes.length===1&&next.nodes[0];
      if(!/^Bonus : Virtuose : peut activer une partition\/tour en cas de coup réussi\.$/.test(first.text)||
         !roundSpoiler(box)||trim(box.firstElementChild.textContent)!=='liste partition')return;
      rows=[first];
    }else if(archiveHas(root,'cartesAlrun')){
      if(/^Alrun :/.test(who)&&/^Bonus : \[FAMINE\] Les adversaires perdent 150 dégâts \/ tour$/.test(first.text)&&
         /^\[HETEROCLITE\] Les alliés et l'arlequin gagnent 450 stats \/ tour$/.test(next?.text))rows=[first,next,seq[index+2]];
      else if(/^(?:Jack|Lalwon) :/.test(who))rows=[first];
      else return;
      if(rows.at(-1)?.text!=='Vitesse triple : peut attaquer deux fois'||seq[index+rows.length]?.text)return;
    }else return;
    if(!rows.every(r=>r.nodes.every(safeSkill)))return;
    const result=rows.map(power),label=result[0].parts[0];
    if(label.nodeType===3)label.data=label.data.replace(/^Bonus : /,'');
    return {last:rows.at(-1).nodes.at(-1),rows:result,label:capLabel(),none:false};
  }
  function historicalWyrm(seq,index,safeSkill,capLabel,canList){
    const row=i=>seq[index+i],single=i=>row(i)?.nodes.length===1&&row(i).nodes[0];
    const listed=row(0).text==='Bonus :';
    const boxes=listed?[single(3),single(6)]:[single(1),single(4)];
    if(!boxes.every((box,i)=>roundSpoiler(box)&&trim(box.firstElementChild.textContent)===(i?'liste exclue':'spoiler')))return;
    let last,rows;
    if(listed){
      const lists=[single(1),single(4),single(7)];
      if(!row(0).nodes.every(safeSkill)||row(2)?.text||row(5)?.text||row(8)?.text||!/^Butin\s*:/.test(row(9)?.text)||
         !lists.every((ul,i)=>canList(ul)&&ul.children.length===1&&is(ul.firstChild,'li')&&
           is(ul.firstChild.firstChild,'em')&&ul.firstChild.firstChild.textContent===['Enfouissement','Faim insatiable','Célérité'][i]))return;
      rows=lists.map(ul=>({parts:Array.from(ul.firstChild.childNodes,archiveCopy),unknown:true}));
      if(/\[Imblocable\]$/.test(row(4).text))rows[1]={parts:rows[1].parts,imblocable:true};
      last=lists[2];
    }else{
      if(!/^Bonus : Enfouissement : .+\[Annulé par Equinoxe\]$/.test(row(0).text)||
         !/^Faim insatiable :/.test(row(2)?.text)||!/^De plus, si le joueur .+\[Imblocable\]$/.test(row(3)?.text)||
         !/^\[Mode hardcore :/.test(row(5)?.text)||!/^Rapidité\s*:/.test(row(6)?.text)||!/^Butin\s*:/.test(row(7)?.text)||
         ![0,2,3,5,6].every(i=>row(i).nodes.every(safeSkill))||row(0).nodes[0].nodeType!==3)return;
      const parts=i=>row(i).nodes.map(archiveCopy);
      rows=[{parts:parts(0),blocked:true},{parts:parts(2),imblocable:true},{parts:parts(6),unknown:true}];
      rows[0].parts[0].data=rows[0].parts[0].data.replace(/^Bonus : /,'');
      rows[1].parts.push(boxes[0].ownerDocument.createElement('br'),...parts(3),boxes[1],...parts(5));
      last=row(6).nodes.at(-1);
    }
    rows[0].parts.push(boxes[0]);
    if(listed)rows[1].parts.push(boxes[1]);
    return {last,none:false,rows,opaque:boxes,label:capLabel()};
  }
  function repairStyxArchive(root){
    const duel=archiveHas(root,'duelStyx');
    if(!duel&&!archiveHas(root,'compagnonFaustus')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    if(duel){
      const [headline,br,section]=frame.childNodes,title=headline?.firstChild,body=section?.firstChild;
      if(frame.childNodes.length!==3||!line(br)||![headline,section].every(n=>is(n,'div[align="justify"]')&&
         n.attributes.length===1&&n.childNodes.length===1&&visibleMarker(n,root))||
         !is(title,'div[align="center"]')||title.attributes.length!==1||title.children.length||title.textContent!=='Combat Styx - Varel'||
         !is(body,'span[style]')||body.attributes.length!==1||body.getAttribute('style')!=='font-size: 12px; line-height: normal'||
         !visibleMarker(body,root)||body.querySelectorAll('font').length!==15||
         !Array.from(body.children).every(n=>is(n,'br,u,i,font')&&!n.children.length))return;
      rememberChildren(root,frame,headline,section,body);
      headline.replaceWith(title);section.replaceWith(...body.childNodes);
      return;
    }
    const names=Array.from(frame.children).filter(n=>is(n,'strong')&&/ ivre fan de /.test(n.textContent));
    if(names.length!==4||!is(step(names[0],'previousSibling'),'font[color="orange"]')||
       !Array.from(frame.children).some(n=>is(n,'div[align="center"]')&&n.textContent==='VERSUS'&&visibleMarker(n,root)))return;
    const fonts=Array.from(frame.children).filter(n=>is(n,'font')&&(names[0].compareDocumentPosition(n)&4));
    if(fonts.length!==12||fonts.some((f,i)=>f.attributes.length!==1||!visibleMarker(f,root)||
       f.getAttribute('color')!==['#009933','#ffcc00','#ff0000'][i%3]||!/^\d{1,5}$/.test(f.textContent)||
       f.firstChild?.nodeType!==3||f.children.length>2||!Array.from(f.childNodes).slice(1).every(n=>line(n)&&!n.attributes.length)||
       (i%3===0?f.previousSibling!==names[i/3]:f.previousSibling?.nodeType!==3||
        trim(f.previousSibling.data)!==(i%3===1?'vitesse':'dégâts'))))return;
    rememberChildren(root,frame,...fonts);
    for(const f of fonts)if(f.children.length)f.after(...f.children);
  }
  function confirmedRescue(rows,headings){
    const names=['Selsya Åsa','Grabuge','Théodred de Valdoré','Guivre géante'];
    if(rows.length!==4||headings.size!==1||rows.some((r,i)=>r.name.textContent!==names[i]||
       !r.health.typed||!r.fields.every(f=>f.typed)))return false;
    const gap=range(rows[2].nodes.at(-1),rows[3].nodes[0]);
    return gap.some(n=>is(n,'div')&&!n.children.length&&n.textContent==='Contre'&&!displayHidden(n));
  }

  function oldDuelProof(root,heads){
    if(heads.length!==2||!exactTurn(root,'duelVs')||!newFormatAllowed(root))return false;
    const [a,b]=heads;
    return range(a,b).some(n=>oldDuelDivider(n,root));
  }
  function oldDuelDivider(n,root){
    return is(n,'div[align="center"]')&&n.attributes.length===1&&n.childNodes.length===1&&
      is(n.firstChild,'strong')&&!n.firstChild.attributes.length&&!n.firstChild.children.length&&
      trim(n.textContent)==='vs'&&visibleMarker(n,root);
  }

  function oldDuelEffects(root,label){
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!exactTurn(root,'duelVs',true)||
       !newFormatAllowed(label)||!visibleMarker(label,root))return;
    const rows=[];
    let next=step(label),last;
    while(star(next)&&rows.length<12){
      const title=next.nextSibling,desc=title?.nextSibling;
      if(!simpleTitle(title)||title.attributes.length||!visibleMarker(title,root)||
         desc?.nodeType!==3||!/^\s*:/.test(desc.data))return;
      const parts=[title,desc];
      for(let n=desc.nextSibling;n&&!line(n);n=n.nextSibling){
        if(parts.length>6||n.nodeType!==3&&!(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
           is(n.firstChild,'strike')&&!n.firstChild.attributes.length&&!n.firstChild.children.length))return;
        parts.push(n);
      }
      if(!/^\s*:\s*\S/.test(parts.slice(1).map(n=>n.textContent).join('')))return;
      rows.push({parts,unknown:true});
      last=parts.at(-1);next=step(last);
    }
    if(rows.length&&oldDuelDivider(next,root))return {label,rows,last};
  }
  function effectsAfterSlash(label,first){
    if(first?.nodeType!==3||!/^\s*:\s*\/\s*$/.test(first.data)||!line(first.nextSibling))return;
    const root=label.closest('.postbody'),row=step(first),next=step(row);
    if(!exactTurn(root,'effetsApresBarre',true)||!combatDetail(label)||!is(row,'ul,li')||
       row.closest(untouched)||unsafe([row])||row.querySelector(reservedZones)||
       [row,...row.querySelectorAll('*')].some(n=>concealed(n,root,true)))return;
    let hp=label.previousElementSibling;
    while(hp&&!is(hp,vital)&&is(hp,'strong,span,br'))hp=hp.previousElementSibling;
    if(!is(hp,vital)||!visibleMarker(hp,root))return;
    const name=hp.previousElementSibling,actor=key(name?.textContent||'');
    if(is(row,'li.capacité_spéciale')){
      if(!is(name,'strong.naga')||actor!=='le paria'||!/^capacité_spéciale (?:active|inactive)$/.test(row.className)||
         row.attributes.length!==1||!oldTitle(row.firstChild)||row.firstChild!==row.lastChild||
         row.textContent.trim()!=='Vitesse : Peut lancer deux dé contre Le Conservateur'||
         !is(next,'em')||!is(next.querySelector('.combat-séparation'),'div'))return;
      return {label,last:row,loose:[row],preface:first,none:false};
    }
    const spider=actor==='dévoreur {sauteuse de basalte}',raven=actor==="le corbeau {guerrier d'opale}";
    if(!is(row,'ul')||row.attributes.length||!spider&&!raven||
       Array.from(row.childNodes).some(n=>!line(n)&&!blank(n)&&!is(n,'li.capacité_spéciale'))||
       row.querySelector('ul,ol,li li,div,'+vital+',.vitesse,.dégâts,.bestiaire-champ'))return;
    const items=Array.from(row.querySelectorAll('li'));
    if(items.length!==(spider?1:2)||!items[0].classList.contains('imblocable')||
       items[0].firstChild?.textContent!=='Dé inné'||
       (spider?!is(next,'div.combat-séparation')||!versus(next.textContent):
          items[1].firstChild?.textContent!=='Aura glaciale'||is(next,'li,ul,ol')))return;
    return {label,last:row,list:row,preface:first,none:false};
  }
  function readColoredArchives(root){
    if(!archiveContext(root))return 0;
    repairStyxArchive(root);
    const kanaan=root.querySelector('div[align="center"] strong')?prepareKanaan(root):null;
    const marineTitle=readMaritimeHeading(root);
    const rival=ritournelleOpponent(root);
    const purifiers=archiveHas(root,'purificateurs'),rescue=archiveHas(root,'sauvetageTheodred');
    const oldStyle=archiveHas(root,'taillesAnciennes'),companion=archiveHas(root,'compagnonFaustus');
    const clocks=archiveHas(root,'partitionsYuli'),deer=archiveHas(root,'daimsMorts');
    const hasBonus=purifiers||rescue||companion||['guivreColoree','duelStyx','partitionHoly','cartesAlrun'].some(tag=>archiveHas(root,tag));
    const hasExample=!!root.querySelector('dl.codebox:not(.spoiler),pre.code');
    const doc=root.ownerDocument;
    const exactValue=(s,kind)=>{
      s=s.trim();
      if(kind==='vitalité'&&(ko(s)||/^\d+\s+vies?$/i.test(s)))return true;
      return /^[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?%?(?:\s*\(\s*[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?\s*\))?$/.test(s);
    };
    const text=nodes=>nodes.map(n=>n.textContent).join('');
    const clean=(n,skill=false)=>n.nodeType===3?!rawProtected?.has(n):n.nodeType===1&&
      is(n,'strong,b,span,font,em,i,u,small,s,strike,del,a,br')&&
      (!concealed(n,root,true)||skill&&!displayHidden(n)&&/^text-decoration\s*:\s*line-through;?$/i.test(n.getAttribute("style")||"")&&!n.closest('[hidden],[inert],[aria-hidden="true"]'))&&!n.matches(excluded)&&
      Array.from(n.attributes).every(a=>(/^(?:class|color|style|href|rel|target|title|data-id)$/.test(a.name)&&
        !/url\s*\(|expression\s*\(|javascript:|vbscript:/i.test(a.value))||
        is(n,'a.mentiontag')&&/^\/u\d+(?:rpg)?$/.test(n.getAttribute('href')||'')&&a.value===''&&/^[\p{L}'-]{1,30}$/u.test(a.name)&&!/^on/i.test(a.name))&&
      (!is(n,'a')||/^(?:https?:\/\/|\/u\d+(?:rpg)?(?:[?#]|$)|#)/i.test(n.getAttribute('href')||''))&&
      Array.from(n.childNodes).every(c=>clean(c,skill));
    const safeSkill=n=>clean(n,true);
    const protectedBlock='[hidden],[inert],[aria-hidden="true"],.quote,.quotecontent,blockquote,q,.spoiler,.spoiler_content,.codebox,code,pre,.signature,.signature_div,.post-signature,s,strike,del,.blur';
    const visible=n=>active(n)&&!concealed(n,root)&&!n.closest(protectedBlock);
    const blocks=[root,...Array.from(root.children).filter(n=>is(n,'div,center')&&!n.attributes.length&&visible(n))];
    function lines(block){
      const out=[];let nodes=[];
      function end(){out.push({nodes,text:text(nodes).trim(),block});nodes=[]}
      for(const n of block.childNodes){
        if(line(n)){end();continue}
        if(is(n,'div,center,ul,ol,dl,hr,table,p,section,article,.clear')||n.nodeType===1&&n.matches(protectedBlock)){
          if(nodes.length)end();nodes=[n];end();continue;
        }
        nodes.push(n);
      }
      if(nodes.length)end();
      return out;
    }
    const jcjTitle=s=>/^\[jcj\]\s*([^<>\[\]:]{1,100})\s+contre\s+([^<>\[\]:]{1,100})$/i.exec(s);
    const shortDuel=/^([^<>:\[\]\n]{1,70})\s+vs\s+([^<>:\[\]\n]{1,70})\s+[-–—]\s+tour\s*\d{1,3}$/i;
    function title(row){
      if(!row||row.nodes.length!==1)return null;
      const n=row.nodes[0],s=row.text;
      if(archiveMarkers.startsDuel(n)&&newFormatAllowed(root))return n;
      if(!is(n,archiveMarkers.titleSelector)||!visible(n)||!visibleMarker(n,root)||
         n.querySelector('img,ul,ol,li,form,script,style,.bestiaire-fiche')||s.length>200||
         /\bbestiaire\b/i.test(s))return null;
      const prefix=/^(?:\[[^\]\n]{1,30}\]\s*)*(?:début du combat|combat\b|duel\b|capture\b|tour\s*\d+\b)|^\[(?:capture|duel|combat|pnj|entraînement)\]/i;
      if(purifiers&&is(n,'div[align="center"]')&&/^[456]ème tour du combat Harzhan & Azura Khayla - Les Purificateurs$/.test(s))return n;
      if(rescue&&is(n,'div.titrerace')&&s==='Sauvetage de Théodred')return n;
      return n===marineTitle||prefix.test(s)||is(n,'div[align="center"]')&&shortDuel.test(s)&&newFormatAllowed(root)||is(n,'.titre,.titrerace')&&(isCombatTitle(s)||jcjTitle(s))?n:null;
    }
    const labelKind=s=>/^vitesse\s*:\s*$/i.test(s)?'vitesse':/^dégâts?\s*:\s*$/i.test(s)?'dégâts':'';
    const variantLabel=(s,kind)=>kind==='vitesse'?/^(?:vitese\s*[:;]|vitesse\s*;)$/i.test(s):
      kind==='dégâts'&&/^(?:dégats?\s*[:;]|dégâts?\s*;)$/i.test(s);
    const archiveName=s=>s.replace(/^\[b\s*([^\[\]]{1,100})\[\/b\]$/i,'$1').trim();
    const nameOK=s=>{const check=s.replace(/\(corps? réceptacle\s*:\s*[^()]{1,75}\)/gi,'(réceptacle)');return s.length>0&&s.length<=120&&/[\p{L}]/u.test(s)&&
      !/^(?:vitalité|vitesse|dégâts?|aura|absorption|soins?|bonus|capacités?|butins?|effets?|spécialisation|joueurs?|ennemis?|équipe|equipe)\b/i.test(s)&&
      !siegeEngine(s)&&!/[<>:\[\]\n]/.test(check);};
    function field(row,kind){
      if(!row||!row.nodes.length||!row.nodes.every(n=>clean(n))||row.text.length>260)return null;
      const numericLayer=n=>{
        const parts=Array.from(n.childNodes).filter(c=>c.nodeType!==3||c.data.trim());
        return parts.every(c=>c.nodeType===3||line(c)&&!c.attributes.length&&c===n.lastChild)||
          parts.length===1&&is(parts[0],'strong,b,span')&&(!parts[0].attributes.length||
            is(parts[0],'span[style]')&&parts[0].attributes.length===1&&
            /^font-size:\s*(?:1[0-9]|2[0-4])px;\s*line-height:\s*normal;?$/i.test(parts[0].getAttribute('style')))&&
          Array.from(parts[0].childNodes).every(c=>c.nodeType===3);
      };
      const historic=color=>kind==='vitesse'&&color==='#cc9900'&&deer||
        kind==='vitalité'&&color==='#009933'&&companion;
      const known=Array.from(row.nodes).map((n,i)=>({n,i,kind:stat(n),color:is(n,'font[color]')?n.getAttribute('color').toLowerCase():''})).filter(v=>v.kind||v.color&&(archiveMarkers.knownColor(v.color)||historic(v.color)));
      let prefix='',value='',after=[],typed=false,source=null,lead=[];
      let matches=known.filter(v=>(v.kind===kind||!v.kind&&(archiveMarkers.hasColor(kind,v.color)||historic(v.color)||
        kind==='vitalité'&&archiveMarkers.hasColor('dégâts',v.color)&&(/^(?:0|0\s+vies?)$/i.test(v.n.textContent.trim())||ko(v.n.textContent))))&&
        exactValue(kind==='dégâts'?v.n.textContent.replace(/(\d)[ \u00a0\u202f](?=%)/,'$1'):v.n.textContent,kind)&&numericLayer(v.n));
      let mismatch=false;
      if(!matches.length&&kind!=='vitalité'&&known.length===1&&known[0].color&&!known[0].kind&&
         exactValue(known[0].n.textContent,kind)&&numericLayer(known[0].n)&&
         labelKind(text(row.nodes.slice(0,known[0].i)).trim())===kind){
        matches=known;mismatch=true;
      }
      if(matches.length===1){
        const {n,i}=matches[0];
        lead=row.nodes.slice(0,i);prefix=text(lead).trim();value=n.textContent.trim();source=n;typed=!mismatch;
        const suffix=row.nodes.slice(i+1);
        if(suffix.length&&text(suffix).trim()){
          const t=text(suffix).trim();
          const calculation=kind==='dégâts'&&/^\(\d{1,8}\s*[+−-]\s*\d{1,8}\)/.exec(t);
          if(calculation&&is(suffix.at(-1).nextSibling,protectedBlock))return null;
          const pair=calculation&&typed&&known.length===1&&newFormatAllowed(row.block)&&
            suffix.every(n=>n.nodeType===3)&&/^\s*\(\d{1,8}\s+jusqu['’]au T\d{1,3}\)$/i.test(t.slice(calculation[0].length));
          if(!pair&&!(marineTitle&&marineSuffix(root,kind,prefix,t))&&!/^(?:\([^()]{1,110}\)|\[[^\[\]]{1,70}\]|[-+−]\s*\d[\d .,]*%?(?:\s*\/\s*t(?:our)?)?)\s*$/iu.test(t)&&
             !(kind==='vitalité'&&/^(?:miasme\s*:\s*[-−]\s*\d{1,8}\s*\/\s*t(?:our)?\.?|empoisonné\s*[-–—:]\s*perd\s+\d+\s*(?:de vitalité\s*)?\/\s*t(?:our)?|ressuscitée? par (?:la |le |l['’])?[\p{L}’' -]{1,55}|perdra\s+\d+\s+de vie [aà] la fin du tour)$/iu.test(t)))return null;
          if(suffix.some(v=>v.nodeType===1&&v.querySelector?.('br,div,ul,li,dl,script,form')))return null;
          after=suffix.map(archiveCopy);
        }
      }else if(!matches.length&&!known.length){
        const m=/^(.{1,130}:)\s*([^:]*)$/u.exec(row.text);
        if(!m||!exactValue(m[2],kind))return null;
        prefix=m[1].trim();value=m[2];lead=row.nodes.slice();
      }else return null;
      const repeated=kind==='vitalité'&&typed&&is(source,'font[color]')&&lead.length===1&&lead[0].nodeType===3&&
        /^Uma\s*:\s*Uma\s*:$/.test(prefix)&&archiveHas(root,'umaRepetee');
      if(repeated)prefix='Uma :';
      if(kind==='vitalité'){
        if(!/:\s*$/.test(prefix)&&(!rival||source!==rival)||!nameOK(archiveName(prefix.replace(/\s*:\s*$/,'').trim())))return null;
      }else if(labelKind(prefix)!==kind){
        if(hasExample||!typed||known.length!==1||!variantLabel(prefix,kind))return null;
      }
      const val=doc.createElement('strong');
      val.className=source&&stat(source)===kind?source.className:kind;
      val.textContent=value;
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts';
      return {kind,val,label,after,typed,source,prefix,lead,mismatch,repeated};
    }
    function makeName(h){
      let display=archiveName(h.prefix.replace(/\s*:\s*$/,'').trim());
      const name=doc.createElement('strong');
      const original=h.lead.find(n=>is(n,'strong[class]')&&trim(n.textContent)===trim(display));
      name.className=original&&bareName(original)?original.className:'personnage';
      if(kanaan?.enemies.has(h.lead[0]))name.className='bestiaire-nom';
      const mentions=h.lead.flatMap(n=>is(n,'a.mentiontag')?[n]:Array.from(n.querySelectorAll?.('a.mentiontag')||[]))
        .filter(n=>n.textContent.trim()===display&&/^(?:https:\/\/www\.lemondededuralas\.org)?\/u\d+(?:rpg)?(?:[?#]|$)/i.test(n.getAttribute('href')||''));
      const link=mentions.length===1&&mentions[0];
      if(link)name.append(archiveCopy(link));
      else name.textContent=display;
      const archiveKey=link&&/^@[^@]+$/.test(display)?key(display.slice(1)):undefined;
      const colored=h.lead.find(n=>is(n,'font[color]')&&n.attributes.length===1&&/^#[a-f0-9]{6}$/i.test(n.getAttribute('color'))&&
        n.childNodes.length===1&&is(n.firstChild,'strong,b')&&!n.firstChild.attributes.length&&!n.firstChild.children.length&&
        n.textContent.trim()===display);
      return {name,archiveKey,colored};
    }
    const capPrefix=/^\s*(?:bonus|capacités? spéciales?)\s*:\s*/i;
    const isCap=row=>row&&capPrefix.test(row.text);
    function canList(n){
      return is(n,'ul,ol')&&!n.attributes.length&&n.children.length&&
        Array.from(n.childNodes).every(t=>blank(t)||line(t)||is(t,'li')&&legacyPlainItem(t)&&
          Array.from(t.childNodes).every(safeSkill))&&
        !n.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.titrerace,.combat-séparation,.bestiaire-séparation');
    }
    const {confirmedDuel,wrappedDuel,plainColored,crossedGroup,archiveLines,duelSides,archiveHealth,numberedAlly}=coloredLines({
      root,doc,text,clean,safeSkill,visible,lines,title,nameOK,field,isCap,makeName,oldAbilityTail
    });
    const writtenPowers=coloredPowers({safeSkill,title,capLabel,archiveHealth});
    const extraBonus=coloredBonuses({doc,safeSkill,title,capLabel,capPrefix,isCap,canList,oldAbilityTail,archiveHealth});
    function oldAbilityTail(seq,index,rowEnd){
      let last=rowEnd,partial=false;
      const list=seq[index]?.nodes.length===1&&seq[index].nodes[0];
      if(canList(list))return {last:list,list,label:capLabel(),none:false};
      const first=seq[index];
      if(first&&/^\s*(?:bonus|capacités? spéciales?)\s*:\s*$/i.test(first.text)&&
         first.nodes.every(safeSkill)&&seq[index+1]?.nodes.length===1&&canList(seq[index+1].nodes[0]))
        return {last:seq[index+1].nodes[0],list:seq[index+1].nodes[0],label:capLabel(),none:false};
      if(first?.nodes.length===1&&(is(list,'blockquote,q,pre,code,.quote,.quotecontent')||displayHidden(list)))
        return {last,none:true};
      const firstContent=first?.nodes.find(n=>n.nodeType!==3||n.data.trim());
      const implicit=!!first&&is(firstContent,'i,em')&&/^[^:]{1,100}:\s*\S/u.test(first.text)&&first.nodes.every(safeSkill);
      if(!isCap(first)&&!implicit)return {last,none:true,partial:!!(first?.text&&
        !title(first)&&!archiveHealth(first)&&/^[^:]{1,90}:\s*\S/.test(first.text)&&
        !/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)/i.test(first.text))};
      const underline=first.sideLabel;
      if(!implicit&&!underline&&(firstContent?.nodeType!==3||!capPrefix.test(firstContent.data)))return {last,none:true,partial:true};
      const residual=first.text.replace(capPrefix,'').trim();
      if(marker(residual)&&residual)return {last:first.nodes.at(-1),none:true};
      const rows=[];let j=index;
      for(;j<seq.length&&seq[j].text;j++){
        const row=seq[j];
        if(title(row)||archiveHealth(row)||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(row.text)||
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        if(!row.nodes.every(safeSkill)||row.text.length>1800||j-index>=24){partial=true;break;}
        const contents=row.nodes.map(archiveCopy);
        if(j===index&&underline){
          contents.shift();
          if(contents[0]?.nodeType===3)contents[0].data=contents[0].data.replace(/^\s*:\s*/,'');
        }else if(j===index&&!implicit){
          const prefix=contents[first.nodes.indexOf(firstContent)];
          prefix.data=prefix.data.replace(capPrefix,'');
        }
        const t=text(contents).trim();
        if(!t){if(j===index){last=row.nodes.at(-1);continue}break;}
        if(j!==index&&!/^[^:]{1,100}:\s*\S/u.test(t)&&!is(row.nodes[0],'i,em,span,s,strike,del')){partial=true;break}
        const li=doc.createElement('li');
        li.append(...contents);
        const state=/[\[{]\s*(utilisé(?:e)?|bloqué(?:e)?(?: par [^\]}]{1,60})?|inacti(?:f|ve)|imblocable)\s*[\]}]\s*$/i.exec(t)?.[1]?.toLowerCase();
        if(state)li.className='capacité_spéciale '+(state.startsWith('utilis')?'utilisée':state.startsWith('bloqu')?'bloquée':state.startsWith('inacti')?'inactive':'imblocable');
        else if(spentActivation(li.childNodes))li.className='capacité_spéciale utilisée';
        else if(li.querySelector(strike)||li.querySelector('[style*="line-through"]'))li.className='fdc-archive-unclassified';
        rows.push(li);last=row.nodes.at(-1);
      }
      if(partial)return {last:rowEnd,none:true,partial:true};
      if(!rows.length)return {last,none:true};
      const ul=doc.createElement('ul');ul.append(...rows);
      return {last,list:ul,label:capLabel(),none:false};
    }
    function abilityTail(seq,index,rowEnd){
      if(kanaan){const power=kanaanPower(seq,index,rowEnd,safeSkill,capLabel,kanaan);if(power)return power}
      const legacy=hasBonus&&historicalBonus(root,seq,index,safeSkill,capLabel,canList)||
        writtenPowers(seq,index,rowEnd)||extraBonus(seq,index);
      if(legacy)return legacy;
      const old=oldAbilityTail(seq,index,rowEnd);
      if(!old.partial)return old;
      const battle=exactTurn(root,'bonusBataille'),dart=exactTurn(root,'bonusDartiques'),
        khali=exactTurn(root,'bonusKhali');
      const previous=oldStyle||clocks||companion?key(seq[index-3]?.text||''):'';
      const faustus=oldStyle&&/^faustus fortuna \(compagnon de styx\) *:/.test(previous)||
        companion&&/^faustus fortuna \{compagnon de styx\} *:/.test(previous);
      const yuli=(oldStyle||clocks)&&/^yuli sibly *:/.test(previous);
      if(!battle&&!dart&&!khali&&!faustus&&!yuli)return old;
      const rows=[],opaque=[],interstitial=[];let last=rowEnd,j=index,first=seq[j],explicit=false;
      const spoiler=r=>r?.nodes.length===1&&oldBonusSpoiler(r.nodes[0]);
      const limit=r=>!r||!r.text||!!title(r)||!!archiveHealth(r)||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(r.text)||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(r.text)||/^[-–—*_=]{3,}$/.test(r.text)||/^\[$/.test(r.text);
      if(battle&&spoiler(first)&&/^apparence/i.test(first.nodes[0].firstElementChild.textContent)){
        opaque.push(first.nodes[0]);interstitial.push(first.nodes[0]);last=first.nodes[0];first=seq[++j];
      }
      if(!first)return old;
      if(isCap(first)&&first.nodes[0]?.nodeType===3&&capPrefix.test(first.nodes[0].data))explicit=true;
      if(!explicit&&!dart)return old;
      for(let k=0;k<40&&j<seq.length;k++,j++){
        const row=seq[j];
        if(spoiler(row)){
          if(!battle||!/^rapidité|^(?:liste des )?partitions|^effets?/i.test(row.nodes[0].firstElementChild.textContent.trim()))return old;
          const sp=row.nodes[0];opaque.push(sp);last=sp;
          if(/^effets?/i.test(sp.firstElementChild.textContent.trim())&&rows.length)rows.at(-1).parts.push(sp);
          else rows.push({note:true,parts:[sp]});
          continue;
        }
        if(limit(row))break;
        if(!row.nodes.every(safeSkill)||row.text.length>1800)return old;
        const contents=row.nodes.map(archiveCopy);if(j===index||j===index+1&&interstitial.length&&isCap(row)){
          if(explicit&&contents[0].nodeType===3)contents[0].data=contents[0].data.replace(capPrefix,'');
        }
        const t=text(contents).trim();last=row.nodes.at(-1);
        if(!t&&explicit)continue;
        if(!explicit&&dart&&!/^(?:Reine pondeuse|Drain de vie(?: royal)?)\s*:/i.test(t))return old;
        const talent=explicit&&rows.length&&is(contents[0],'font[color]')&&
          /^\[talent caché\]$/i.test(contents[0].textContent.trim())&&is(contents[2],'i,em');
        const note=rows.length===2&&faustus&&key(t)==='lance le dé vampire.'&&
          /^tarot de märe seille *:/.test(key(seq[j-1].text))||
          yuli&&(rows.length===2&&key(t)==="- beat'hoven dans 5 tours."&&/^virtuose *:/.test(key(seq[j-1].text))||
          clocks&&rows.length===3&&key(t)==="- beat'hoven dans 3 tours."&&/^virtuose *:/.test(key(seq[j-1].text))&&
          /^rapidité *:/.test(key(seq[j-2].text))||
          clocks&&rows.length===4&&rows[3].note&&key(t)==='- ablution dans 6 tours.');
        const a=note?{note:true}:oldBonusEntry(talent?t.slice(contents[0].textContent.length).trim():t,spoiler(seq[j+1]));
        if(!a)return old;
        rows.push({...a,parts:contents});
      }
      if(!limit(seq[j])||!rows.length&&!opaque.length)return old;
      if(faustus||yuli){
        const note=rows[2]?.note&&rows.length<=4||clocks&&rows.length===5&&rows[3]?.note&&rows[4]?.note;
        if(!note||!(faustus?/^bonus *: *infernal *:/:/^bonus *: *télépathie *:/).test(key(first.text)))return old;
      }
      return {last,none:!rows.length,rows,label:capLabel(),partial:false,opaque,interstitial};
    }
    function capLabel(){const n=doc.createElement('span');n.className='bestiaire-champ';n.textContent='Capacités spéciales';return n;}
    const speedLine=s=>/^vitesse\s*:/i.test(s)&&!/^vitesse\s*:\s*(?:peut (?:attaquer|lancer|taper)|attaque|tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(s);
    const rows=[],headings=new Set(),counts={speed:0,damage:0};
    for(const block of blocks){
      const seq=duelSides(archiveLines(block));let proof=null;
      const pair=wrappedDuel(seq);
      if(pair){
        rows.push(...pair);
        headings.add(pair[0].archiveHeading);
        continue;
      }
      const firstProof=seq.findIndex(r=>title(r));
      if(firstProof>=0)for(const r of seq.slice(firstProof+1)){
        const bar=crossedGroup(r);
        for(const row of bar?lines(bar):[r]){
          if(speedLine(row.text)||/^(?:vitese\s*[:;]|vitesse\s*;)\s*[-+−\d]/i.test(row.text))counts.speed++;
          if(/^dégâts?\s*:/i.test(row.text)||/^(?:dégats?\s*[:;]|dégâts?\s*;)\s*[-+−\d]/i.test(row.text))counts.damage++;
        }
      }
      for(let i=0;i<seq.length;i++){
        const row=seq[i],heading=title(row);
        if(heading){proof=heading;continue;}
        if(!proof||!row.text)continue;
        const hp=archiveHealth(row);if(!hp)continue;
        let a=seq[i+1],b=seq[i+2],crossed=null,crossTail=null;
        if(!a)continue;
        const shell=a.nodes[0],bar=crossedGroup(a);
        if((ko(hp.val.textContent)||/^0(?:\s+vies?)?$/.test(hp.val.textContent))&&is(bar,strike)&&!bar.attributes.length){
          const sub=lines(bar);
          if(sub.length<2)continue;
          a=sub[0];b=sub[1];crossTail=abilityTail(sub,2,b.nodes.at(-1));
          const lastIndex=sub.findIndex(r=>r.nodes.includes(crossTail.last));
          if(crossTail.partial||lastIndex<0||sub.slice(lastIndex+1).some(r=>r.text))continue;
          crossed=shell;
          if(crossTail.list){
            const copy=archiveCopy(crossTail.list);
            for(const li of copy.querySelectorAll(':scope > li')){
              const bar=doc.createElement('s');bar.append(...Array.from(li.childNodes));li.append(bar);
            }
            crossTail.list=copy;
          }
        }
        if(!b)continue;
        const speed=field(a,'vitesse')||field(b,'vitesse'),damage=field(a,'dégâts')||field(b,'dégâts');
        if(!speed||!damage||Number(hp.typed)+Number(speed.typed)+Number(damage.typed)<2&&!numberedAlly(hp,speed,damage,seq,i)||
           !(field(a,'vitesse')&&field(b,'dégâts')||field(a,'dégâts')&&field(b,'vitesse')))continue;
        const colored=[hp,speed,damage].some(f=>is(f.source,'font[color]'));
        if(hp.offline&&(!is(proof,'div[align="center"]')||!/^\[PNJ\]\s*Combat\b/i.test(proof.textContent.trim())||
           rows.filter(r=>r.archiveHeading===proof&&!r.auxiliary).length!==2||
           !plainColored(a,speed)||!plainColored(b,damage)))continue;
        const underlined=[a,b].some(r=>r.nodes.some(n=>is(n,'u')&&/^(?:vitesse|dégâts?)$/i.test(trim(n.textContent))));
        if(!colored&&!underlined&&![hp,speed,damage].every(f=>!!f.source&&stat(f.source)===f.kind))continue;
        const end=b.nodes.at(-1),tail=crossed?{...crossTail,last:crossed}:abilityTail(seq,i+3,end);
        const nodes=range(hp.start||row.nodes[0],tail.last);
        if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n.matches(protectedBlock)&&!tail.opaque?.includes(n)))continue;
        const name=makeName(hp);
        rows.push({...name,archiveSide:row.side,health:hp,fields:[speed,damage],nodes,parents:crossed&&tail.interstitial?.length?[bar]:[],
          retired:hp.offline,auxiliary:hp.offline,
          out:!!crossed||hp.death||ko(hp.val.textContent),
          none:tail.none,list:tail.list,label:tail.label,rows:tail.rows,interstitial:tail.interstitial,partial:tail.partial,archiveHeading:proof,legacyWitness:colored||underlined});
        headings.add(proof);i+=crossed?1:2;
      }
    }
    if(kanaan&&rows.length!==4)return 0;
    if(rows.length<2||!rows.some(r=>r.legacyWitness)||rival&&!ritournelleBonuses(rows,rival))return 0;
    if(rescue&&!confirmedRescue(rows,headings))return 0;
    for(const h of headings){
      const duel=jcjTitle(h.textContent.trim());
      if(duel&&!confirmedDuel(h,duel,rows))return 0;
      const names=h.nodeType===3?archiveMarkers.duelNames(h.textContent.trim()):
        is(h,'div[align="center"]')&&shortDuel.exec(h.textContent.trim());
      if(names){
        const pair=rows.filter(r=>r.archiveHeading===h);
        if(pair.length!==2||key(names[1])===key(names[2])||pair.some(r=>r.nodes[0].parentNode!==h.parentNode)||
           pair.some((r,i)=>{
             const full=key(r.name.textContent),given=key(names[i+1]);
             return full!==given&&!(i===0&&h.nodeType===1&&full.startsWith(given+' '));
           })||!range(pair[0].nodes.at(-1),pair[1].nodes[0]).some(n=>
              (n.nodeType===3?!rawProtected?.has(n):is(n,'span')&&!n.children.length&&visibleMarker(n,root))&&
              /^[-–—]*\s*versus\s*[-–—]*$/i.test(n.textContent.trim())))return 0;
      }
    }
    if(counts.speed>rows.length||counts.damage>rows.length||rows.some(r=>r.partial))partialArchives.add(root);
    try{
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(used.has(n)||!root.contains(n)||Array.from(used).some(x=>x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      const cards=rows.map(buildArchive);
      for(const [i,row] of rows.entries())if(row.health?.repeated)cards[i].dataset.fdcDuplicatePrefix='1';
      recognizeZeroKO(cards,false);
      for(const h of headings){
        if(jcjTitle(h.textContent.trim()))decorate(h,'data-fdc-title');
        else if(is(h,'.titre,div[align="center"]'))decorateTitle(h,cards);
      }
      for(const block of blocks)for(const sep of block.children){
        if((opposition(sep)||is(sep,'div[align="center"]'))&&visibleMarker(sep,root)&&simpleRule(sep)&&
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(sep.textContent.trim())&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&4))&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&2))){
          if(decorate(sep,'data-fdc-versus'))compactEdges(sep);
        }
      }
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

  function repairNestedPowers(root,frame,title){
    const group=/^\[groupe\] cthonyak et aeden contre dame ara et kaina \[t[12]\]$/.test(title);
    if(!group&&!/^\[duel\] kaïna contre aeden \[t[12]\]$/.test(title))return;
    const boxes=Array.from(frame.querySelectorAll('div.capacité_spéciale'));
    const divider=frame.querySelector('div.combat-séparation');
    if(boxes.length!==4||boxes[0].parentElement!==frame||!is(divider,'div')||!simpleRule(divider)||
       !versus(divider.textContent)||frame.querySelectorAll('div.combat-séparation').length!==1||
       frame.querySelector(reservedZones)||frame.querySelectorAll(vital).length!==(group?8:2))return;
    const actors=Array.from(frame.querySelectorAll(vital));
    const expected=group?'cthonyak|débile mort-vivant|abruti mort-vivant|crétin mort-vivant|aeden|dame ara|mirage|kaïna':'kaïna|aeden';
    if(actors.map(hp=>key(hp.previousElementSibling?.textContent||'')).join('|')!==expected||
       actors.some(hp=>concealed(hp,root,true)||concealed(hp.previousElementSibling,root,true)))return;
    const names=group?['nunchaku','mage','régénération','nunchaku']:['nunchaku','nunchaku','mage','régénération'];
    const plans=[];
    for(const [i,box] of boxes.entries()){
      const head=box.firstChild,detail=head?.nextSibling;
      if(box.attributes.length!==1||box.classList.length!==1||concealed(box,root,true)||
         i&&box.parentElement!==boxes[i-1]||box.querySelector('ul,ol')||
         !is(head,'em')||head.attributes.length||head.children.length||trim(head.textContent)!==names[i]||
         detail?.nodeType!==3||!detail.data.trim()||detail.nextSibling&&!line(detail.nextSibling))return;
      if(i===0||i===(group?3:1)){
        const label=step(box,'previousSibling');
        if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!line(box.previousSibling))return;
      }
      plans.push({box,head,detail});
    }
    if(divider.parentElement!==boxes[group?2:0])return;
    rememberChildren(root,frame,...boxes);
    for(const {box,head,detail} of plans.reverse()){
      const item=root.ownerDocument.createElement('li');
      item.className=box.className;item.append(head,detail);
      box.replaceWith(item,...box.childNodes);
    }
  }
  function readCountdown(root){
    const frame=root.firstElementChild,title=frame?.firstChild;
    const stone=is(title,'div.titre')&&archiveHas(root,'pierreCarnivore');
    if(!stone&&!is(title,'div.convergence-combat'))return;
    if(!archiveContext(root)||!newFormatAllowed(root)||!is(frame,'div')||frame.attributes.length||
       title.children.length||!visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent))return;
    const round=(stone?/^.+ contre la pierre carnivore - t([123])$/:
      /^(?:début du combat|combat contre le spectre) \(t([123])\)$/).exec(key(title.textContent));
    const separators=frame.querySelectorAll('div.combat-séparation'),divider=separators[0];
    if(!round||separators.length!==1||divider.parentElement!==frame||divider.children.length||
       !visibleMarker(divider,root)||!versus(divider.textContent))return;

    const hp=Array.from(frame.children).filter(n=>is(n,'strong.vitalité'));
    const enemy=hp[stone?2:1],name=enemy?.previousElementSibling;
    const remaining=/^([123]) tours?$/.exec(key(enemy?.textContent||''));
    if(!is(name,stone?'strong.bestiaire-nom':'strong.convergence')||name.classList.length!==1||
       key(name.textContent)!==(stone?'pierre carnivore':'soldat spectral')||
       !remaining||Number(remaining[1])+Number(round[1])!==4||
       enemy.children.length||enemy.attributes.length!==1||!range(divider,name).length)return;
    const rows=stone?stoneEncounter(root,hp,divider):spectralEncounter(root,hp,divider);
    if(!rows)return;
    try{
      const cards=rows.map(build);
      for(const row of rows)for(const item of row.unknown||[])decorate(item,'data-fdc-legacy-state','unknown');
      decorateTitle(title,cards);
      decorate(divider,'data-fdc-versus');
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

  function stoneEncounter(root,heads,divider){
    const frame=divider.parentElement;
    if(heads.length!==3||frame.querySelector(reservedZones+',.vitesse,.dégâts,ul,ol')||
       frame.querySelectorAll(vital).length!==3)return;
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling,sep=name?.nextSibling;
      if(!bareName(name)||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data)||sep.nextSibling!==hp||!line(name.previousSibling))return;
      if(i<2){
        if(!scopeRaces.has(name.className)||hp.children.length||!/^[1-9]\d{0,7}$/.test(hp.textContent.trim()))return;
        const note=hp.nextSibling,after=note?.nodeType===3&&note.data.trim()?[note]:[],last=note?.nodeType===3?note:hp;
        if(after.length&&!/^\s*(?:\(Avalée\))?\s*$/i.test(note.data))return;
        if(!line(last.nextSibling)||step(last)!==(i?divider:heads[1].previousElementSibling))return;
        rows.push({name,nodes:range(name,last),health:{val:hp,kind:'vitalité',after},fields:[],parents:[],none:true});
        continue;
      }
      const label=step(hp),skill=step(label);
      if(step(divider)!==name||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
         !visibleMarker(label,root)||label.children.length||!is(skill,'em')||!visibleMarker(skill,root)||
         skill.children.length||!skill.textContent.trim()||!line(skill.previousSibling))return;
      let loot=skill.nextElementSibling;
      while(line(loot))loot=loot.nextElementSibling;
      if(!is(loot,header)||trim(loot.textContent)!=='butin'||!visibleMarker(loot,root)||!line(loot.previousSibling))return;
      const parts=range(skill,loot.previousSibling.previousSibling);
      if(parts.length<3||parts.length>14||parts.slice(1).some(n=>n.nodeType!==3&&!neutralBreak(n))||
         !/^\s*:/.test(parts[1]?.textContent||'')||
         !/^le combat se termine si .+ ou si les trois tours sont terminés\.$/.test(key(parts.at(-1).textContent)))return;
      rows.push({name,nodes:range(name,parts.at(-1)),health:captureGauge(hp,'duree','Durée :'),fields:[],parents:[],
        label,rows:[{unknown:true,parts}]});
    }
    return rows;
  }

  function spectralPowers(box,root,soldier){
    if(!is(box,'div.sans_br')||box.attributes.length!==1||concealed(box,root,true)||
       box.querySelector(reservedZones+',.titre,[hidden],[style],.combat-séparation')||
       !Array.from(box.childNodes).every(n=>is(n,header)||is(n,'ul')||blank(n)||neutralBreak(n)))return;
    const groups=[],unknown=[];
    let label=box.firstChild;
    while(label&&groups.length<2){
      const list=step(label),malus=is(label,header)&&trim(label.textContent)==='malus';
      if(!is(label,header)||!visibleMarker(label,root)||label.children.length||
         (malus?soldier:groups.length||trim(label.textContent)!=='capacité spéciale')||
         !is(list,'ul')||list.attributes.length||!list.querySelector(':scope > li')||
         !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')))return;
      for(const item of list.children){
        if(line(item))continue;
        const skill=item.firstChild;
        if(!is(skill,'em')||skill.children.length||!skill.textContent.trim()||concealed(item,root,true)||
           !/^(?:\[[^\]]{1,70}\]\s*)?:\s*\S/.test(item.textContent.slice(skill.textContent.length).trim())||
           Array.from(item.querySelectorAll('*')).some(n=>concealed(n,root,true)||
             !(n===skill||is(n,'span.invocation')||is(n,'strong.vitalité,strong.vitesse,strong.dégâts'))||n.children.length))return;
        if(!is(item,liSelector)){
          if(!malus||item.attributes.length||!is(skill,'em.convergence'))return;
          unknown.push(item);
        }
        const values=Array.from(item.querySelectorAll('strong'));
        if(values.length&&(!malus||key(skill.textContent)!=='marque de la citrouille'||values.length!==3||
           !values.every((n,i)=>n.className===stats[i]&&/^\d+$/.test(n.textContent))))return;
        if(soldier&&(key(skill.textContent)!=='intangible'||!key(item.textContent).includes("le spectre s'efface avec le temps")))return;
      }
      groups.push({label,list});
      label=step(list);
    }
    if(label||!groups.length)return;
    const [main,terrain]=groups;
    return {...main,parents:[box],unknown,appendix:terrain?[terrain.label,terrain.list]:[]};
  }

  function spectralEncounter(root,heads,divider){
    const frame=divider.parentElement;
    if(heads.length<2||heads.length>6||frame.querySelector('blockquote,q,form,.quote,.signature')||
       frame.querySelectorAll(':scope > div.sans_br').length!==2)return;
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const soldier=i===1,player=i===0;
      const label=hp.previousElementSibling,explicit=player&&is(label,header)&&trim(label.textContent)==='points de vie';
      const name=explicit?label.previousElementSibling?.previousElementSibling:label;
      const sep=name?.nextSibling;
      if(!bareName(name)||name.children.length||name.classList.length!==1||!line(name.previousSibling)||
         !visibleMarker(name,root)||sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data))return;
      if(explicit){
        if(!line(sep.nextSibling)||sep.nextSibling.nextSibling!==label||!visibleMarker(label,root)||
           label.children.length||step(label)!==hp)return;
      }else if(sep.nextSibling!==hp)return;
      if(player){
        if(!scopeRaces.has(name.className)||!range(name,divider).length)return;
      }else if(!range(divider,name).length||!soldier&&(!is(name,'strong.invocation')||
         !/^citrouille de la convergence [a-z]$/.test(key(name.textContent))))return;
      const fields=[];
      let val=hp,caption;
      for(const kind of ['vitalité','vitesse','dégâts']){
        if(kind!=='vitalité'){
          if(!is(caption,header)||caption.children.length||trim(caption.textContent)!==kind||
             !visibleMarker(caption,root)||caption.nextSibling?.nodeType!==3||
             !/^\s*:\s*$/.test(caption.nextSibling.data))return;
          val=caption.nextSibling.nextSibling;
        }
        if(!is(val,'strong')||val.className!==kind||!visibleMarker(val,root)||!val.textContent.trim()||
           val.textContent.length>650||Array.from(val.querySelectorAll('*')).some(n=>!is(n,'span,strike,br')||n.attributes.length))return;
        if(soldier){
          if(val.children.length||kind==='vitesse'&&val.textContent.trim()!=='-'||
             kind==='dégâts'&&val.textContent.trim()!=='25%')return;
        }else if(!/^[1-9]\d{0,7}$/.test(val.textContent.trim())){
          const formula=val.querySelector('strike')&&/=\s*\d+$/.test(val.lastChild?.textContent.trim());
          if(!explicit||!formula&&!(kind!=='vitalité'&&key(val.textContent)==="on s'en fout"))return;
        }
        const after=[];
        let cursor=val.nextSibling;
        while(cursor?.nodeType===3&&after.length<16){after.push(cursor);cursor=cursor.nextSibling}
        const note=after.map(n=>n.textContent).join('').trim();
        if(note&&!/^\(.{1,600}\)$/.test(note)||cursor&&!line(cursor))return;
        fields.push({kind,val,label:caption,after});
        caption=step(after.at(-1)||val);
      }
      if(soldier&&fields[0].after.some(n=>n.data.trim()))return;
      const health=soldier?captureGauge(hp,'duree','Durée :'):fields[0];
      const powers=i<2?spectralPowers(caption,root,soldier):{none:true,parents:[]};
      if(!powers)return;
      const last=i<2?caption:fields[2].after.at(-1)||val;
      if(player&&step(last)!==divider||i>=1&&i<heads.length-1&&step(last)!==heads[i+1].previousElementSibling)return;
      rows.push({name,nodes:range(name,last),health,fields:fields.slice(1),...powers});
    }
    return rows;
  }
  function archiveAnswer(label,first){
    if(first?.nodeType===3?!/^\s*:?\s*(?:non|0|\/|Bushi améliorée|\d+% de dégâts aux alliés)/i.test(first.data):!is(first,header))return;
    if(first?.nodeType===3&&/^\s*:\s*(?:Bushi améliorée|\d+% de dégâts aux alliés)/i.test(first.data))
      return combatDetail(label)?inlineDeck(label,first):undefined;
    if(is(first,header)&&trim(first.textContent)==='butin'&&combatDetail(label)&&combatDetail(first)&&
       !first.children.length&&first.attributes.length===1&&label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&
       first.nextSibling?.nodeType===3&&(compactLootGaps.has(label)||/^\s*:\s*(?:\d+ âmes? \+ )?\d+ (?:po|pièces d['’]or)(?: \+ \d+ po\/tour(?: passé)?)?\.?\s*$/iu.test(first.nextSibling.data))&&
       range(label,first).slice(1,-1).every(n=>blank(n)||line(n)&&!n.attributes.length)&&
       range(label,first).some(line))return {none:true,last:first.previousSibling};
    let text='',last=label;
    while(last.nextSibling?.nodeType===3&&text.length<=30){last=last.nextSibling;text+=last.data;}
    if(!/^\s*:\s*(?:non|0|\/(?:\s*\/)+)\s*$/i.test(text)||last.nextSibling&&!line(last.nextSibling))return;
    const next=step(last);
    if(is(next,'li,ul,ol,dl,em,i')||star(next)||!combatDetail(label))return;
    return {none:true,last};
  }

  function repairAbilityTokens(root){
    const typo=n=>is(n,'li')&&n.attributes.length===1&&(
      /^(?:capacité_spéciame|capacitè_spéciale)$/.test(n.className)||
      n.attributes[0].value===''&&['"capacité_spéciale"','classécapacité_spéciale"'].includes(n.attributes[0].name));
    if(!Array.from(root.querySelectorAll('li:not(.capacité_spéciale)')).some(typo)||
       !archiveContext(root)||!newFormatAllowed(root)||!archiveProof(root))return;
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const head=legacyTriplet(hp);
      if(!head||!visibleMarker(head.name,root)||!visibleMarker(hp,root)||hp.closest('ul,ol,li'))continue;
      let label=step(head.last);
      const box=is(label,'div.sans_br')?label:null;
      if(box)label=box.firstElementChild;
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!combatDetail(label))continue;
      const list=step(label);
      let item=box&&is(list,'ul')&&!list.attributes.length?list.firstElementChild:list;
      while(line(item)&&box)item=item.nextElementSibling;
      const items=[];
      while(typo(item)&&items.length<20){
        const title=item.firstElementChild;
        if(!is(title,'em')||title.attributes.length||title.children.length||!title.textContent.trim()||
           !visibleMarker(title,root)||item.closest(untouched)||
           !(/^\s*:\s*\S/.test(title.nextSibling?.textContent||'')||/:\s*$/.test(title.textContent)&&/^\s*\S/.test(title.nextSibling?.textContent||''))||displayHidden(item)||unsafe([item])||
           item.querySelector('li,ul,ol,dl,code,pre,blockquote,q'))break;
        items.push(item);item=step(item);
      }
      for(const old of items){
        const li=root.ownerDocument.createElement('li');
        li.className='capacité_spéciale';
        saveRepair(root,()=>{old.append(...li.childNodes);li.replaceWith(old);resolvedAbilities.delete(li);});
        old.replaceWith(li);li.append(...old.childNodes);resolvedAbilities.set(li,'unknown');
      }
    }
  }

  function inlineDeck(label,first){
    const root=label.closest('.postbody');
    if(!exactTurn(root,'lamesAnciennes',true)||!line(first.nextSibling))return;
    const text=first.data.replace(/^\s*:\s*/,'').trim();
    const deck=/^Bushi améliorée \(\+\d+, [^()]{1,80}\)$/i.test(text);
    if(!deck&&!/^\d+% de dégâts aux alliés, puis \d+%\/tour$/i.test(text))return;
    const titles=deck?['deck front²','deck élémentaire','paralysie','bushi']:[];
    const spoilers=deck?2:0;
    titles.push('deck front combiné','and my axe !');
    const rows=[{text,unknown:true}];
    let last=first;
    for(const [i,title] of titles.entries()){
      const item=step(last),head=item?.firstElementChild;
      if(!is(item,'li')||item.attributes.length||!is(head,'em')||head.attributes.length||head.children.length||
         !visibleMarker(head,root)||!trim(head.textContent).startsWith(title)||unsafe([item])||
         item.querySelector('li,ul,ol,blockquote,code,pre,.vitalité,.dégâts,.vitesse')||
         item.querySelectorAll('dl.codebox.spoiler').length!==(i<spoilers?1:0))return;
      rows.push({native:item});last=item;
    }
    const next=step(last);
    if(next&&(!bareName(next)||stat(step(next))!=='vitalité'))return;
    for(const {native} of rows)if(native){
      resolvedAbilities.set(native,'unknown');
      saveRepair(root,()=>resolvedAbilities.delete(native));
    }
    return {label,last,rows};
  }
  function coloredLines({root,doc,text,clean,safeSkill,visible,lines,title,nameOK,field,isCap,makeName,oldAbilityTail}){
    function confirmedDuel(heading,duel,rows){
      const pair=rows.filter(r=>r.archiveHeading===heading);
      if(pair.length!==2||key(duel[1])===key(duel[2])||
         pair.some((r,i)=>r.nodes[0].parentNode!==heading.parentNode||key(r.name.textContent)!==key(duel[i+1])))return false;
      return range(pair[0].nodes.at(-1),pair[1].nodes[0]).some(n=>
        opposition(n)&&visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    }
    function plainColored(row,value){
      return value?.typed&&is(value.source,'font[color]')&&value.source.attributes.length===1&&
        !value.source.children.length&&integer(value.val.textContent)!==null&&
        row.nodes.length===2&&row.nodes[0].nodeType===3&&row.nodes[1]===value.source;
    }
    function wrappedDuel(seq){
      if(!exactTurn(root,'duelEnveloppe')||!newFormatAllowed(root))return;
      const [first,initiative,...rows]=seq.filter(r=>r.nodes.length);
      const heading=title(first);
      if(!is(heading,'div[align="center"]')||heading.attributes.length!==1||heading.children.length)return;
      const names=archiveMarkers.duelNames(first.text);
      if(!names||!initiative||key(names[1])===key(names[2])||key(initiative.text)!==key(names[1]+' commence le combat'))return;
      const envelope=r=>{
        const n=r.nodes[0];
        return r.nodes.length===1&&is(n,'span[style]')&&n.attributes.length===1&&visible(n)&&clean(n)&&
          /^font-size:\s*11px;\s*line-height:\s*normal;?$/i.test(n.getAttribute('style'));
      };
      if(!envelope(initiative)||initiative.nodes[0].children.length||!rows.every(envelope))return;
      const split=rows.findIndex(r=>/^versus$/i.test(r.text));
      if(split<3||rows[split].nodes[0].children.length)return;
      function side(group,expected){
        if(group.length<3||group.length>27)return;
        const content=group.map(r=>({...r,nodes:Array.from(r.nodes[0].childNodes)}));
        const values=['vitalité','vitesse','dégâts'].map((kind,i)=>field(content[i],kind));
        if(!values.every((v,i)=>plainColored(content[i],v)))return;
        const [health,...fields]=values,actor=makeName(health);
        if(key(actor.name.textContent)!==key(expected))return;
        const skills=content.slice(3);
        const intro=skills[0];
        const dice=intro?.nodes.length===1&&intro.nodes[0].nodeType===3&&
          /^capacités spéciales\s*\?\s*utilise le dé [\p{L}][\p{L}’' -]{0,54}\.?$/iu.test(intro.text);
        if(dice){
          intro.text=intro.text.replace('?',':');
          intro.nodes=[doc.createTextNode(intro.text)];
        }
        if(skills.length&&(!isCap(intro)||skills.some((r,i)=>{
          if(!i&&dice)return false;
          if(!i&&(r.nodes[0].nodeType!==3||!/^\s*[^:]+:\s*$/.test(r.nodes[0].data)))return true;
          const label=r.nodes[i?0:1],desc=label?.nextSibling;
          if(!is(label,'i,em')||label.attributes.length||label.children.length||
             !/^[^:]{1,100}:\s*$/.test(label.textContent)||desc?.nodeType!==3||
             !desc.data.trim()||desc.nextSibling)return true;
          return /^\s*(?:vitalit[ée]|pv|vites?se|d[ée]g[âa]ts?|aura|absorption|soins?)\s*:\s*$/i.test(label.textContent)&&
            /^\s*[-+−]?\s*\d/.test(desc.data);
        })))return;
        const tail=oldAbilityTail(skills,0,null);
        if(tail.partial||skills.length&&tail.last!==skills.at(-1).nodes.at(-1))return;
        const nodes=range(group[0].nodes[0],group.at(-1).nodes[0]);
        if(!nodes.length||unsafe(nodes))return;
        return {...actor,health,fields,nodes,parents:[],none:tail.none,list:tail.list,label:tail.label,
          archiveHeading:heading,legacyWitness:true};
      }
      const pair=[side(rows.slice(0,split),names[1]),side(rows.slice(split+1),names[2])];
      if(pair.every(Boolean))return pair;
    }
    const crossedGroup=r=>{
      const shell=r.nodes.length===1&&r.nodes[0];
      return is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&
        is(shell.firstChild,strike)&&!shell.firstChild.attributes.length?shell.firstChild:null;
    };
    function archiveLines(block){
      const raw=lines(block),result=[];
      for(let i=0;i<raw.length;i++){
        const row=raw[i],n=row.nodes.length===1&&row.nodes[0];
        const [prose,banner]=row.nodes;
        if(row.nodes.length===2&&prose.nodeType===3&&/[.!?]\s*$/.test(prose.data)&&clean(prose)&&
           is(banner,'font[color]')&&!banner.children.length&&banner.attributes.length===1&&
           /^combat\s*:\s*[^/:]{1,80}\s*\/\s*[^/:]{1,80}$/i.test(banner.textContent.trim())&&
           raw[i+1]?.nodes.length===1&&is(raw[i+1].nodes[0],'div[align="center"]')&&
           visibleMarker(raw[i+1].nodes[0],root)&&/^l['’]équipe [a-z] commence le combat\.?$/i.test(raw[i+1].text)){
          result.push({block,nodes:[prose],text:prose.data.trim()},{block,nodes:[banner],text:banner.textContent.trim()});
          continue;
        }
        if(is(n,'font[color]')&&n.attributes.length===1&&/^(?:grey|gray)$/i.test(n.getAttribute('color'))&&
           visible(n)&&is(n.firstChild,'strong')&&n.querySelector('br')){
          const sub=lines(n),gap={block:n,nodes:[],text:''};
          if(sub.length>=3&&/:\s*(?:d\])?morte?\b/i.test(sub[0].text)&&
             /^vitesse\s*:/i.test(sub[1].text)&&/^dégâts?\s*:/i.test(sub[2].text)){
            result.push(gap,...sub,gap);continue;
          }
        }
        const next=raw[i+1];
        if(n?.nodeType===3&&/^.{1,76}\(corps? réceptacle\s*:\s*[^()]{1,75}\)$/i.test(row.text)&&
           next?.nodes.length===1&&(is(next.nodes[0],'font[color]')||next.nodes[0].nodeType===3&&ko(next.text))&&
           /^vitesse\s*:/i.test(raw[i+2]?.text)&&/^dégâts?\s*:/i.test(raw[i+3]?.text)){
          result.push({block,nodes:[n,doc.createTextNode(' : '),...next.nodes],text:row.text+' : '+next.text});
          i++;continue;
        }
        result.push(row);
      }
      return result;
    }
    function duelSides(seq){
      const first=seq[0],heading=title(first);
      if(!is(heading,'div[align="center"]')||!/^début du combat\s/i.test(first.text)||!newFormatAllowed(root))return seq;
      const role=/^([ée]quipe [AB]|ennemi)\s*:\s*(.+)$/i;
      if(seq.filter(row=>role.test(row.text)).length!==2)return seq;
      const sides=seq.map((row,i)=>{
        const n=row.nodes[0],label=role.exec(row.text);
        if(!label||!is(n,'u')||n.attributes.length||n.children.length||!visibleMarker(n,root)||
           !row.nodes.slice(1).every(t=>t.nodeType===3&&!t.data.trim())||!nameOK(label[2]))return;
        const gap=seq[i+1],health=seq[i+2],amount=health?.nodes[0];
        if(!gap||gap.nodes.length||health?.nodes.length!==1||!is(amount,'font[color]')||
           !archiveMarkers.hasColor('vitalité',amount.getAttribute('color').toLowerCase())||!clean(amount)||
           integer(health.text)===null||!field(seq[i+3],'vitesse')?.typed||!field(seq[i+4],'dégâts')?.typed)return;
        return {i,n,label,health,amount};
      }).filter(Boolean);
      if(sides.length!==2||!/[aA]$/.test(sides[0].label[1])||/[aA]$/.test(sides[1].label[1]))return seq;
      const [a,b]=sides.map(s=>key(s.label[2]));
      const children=Array.from(heading.childNodes),end=children.findIndex(line);
      const names=key(text(end<0?children:children.slice(0,end)));
      if(a===b||names!=='début du combat '+a+' vs '+b)return seq;
      const amended=seq.slice();
      for(const {i,n,label,health,amount} of sides.reverse()){
        const prefix=doc.createTextNode(label[2]+' : ');
        const row={...health,nodes:[prefix,amount],text:prefix.data+health.text,start:n,side:doc.createTextNode(label[1])};
        const tail=amended[i+5];
        if(tail&&isCap(tail)&&is(tail.nodes[0],'u')&&trim(tail.nodes[0].textContent)==='capacités spéciales'&&
           !tail.nodes[0].attributes.length&&!tail.nodes[0].children.length&&tail.nodes.every(safeSkill))
          amended[i+5]={...tail,sideLabel:true};
        amended.splice(i,3,row);
      }
      return amended;
    }
    function archiveHealth(row){
      const ordinary=field(row,'vitalité');
      if(ordinary)return row.start?{...ordinary,start:row.start}:ordinary;
      const [first,sep,n]=row.nodes;
      if(row.nodes.length===2&&is(first,'strong')&&!first.attributes.length&&!first.children.length&&
         /^tourelle \p{L}[\p{L}’' -]{0,69}$/iu.test(first.textContent.trim())&&sep.nodeType===3&&
         /^\s*:\s*hors[- ]service\s*$/i.test(sep.data)&&row.nodes.every(n=>clean(n))&&
         exactTurn(root,'tourellesArretees')&&newFormatAllowed(root)){
        const val=doc.createElement('strong');
        val.className='vitalité';val.textContent=sep.data.slice(sep.data.indexOf(':')+1).trim();
        return {kind:'vitalité',val,after:[],lead:[first],prefix:first.textContent+' :',typed:false,offline:true};
      }
      if(row.nodes.length===3&&first.nodeType===3&&/^\s*\[color:[0-9a-f]{4,8}=gr[ae]y\s*$/i.test(first.data)&&
         is(sep,'strong')&&n.nodeType===3&&/^\s*:\s*morte?\s*$/i.test(n.data)){
        const hp=field({...row,nodes:[sep,n],text:text([sep,n]).trim()},'vitalité');
        if(hp)return {...hp,start:sep};
      }
      if(row.nodes.length!==3||!is(first,'strong')||sep?.nodeType!==3||!is(n,'font[color]')||
         n.children.length||n.attributes.length!==1||!archiveMarkers.hasColor('dégâts',n.getAttribute('color').toLowerCase())||
         !row.nodes.every(v=>clean(v)))return;
      const damaged=/^\s*:\s*$/.test(sep.data)&&/^d\]MORTE?$/i.test(n.textContent.trim());
      const explanation=/^\s*:\s*morte?\s*$/i.test(sep.data)&&
        /^[\p{L}’' -]{1,60} succombe de ses blessures\b.{0,90}$/iu.test(n.textContent.trim());
      if(!damaged&&!explanation)return;
      const nodes=damaged?[first,sep,doc.createTextNode(n.textContent.trim().slice(2))]:[first,sep];
      const hp=field({...row,nodes,text:text(nodes).trim()},'vitalité');
      if(!hp)return;
      if(damaged){hp.val.textContent=n.textContent;hp.death=true}
      else hp.after=[doc.createTextNode(' '),archiveCopy(n)];
      return hp;
    }
    function numberedAlly(hp,speed,damage,seq,i){
      if(hp.source||!speed.mismatch||!damage.typed||!/^\d+$/.test(hp.val.textContent)||
         !/^\d+$/.test(speed.val.textContent)||!/^\d+$/.test(damage.val.textContent))return false;
      const series=h=>/^([\p{L}’' -]{2,64}) ([A-Z]|\d{1,2})\s*:\s*$/u.exec(h.prefix);
      const group=series(hp);if(!group)return false;
      for(let j=i+3;j<seq.length&&j<=i+40;j++){
        const row=seq[j];
        if(title(row)||row.nodes.some(n=>is(n,'hr')||opposition(n))||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        if(!row.text.startsWith(group[1]+' '))continue;
        const peer=field(row,'vitalité'),id=peer&&series(peer);
        if(!id||group[1]!==id[1]||group[2]===id[2])continue;
        const fast=field(seq[j+1],'vitesse'),hit=field(seq[j+2],'dégâts');
        if(fast?.typed&&hit?.typed&&fast.val.textContent===speed.val.textContent&&hit.val.textContent===damage.val.textContent)return true;
      }
      return false;
    }
    return {confirmedDuel,wrappedDuel,plainColored,crossedGroup,archiveLines,duelSides,archiveHealth,numberedAlly};
  }
  function freeArenaSpoiler(root){
    const boxes=root.querySelectorAll('li.capacité_spéciale > dl.codebox.spoiler:first-child');
    if(!boxes.length||publishedBefore2024(root)||!newFormatAllowed(root)||!archiveContext(root))return;
    const crossedHead=shell=>{
      const bar=shell?.firstChild;
      if(!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         !is(bar,'strike')||bar.attributes.length||bar.childNodes.length!==3||
         !bareName(bar.firstChild)||bar.firstChild.children.length||!abilityText(bar.firstChild.nextSibling,/^:$/)||
         !is(bar.lastChild,'strong.vitalité')||bar.lastChild.children.length)return;
      return bar.lastChild;
    };
    for(const box of boxes){
      const item=box.parentElement,frame=item.parentElement,heading=step(item,'previousSibling'),effect=step(item);
      if(!is(frame,'div')||frame.parentElement!==root||!active(frame)||frame.closest('.notice,.titre,.titre2')||
         !abilityHeading(heading)||!visibleMarker(heading,root)||!is(effect,liSelector)||displayHidden(effect)||
         item.firstChild!==box||item.attributes.length!==1||!line(box.nextSibling)||concealed(box,root)||
         !is(box.firstElementChild,'dt')||!box.querySelector(':scope > dd > .spoiler_content')||
         rawOpening.test(item.textContent)||unsafe([item]))continue;
      const owner=Array.from(frame.children).map(crossedHead).find(hp=>hp&&ko(hp.textContent)&&
        step(legacyTriplet(hp,true)?.last)===heading);
      const shell=step(box),ally=crossedHead(shell);
      if(!owner||!ally||!is(ally.previousElementSibling,'strong.invocation')||
         !/^dé[-‐‑ ]?invoqué(?:e)?$/i.test(ally.textContent.trim()))continue;
      const tail=range(box.nextSibling,item.lastChild);
      if(tail.some(n=>n.nodeType===1&&(!is(n,'br,span,strong,div.combat-séparation,em')||
         n.matches(untouched)||n.querySelector(untouched)||concealed(n,root)||!readableChildren(n))))continue;
      const divider=item.querySelector('div.combat-séparation'),before=divider?.previousSibling;
      if(!divider||divider.parentElement!==item||divider.attributes.length!==1||divider.children.length||
         !versus(divider.textContent)||!line(before?.nodeType===8?before.previousSibling:before))continue;
      let team=step(divider);
      if(abilityText(team,/^[^<>:\n]{1,180}$/)&&line(team.previousSibling)&&line(team.nextSibling))team=step(team);
      const speed=step(team),next=step(speed),crossed=crossedHead(next),foe=crossed||step(next);
      if(!is(team,'em')||team.attributes.length||team.children.length||!/^vitesse (?:de |des |du |d['’])/i.test(team.textContent.trim())||
         !is(speed,'strong.vitesse')||speed.children.length||
         !abilityText(team.nextSibling,/^:$/)||team.nextSibling.nextSibling!==speed||!line(next?.previousSibling)||
         !is(foe,'strong.vitalité')||foe.children.length||!bareName(foe.previousElementSibling)||
         !(crossed?ko(foe.textContent):foe.previousElementSibling===next&&integer(foe.textContent)>0))continue;
      const teamKO=integer(speed.textContent)===null;
      if(teamKO&&(!crossed||speed.textContent.trim()!=='K.O'||foe.textContent.trim()!=='K.O'))continue;
      const undo=()=>item.append(...tail);
      let valid=false;
      try{
        item.after(...tail);
        const [carrier,helper,rival]=[owner,ally,foe].map(hp=>parse(hp,root));
        valid=[carrier,helper,rival].every(c=>c&&!c.partial&&c.fields.length===2&&
          c.fields.every(f=>integer(f.val.textContent)!==null))&&carrier.out&&carrier.last===item&&
          !helper.out&&helper.nodes[0]===shell&&step(helper.last)===divider&&
          (!teamKO||rival.out)&&rival.nodes[0]===next&&abilityHeading(rival.label)&&step(rival.label)===effect&&rival.nodes.includes(effect);
        if(valid)saveRepair(root,undo);
      }finally{if(!valid)undo()}
    }
  }

  function secondFallenActor(root,bar,separators){
    const em=bar.lastChild,shell=bar.parentElement;
    if(!is(em,'em')||em.attributes.length||!line(em.firstChild)||!is(shell,'span')||
       shell.attributes.length||shell.childNodes.length!==1||!is(bar,'strike')||
       !newFormatAllowed(bar)||!archiveContext(root)||publishedBefore2024(root)||
       rawOpening.test(bar.textContent)||concealed(em,root)||bar.querySelector(untouched+',[hidden],[inert],[aria-hidden]'))return;
    for(const span of bar.querySelectorAll('[style]')){
      if(!is(span,'span')||span.attributes.length!==1||!is(span.parentElement,liSelector)||
         !/^font-size:\s*13px;\s*line-height:\s*normal;?$/i.test(span.getAttribute('style').trim())||concealed(span,root))return;
    }
    const parent=shell.parentElement;
    const outer=is(parent,'em')&&!parent.attributes.length&&line(shell.previousSibling)&&is(step(shell,'previousSibling'),'ul')?parent:shell;
    const frame=outer.parentElement;
    if(frame.parentElement!==root||!separators.some(n=>n.parentElement===frame&&versus(n.textContent)&&
       visibleMarker(n,root)&&range(n,outer).length&&Array.from(frame.querySelectorAll(vital)).some(hp=>
         hp.parentElement===frame&&legacyTriplet(hp)&&range(hp,n).length)))return;
    function invocationEnd(name,hp){
      if(!is(name,'strong.invocation')||name.children.length||!abilityText(name.nextSibling,/^:$/)||
         name.nextSibling.nextSibling!==hp)return;
      let last=hp;
      for(const kind of ['vitesse','dégâts']){
        const label=last.nextSibling?.nextSibling,value=label?.nextSibling;
        if(!line(last.nextSibling)||!is(label,'span.bestiaire-champ')||label.children.length||
           trim(label.textContent)!==kind&&!(kind==='dégâts'&&key(label.textContent)==='dégât:')||
           !is(value,'strong')||stat(value)!==kind||value.children.length||!/^\d+(?:\(\d+☼\))?$/.test(value.textContent.trim()))return;
        last=value;
      }
      return last;
    }
    function complete(first,end){
      let name=first;
      while(neutralBreak(name))name=name.nextSibling;
      const hp=step(name);
      if(!bareName(name)||!is(hp,'strong.vitalité')||hp.children.length||hp.textContent.trim()!=='0')return false;
      const row=legacyTriplet(hp,true);
      const last=row?.name===name?row.last:!end&&invocationEnd(name,hp);
      if(!last)return false;
      const heading=step(last),list=abilityHeading(heading)?step(heading):heading;
      if(!is(list,'ul')||list.attributes.length||!list.querySelector(liSelector)||step(list)!==end||
         list.querySelector('ul,ol,li li,.vitalité,.bestiaire-champ,.combat-séparation,.bestiaire-séparation'))return false;
      const item=n=>is(n,liSelector)&&n.textContent.trim();
      const entry=n=>neutralBreak(n)||item(n);
      return Array.from(list.childNodes).every(n=>entry(n)||is(n,'em')&&!n.attributes.length&&
        Array.from(n.children).filter(item).length>=2&&Array.from(n.childNodes).every(entry));
    }
    if(complete(bar.firstChild,em)&&complete(em.firstChild,null))return em;
  }

  function repairPackLists(root){
    const first=root.querySelector('li.capacité.spéciale');
    if(!first||publishedBefore2024(root)||!newFormatAllowed(first)||!archiveContext(root))return;
    const frame=first.parentElement,owner=step(first,'previousSibling');
    if(!is(frame,'div')||frame.parentElement!==root||frame.attributes.length||
       !is(owner,'li.capacité_spéciale')||owner.attributes.length!==1||owner.className!=='capacité_spéciale'||
       unsafe([owner])||owner.querySelector(untouched+','+strike)||
       displayHidden(owner)||rawOpening.test(frame.textContent))return;
    const title=frame.querySelector('.titre'),sep=owner.querySelector('div.bestiaire-séparation');
    if(!visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||title.parentElement!==frame||!/\bcontre alpha t\d+$/.test(key(title.textContent))||
       !sep||sep.parentElement!==owner||sep.children.length||sep.attributes.length!==1||
       !versus(sep.textContent)||frame.querySelectorAll('.bestiaire-séparation').length!==1)return;
    const label=step(sep),speed=step(label),alpha=step(speed);
    if(!is(label,'em')||label.attributes.length||label.children.length||key(label.textContent)!=="vitesse de l'équipe"||
       !is(speed,'strong.vitesse')||speed.attributes.length!==1||speed.children.length||
       integer(speed.textContent)===null||!is(alpha,'strong.thérianthrope')||key(alpha.textContent)!=='alpha')return;
    const names=new Set(),effects=[],loot=[];
    function fighter(name){
      if(!is(name,'strong.thérianthrope')||names.has(key(name.textContent)))return false;
      const triplet=legacyTriplet(step(name));
      if(triplet?.name!==name||!is(triplet.last,'strong.dégâts')||step(triplet.last))return false;
      for(const node of range(name,name.parentNode.lastChild)){
        if(neutralBreak(node)||node.nodeType===3&&/^\s*:\s*$/.test(node.data))continue;
        if(!is(node,'strong,span.bestiaire-champ')||node.children.length||node.attributes.length!==1||
           node!==name&&!is(node,'span.bestiaire-champ')&&integer(node.textContent)===null)return false;
      }
      names.add(key(name.textContent));
      return true;
    }
    if(!fighter(alpha))return;
    let item=first;
    for(let index=0;index<9;index++){
      const count=index<2?4:1;
      for(let i=0;i<=count;i++){
        if(!is(item,'li')||item.className!=='capacité spéciale'||item.attributes.length!==1||
           !visibleMarker(item,root)||unsafe([item]))return;
        const [heading,text,...rest]=item.childNodes;
        if(!is(heading,'em')||heading.attributes.length||heading.children.length||!heading.textContent.trim()||
           text?.nodeType!==3||!/^\s*:\s*\S/.test(text.data))return;
        const isLoot=trim(heading.textContent)==='butin';
        if(isLoot!==(i===count))return;
        if(!isLoot){
          if(rest.length!==1||!line(rest[0])||!neutralBreak(rest[0])||/\bbutin\s*:/i.test(text.data))return;
          effects.push(item);
        }else if(index<8){
          if(!neutralBreak(rest[0])||!neutralBreak(rest[1])||!fighter(rest[2]))return;
          loot.push(item);
        }else if(rest.length)return;
        item=item.nextSibling;
        while(neutralBreak(item))item=item.nextSibling;
      }
    }
    if(item)return;
    rememberChildren(root,frame,...loot);
    for(const li of loot)li.after(...Array.from(li.childNodes).slice(2));
    for(const li of effects){
      saveRepair(root,()=>{li.className='capacité spéciale';li.removeAttribute('data-fdc-legacy-state')});
      li.className='capacité_spéciale';
      if(legacyStateFlags(li.textContent).unknown)li.dataset.fdcLegacyState='unknown';
    }
  }

  function repairLists(root){
    const protectedBlock='[hidden],[inert],blockquote,q,.spoiler,.spoiler_content,.quote,.signature_div,.post-signature,.notice,code,pre,.titre,.titre2,.titrerace,.bestiaire-fiche,.bestiaire-séparation';
    const skipBreak=n=>line(n)&&!n.attributes.length;
    const gaps=n=>{
      while(skipBreak(n.previousSibling))n=n.previousSibling;
      return n;
    };
    for(const item of root.querySelectorAll(liSelector+',ul')){
      const list=is(item,'ul');
      if(!item.querySelector(vital)||!active(item.parentElement)||item.parentElement.closest('ul,ol,li')||
         !is(item.parentElement,'div,span,strike,s,del')||
         item.closest(protectedBlock)||item.querySelector(protectedBlock)||unsafe([item])||
         /[<>]/.test(item.className))continue;
      const split=Array.from(item.children).find(n=>is(n,'div.combat-séparation,div[align="center"]')&&
        versus(n.textContent)&&!n.children.length&&n.attributes.length===1);
      if(list&&!split)continue;
      const prior=step(item,'previousSibling'),loot=/^butin\s*:/i.test(item.textContent.trim());
      if(!list&&!is(item.firstElementChild,'em,strike,s,del')&&!loot)continue;
      if(!is(prior,liSelector)&&!(is(prior,header)&&/^capacités? spéciales?$/.test(trim(prior.textContent)))&&
         !(loot&&is(prior,strike)))continue;
      const heads=Array.from(item.querySelectorAll(vital));
      if(heads.length>2||heads.some(v=>!bareName(v.previousElementSibling)||step(v.previousElementSibling)!==v||
         v.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(v.previousSibling.data)))continue;
      const name=heads[0].previousElementSibling;
      let first=name;
      while(first.parentNode!==item)first=first.parentNode;
      if(split){
        const speed=step(step(split));
        if(heads.length!==1||!is(speed,fast)||!integer(speed.textContent)||step(speed)!==first||
           !/^vitesse\s+/i.test(step(split).textContent.trim())||
           !is(item.lastChild?.previousSibling,header)||item.lastChild?.nodeType!==3||!/^\s*:\s*\S/.test(item.lastChild.data)||
           !is(item.lastElementChild,header)||trim(item.lastElementChild.textContent)!=='butin')continue;
        first=split;
      }else if(!is(step(item),liSelector))continue;
      const weapon=first===item.firstChild&&is(first,strike)&&!first.attributes.length&&
        name.parentElement===first&&is(first.firstChild,'em')&&line(name.previousSibling)&&
        ko(effective(heads[0]))&&first.querySelectorAll(vital).length===1;
      let begin=weapon?first.nextSibling:gaps(first);
      let embeddedTeam=false;
      if(!weapon&&!split&&!list){
        const speed=step(begin,'previousSibling');
        const label=is(speed,fast)&&step(speed,'previousSibling');
        if(is(label,'em,i')&&official.test(trim(label.textContent))&&integer(speed.textContent)!==null&&
           speed.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(speed.previousSibling.data)&&
           line(label.previousSibling)&&label.parentElement===item){
          begin=gaps(label);embeddedTeam=true;
        }
      }
      if(!line(begin)||!begin.previousSibling)continue;
      const tail=range(begin,item.lastChild);
      if(tail.some(n=>n.nodeType===1&&n!==split&&!is(n,'br,span,strong,em,font,ul')||
        n.nodeType===3&&!blank(n)&&!(split&&(n===item.lastChild||n===step(split)))))continue;
      if(!split){
        const fields=Array.from(item.querySelectorAll(header)),last=fields.at(-1);
        if(!last||!/^capacités? spéciales?$/.test(trim(last.textContent))||step(last))continue;
      }
      const damage=item.querySelectorAll('strong.dégâts,span.dégâts');
      if(damage.length!==heads.length||item.querySelectorAll(fast).length!==heads.length+(split||embeddedTeam?1:0))return false;
      if(weapon){
        const parts=range(name,first.lastChild);
        const outer=root.ownerDocument.createElement('span'),inner=root.ownerDocument.createElement('strike');
        saveRepair(root,()=>{first.append(...parts);outer.remove()});
        inner.append(...parts);outer.append(inner);
        tail.unshift(outer);
      }
      const original=weapon?tail.slice(1):tail;
      saveRepair(root,()=>item.append(...original));
      item.after(...tail);
      if(list&&decorate(split,'data-fdc-versus'))compactEdges(split);
    }
  }

  function freeListedTeam(root){
    const sep=root.querySelector('ul > div.bestiaire-séparation');
    if(!sep||publishedBefore2024(root)||!visibleMarker(sep,root))return;
    const list=sep.parentElement,label=step(list,'previousSibling'),damage=step(label,'previousSibling');
    if(list.attributes.length||list.parentElement.closest('li,ul,ol,.notice,.titre,.titre2,.titrerace,'+strike)||
       !active(list)||unsafe([list])||!abilityHeading(label)||
       !visibleMarker(label,root)||!is(damage,'strong.dégâts'))return;
    if(sep.className!=='bestiaire-séparation'||sep.attributes.length!==1||sep.childNodes.length||
       !line(sep.previousSibling)||step(list)||list.querySelector('ul,ol,li li,[hidden],[inert],[aria-hidden],[style],'+untouched))return;
    const before=range(list.firstChild,sep).slice(0,-1),last=step(sep,'previousSibling');
    if(!is(last,liSelector)||actorExample(before)||!before.every(n=>neutralBreak(n)||is(n,liSelector)&&
       n.attributes.length===1&&n.textContent.trim()&&!n.querySelector('.bestiaire-champ,.vitalité,.titre,.combat-séparation')))return;
    let owner=damage.previousElementSibling;
    while(owner&&!is(owner,vital))owner=owner.previousElementSibling;
    if(legacyTriplet(owner)?.last!==damage)return;
    const team=step(sep);
    if(!is(team,'em,i')||team.attributes.length||team.children.length||!line(team.previousSibling))return;
    const total=team.textContent.trim().match(plainTeam);
    if(!total||!official.test(trim(total[1]))||integer(total[2])===null)return;
    const complete=card=>card&&!card.partial&&[card.health,...card.fields].every(f=>
      !f.val.children.length&&integer(f.val.textContent)!==null);
    const heads=list.querySelectorAll(vital);
    let next=step(team);
    for(const hp of heads){
      const row=legacyTriplet(hp,true),card=row&&parse(hp,root);
      if(!complete(card)||card.nodes[0]!==next||!line(next.previousSibling))return;
      const heading=step(card.crossed?next:row.last),none=step(heading);
      if(!abilityHeading(heading)||!visibleMarker(heading,root)||none?.nodeType!==3||!marker(none.data))return;
      next=step(none);
    }
    if(!heads.length||next)return;
    const tail=range(last.nextSibling,list.lastChild),undo=()=>list.append(...tail);
    let valid=false;
    try{
      list.after(...tail);
      const card=parse(owner,root);
      valid=card?.list===list&&complete(card);
      if(valid)saveRepair(root,undo);
    }finally{if(!valid)undo()}
  }
  function enclosedDeck(root,head,label){
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!exactTurn(root,'paquetsAnciens',true)||
       !combatDetail(label)||!is(head.name,'strong')||head.name.children.length)return;
    const list=step(label),owner=key(head.name.textContent);
    if(!is(list,'ul')||list.attributes.length||unsafe([list])||concealed(list,root,true)||
       list.parentElement!==head.name.parentElement||Array.from(list.childNodes).some(n=>!is(n,'li')&&!line(n)&&!blank(n)))return;
    const next=step(list),companion='hélène (compagnon de thauthaudarmafur)';
    let expected,boxes;
    if(owner==='thauthaudarmafur'||owner===companion){
      const leader=owner==='thauthaudarmafur';
      if(!is(next,'strong.bestiaire-champ')||stat(step(next))!=='vitalité'||!visibleMarker(next,root)||
         key(next.textContent)!==(leader?'sournoiserie a (thauthau)':'sournoiserie a (hélène)'))return;
      expected=leader?['deck front²','deck élémentaire',"boussole d'exploration",'fourberie pirate','attaque élémentaire','hurlement']:
        ['deck front²','deck élémentaire','paralysie',"boussole d'exploration",'fourberie pirate','hurlement'];
      boxes=[0,1];
    }else if(owner==='azriel'||owner==='arlequine maudite'){
      const player=owner==='azriel';
      if(!is(next,'u')||!visibleMarker(next,root)||trim(next.textContent)!==(player?"invocations d'azriel":"invocations de l'arliquine maudite"))return;
      expected=player?['tarot toro',"deck d'invocation"]:['abyssal','télépathie','arlequin maudit',"deck d'invocations",'tarot du soleil levant','piège'];
      boxes=player?[0,1]:[2,3,4];
    }else return;
    const items=Array.from(list.children).filter(n=>is(n,'li'));
    if(items.length!==expected.length)return;
    for(const [i,item] of items.entries()){
      if(item.attributes.length||concealed(item,root,true)||!oldTitle(item.firstChild)||trim(item.firstChild.textContent)!==expected[i]||
         Array.from(item.children).some(n=>!line(n)&&!oldTitle(n)&&!is(n,'dl.codebox.spoiler'))||
         item.querySelectorAll(':scope > dl.codebox.spoiler').length!==Number(boxes.includes(i)))return;
    }
    const rows=items.map(source=>{
      const original=Array.from(source.childNodes);
      return {source,original,parts:original,unknown:true};
    });
    return {label,last:list,rows};
  }
  function pairedPowers(seq,index,rowEnd,{safeSkill,title,capLabel,archiveHealth}){
    const first=seq[index],bonus=/^\s*bonus\s*:\s*/i,malus=/^\s*malus\s*:\s*/i;
    if(index<3||!bonus.test(first?.text)||!newFormatAllowed(first.block))return;
    const special=/^\s*capacités? spéciales?\s*:\s*/i;
    const fraction=/^(\d{1,2})\s*\/\s*(\d{1,2})\s*[-–—]\s*(?=\p{Lu})/u;
    const stop=row=>title(row)||archiveHealth(row)||
      /^(?:butins?\s*:|[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$)/i.test(row.text);
    let end=index+1;
    for(;end<seq.length&&end-index<=24;end++){
      const row=seq[end];
      if(malus.test(row.text))break;
      if(!row.nodes.length&&fraction.test(seq[end+1]?.text))continue;
      if(!row.text||bonus.test(row.text)||special.test(row.text)||stop(row))return;
    }
    if(end-index>24||!malus.test(seq[end]?.text))return;
    const partial={last:rowEnd,none:true,partial:true};
    const rows=[],opaque=[];
    const inline=n=>safeSkill(n)&&(n.nodeType===3||!n.children.length&&(
      is(n,'i,em,b,strong')&&!n.attributes.length||is(n,'font[color]')&&n.attributes.length===1));
    const modifier=text=>/^x\d{1,2}\s+[\p{L}’' -]{2,60}$/iu.test(text)||
      /^[+−-]\d{1,3}\s*% de dégâts dans [\p{L}’' -]{2,60}$/iu.test(text)||
      /^attaque x\d{1,2} \([\p{L}’' -]{2,60}\), [\p{L}’' -]{2,60}\s*:\s*\S.{1,800}$/iu.test(text);
    let number,total;
    function read(row,heading){
      const head=row.nodes[0];
      if(row.text.length>1800||!row.nodes.every(inline)||
         heading&&(head?.nodeType!==3||!heading.test(head.data)))return false;
      const text=heading?row.text.replace(heading,''):row.text;
      if(!text||text==='/')return heading&&row.nodes.length===1;
      const part=fraction.exec(text);
      if(part){
        const n=Number(part[1]),size=Number(part[2]);
        if(!n||n>size||number&&(n!==number+1||size!==total)||heading&&heading!==bonus||!number&&!heading)return false;
        number=n;total=size;
      }else if(!heading&&number)return false;
      const effect=part?text.slice(part[0].length):text;
      if(/^(?:(?:tour|t)\s*\d+|condition|effet|durée|coût|exemple|description|note|butin|rappel|bonus|malus)s?\s*:/i.test(effect))return false;
      const terrain=heading===bonus&&/^\+[1-9]\d?\s*% stats$/i.test(text)||
        heading===malus&&/^En cas de combat, la vitalité des combattants baisse de [1-9]\d?\s*%, que le combat soit un combat membre contre membre ou membre contre ennemi\.$/i.test(text);
      const flags=oldBonusEntry(effect)||(terrain||(!heading||heading===bonus)&&modifier(text))&&legacyStateFlags(text);
      if(!flags||flags.note)return false;
      const parts=row.nodes.map(archiveCopy);
      if(heading&&heading!==malus)parts[0].data=parts[0].data.replace(heading,'');
      rows.push({...flags,parts});
      return true;
    }
    if(!read(first,bonus))return partial;
    for(let j=index+1;j<end;j++){
      const row=seq[j],box=row.nodes.length===1&&row.nodes[0];
      if(!row.nodes.length){
        if(!number)return partial;
        continue;
      }
      if(j===index+1&&first.text.replace(bonus,'')===''&&roundSpoiler(box)&&
         is(box.firstElementChild,'dt.spoiler_title')&&!displayHidden(box.firstElementChild)&&
         readableChildren(box.firstElementChild)&&
         /^(?:les |liste des )?partitions\s*:?$/i.test(box.firstElementChild.textContent.trim())){
        opaque.push(box);continue;
      }
      if(!read(row))return partial;
    }
    if(!read(seq[end],malus))return partial;
    if(special.test(seq[end+1]?.text)){
      end++;
      if(!read(seq[end],special))return partial;
    }
    const after=seq[end+1];
    if(after?.nodes.length&&!stop(after))return partial;
    return {last:seq[end].nodes.at(-1),rows,none:!rows.length,label:capLabel(),opaque,interstitial:opaque};
  }
  function coloredPowers(context){
    const {safeSkill,title,capLabel,archiveHealth}=context;
    function diePowers(seq,index,rowEnd){
      if(!/^utilise le dé [\p{L}’' -]{1,60}\.?$/iu.test(seq[index]?.text))return;
      const rows=[];
      let last;
      for(let j=index;j<seq.length;j++){
        const row=seq[j];
        if(!row.text||title(row)||archiveHealth(row)||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        const nodes=row.nodes.filter(n=>n.nodeType!==3||n.data.trim());
        const item=nodes[0];
        if(!is(item,'i,em')||nodes.length!==1||item.attributes.length||!row.nodes.every(safeSkill)||
           !Array.from(item.querySelectorAll('*')).every(n=>is(n,'span')&&!n.className)||rows.length>=24)
          return rows.length?{last:rowEnd,none:true,partial:true}:undefined;
        const entry=j===index?{note:true}:legacyTextEntry(row.text);
        if(!entry||entry.empty)return {last:rowEnd,none:true,partial:true};
        const {text:ignored,...flags}=entry;
        rows.push({...flags,parts:[archiveCopy(item)]});last=row.nodes.at(-1);
      }
      if(rows.length>1)return {last,none:false,label:capLabel(),rows};
    }
    function groupedBonus(row){
      if(row?.nodes.length!==2)return;
      const [heading,box]=row.nodes;
      if(heading.nodeType!==3||!/^\s*bonus\s*:\s*$/i.test(heading.data)||!is(box,'i,em')||box.attributes.length||
         !box.querySelector('br')||!row.nodes.every(safeSkill)||row.text.length>1800)return;
      const lines=[''];
      for(const node of box.childNodes){
        if(node.nodeType===3)lines[lines.length-1]+=node.data;
        else if(line(node)&&!node.attributes.length&&lines.length<24)lines.push('');
        else return;
      }
      const rows=[];
      for(const value of lines){
        const skill=legacyTextEntry(value);
        if(!skill||skill.note||/^\s*(?:(?:tour|t)\s*\d+|condition|effet|durée|coût|exemple|description|note|butin|rappel)s?\s*:/i.test(value))return;
        const {text:ignored,...flags}=skill;
        const item=box.cloneNode(false);item.textContent=value;
        rows.push({...flags,parts:[item]});
      }
      return {last:box,none:false,label:capLabel(),rows};
    }
    function writtenPowers(seq,index,rowEnd){
      const first=seq[index],start=first?.nodes[0];
      const paired=pairedPowers(seq,index,rowEnd,context);
      if(paired)return paired;
      const die=diePowers(seq,index,rowEnd);
      if(die)return die;
      if(!seq[index+1]?.text||title(seq[index+1])||archiveHealth(seq[index+1])||/^(?:contre|versus|vs\.?)$/i.test(seq[index+1].text)){
        const grouped=groupedBonus(first);
        if(grouped)return grouped;
      }
      if(start?.nodeType!==3||!safeSkill(start))return;
      const literal=/^\s*capacités?\s*:\s*(\S.*)$/i.exec(start.data);
      const group=/^\s*pouvoirs?\s*[:;]\s*$/i.test(start.data);
      if(!literal&&!group)return;
      const partial={last:rowEnd,none:true,partial:true};
      const rows=[];
      let last;
      if(literal){
        const skill=legacyTextEntry(literal[1]);
        if(first.nodes.length!==1||!skill||skill.note)return;
        rows.push(skill);last=start;
      }else{
        for(let i=index;i<seq.length;i++){
          const nodes=seq[i].nodes.slice(i===index?1:0).filter(n=>n.nodeType!==3||n.data.trim());
          const line=nodes[0];
          if(!is(line,'i,em'))break;
          if(rows.length>=24||nodes.length!==1||line.attributes.length||line.children.length||!safeSkill(line))return partial;
          const original=line.textContent.trim();
          const skill=legacyTextEntry(original.replace(/^([^:;]{1,89});/u,'$1:'));
          if(!skill||skill.note)return partial;
          const {text:ignored,...flags}=skill;
          rows.push({...flags,parts:[archiveCopy(line)]});last=seq[i].nodes.at(-1);
        }
      }
      const next=seq[index+rows.length];
      if(!last||next?.text&&!title(next)&&!archiveHealth(next)&&
         !(next.nodes.length===1&&is(next.nodes[0],'dl.codebox.spoiler'))&&
         !/^(?:contre|versus|vs\.?)$/i.test(next.text))return partial;
      return {last,none:false,label:capLabel(),rows};
    }
    return writtenPowers;
  }
  function openTypeSpans(root){
    const frame=root.firstElementChild;
    if(!archiveContext(root)||!newFormatAllowed(root)||!is(frame,'div')||frame.attributes.length||unsafe([frame]))return;
    const title=frame.querySelector('div[align="center"]');
    if(!title||!visibleMarker(title,root)||!/(?:début du )?combat yuli, styx & hevoria - /i.test(title.textContent))return;
    const boxes=Array.from(frame.children).filter(el=>is(el,'span[style]')&&el.attributes.length===1&&
      /^font-size:\s*11px;\s*line-height:\s*normal;?$/i.test(el.getAttribute('style')));
    if(boxes.length<3||boxes.some(el=>!visibleMarker(el,root)&&!(el.childNodes.length===1&&is(el.firstChild,'dl.codebox.spoiler')&&!concealed(el,root,true))))return;
    rememberChildren(root,frame,...boxes);
    for(const box of boxes)box.replaceWith(...box.childNodes);
  }

  function formerField(node,kind,root){
    const caption=kind!=='vitalité',doc=root.ownerDocument;
    let value=node;
    if(caption){
      if(!node||trim(node.textContent)!==kind||
         node.nodeType!==3&&(!is(node,'u,'+header)||node.children.length||!visibleMarker(node,root)))return;
      value=step(node);
      if(!range(node,value).slice(1,-1).every(blank))return;
    }
    const colors={'vitalité':'green','vitesse':'orange','dégâts':'red'};
    if(value?.nodeType!==1||value.attributes.length!==1||value.children.length||
       !(is(value,'span,strong')&&value.className===kind||is(value,'font')&&value.getAttribute('color')===colors[kind])||
       !visibleMarker(value,root)||!/^[1-9]\d{0,6}$/.test(value.textContent.trim()))return;
    const after=[];
    let stop=value.nextSibling;
    while(stop&&!line(stop)&&after.length<6){
      if(stop.nodeType!==3&&!(is(stop,'span,em,strong')&&visibleMarker(stop,root)&&!stop.querySelector('a,img,br,ul,li,div')))return;
      after.push(stop);stop=stop.nextSibling;
    }
    const note=after.map(n=>n.textContent).join('').replace(/\s+/g,' ').trim();
    if(!line(stop)||note&&!/^(?:\{BOSS\}|\(invoqué\)|Invisible \([12] tours restants\)|-15\/tour|\([+-]\d+(?: de dégâts )?\/\s*tour\)|\(Avec la capacité spéciale de l'élémentaire\))$/i.test(note))return;
    const styled=is(value,'font');
    const val=styled?doc.createElement('span'):value;
    if(styled){val.className=kind;val.textContent=value.textContent}
    const label=caption?doc.createElement('span'):null;
    if(label){label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts'}
    return {kind,val,label,after,end:stop.previousSibling,next:step(stop)};
  }
  function formerPowers(card,node,index,mode,root){
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    const rows=[];
    let last;
    if(mode==='barde'){
      if(!is(node,'ul')||node.attributes.length||unsafe([node])||node.querySelector('ul,.vitalité,.vitesse,.dégâts')||
         !Array.from(node.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length)||
         node.children.length!==[2,1,3][index])return;
      for(const [i,item] of Array.from(node.children).entries()){
        if(index===2&&i===2){
          const [name,old,current]=item.children;
          if(item.children.length!==3||!is(name,'em')||!visibleMarker(name,root)||
             !is(old,'span')||old.attributes.length!==1||old.children.length||
             !/^text-decoration:\s*line-through;?$/.test(old.getAttribute('style'))||
             !is(current,'strong')||!visibleMarker(current,root))return;
          continue;
        }
        if(index!==2||i!==1){if(!visibleMarker(item,root)||item.querySelector('ol'))return;continue}
        const detail=item.lastElementChild;
        if(!roundSpoiler(detail)||concealed(item,root,true)||concealed(detail,root,false)||
           !is(item.firstElementChild,'em')||!visibleMarker(item.firstElementChild,root)||
           item.children.length!==2||detail.querySelectorAll('ol>li').length!==7||
           detail.querySelector('blockquote,code,pre,form,dl'))return;
      }
      return {label,list:node,last:node,none:false,untyped:true};
    }
    if(mode==='bateau'){
      if([2,5,6].includes(index))return {none:true};
      if(index===4&&node?.nodeType===3&&/^butin\s*:/i.test(node.data))return {none:true};
      if(index===4&&is(node,'strong')&&key(node.textContent)==='teeban')return {none:true};
      last=step(node);
      if(node?.nodeType!==3||trim(node.data)!=='bonus'||!is(last,'div')||
         !/^padding:\s*0\s+30px;?$/.test(last.getAttribute('style')||'')||last.attributes.length!==1||
         !Array.from(last.childNodes).every(n=>neutralBreak(n)||is(n,'em')&&visibleMarker(n,root)&&n.textContent.includes(':')))return;
      card.parents.push(last);
      for(const effect of last.children)if(is(effect,'em'))rows.push({parts:[effect],unknown:true});
      if(!rows.length)return;
    }else if(mode==='songe'&&index<2){
      if(!index)return {none:true};
      last=step(node);
      if(!is(node,'u')||node.children.length||!visibleMarker(node,root)||trim(node.textContent)!=='capacité spéciale'||
         !roundSpoiler(last)||concealed(last,root)||trim(last.querySelector('dt')?.textContent)!=='effet du tarolex')return;
      return {label,rows:[{unknown:true,parts:[last]}],last,none:false};
    }else{
      if(!is(node,'u,'+header)||!visibleMarker(node,root)||!/^capacités? spéciales?$/.test(trim(node.textContent)))return;
      last=node;
      if(card.healthOnly){
        const copy=step(node);
        if(!is(copy,'li.capacité_spéciale')||copy.attributes.length!==1||concealed(copy,root,true)||
           !readableChildren(copy)||copy.children.length!==1||!is(copy.firstChild,'em')||
           trim(copy.firstChild.textContent)!=='mirage'||!/^mirage\s*:\s*(?:protège|prend les dégâts à la place de) corbeau\.?$/u.test(key(copy.textContent))||
           !is(step(copy),'hr')||!visibleMarker(step(copy),root))return;
        return {label,last:copy,loose:[copy],none:false};
      }
      const count=mode==='songe'?1:2;
      for(let j=0;j<count;j++){
        const title=step(last),detail=title?.nextSibling;
        if(!is(title,'em,i')||title.children.length||!visibleMarker(title,root)||detail?.nodeType!==3||
           !/^\s*:\s*\S/.test(detail.data)||!line(detail.nextSibling))return;
        rows.push({parts:[title,detail],unknown:true});last=detail;
      }
    }
    return {label,rows,last,none:false};
  }
  function historicValues(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector('blockquote,code,pre,form')||
       rawOpening.test(frame.textContent))return;
    const title=frame.querySelector('center,div.titrerace,div.titre,div[align="center"]');
    if(title?.parentElement!==frame||!visibleMarker(title,root))return;
    const text=key(title.textContent);
    let mode,names;
    if(/^(?:tour 2 - )?combat aventuriers du b[aâ]teau pas perdu vs monstres aquatiques$/.test(text)){
      mode='bateau';names=['dougal keane','yuli sibly','requin abyssal','shakti vhaweyar','kelpi des mers','teeban','requin abyssal'];
    }else if(text==='rencontre avec le barde monté sur un éléphant'){
      mode='barde';names=['dougal keane','shakti vhahweyar','barde monté sur éléphant'];
    }else if(text==="début du combat songe syrzyal & azriel vs elementaire d'air"){
      mode='songe';names=['songe syrzyal','azriel',"élementaire d'air"];
    }else if(text==='aventuriers de la guilde de magie - reine fée nordique'){
      mode='reine';names=['svetlana',"mowgl'ia",'corbeau','mirage','reine fée nordique'];
    }else return;
    const heads=Array.from(frame.children).filter(n=>is(n,'span.vitalité,strong.vitalité,font[color="green"]'));
    if(heads.length!==names.length)return;
    const group=[];
    for(const [index,hp] of heads.entries()){
      const name=step(hp,'previousSibling');
      if(!is(name,'strong')||key(name.textContent)!==names[index]||name.children.length||!visibleMarker(name,root)||
         !range(name,hp).slice(1,-1).every(n=>line(n)||blank(n)))return;
      const health=formerField(hp,'vitalité',root);
      if(!health)return;
      const card={name,health,fields:[],parents:[]};
      if(mode==='bateau'&&index===2){
        if(key(health.after.map(n=>n.textContent).join(''))!=='(invoqué)')return;
        card.noPortrait=true;
      }
      if(mode==='reine'&&index===3){
        card.healthOnly=true;card.noPortrait=true;card.auxiliary=true;
      }
      let end=health;
      if(!card.healthOnly)for(const kind of ['vitesse','dégâts']){
        end=formerField(end.next,kind,root);
        if(!end)return;
        card.fields.push(end);
      }
      const tail=formerPowers(card,end.next,index,mode,root);
      if(!tail)return;
      group.push({...card,...tail,nodes:range(name,tail.last||end.end)});
    }
    try{
      const cards=group.map(card=>{
        const wrap=build(card);
        if(card.untyped)originals.get(wrap).resumedStates=new Map(Array.from(card.list.children,n=>[n,'unknown']));
        if(card.healthOnly&&card.loose)originals.get(wrap).resumedStates=new Map(card.loose.map(n=>[n,'unknown']));
        return wrap;
      });
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function bestiaryCopy(enemy){
    if(!/^([\p{L}’' -]{2,64})(?: x [1-9]\d?)?$/iu.test(enemy.textContent.trim()))return false;
    const copy=range(enemy,enemy.parentNode.lastChild);
    if(!copy.length||copy.some(n=>n.nodeType===1&&!line(n)&&
       !(n===enemy&&is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
         is(n.firstChild,'strike')&&!n.firstChild.attributes.length&&!n.firstChild.children.length)))return false;
    const lines=copy.map(n=>line(n)?'\n':n.textContent).join('').split('\n').map(s=>s.trim()).filter(Boolean);
    const tail=lines.slice(-5);
    return lines.length>=6&&/^Famille\s*:\s*\S/i.test(tail[0])&&/^Description\s*:\s*\S/i.test(tail[1])&&
       /^Statistiques de base\s*:\s*Vitalité\s*:\s*\d+\s*;\s*Vitesse\s*:\s*\d+\s*;\s*Dégâts\s*:\s*\d+$/i.test(tail[2])&&
       /^Capacités spéciales\s*[?:]\s*\S/i.test(tail[3])&&/^Butin\s*[?:]\s*\S/i.test(tail[4]);
  }
  function managedTaming(root,enemy){
    if(enemy.nodeType!==3)return;
    const animal=/^([\p{L}][\p{L}’' -]{1,63})\s+(\{Espèce protégée\}(?:\s+amadouée?)?)$/iu.exec(enemy.data.trim());
    if(!animal||publishedBefore2024(root))return;
    const doc=root.ownerDocument;
    const headings=Array.from(doc.querySelectorAll('h1.cattitle')).filter(n=>
      !n.closest('.postbody,.catBottom')&&visibleMarker(n,doc.body));
    const titles=new Set(headings.map(n=>key(n.textContent)));
    if(titles.size>1)return;
    const title=/^\[quête spéciale\]\s*\[auto-géré\]\s*apprivoisement d'une? (.+)$/.exec(titles.size?key(headings[0].textContent):key(doc.title));
    if(!title||title[1]!==key(animal[1]))return;
    const lines=range(enemy,enemy.parentNode.lastChild).filter(n=>!neutralBreak(n));
    const [,media,rate,speed,damage,capture,effect,loot,...rest]=lines;
    if(!loot||rest.some(n=>n.nodeType!==3||n.previousSibling.nodeType!==3)||
       !is(media,'img[src]')||!visibleMarker(media,root)||
       lines.slice(0,8).some(n=>!line(n.previousSibling)||n!==media&&n.nodeType!==3)||
       !/^Capture\s*\/\s*Apprivoisement\s*:\s*\S/i.test(capture.data.trim())||
       !/^(?:Feinte|Ruade)\s*:\s*\S/i.test(effect.data.trim())||!/^Butin\s*:\s*\S/i.test(loot.data.trim()))return;
    const percent=/^Taux d['’]apprivoisement\s*:\s*((?:100|[1-9]?\d)\s*%)$/i.exec(rate.data.trim());
    const velocity=/^Vitesse\s*:\s*(\d{1,8})$/i.exec(speed.data.trim());
    const power=/^Dégâts\s*:\s*(\d{1,8})$/i.exec(damage.data.trim());
    if(!percent||!velocity||!power)return;
    function make(tag,css,text){
      const el=doc.createElement(tag);el.className=css;el.textContent=text;return el;
    }
    const label=text=>make('span','bestiaire-champ',text);
    const field=(kind,title,value)=>({kind,label:label(title),val:make('strong',kind,value),after:[]});
    return {name:make('strong','bestiaire-nom',animal[1].trim()),qualifier:doc.createTextNode(animal[2]),media,
      health:captureGauge(doc.createTextNode(percent[1]),'apprivoisement','Taux d’apprivoisement :'),
      fields:[field('vitesse','Vitesse',velocity[1]),field('dégâts','Dégâts',power[1])],label:label('Capacités spéciales'),
      rows:[capture,effect].map(node=>({unknown:true,parts:[node]})),nodes:range(enemy,effect),parents:[]};
  }
  function readSelfManaged(root){
    if(!root.querySelector('strong.invocation')||!archiveContext(root)||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones+',.titre')||
       rawOpening.test(frame.textContent)||frame.querySelectorAll(vital).length!==3||
       frame.querySelectorAll('strong.invocation').length!==2||frame.querySelectorAll('ul').length!==3)return 0;
    const damage=frame.querySelector('strong.dégâts'),first=damage?.firstChild;
    const last=first?.nextSibling?.nodeType===3?first.nextSibling:first;
    const broken=first?.nodeType===3&&/^(\d{1,8})\/strong>$/.exec(first.data+(first===last?'':last.data));
    if(broken){
      if(damage.parentElement!==frame||damage!==frame.lastElementChild||!line(last.nextSibling)||
         damage.querySelectorAll('strong.invocation').length!==2)return 0;
      rememberChildren(root,frame,damage);
      const rest=range(last.nextSibling,damage.lastChild);
      damage.replaceChildren(broken[1]);damage.after(...rest);
    }
    function read(){
      const lists=Array.from(frame.querySelectorAll('ul'));
      if(lists.some(n=>n.parentElement!==frame||n.attributes.length||concealed(n,root,true)))return;
      const vs=step(lists[2]),enemy=step(vs);
      if(vs?.nodeType!==3||!line(vs.previousSibling)||!/^vs$/i.test(vs.data.trim())||!line(vs.nextSibling)||!enemy)return;
      const animal=managedTaming(root,enemy);
      if(!animal&&!bestiaryCopy(enemy))return;
      const effects=Array.from(lists[0].childNodes).filter(n=>!neutralBreak(n));
      if(effects.length!==4||!effects.every(li=>is(li,liSelector)&&visibleModelItem(li,root))||
         !is(effects[0],'li.imblocable')||trim(effects[0].firstElementChild?.textContent||'')!=='animiste'||
         lists.slice(1).some(l=>l.childNodes.length))return;
      const rows=[];
      for(const [i,hp] of Array.from(frame.querySelectorAll(vital)).entries()){
        const name=hp.previousElementSibling;
        if(!bareName(name)||hp.parentElement!==frame||!visibleMarker(name,root)||!visibleMarker(hp,root)||
           !/^\d{1,8}$/.test(hp.textContent.trim())||hp.children.length||name.classList.length!==1||
           !(i?is(name,'strong.invocation'):scopeRaces.has(name.className))||
           i&&step(lists[i-1])!==name||!i&&range(frame.firstChild,name).slice(0,-1).some(n=>
              !line(n)&&!(n.nodeType===3&&/^(?:combat\s*:)?$/i.test(n.data.trim()))))return;
        const row=parse(hp,root);
        if(!row||row.nodes[0]!==name||row.nodes.at(-1)!==lists[i]||row.fields.length!==2||
           row.fields.some((f,j)=>f.kind!==(j?'dégâts':'vitesse')||f.val.children.length||
             !/^\d{1,8}$/.test(f.val.textContent.trim())||f.after.length))return;
        rows.push(row);
      }
      if(animal)rows.push(animal);
      return {rows,partial:!animal};
    }
    try{
      const group=read();
      if(!group){if(broken)restore(root);return 0}
      if(group.partial)partialArchives.add(root);
      const cards=group.rows.map(build);
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function captureWithColorLabels(root){
    if(!exactTurn(root,'captureLibelles')||!newFormatAllowed(root))return 0;
    const block=root.firstElementChild,title=block?.firstChild;
    if(!is(block,'div')||block.attributes.length||!is(title,'div[align="center"]')||title.children.length||
       block.querySelector(reservedZones)||unsafe([block])||!visibleMarker(title,root))return 0;
    const values=Array.from(block.querySelectorAll('font')),names=[];
    if(values.length!==6)return 0;
    for(const [i,n] of values.entries()){
      const type=i%3,lead=n.previousSibling,value=n.nextSibling;
      if(n.parentElement!==block||n.children.length||n.attributes.length!==1||!visibleMarker(n,root)||
         n.getAttribute('color')!==['green','orange','red'][type]||
         trim(n.textContent)!==['vitalité','vitesse','dégâts'][type]||
         lead?.nodeType!==3||!line(lead.previousSibling)||!/:\s*$/.test(lead.data)||
         value?.nodeType!==3||!/^\s*\d{1,8}\s*$/.test(value.data)||!line(value.nextSibling)||
         type&&(trim(lead.data)!==trim(n.textContent)||lead.previousSibling!==values[i-1].nextSibling.nextSibling))return 0;
      if(!type)names.push(trim(lead.data));
    }
    if(!names[0]||!names[1]||names[0]===names[1]||
       key(title.textContent)!=='[capture] début du combat '+names.join(' - ')||
       !range(values[2],values[3]).some(n=>n.nodeType===3&&/^-+versus-+$/i.test(n.data.trim())))return 0;
    rememberChildren(root,block);
    for(const n of values){
      const value=n.nextSibling,copy=n.cloneNode(false);
      copy.textContent=value.data.trim();n.replaceWith(copy);value.remove();
    }
    try{
      const count=readColoredArchives(root);
      if(count===2)return count;
      restore(root);return 0;
    }catch(error){restore(root);throw error}
  }
  function readCapturePair(root){
    const pet=exactTurn(root,'captureFamilier');
    if(!pet&&!exactTurn(root,'captureCompagnon')||!newFormatAllowed(root))return 0;
    const doc=root.ownerDocument,title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!title||frame.firstElementChild!==title||!visibleMarker(title,root)||title.children.length||
       unsafe([frame])||rawOpening.test(frame.textContent)||frame.querySelectorAll(vital).length!==(pet?2:4)||
       frame.querySelectorAll(fast).length!==(pet?4:2))return 0;
    const shown=n=>visibleMarker(n,root)&&!n.children.length&&n.attributes.length<=1;
    const value=(n,kind)=>stat(n)===kind&&shown(n)&&/^\d{1,8}$/.test(n.textContent.trim());
    const instead=n=>{
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=n.textContent;
      return label;
    };
    function row(hp,second){
      const name=hp.previousElementSibling;
      if(hp.parentElement!==frame||!value(hp,'vitalité')||!bareName(name)||!visibleMarker(name,root)||
         !line(name.previousSibling)||step(name)!==hp||!/^\s*:\s*$/.test(hp.previousSibling.textContent)||
         name.children.length&&!(pet&&!second&&name.childNodes.length===1&&is(name.firstChild,'a.postlink')&&!name.firstChild.children.length))return;
      const health=readField(hp,null,'vitalité'),fields=[];
      let end=health.end;
      for(const kind of ['vitesse','dégâts']){
        const label=step(end),n=step(label);
        if(!line(end.nextSibling)||!is(label,pet?header:'u')||!shown(label)||trim(label.textContent)!==kind||
           !value(n,!pet&&kind==='dégâts'?'vitalité':kind)||!/^\s*:\s*$/.test(n.previousSibling.textContent))return;
        const field=readField(n,pet?label:instead(label),kind);
        end=field.end;fields.push(field);
      }
      const result={name,health,fields,parents:[],noPortrait:second};
      if(pet){
        const total=step(name,'previousSibling'),prefix=total?.previousSibling;
        if(!value(total,'vitesse')||total.textContent!==fields[0].val.textContent||prefix?.nodeType!==3||
           !["vitesse d'",'vitesse de ','vitesse de la '].some(start=>trim(prefix.data)===start+key(name.textContent)))return;
        result.prefix=prefix;
        if(!second)result.none=true;
        else{
          const star=step(end),effect=star?.nextSibling,text=effect?.nextSibling;
          if(star?.nodeType!==3||star.data.trim()!=='*'||!line(star.previousSibling)||
             !is(effect,'em')||!shown(effect)||!effect.textContent.trim()||text?.nodeType!==3||!/^\s*:\s*\S/.test(text.data))return;
          result.label=doc.createTextNode('');
          result.rows=[{unknown:true,parts:[star,effect,text]}];
          end=text;
        }
      }else{
        const cap=step(end);
        if(!line(end.nextSibling)||!is(cap,'u')||!shown(cap)||trim(cap.textContent)!=='capacités spéciales')return;
        result.label=instead(cap);result.rows=[];
        end=cap;
        while(is(step(end),'i')){
          const effect=step(end),text=effect.nextSibling;
          if(!shown(effect)||!effect.textContent.trim()||text?.nodeType!==3||
             !/^\s*(?:\[[^\]]{1,80}\]\s*)?:\s*\S/.test(text.data)||end!==cap&&!line(end.nextSibling))return;
          result.rows.push({unknown:true,parts:[effect,text]});
          end=text;
        }
        if(!result.rows.length||result.rows.length>12)return;
      }
      result.nodes=range(name,end);
      if(!result.nodes.length||unsafe(result.nodes)||second&&step(end))return;
      return result;
    }
    const hp=Array.from(frame.querySelectorAll(vital)),a=row(hp[0],false),b=row(hp[pet?1:2],true);
    if(!a||!b)return 0;
    const left=key(a.name.textContent),right=key(b.name.textContent),separator=step(a.nodes.at(-1)),heading=key(title.textContent);
    if(left===right||!range(a.name,b.name).length)return 0;
    if(pet){
      if(heading!=='[capture de familier] '+left+' contre '+right||separator!==b.prefix)return 0;
    }else{
      if(!heading.startsWith('[capture] '+left+' - ')||!heading.endsWith(right.replace(/\s*\([^()]+\)$/,''))||
         !is(separator,'div[align="center"]')||!shown(separator)||!/^[-–—]{3,}$/.test(separator.textContent.trim())||
         step(separator)!==b.name)return 0;
    }
    try{
      if(!pet)for(const card of [a,b]){
        const n=card.fields[1].val,css=n.className;
        saveRepair(root,()=>{n.className=css});
        n.className='dégâts';
      }
      const cards=[a,b].map(build);
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function sphinxCapture(root){
    if(!exactTurn(root,'captureSphinx')||!newFormatAllowed(root))return;
    const title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!title||!visibleMarker(title,root)||title.children.length||!/^\[capture\]\s+.+ - .+/i.test(title.textContent.trim())||
       frame.querySelectorAll('hr').length!==1||frame.querySelectorAll('div.titre').length!==1||unsafe([frame]))return;
    const split=frame.querySelector('hr'),rows=Array.from(frame.children).filter(n=>is(n,vital)).map(hp=>legacyTriplet(hp));
    if(split.parentElement!==frame||!visibleMarker(split,root)||split.attributes.length||rows.length<2||rows.length>3||
       rows.some(row=>!row||!range(title,row.name).length||!range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))||
       !rows.slice(0,-1).every(row=>range(row.last,split).length)||step(split)!==rows.at(-1).name)return;
    return rows.at(-1);
  }
  function captureProof(root){
    return !!sphinxCapture(root)||archiveMarkers.isCapture(root,n=>active(n)&&!concealed(n,root,true));
  }
  function repairCapture(root){
    if(!root.querySelector('div.vitalité')||!captureProof(root)||!independentArchive(root))return;
    const nodes=Array.from(root.querySelectorAll('div.vitalité')).filter(n=>active(n)&&!concealed(n,root)&&!n.closest('li,ul,ol'));
    if(nodes.length!==2)return;
    const rows=[];
    for(const hp of nodes){
      const name=hp.previousElementSibling,colon=hp.previousSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      const numeric=n=>is(n,'div')&&n.attributes.length===1&&!n.children.length&&integer(n.textContent)!==null;
      const label=(n,re)=>n?.nodeType===3&&re.test(n.data);
      if(!is(name,'strong')||!visibleMarker(name,root)||name.children.length||name.textContent.length>100||
         (!bareName(name)&&name.attributes.length)||!label(colon,/^\s*:\s*$/)||
         hp.attributes.length!==1||hp.children.length||!/^\s*\d+(?:\s+vies?)?\s*$/i.test(hp.textContent)||
         !label(sl,/^\s*Vitesse\s*:\s*$/i)||!is(speed,'div.vitesse')||!numeric(speed)||
         !label(dl,/^\s*Dégâts\s*:\s*$/i)||!is(damage,'div.dégâts')||!numeric(damage))return;
      let cap=step(damage),list=null,parent=null;
      if(!cap&&is(damage.parentElement,'div[align="center"]')){
        parent=damage.parentElement;cap=step(parent);
        if(label(cap,/^\s*Capacités spéciales\s*:\s*$/i)&&is(step(cap),'ul'))list=step(cap);
        else return;
        if(!Array.from(list.childNodes).every(n=>blank(n)||line(n)||is(n,'li'))||!list.querySelector(':scope > li')||
           list.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,.bestiaire-séparation')||unsafe([list]))return;
      }
      if(cap&&!label(cap,/^\s*Capacités spéciales\s*:\s*$/i)){
        if(parent)return;
        cap=null;
      }
      rows.push({hp,name,sl,speed,dl,damage,cap,list,parent});
    }
    const doc=root.ownerDocument;
    function replaceValue(v){
      const el=doc.createElement('strong');el.className=v.className;
      const children=Array.from(v.childNodes);el.append(...children);
      saveRepair(root,()=>{v.append(...children);el.replaceWith(v)});
      v.replaceWith(el);
    }
    function replaceLabel(v){
      const el=doc.createElement('span'),colon=doc.createTextNode(' : ');
      el.className='bestiaire-champ';el.textContent=v.data.trim().replace(/\s*:\s*$/,'');
      saveRepair(root,()=>{el.replaceWith(v);colon.remove()});v.replaceWith(el,colon);
    }
    for(const row of rows){
      const {hp,name,sl,speed,dl,damage,cap,list,parent}=row;
      if(!bareName(name)){
        saveRepair(root,()=>name.removeAttribute('class'));
        name.className=getProfile(name.textContent)?.category==='bestiaire'?'bestiaire-nom':'personnage';
      }
      if(parent){
        const anchor=doc.createComment(''),parts=range(cap,list);
        saveRepair(root,()=>{anchor.replaceWith(...parts)});
        cap.before(anchor);parent.append(doc.createElement('br'),...parts);
        const br=parts[0].previousSibling;saveRepair(root,()=>br.remove());
      }
      for(const v of [hp,speed,damage])replaceValue(v);
      for(const v of [sl,dl,cap].filter(Boolean))replaceLabel(v);
    }
  }
  function repairArchiveExtras(root){
    if(!archiveProof(root)||!independentArchive(root))return;
    const titles=Array.from(root.querySelectorAll('.titre,.titrerace')).filter(n=>visibleMarker(n,root)&&isCombatTitle(n.textContent));
    for(const pv of root.querySelectorAll(vital)){
      if(!active(pv)||concealed(pv,root)||pv.closest('li,ul,ol,s,del,strike'))continue;
      const name=pv.previousElementSibling,sep=pv.previousSibling;
      if(sep?.nodeType!==3)continue;
      const nativeSpan=is(name,'span.bestiaire-nom,span.bestiaire-name')&&name.attributes.length===1&&!name.children.length&&/^\s*:\s*$/.test(sep.data);
      const plainStrong=is(name,'strong')&&!name.attributes.length&&
        (!name.children.length||name.children.length===1&&is(name.firstElementChild,'font[color]')&&name.firstElementChild.attributes.length===1&&!name.firstElementChild.children.length)&&
        /^\s*:?\s*$/.test(sep.data)&&line(name.previousSibling);
      const plainName=line(name)&&titles.length&&/^\s*[\p{L}][\p{L}’' -]{1,60}\s*:\s*$/u.test(sep.data);
      if(!nativeSpan&&!plainStrong&&!plainName)continue;
      const sl=step(readField(pv,null,'vitalité').end),speed=step(sl),dl=step(readField(speed||pv,null,'vitesse').end),damage=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||!['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))||!['dégâts','absorption'].includes(stat(damage))||
         !/\d/.test(pv.textContent)||!(/\d/.test(speed.textContent)&&/\d/.test(damage.textContent)))continue;
      if(nativeSpan||plainStrong){
        if(!name.textContent.trim()||name.textContent.length>100)continue;
        const el=root.ownerDocument.createElement('strong');
        el.className=nativeSpan?'bestiaire-nom':'personnage';
        const old=sep.data;const children=Array.from(name.childNodes);
        saveRepair(root,()=>{sep.data=old;name.append(...children);el.replaceWith(name)});
        el.append(...children);
        name.replaceWith(el);if(!old.includes(':'))sep.data=' : ';
      }else{
        const actor=sep.data.replace(/\s*:\s*$/,'').trim();
        if(getProfile(actor)?.category!=='joueur'||!titles.some(t=>key(t.textContent).includes(key(actor))))continue;
        const el=root.ownerDocument.createElement('strong');el.className='personnage';el.textContent=actor;
        const old=sep.data;saveRepair(root,()=>{el.remove();sep.data=old});
        sep.before(el);sep.data=' : ';
      }
    }
    for(const label of root.querySelectorAll(header)){
      const title=trim(label.textContent),aura=labels.aura.test(title);
      if(!aura&&!/^capacités? spéciales?$/.test(title))continue;
      if(!is(step(label),aura?'font[color]':'div.sans_br'))continue;
      if(!active(label)||concealed(label,root)||label.closest('li,ul,ol'))continue;
      if(aura){
        const font=step(label),next=step(font),pv=step(label,'previousSibling');
        if(!is(font,'font[color]')||font.attributes.length!==1||!/^dodgerblue$/i.test(font.getAttribute('color'))||
           font.children.length||integer(font.textContent)===null||stat(pv)!=='vitalité'||!bareName(pv.previousElementSibling)||
           !is(next,header)||trim(next.textContent)!=='vitesse'||stat(step(next))!=='vitesse')continue;
        const val=root.ownerDocument.createElement('strong');val.className='aura';val.append(...Array.from(font.childNodes));
        saveRepair(root,()=>{font.append(...Array.from(val.childNodes));val.replaceWith(font)});
        font.replaceWith(val);
        continue;
      }
      const box=step(label),list=box?.firstElementChild,damage=step(label,'previousSibling');
      if(!is(box,'div.sans_br')||box.attributes.length!==1||!is(list,'ul,ol')||list.attributes.length||
         !['dégâts','absorption'].includes(stat(damage))||!Array.from(box.childNodes).every(n=>n===list||blank(n)||line(n))||
         !list.querySelector(':scope > li')||list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation')||
         unsafe([box])||!Array.from(list.childNodes).every(n=>blank(n)||line(n)||is(n,'li')))continue;
      const items=Array.from(list.children).filter(n=>is(n,'li'));
      if(items.some(li=>!is(li,liSelector)&&!(li.attributes.length===0&&is(li.firstElementChild,'em.capacité_spéciale')&&
           li.firstElementChild.attributes.length===1)))continue;
      for(const li of items){
        if(is(li,liSelector))continue;
        const em=li.firstElementChild,css=em.className;
        saveRepair(root,()=>{li.removeAttribute('class');em.className=css});
        li.className=css;em.removeAttribute('class');
      }
      const anchor=root.ownerDocument.createComment(''),nodes=Array.from(box.childNodes);
      saveRepair(root,()=>{box.append(...nodes);anchor.replaceWith(box)});
      box.before(anchor,...nodes);box.remove();
    }
  }
  function repairCaptureTail(root){
    if(exactTurn(root,'captureVenin')&&newFormatAllowed(root)){
      const title=root.querySelector('.titre'),box=Array.from(root.querySelectorAll('div.sans_br')).at(-1);
      const label=box?.lastElementChild?.previousElementSibling,text=label?.nextSibling;
      const list=label&&step(label,'previousSibling');
      if(!visibleMarker(title,root)||!/^\[capture\]\s+/i.test(title.textContent)||!is(label,header)||trim(label.textContent)!=='capture'||
         !visibleMarker(label,root)||!is(list,'ul')||!list.children.length||
         !range(list,label).slice(1,-1).every(n=>line(n)||n.nodeType===3&&!n.data.trim())||
         text?.nodeType!==3||!/^\s*:\s*en cas de victoire\b/i.test(text.data)||!is(text.nextSibling,'strong[class]')||
         text.nextSibling.nextSibling!==box.lastChild||box.lastChild.nodeType!==3||!visibleMarker(text.nextSibling,root)||unsafe([box]))return;
      rememberChildren(root,box.parentElement,box);
      box.after(...range(label,box.lastChild));
      return;
    }
    const opponent=sphinxCapture(root);
    if(!opponent)return;
    const label=step(opponent.last),first=step(label),bar=first?.firstChild;
    if(!is(label,header)||trim(label.textContent)!=='bonus'||!visibleMarker(label,root)||!visibleMarker(first,root)||first.attributes.length)return;
    const crossed=is(first,'span')&&first.childNodes.length===1&&is(bar,'strike')&&!bar.attributes.length&&bar.childNodes.length===2;
    const skill=crossed?bar.firstChild:first,text=skill.nextSibling;
    if(!is(skill,'i')||skill.children.length||trim(skill.textContent)!=='sagesse'||text?.nodeType!==3||
       !/^\s*:\s*\S/.test(text.data)||step(crossed?first:text))return;
    const list=root.ownerDocument.createElement('ul'),li=root.ownerDocument.createElement('li');
    li.className='capacité_spéciale';li.dataset.fdcLegacyState='unknown';
    rememberChildren(root,first.parentElement);
    first.before(list);list.append(li);li.append(first);
    if(!crossed)li.append(text);
  }
  function readCaptureGauges(root){
    const counter=exactTurn(root,'captureCompteur');
    const block=root.firstElementChild,doc=root.ownerDocument;
    let first=block?.firstChild;
    while(neutralBreak(first))first=first.nextSibling;
    const bear=!counter&&is(first,'div[align="center"]')&&first.firstChild?.nodeType===3&&
      /^\[capture\] ([\p{L} '-]{1,60}) - baloo, tour ([1-4])$/u.exec(key(first.firstChild.data));
    if((!counter&&!bear&&!exactTurn(root,'apprivoisement'))||!newFormatAllowed(root))return 0;
    if(bear&&(publishedBefore2024(root)||!archiveContext(root)))return 0;
    if(!is(block,'div')||block.attributes.length||unsafe([block])||rawOpening.test(block.textContent)||
       block.querySelector('blockquote,q,code,pre,form,iframe,.quote,.signature,[data-fdc]')||
       block.querySelectorAll(vital).length!==2||block.querySelectorAll(fast).length!==2)return 0;
    const show=n=>visibleMarker(n,root)&&!n.children.length&&n.attributes.length<=1;
    const box=n=>is(n,'div[align="center"]')&&n.attributes.length===1&&!displayHidden(n);
    const cap=n=>is(n,header)&&show(n)&&trim(n.textContent)==='capacités spéciales';
    const skill=n=>is(n,liSelector)&&n.attributes.length===1&&n.textContent.trim()&&!concealed(n,root,true)&&
      !n.querySelector('ul,li,ol,.vitalité,.dégâts,.vitesse,.bestiaire-champ,.titre,.combat-séparation,'+reservedZones);
    const list=n=>is(n,'ul')&&!n.attributes.length&&n.querySelector(liSelector)&&
      Array.from(n.childNodes).every(child=>neutralBreak(child)||skill(child));
    function measure(prior,kind,plain=false){
      const label=step(prior),value=step(label);
      if(!label||stat(value)!==kind||!show(value)||trim(label.textContent)!==kind||
         !range(prior,label).some(line)||!(plain?(label.nodeType===3||is(label,'u')&&show(label)):is(label,header)&&show(label))||
         integer(value.textContent)===null&&!(counter&&kind==='dégâts'&&key(value.textContent)==='irrelevants'))return;
      let caption=label;
      if(plain){
        caption=doc.createElement('span');caption.className='bestiaire-champ';
        caption.textContent=label.textContent;
      }
      return readField(value,caption,kind);
    }
    function bearFields(frame,animal,name,hp,abilities){
      const [actor,afterName,healthValue,afterHealth,...measures]=frame.childNodes;
      const speedLabel=animal?doc.createElement('span'):measures.shift();
      const speedColon=animal?null:measures.shift();
      const [speed,afterSpeed,damageLabel,colon,damage]=measures;
      const value=(n,kind)=>is(n,'strong')&&n.className===kind&&show(n);
      const caption=(n,kind,sep)=>is(n,'span')&&n.className==='bestiaire-champ'&&show(n)&&
        trim(n.textContent)===kind&&abilityText(sep,/^:$/);
      const rows=Array.from(abilities.children).filter(n=>!line(n));
      if(actor!==name||healthValue!==hp||measures.length!==5||
         ![afterName,afterHealth,afterSpeed].every(n=>line(n)&&!n.attributes.length)||
         !value(hp,'vitalité')||!value(speed,'vitesse')||!value(damage,'dégâts')||!caption(damageLabel,'dégâts',colon)||
         !rows.every(n=>simpleTitle(n.firstChild)&&!n.firstChild.attributes.length&&
           Array.from(n.querySelectorAll('*')).every(child=>is(child,'em,strong')&&!child.attributes.length)))return;
      let health,out=false;
      if(animal){
        if(!value(name,'hybride')||key(name.textContent)!=='baloo'||rows.length!==3||
           trim(rows[0].firstChild.textContent)!=="frappe de l'ours"||trim(rows[1].firstChild.textContent)!=='monture'||
           !/^(?:toujours )?beaucoup plus rapide que la gnome$/.test(key(speed.textContent))||
           integer(damage.textContent)===null)return;
        const lives=key(hp.textContent),result=step(abilities);
        if(lives==='0 vies kaput'){
          if(bear[2]!=='4'||!showText(result)||key(result.data)!==bear[1]+' gagne le combat et capture un ours.')return;
          out=true;
        }else if(!/^[1-3] vies?$/.test(lives))return;
        speedLabel.className='bestiaire-champ';speedLabel.textContent='Vitesse';
        health=captureGauge(hp,'capture','Compteur de capture :',true);
      }else{
        const formula=key(hp.textContent).replace(/ /g,'');
        if(!value(name,'nain')||key(name.textContent)!==bear[1]||!caption(speedLabel,'vitesse',speedColon)||
           !/^\d{1,8}(?:\+\d{1,8}){0,2}(?:=\d{1,8})?\(\+\d{1,8}(?:%=\d{1,8})?\/tour\)$/.test(formula)||
           !/^\d{1,8} \(- \d{1,8} \/ tour\)$/.test(key(speed.textContent))||
           !/^(?:\(\d{1,8} x 0,\d{1,4}\) = )?\d{1,8}$/.test(key(damage.textContent)))return;
        health=readField(hp,null,'vitalité');
      }
      return {out,health,fields:[readField(speed,speedLabel,'vitesse'),readField(damage,damageLabel,'dégâts')]};
    }
    function centered(frame,animal){
      if(!box(frame))return;
      const name=Array.from(frame.children).find(n=>!line(n)),hp=step(name),label=step(frame),abilities=step(label);
      if(!bareName(name)||!show(name)||!is(hp,vital)||!show(hp)||!line(name.nextSibling)||
         !cap(label)||!list(abilities)||!Array.from(range(frame.firstChild,name)).every(n=>n===name||neutralBreak(n)))return;
      const card={name,label,list:abilities,nodes:range(frame,abilities),parents:[frame]};
      if(bear){
        if(frame.nextSibling!==label||!abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==abilities)return;
        const stats=bearFields(frame,animal,name,hp,abilities);
        return stats&&{...card,...stats};
      }
      const speed=measure(hp,'vitesse'),damage=speed&&measure(speed.end,'dégâts');
      if(!damage||damage.end!==frame.lastChild||speed.after.length||damage.after.length)return;
      if(animal?!/^\{(?:3|[0-3]\/3)\}$/.test(hp.textContent.trim())||integer(damage.val.textContent)===null:
         !/^\d{1,8}(?:\s*-\s*\(\d{1,8}-\d{1,8}\)\s*=\s*\d{1,8})?$/.test(hp.textContent.trim()))return;
      const health=animal?captureGauge(hp,'capture','Compteur de capture :'):readField(hp,null,'vitalité');
      return {...card,health,fields:[speed,damage]};
    }
    function tamer(hp){
      const name=hp.previousElementSibling;
      if(!bareName(name)||!show(name)||!show(hp)||!line(name.previousSibling)||step(name)!==hp||
         name.parentElement!==block||!/\d/.test(hp.textContent)||hp.textContent.length>100)return;
      const speed=measure(hp,'vitesse');
      if(!speed)return;
      const label=step(speed.end);
      if(cap(label)){
        const powers=step(label);
        if(!list(powers))return;
        return {name,health:readField(hp,null,'vitalité'),fields:[speed],label,list:powers,
          nodes:range(name,powers),parents:[]};
      }
      const actor=parse(hp,root);
      if(!actor||actor.partial||!actor.loose||!actor.loose.some(skill)||
         !actor.loose.every(n=>neutralBreak(n)||skill(n)))return;
      return actor;
    }
    function tamePowers(label){
      const first=step(label);
      if(is(first,'ul')){
        const items=Array.from(first.querySelectorAll('li'));
        if(first.attributes.length||items.length!==2||!items.every(skill)||
           !/^capture\/apprivoisement\s*:/i.test(first.textContent.trim())||
           !/^ruade\s*:/i.test(items[1].textContent.trim())||
           !Array.from(first.querySelectorAll('*')).every(n=>is(n,'em,br')&&!n.attributes.length||is(n,liSelector)))return;
        return {list:first,last:first};
      }
      const desc=first?.nextSibling;
      if(!is(first,'i')||!show(first)||trim(first.textContent)!=='capture/apprivoisement'||
         desc?.nodeType!==3||!/^\s*:\s*\S/.test(desc.data)||!line(desc.nextSibling))return;
      const next=step(desc),end=next?.nextSibling;
      if(!showText(end)||!line(end.nextSibling))return;
      const used=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&
        !next.firstChild.attributes.length&&/^ruade\s*:\s*\S/i.test(next.textContent.trim())&&
        /^\s*\[utilisée\]\s*$/i.test(end.data)&&visibleMarker(next,root);
      if(!used&&(!is(next,'i')||!show(next)||trim(next.textContent)!=='ruade'||!/^\s*:\s*\S/.test(end.data)))return;
      return {last:end,rows:[{unknown:true,parts:[first,desc]},{unknown:!used,used,parts:[next,end]}]};
    }
    const showText=n=>n?.nodeType===3&&!rawProtected?.has(n);
    function wild(hp){
      const text=step(hp,'previousSibling'),detail=step(text,'previousSibling');
      const badge=step(detail,'previousSibling'),name=step(badge,'previousSibling');
      if(!is(name,'strong.bestiaire-nom')||!show(name)||name.parentElement!==block||
         !is(badge,'font[color]')||!show(badge)||key(badge.textContent)!=='{espèce protégée}'||
         !is(detail,'dl.codebox.spoiler')||detail.children.length!==2||!is(detail.firstElementChild,'dt.spoiler_title')||
         !is(detail.lastElementChild,'dd')||trim(detail.firstElementChild.textContent)!=='description'||
         !detail.querySelector('dd > .spoiler_content')||displayHidden(detail)||
         !(showText(text)||is(text,'u')&&show(text))||trim(text.textContent)!=="taux d'apprivoisement"||
         !/:\s*$/.test(text.textContent)||!show(hp)||!is(hp,'span.vitalité'))return;
      const percent=/^(?:\d{1,3}\s*[+−-]\s*\d{1,3}\s*=\s*)?(\d{1,3})%$/.exec(hp.textContent.trim());
      if(!percent||Number(percent[1])>100)return;
      const speed=measure(hp,'vitesse',true),damage=speed&&measure(speed.end,'dégâts',true);
      if(!damage||speed.after.length||damage.after.length)return;
      const label=step(damage.end),tail=cap(label)&&tamePowers(label);
      if(!tail)return;
      let loot=step(tail.last);
      for(let i=0;i<2&&is(loot,'em')&&!loot.attributes.length;i++){
        loot=Array.from(loot.childNodes).find(n=>!neutralBreak(n));
      }
      if(!is(loot,header)||trim(loot.textContent)!=='butin'||!show(loot))return;
      return {name,health:captureGauge(hp,'apprivoisement',text.textContent.trim()),fields:[speed,damage],
        label,...tail,interstitial:[badge,detail],parents:[],nodes:range(name,tail.last)};
    }

    let pair,rule;
    if(counter||bear){
      const centers=Array.from(block.querySelectorAll('div[align="center"]'));
      const [title,left,versusNode,right]=centers;
      if(centers.length!==4||!centers.every(n=>n.parentElement===block&&box(n))||
         !show(versusNode)||!versus(versusNode.textContent)||step(versusNode)!==right)return 0;
      if(bear){
        if(title!==first||!visibleMarker(title,root)||step(title)!==left||key(versusNode.textContent)!=='vs'||
           !Array.from(title.children).every(line))return 0;
      }else if(!show(title)||!/^tour [1-3]$/i.test(title.textContent.trim()))return 0;
      const player=centered(left,false),animal=centered(right,true);
      if(!player||!animal||step(player.list)!==versusNode)return 0;
      pair=[player,animal];rule=versusNode;
    }else{
      const title=block.firstElementChild,heading=box(title)?title.firstElementChild:title;
      if(!is(heading,'div.titre,h2.post-content')||!show(heading)||!/^apprivoisement d'.+ t[1-7]$/.test(key(heading.textContent)))return 0;
      const [a,b]=block.querySelectorAll(vital);
      if(a.parentElement!==block||b.parentElement!==block)return 0;
      const reverse=is(a,'strong.vitalité');
      const animal=wild(reverse?b:a),player=tamer(reverse?a:b);
      if(!animal||!player)return 0;
      const between=range(reverse?player.nodes.at(-1):animal.nodes.at(-1),reverse?animal.name:player.name);
      const separators=between.filter(n=>is(n,'div.combat-séparation')&&show(n)&&versus(n.textContent)||
        showText(n)&&line(n.previousSibling)&&line(n.nextSibling)&&/^vs$/i.test(n.data.trim()));
      if(separators.length!==1||step(separators[0])!==(reverse?animal.name:player.name))return 0;
      rule=separators[0];pair=reverse?[player,animal]:[animal,player];
    }
    if(pair.some(c=>!c.nodes.length||unsafe(c.nodes)))return 0;
    try{
      const cards=pair.map(build);
      if(rule.nodeType===1)decorate(rule,'data-fdc-versus');
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function captureOutcome(label,prior){
    if(!is(label,header)||trim(label.textContent)!=='capture'||label.children.length||stat(prior)!=='dégâts')return false;
    const root=label.closest('.postbody'),text=label.nextSibling;
    return exactTurn(root,'captureVictoire',true)&&newFormatAllowed(label)&&line(prior.nextSibling)&&
      visibleMarker(label,root)&&text?.nodeType===3&&/^\s*:\s*en cas de victoire\b/i.test(text.data)&&
      Array.from(root.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&/^\[capture\]\s+\S/i.test(n.textContent.trim()));
  }
  function writtenValue(root,source,kind,text){
    const value=root.ownerDocument.createElement('strong');
    value.className=kind;value.textContent=text;
    const colon=root.ownerDocument.createTextNode(' : ');
    saveRepair(root,()=>{value.remove();colon.replaceWith(source)});
    source.replaceWith(colon,value);
  }
  function rawDefeat(block){
    if(!is(block,'div.combat-vaincu')||block.classList.length!==1)return false;
    const root=block.closest('.postbody');
    if(!exactTurn(root,'zeroBrut')||!newFormatAllowed(block)||!archiveProof(root))return false;
    const name=block.firstChild,text=name?.nextSibling;
    if(block.attributes.length!==1||block.closest('ul,li,ol,'+strike)||!is(name,'strong.bestiaire-nom')||
       name.children.length||!name.textContent.trim()||text?.nodeType!==3||!/^\s*:\s*0\s*$/.test(text.data)||
       !line(text.nextSibling)||block.querySelector(vital)||!visibleMarker(block,root)||unsafe([block]))return false;
    const sl=step(text),speed=step(sl),dl=step(speed),damage=step(dl),loot=step(damage);
    if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
       !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
       ![speed,damage].every(n=>!n.children.length&&integer(n.textContent)!==null)||
       !is(loot,header)||trim(loot.textContent)!=='butin'||!is(step(loot),'span.butin')||step(step(loot)))return false;
    return true;
  }
  function repairWrittenStats(root){
    const down=exactTurn(root,'zeroBrut');
    if(!down&&!exactTurn(root,'captureTexte')||!newFormatAllowed(root))return;
    if(down){
      for(const block of root.querySelectorAll('div.combat-vaincu')){
        if(!rawDefeat(block))continue;
        rememberChildren(root,block.parentNode,block);
        writtenValue(root,block.firstChild.nextSibling,'vitalité','0');
        block.replaceWith(...Array.from(block.childNodes));
      }
      return;
    }
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==2||!is(hp[1].previousElementSibling,'strong.bestiaire-nom')||
       !visibleMarker(hp[1],root)||!visibleMarker(hp[0],root)||!legacyTriplet(hp[0])||
       hp[0].parentNode!==hp[1].parentNode||!Array.from(range(hp[0],hp[1])).some(n=>
         is(n,legacyRule)&&!n.childNodes.length&&visibleMarker(n,root)))return;
    const sl=step(hp[1]),speed=sl?.nextSibling,dl=step(speed),damage=dl?.nextSibling;
    if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||
       !visibleMarker(sl,root)||!visibleMarker(dl,root)||speed?.nodeType!==3||damage?.nodeType!==3||
       !/^\s*:\s*-\s*$/.test(speed.data)||!/^\s*:\s*tue en un coup\s*$/i.test(damage.data)||
       !line(speed.nextSibling)||!line(damage.nextSibling))return;
    const cap=step(damage),box=step(cap),skill=box?.querySelector?.('ul > li');
    if(!is(cap,header)||trim(cap.textContent)!=='capacités spéciales'||!is(box,'div.sans_br')||
       !visibleMarker(box,root)||!skill||skill.attributes.length||!simpleTitle(skill.firstChild)||
       !is(skill.lastChild,'strong')||!/^\{bloquée\}$/i.test(skill.lastChild.textContent.trim())||
       !skill.querySelector('span > strike')||unsafe([box]))return;
    saveRepair(root,()=>skill.removeAttribute('class'));
    skill.className='capacité_spéciale bloquée';
    writtenValue(root,speed,'vitesse','-');
    writtenValue(root,damage,'dégâts',damage.data.replace(/^\s*:\s*/,'').trimEnd());
  }
  function repairScopedNestedArena(root){
    if(!exactTurn(root,'arene'))return;
    const visible=n=>n&&!n.closest('code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]')&&!concealed(n,root);
    const title=root.querySelector('.titre'),outer=title?.parentElement,main=outer?.parentElement;
    if(!is(title,'div.titre')||!is(outer,'li.capacité_spéciale')||!is(main,'div')||!visible(title)||
       !isCombatTitle(title.textContent)||!is(outer.firstElementChild,'em')||
       Array.from(outer.children).filter(n=>is(n,'.titre')).length!==1)return;
    const children=Array.from(outer.childNodes),start=children.indexOf(title),tail=children.slice(start);
    if(start<1||!tail.length||!children.slice(0,start).some(n=>n.nodeType===3&&n.data.trim())||unsafe(tail))return;
    const hp=Array.from(outer.querySelectorAll(vital)).filter(visible);
    if(hp.length!==2||hp[0].parentElement!==outer||hp[1].parentElement===outer||!bareName(hp[0].previousElementSibling)||!bareName(hp[1].previousElementSibling))return;
    const caps=Array.from(outer.querySelectorAll(header)).filter(n=>/^capacités?(?: spéciales?)?$/.test(trim(n.textContent)));
    if(caps.length!==2)return;
    const firstList=step(caps[0]),secondList=step(caps[1]);
    if(!is(firstList,'ul')||!is(secondList,'ul')||firstList.parentElement!==outer||secondList.parentElement!==hp[1].parentElement)return;
    const shell=firstList.nextElementSibling;
    if(!is(shell,'em,i')||shell.attributes.length||!shell.contains(hp[1])||!shell.contains(secondList))return;
    const saved=new Map();const remember=n=>{if(!saved.has(n))saved.set(n,Array.from(n.childNodes))};
    function flattenList(n){
      const out=[];remember(n);
      for(const kid of n.childNodes){
        if(is(kid,liSelector)||line(kid)||blank(kid)){out.push(kid);continue;}
        if(!is(kid,'em,i,span')||kid.attributes.length||!kid.querySelector(liSelector))return null;
        const f=flattenList(kid);if(!f)return null;out.push(...f);
      }
      return out;
    }
    const firstItems=flattenList(firstList);
    if(!firstItems||firstItems.filter(n=>is(n,liSelector)).length<2||
       firstItems.some(n=>n.nodeType===1&&n.querySelector(vital+','+fast+',.dégâts,.titre,.combat-séparation')))return;
    let body=shell;
    while(body!==hp[1].parentElement){
      remember(body);
      if(body.children.length!==1||!is(body.firstElementChild,'em,i')||body.firstElementChild.attributes.length||
         !Array.from(body.childNodes).every(n=>n===body.firstElementChild||blank(n)))return;
      body=body.firstElementChild;
    }
    remember(body);
    const bodyParts=Array.from(body.childNodes);
    if(bodyParts.filter(n=>is(n,'.combat-séparation')).length!==1||!bodyParts.includes(secondList)||unsafe(bodyParts))return;
    remember(outer);remember(main);
    saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids)});
    outer.after(...tail);
    firstList.replaceChildren(...firstItems);
    shell.replaceWith(...bodyParts);
  }
  const clanLabels=new WeakSet();
  function repairHistoricBattles(root){
    const clan=archiveHas(root,'clanAccromentules');
    if(!clan&&!archiveHas(root,'duelEquinoxe')||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,doc=root.ownerDocument;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    const health=Array.from(frame.querySelectorAll(vital));
    if(!clan){
      if(health.length!==2||health.some((hp,i)=>hp.parentElement!==frame||!visibleMarker(hp,root)||
         !legacyTriplet(hp)||!visibleMarker(hp.previousElementSibling,root)||hp.previousElementSibling.textContent!==['@Equinoxe','@Ghûrdin'][i]))return;
      const vs=range(...health).filter(n=>n.nodeType===3&&n.data.trim()==='VS');
      const marker=vs[0];
      if(vs.length!==1||rawProtected?.has(marker)||!line(marker.previousSibling)||!line(marker.nextSibling)||
         step(marker)!==health[1].previousElementSibling)return;
      const unmarked=health.map(hp=>step(legacyTriplet(hp).last));
      if(unmarked.some(n=>!is(n,header)||trim(n.textContent)!=='capacités spéciales'||!visibleMarker(n,root)))return;
      for(const label of unmarked)duelUnmarked.add(label);
      saveRepair(root,()=>{for(const label of unmarked)duelUnmarked.delete(label)});
      const divider=doc.createElement('div');
      divider.className='combat-séparation';divider.textContent=marker.data;
      saveRepair(root,()=>divider.replaceWith(marker));
      marker.replaceWith(divider);
      return;
    }
    const title=frame.firstElementChild;
    if(!is(title,'div.titre')||!visibleMarker(title,root)||title.children.length||
       !/^Combat contre le clan des Accromentules\s+\(T[123]\)$/.test(title.textContent))return;
    const lists=Array.from(frame.querySelectorAll('ul'));
    const names=Array.from(frame.querySelectorAll('span.naga,span.stryge-noir,span.arachnides,span.Golem,span.bestiaire-nom'));
    const dead=names[4]?.nextSibling;
    const fallen=dead?.nodeType===3&&/^\s*:\s*MORT\s*$/.test(dead.data)&&line(dead.nextSibling)&&!rawProtected?.has(dead);
    if(names.length!==5||health.length!==(fallen?4:5)||names.some((n,i)=>
       n.children.length||n.attributes.length!==1||!visibleMarker(n,root)||
       n.textContent!==['Equinoxe','Garràn','Accromentule','Accromentule','Golem Asstèk'][i]||
       (i!==4||!fallen)&&(n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||
        n.nextSibling.nextSibling!==health[i]||!visibleMarker(health[i],root))))return;
    if(lists.length!==0&&!/\(T[12]\)$/.test(title.textContent)||!lists.length&&!/\(T3\)$/.test(title.textContent))return;
    if(names.some((n,i)=>n.className!==['naga','stryge-noir','arachnides','arachnides','Golem'][i]&&
       !(i>=2&&!lists.length&&n.className==='bestiaire-nom')))return;
    const labels=[];
    for(const [i,n] of names.entries()){
      const hp=health[i]||dead;
      if(health[i]&&(hp.children.length||!/^\d+$/.test(hp.textContent)))return;
      let end=hp;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||stat(value)!==field||value.children.length||
           !/^\d+$/.test(value.textContent)||!visibleMarker(value,root)||!visibleMarker(label,root)||
           !range(end,label).some(line)||label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data))return;
        end=value;
      }
      const label=step(end);
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||
         n.parentElement!==label.parentElement)return;
      labels.push(label);
    }
    if(lists.length){
      if(lists.length!==6||lists.some((ul,i)=>ul.attributes.length||!visibleMarker(ul,root)||
         ul.children.length!==(i?1:4)||ul.parentElement!==(i>=3?lists[i-1].firstElementChild:frame)||
         !Array.from(ul.childNodes).every(n=>is(n,'li')&&!n.attributes.length))||
         lists[2].querySelector('em')?.textContent!=='Célérité'||
         lists[2].querySelectorAll('div.bestiaire-séparation:empty').length!==1||
         lists.slice(3).some((ul,i)=>ul.querySelector('em')?.textContent!==(i===2?'Danse du Soleil':'Venin')||
           !Array.from(ul.firstChild.children).some(n=>is(n,header)&&trim(n.textContent)==='butin')))return;
    }
    for(const label of labels)clanLabels.add(label);
    saveRepair(root,()=>{for(const label of labels)clanLabels.delete(label)});
    rememberChildren(root,frame,...frame.querySelectorAll('li'));
    for(const ul of lists){
      const nodes=[];
      for(const li of ul.children){
        if(!line(li.firstChild)&&!line(nodes.length?nodes.at(-1):ul.previousSibling))nodes.push(doc.createElement('br'));
        nodes.push(...li.childNodes);
      }
      ul.replaceWith(...nodes);
    }
    if(fallen){
      const hp=doc.createElement('strong');hp.className='vitalité';hp.textContent='MORT';
      dead.replaceWith(doc.createTextNode(' : '),hp);
    }
    for(const name of names){
      if(is(name,'.bestiaire-nom'))continue;
      const strong=doc.createElement('strong');strong.className=name.className;strong.textContent=name.textContent;
      name.replaceWith(strong);
    }
  }
  function clanStatuses(rows){
    return rows.map(row=>{
      if(!row.parts)return row;
      const parts=row.parts,mark=parts.at(-1),used=parts.at(-2);
      if(mark?.nodeType===3&&/^\s*\}\s*$/.test(mark.data)&&is(used,'strong')&&!used.attributes.length&&
         used.textContent==='Utilisée'&&!used.children.length&&parts.at(-3)?.nodeType===3&&
         /\{\s*$/.test(parts.at(-3).data))return {parts,used:true};
      if(mark?.nodeType===3&&/\(Bloqué\)\s*$/.test(mark.data)&&is(parts[0],'em')&&
         /^(?:Venin|Danse du Soleil)$/.test(parts[0].textContent))return {parts,blocked:true};
      return {...row,unknown:true};
    });
  }
  function repairFieldNames(root,duel=false){
    if(!exactTurn(root,duel?'defiHildegarda':'libellesFiche')||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital));
    const fighters=duel?['ragnör lüpusànghrën','hildegardä']:['sylhsilscesth','izzirszaaz',"élémentaire d'air"];
    if(heads.length!==fighters.length)return;
    const block=heads[0].parentElement,changes=[];
    if(block!==root&&block.parentElement!==root)return;
    const labels=duel?'strong':'strong.fiche-champ';
    const match=(n,kind)=>is(n,labels)&&!n.children.length&&n.attributes.length===(duel?0:1)&&
      trim(n.textContent)===kind&&visibleMarker(n,root);
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      if(hp.parentElement!==block||!bareName(name)||key(name.textContent)!==fighters[i]||
         !visibleMarker(name,root)||!line(name.previousSibling)||step(name)!==hp||
         !match(sl,'vitesse')||!match(dl,'dégâts')||!line(sl.previousSibling)||!line(dl.previousSibling)||
         stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         [hp,speed,damage].some(n=>!visibleMarker(n,root)||n.children.length||!/^\d+$/.test(n.textContent)||
           n.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.previousSibling.data)))return;
      changes.push(sl,dl);
      if(!duel){
        const label=step(damage);
        if(!match(label,'capacités spéciales')||!is(step(label),liSelector))return;
        changes.push(label);
      }
      rows.push({name,hp,sl,speed,dl,damage});
    }
    if(duel){
      const divider=step(rows[0].damage),prior=block.querySelectorAll('div.bestiaire-séparation');
      if(prior.length!==1||prior[0].parentElement!==block||prior[0].childNodes.length||!visibleMarker(prior[0],root)||
         !(prior[0].compareDocumentPosition(heads[0])&4)||divider?.nodeType!==3||divider.data.trim()!=='---'||
         !line(divider.previousSibling)||!line(divider.nextSibling)||step(divider)!==rows[1].name||
         step(rows[1].damage)||!is(rows[0].name,'strong.thérianthrope')||!is(rows[1].name,'strong.hybride')||
         rows.some(r=>unsafe(range(r.name,r.damage))||range(r.name,r.damage).length!==11))return;
      try{
        for(const label of changes){
          saveRepair(root,()=>label.removeAttribute('class'));
          label.className='bestiaire-champ';
        }
        const cards=rows.map(({name,hp,sl,speed,dl,damage})=>build({
          name,nodes:range(name,damage),parents:[],health:readField(hp,null,'vitalité'),
          fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')],none:true,out:ko(effective(hp))
        }));
        return finishArchive(root,cards);
      }catch(error){restore(root);throw error;}
    }
    const rules=block.querySelectorAll('div.bestiaire-séparation');
    if(rules.length!==1||!visibleMarker(rules[0],root)||!versus(rules[0].textContent)||
       !(heads[1].compareDocumentPosition(rules[0])&4)||!(rules[0].compareDocumentPosition(heads[2])&4))return;
    for(const label of changes){
      const old=label.getAttribute('class');
      saveRepair(root,()=>old===null?label.removeAttribute('class'):label.setAttribute('class',old));
      label.className='bestiaire-champ';
    }
  }
  const expeditions=new WeakMap();
  function expeditionProof(root,heads,dividers){
    if(heads.length<2)return false;
    const skarn=exactTurn(root,'vaguesSkarniennes');
    if(!skarn&&!exactTurn(root,'donjonTempete')||!newFormatAllowed(root))return false;
    const titles=Array.from(root.querySelectorAll('div.titre,div.titre2')).filter(n=>visibleMarker(n,root));
    const [title,event,players,loot]=titles,block=title?.parentNode;
    if(!block||block!==root&&block.parentNode!==root||titles.some(n=>n.parentNode!==block||n.children.length)||
       !is(title,'div.titre'))return false;
    const before=(a,b)=>a.parentNode===b.parentNode&&!!(a.compareDocumentPosition(b)&4);
    let divider,actors;
    if(skarn){
      const rules=Array.from(block.children).filter(n=>is(n,'hr'));
      if(titles.length!==1||!/^expédition contre les skarniens - vague [12]$/.test(trim(title.textContent))||
         rules.length!==1||rules[0].attributes.length||!visibleMarker(rules[0],root))return false;
      divider=rules[0];
      actors=heads.filter(v=>before(title,v)&&is(v.previousElementSibling,'strong.bestiaire-nom')&&
        visibleMarker(v.previousElementSibling,root)&&step(v.previousElementSibling)===v);
      if(!actors.some(v=>before(v,divider))||!actors.some(v=>before(divider,v)))return false;
    }else{
      if(titles.length!==4||trim(title.textContent)!=='la grotte sous-marine de la tempête'||
         ![event,players,loot].every(n=>is(n,'div.titre2'))||!/^[eé]vénement$/.test(trim(event.textContent))||
         trim(players.textContent)!=='joueurs / fiche de combat'||trim(loot.textContent)!=='butins amassés'||
         dividers.length!==1)return false;
      divider=dividers[0];
      actors=heads.filter(v=>before(players,v)&&before(v,divider)&&bareName(v.previousElementSibling)&&
        visibleMarker(v.previousElementSibling,root));
      if(!before(divider,loot)||actors.length<2)return false;
    }
    expeditions.set(root,{skarn,actors:new Set(actors),divider,loot});
    saveRepair(root,()=>expeditions.delete(root));
    return true;
  }
  function dungeonHeading(hp,root){
    const section=expeditions.get(root);
    if(!section||section.skarn||!section.actors.has(hp))return;
    const name=hp.previousElementSibling,qualifier=name.nextSibling;
    if(qualifier?.nodeType!==3||qualifier.nextSibling!==hp||!line(name.previousSibling)||
       !/^\s*\((?:[1-9]\d?|Compagnon|Invocation)\)\s*:\s*$/i.test(qualifier.data))return;
    return {start:name,name,end:hp,parents:[],out:ko(effective(hp)),qualifier};
  }
  function skarnEffects(root,hp,prior,first){
    if(first?.nodeType!==3||!/^\s*×\s*$/.test(first.data)||!line(first.previousSibling))return;
    const section=expeditions.get(root);
    if(!section?.skarn||!section.actors.has(hp))return;
    const rows=[];
    let next=first,last=prior;
    while(next?.nodeType===3&&/^\s*×\s*$/.test(next.data)){
      const title=next.nextSibling;
      if(!is(title,'em')||title.attributes.length||title.children.length||!visibleMarker(title,root)||
         !title.textContent.trim()||title.nextSibling?.nodeType!==3||
         !/^\s*(?:\([^()\n]{1,60}\)\s*)?:/.test(title.nextSibling.data))return {none:true,last:prior,partial:true};
      const parts=[];
      for(let n=next;n&&!line(n);n=n.nextSibling){
        if(parts.length>=12||n.nodeType!==3&&!(is(n,'em,strong,span')&&!n.attributes.length&&
           (!n.children.length||is(n,'span')&&n.childNodes.length===1&&is(n.firstChild,'strike')&&
            !n.firstChild.attributes.length&&!n.firstChild.children.length)))return {none:true,last:prior,partial:true};
        parts.push(n);
      }
      last=parts.at(-1);
      const used=is(last,'strong')&&/^\{utilisée?\}$/i.test(last.textContent.trim());
      const content=parts.slice(2,used?-1:undefined).map(n=>n.textContent).join('');
      if(!/:\s*\S/.test(content))return {none:true,last:prior,partial:true};
      rows.push({parts,used,unknown:!used});
      next=step(last);
    }
    const label=hp.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    return {label,last,rows};
  }
  function repairFjords(root){
    if(!exactTurn(root,'gnomesFjords')||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital));
    const names=['dame ara','yọr','brelok, roi du clan bibelot','gnome sorcier',
      ...'abcdef'.split('').map(s=>'gnome des fjords '+s)];
    if(heads.length!==names.length||heads.some((hp,i)=>!visibleMarker(hp,root)||!bareName(hp.previousElementSibling)||
       !visibleMarker(hp.previousElementSibling,root)||key(hp.previousElementSibling.textContent)!==names[i]))return;
    const actor=heads[0],block=actor.parentElement;
    if(!archiveProof(root)||block!==root&&block.parentElement!==root)return;
    const shellOf=hp=>{
      const bar=hp.parentElement,shell=bar.parentElement;
      return is(bar,'strike')&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&
        shell.childNodes.length===1&&shell.parentElement===block&&!unsafe([shell])?shell:null;
    };
    const first=shellOf(heads[4]),gap=first?.firstChild.firstChild;
    if(first&&line(gap)&&!gap.attributes.length&&gap.nextSibling===heads[4].previousElementSibling&&
       heads[4].textContent==='0'&&first.querySelectorAll(vital).length===1){
      saveRepair(root,()=>first.firstChild.prepend(gap));first.before(gap);
    }
    const last=shellOf(heads[8]);
    if(last&&shellOf(heads[9])===last)splitFjordPair(root,last,heads.slice(8));
  }

  function splitFjordPair(root,shell,heads){
    const bar=shell.firstChild,tail=bar.lastChild;
    if(tail?.nodeType!==3||tail.data!=='[')return;
    const groups=[];
    let cursor=bar.firstChild;
    for(const hp of heads){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      if(name!==cursor||step(name)!==hp||!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent)||!visibleMarker(n,root)))return;
      const parts=range(name,damage);
      if(parts.length!==11||parts.some(n=>n.nodeType===3?!blank(n):!visibleMarker(n,root)))return;
      groups.push(parts);cursor=step(damage);
    }
    if(cursor!==tail)return;
    const boxes=[],kids=Array.from(bar.childNodes);
    saveRepair(root,()=>{for(const box of boxes)box.remove();bar.replaceChildren(...kids);});
    for(const parts of groups){
      const box=root.ownerDocument.createElement('div');
      box.className='combat-vaincu';boxes.push(box);shell.before(box);box.append(...parts);
    }
  }
  function repairIsonade(root){
    const opened=exactTurn(root,'listesIsonade');
    if((!opened&&!exactTurn(root,'libellesIsonade'))||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre'),title=titles[0],block=title?.parentElement;
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||
       block!==root&&block.parentElement!==root)return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(heads.length!==3||!(title.compareDocumentPosition(heads[0])&4))return;
    if(opened){
      if(trim(title.textContent)==='intruses contre isonade')splitIsonadeLists(root,block,heads);
      return;
    }
    if(!/^(?:début du )?combat garzvorgh, dranosh - isonade - t[1-4]$/.test(trim(title.textContent)))return;
    const names=heads.map(hp=>hp.previousElementSibling);
    const expected=['dranosh','garzvorgh dit "kalevala"','isonade'];
    if(heads.some((hp,i)=>hp.parentElement!==block||!is(names[i],i===2?'strong.créature':'strong.peau-verte')||
       names[i].children.length||names[i].attributes.length!==1||key(names[i].textContent)!==expected[i]||
       !visibleMarker(names[i],root)||!visibleMarker(hp,root)||!line(names[i].previousSibling)))return;
    const rules=block.querySelectorAll('div.bestiaire-séparation'),divider=rules[0],enemy=step(divider);
    if(rules.length!==1||divider.parentElement!==block||divider.childNodes.length||!visibleMarker(divider,root)||
       !is(enemy,'u')||enemy.attributes.length||trim(enemy.textContent)!=='ennemi'||
       enemy.nextSibling?.nodeType!==3||!/^\s*[!:]\s*$/.test(enemy.nextSibling.data)||step(enemy.nextSibling)!==names[2])return;
    const limits=[names[1],divider,null];
    const plans=heads.map((hp,i)=>isonadeFields(root,hp,names[i],i,limits[i]));
    if(!plans.some(Boolean))return;
    rememberChildren(root,block);
    for(const plan of plans){
      if(!plan){partialArchives.add(root);continue;}
      const {labels,hp,note,bonus,rows}=plan;
      if(note)hp.append(note);
      for(const source of labels){
        const label=root.ownerDocument.createElement('span');
        label.className='bestiaire-champ';label.textContent=source.data;
        source.replaceWith(label);
        if(source!==bonus)continue;
        const list=root.ownerDocument.createElement('ul');
        label.after(list);
        for(const parts of rows){
          const item=root.ownerDocument.createElement('li');
          item.dataset.fdcLegacyState='unknown';
          item.append(...parts);list.append(item);
        }
      }
    }
  }

  function isonadeFields(root,hp,name,index,limit){
    const colon=name.nextSibling;
    if(colon?.nodeType!==3||colon.nextSibling!==hp||!/^\s*:\s*$/.test(colon.data))return;
    const numeric=(n,kind)=>stat(n)===kind&&n.attributes.length===1&&!n.children.length&&
      /^\d+$/.test(n.textContent)&&visibleMarker(n,root);
    if(!numeric(hp,'vitalité'))return;
    const note=hp.nextSibling?.nodeType===3?hp.nextSibling:null;
    if(note&&(index!==2||note.data.trim()!=='[Touchable seulement par les C.C]'))return;
    const labels=[];
    let br=(note||hp).nextSibling;
    for(const kind of ['aura','vitesse','dégâts','bonus']){
      const label=br?.nextSibling;
      if(!line(br)||br.attributes.length||label?.nodeType!==3)return;
      if(kind==='aura'&&(index!==1||trim(label.data)!=='aura'))continue;
      if(trim(label.data)!==kind||!/:\s*$/.test(label.data))return;
      labels.push(label);
      if(kind==='bonus')break;
      const value=label.nextSibling;
      if(!numeric(value,kind))return;
      br=value.nextSibling;
    }
    const bonus=labels.at(-1),rows=isonadeEffects(bonus,index,limit,root);
    if(rows)return {labels,hp,note,bonus,rows};
  }

  function isonadeEffects(bonus,index,limit,root){
    const titles=[['aura du berserker','kama'],['voleur',"boussole d'exploration",'pickpocket','trident abyssal','menpō','björgh'],
      ['caché sous les vagues','avis de tempête']][index];
    const rows=[];
    let first=bonus.nextSibling,last;
    for(const expected of titles){
      const parts=[];
      for(let n=first;n&&!line(n);n=n.nextSibling){
        if(parts.length>=5||n===limit)return;
        parts.push(n);
      }
      const bar=is(first,'span')&&first.childNodes.length===1&&is(first.firstChild,'strike')?first.firstChild:null;
      const title=bar?bar.firstChild:first;
      if(!is(title,'i')||title.children.length||trim(title.textContent)!==expected||!visibleMarker(title,root)||
         bar&&parts.length!==1||unsafe(parts))return;
      const text=title.nextSibling;
      if(text?.nodeType!==3)return;
      if(expected==='björgh'){
        const box=parts[2];
        if(parts.length!==3||text.data.trim()!==':'||!is(box,'dl.codebox.spoiler')||
           trim(box.firstElementChild?.textContent||'')!=='spoiler'||!box.querySelector('.spoiler_content')||
           box.querySelector('li,ul,ol,blockquote,form,script,.vitalité,.dégâts,.vitesse'))return;
      }else{
        if(!bar&&parts.length!==2||parts.some(n=>is(n,'dl')))return;
        if(expected==='menpō'?!bar||!/^\s*\(.+\)\s*$/.test(text.data):!/^\s*:\s*\S/.test(text.data))return;
      }
      if(parts.some(n=>n.nodeType!==3&&!is(n,'dl.codebox.spoiler')&&[n,...n.querySelectorAll('*')].some(
         child=>!is(child,'span,i,strike')||child.attributes.length)))return;
      rows.push(parts);
      last=parts.at(-1);first=last.nextSibling?.nextSibling;
    }
    if(step(last)!==limit)return;
    return rows;
  }

  function splitIsonadeLists(root,block,heads){
    const items=Array.from(block.children).filter(n=>is(n,liSelector));
    if(items.length!==12||heads[0].parentElement!==block||!is(heads[0].previousElementSibling,'strong.peau-verte')||
       key(heads[0].previousElementSibling.textContent)!=='lashgob'||!legacyTriplet(heads[0]))return;
    const plans=[];
    for(const [hp,item,title,id] of [[heads[1],items[4],'contrecoup','yọr'],[heads[2],items[9],'augure des aurores','isonade']]){
      const triplet=legacyTriplet(hp),name=triplet?.name,label=step(triplet?.last);
      if(!triplet||hp.parentElement!==item||key(name.textContent)!==id||!is(name,id==='isonade'?'strong.bestiaire-nom':'strong.géant')||
         !is(item.firstElementChild,'em')||item.firstElementChild.attributes.length||trim(item.firstElementChild.textContent)!==title||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)||
         !is(step(item),liSelector)||item.querySelector('ul,ol,li,blockquote,q,code,pre,form')||
         concealed(item,root,true)||unsafe([item]))return;
      const boxes=item.querySelectorAll('dl.codebox.spoiler');
      if(id==='isonade'){
        if(boxes.length!==1||boxes[0].parentElement!==item||!boxes[0].querySelector('.spoiler_content')||
           trim(boxes[0].firstElementChild?.textContent||'')!=="l'effet dépend du tour")return;
      }else if(boxes.length)return;
      const start=id==='isonade'?step(name,'previousSibling'):name;
      if(start!==name&&(!is(start,'div.combat-séparation')||!versus(start.textContent)||start.children.length||
         step(start,'previousSibling')!==boxes[0]))return;
      if(!line(start.previousSibling)||actorExample(range(item.firstChild,start)))return;
      const tail=range(start,item.lastChild);
      if(!tail.includes(hp)||!tail.includes(label)||tail.some(n=>n.nodeType===1&&
         (n.children.length||concealed(n,root,true)||!line(n)&&n!==start&&n!==name&&!is(n,header)&&!stat(n))))return;
      plans.push({item,tail});
    }
    for(const {item,tail} of plans){
      saveRepair(root,()=>item.append(...tail));item.after(...tail);
    }
  }
  function prepareKanaan(root){
    if(!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones)||
       rawOpening.test(frame.textContent))return;
    const titles=frame.querySelectorAll('div[align="center"]'),title=titles[0];
    if(titles.length!==1||title.parentElement!==frame||!visibleMarker(title,root)||title.children.length!==2||
       !/^(?:début du )?combat .+ vs créatures de kanaan(?: - t[1-9]\d?)?$/.test(key(title.textContent)))return;
    const [players,opponents]=title.children;
    const simple=n=>is(n,'strong')&&!n.attributes.length&&!n.children.length&&visibleMarker(n,root);
    if(!simple(players)||!simple(opponents)||key(opponents.textContent)!=='créatures de kanaan')return;
    const names=key(players.textContent).split(' & ');
    if(names.length!==2||names[0]===names[1]||names.some(n=>!/^[\p{L}][\p{L}’' -]{1,60}$/u.test(n)))return;
    const members=Array.from(frame.children).filter(n=>simple(n)&&line(n.nextSibling));
    if(members.length!==5||!/^[-]{10,}$/.test(members[2].textContent)||
       key(members[0].textContent)!==names[0]||key(members[1].textContent)!==names[1]||
       fold(key(members[3].textContent))!=='elementaire de feu'||key(members[4].textContent)!=='cuirassé de basalte')return;
    const typed=(n,color)=>is(n,'font')&&n.getAttribute('color')===color&&n.attributes.length===1&&
      !n.children.length&&/^\d{1,8}$/.test(n.textContent.trim())&&visibleMarker(n,root);
    const total=(a,b)=>range(a,b).filter(n=>typed(n,'orange')&&n.previousSibling?.nodeType===3&&
      /^vitesse de l['’]équipe\s*:\s*$/i.test(n.previousSibling.data.trim())&&line(n.nextSibling)).length===1;
    if(!total(title,members[0])||!total(members[2],members[3]))return;
    const gaps=[];
    for(const [i,name] of members.entries()){
      if(i===2)continue;
      const br=name.nextSibling,hp=br.nextSibling;
      if(br.attributes.length||!line(name.previousSibling)||!typed(hp,'green')&&
         !(i>2&&hp?.nodeType===3&&/^MORT$/.test(hp.data.trim())))return;
      let next=hp.nextSibling;
      if(i<2&&next?.nodeType===3&&/^\(avec le malus de terrain\)$/i.test(next.data.trim()))next=next.nextSibling;
      for(const [kind,color] of [['vitesse','orange'],['dégâts','red']]){
        const label=next?.nextSibling;
        if(!line(next)||label?.nodeType!==3||trim(label.data)!==kind||!typed(label.nextSibling,color))return;
        next=label.nextSibling.nextSibling;
      }
      if(!line(next))return;
      gaps.push(br);
    }
    rememberChildren(root,frame);
    for(const br of gaps)br.replaceWith(' : ');
    return {enemies:new Set(members.slice(3)),fire:members[3],players:new Set(members.slice(0,2))};
  }
  function kanaanPower(seq,index,rowEnd,safeSkill,capLabel,kanaan){
    const row=seq[index],next=seq[index+1];
    if(!row||!/^(?:bonus|capacités spéciales)\s*:/i.test(row.text))return;
    const partial={last:rowEnd,none:true,partial:true};
    const actor=seq[index-3]?.nodes[0],nodes=row.nodes,first=nodes[0],parts=nodes.map(archiveCopy);
    if(!nodes.every(safeSkill))return partial;
    if(is(first,'u')){
      if(actor!==kanaan.fire||first.attributes.length||first.children.length||trim(first.textContent)!=='capacités spéciales'||
         nodes[1]?.nodeType!==3||!/^\s*:\s*$/.test(nodes[1].data)||!is(nodes[2],'i')||
         trim(nodes[2].textContent)!=='flamboiement'||!/^butin\s*:/i.test(next?.text))return partial;
      parts.splice(0,2);
    }else{
      if(!kanaan.players.has(actor)||first?.nodeType!==3||!/^bonus\s*:/i.test(first.data.trim())||next?.text)return partial;
      parts[0].data=first.data.replace(/^\s*bonus\s*:\s*/i,'');
    }
    const effect=parts.map(n=>n.textContent).join('').trim();
    if(/^flamboiement/i.test(effect)!==(actor===kanaan.fire)||
       !/^(?:(?:bracelet argenté|flamboiement)\s*:\s*\S.{1,350}|- 25% de dégâts subis sur la première attaque subie(?: \[Utilisé\])?)$/i.test(effect))return partial;
    return {last:nodes.at(-1),rows:[{...legacyStateFlags(effect),parts}],label:capLabel()};
  }
  function repairBookDuel(root){
    if(!exactTurn(root,'duelLivre')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,doc=root.ownerDocument,title=frame?.querySelector('div.titre');
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||!visibleMarker(title,root)||title.parentElement!==frame||
       frame.querySelector(reservedZones)||rawOpening.test(frame.textContent)||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll(legacyRule).length!==1||
       !/^\[duel\] .+ - .+ : tour [1-5]$/i.test(trim(title.textContent))||
       Array.from(frame.querySelectorAll('*')).some(n=>!is(n,'div,br,strong,span,strike,li,em,u,i')||concealed(n,frame,true)))return;
    const hp=Array.from(frame.querySelectorAll(vital));
    if(hp.length!==4||frame.querySelectorAll(fast).length!==4||frame.querySelectorAll('.dégâts').length!==4)return;
    const actors=hp.map(n=>n.previousElementSibling);
    const [player,fox,rival,bear]=actors;
    if(!is(player,'strong.abyssal')||player.parentElement!==frame||!is(rival,'strong.elfe')||
       !is(bear,'strong.invocation')||!is(fox,'strong')||fox.attributes.length||fox.childNodes.length!==1||
       !is(fox.firstChild,'span.invocation')||!actors.every(n=>n.textContent.trim()&&n.textContent.length<=60))return;
    const item=fox.parentElement,last=bear.parentElement,divider=frame.querySelector(legacyRule);
    const edge=item.parentElement===frame?item:item.parentElement;
    if(!is(item,liSelector)||item!==rival.parentElement||item!==divider.parentElement||
       !is(divider,'div')||divider.childNodes.length||step(divider)!==rival||
       edge.parentElement!==frame||edge!==item&&(!is(edge,'span')||edge.attributes.length||
       edge.childNodes.length!==3||!is(edge.firstChild,'strike')||edge.firstChild.childNodes.length||
       !is(item.nextSibling,liSelector)||item.nextSibling!==edge.lastChild)||
       last!==frame&&(!is(last,liSelector)||last.parentElement!==frame||last!==frame.lastElementChild))return;
    const rapid=n=>is(n,'li.capacité_spéciale')&&trim(n.querySelector('em')?.textContent||'')==='rapidité';
    if(!rapid(item)||last!==frame&&!rapid(last)||!line(fox.previousSibling)||!line(bear.previousSibling))return;
    const measure=n=>!n.children.length&&/^\d{1,8}(?:[+−-](?:\d{1,8}|HYDRO)){0,8}(?:=\d{1,8})?$/.test(n.textContent.trim());
    const labels=[];
    for(const [i,name] of actors.entries()){
      if(step(name)!==hp[i]||!measure(hp[i])||!/^\s*:\s*$/.test(range(name,hp[i]).slice(1,-1).map(n=>n.textContent).join('')))return;
      let end=hp[i];
      for(const field of i===0?['aura','vitesse','dégâts']:['vitesse','dégâts']){
        const label=step(end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==(field==='aura'?'aura exaltée':field)||
           stat(value)!==field||!measure(value))return;
        end=value;
      }
      const label=step(end);
      if(!is(label,i===1?'u':header)||trim(label.textContent)!=='capacités spéciales'||label.children.length)return;
      labels.push(label);
    }
    const [left,old,right,empty]=labels;
    const rage=step(old),description=rage?.nextSibling;
    if(!is(rage,'i')||rage.attributes.length||rage.children.length||trim(rage.textContent)!=='rage'||
       description?.nodeType!==3||!description.data.trim()||step(description)!==divider||
       empty.nextSibling?.nodeType!==3||!/^\s*:\s*\/\s*$/.test(empty.nextSibling.data)||step(empty.nextSibling))return;
    const suffix=step(right);
    if(suffix&&(!is(suffix,'span')||suffix.textContent.trim()||step(suffix)))return;
    const skills=Array.from(frame.querySelectorAll('li'));
    if(skills.length!==(last===frame?9:10)||skills[6]!==item||last!==frame&&skills[9]!==last||
       skills.some(li=>li.className!=='capacité_spéciale'||li.attributes.length!==1||li.parentElement.closest('li')))return;
    const rows=[...range(step(left),edge),...range(edge.nextSibling,last===frame?bear.previousSibling:last)];
    const included=[];
    function entry(n,depth=0){
      if(neutralBreak(n))return true;
      if(is(n,liSelector)){included.push(n);return true;}
      return depth<2&&is(n,'span,strike')&&!n.attributes.length&&Array.from(n.childNodes).every(child=>entry(child,depth+1));
    }
    if(!rows.every(n=>entry(n))||skills.some((n,i)=>included[i]!==n))return;

    rememberChildren(root,...new Set([frame,edge,item,last]));
    if(edge!==item)edge.after(item.nextElementSibling);
    edge.after(...range(fox,item.lastChild));
    if(last!==frame)last.after(...range(bear,last.lastChild));
    for(const li of skills){
      const first=li.firstElementChild;
      if(li.closest(strike)||is(first,strike)&&first.textContent.trim()===li.textContent.trim())
        decorate(li,'data-fdc-legacy-state','unknown');
    }
    saveRepair(root,()=>fox.removeAttribute('class'));
    fox.className='invocation';
    const caption=doc.createElement('span'),unknown=doc.createElement('li'),powers=doc.createElement('ul');
    caption.className='bestiaire-champ';old.before(caption);caption.append(old);
    unknown.className='capacité_spéciale';unknown.dataset.fdcLegacyState='unknown';
    rage.before(powers);powers.append(unknown);unknown.append(rage,description);
    for(const [label,until] of [[left,fox],[right,bear]]){
      const list=doc.createElement('ul'),nodes=range(step(label),until.previousSibling);
      until.before(list);list.append(...nodes);
    }
  }
  function repairNorth(root){
    const duo=archiveHas(root,'duoNord'),pair=archiveHas(root,'chichigas'),hunt=archiveHas(root,'chasseGnome');
    if(!(duo||pair||hunt)||!archiveContext(root)||!newFormatAllowed(root))return;
    const block=root.firstElementChild;
    if(!is(block,'div')||block.attributes.length||unsafe([block])||block.querySelector('blockquote,q,code,pre,form,iframe,.quote'))return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(heads.some(hp=>!visibleMarker(hp,root)||!visibleMarker(hp.previousElementSibling,root)||
       !(bareName(hp.previousElementSibling)||duo&&is(hp.previousElementSibling,'strong')&&!hp.previousElementSibling.attributes.length)||step(hp.previousElementSibling)!==hp))return;
    if(hunt)return repairCopiedGnome(root,block,heads);
    const names=duo?['Selsya Åsa','Ingvar','Chichiga A','Chichiga B','Chichiga C','Chichiga D','Chichiga E','Krkonoše A','Krkonoše B']:
      ['Yọr','Chichiga A','Chichiga B','Chichiga C'];
    if(heads.length!==names.length||heads.some((hp,i)=>hp.previousElementSibling.textContent.trim()!==names[i]))return;
    const parts=Array.from(block.children).filter(n=>is(n,'div'));
    const [title,divider]=parts,first=title?.firstChild;
    if(parts.length!==2||!visibleMarker(title,root)||!visibleMarker(divider,root)||divider.children.length||
       title.childNodes.length!==1||!range(title,heads[0]).length||!range(heads[duo?1:0],divider).length)return;
    if(duo){
      if(!is(title,'[align="center"]')||first.nodeType!==3||!/^Duo du Nord – Monstres de la Toundra tour 2$/i.test(first.data.trim())||
         !/^[-]+VERSUS[-]+$/.test(divider.textContent.trim())||!/^Le Duo du Nord débute le tour$/i.test(step(title)?.textContent.trim()))return;
    }else{
      const intro=step(title);
      if(first.localName!=='class="titre"'||first.attributes.length||first.children.length||
         !/^Yọr CONTRE les Chichigas(?: T3)?$/.test(first.textContent.trim())||!is(intro,'em')||
         !visibleMarker(intro,root)||intro.textContent.trim()!=='Yọr commence le combat'||!versus(divider.textContent))return;
    }
    const unmarked=[],labels=[],groups=[],bars=new Set();
    for(const [i,hp] of heads.entries()){
      if(i<(duo?2:1)){if(hp.parentElement!==block)return;continue}
      const parent=hp.parentElement,shell=parent.parentElement,name=hp.previousElementSibling;
      const speedTitle=step(hp),speed=step(speedTitle),damageTitle=step(speed),damage=step(damageTitle);
      const ability=step(damage),list=step(ability);
      if(!is(speed,'strong.vitesse')||!is(damage,'strong.dégâts')||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent.trim())||!visibleMarker(n,root))||
         !is(ability,header)||trim(ability.textContent)!=='capacités spéciales'||!visibleMarker(ability,root)||
         !(duo?is(list,'ul')&&list.querySelectorAll(liSelector).length===1:is(list,liSelector))||concealed(list,root,true)||
         list.querySelector('ol,ul,.vitalité,.dégâts,.vitesse,.titre,.bestiaire-champ,[hidden],[style]'))return;
      for(const [field,key] of [[speedTitle,'vitesse'],[damageTitle,'dégâts']]){
        if(trim(field.textContent)!==key)return;
        if(duo){
          if(field.nodeType!==3||!line(field.previousSibling)||!/:\s*$/.test(field.data))return;
          labels.push(field);
        }else if(!is(field,header)||!visibleMarker(field,root))return;
      }
      if(duo&&!name.attributes.length)unmarked.push(name);
      if(parent===block){if(!range(divider,name).length)return;continue}
      if(!is(parent,'strike')||parent.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         shell.parentElement!==block||!range(divider,shell).length||hp.textContent.trim()!=='0')return;
      const nodes=range(name,list);
      if(!nodes.length)return;
      bars.add(parent);const loot=step(list);
      if(duo&&loot?.nodeType===3&&/^Butin : .+/.test(loot.data))nodes.push(...range(list,loot).slice(1));
      groups.push({shell,nodes});
    }
    if(groups.length!==(duo?3:2)||bars.size!==(duo?3:1))return;
    const included=new Set(groups.flatMap(g=>g.nodes));
    for(const bar of bars)if(Array.from(bar.childNodes).some(n=>!included.has(n)&&!line(n)&&!blank(n)))return;
    rememberChildren(root,block,...bars);
    for(const n of [title,divider]){
      const tag=root.ownerDocument.createElement('div');
      tag.className=n===title?'titre':'combat-séparation';
      tag.textContent=n.textContent;n.replaceWith(tag);
    }
    for(const name of unmarked){
      saveRepair(root,()=>name.removeAttribute('class'));name.className='bestiaire-nom';
    }
    for(const field of labels){
      const label=root.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=field.data.split(':')[0].trim();
      field.replaceWith(label,' : ');
    }
    for(const {shell,nodes} of groups){
      const box=root.ownerDocument.createElement('div');
      box.className='combat-vaincu';shell.before(box);box.append(...range(nodes[0],nodes.at(-1)));
    }
    for(const bar of bars)bar.parentElement.remove();
  }

  function repairCopiedGnome(root,block,heads){
    const nodes=Array.from(block.childNodes).filter(n=>!line(n)&&!blank(n));
    const title=nodes[0],[vs,name,image,caption,family,description,stats,power,loot]=nodes.slice(-9);
    const text=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
    if(heads.length!==2||!text(title,/^Combat\s*:$/i)||!text(vs,/^VS$/i)||!is(heads[1].previousElementSibling,'strong.invocation')||
       heads.some(hp=>!legacyTriplet(hp)||!range(title,hp).length||!range(hp,vs).length)||
       !text(image,/^Image\s*:$/)||!text(caption,/^Description des Lieux .+/)||!text(family,/^Famille\s*:\s*.+/)||
       !text(description,/^Description\s*:\s*.+/)||!text(power,/^Capacité spéciale\s*:\s*Sorcier\s*:\s*.+/)||
       !text(loot,/^Butin\s*:\s*.+/)||stats?.nodeType!==3)return;
    const values=/^Statistiques de base\s*:\s*Vitalité\s*:\s*(\d+)\s*;\s*Vitesse\s*:\s*(\d+)\s*;\s*Dégâts\s*:\s*(\d+)$/.exec(stats.data.trim());
    const crossed=is(name,'span')&&!name.attributes.length&&name.childNodes.length===1&&is(name.firstChild,'strike')&&
      !name.firstChild.children.length&&!name.firstChild.attributes.length&&visibleMarker(name,root);
    if(!values||crossed!==(values[1]==='0')||!crossed&&name.nodeType!==3||name.textContent.trim()!=='Gnome sorcier')return;
    const element=(tag,cls,value)=>{
      const el=root.ownerDocument.createElement(tag);
      if(cls)el.className=cls;
      if(value)el.textContent=value;
      return el;
    };
    const field=t=>element('span','bestiaire-champ',t);
    const parts=[element('strong','bestiaire-nom',name.textContent),' : ',element('strong','vitalité',values[1]),
      element('br'),field('Vitesse'),' : ',element('strong','vitesse',values[2]),
      element('br'),field('Dégâts'),' : ',element('strong','dégâts',values[3])];
    const list=element('ul');
    list.append(element('li','capacité_spéciale',power.data.slice(power.data.indexOf(':')+1).trim()));
    parts.push(element('br'),field('Capacité spéciale'),' : ',list);
    rememberChildren(root,block);
    title.replaceWith(element('div','titre',title.data));vs.replaceWith(element('div','combat-séparation',vs.data));
    if(crossed){
      const box=element('div','combat-vaincu');box.append(...parts);name.replaceWith(box);
    }else name.replaceWith(...parts);
    stats.remove();power.remove();
  }
  function repairPartitions(root){
    if(!exactTurn(root,'partitionsHoly')||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre'),title=titles[0],block=title?.parentNode;
    if(titles.length!==1||block!==root&&block.parentNode!==root||!visibleMarker(title,root)||
       !/^doppel et holy contre le disciple(?: t[1-6])?$/.test(key(title.textContent)))return;
    const readable=n=>!n.closest(untouched)&&!concealed(n,root,true)&&readableChildren(n);
    const moves=[];
    for(const item of Array.from(block.children).filter(n=>is(n,liSelector))){
      const heads=Array.from(item.children).filter(n=>is(n,vital));
      if(!heads.length)continue;
      const hp=heads[0],name=hp.previousElementSibling;
      if(heads.length!==1||!bareName(name)||name.children.length||step(name)!==hp||
         !readable(name)||!readable(hp)||!line(name.previousSibling)||
         !/^(?:lune \(compagnon\)|bébé tigre des cavernes \(invocation(?: de lune)?\)|(?:phoenix|ondine) illusoire [^:]{1,72}|doppel|le disciple)$/.test(key(name.textContent)))return;
      const elements=range(name,item.lastChild).filter(n=>n.nodeType===1&&!line(n));
      const labels=elements.filter(n=>is(n,header)).map(n=>trim(n.textContent));
      if(labels.join('/')!=='vitesse/dégâts/capacités spéciales'||!elements.some(n=>stat(n)==='vitesse')||
         !elements.some(n=>stat(n)==='dégâts')||elements.some(n=>!readable(n)||
         !is(n,header)&&n!==name&&!stat(n))||unsafe(elements))return;
      const divider=item.querySelector('div.combat-séparation');
      if(divider&&(divider.parentNode!==item||step(divider)!==name||!simpleRule(divider)||
         !versus(divider.textContent)||!readable(divider)))return;
      const start=divider||name;
      if(!range(item.firstChild,start).slice(0,-1).some(n=>n.textContent.trim()))return;
      const dmg=step(elements.find(n=>is(n,header)&&trim(n.textContent)==='dégâts'));
      const bonus=dmg?.nextSibling?.nextSibling;
      const correction=key(name.textContent)==='bébé tigre des cavernes (invocation de lune)'&&
        is(dmg,'strong.vitesse')&&dmg.className==='vitesse'&&!dmg.children.length&&/^\d+$/.test(dmg.textContent)&&
        abilityText(dmg.nextSibling,/^\($/)&&stat(bonus)==='dégâts'&&!bonus.children.length&&
        /^\d+$/.test(bonus.textContent)&&abilityText(bonus.nextSibling,/^jusqu'au T9\)$/)&&
        line(bonus.nextSibling.nextSibling)?dmg:null;
      moves.push({item,start,name,divider,correction});
    }
    if(moves.length<3||moves.filter(m=>m.divider).length!==1||!moves.at(-1).divider||
       key(moves.at(-1).name.textContent)!=='le disciple'||key(moves.at(-2).name.textContent)!=='doppel')return;
    rememberChildren(root,block,...moves.map(m=>m.item));
    for(const {item,start,correction} of moves){
      if(correction){
        saveRepair(root,()=>{correction.className='vitesse'});
        correction.className='dégâts';
      }
      item.after(...range(start,item.lastChild));
    }
  }
  function frostQuest(root,title){
    if(!is(title,'div.titre')||title.children.length||title.textContent.trim()!=='[Quête]Une contrée glaciale'||
       !exactTurn(root,'queteGlaciale')||!newFormatAllowed(root))return false;
    return Array.from(title.parentElement.children).some(n=>is(n,'div.bestiaire-séparation')&&
      !n.children.length&&visibleMarker(n,root)&&versus(n.textContent));
  }
  function frostCompanion(name,hp,root){
    const tag=name.nextSibling;
    return is(name,'strong.hybride')&&name.textContent.trim()==='Diagoras'&&!name.children.length&&
      tag?.nodeType===3&&/^\s*\{Compagnon\}\s*:\s*$/.test(tag.data)&&tag.nextSibling===hp&&
      line(name.previousSibling)&&exactTurn(root,'queteGlaciale',true)&&newFormatAllowed(name);
  }
  function consecutiveNotes(val,kind){
    const n=val.nextSibling;
    if(n?.nodeType!==3||!line(n.nextSibling)||n.data.length>90||!n.data.includes(')'))return;
    const s=n.data.trim();
    let rule;
    if(kind==='vitalité'&&/^\(\+\d{1,8}\/t\) \(base : \d{1,8}\)$/.test(s))rule='baseEtBonus';
    if(kind==='vitalité'&&/^\(Avec les 10%\) \(\+\d{1,8}\/tour\)$/.test(s)||
       kind==='vitesse'&&/^\(Avec les 10%\) \(-\d{1,8}\/tour\)$/.test(s))rule='bonusUrua';
    if(kind==='vitalité'&&s==='[Invisible T1] (-400/t)'||
       kind==='dégâts'&&/^\(\d{1,8} T1(?: - puis \d{1,8} à la fin du T1)?\) \(-400\/t\)$/.test(s))rule='queteGlaciale';
    if(rule&&exactTurn(val.closest('.postbody'),rule,true)&&newFormatAllowed(val))return [n];
  }
  function repairQuests(root){
    for(const aura of root.querySelectorAll('strong.vitesse')){
      const label=step(aura,'previousSibling');
      if(!is(label,header)||trim(label.textContent)!=='aura'||!active(aura)||aura.closest('li,ol,ul')||
         aura.className!=='vitesse'||aura.children.length||!/^\d[\d\s]*(?:\([\d\s+−-]+\))?$/.test(aura.textContent.trim()))continue;
      const hp=step(label,'previousSibling'),speed=step(aura),v=step(speed),damage=step(v),d=step(damage);
      if(!is(hp,vital)||!bareName(step(hp,'previousSibling'))||
         !is(speed,header)||trim(speed.textContent)!=='vitesse'||stat(v)!=='vitesse'||
         !is(damage,header)||trim(damage.textContent)!=='dégâts'||stat(d)!=='dégâts'||
         ![hp,label,speed,v,damage,d].every(active)||unsafe(range(hp,d)))continue;
      if(!Array.from(hp.parentElement.children).some(n=>is(n,'div.titre')&&active(n)&&
         isCombatTitle(n.textContent)&&range(n,hp).length))continue;
      saveRepair(root,()=>{aura.className='vitesse'});
      aura.className='aura';
    }
    for(const title of root.querySelectorAll('div.titre')){
      if(!active(title)||title.closest('li,ol,ul')||title.textContent.length>180||unsafe([title])||
         !/^\[quête\]\s*\S/.test(key(title.textContent))||/\bbestiaire\b/i.test(title.textContent))continue;
      const block=title.parentElement;
      function inBlock(n){
        let parent=n.parentElement;
        while(parent!==block&&is(parent,'em')&&!parent.attributes.length)parent=parent.parentElement;
        return parent===block;
      }
      const seq=Array.from(block.querySelectorAll('div.titre,div.bestiaire-séparation,em,i,'+vital+','+header))
        .filter(n=>active(n)&&!n.closest('li,ul,ol'));
      const start=seq.indexOf(title),next=seq.findIndex((n,i)=>i>start&&is(n,'div.titre'));
      const section=seq.slice(start+1,next<0?undefined:next);
      const split=section.findIndex(n=>is(n,'div.bestiaire-séparation')&&inBlock(n)&&
         simpleRule(n)&&key(n.textContent)==='versus');
      if(split<0)continue;
      const left=section.slice(0,split),right=section.slice(split+1);
      const team=left.findIndex(n=>is(n,'em,i')&&inBlock(n)&&n.children.length===1&&
        n.firstChild?.nodeType===3&&official.test(trim(n.firstChild.data))&&stat(n.firstElementChild)==='vitesse'&&
        integer(n.firstElementChild.textContent)!==null&&active(n.firstElementChild));
      const enemy=right.findIndex(n=>is(n,header)&&inBlock(n)&&n.firstChild?.nodeType===3&&
        trim(n.firstChild.data)==='vitesse des créatures');
      if(team<0||enemy<0)continue;
      const nameHp=n=>is(n,vital)&&bareName(step(n,'previousSibling'))&&
        is(step(n),header)&&trim(step(n).textContent)==='vitesse'&&stat(step(step(n)))==='vitesse';
      if(!left.slice(team+1).some(nameHp)||!right.slice(enemy+1).some(nameHp))continue;
      const field=right[enemy],value=field.firstElementChild||step(field);
      if(stat(value)!=='vitesse'||!active(value)||integer(value.textContent)===null||!line(value.nextSibling))continue;
      if(field.contains(value)){
        if(field.firstChild.nextSibling!==value||!field.querySelector(vital)||unsafe([field]))continue;
        const tail=Array.from(field.childNodes).slice(1);
        saveRepair(root,()=>field.append(...tail));
        field.after(...tail);
      }
      questTitles.add(title);
      saveRepair(root,()=>questTitles.delete(title));
      for(const label of right){
        if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
           stat(step(label,'previousSibling'))!=='dégâts')continue;
        const shell=step(label),bar=shell?.firstElementChild,tag=step(shell);
        if(!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
           !is(bar,'strike')||bar.children.length!==1||!is(bar.firstChild,'i,em')||bar.firstChild.children.length||
           !is(tag,'font')||tag.children.length||key(tag.textContent)!=='volée'||!active(tag)||!active(shell)||
           !active(bar)||!active(bar.firstChild)||tag.nextSibling&&!line(tag.nextSibling))continue;
        const nodes=range(shell,tag);
        if(unsafe(nodes)||nodes.slice(1,-1).some(n=>n.nodeType!==3||n.data.trim()))continue;
        const list=root.ownerDocument.createElement('ul'),item=root.ownerDocument.createElement('li');
        item.className='capacité_spéciale volée';
        list.append(item);
        shell.before(list);
        saveRepair(root,()=>list.replaceWith(...nodes));
        item.append(...nodes);
      }
    }
  }
  function repairArchers(root){
    if(!exactTurn(root,'archers')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length)return;
    const boxes=Array.from(frame.children).filter(n=>is(n,'span')&&is(n.firstChild,'strike'));
    if(boxes.length!==2)return;
    const plans=[];
    for(const [i,box] of boxes.entries()){
      const bar=box.firstChild,hp=bar.querySelector(vital),start=bar.firstChild;
      if(box.attributes.length||box.childNodes.length!==1||bar.attributes.length||!hp||
         bar.querySelectorAll(vital).length!==1||unsafe([box])||box.querySelector(reservedZones))return;
      const prefix=range(start,hp).slice(0,-1);
      if(i===1){
        if(box.previousSibling?.data!=='<'||!line(box.previousSibling.previousSibling)||
           !prefix.every(n=>n.nodeType===3)||prefix.map(n=>n.data).join('')!=='strong class="bestiaire">Gobelin archer 4 : ')return;
      }else if(!is(start,'strong.bestiaire')||start.children.length||start.textContent!=='Gobelin archer 3'||
               prefix.length!==2||prefix[1]?.data!==' : '||!line(box.previousSibling))return;
      const sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      const a=step(box),b=step(a);
      if(![hp,sl,speed,dl,damage,label,a,b].every(n=>is(n,'*')&&n.attributes.length===1&&!concealed(n,root,true))||
         [hp,sl,speed,dl,damage,label].some(n=>n.children.length)||
         ![sl,dl,label].every(n=>is(n,header))||trim(sl.textContent)!=='vitesse'||trim(dl.textContent)!=='dégâts'||
         trim(label.textContent)!=='capacités spéciales'||label!==bar.lastElementChild||
         hp.textContent!=='350'||stat(speed)!=='vitesse'||speed.textContent!=='500'||stat(damage)!=='dégâts'||damage.textContent!=='250'||
         ![a,b].every(n=>is(n,liSelector)&&line(n.previousSibling)&&!n.querySelector(vital+',li,dl,div,'+reservedZones))||
         unsafe([a,b])||a.firstElementChild?.textContent!=='Hordes grouillantes'||b.firstElementChild?.textContent!=='Flèches enflammées')return;
      plans.push({box,bar,prefix,rows:range(box.nextSibling,b)});
    }
    const last=plans[0].rows.at(-1),end=step(plans[1].rows.at(-1));
    if(step(last)!==boxes[1].previousSibling||!is(end,'div.bestiaire-séparation')||concealed(end,root,true))return;
    rememberChildren(root,frame,...plans.map(p=>p.bar));
    const {box,bar,prefix}=plans[1],name=root.ownerDocument.createElement('strong');
    name.className='bestiaire';name.textContent='Gobelin archer 4';
    box.previousSibling.remove();
    for(const n of prefix)n.remove();
    bar.prepend(name,' : ');
    for(const p of plans)p.bar.append(...p.rows);
  }

  function repairAskafroa(root){
    if(!exactTurn(root,'askafroa')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    const [first,second,extra]=frame.querySelectorAll('li');
    if(extra||![first,second].every(n=>is(n,liSelector)&&n.attributes.length===1&&n.parentElement===frame)||
       first.nextSibling!==second||first.firstElementChild?.textContent!=='Corruption')return;
    const divider=first.querySelector('div.combat-séparation'),loot=second.querySelector('u');
    if(!divider||divider.parentElement!==first||!line(divider.previousSibling)||!versus(divider.textContent)||
       !loot||loot.textContent!=='Butin ?'||!line(loot.previousSibling)||!/^ X1 émeraude\s*$/.test(loot.nextSibling?.data||''))return;
    const [a,b,c]=frame.querySelectorAll('strong.bestiaire-nom');
    if(c||!a||!b||a.textContent!=='Askafroa 1'||b.textContent!=='Gjenganger 1'||
       !first.contains(a)||!second.contains(b)||!(divider.compareDocumentPosition(a)&4)||!(loot.compareDocumentPosition(b)&4)||
       ![first,second].every(n=>n.querySelectorAll(vital).length===1)||
       !legacyTriplet(step(a),true)||!legacyTriplet(step(b),true)||step(b).textContent!=='0'||
       Array.from(frame.querySelectorAll('*')).some(n=>concealed(n,root,true)))return;
    const shell=n=>is(n.parentElement,'strike')&&!n.parentElement.attributes.length&&
      is(n.parentElement.parentElement,'span')&&!n.parentElement.parentElement.attributes.length&&
      n.parentElement.parentElement.childNodes.length===1&&n.parentElement.parentElement;
    const crossed=a.parentElement!==first,fallen=shell(b),source=loot.parentElement;
    if(!fallen||fallen.parentElement!==second||!line(b.previousSibling)||b.previousSibling!==b.parentElement.firstChild||
       source.firstElementChild?.textContent!=='Renfort'||
       source.firstElementChild.nextSibling?.data?.trim()!==': un Gjenganger (400/200/200) rejoint le combat'||
       (crossed?step(a).textContent!=='0'||shell(a)!==first.lastChild||!is(source,'strike')||
         source.attributes.length||source!==second.firstChild||source.lastChild!==loot.nextSibling:source!==second))return;
    rememberChildren(root,frame,first,second,b.parentElement,...(crossed?[source,a.parentElement]:[]));
    fallen.before(b.previousSibling);
    first.after(...range(divider,first.lastChild));
    if(crossed){
      const label=source.cloneNode(false);
      label.append(loot,loot.nextSibling);
      second.after(label,...range(source.nextSibling,second.lastChild));
      a.parentElement.append(second);
    }else second.after(...range(loot,second.lastChild));
  }
  function ritournelleOpponent(root){
    if(!archiveHas(root,'duelRitournelle')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.firstChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div[align="center"]')||
       title.attributes.length!==1||!visibleMarker(title,root)||frame.querySelector(reservedZones)||frame.querySelectorAll('div').length!==1||
       unsafe([frame])||rawOpening.test(frame.textContent))return false;
    const values=Array.from(frame.querySelectorAll('font'));
    if(values.length!==6||values.some((n,i)=>n.parentElement!==frame||
       n.attributes.length!==1||n.children.length||!visibleMarker(n,root)||!/^\d{1,8}$/.test(n.textContent.trim())||
       n.getAttribute('color')!==['green','orange','red'][i%3]))return false;
    const hp=values[3],names=[];
    for(const start of [0,3]){
      const lead=values[start].previousSibling;
      if(lead?.nodeType!==3||!line(lead.previousSibling)||rawProtected?.has(lead)||
         (start===0?!/:\s*$/.test(lead.data):lead.data.includes(':')||!/\s$/.test(lead.data))||
         !/^[\p{L}][\p{L}'-]{1,39}$/u.test(trim(lead.data)))return false;
      names.push(trim(lead.data));
      for(const i of [1,2]){
        const label=values[start+i].previousSibling;
        if(label?.nodeType!==3||trim(label.data)!==(i===1?'vitesse':'dégâts')||
           !line(label.previousSibling)||values[start+i].previousElementSibling!==label.previousSibling||
           values[start+i-1].nextElementSibling!==label.previousSibling)return false;
      }
    }
    const duel=/^(?:début du )?combat (.{1,95}) vs (.{1,95})$/u.exec(key(title.textContent));
    if(!duel||names[0]===names[1]||names.some((name,i)=>!duel[i+1].startsWith(name+' ')))return false;
    const dividers=range(values[2],hp).filter(n=>n.nodeType===3&&/^vs$/i.test(n.data.trim()));
    if(dividers.length===1&&line(dividers[0].previousSibling)&&line(dividers[0].nextSibling))return hp;
  }
  function ritournelleBonuses(rows,hp){
    if(rows.length!==2||rows[1].health.source!==hp||
       rows.some(r=>r.partial||!r.list||hp.parentElement.contains(r.list)||r.none))return false;
    const [bonus]=rows[0].list.children,skills=Array.from(rows[1].list.children);
    if(rows[0].list.children.length!==1||skills.length!==4||bonus.children.length||
       !/^\+\d{1,3}\s*% stats à [\p{L}][\p{L} ’'-]{1,39} \(bloquée?\)$/iu.test(bonus.textContent.trim())||
       skills.some(li=>!/^[^:]{1,90}:\s*\S/.test(li.textContent.trim())))return false;
    bonus.className='capacité_spéciale bloquée';
    for(const li of skills)if(!li.className||li.className==='fdc-archive-unclassified')
      li.dataset.fdcLegacyState='unknown';
    return true;
  }
  function ritournelleState(li){
    const last=li.lastChild,mark=last?.previousSibling,open=mark?.previousSibling;
    if(last?.nodeType!==3||!/^\}\s*$/.test(last.data)||!is(mark,'strong')||mark.attributes.length||
       mark.children.length||!/^utilisée?$/i.test(mark.textContent)||open?.nodeType!==3||
       !/^\s*\.?\s*\{$/.test(open.data))return 'unknown';
    const copy=li.cloneNode(true),word=copy.lastChild.previousSibling;
    word.previousSibling.data+=word.textContent+copy.lastChild.data;
    copy.lastChild.remove();word.remove();
    return usedBrace(copy)?'used':'unknown';
  }

  function ritournelleBard(root,owner,name,hp,list){
    const rows=Array.from(list.children),[human,virtuoso,master]=rows,reward=step(list);
    if(key(name.textContent)!=='barde maudit'||rows.length!==3||!visibleMarker(human,root)||!visibleMarker(master,root)||
       !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length&&
         simpleTitle(n.firstChild)&&visibleMarker(n.firstChild,root))||
       !is(reward,header)||trim(reward.textContent)!=='butin'||!visibleMarker(reward,root)||
       !legacyPlainItem(human)||!legacyPlainItem(master)||list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts')||
       rows.some((row,i)=>trim(row.firstChild.textContent)!==['humain','virtuose',"maître de l'air"][i]))return;
    const deck=virtuoso.firstElementChild.nextElementSibling,proof=master.lastElementChild;
    if(!is(deck,'span.codebox.spoiler')||step(deck)||!Array.from(virtuoso.children).every(n=>n===deck||n===virtuoso.firstChild||line(n))||
       !is(deck.firstElementChild,'strong.genmed')||!deck.lastElementChild.firstElementChild?.children.length||
       !is(deck.lastElementChild,'span.spoiler_content')||!is(deck.lastElementChild.firstElementChild,'ol')||
       !Array.from(virtuoso.querySelectorAll('li,ul,ol')).every(n=>deck.lastElementChild.contains(n))||
       master.children.length!==3||!is(proof,'strong')||proof.children.length||!visibleMarker(proof,root)||
       !is(proof.previousElementSibling,'span')||proof.previousElementSibling.childNodes.length!==1||
       !is(proof.previousElementSibling.firstElementChild,'strike')||
       proof.previousSibling?.nodeType!==3||!/^\s*\.\s*\{\s*$/.test(proof.previousSibling.data)||
       proof.nextSibling?.nodeType!==3||proof.nextSibling!==master.lastChild||proof.nextSibling.data.trim()!=='}'||
       key(proof.textContent)!=='bloquée par '+key(owner.textContent))return;
    const sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
    if(![hp,sl,speed,dl,damage,label].every(n=>range(n,step(n)).slice(1,-1).every(v=>blank(v)||line(v))))return;
    return {name,parents:[],nodes:range(name,list),out:ko(effective(hp)),list,label,
      health:readField(hp,null,'vitalité'),fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')]};
  }
  function readRitournellePlayers(root){
    if(!exactTurn(root,'joueursRitournelle')||!newFormatAllowed(root)||!archiveProof(root))return 0;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||!is(frame.firstChild,'div.titre')||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(frame.firstChild,root)||!/^combat contre\b/i.test(frame.firstChild.textContent.trim())||
       unsafe([frame])||rawOpening.test(frame.textContent))return 0;
    const players=Array.from(frame.querySelectorAll(vital));
    const divider=frame.querySelector(legacyRule);
    if(players.length!==3||frame.querySelectorAll(legacyRule).length!==1||!is(divider,'div')||
       divider.parentElement!==frame||divider.childNodes.length||!visibleMarker(divider,root))return 0;
    const names=players.map(hp=>hp.previousElementSibling),lists=[];
    for(const [i,hp] of players.entries()){
      const name=names[i],sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage),list=step(label);
      if(hp.parentElement!==frame||!is(name,'span')||name.className!==['naga','stryge-noir','humain'][i]||
         name.attributes.length!==1||!line(name.previousSibling)||!name.textContent.trim()||name.textContent.length>50||
         name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||!is(list,'ul')||list.attributes.length||
         ![name,hp,sl,speed,dl,damage,label].every(n=>!n.children.length&&visibleMarker(n,root))||
         ![hp,speed,damage].every(n=>integer(n.textContent)!==null))return 0;
      if(i<2&&(step(list)!==(i?divider:names[1])||!visibleMarker(list,root)||list.children.length!==(i?1:4)||
         list.querySelector('ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ')||
         !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')&&!n.attributes.length&&simpleTitle(n.firstChild))))return 0;
      if(i===2&&(step(divider)!==name||!key(frame.firstChild.textContent).includes(key(name.textContent))||
         !list.querySelector('span.codebox.spoiler .spoiler_content ol')))return 0;
      lists.push(list);
    }
    try{
      for(const name of names.slice(0,2)){
        const wrapper=root.ownerDocument.createElement('strong');
        wrapper.className=name.className;
        saveRepair(root,()=>wrapper.replaceWith(name));
        name.before(wrapper);wrapper.append(name);
      }
      const pair=players.slice(0,2).map(hp=>parse(hp,root));
      if(pair.some((card,i)=>!card||card.partial||card.list!==lists[i]||card.nodes.at(-1)!==lists[i])){
        restore(root);return 0;
      }
      const bard=ritournelleBard(root,names[0],names[2],players[2],lists[2]);
      const cards=pair.map(build);
      for(const [i,card] of cards.entries()){
        originals.get(card).resumedStates=new Map(Array.from(lists[i].children,li=>[li,ritournelleState(li)]));
      }
      if(bard){
        const card=build(bard),[human,virtuoso,master]=bard.list.children;
        originals.get(card).resumedStates=new Map([[human,'unknown'],[master,'blocked']]);
        decorate(virtuoso,'data-fdc-legacy-state','unknown');
        cards.push(card);
      }else partialArchives.add(root);
      decorateTitle(frame.firstChild,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  const humanMirrors=new WeakSet();
  function prepareHumanMirror(root,frame,extras,owner,format){
    if(publishedBefore2024(root)||extras.some(e=>e.className!=='stat-bonus'||step(e.previousElementSibling)!==e))return;
    const desert=format==='mirageDesert',crabs=format==='mirageCrabes';
    const title=desert?frame.querySelector(':scope > div.titre'):frame.firstElementChild;
    const heading=desert?/^aventuriers contre groupe de zombie \[t[12]\]$/:
      crabs?/^gealbhan contre la famille des crabes géants(?: \[t[2-6]\])?$/:/^gealbhan contre pitiponk(?: \[t2\])?$/;
    const damage=step(step(extras[1])),label=step(damage),list=step(label);
    if(!is(title,'div.titre')||!visibleMarker(title,root)||!heading.test(key(title.textContent))||
       !is(owner,'strong.humain')||!visibleMarker(owner,root)||stat(damage)!=='dégâts'||!visibleMarker(damage,root)||
       !abilityHeading(label)||!visibleMarker(label,root)||!is(list,'ul')||list.attributes.length||displayHidden(list)||
       !Array.from(list.children).some(n=>is(n,liSelector)&&mirageAbility(n)&&!concealed(n,root,true)))return;
    const outer=step(list),mirror=sandMirrorParts(root,outer,true);
    if(!mirror||!is(mirror.sep,'div.combat-séparation')||mirror.crossed&&format==='pitiponk')return;
    const text=step(mirror.sep);
    if(text?.nodeType!==3)return;
    let foe,expected;
    if(desert){
      const speed=step(text);
      if(!/^vitesse de groupe de zombie\s*:$/.test(key(text.data))||!is(speed,'strong.vitesse')||
         !visibleMarker(speed,root)||!/^\d+$/.test(speed.textContent)||!line(speed.nextSibling))return;
      foe=step(speed);expected='zombie 1';
    }else if(crabs){
      const lead=step(owner,'previousSibling');
      if(frame.querySelector(reservedZones)||rawOpening.test(frame.textContent)||title.children.length||
         lead?.nodeType!==3||!/^vitesse de gealbhan\s*:\s*\d+$/.test(key(lead.data))||!line(lead.nextSibling)||
         mirror.sep.children.length||key(mirror.sep.textContent)!=='contre'||
         !/^vitesse des crabes géants\s*:\s*\d+$/.test(key(text.data))||!line(text.nextSibling))return;
      foe=step(text);expected='crabe géant';
    }else{
      if(!/^vitesse de pitiponk\s*:\s*\d+$/.test(key(text.data)))return;
      foe=step(text);expected='pitiponk';
    }
    if((desert||crabs)&&is(foe,'span')&&is(foe.firstChild,'strike'))foe=foe.firstChild.firstChild;
    if(!is(foe,'strong.bestiaire-nom')||key(foe.textContent)!==expected||
       !visibleMarker(foe,root)||!legacyTriplet(step(foe),desert||crabs))return;
    if(crabs){
      questTitles.add(title);
      saveRepair(root,()=>questTitles.delete(title));
    }
    rememberChildren(root,frame);
    for(const n of extras)n.remove();
    humanMirrors.add(outer);
    saveRepair(root,()=>humanMirrors.delete(outer));
  }

  function repairTroupe(root){
    const lion=exactTurn(root,'saltimbanquesLion');
    const mirror=['pitiponk','mirageDesert','mirageCrabes'].find(rule=>exactTurn(root,rule));
    if(!lion&&!mirror&&!exactTurn(root,'saltimbanques')||!newFormatAllowed(root))return;
    let frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector('blockquote,code,pre,form'))return;
    const extras=lion?[]:Array.from(frame.children).filter(e=>is(e,'strong.stat-bonus'));
    if(lion){
      if(rawOpening.test(frame.textContent))return;
      while(is(frame.lastElementChild,'em')&&!frame.lastElementChild.attributes.length&&!step(frame.lastElementChild))
        frame=frame.lastElementChild;
    }else{
      if(extras.length!==2||extras.some(e=>e.childNodes.length||e.attributes.length!==1||!line(e.nextSibling)))return;
      const hp=extras[0].previousElementSibling,speed=extras[1].previousElementSibling;
      if(stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||key(hp.previousElementSibling?.textContent||'')!=='gealbhan'||
         !visibleMarker(hp,root)||!visibleMarker(speed,root)||step(step(extras[0]))!==speed)return;
      if(mirror)return prepareHumanMirror(root,frame,extras,hp.previousElementSibling,mirror);
    }
    const actors=Array.from(frame.children).filter(e=>is(e,'strong.abyssal'));
    const boss=lion?actors.at(-1):actors[0];
    if(!boss||!visibleMarker(boss,root)||key(boss.textContent)!=="ma'ui - l'arlequine maudite")return;
    const list=frame.lastElementChild;
    if(!is(list,'ul')||list.attributes.length||concealed(list,root,true)||list.querySelector('blockquote,code,pre,form')||
       ![4,5].includes(list.children.length)||!(boss.compareDocumentPosition(list)&4))return;
    const trap=list.children[3],head=list.querySelector(header),box=head?.parentElement;
    if(!is(trap,liSelector)||trap.querySelector(reservedZones)||!box||box.closest(reservedZones)||!/^piège\s*:/i.test(trap.textContent.trim())||
       !is(head,header)||trim(head.textContent)!=='butin'||head.children.length||!line(head.previousSibling)||
       !/^\s*:\s*1 fiole d['’]eau élémentaire /i.test(head.nextSibling?.data||'')||concealed(head,root,true))return;
    let owner=box;
    while(is(owner,'em')&&!owner.attributes.length&&owner===owner.parentElement.lastElementChild){
      if(lion&&step(owner))return;
      owner=owner.parentElement;
    }
    if(owner!==trap&&owner!==list||owner===list&&list.children.length!==5)return;
    const tail=range(head,box.lastChild);
    if(!tail.length||tail.some(n=>n.nodeType===1&&!is(n,'span,strong,br')))return;
    if(lion){
      if(owner!==trap||trap!==list.lastElementChild||!lionLoot(root,boss,list,head,tail))return;
    }else{
      const names=Array.from(box.querySelectorAll('strong.invocation'));
      if(![1,3,6].includes(names.length)||box.querySelectorAll(vital).length!==names.length||
         names.some((n,i)=>key(n.textContent)!=='chagrin sournois '+(i+1)||n.children.length||
           stat(step(n))!=='vitalité'||!/^(?:100|K\.O)$/.test(step(n).textContent.trim())))return;
    }
    rememberChildren(root,frame,box);
    for(const n of extras)n.remove();
    list.after(...tail);
  }

  function lionLoot(root,boss,list,head,tail){
    const sep=step(boss,'previousSibling'),row=legacyTriplet(step(boss)),label=step(row?.last);
    if(!is(sep,'div[align="center"]')||sep.childNodes.length!==1||!is(sep.firstChild,'div.titre2')||
       !versus(sep.textContent)||!visibleMarker(sep,root)||!abilityHeading(label)||!visibleMarker(label,root)||step(label)!==list||step(list)||
       !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&!concealed(n,root,true))||
       list.querySelectorAll(vital).length!==2||!line(head.nextSibling.nextSibling)||
       tail.some(n=>n.nodeType===1&&(n.children.length||n.attributes.length!==(line(n)?0:1)||concealed(n,root,true))))return false;
    let name=step(head.nextSibling);
    for(const [selector,identity] of [['strong.bestiaire','lion géant'],['strong.invocation','chagrin sournois 1']]){
      if(!is(name,selector)||key(name.textContent)!==identity||!line(name.previousSibling))return false;
      const actor=legacyTriplet(step(name)),heading=step(actor?.last),empty=step(heading);
      if(!abilityHeading(heading)||empty?.nodeType!==3||!marker(empty.data))return false;
      name=step(empty);
    }
    return !name;
  }

  function sandMirrorParts(root,outer,human){
    const bar=outer?.firstChild;
    const crabs=human&&archiveHas(root,'mirageCrabes');
    const crossed=is(outer,'span')&&!outer.attributes.length&&outer.childNodes.length===1&&is(bar,'strike')&&
      !bar.attributes.length&&(crabs?bar.childNodes.length===4&&line(bar.lastChild)&&!bar.lastChild.attributes.length:
        bar.childNodes.length===3);
    const name=crossed?bar.firstChild:outer,hp=name?.nextSibling?.nextSibling;
    if(!is(name,human?'strong.humain':'strong.invocation')||name.children.length||key(name.textContent)!=='mirage de gealbhan'||
       !/^\s*:\s*$/.test(name.nextSibling?.data||'')||!is(hp,'strong.vitalité')||hp.children.length||
       displayHidden(name)||displayHidden(hp)||unsafe([outer]))return;
    const end=crossed?outer:hp,sep=step(end);
    if(human){
      if(name.className!=='humain'||name.attributes.length!==1||!visibleMarker(name,root)||
         hp.className!=='vitalité'||hp.attributes.length!==1||!visibleMarker(hp,root)||!line(end.nextSibling)||
         !(crossed?hp.textContent==='0':/^[1-9]\d*$/.test(hp.textContent)))return;
    }else if(!(crossed?hp.textContent==='K.O':/^\d+$/.test(hp.textContent)))return;
    const centered=is(sep,'div[align="center"]')&&sep.childNodes.length===1&&is(sep.firstChild,'div.titre2');
    if(!(centered||is(sep,'div.combat-séparation'))||!visibleMarker(sep,root)||!versus(sep.textContent))return;
    return {name,hp,sep,crossed,bar};
  }
  function sandMirror(card){
    const root=card.closest('.postbody'),outer=step(card),human=humanMirrors.has(outer);
    if(!human&&!exactTurn(root,'saltimbanques',true))return false;
    const mirror=sandMirrorParts(root,outer,human);
    if(!mirror)return false;
    const {name,hp,crossed,bar}=mirror;
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed,health:{kind:'vitalité',val:hp,after:[]},
      fields:[],parents:crossed?[outer,bar]:[],nodes:crossed?[outer]:range(name,hp),none:true});
    return true;
  }
  function repairTarotAlly(root){
    if(!exactTurn(root,'effetEdouard')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length)return;
    const matches=Array.from(frame.children).filter(n=>is(n,'strong.invocation')&&key(n.textContent)==='edouard');
    if(matches.length!==1)return;
    const name=matches[0],hp=step(name),stats=legacyTriplet(hp);
    if(!stats||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
       hp.textContent.trim()!=='1000'||step(step(hp))?.textContent.trim()!=='250'||stats.last.textContent.trim()!=='0')return;
    const item=step(stats.last),own=item?.firstChild,label=step(own);
    if(!is(item,liSelector)||!is(own,'em')||own.children.length||
       own.textContent.trim()!=='Augmente de 10% les dégâts aux alliés (hors invocation), puis 5%/tour'||
       !is(label,header)||trim(label.textContent)!=='capacités spéciales'||label.children.length||!line(label.previousSibling)||
       label.nextSibling?.data!==' :'||!line(label.nextSibling.nextSibling)||label.nextSibling.nextSibling!==item.lastChild||
       item.querySelector(reservedZones)||[item,own,label].some(n=>concealed(n,root,true)))return;
    const rows=[],titles=['lame x',"deck d'invocation",'tarot du soleil levant','tarot toro','robe interplanaire',
      'chef de maison',"petit guide de l'apprenti alchimiste"];
    let next=step(item);
    for(const title of titles){
      if(!is(next,liSelector)||!is(next.firstChild,'em')||key(next.firstChild.textContent)!==title||
         concealed(next,root,true)||concealed(next.firstChild,root,true)||unsafe([next])||
         exposedContent(next,vital+',.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre').length)return;
      rows.push(next);next=step(next);
    }
    if(next||unsafe([item])||range(item,rows.at(-1)).some(n=>n!==item&&!rows.includes(n)&&!line(n)&&!blank(n)))return;
    rememberChildren(root,frame,item);
    item.after(...range(label,item.lastChild));
    const nodes=range(label,rows.at(-1)),group=replaceGroup(nodes,'data-fdc-powers');
    saveRepair(root,()=>undo(group));
    group.append(...nodes);
  }
  function dungeonField(node,kind,color,root){
    const source=kind==='vitalité'?node:node?.nextSibling;
    if(source!==node&&(node?.nodeType!==3||trim(node.data)!==kind)||
       !is(source,'font')||source.attributes.length!==1||source.getAttribute('color')!==color||
       !active(source)||concealed(source,root,true))return;
    if(source.children.length){
      const [old,current]=source.childNodes;
      if(source.childNodes.length!==2||!is(old,'span')||old.attributes.length||old.childNodes.length!==1||
         !is(old.firstChild,'strike')||old.firstChild.attributes.length||old.firstChild.children.length||
         !/^\d+$/.test(old.textContent)||current.nodeType!==3||!/^\s+\d+\s*$/.test(current.data))return;
    }else if(!/^\d+$/.test(source.textContent))return;
    const after=[];
    let br=source.nextSibling;
    while(br?.nodeType===3&&after.length<8){after.push(br);br=br.nextSibling;}
    const note=after.map(n=>n.data).join('').trim();
    if(!line(br)||note&&!/^(?:\(-\d+\/t\)\s*)?(?:\(\d+ de base\))?$/.test(note)&&
       !(kind==='vitalité'&&/^\(-\d+\/t\) \[Disparaît si Abyssal [AB] est K\.O\]$/.test(note)))return;
    const doc=root.ownerDocument,val=doc.createElement('span'),label=doc.createElement('span');
    val.className=kind;label.className='bestiaire-champ';label.textContent=node.textContent.trim();
    return {source,kind,val,label,after,next:br.nextSibling};
  }

  function dungeonBonus(start,root){
    if(start?.nodeType!==3||!/^\s*Bonus\s*:\s*\/?\s*$/i.test(start.data))return;
    const empty=start.data.includes('/'),rows=[];
    let next=start.nextSibling,last=start;
    if(empty){
      if(!line(next))return;
      next=next.nextSibling;
    }
    while(!empty&&rows.length<8&&is(next,'i,span')){
      const parts=[];
      let stop=next;
      while(stop&&!line(stop)&&!is(stop,'dl.codebox.spoiler')){
        const n=stop;stop=n.nextSibling;
        if(parts.length>=10||n.nodeType!==3&&(!is(n,'i,span')||displayHidden(n)||
          [n,...n.querySelectorAll('*')].some(child=>child.attributes.length||!is(child,'span,i,strike'))))return;
        parts.push(n);
      }
      const text=parts.map(n=>n.textContent).join('').trim();
      if(!/^(?:Abyssal|Télépathie|Rapidité|Pugiliste|Célérité aqueuse)\s*:\s*\S/.test(text))return;
      const suffix=parts.at(-1).nodeType===3?parts.at(-1).data.trimEnd():'';
      const blocked=/\[Bloqué par (?:Equinoxe|Arhiann)\]$/.test(suffix);
      const shield=/\[Imblocable\]$/.test(suffix);
      if(is(stop,'dl.codebox.spoiler')){
        if(!text.startsWith('Pugiliste :')||stop.querySelector('form,script,style,[data-fdc]')||
           trim(stop.querySelector('dt.spoiler_title')?.textContent||'')!=='les postures'||
           !is(stop.nextSibling,'i')||trim(stop.nextSibling.textContent)!=='célérité aqueuse')return;
        parts.push(stop);
      }
      rows.push({parts,blocked,imblocable:shield,unknown:!blocked&&!shield});
      last=parts.at(-1);next=stop?.nextSibling;
    }
    if(next?.nodeType!==3||!/^\s*Butin\s*:\s*(?:\/|x1 Os doré)\s*$/i.test(next.data)||!line(next.nextSibling))return;
    if(empty)return {none:true,last};
    if(!rows.length)return;
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Bonus';
    return {rows,label,last};
  }

  function dungeonOpponent(name,root){
    const colon=name.nextSibling;
    if(name.children.length||name.attributes.length||!line(name.previousSibling)||!visibleMarker(name,root)||
       colon?.nodeType!==3)return;
    const id=name.textContent.trim();
    const qualifier=id==='Pugiliste Abyssal de la Tempête'?'Classe magique':id==='Petit requin marteau'?'Invocation':'';
    if(qualifier?colon.data.trim()!=='{'+qualifier+'} :':
       !/^(?:Homme-requin [A-D]|Abyssal de la Tempête [AB]|Requin renard(?: \{Invocation\})?)$/.test(id)||
       !/^\s*:\s*$/.test(colon.data))return;
    const health=dungeonField(colon.nextSibling,'vitalité','green',root);
    const speed=health&&dungeonField(health.next,'vitesse','orange',root);
    const damage=speed&&dungeonField(speed.next,'dégâts','red',root);
    const bonus=damage&&dungeonBonus(damage.next,root);
    if(!bonus||unsafe(range(name,bonus.last)))return;
    for(const {source,val} of [health,speed,damage]){
      source.before(val);val.append(source);
      saveRepair(root,()=>val.replaceWith(source));
    }
    const archiveKey=key(id.replace(/ \{Invocation\}$/, ''));
    return build({name,archiveKey,nodes:range(name,bonus.last),health,fields:[speed,damage],parents:[],noPortrait:true,
      out:ko(effective(health.source)),qualifier:qualifier?colon:null,...bonus});
  }

  function dungeonLoss(shell,root){
    const bar=shell.firstChild;
    if(shell.attributes.length||shell.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
       bar.childNodes.length!==11||!line(shell.previousSibling)||!line(shell.nextSibling)||
       concealed(shell,root)||unsafe([shell]))return;
    const [name,role,hp,b1,s,speed,b2,d,damage,b3,empty]=bar.childNodes;
    if(!is(name,'strong')||name.attributes.length||name.children.length||name.textContent!=='Petit requin marteau'||
       role.nodeType!==3||role.data.trim()!=='{Invocation} :'||![b1,b2,b3].every(n=>line(n)&&!n.attributes.length)||
       s.nodeType!==3||trim(s.data)!=='vitesse'||d.nodeType!==3||trim(d.data)!=='dégâts'||
       empty.nodeType!==3||empty.data.trim()!=='Bonus : /'||
       ![hp,speed,damage].every((v,i)=>is(v,'font')&&v.attributes.length===1&&!v.children.length&&
         v.getAttribute('color')===['green','orange','red'][i]&&v.textContent==='0'))return;
    rememberChildren(root,bar);
    const fields=[hp,speed,damage].map((v,i)=>{
      const kind=['vitalité','vitesse','dégâts'][i];
      const val=root.ownerDocument.createElement('span'),label=root.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=['Vitalité','Vitesse','Dégâts'][i];
      val.className=kind;val.append(v);
      return {kind,val,label,after:[]};
    });
    const [health,...actions]=fields;
    return build({name,nodes:[shell],health,fields:actions,parents:[bar],out:true,
      noPortrait:true,none:true,qualifier:role});
  }

  function completeDungeon(root){
    const section=expeditions.get(root);
    if(!section||section.skarn||!ownedCards(root).length)return;
    const {actors,divider,loot}=section;
    for(const hp of actors){
      if(hp.closest('[data-fdc]'))continue;
      const head=dungeonHeading(hp,root),prev=head&&step(head.name,'previousSibling');
      if(!head||!is(head.name,'strong.invocation')||key(head.name.textContent)!=="mirage d'ehawee"||
         trim(head.qualifier.data)!=='(invocation)'||!originals.has(prev)||prev.dataset.personnage!=='ehawee'||
         !/^\d+$/.test(hp.textContent)||hp.children.length||step(hp)!==divider){
        partialArchives.add(root);continue;
      }
      build({...head,nodes:range(head.name,hp),health:{kind:'vitalité',val:hp,after:[]},fields:[],
        healthOnly:true,auxiliary:true,noPortrait:true,none:true});
    }
    const group=range(divider,loot);
    const names=new Map();
    for(const name of group.filter(n=>is(n,'strong'))){
      const card=dungeonOpponent(name,root);
      if(!card){partialArchives.add(root);continue;}
      const id=key(name.textContent),first=names.get(id);
      if(first)first.dataset.fdcRepeatedName='1';
      else names.set(id,card);
    }
    const colors='font[color="green"],font[color="red"]';
    for(const n of group)if(is(n,'span')&&n.querySelector(colors))dungeonLoss(n,root);
    if(range(divider,loot).some(n=>n.nodeType===1&&!is(n,'[data-fdc],dl.codebox')&&
       (is(n,colors)||n.querySelector(colors))))partialArchives.add(root);
  }
  function repairLegacyWrapped(root){
    const protectedBlock=tradingCards+',.codebox,.quote,blockquote,q,code,pre,.signature,[hidden],[inert]';
    if(!Array.from(root.querySelectorAll('.titre,.combat-séparation')).some(n=>active(n)&&!n.closest(protectedBlock)&&
       (n.matches('.titre')?isCombatTitle(n.textContent):versus(n.textContent))))return;
    for(const box of Array.from(root.querySelectorAll('div.sans_br'))){
      if(!active(box)||box.closest(protectedBlock)||unsafe([box])||box.attributes.length!==1)continue;
      const label=box.firstElementChild,list=step(label),damage=step(box,'previousSibling');
      if(!is(label,header)||!/^capacités? spéciales?$/.test(trim(label.textContent))||
         !is(list,'ul,ol')||step(list)||!['dégâts','absorption'].includes(stat(damage))||
         !is(step(damage,'previousSibling'),header)||!labels[stat(damage)]?.test(trim(step(damage,'previousSibling').textContent)))continue;
      const anchor=root.ownerDocument.createComment(''),nodes=Array.from(box.childNodes);
      saveRepair(root,()=>{box.append(...nodes);anchor.replaceWith(box)});
      box.before(anchor,...nodes);box.remove();
    }
  }
  function partitionBoundary(root,item,actor){
    const block=item.parentElement,lead=item.firstChild,box=step(lead),next=step(item);
    const previous=n=>step(n,'previousSibling');
    const caption=n=>is(n,header)&&trim(n.textContent)==='capacités spéciales';
    if(!is(item,liSelector)||!newFormatAllowed(item)||concealed(item,root,true)||
       !is(lead,'em')||lead.children.length||lead.attributes.length||trim(lead.textContent)!=='utilise les partitions magiques.'||
       !is(box,'dl.codebox.spoiler')||step(box)!==actor.name||box.children.length!==2||
       !/^liste des partitions magiques\s*:?$/i.test(box.querySelector(':scope > dt')?.textContent.trim()||'')||
       !box.querySelector(':scope > dd .spoiler_content')||
       !is(next,liSelector)||concealed(next,root,true)||!is(next.firstElementChild,'em,i')||unsafe([next]))return false;
    let before=previous(item);
    if(is(before,liSelector)&&!before.querySelector('.bestiaire-champ,.vitalité')&&!concealed(before,root,true))before=previous(before);
    const last=step(actor.last);
    if(!caption(before)||!visibleMarker(before,root)||stat(previous(before))!=='dégâts'||!visibleMarker(previous(before),root)||
       !caption(last)||step(last)||last.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(last.nextSibling.data))return false;
    const tail=range(box.nextSibling,item.lastChild);
    if(!tail.length||tail.some(n=>n.nodeType===1?(!is(n,'br,strong,span')||n.children.length||
       n.matches(excluded)||concealed(n,root,true)||n.attributes.length>(line(n)?0:1)):!blank(n)))return false;
    return Array.from(block.children).some(n=>is(n,'.combat-séparation')&&visibleMarker(n,root)&&versus(n.textContent)&&simpleRule(n));
  }
  function repairLegacyTerrain(root){
    const terrain=/^(?:jeu d'adresse|levez les grilles!?|combat primé|expériences? alchimiques?|terrain truqué|audience courroucée|totem exotique|enchantement|esprit joueur|nuée démoniaque|invocations à gogo!?|nuée de bric à brac|duo surprise!?|effet du dépotoir|attirail abondant|mort subite|piège à glue|lâchez le crocodile)\s*[!:]?$/i;
    const safeTail=n=>n.nodeType===3||n.nodeType===8||is(n,'br,strong,span,em,i,b,u,font,s,strike,del,ul,ol,li,hr,img,a,dl.codebox.spoiler,div.combat-séparation,div.bestiaire-séparation,div.titre2,div.titrerace,div[align="center"]');
    for(const item of Array.from(root.querySelectorAll(liSelector+',li:not([class])'))){
      const parent=item.parentElement;
      if(!parent||!is(parent,'div')||!active(parent)||concealed(item,root,true)||item.closest('ul,ol')||
         item.closest('[hidden],[inert],.codebox,.spoiler,.quote,blockquote,q,[data-fdc-ignore]')||
         !(is(item.firstElementChild,'em,i')||is(item.firstElementChild,strike)&&item.firstElementChild.querySelector('em,i'))||unsafe([item]))continue;
      const first=Array.from(item.children).filter(n=>is(n,vital)&&!(/^[+−-]\d+[\d .,]*%?\s*\/\s*t(?:our)?\s*$/i.test(n.textContent.trim())&&stat(step(n,'previousSibling'))==='vitalité')).map(hp=>({hp,triplet:legacyTriplet(hp)}));
      const head=first.find(x=>x.triplet);if(!head)continue;
      const title=Array.from(parent.children).find(n=>is(n,'.titre')&&visibleMarker(n,root)&&(isCombatTitle(n.textContent)||/^\[traque\]\s*\S/i.test(n.textContent))&&
        (n.compareDocumentPosition(item)&4));
      if(!title&&!partitionBoundary(root,item,head.triplet))continue;
      const known=terrain.test(trim(item.firstElementChild.textContent))||/^(?:éther|télékinésie)$/.test(trim(item.firstElementChild.textContent))&&Array.from(parent.children).some(n=>is(n,liSelector)&&n.compareDocumentPosition(item)&4&&trim(n.firstElementChild?.textContent||'')==='totem exotique');
      const previous=Array.from(parent.querySelectorAll(vital)).some(h=>active(h)&&h.parentElement===parent&&
        (h.compareDocumentPosition(item)&4)&&legacyTriplet(h));
      const separatorBefore=Array.from(item.children).find(n=>opposition(n)&&simpleRule(n)&&(versus(n.textContent)||!n.textContent.trim())&&
        (n.compareDocumentPosition(head.triplet.name)&4));
      const previousAbility=previous&&Array.from(parent.children).some(n=>is(n,header)&&trim(n.textContent)==='capacités spéciales'&&
        (n.compareDocumentPosition(item)&4));
      if(!known&&!(previous&&(separatorBefore||previousAbility&&(is(step(item),liSelector)||first.filter(x=>x.triplet).length>=2&&is(item.lastElementChild,header)&&trim(item.lastElementChild.textContent)==='capacités spéciales'))))continue;
      let begin=separatorBefore||head.triplet.name;
      if(separatorBefore){
        const pv=step(separatorBefore,'previousSibling'),actor=pv?.previousElementSibling;
        if(is(pv,vital)&&bareName(actor)&&is(actor,'.bestiaire-nom,.invocation')&&
           /^(?:mirage|image rémanente)$/i.test(actor.textContent.trim())&&healthOnlyValue(pv.textContent)&&
           pv.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(pv.previousSibling.data)&&line(actor.previousSibling))begin=actor;
      }
      if(!separatorBefore){
        const speed=step(begin,'previousSibling'),caption=step(speed,'previousSibling');
        if(is(speed,fast)&&is(caption,'em,i,span.bestiaire-champ')&&official.test(trim(caption.textContent))&&
           !speed.children.length&&!caption.children.length&&!displayHidden(speed)&&!displayHidden(caption)&&
           (integer(speed.textContent)!==null||key(speed.textContent)==='auto')&&speed.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(speed.previousSibling.data)&&line(caption.previousSibling))begin=caption;
        else if(speed?.nodeType===3&&plainTeam.test(speed.data.trim())&&line(speed.previousSibling))begin=speed;
        const intro=step(begin,'previousSibling');
        if(is(intro,'em,i')&&!intro.attributes.length&&!intro.children.length&&/\bcommenc(?:e|ent)\s+le\s+combat[.!]?\s*$/i.test(intro.textContent)&&line(intro.previousSibling))begin=intro;
      }
      while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
      if(!line(begin)||!begin.previousSibling||actorExample(range(item.firstChild,begin.previousSibling)))continue;
      const tail=range(begin,item.lastChild);
      if(!tail.length||tail.some(n=>!safeTail(n))||unsafe(tail)||tail.some(n=>is(n,'blockquote,q,pre,code,[hidden],[inert]')||
        n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&n.querySelector('blockquote,q,pre,code,[data-fdc-ignore],.FdCBase,.FdCVahresh,.CV56,.dr56')))continue;
      const contained=first.filter(x=>tail.includes(x.hp));
      if(contained.some(x=>!x.triplet&&!(bareName(x.hp.previousElementSibling)&&healthOnlyValue(x.hp.textContent)&&
         x.hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(x.hp.previousSibling.data)&&line(x.hp.previousElementSibling.previousSibling)&&
         (is(x.hp.previousElementSibling,'.bestiaire-nom,.invocation,.compagnon,.familier')||getProfile(x.hp.previousElementSibling.textContent)?.category==='bestiaire'))))continue;
      if(!contained.some(x=>x.triplet)||!tail.some(n=>opposition(n)||is(n,header)&&trim(n.textContent)==='capacités spéciales')&&
         !previous&&!is(step(item),liSelector))continue;
      saveRepair(root,()=>item.append(...tail));item.after(...tail);
    }
    repairActorBlocks(root);
  }
  function readMarine(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones)||rawOpening.test(frame.textContent))return;
    const titles=frame.querySelectorAll('div.titre'),title=titles[0];
    const separators=frame.querySelectorAll('.combat-séparation'),divider=separators[0];
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||title.parentElement!==frame||
       separators.length!==1||divider.parentElement!==frame||!visibleMarker(divider,root)||
       !simpleRule(divider)||!versus(divider.textContent))return;
    const skarn=/^intrusion de skarniens des mers(?: \(t[23]\))?$/.test(key(title.textContent));
    if(!skarn&&!/^combat pirates - reine blergh(?: \(t3\))?$/.test(key(title.textContent)))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const players=['garzvorgh dit "kalevala"','edward kidd'];
    if(skarn&&heads.length===12)players.push('pirate a','pirate b');
    const enemies=skarn?['skarnien des mers a','skarnien des mers b','skarnien des mers c','skarnien des mers d',
      'vermine de choc des mers a','vermine de choc des mers b','scélé-rat des mers a','scélé-rat des mers b']:
      ['reine blergh','blergh a','blergh b','blergh c'];
    if(!skarn&&heads.length===7)enemies.push('blergh d');
    const names=players.concat(enemies);
    if(heads.length!==names.length)return;
    const rows=[];
    for(const [index,hp] of heads.entries()){
      const name=hp.previousElementSibling,boss=names[index]==='reine blergh',mark=name?.nextSibling;
      const fallen=is(hp.parentElement,'div.combat-vaincu')&&hp.parentElement.parentElement===frame;
      if(!is(name,'strong')||name.children.length||key(name.textContent)!==names[index]||!visibleMarker(name,root)||
         !fallen&&hp.parentElement!==frame||fallen&&hp.textContent.trim()!=='0'||mark?.nodeType!==3||mark.nextSibling!==hp||
         !(boss?/^\s*\[BOSS\]\s*:\s*$/i:/^\s*:\s*$/).test(mark.data)||
         !!(name.compareDocumentPosition(divider)&4)!==(index<players.length))return;
      const fields=[];
      let val=hp,label;
      for(const kind of ['vitalité','vitesse','dégâts']){
        if(kind!=='vitalité'){
          label=val;
          if(!is(label,header)||trim(label.textContent)!==kind||!visibleMarker(label,root)||label.children.length||
             label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data))return;
          val=label.nextSibling.nextSibling;
        }
        if(!is(val,'strong')||val.className!==kind||val.attributes.length!==1||val.children.length||
           !visibleMarker(val,root)||!/^\d{1,8}$/.test(val.textContent.trim()))return;
        const after=[];
        let cursor=val.nextSibling;
        while(cursor&&!line(cursor)&&after.length<12){
          if(cursor.nodeType!==3&&!(is(cursor,'span.stat-bonus,span.stat-malus')&&cursor.attributes.length===1&&
             !cursor.children.length&&visibleMarker(cursor,root)&&/^\d+$/.test(cursor.textContent)))return;
          after.push(cursor);cursor=cursor.nextSibling;
        }
        const note=after.map(n=>n.textContent).join('').replace(/\s+/g,'');
        if(!line(cursor)||note&&!/^(?:\([+-]\d+(?:\/tour|T1)\)){1,2}(?:\(=>[+-]\d+\/tour\))?$/.test(note))return;
        fields.push({kind,val,label,after});
        val=step(cursor);
      }
      const blocks=[];
      while(is(val,'div.sans_br')&&blocks.length<2){
        const heading=val.firstElementChild,list=heading?.nextElementSibling;
        if(val.attributes.length!==1||val.children.length!==2||!is(heading,header)||heading.children.length||
           !visibleMarker(heading,root)||!is(list,'ul')||list.attributes.length||!list.children.length||
           !Array.from(val.childNodes).every(n=>n===heading||n===list||blank(n))||
           !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&!concealed(n,root,true)&&
             n.textContent.trim()&&!n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre')))return;
        blocks.push({box:val,heading,list});val=step(val);
      }
      const [first,second]=blocks,terrain=skarn||index<2;
      if(!first||is(val,'div.sans_br')||trim(first.heading.textContent)!==
         (terrain&&!second?'bonus/malus de terrain':'capacités spéciales')||
         second&&(!terrain||trim(second.heading.textContent)!=='bonus/malus de terrain'))return;
      const end=blocks.at(-1).box;
      rows.push({name,nodes:range(name,end),qualifier:boss?mark:null,out:fallen,health:fields.shift(),fields,
        label:first.heading,list:first.list,parents:blocks.map(b=>b.box),appendix:second?[second.heading,second.list]:[]});
    }
    try{
      const cards=rows.map(build);
      decorateTitle(title,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function readMaritimeHeading(root){
    const rule=['ancienDoOon','brasCasses','pvDragnizzo','aquachalo','bonusStyx'].find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,heading=frame?.querySelector('div[align="center"]');
    if(!is(frame,'div')||frame.attributes.length||heading?.parentElement!==frame||
       heading.attributes.length!==1||!visibleMarker(heading,root)||unsafe([frame])||
       rawOpening.test(frame.textContent))return;
    const title=key(heading.textContent);
    if(rule==='bonusStyx'&&title==='combat styx & saigo vs ennemis'){
      const boxes=Array.from(frame.children).filter(el=>is(el,'span[style]')&&el.attributes.length===1&&
        /^font-size:\s*12px;\s*line-height:\s*normal;?$/i.test(el.getAttribute('style'))&&
        !el.children.length&&trim(el.textContent)==='bonus');
      if(boxes.length!==1||!visibleMarker(boxes[0],root)||!line(boxes[0].previousSibling)||
         !is(boxes[0].nextSibling,'i')||trim(boxes[0].nextSibling.textContent)!=='drôle de jeu')return;
      rememberChildren(root,frame);
      boxes[0].replaceWith(boxes[0].textContent);
      return heading;
    }
    if(heading.children.length)return;
    if(rule==='ancienDoOon'&&["suite du combat doöon, kiloë, arutha - ennemi",
       "début de l'attaque pirate doöon, kiloë, arutha - garzvorgh & cie"].includes(title))return heading;
    if(rule==='brasCasses'&&title==='début combat lesbraspascassés vs de la flotte à cheval'){
      rememberChildren(root,frame);
      for(const node of Array.from(frame.childNodes)){
        if(node.nodeType===3&&/^(?:Bonus|Malus) :\s*$/.test(node.data)&&line(node.previousSibling)&&line(node.nextSibling)){
          const empty=root.ownerDocument.createElement('div');empty.textContent=node.data;node.replaceWith(root.ownerDocument.createElement('br'),empty);continue;
        }
        if(!is(node,'font[color]')||node.children.length||node.attributes.length!==1||!visibleMarker(node,root)||!line(node.nextSibling))continue;
        const match=/^(\d+)( \(\+\s*(?:100|26)\/tours\))$/.exec(node.textContent);
        if(!match||!['red','green'].includes(node.getAttribute('color')))continue;
        const full=node.cloneNode(false);full.textContent=match[1];node.replaceWith(full,match[2]);
      }
      return heading;
    }
    if(rule==='pvDragnizzo'&&title==='combat dragnizzo, néoléo - ennemi'){
      const labels=Array.from(frame.childNodes).filter(n=>n.nodeType===3&&/^Dragnizzo : 8$/.test(n.data));
      const text=labels[0],hp=text?.nextSibling;
      if(labels.length!==1||!line(text.previousSibling)||!is(hp,'font[color="green"]')||
         hp.attributes.length!==1||hp.children.length||hp.textContent!=='65'||!visibleMarker(hp,root)||
         !line(hp.nextSibling))return;
      rememberChildren(root,frame);
      const full=hp.cloneNode(false);full.textContent='865';
      text.replaceWith('Dragnizzo : ');hp.replaceWith(full);
    }
    if(rule==='aquachalo'&&/^(?:début du )?combat olórin calen, equinoxe, garràn et athanasia darkan - kelpi a, kelpi b et élémentaire d'eau$/.test(title)){
      const notes=Array.from(frame.childNodes).filter(n=>n.nodeType===3&&
        /^Respirateur : Aquachalo \(\+200 ; v\+75\. Aqua-respirateur amélioré : [^<>]{1,120}\)$/.test(n.data));
      if(notes.length!==1||!line(notes[0].previousSibling)||!line(notes[0].nextSibling))return;
      rememberChildren(root,frame);
      const equipment=root.ownerDocument.createElement('i');equipment.textContent='Respirateur';
      notes[0].replaceWith(equipment,notes[0].data.slice('Respirateur'.length));
      return heading;
    }
  }

  function marineSuffix(root,kind,prefix,t){
    return archiveHas(root,'aquachalo')&&(kind==='vitesse'&&trim(prefix)==='vitesse'&&t==='(+75 par tour) (747 de base)'||
       kind==='vitalité'&&trim(prefix)==='kelpi b'&&t==='- 15 de vitalité/tour');
  }
  function repairMaritimeTurns(root){
    if(exactTurn(root,'posturesShaoni')&&newFormatAllowed(root))return repairShaoni(root);
    if(!exactTurn(root,'kelpisMarania')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||title?.parentElement!==frame||
       !visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const first=key(title.textContent)==='la bagarre avec un gros dada';
    if(!first&&key(title.textContent)!=='doemino, rowtag, marania - kelpis - t2')return;
    const names=['doemino','rowtag','marania','un dada pas content','un copain du dada pas content'];
    if(heads.length!==names.length||frame.querySelectorAll('div.bestiaire-séparation').length!==1)return;
    const divider=frame.querySelector('div.bestiaire-séparation'),item=divider.parentElement;
    const box=frame.querySelector('dl.codebox.spoiler'),ability=box?.parentElement;
    if(!is(item,liSelector)||item.parentElement!==frame||!is(item.firstChild,'i')||
       trim(item.firstChild.textContent)!=='télépathie'||!simpleRule(divider)||!versus(divider.textContent)||
       !line(divider.previousSibling)||item.querySelector('ul,li,ol,dl,blockquote,code,pre,q')||
       !is(ability,liSelector)||ability.parentElement!==frame||!is(ability.firstChild,'i')||
       trim(ability.firstChild.textContent)!=='virtuose'||!is(box.firstElementChild,'dt')||
       trim(box.firstElementChild.textContent)!=='liste des partitions magiques'||
       box.querySelector(vital)||frame.querySelectorAll('dl.codebox.spoiler').length!==1)return;
    const ranges=[];
    for(const [i,hp] of heads.entries()){
      const label=hp.previousElementSibling,name=first?step(label,'previousSibling'):label;
      if(hp.parentElement!==(i===3?item:frame)||!is(name,'strong')||name.children.length||
         key(name.textContent)!==names[i]||!line(name.previousSibling)||hp.previousSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(hp.previousSibling.data)||[hp,name,label].some(n=>n.closest(untouched)||concealed(n,root,true)))return;
      if(first){
        if(!is(label,header)||trim(label.textContent)!=='vitalité'||label.children.length||
           !line(name.nextSibling)||!line(name.nextSibling.nextSibling)||name.nextSibling.nextSibling.nextSibling!==label)return;
        ranges.push(range(name.nextSibling,label));
      }
    }
    const speed=heads[1].parentElement.querySelectorAll('strong.vitesse');
    const actions=Array.from(speed).filter(n=>n.nextSibling?.nodeType===3&&n.nextSibling.data.trim()==='[1638 au T1]');
    if(actions.length!==1||!visibleMarker(actions[0],root))return;
    const value=actions[0],note=value.nextSibling;
    if(!line(note.nextSibling))return;
    recordProtectionNote(root,value,[note]);
    rememberChildren(root,frame,item,ability);
    for(const nodes of ranges)for(const n of nodes)n.remove();
    item.after(box,...range(divider,item.lastChild));
  }

  function repairShaoni(root){
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||title?.parentElement!==frame||
       !visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent)||
       !/^Combat Aventuriers – Créatures aquatiques \(T[123]\)$/.test(title.textContent))return;
    const boxes=frame.querySelectorAll('dl.codebox.spoiler'),box=boxes[0];
    const punch=box?.previousElementSibling?.previousElementSibling,heal=box?.nextElementSibling;
    const owners=Array.from(frame.children).filter(el=>is(el,'strong.djöllfulin')&&key(el.textContent)==='shaoni drajoll');
    if(owners.length!==1||!visibleMarker(owners[0],root)||!legacyTriplet(owners[0].nextElementSibling)||
       boxes.length!==1||box.parentElement!==frame||trim(box.firstElementChild?.textContent||'')!=='les postures'||
       !is(punch,'em')||trim(punch.textContent)!=='pugiliste'||!is(heal,'em')||trim(heal.textContent)!=='maevn'||
       ![punch,heal].every(el=>visibleMarker(el,root)&&!el.children.length&&!el.attributes.length&&
         el.previousSibling?.nodeType===3&&el.previousSibling.data.trim()==='×'&&
         el.nextSibling?.nodeType===3&&/^\s*:\s*\S/.test(el.nextSibling.data)&&line(el.nextSibling.nextSibling)))return;
    const malus=step(heal.nextSibling);
    if(!is(malus,header)||trim(malus.textContent)!=='malus'||!visibleMarker(malus,root))return;
    rememberChildren(root,frame);
    malus.before(box,root.ownerDocument.createElement('br'));
    for(const action of [punch,heal]){
      const group=range(action.previousSibling,action.nextSibling),li=root.ownerDocument.createElement('li');
      li.className='capacité_spéciale';group[0].before(li);li.append(...group);
      resolvedAbilities.set(li,'unknown');saveRepair(root,()=>resolvedAbilities.delete(li));
    }
    const enemy=Array.from(frame.children).find(el=>is(el,'span.bestiaire-nom')&&key(el.textContent)==='kelpi a');
    if(!enemy||!visibleMarker(enemy,root)||enemy.nextSibling?.nodeType!==3||enemy.nextSibling.data!==' : MORT'||
       !line(enemy.previousSibling)||!line(enemy.nextSibling.nextSibling))return;
    const hp=root.ownerDocument.createElement('span');hp.className='vitalité';hp.textContent='MORT';
    enemy.nextSibling.replaceWith(' : ',hp);
  }
  function scopedVessels(root){
    if(!exactTurn(root,'vaisseaux'))return 0;
    const title=root.querySelector('.titre');if(!is(title,'div.titre')||!visibleMarker(title,root)||!isCombatTitle(title.textContent))return 0;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root));
    if(heads.length!==2||heads[0].parentElement!==heads[1].parentElement)return 0;
    const doc=root.ownerDocument,parent=heads[0].parentElement;
    if(!is(parent,'em,i')||parent.attributes.length)return 0;
    const separators=Array.from(parent.children).filter(n=>is(n,'.combat-séparation')&&visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    if(separators.length!==1)return 0;
    const make=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;n.textContent=txt;return n};
    const read=(n,cls,label)=>{
      if(!is(n,'strong.'+cls)||n.attributes.length!==1||n.children.length||!active(n)||concealed(n,root))return null;
      const m=new RegExp('^\\s*'+label+'\\s*:\\s*(\\d+(?:[.,]\\d+)?)\\s*$','i').exec(n.textContent);
      return m?{kind:cls,val:make('strong',cls,m[1]),label:make('span','bestiaire-champ',label),after:[]}:null;
    };
    const rows=[];
    for(const hp of heads){
      const previous=hp.previousElementSibling,typeText=previous?.previousSibling,prior=previous?.previousElementSibling;
      const typeMatch=typeText?.nodeType===3&&/^\s*Type\s*:\s*([\p{L} -]{1,40})\s*$/iu.exec(typeText.data);
      const n=prior?.previousElementSibling;
      if(!line(previous)||!line(prior)||!typeMatch||!bareName(n)||!visibleMarker(n,root)||n.children.length||
         !/\{[^{}]{1,75}\}\s*$/.test(n.textContent)||n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==prior)return 0;
      const speed=hp.nextElementSibling,damage=speed?.nextElementSibling,dodge=damage?.nextElementSibling;
      const h=read(hp,'vitalité','Vitalité'),sp=read(speed,'vitesse','Vitesse'),dm=read(damage,'dégâts','Dégâts'),es=read(dodge,'aura','Esquive');
      if(!h||!sp||!dm||!es||[hp,speed,damage].some((v,i)=>v.nextSibling?.nodeType!==3||!/^\s*[-–—]\s*$/.test(v.nextSibling.data)||v.nextSibling.nextSibling!==[speed,damage,dodge][i]))return 0;
      es.kind='esquive';es.val.className='';es.label=doc.createTextNode('Esquive');
      const type={kind:'type-vehicule',val:make('strong','',typeMatch[1].trim()),label:doc.createTextNode('Type'),after:[]};
      let label=step(dodge),last=dodge,list=null;
      if(is(label,header)&&/^capacités?(?: spéciales?)?$/.test(trim(label.textContent))){
        list=step(label);
        if(!visibleMarker(label,root)||displayHidden(list)||!is(list,'ul,ol')||list.attributes.length||!list.querySelector(':scope > li.capacité_spéciale')||
           Array.from(list.childNodes).some(n=>!is(n,liSelector)&&!line(n)&&!blank(n))||list.querySelector(vital+','+fast+',.dégâts,.titre,.combat-séparation')||unsafe([list]))return 0;
        last=list;
      }else label=null;
      const nodes=range(n,last);
      if(!nodes.length||unsafe(nodes)||nodes.some(v=>v.nodeType===1&&v.matches('.codebox,.spoiler,[hidden],blockquote'))||
         nodes.some(v=>v.nodeType===1&&v.querySelector?.('.codebox,.spoiler,[hidden],blockquote')))return 0;
      rows.push({name:n,health:h,fields:[sp,dm,type,es],nodes,parents:[],out:false,label,none:!list,list,noPortrait:true});
    }
    if(rows.length!==2||!rows[0].nodes.some(n=>n.compareDocumentPosition(separators[0])&4)||!rows[1].nodes.some(n=>n.compareDocumentPosition(separators[0])&2))return 0;
    try{
      const cards=rows.map(build);decorateTitle(title,cards);
      if(decorate(separators[0],'data-fdc-versus'))compactEdges(separators[0]);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function nestedContest(root){
    return Array.from(root.querySelectorAll('em,i')).some(n=>{
      if(!visibleMarker(n,root)||n.children.length||!official.test(trim(n.textContent)))return false;
      const speed=step(n);
      if(!is(speed,fast)||!visibleMarker(speed,root)||speed.children.length||integer(speed.textContent)===null)return false;
      return Array.from(root.querySelectorAll('li.capacité_spéciale > .combat-séparation')).some(sep=>
        sep.parentElement.parentElement===n.parentElement&&!concealed(sep,root,true)&&simpleRule(sep)&&
        (speed.compareDocumentPosition(sep)&4)&&versus(sep.textContent));
    });
  }
  function scopedArchive(root){
    if(!archiveHas(root,'lectureFinale'))return 0;
    const attested=archiveProof(root)||nestedContest(root)||Array.from(root.querySelectorAll('.titre')).some(n=>versusNames(n,root))||
      Array.from(root.querySelectorAll(legacyRule)).some(n=>visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    if(!archiveContext(root)||
       /\[quote(?:=|\])|\[spoiler(?:=|\])/i.test(root.textContent))return 0;
    const doc=root.ownerDocument,guard=reservedZones+',[hidden],[inert],[aria-hidden="true"]';
    const visible=n=>n?.nodeType===1&&!n.closest(guard)&&!concealed(n,root);
    const cap=n=>is(n,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(n.textContent));
    const gap=n=>line(n)||(n?.nodeType===3&&!n.data.trim())||n?.nodeType===8;
    const num=s=>/^(?:[-−+]?\d[\d\s.,]*(?:%|\s*\([^()]{1,60}\))?|\d+\s+vies?|k\s*\.?\s*o\.?|mort(?:e)?|atomisé(?:e)?)$/iu.test(s.trim());
    const make=(tag,cls,s='')=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
    const parents=new Map();
    function remember(n){if(n&&!parents.has(n))parents.set(n,Array.from(n.childNodes));}
    function nameOf(hp){
      const source=hp.previousElementSibling,sep=hp.previousSibling;
      if(!visible(source)||siegeEngine(source.textContent)||sep?.nodeType!==3||!/^\s*(?:\([^()]{1,120}\)\s*)?:\s*$/u.test(sep.data)||source.nextSibling!==sep||sep.nextSibling!==hp||
         source.textContent.trim().length>120||!source.textContent.trim()||/^(?:vitalité|vitesse|dégâts?|aura|absorption|soins?|bonus|capacités?)$/i.test(trim(source.textContent)))return;
      if(is(source,'strong[class]')&&!stat(source)&&!is(source,'.equipe')&&(!is(source,header)||source.classList.contains('invocation')||bareName(source))){
        return {source,name:source,note:sep.data.includes('(')?doc.createTextNode(sep.data.trim().replace(/\s*:\s*$/,'')):null};
      }
      if(is(source,'a[href]')&&!source.children.length&&/^https:\/\/www\.lemondededuralas\.org\/t173-types-de-combats#[^\s]+$/i.test(source.getAttribute('href')||'')&&
         Array.from(source.attributes).every(a=>/^(?:href|class|rel|target|title)$/.test(a.name))){
        const name=make('strong','pnj');name.append(archiveCopy(source));return {source,name,note:null};
      }
    }
    function cleanCalc(field,extra,save){
      const v=field.val,boxes=Array.from(v.children).filter(n=>is(n,'dl.codebox.spoiler'));
      if(!boxes.length)return field;
      if(boxes.length!==v.children.length||boxes.some(n=>!/^calc\s*:?$/i.test(n.querySelector(':scope > dt')?.textContent.trim()||'')||n.querySelector('form,script,style,iframe'))||
         !num(Array.from(v.childNodes).filter(n=>n.nodeType===3).map(n=>n.data).join('')))return null;
      const copy=make('strong',v.className,Array.from(v.childNodes).filter(n=>n.nodeType===3).map(n=>n.data).join('').trim());
      extra.push(...boxes);save.push(v);return {...field,val:copy};
    }
    function scopedField(v,label,kind){
      let field=readField(v,label,kind),end=field.end;
      const a=end.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
      if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.vitesse,strong.dégâts')&&b.className===v.className&&
         !b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\)\s*$/.test(c.data)&&line(c.nextSibling)){
        field.after.push(a,b,c);field.end=c;
      }else if(kind==='vitalité'&&a?.nodeType===3&&/^\s*(?:paralys[ée]e?|étourdi(?:e)?)\s*$/iu.test(a.data)&&line(a.nextSibling)){
        field.after.push(a);field.end=a;
      }else if(kind==='dégâts'&&!field.after.length&&v.querySelector(strike)&&a?.nodeType===3&&line(a.nextSibling)){
        const m=/^\s*(\d+)\s+(au T\d{1,3})\s*$/i.exec(a.data);
        if(m){const value=v.cloneNode(true);value.append(' '+m[1]);field.val=value;field.after.push(doc.createTextNode(' '+m[2]));field.end=a;}
      }
      return field;
    }
    function core(hp){
      if(!visible(hp)||stat(hp)!=='vitalité')return;
      const head=nameOf(hp);if(!head)return;
      const extra=[],saved=[],fields=[];
      let health=scopedField(hp,null,'vitalité'),healthValue=cleanCalc(health,extra,saved);
      if(!healthValue)return;
      health=healthValue;
      if(!num(health.val.textContent)&&!hp.querySelector(strike)&&!/^\d/.test(health.val.textContent.trim()))return;
      let end=health.end,next=step(end),mirage=null;
      for(let i=0;i<3;i++){
        if(is(next,header)&&trim(next.textContent)==='mirage'){
          const v=step(next);
          if(!is(v,'strong:not([class]),font[color]')||v.children.length||integer(v.textContent)===null||next.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(next.nextSibling.data)||!line(v.nextSibling))break;
          mirage=range(next,v);end=v;next=step(end);continue;
        }
        let wrapper=null,inner=null,label=next;
        if(is(next,'u')&&!next.attributes.length)wrapper=inner=next;
        else if(is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&!next.firstChild.attributes.length){wrapper=next;inner=next.firstChild}
        if(inner)label=inner.firstElementChild;
        if(!is(label,header)||!labels.aura.test(trim(label.textContent)))break;
        const v=step(label);
        if(!is(v,'strong.aura,span.aura,font[color]')||!visible(v)&&!wrapper||!num(v.textContent)||
           !/^\s*:\s*$/.test(range(label,v).slice(1,-1).map(n=>n.textContent).join('')))break;
        if(is(v,'font')&&(!/^(?:blue|dodgerblue|#0094de|#00b2ff|#0000ff)$/i.test(v.getAttribute('color')||'')||
          v.children.length&&!(v.childNodes.length===1&&is(v.firstChild,'span')&&!v.firstChild.attributes.length&&v.firstChild.childNodes.length===1&&is(v.firstChild.firstChild,strike)&&!v.firstChild.firstChild.attributes.length&&!v.firstChild.firstChild.children.length)))break;
        if(wrapper){
          const rest=range(v,inner.lastChild).slice(1);
          if(rest.some(n=>n.nodeType!==3)||rest.map(n=>n.textContent).join('').trim()&&!/^\s*\([^()]{1,100}\)\s*$/.test(rest.map(n=>n.textContent).join('')))break;
          const val=make('strong','aura'),style=make(inner.localName,'',v.textContent);
          val.append(style);
          fields.push({kind:'aura',val,label:label.cloneNode(true),after:rest.map(n=>{const c=make(inner.localName,'',n.textContent);return c})});
          end=wrapper;next=step(end);
        }else{
          const f=scopedField(v,label,'aura');
          if(is(v,'font')){f.val=make('strong','aura');f.val.append(...Array.from(v.childNodes).map(archiveCopy));}
          fields.push(f);end=f.end;next=step(end);
        }
      }
      let complete=true;
      for(const kind of ['vitesse','dégâts']){
        const label=next,v=step(label);
        if(!is(label,header)||!labels[kind].test(trim(label.textContent))||stat(v)!==kind||
           !/^\s*:\s*$/.test(range(label,v).slice(1,-1).map(n=>n.textContent).join(''))){complete=false;break}
        const f=cleanCalc(scopedField(v,label,kind),extra,saved);
        if(!f||!/^[-−+]?\d/.test(f.val.textContent.trim())&&!ko(f.val.textContent)){complete=false;break}
        fields.push(f);end=f.end;next=step(end);
      }
      const auxiliary=!complete&&fields.length===0&&/^(?:mirage|totem)$/i.test(head.source.textContent.trim())&&
        /^\d+(?:\s+vies?)?$/i.test(health.val.textContent.trim())&&!is(next,header);
      if(!complete&&!auxiliary)return;
      return {...head,hp,health,fields,end,next,mirage,extra,saved,auxiliary,complete};
    }
    function oldDuel(){
      const titles=Array.from(root.querySelectorAll('div.titre')).filter(n=>visibleMarker(n,root));
      if(titles.length!==1)return false;
      const title=titles[0],text=key(title.textContent);
      const capture=/^\[capture\]\s+.{1,80}\s+[-–—]\s+(.{1,80})$/u.exec(text);
      const sheet=/^fiche de (.{1,100})$/u.exec(text);
      if(!(capture&&archiveHas(root,'captureFilet')||sheet&&archiveHas(root,'ficheCentree')))return false;
      const fighters=[];
      for(const hp of root.querySelectorAll(vital)){
        if(hp.closest('li,ul,ol,'+reservedZones))continue;
        if(!visibleMarker(hp,root))return false;
        const row=core(hp);
        if(!row?.complete||row.source.parentElement!==title.parentElement||
           !(title.compareDocumentPosition(row.source)&4)||!range(row.source,row.end).every(n=>n.nodeType!==1||visibleMarker(n,root)))return false;
        fighters.push(row);
      }
      if(fighters.length<2)return false;
      const left=fighters[0],right=fighters[1];
      if(capture&&(!is(left.source,'.bestiaire-nom')||!is(right.source,'.bestiaire-nom')||key(right.name.textContent)!==capture[1]))return false;
      if(sheet&&key(left.name.textContent)!==sheet[1])return false;
      return range(left.end,right.source).some(node=>{
        if(!visibleMarker(node,root))return false;
        if(capture)return is(node,'hr');
        const sep=is(node,'div[align="center"]')&&node.children.length===1&&
          key(node.textContent)===key(node.firstElementChild.textContent)?node.firstElementChild:node;
        return is(sep,'div.titre2')&&is(node,'[align="center"]')&&simpleRule(sep)&&versus(sep.textContent);
      });
    }
    if(!attested&&!oldDuel())return 0;
    saveRepair(root,()=>{for(const [n,children] of parents)n.replaceChildren(...children)});
    function beforeBoundary(start){
      for(let n=start.previousSibling;n;n=n.previousSibling){
        if(is(n,vital)||is(n,header)||is(n,liSelector))break;
        if(is(n,'.combat-séparation,.bestiaire-séparation')&&simpleRule(n)&&(versus(n.textContent)||!n.textContent.trim())){start=n;break;}
        if(n.nodeType===1&&!is(n,'br,em,i,b,strong,span,font,a,u'))break;
      }
      while(gap(start.previousSibling))start=start.previousSibling;
      return start;
    }
    function lift(c){
      let start=c.source,parent=start.parentElement;
      if(!parent||!parent.closest(liSelector))return false;
      if(is(parent,strike)){
        const shell=parent.parentElement;
        if(is(shell,'span')&&!shell.attributes.length&&shell.firstChild===parent&&parent.firstElementChild===start&&
           (shell.childNodes.length===1||shell.childNodes.length===2&&is(shell.lastChild,'div.sans_br')&&!shell.lastChild.querySelector(vital+','+fast+',.dégâts'))){
          start=shell;parent=shell.parentElement;
        }else if(is(parent.parentElement,liSelector)&&!parent.attributes.length){
          const old=parent,container=old.parentElement;
          const tail=range(start,old.lastChild);if(!tail.length||unsafe(tail))return false;
          remember(old);remember(container);
          const outer=make('span',''),cross=make(old.localName,'');outer.append(cross);cross.append(...tail);old.after(outer);start=outer;parent=container;
        }else return false;
      }
      for(let depth=0;depth<4&&parent&&parent!==root;depth++){
        if(!is(parent,liSelector)&&!(is(parent,'em,i,b,span')&&!parent.attributes.length&&parent.closest(liSelector)))break;
        if(parent.closest('ul,ol')||parent.closest(guard))break;
        const container=parent.parentElement;
        if(!container||!is(container,'div,li,em,i,span'))break;
        const begin=beforeBoundary(start),tail=range(begin,parent.lastChild);
        if(!tail.length||unsafe(tail)||tail.some(n=>n.nodeType===1&&n.matches('blockquote,q,pre,code,form,script,style,template')))break;
        remember(parent);remember(container);
        parent.after(...tail);
        start=begin;parent=container;
        const prev=begin.previousSibling;
        if(is(prev,liSelector)&&!prev.textContent.trim()&&!prev.querySelector('img,dl,ul,ol'))prev.remove();
      }
      return !c.source.closest(liSelector);
    }
    try{
      for(let i=0;i<5;i++){
        let moved=false;
        for(const hp of Array.from(root.querySelectorAll(vital))){
          const c=core(hp);if(c&&c.source.closest(liSelector)&&lift(c)){moved=true;break;}
        }
        if(!moved)break;
      }
      function scopedTail(c){
        const label=c.next,prior=c.end;
        if(archiveHas(root,'invocationPartielle')&&is(c.source,'.invocation')&&cap(label))
          return {last:prior,none:true,partial:true};
        if(is(label,'div.sans_br')&&label.attributes.length===1&&cap(label.firstElementChild)){
          const lab=label.firstElementChild,list=step(lab);
          if(is(list,'ul,ol')&&!list.querySelector('.vitalité,.vitesse,.dégâts,.combat-séparation,.titre')&&!unsafe([list])&&Array.from(label.childNodes).every(n=>n===lab||n===list||line(n)||blank(n)))
            return {last:label,label:lab,list,parents:[label]};
        }
        let t=abilities(label,prior);
        if(t&&!t.partial)return t;
        if(!cap(label))return t||{last:prior,none:true,partial:true};
        const first=step(label);
        if(is(first,'span,s,strike,del')&&first.querySelector(vital)&&Array.from(first.querySelectorAll(vital)).some(n=>nameOf(n)))
          return {last:label.nextSibling&&blank(label.nextSibling)?label.nextSibling:label,none:true};
        if(is(first,'dl.codebox.spoiler')&&!unsafe([first])&&/^partitions\s*:?$/i.test(first.querySelector(':scope > dt')?.textContent.trim()||'')){
          const next=step(first),r=abilities(next,first);
          if(r&&!r.partial)return {...r,interstitial:[first]};
          return {last:first,none:true,partial:!!next,interstitial:[first]};
        }
        const lines=[];let cursor=first,last=label,duplicates=0;
        const rowSafe=n=>n.nodeType===3||n.nodeType===1&&is(n,'em,i,b,strong,span,font,u,s,strike,del,a,small')&&
          !n.matches('form,script,style,template')&&!n.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,li,ul,ol,div,br,.codebox,form,script,style,template')&&
          Array.from(n.attributes).every(a=>!/^(?:on|srcdoc)/i.test(a.name));
        for(let i=0;i<18&&cursor;i++){
          let marker=null,head=cursor;
          if(cap(cursor)){
            duplicates++;head=step(cursor);
            if(!is(head,'em,i'))break;
          }else if(cursor?.nodeType===3&&/^\s*[-*–—]\s*$/.test(cursor.data)){
            marker=cursor;head=cursor.nextSibling;
          }else if(is(cursor,'span,s,strike,del')&&/^\s*[-*–—]\s*/.test(cursor.textContent)&&rowSafe(cursor)){
            lines.push([cursor]);last=cursor;cursor=step(last);continue;
          }else if(i===0&&is(first,'em,i')&&first.textContent.trim()&&first.nextSibling?.nodeType===3&&first.nextSibling.data.trim()){head=first;}
          else if(i===0&&is(first,'span,s,strike,del')&&first.querySelector('i,em')&&rowSafe(first)&&!first.querySelector(vital)){
            lines.push([first]);last=first;cursor=step(last);break;
          }else break;
          if(!head||!rowSafe(head))break;
          const parts=[];
          for(let n=head;n&&!line(n);n=n.nextSibling){if(!rowSafe(n)){parts.length=0;break}parts.push(n);}
          if(!parts.length||!parts.map(n=>n.textContent).join('').trim()||parts.length>30)break;
          lines.push(parts);last=parts.at(-1);cursor=step(last);
          if(!cursor||(!cap(cursor)&&!(cursor.nodeType===3&&/^\s*[-*–—]\s*$/.test(cursor.data))&&!(is(cursor,'span,s,strike,del')&&/^\s*[-*–—]\s*/.test(cursor.textContent))))break;
        }
        if(lines.length){
          const list=make('ul','');
          for(const parts of lines){
            const li=make('li','');li.append(...parts.map(archiveCopy));
            const stateClass=legacyStateClass(legacyStateFlags(li.textContent.replace(/\{([^{}]+)\}([.;]?\s*)$/,'[$1]$2')));
            if(stateClass)li.className=stateClass;
            else if(li.querySelector(strike))li.className='fdc-archive-unclassified';
            list.append(li);
          }
          if(duplicates)duplicateLabels.set(label,duplicates);
          return {last,label,list,none:false,partial:cap(cursor)};
        }
        return t||{last:prior,none:true,partial:true};
      }
      const rows=[],unread=[];
      for(const hp of Array.from(root.querySelectorAll(vital))){
        if(!visible(hp)||!nameOf(hp))continue;
        const c=core(hp);
        if(!c||hp.closest(liSelector)){unread.push(hp);continue;}
        let tail=scopedTail(c);
        let nodes=range(c.source,tail.last),crossed=false,parentsSaved=c.saved.slice();
        if(!nodes.length||unsafe(nodes)){unread.push(hp);continue;}
        const bar=c.source.parentElement,outer=bar?.parentElement;
        if(is(bar,strike)&&is(outer,'span')&&!outer.attributes.length&&!bar.attributes.length&&outer.firstChild===bar){
          const rest=[...bar.childNodes].filter(n=>!nodes.includes(n)&&!gap(n));
          if(rest.length){unread.push(hp);continue;}
          if(outer.childNodes.length===2&&is(outer.lastChild,'div.sans_br')&&!outer.lastChild.querySelector(vital+','+fast+',.dégâts')){
            const box=outer.lastChild,lab=box.querySelector(header),list=box.querySelector('ul,ol');
            const items=list&&Array.from(list.querySelectorAll('li'));
            if(!cap(lab)||!items?.length||items.some(li=>!is(li,liSelector)||unsafe([li])||li.querySelector('li,ul,ol,form,script,style,template'))){unread.push(hp);continue;}
            const copy=make('ul','');
            for(const li of items){const item=make('li',li.className),cross=make('s','');cross.append(...Array.from(li.childNodes).map(archiveCopy));item.append(cross);copy.append(item);}
            tail={...tail,label:lab.cloneNode(true),list:copy,none:false,partial:false};
          }else if(outer.childNodes.length!==1){unread.push(hp);continue;}
          crossed=true;nodes=[outer];parentsSaved.push(outer,bar);
          if(archiveHas(root,'fosse')&&cap(c.next)&&is(step(outer),liSelector)&&/^dans la fosse\b/i.test(step(outer).textContent.trim())&&
             !step(outer).querySelector(vital+','+fast+',.dégâts,.combat-séparation')&&!unsafe([step(outer)])){
            const item=step(outer);nodes=range(outer,item);tail={label:c.next,last:item,loose:[item],none:false};
          }
        }else if(bar.closest(strike)){unread.push(hp);continue;}
        const alien=nodes.flatMap(n=>n.nodeType===1?(is(n,vital)?[n]:[...n.querySelectorAll(vital)]):[]).filter(n=>n!==hp&&nameOf(n));
        if(alien.length){unread.push(hp);continue;}
        const health=effective(hp),out=ko(health)||/^0(?:\s+vies?)?\s*$/.test(health)||attestedDefeat(hp,c.source,root)||
          archiveHas(root,'atomise')&&/^atomisé(?:e)?$/i.test(hp.textContent.trim())&&!!hp.querySelector(strike);
        rows.push({name:c.name,health:c.health,fields:c.fields,nodes,parents:parentsSaved.concat(tail.parents||[]),
          out,retired:crossed&&!out,healthOnly:c.auxiliary,auxiliary:c.auxiliary,
          label:tail.label,none:tail.none,list:tail.list,loose:tail.loose,rows:tail.rows,preface:tail.preface,
          partial:!!tail.partial||/^atomisé(?:e)?$/i.test(hp.textContent.trim())&&!out,
          note:c.note,interstitial:c.extra.concat(tail.interstitial||[]),legacyMirage:c.mirage});
      }
      if(rows.filter(r=>!r.auxiliary).length<2){restore(root);return 0;}
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(!root.contains(n)||Array.from(used).some(x=>x===n||x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      const independent=[];
      if(archiveHas(root,'invocationPartielle'))for(const [i,row] of rows.entries()){
        if(!row.partial||i<2||!is(row.nodes[0],'.invocation')||!rows[i+1])continue;
        const label=step(row.nodes.at(-1)),items=[];
        if(!cap(label)||!visibleMarker(label,root)||label.children.length||!line(label.previousSibling))continue;
        let next=step(label);
        while(is(next,liSelector)&&visible(next)&&!unsafe([next])&&items.length<50&&
            !exposedContent(next,'.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre').length){
          items.push(next);next=step(next);
        }
        if(items.length<2||!is(next,'div.combat-séparation')||!visibleMarker(next,root)||!versus(next.textContent)||
           step(next)!==rows[i+1].nodes[0]||step(rows[i-1].nodes.at(-1))!==row.nodes[0]||
           step(rows[i-2].nodes.at(-1))!==rows[i-1].nodes[0])continue;
        const nodes=range(label,items.at(-1));
        if(!nodes.length||nodes.some(n=>used.has(n)||!(n===label||items.includes(n)||blank(n)||line(n))))continue;
        const group=replaceGroup(nodes,'data-fdc-powers'),list=make('ul','');
        saveRepair(root,()=>undo(group));list.append(...items);group.append(label,list);
        independent.push(group);row.partial=false;
      }
      if(unread.length||rows.some(r=>r.partial))partialArchives.add(root);
      const cards=rows.map(buildArchive);
      recognizeZeroKO(cards,false);
      for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
      for(const el of root.querySelectorAll('.combat-séparation,.bestiaire-séparation,.titre2')){
        if(!visible(el)||!simpleRule(el)||!(versus(el.textContent)||!el.textContent.trim()))continue;
        if(cards.some(c=>c.compareDocumentPosition(el)&4)&&cards.some(c=>c.compareDocumentPosition(el)&2)){
          if(decorate(el,'data-fdc-versus'))compactEdges(el);
        }
      }
      return finishArchive(root,cards,independent);
    }catch(error){restore(root);throw error}
  }
  function recordProtectionNote(root,hp,notes){
    oldProtectionNotes.set(hp,notes);
    saveRepair(root,()=>oldProtectionNotes.delete(hp));
  }
  function repairOldDoubles(root){
    const rules=['mirageAvantContre','liberationKaina','duelDiv','invocationsHilda','doubleElijah',
      'noteEhawee','marqueVarnas'];
    const rule=rules.find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.querySelector('.titre');
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||title?.parentElement!==frame||title.children.length||
       !visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||rawOpening.test(frame.textContent))return;
    if(rule==='mirageAvantContre')return releaseFallenDouble(root,frame,key(title.textContent));
    if(rule==='liberationKaina')return repairLiberation(root,frame,key(title.textContent));
    if(rule==='duelDiv')return repairNestedPowers(root,frame,key(title.textContent));
    if(rule==='invocationsHilda')return repairHildaHeads(root,frame,key(title.textContent));
    if(rule==='doubleElijah')return repairElijahDouble(root,frame,key(title.textContent));
    if(key(title.textContent)!==(rule==='marqueVarnas'?'les pêcheurs fous contre mégalodon t.1':
       'la gentille garde zéphyr contre la garde zéphyr qui a peur du feu'))return;
    for(const hp of Array.from(frame.children).filter(el=>is(el,'strong.vitalité'))){
      const name=hp.previousElementSibling,first=hp.nextSibling;
      if(!visibleMarker(hp,root)||!visibleMarker(name,root)||hp.children.length||name.children.length||
         first?.nodeType!==3||!/^\d+$/.test(hp.textContent))continue;
      let end=first;
      if(rule==='marqueVarnas'){
        if(!is(name,'strong.vampire')||key(name.textContent)!=='constantïn'||
           !/^\s*⌫ \(protégé par Varnas\)\s*$/.test(first.data))continue;
      }else{
        const box=first.nextSibling,bar=box?.firstChild;
        if(!is(name,'strong.elfe')||key(name.textContent)!=='ehawee'||first.data.trim()||!is(box,'span')||box.attributes.length||
           box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||bar.children.length||
           !/^\(-\d+\/tour\)$/.test(bar.textContent)||!visibleMarker(box,root))continue;
        end=box;
      }
      const label=step(end);
      if(line(end.nextSibling)&&is(label,header)&&trim(label.textContent)==='vitesse'&&stat(step(label))==='vitesse')
        recordProtectionNote(root,hp,range(first,end));
    }
  }

  function protectionFields(start,speed,damage,root){
    const s=step(start),sv=step(s),d=step(sv),dv=step(d);
    if(!is(s,header)||trim(s.textContent)!=='vitesse'||stat(sv)!=='vitesse'||sv.textContent.trim()!==speed||
       !is(d,header)||trim(d.textContent)!=='dégâts'||stat(dv)!=='dégâts'||dv.textContent.trim()!==damage||
       !line(s.previousSibling)||!line(d.previousSibling)||[s,sv,d,dv].some(n=>n.children.length||
         n.attributes.length!==1||!visibleMarker(n,root))||[sv,dv].some(n=>n.previousSibling?.nodeType!==3||
         !/^\s*:\s*$/.test(n.previousSibling.data)))return;
    return dv;
  }
  function zeroProtectionHead(name,hp){
    return is(name,'strong,span')&&name.attributes.length===1&&!name.children.length&&
      is(hp,'strong.vitalité')&&hp.attributes.length===1&&!hp.children.length&&hp.textContent==='0'&&
      name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&name.nextSibling.nextSibling===hp;
  }
  function repairHildaHeads(root,frame,title){
    if(title!=='[auto-duel] hilda contre melhyndil')return;
    const heads=Array.from(frame.children).filter(el=>is(el,'strike'));
    if(!heads.length||heads.length>2)return;
    for(const [i,bar] of heads.entries()){
      const name=bar.firstChild,hp=bar.lastChild;
      if(bar.attributes.length||!visibleMarker(bar,root)||!is(name,'strong.invocation')||!zeroProtectionHead(name,hp)||
         key(name.textContent)!==['teiwaz, ours gardien','is, marmotte gardienne'][i]||!line(bar.previousSibling))return;
      const damage=protectionFields(bar,'158','121',root),label=step(damage);
      if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!visibleMarker(label,root)||
         !line(label.previousSibling)||label.nextSibling?.nodeType!==3||!/^\s*:\s*\/\s*$/.test(label.nextSibling.data)||
         !line(label.nextSibling.nextSibling))return;
    }
    rememberChildren(root,frame,...heads);
    for(const bar of heads)bar.replaceWith(...bar.childNodes);
  }
  function repairElijahDouble(root,frame,title){
    const split=/^\[auto-duel\] alyena versus elijah \[tour [23]\]$/.test(title);
    if(!split&&title!=='[auto-duel] eyara contre elijah t3')return;
    const name=root.querySelector(split?'span.bestiaire-nom':'span.bestiaire-name'),hp=name?.nextElementSibling;
    if(!zeroProtectionHead(name,hp)||key(name.textContent)!=='mirage'||!visibleMarker(name,root)||
       root.querySelectorAll(split?'span.bestiaire-nom':'span.bestiaire-name').length!==1)return;
    const replace=()=>{
      const actor=root.ownerDocument.createElement('strong');
      actor.className='bestiaire-nom';actor.textContent=name.textContent;
      name.replaceWith(actor);
    };
    if(split){
      const bar=name.parentElement,first=bar.parentElement,loss=first.nextSibling,gap=loss?.nextSibling;
      const second=gap?.nextSibling,tail=second?.firstChild;
      if(![root,frame].includes(first.parentElement)||!line(first.previousSibling)||!line(gap)||loss?.nodeType!==3||
         !/^\s*-1000\s*$/.test(loss.data)||![first,second].every(box=>is(box,'span')&&!box.attributes.length&&
            box.childNodes.length===1&&is(box.firstChild,'strike')&&!box.firstChild.attributes.length&&visibleMarker(box,root))||
         bar.firstChild!==name||bar.lastChild!==hp||step(second))return;
      const fields=Array.from(tail.children);
      if(fields.length!==5||fields.some(n=>!visibleMarker(n,root))||!line(fields[2])||fields[0]!==tail.firstChild||fields[4]!==tail.lastChild||
         !is(fields[0],header)||trim(fields[0].textContent)!=='vitesse'||
         !is(fields[3],header)||trim(fields[3].textContent)!=='dégâts'||
         stat(fields[1])!=='vitesse'||stat(fields[4])!=='dégâts'||
         [fields[1],fields[4]].some(n=>n.textContent!=='0'||n.children.length||n.previousSibling?.nodeType!==3||
           !/^\s*:\s*$/.test(n.previousSibling.data)))return;
      rememberChildren(root,first.parentElement,bar,tail);
      first.replaceWith(...bar.childNodes);second.replaceWith(...tail.childNodes);
      recordProtectionNote(root,hp,[loss]);
    }else{
      const blank=hp.nextSibling,red=blank?.nextSibling;
      if(name.parentElement!==frame||!line(name.previousSibling)||blank?.nodeType!==3||blank.data.trim()||
         !is(red,'font[color="red"]')||red.attributes.length!==1||red.children.length||
         !/^-\d{1,5} -\d{1,5}$/.test(red.textContent)||!visibleMarker(red,root))return;
      const damage=protectionFields(red,'0','0',root);
      if(!damage||step(damage))return;
      rememberChildren(root,frame);
      recordProtectionNote(root,hp,[blank,red]);
    }
    replace();
  }

  function repairLiberation(root,frame,title){
    if(!/^\[quête spéciale 03\] combat de libération de kaïna - t[12]$/.test(title))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const [ara,hp]=heads.slice(1),name=hp?.previousElementSibling,sep=step(hp);
    if(heads.length!==5||heads.some(v=>!visibleMarker(v,root))||!legacyTriplet(ara)||
       key(ara.previousElementSibling.textContent)!=='dame ara'||hp.parentElement!==frame||
       !is(name,'strong')||name.attributes.length||name.children.length||name.textContent!=='Mirage'||
       !line(name.previousSibling)||step(name)!==hp||!is(sep,'div.bestiaire-séparation')||
       sep.attributes.length!==1||sep.childNodes.length||!visibleMarker(sep,root)||
       hp.children.length||hp.textContent!=='1000'||!visibleMarker(name,root))return;
    saveRepair(root,()=>name.removeAttribute('class'));
    name.className='bestiaire-nom';
    const b=heads[4],actor=b.previousElementSibling,bar=b.parentElement,box=bar.parentElement;
    if(!is(actor,'strong')||actor.attributes.length||actor.children.length||key(actor.textContent)!=="rongeur d'os b"||
       !is(bar,'strike')||bar.attributes.length||bar.firstChild!==actor||!is(box,'span')||box.attributes.length||
       box.childNodes.length!==1||box.parentElement!==frame||!line(box.previousSibling)||step(box)||
       b.children.length||b.textContent!=='400'||!visibleMarker(box,root)||!protectionFields(b,'600','200',root))return;
    saveRepair(root,()=>actor.removeAttribute('class'));
    actor.className='bestiaire-nom';
  }
  function releaseFallenDouble(root,frame,title){
    const duel=title==='[duel] dame ara contre elijah [t4]';
    if(!duel&&title!=='[combat] dame ara contre rowtag [t2]')return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const [owner,hp,enemy]=heads.slice(duel?0:1),name=hp?.previousElementSibling;
    if(heads.length!==4||!zeroProtectionHead(name,hp)||!is(name,'strong.bestiaire-nom')||
       key(name.textContent)!=='mirage'||!legacyTriplet(owner)||!legacyTriplet(enemy,true)||
       key(owner.previousElementSibling.textContent)!==(duel?'dame ara':'dame de fer')||
       key(enemy.previousElementSibling.textContent)!==(duel?'elijah':'rowtag, la revanche'))return;
    const bar=name.parentElement,box=bar.parentElement,item=box.parentElement,divider=step(box);
    if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==name||step(hp)||
       hp.nextSibling&&(!blank(hp.nextSibling)||hp.nextSibling.nextSibling)||
       !is(box,'span')||box.attributes.length||box.childNodes.length!==1||!line(box.previousSibling)||
       !is(item,liSelector)||item.parentElement!==frame||unsafe([item])||item.querySelector('ul,li,ol,dl,blockquote,code,pre,q')||
       !is(item.firstElementChild,'em')||trim(item.firstElementChild.textContent)!==(duel?'rapidité':'régénération')||
       !is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       step(divider)!==enemy.previousElementSibling||[box,bar,hp,name,divider,enemy].some(n=>concealed(n,root,true)||n.closest(reservedZones)))return;
    if(duel){
      const damage=legacyTriplet(owner).last,open=damage.nextSibling,value=open?.nextSibling,end=value?.nextSibling;
      if(!is(damage,'strong.dégâts')||!damage.querySelector('span > strike')||open?.nodeType!==3||
         !/^\s*\($/.test(open.data)||!is(value,'strong')||value.attributes.length||value.children.length||
         !/^\d+$/.test(value.textContent)||end?.nodeType!==3||end.data!==' pour la prochaine attaque)'||
         !line(end.nextSibling)||!visibleMarker(value,root))return;
      recordProtectionNote(root,damage,[open,value,end]);
    }
    rememberChildren(root,frame,item,bar);
    if(hp.nextSibling)hp.nextSibling.remove();
    item.after(...range(box.previousSibling,item.lastChild));
  }

  function explorerMirage(card){
    const root=card.closest('.postbody');
    if(card.dataset.personnage!=='corbeau'||!newFormatAllowed(card,true))return;
    const capture=exactTurn(root,'captureCorbeau',true);
    if(!capture&&!exactTurn(root,'explorateurs',true))return;
    const name=step(card),actor=name?.firstElementChild,hp=step(name),next=step(hp);
    if(!is(name,'strong.invocation')||name.attributes.length!==1||!line(name.previousSibling)||
       name.childNodes.length!==2||name.firstChild.nodeType!==3||key(name.firstChild.data)!=='image rémanente de'||
       !is(actor,'span.humain')||actor.attributes.length!==1||actor.classList.length!==1||actor.children.length||key(actor.textContent)!=='corbeau'||
       name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
       !is(hp,vital)||hp.attributes.length!==1||hp.children.length||
       [name,actor,hp].some(n=>!visibleMarker(n,root))||unsafe([name,hp]))return;
    if(capture){
      const owner=card.querySelector('.fdc-head > strong.bestiaire-nom.humain');
      const creation=card.querySelector(':scope > ul > li.capacité_spéciale');
      if(!owner||owner.classList.length!==2||owner.children.length||!creation||
         name.classList.length!==1||hp.classList.length!==1||
         !is(creation.firstChild,'em')||trim(creation.firstChild.textContent)!=='mirage'||
         !/^Mirage\s*:\s*Crée une image rémanente\b/i.test(creation.textContent.trim())||
         !readableChildren(creation)||displayHidden(creation)||
         hp.textContent!=='1000'||next||hp.nextSibling&&!line(hp.nextSibling))return;
    }else if(hp.textContent!=='200'||!is(next,'[data-fdc]')||!originals.has(next)||
             next.dataset.personnage!=="mowgl'ia"||!line(hp.nextSibling))return;
    build({auxiliary:true,noPortrait:true,healthOnly:true,name,health:{kind:'vitalité',val:hp,after:[]},
      nodes:range(name,hp),fields:[],parents:[],none:true});
    return true;
  }
  function repairScopedPartialLists(root){
    const clique=exactTurn(root,'listeClique');
    const duel=exactTurn(root,'listeDuel');
    const alyena=exactTurn(root,'listeAlyena');
    const guivres=exactTurn(root,'listeGuivres');
    const crepuscule=exactTurn(root,'listeCrepuscule');
    if(!clique&&!duel&&!alyena&&!guivres&&!crepuscule)return;
    const safe='code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]';
    const visible=n=>n?.nodeType===1&&!n.closest(safe)&&!concealed(n,root)&&newFormatAllowed(n);
    function actor(hp){
      const name=hp.previousElementSibling;if(!visible(hp)||!visible(name)||!bareName(name)||name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp)return;
      let start=name,end=hp;
      const x=name.parentElement;if(is(x,strike)&&!x.attributes.length&&x.childNodes.length===3&&x.firstChild===name&&x.lastChild===hp&&
         is(x.parentElement,'span')&&!x.parentElement.attributes.length&&x.parentElement.childNodes.length===1){start=end=x.parentElement;}
      if(!/^[-−+]?\d|^k\.?\s*o\.?$/iu.test(hp.textContent.trim())&&!(crepuscule&&ko(hp.textContent)))return;
      let label=step(end),speed=step(label),damageLabel=step(speed),damage=step(damageLabel);
      if(!is(label,header)||trim(label.textContent)!=='vitesse'||stat(speed)!=='vitesse'||!is(damageLabel,header)||
         !labels['dégâts'].test(trim(damageLabel.textContent))||stat(damage)!=='dégâts')return;
      return {name:key(name.textContent),start,end:damage,head:name,hp};
    }
    const actors=Array.from(root.querySelectorAll(vital)).map(actor).filter(Boolean);
    const saved=new Map(),remember=n=>{if(n&&!saved.has(n))saved.set(n,Array.from(n.childNodes));};
    const commit=()=>saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);});
    if(clique||duel){
      const shelf=actors.find(a=>a.name==='shelzee'),target=actors.find(a=>a.name===(clique?'kli-cti':'constantïn'));
      if(!shelf||!target)return;
      const cap=step(shelf.end),list=step(cap),start=target.start;
      if(!is(cap,header)||trim(cap.textContent)!=='capacités spéciales'||!is(list,'ul')||list.attributes.length||start.parentElement!==list||!visible(list))return;
      const kids=Array.from(list.childNodes);const i=kids.indexOf(start);if(i<2)return;
      let j=i;
      while(j>0&&(line(kids[j-1])||blank(kids[j-1])||is(kids[j-1],'div.titre')&&versus(kids[j-1].textContent)&&simpleRule(kids[j-1])))j--;
      const prior=kids.slice(0,j),tail=kids.slice(j);
      if(!prior.filter(n=>is(n,liSelector)).length||prior.some(n=>!is(n,liSelector)&&!line(n)&&!blank(n))||
         !prior.some(n=>is(n,liSelector)&&n.querySelector('dl.codebox.spoiler'))||!tail.length||unsafe(tail)||
         !actors.filter(a=>list.contains(a.hp)).every(a=>a.name!=='shelzee'&&tail.some(n=>n===a.start||n.contains?.(a.start))))return;
      const expected=clique?['kli-cti','cop-01','ki-gar',"armement d'épaule de ki-gar"]:['constantïn'];
      if(actors.filter(a=>list.contains(a.hp)).map(a=>a.name).join('|')!==expected.join('|'))return;
      remember(list.parentElement);remember(list);commit();list.after(...tail);return;
    }
    const targets=crepuscule?['crépuscule','milena','tapis volant']:alyena?['alyena ombrenuit','milena','tapis volant']:['guivre','guivre','raziël'];
    const group=actors.filter(a=>targets.includes(a.name));
    if(group.map(a=>a.name).join('|')!==targets.join('|'))return;
    const shell=group[0].start.parentElement;if(!is(shell,'em,i')||shell.attributes.length||!group.every(a=>shell.contains(a.hp))||!visible(shell))return;
    const firstItem=group[1].start.parentElement,secondItem=group[2].start.parentElement;
    if(!is(firstItem,liSelector)||!is(secondItem,liSelector)||firstItem.parentElement!==shell||secondItem.parentElement!==shell||firstItem===secondItem)return;
    const labelOf=n=>key(n.firstElementChild?.textContent||'').replace(/\s*:\s*$/,'');
    if((alyena||crepuscule)&&(!/^spécialisation$/.test(labelOf(firstItem))||!/^dague /.test(labelOf(secondItem)))||
       guivres&&(labelOf(firstItem)!=='enfouissement'||labelOf(secondItem)!=='enfouissement'))return;
    let outer=shell;
    while(is(outer.parentElement,'em,i')&&!outer.parentElement.attributes.length&&Array.from(outer.parentElement.childNodes).every(n=>n===outer||blank(n)))outer=outer.parentElement;
    if(!is(outer.parentElement,'div')||!visible(outer)||unsafe([outer]))return;
    function extraction(item,start){
      const kids=Array.from(item.childNodes);let i=kids.indexOf(start);if(i<1)return;
      while(i>0&&(line(kids[i-1])||blank(kids[i-1])))i--;
      const tail=kids.slice(i),prior=kids.slice(0,i);
      if(!prior.some(n=>n.nodeType===3&&n.data.trim())||!tail.length||unsafe(tail)||prior.some(n=>n.nodeType===1&&n.querySelector(vital+','+fast+',.dégâts')))return;
      return tail;
    }
    const firstTail=extraction(firstItem,group[1].start);
    let start=group[2].start;
    if(guivres){const separators=Array.from(secondItem.children).filter(n=>is(n,'.bestiaire-séparation')&&!n.textContent.trim());if(separators.length!==1||!(separators[0].compareDocumentPosition(start)&4))return;start=separators[0];}
    const secondTail=extraction(secondItem,start);
    if(!firstTail||!secondTail||!firstTail.includes(group[1].start)||!secondTail.includes(group[2].start))return;
    remember(outer.parentElement);let n=outer;while(n!==shell){remember(n);n=n.firstElementChild;}remember(shell);remember(firstItem);remember(secondItem);commit();
    firstItem.after(...firstTail);secondItem.after(...secondTail);
    const content=Array.from(shell.childNodes);outer.replaceWith(...content);
  }
  function closeAbilityLists(root){
    for(const list of root.querySelectorAll('ul,ol')){
      if(!active(list))continue;
      const label=step(list,'previousSibling');
      if(!is(label,header)||!/^capacités? spéciales?$/.test(trim(label.textContent)))continue;
      const sep=Array.from(list.children).find(n=>is(n,'hr'));
      if(!sep)continue;
      const nodes=Array.from(list.childNodes),split=nodes.indexOf(sep);
      if(!nodes.slice(0,split).every(n=>is(n,'li')||blank(n)||line(n))||!list.querySelector(':scope > li'))continue;
      const tail=nodes.slice(split);
      if(tail.some(n=>is(n,'li,ul,ol')||n.nodeType===1&&n.querySelector(vital)))continue;
      saveRepair(root,()=>list.append(...tail));list.after(...tail);
    }
  }

  function normalizeEncounter(root,fiche,dividers){
    if(Array.from(root.querySelectorAll('li[class]')).some(li=>active(li.parentElement)&&!cryptLoot.has(li)&&
       /(?:<|&lt;)(?:em|strong|span|br|div)\b/i.test(li.getAttribute('class'))))return {reason:'markup'};
    if(!repairDuels(root))return {reason:'duel'};
    if(repairLists(root)===false)return {reason:'list'};
    if(repairGroups(root,fiche?[]:dividers)===false)return {reason:'group'};
    repairQuests(root);
    closeAbilityLists(root);
    const rules=Array.from(root.querySelectorAll(legacyRule)).filter(n=>active(n)||
      (is(n.parentElement,liSelector)&&active(n.parentElement.parentElement)));
    if(!fiche&&rules.length===2)openingRule(root,rules);
    if(rules.length){
      if(root.querySelector('.bestiaire-fiche')||rules.some(n=>!is(n,'div')||
         !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return {reason:'divider'};
      for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return {reason:'divider'};
    }
    return {rules};
  }
  function keepOriginalTurn(root){
    return (archiveHas(root,'manoir')||archiveHas(root,'taverne'))&&publishedBefore2024(root);
  }

  function readTargetedTurn(root){
    if(archiveHas(root,'terrainMarin')){
      const count=readMarine(root);
      if(count)return readerResult(root,count,'Terrain marin');
    }
    if(archiveHas(root,'taverne'))return readerResult(root,readTavern(root),'Taverne');
    return 0;
  }

  const manorCards=new WeakMap();
  function manorLabel(node,title){
    return is(node,'span.bestiaire-champ')&&node.attributes.length===1&&!node.children.length&&
      key(node.textContent)===title&&!displayHidden(node);
  }
  function manorName(n){
    return is(n,'strong[class]')&&n.attributes.length===1&&!n.children.length&&
      /^(?:malfaisance(?:(?: de thur)? [1-4]| indépendante)?|héraut lunatique(?: [12])?|thur, brigadier lunatique|sumisu, ombre lunatique|corneille [1-4]|vestige lunatique)$/.test(key(n.textContent));
  }
  function openManorFoes(root,divider){
    const crossed=new Set(),frame=divider.parentNode;
    for(const n of range(divider,frame.lastChild)){
      const bar=n.firstChild;
      if(!is(n,'span')||n.attributes.length||n.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
         !manorName(bar.firstChild)&&!manorLabel(bar.firstChild,'vitesse')||displayHidden(n))continue;
      rememberChildren(root,bar);
      for(const node of bar.childNodes)crossed.add(node);
      n.replaceWith(...Array.from(bar.childNodes));
    }
    for(const item of Array.from(frame.children)){
      if(!is(item,liSelector)||!/^accueil mouvementé\s*:/i.test(item.textContent.trim())||
         !(divider.compareDocumentPosition(item)&4)||displayHidden(item))continue;
      const loot=Array.from(item.children).find(n=>manorLabel(n,'butin'));
      if(!loot||!line(loot.previousSibling)||!Array.from(item.children).some(n=>manorLabel(n,'malus en cas de défaite')))continue;
      const tail=range(loot.previousSibling,item.lastChild);
      rememberChildren(root,item);
      if(crossed.has(item))for(const n of tail)crossed.add(n);
      item.after(...tail);
    }
    return crossed;
  }

  function manorText(root,node){
    if(!abilityText(node,/^:\s*\S/))return;
    const text=node.data;
    saveRepair(root,()=>{node.data=text});
    node.data=text.replace(/^\s*:\s*/,'');
  }
  function crossManorItem(root,item){
    rememberChildren(root,item);
    const bar=root.ownerDocument.createElement('s');
    bar.append(...Array.from(item.childNodes));item.append(bar);
  }
  function keepManorBars(root,frame,plans,crossed){
    for(const plan of plans){
      for(const row of plan.rows||[]){
        row.crossed=crossed.has(row.parts[0]);
        manorText(root,row.parts[0]);
      }
      for(const item of plan.loose||[])if(crossed.has(item))crossManorItem(root,item);
      for(const node of plan.nodes)crossed.delete(node);
    }
    for(const n of crossed){
      if(n.parentNode!==frame||!manorLabel(n,'butin'))continue;
      const tail=[n],bar=root.ownerDocument.createElement('s');
      for(let next=n.nextSibling;crossed.has(next);next=next.nextSibling)tail.push(next);
      while(line(tail.at(-1)))tail.pop();
      n.before(bar);bar.append(...tail);
    }
  }

  function manorRows(label){
    const first=step(label);
    if(is(first,liSelector)){
      const last=step(first);
      if(!is(last,liSelector)||!/^stryge gris\s*:/i.test(first.textContent.trim())||
         !/^accueil mouvementé\s*:/i.test(last.textContent.trim())||
         [first,last].some(item=>displayHidden(item)||item.querySelector('.bestiaire-champ,li,ul,ol,'+reservedZones)))return;
      return {label,loose:[first,last],last};
    }
    if(!abilityText(label.nextSibling,/^:/))return;
    if(abilityText(first,/^:\s*\/$/))return {none:true,last:first};
    const rows=[];
    let cursor=first,last;
    while(cursor&&rows.length<2){
      const parts=[];
      for(let n=cursor;n&&!line(n);n=n.nextSibling){
        if(parts.length>=20||n.nodeType!==3&&(!is(n,'em,strong')||n.attributes.length||n.children.length||displayHidden(n)))return;
        parts.push(n);
      }
      const text=key(parts.map(n=>n.textContent).join('')).replace(/^:\s*/,'');
      const dice=/^(?:aucun dé d'attaque\.|utilise le dé - (?:géant|djöllfulin|humain)|utilise le dé "stryge blanc" avec le dé "stryge noir" .+)$/.test(text);
      const power=/^(?:accueil mouvementé|gardien du manoir lunatique|ombre rouge à cornes|corneille aux multiples vies|éloge funèbre)\s*:\s*\S/.test(text);
      if(!rows.length&&!dice||rows.length&&!power)return;
      rows.push({parts,note:dice,unknown:power});
      last=parts.at(-1);cursor=step(last);
      if(manorLabel(cursor,'butin'))break;
    }
    if(!rows.length||cursor&&!manorLabel(cursor,'butin')&&!manorName(cursor)&&
       !is(cursor,'dl.codebox.spoiler')&&!is(cursor,'span:not([class])'))return;
    return {label,rows,last};
  }

  function manorBase(root,name,hp,base){
    if(!hp||!manorLabel(base,'statistiques de base')||!line(base.previousSibling)||
       !abilityText(base.nextSibling,/^:\s*Vitalité\s*:$/i)||base.nextSibling.nextSibling!==hp)return;
    const speed=hp.nextSibling?.nextSibling,damage=speed?.nextSibling?.nextSibling;
    if(!abilityText(hp.nextSibling,/^;\s*Vitesse\s*:$/i)||!abilityText(speed?.nextSibling,/^;\s*Dégâts\s*:$/i)||
       !line(damage?.nextSibling)||![hp,speed,damage].every((v,i)=>is(v,'span')&&v.attributes.length===1&&
         v.className===['vitalité','vitesse','dégâts'][i]&&!v.children.length&&integer(v.textContent)!==null&&visibleMarker(v,root)))return;
    const details=range(name,base).slice(1,-1);
    if(!details.length||!details.every(n=>n.nodeType===3||line(n)||is(n,'dl.codebox.spoiler')||
       ['race - classe','famille','description'].some(s=>manorLabel(n,s))))return;
    const fields=[speed,damage].map((val,i)=>{
      const label=val.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=i?'Dégâts':'Vitesse';
      return {kind:val.className,val,label,after:[]};
    });
    return {name,health:{kind:'vitalité',val:hp,after:[]},fields,qualifier:base,interstitial:details,parents:[],last:damage};
  }
  function manorTriplet(root,name,hp){
    const annotation=step(hp);
    const marked=is(annotation,'font[color="red"]')&&!annotation.children.length&&annotation.attributes.length===1&&
      /^-\d+(?: - (?:Attaqué|Tué) par [\p{L} '-]+)?$/u.test(annotation.textContent.trim());
    const speedLabel=marked?step(annotation):annotation,speed=step(speedLabel),damageLabel=step(speed),damage=step(damageLabel);
    if(!abilityText(name.nextSibling,/^:$/)||name.nextSibling.nextSibling!==hp||
       !manorLabel(speedLabel,'vitesse')||!manorLabel(damageLabel,'dégâts')||
       !abilityText(speedLabel.nextSibling,/^:$/)||!abilityText(damageLabel.nextSibling,/^:$/)||
       ![hp,speed,damage].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&
         integer(effective(n))!==null&&visibleMarker(n,root)))return;
    const health={kind:'vitalité',val:hp,after:marked?range(hp.nextSibling,annotation):[]};
    const fields=[{kind:'vitesse',val:speed,label:speedLabel,after:[]},{kind:'dégâts',val:damage,label:damageLabel,after:[]}];
    return {name,health,fields,parents:[],last:damage};
  }
  function manorFoe(root,name,crossed){
    const first=step(name);
    let card;
    if(!visibleMarker(name,root))return;
    if(stat(first)==='vitalité')card=manorTriplet(root,name,first);
    else{
      const info=is(first,'dl.codebox.spoiler')?step(first):first;
      if(!manorLabel(info,'race - classe'))return;
      const base=step(info.nextSibling);
      card=manorBase(root,name,step(base?.nextSibling),base);
    }
    if(!card)return;
    const label=step(card.last);
    if(!manorLabel(label,'capacités spéciales')||!line(label.previousSibling))return;
    const tail=manorRows(label);
    if(!tail)return;
    const nodes=range(name,tail.last);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>rawProtected?.has(n)))return;
    const struck=crossed.has(name);
    if(struck!==crossed.has(card.health.val))return;
    const out=struck&&integer(effective(card.health.val))===0;
    return {...card,...tail,nodes,out,retired:struck&&!out};
  }
  function prepareManor(root){
    if(!exactTurn(root,'manoir')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,divider=frame?.querySelector(':scope > div.combat-séparation');
    const title=frame?.querySelector(':scope > div.titre');
    if(!is(frame,'div')||frame.attributes.length||!visibleMarker(divider,root)||!versus(divider.textContent)||
       !visibleMarker(title,root)||!/contre.*(?:lunatiques|convergence|dé-non-pouillés)/i.test(title.textContent)||
       frame.querySelector('blockquote,code,pre,form')||rawOpening.test(frame.textContent))return;
    const vitals=Array.from(frame.querySelectorAll(vital)).filter(v=>!v.closest(reservedZones));
    const allies=vitals.filter(v=>v.compareDocumentPosition(divider)&4);
    if(allies.length!==4||!allies.every(v=>visibleMarker(v,root)))return;
    rememberChildren(root,frame);
    const crossed=openManorFoes(root,divider);
    const names=range(divider,frame.lastChild).filter(manorName);
    const plans=names.map(n=>manorFoe(root,n,crossed));
    if(names.length<2||names.length!==vitals.length-allies.length||plans.some(c=>!c)){
      restore(root);return;
    }
    keepManorBars(root,frame,plans,crossed);
    for(const card of plans){
      const hp=card.health.val;
      manorCards.set(hp,card);saveRepair(root,()=>manorCards.delete(hp));
    }
    for(const n of Array.from(frame.children)){
      if(!manorLabel(n,'capacités spéciales')||!(n.compareDocumentPosition(divider)&4))continue;
      const text=n.nextSibling;
      const note=abilityText(text,/^:\s*-Peut lancer 2 dés contre Malfaisance de Thur [13] et [24]$/i);
      if(!line(text?.nextSibling)||!note&&!abilityText(text,/^:\s*Antidote revigorant \+10% de vitesse\/tour \(\+11\)$/i))continue;
      manorText(root,text);
      preparedAbilityRows.set(n,{label:n,last:text,rows:[{parts:[text],note,unknown:!note}]});
      saveRepair(root,()=>preparedAbilityRows.delete(n));
    }
  }

  function tavernRows(nodes,own){
    return nodes.every(n=>line(n)||blank(n)||own.includes(n)||
      (is(n,'span,strike,ul')&&!n.attributes.length||is(n,'div.sans_br')&&n.attributes.length===1)&&
       tavernRows(Array.from(n.childNodes),own));
  }

  function readTavern(root){
    if(!exactTurn(root,'taverne')||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild,divider=frame?.querySelector('div.combat-séparation');
    if(!is(frame,'div')||frame.attributes.length||!visibleMarker(divider,root)||!versus(divider.textContent)||
       frame.querySelectorAll('div.combat-séparation').length!==1||rawOpening.test(frame.textContent))return 0;
    const vitals=Array.from(frame.querySelectorAll(vital)).filter(v=>!v.closest(reservedZones));
    const [life,hp]=vitals,player=life?.previousElementSibling,name=step(divider);
    const opening=frame.querySelector(':scope > div.bestiaire-séparation'),nested=divider.parentNode!==frame;
    const picture=step(name),family=step(picture),description=step(family?.nextSibling);
    if(vitals.length!==2||!visibleMarker(opening,root)||!(opening.compareDocumentPosition(life)&4)||
       !visibleMarker(player,root)||player.parentNode!==frame||!is(player,'strong[class]')||
       key(player.textContent)!==(nested?'baalumeth':"gig'gal nam'kal")||
       !is(name,'strong.bestiaire-nom')||!visibleMarker(name,root)||key(name.textContent)!=='chevalier georges ramsay ii'||
       !is(picture,'dl.codebox.spoiler')||!manorLabel(family,'famille')||!manorLabel(description,'description'))return 0;
    const hero=manorTriplet(root,player,life),boss=manorBase(root,name,hp,hp.previousElementSibling);
    if(!hero||!boss)return 0;
    const label=step(hero.last),powers=step(boss.last),list=step(label);
    if(![label,powers].every(n=>manorLabel(n,'capacités spéciales')&&abilityText(n.nextSibling,/^:$/))||
       nested&&(!is(list,'ul')||list.attributes.length||list!==divider.parentNode))return 0;
    const order=Array.from(frame.querySelectorAll('li,.combat-séparation,.bestiaire-champ,strong')).filter(n=>!n.closest(reservedZones));
    const items=order.filter(n=>is(n,'li'));
    const own=items.slice(0,-3),other=items.slice(-3);
    if(own.length!==(nested?9:3)||!items.every(item=>is(item,liSelector)&&visibleForHUD(item,true)&&
       is(item.firstChild,'em')&&readableChildren(item)&&!item.querySelector('li,ul,ol,.bestiaire-champ,'+reservedZones))||
       order.indexOf(label)>=order.indexOf(own[0])||order.indexOf(own.at(-1))>=order.indexOf(divider)||
       order.indexOf(powers)>=order.indexOf(other[0])||!other.every(n=>n.closest('div.sans_br > ul'))||
       !/^festin cataclysmique$/.test(key(other[2].firstChild.textContent)))return 0;
    if(nested&&(!/^exorcisme\s*:\s*annule et vole deux capacité/.test(key(own[1].textContent))||
       !other.slice(0,2).every((item,i)=>item.closest('strike')&&!own[7+i].closest('strike')&&
          key(item.textContent)===key(own[7+i].textContent))))return 0;
    const won=Array.from(frame.querySelectorAll('div[align="center"] > strong')).some(n=>
      visibleMarker(n,root)&&key(n.textContent)==='[baalumeth gagne le combat]'&&order.indexOf(n)>order.indexOf(other[2]));
    try{
      rememberChildren(root,frame);
      if(nested){
        rememberChildren(root,list);
        list.after(...range(divider,list.lastChild));
      }
      const heroNodes=range(player,divider).slice(0,-1),bossNodes=range(name,powers.nextSibling);
      if(!heroNodes.length||!bossNodes.length||unsafe(heroNodes.concat(bossNodes))||
         !tavernRows(range(label.nextSibling,divider).slice(0,-1),own)){
        restore(root);return 0;
      }
      const states=new Map();
      for(const item of items){
        if(!item.closest('strike'))continue;
        crossManorItem(root,item);
        states.set(item,nested&&other.slice(0,2).includes(item)?'stolen':'unknown');
      }
      const cards=[hero,boss].map((plan,i)=>{
        const loose=i?other:own;
        const parents=[...new Set(loose.map(item=>item.parentNode).filter(n=>n!==frame))];
        const card=build({...plan,parents,loose,nodes:i?bossNodes:heroNodes,label:i?powers:label,
          out:i===1&&won&&integer(hp.textContent)===0});
        originals.get(card).resumedStates=states;
        return card;
      });
      if(decorate(divider,'data-fdc-versus'))compactEdges(divider);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function prepareArchive(root){
    const targeted=archiveRules(root);
    if(targeted)prepareManor(root);
    if(targeted)repairMaritimeTurns(root);
    repairHybridNames(root);
    if(targeted){
      repairNorth(root);
      repairOldDoubles(root);
      repairTroupe(root);
      repairTarotAlly(root);
      repairAskafroa(root);
      repairArchers(root);
      repairTarotHearts(root);
      repairAfterimage(root);
      repairWrittenStats(root);
      repairCaptureTail(root);
    }
    repairPackLists(root);
    freeArenaSpoiler(root);
    repairAbilityTokens(root);
    if(targeted){
      repairFieldNames(root);
      repairFirstOpposition(root);
      repairOpenTurns(root);
      repairFjords(root);
      repairBookDuel(root);
      repairIsonade(root);
      repairPartitions(root);
    }
    repairFallenOracle(root);
    repairHistoricRoles(root);
    if(targeted){
      repairDuelNames(root);
      repairHistoricBattles(root);
      repairDuelClasses(root);
    }
    repairDuelForms(root);
    repairStrikeForms(root);
    if(targeted){
      repairScopedNestedArena(root);
      repairScopedDirectTail(root);
      repairArchivePack(root);
      repairArchiveGroups420(root);
    }
    normalizeArchiveFields(root);
    repairWrappedAbilities(root);
    repairArchiveActors(root);
    if(targeted)repairScopedPartialLists(root);
    repairCapture(root);
    repairArchiveExtras(root);
    repairLegacyWrapped(root);
    freeIllusion(root);
    repairOpponentTails(root);
    repairLegacyTerrain(root);
    repairAuraTail(root);
  }
  function repairArchivePack(root){
    if(!exactTurn(root,'rejetonsImbriques'))return;
    const expected=['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d'];
    const items=new Map(),names=[];
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling,id=key(name?.textContent||'');if(!expected.includes(id))continue;
      if(!bareName(name)||!active(name.parentElement.parentElement)||concealed(hp,root)||!newFormatAllowed(hp)||
         !is(hp.parentElement,liSelector)||!is(hp.parentElement.parentElement,'div')||!/^\d+$/.test(hp.textContent.trim())||
         hp.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(hp.previousSibling.data))return;
      const li=hp.parentElement;let sl=step(hp);
      if(id===expected[0]&&is(sl,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(sl.querySelector('dt')?.textContent.trim()||''))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(dm)!=='dégâts'||
         !/^\d+$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim()))return;
      let last=dm,after=step(dm);
      if(after&&!(bareName(after)&&stat(step(after))==='vitalité'&&expected.includes(key(after.textContent))))return;
      const row={name,hp,li,last,id};names.push(id);if(!items.has(li))items.set(li,[]);items.get(li).push(row);
    }
    if(names.join('|')!==expected.join('|')||items.size!==2||Array.from(items.values()).map(v=>v.length).join(',')!=='1,3')return;
    const [first,second]=Array.from(items.keys());if(first.parentElement!==second.parentElement)return;
    const plans=[];
    for(const [li,rows] of items){
      const a=rows[0],head=trim(li.firstElementChild?.textContent||'');
      if(!is(li.firstElementChild,'em')||head!==(li===first?'vitesse':'dans la fosse !'))return;
      const sep=Array.from(li.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent));
      if(sep.length!==(li===first?1:0))return;
      let start=li===first?sep[0]:a.name;while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const tail=range(start,li.lastChild);
      if(!tail.length||unsafe(tail)||!start.previousSibling||!rows.every(r=>tail.includes(r.name)&&tail.includes(r.last)))return;
      plans.push({li,tail});
    }
    const saved=[[first.parentElement,Array.from(first.parentElement.childNodes)],...plans.map(({li})=>[li,Array.from(li.childNodes)])];
    saveRepair(root,()=>{for(const [n,kids] of saved.slice().reverse())n.replaceChildren(...kids);});
    for(const {li,tail} of plans)li.after(...tail);
  }
  function repairArchiveGroups420(root){
    const group=[
      ['rejetons',['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d'],['vitesse','nuée de bric à brac'],['dans la fosse !']],
      ['diablotins',['diablotin 1','diablotine a','diablotin 2','diablotine b'],['un pour tous','rapidité'],['dans la fosse']],
      ['jeunesDiablotins',['jeune diablotin a','jeune diablotin b','jeune diablotin c','jeune diablotin d'],['rapidité','résistant comme la roche'],['encerclement']]
    ].find(([rule])=>exactTurn(root,rule));
    if(!group)return;
    const [rule,expected,firstHeads,secondHeads]=group,rows=[],doc=root.ownerDocument;
    const protectedNode='[hidden],[inert],.quote,blockquote,q,.spoiler,.spoiler_content,.codebox,.signature_div,.signature,[data-fdc-ignore]';
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling,id=key(name?.textContent||'');if(!expected.includes(id))continue;
      if(!bareName(name)||name.children.length||hp.closest(protectedNode)||!newFormatAllowed(hp)||concealed(hp,root)||
         !/^\d+$/.test(hp.textContent.trim())||hp.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(hp.previousSibling.data))return;
      const li=hp.closest(liSelector),bar=hp.parentElement;
      if(!li||!is(li.parentElement,'div'))return;
      for(let n=bar;n!==li;n=n.parentElement)if(!is(n,'span,s,strike,del')||n.attributes.length)return;
      let sl=step(hp);if(rule==='rejetons'&&id===expected[0]&&oldBonusSpoiler(sl)&&/^apparence/i.test(sl.firstElementChild.textContent.trim()))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(dm)!=='dégâts'||
         !/^\d+$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim()))return;
      let last=dm,after=step(dm);
      if(is(after,header)&&trim(after.textContent)==='capacités spéciales'){
        last=after;while(blank(last.nextSibling))last=last.nextSibling;after=step(last);
      }
      if(after&&!(bareName(after)&&expected.includes(key(after.textContent)))&&
         !(is(after,'span,s,strike,del')&&!after.attributes.length&&Array.from(after.querySelectorAll(vital)).some(x=>expected.includes(key(x.previousElementSibling?.textContent||'')))))return;
      const parts=range(name,last);if(!parts.length||unsafe(parts)||parts.some(n=>n.nodeType===1&&n.matches(protectedNode)&&!oldBonusSpoiler(n)))return;
      rows.push({id,name,li,bar,parts,crossed:!!name.closest(strike)});
    }
    if(rows.map(r=>r.id).join('|')!==expected.join('|'))return;
    const first=rows[0].li,second=rows[1].li;if(first===second||rows.slice(1).some(r=>r.li!==second)||first.parentElement!==second.parentElement)return;
    const head=li=>{let n=li.firstElementChild;while(is(n,'s,strike,del,span')&&!n.attributes.length)n=n.firstElementChild;return is(n,'em,i')?trim(n.textContent):'';};
    if(!firstHeads.includes(head(first))||!secondHeads.includes(head(second)))return;
    const sep=Array.from(first.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent)).at(-1);
    if(!sep||!(sep.compareDocumentPosition(rows[0].name)&4))return;
    const saved=new Map(),remember=n=>{if(n&&!saved.has(n))saved.set(n,Array.from(n.childNodes));};
    remember(first.parentElement);remember(first);remember(second);
    for(const r of rows)for(let n=r.bar;n!==r.li;n=n.parentElement)remember(n);
    const firstTail=range(sep,first.lastChild);if(!firstTail.length||unsafe(firstTail)||!firstTail.some(n=>n===rows[0].name||n.contains?.(rows[0].name)))return;
    saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);});
    first.after(...firstTail);
    const gap=()=>doc.createElement('br');
    function wrapper(r){if(!r.crossed)return r.parts;const span=doc.createElement('span'),bar=doc.createElement('strike');bar.append(...r.parts);span.append(bar);return [span]}
    if(rows[0].crossed){const r=rows[0];let shell=r.bar;while(shell.parentElement!==first.parentElement)shell=shell.parentElement;
      const moved=wrapper(r);shell.after(gap(),...moved,gap());
      if(!shell.textContent.trim()&&!shell.querySelector('dl,img'))shell.remove();
    }
    const rest=[];for(const r of rows.slice(1))rest.push(gap(),gap(),...wrapper(r));second.after(...rest);
    for(const r of rows.slice(1))for(let n=r.bar;n&&n!==r.li;){const parent=n.parentElement;if(!n.textContent.trim()&&!n.querySelector('dl,img')&&is(n,'span,s,strike,del'))n.remove();n=parent;}
  }
  function repairScopedDirectTail(root){
    const rej=exactTurn(root,'finRejetons'),gig=exactTurn(root,'finGig');
    if(!rej&&!gig)return;
    const names=rej?['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d']:["gig'gal nam'kal"];
    const safe='code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]';
    const rows=[];
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const n=hp.previousElementSibling;if(!bareName(n)||!names.includes(key(n.textContent))||hp.closest(safe)||concealed(hp,root))continue;
      const item=hp.parentElement;
      if(!is(item,liSelector)||!is(item.parentElement,'div')||!newFormatAllowed(item)||
         n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==hp||
         !/^\d+$/.test(hp.textContent.trim())||!is(item.firstElementChild,'em'))return;
      let sl=step(hp);
      if(rej&&names[0]===key(n.textContent)&&is(sl,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(sl.querySelector('dt')?.textContent.trim()||''))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||!labels['dégâts'].test(trim(dl.textContent))||
         stat(dm)!=='dégâts'||!/^\d+\s*(?:↑|↓)?$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim())||
         step(dm))return;
      const title=trim(item.firstElementChild.textContent);
      const first=names[0]===key(n.textContent);
      if(rej&&title!==(first?'vitesse':'dans la fosse !')||gig&&title!=='rapidité')return;
      const sep=Array.from(item.children).filter(x=>is(x,'div.combat-séparation')&&simpleRule(x)&&versus(x.textContent));
      if(first&&sep.length!==1||!first&&sep.length)return;
      let start=first?sep[0]:n;
      while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const tail=range(start,item.lastChild);if(!tail.includes(n)||!tail.includes(dm)||unsafe(tail)||!start.previousSibling)return;
      rows.push({item,parent:item.parentElement,tail,name:key(n.textContent)});
    }
    if(rows.map(r=>r.name).join('|')!==names.join('|')||new Set(rows.map(r=>r.item)).size!==rows.length||
       new Set(rows.map(r=>r.parent)).size!==1)return;
    const parents=new Map();
    for(const {item,parent} of rows){if(!parents.has(parent))parents.set(parent,Array.from(parent.childNodes));parents.set(item,Array.from(item.childNodes));}
    saveRepair(root,()=>{for(const [n,kids] of Array.from(parents).reverse())n.replaceChildren(...kids);});
    for(const {item,tail} of rows)item.after(...tail);
  }
  function archiveSubset(root){
    if(!archiveProof(root)||!independentArchive(root))return 0;
    const candidates=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root)&&!n.closest('li,ul,ol,s,del,strike'))
      .map(hp=>parse(hp,root)).filter(c=>c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
    if(candidates.length<2)return 0;
    const seenNodes=new Set();
    if(candidates.some(c=>c.nodes.some(n=>[...seenNodes].some(v=>v===n||v.contains(n)||n.contains(v)))||!c.nodes.every(n=>{seenNodes.add(n);return root.contains(n)})))return 0;
    try{
      partialArchives.add(root);
      const cards=candidates.map(build);
      recognizeZeroKO(cards,false);
      for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
  function retryIndependentArchive(root,options){
    if(!refused.has(root)||!independentArchive(root)||!archiveProof(root))return 0;
    repairArchiveExtras(root);
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>archivedTriplet(n,root));
    if(heads.length<2)return reject(root);
    return enhancePostNative(root,{...options,legacyPartial:true})||readerResult(root,archiveSubset(root),'Fiches indépendantes d’archive');
  }

  function archivedTriplet(hp,root){
    if(hp.closest(untouched)||concealed(hp,root,true))return false;
    if(legacyTriplet(hp))return true;
    if(!active(hp))return false;
    const c=parse(hp,root);
    return !!(c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
  }

  function readArchiveFallbacks(root){
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return readerResult(root,vessels,'Vaisseaux');
    if(archiveHas(root,'valeursAnciennes')){const early=historicValues(root);if(early)return readerResult(root,early,'Valeurs anciennes')}
    if(archiveHas(root,'taillesAnciennes'))openTypeSpans(root);
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return readerResult(root,archived,'Archive en couleurs');
    if(repairs.has(root))restore(root);
    const managed=readSelfManaged(root);if(managed)return readerResult(root,managed,'Combat autogéré');
    const captains=readCaptains(root);
    if(captains)return readerResult(root,captains,'Duel de capitaines');
    return readerResult(root,readCapturePair(root),'Capture en duo')||
      readerResult(root,readCaptureGauges(root),'Capture avec jauges')||
      readerResult(root,captureWithColorLabels(root),'Capture en couleurs')||
      readerResult(root,repairFieldNames(root,true),'Duel avec libellés anciens')||
      readerResult(root,readRitournellePlayers(root),'Ritournelle')||
      readerResult(root,scopedArchive(root),'Archive ciblée');
  }
  function replaceGroup(nodes,markerName,parents=[],tag='div'){
    const doc=nodes[0].ownerDocument,wrap=doc.createElement(tag);
    wrap.setAttribute(markerName,'1');
    const state={nodes,saved:parents.map(p=>[p,Array.from(p.childNodes)])};
    originals.set(wrap,state);
    nodes[0].before(wrap);
    nodes.forEach(n=>n.remove());
    return wrap;
  }
  function undo(wrap){
    const state=originals.get(wrap);
    if(!state||!wrap.parentNode)return;
    state.stopPortrait?.();
    state.restoreName?.();
    for(const row of state.extracted||[])row.source.prepend(...row.original);
    for(const [p,children] of state.saved)p.replaceChildren(...children);
    wrap.replaceWith(...state.nodes);
    if(state.trapped)state.trapped.listItem.append(...state.trapped.tail);
    originals.delete(wrap);
  }
  function insignia(start){
    let first=start,n=start.previousSibling;
    while(n){
      if(is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!n.closest(excluded))first=n;
      else if(n.nodeType!==3||n.data.trim())break;
      n=n.previousSibling;
    }
    return first===start?[]:range(first,start.previousSibling);
  }
  const statPrefix=new RegExp('^\\s*(?:[+−-]?\\d[\\d\\s.,]*'+correctionArrow.source+
    '\\s*)?[+−-]?\\d+(?:[ \\u00a0\\u202f]\\d{3})*(?:[.,]\\d+)?%?','u');
  function statComment(v,children){
    const text=v.textContent;
    if(!/\p{L}/u.test(text)||text.length>2048)return;
    const match=statPrefix.exec(text);
    if(!match)return;
    const rest=text.slice(match[0].length);
    if((!/^[\s({\[]/u.test(rest)&&!correctionStart.test(rest))||!/[\p{L}]{2}/u.test(rest)||
       /^\s*(?:vies?|pv|points?|tours?|\([+−-]?[\d\s.,%]+\/\s*tour\))\s*$/i.test(rest))return;
    if(is(v,vital)&&zeroHealth(effective(v)))return;
    let offset=match[0].length;
    const value=[],note=[];
    for(const node of children){
      const size=node.textContent.length;
      if(!offset)note.push(node);
      else if(offset>=size){value.push(node);offset-=size}
      else{
        if(node.nodeType!==3)return;
        value.push(node.data.slice(0,offset));
        note.push(node.data.slice(offset));
        offset=0;
      }
    }
    return {value,note};
  }
  function medallion(wrap,name,media,profile){
    const doc=wrap.ownerDocument,original=doc.createElement('span');
    const image=is(media,'img')?media:media.firstElementChild,state=originals.get(wrap);
    const linked=is(media,'a'),label=Array.from(name.childNodes);
    let copy;
    original.className='fdc-original';
    original.append(media);name.prepend(original);
    function stop(){
      image.removeEventListener('load',inspect);
      image.removeEventListener('error',fallback);
      copy?.removeEventListener('load',stop);
      copy?.removeEventListener('error',withoutPortrait);
    }
    function withoutPortrait(){
      stop();
      copy?.remove();
      original.className=linked?'fdc-name-link':'';
      original.removeAttribute('data-fdc-fallback');
      if(linked)media.append(...label);
      else original.hidden=true;
    }
    function fallback(){
      stop();
      if(media!==image)state.saved.push([media,[image]]);
      const hidden=doc.createElement('span');
      hidden.hidden=true;
      image.replaceWith(hidden);
      hidden.append(image);
      if(!profile?.src)return withoutPortrait();
      copy=doc.createElement('img');
      copy.alt=linked?image.getAttribute('alt')||name.textContent.trim():'';
      copy.draggable=false;
      copy.style.objectPosition=limit(profile.x,0,100)+'% '+limit(profile.y,0,100)+'%';
      copy.addEventListener('load',stop);
      copy.addEventListener('error',withoutPortrait);
      original.dataset.fdcFallback='1';
      hidden.before(copy);
      copy.src=profile.src;
    }
    function inspect(){
      const obsolete=/^https:\/\/2img\.net\/u\/2816\/72\/75\/34\/avatars\/(?:400-27|406-33|406-80)\.jpg(?:[?#]|$)/i;
      if(image.naturalWidth===0||image.naturalWidth===128&&image.naturalHeight===128&&
         obsolete.test(image.getAttribute('src')))fallback();
      else stop();
    }
    state.stopPortrait=stop;
    if(image.complete)inspect();
    else{
      image.addEventListener('load',inspect);
      image.addEventListener('error',fallback);
    }
  }

  function ownedCards(root){
    return Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
  }
  function build(card){
    const {name,out,nodes,health,fields,label,none,list,loose,parents}=card;
    const doc=name.ownerDocument,id=card.archiveKey||key(name.textContent);
    const kind=card.ownership?'compagnon':card.role?.textContent.trim()||(['pnj','invocation'].find(c=>name.classList.contains(c)));
    const resolution=card.noPortrait||card.auxiliary&&!card.healthOnly?{profile:null}:scopedPortrait(card);
    const candidate=resolution.profile;
    const side=card.archiveSide;
    const playerAllowed=!kind&&(!side||/^[ée]quipe [ab]$/i.test(side.textContent)&&presets.get(id)?.category==='joueur');
    const profile=!playerAllowed&&candidate?.category==='joueur'?null:candidate;
    const icons=insignia(nodes[0]);
    const retired=card.retired||(!out&&defeatedBlock(name.parentElement));
    const wrap=replaceGroup(icons.concat(nodes),'data-fdc',icons.length?[...parents,name]:parents);
    if(card.emptyBefore)originals.get(wrap).emptyBefore=card.emptyBefore;
    function reading(f){
      const v=f.val;
      const both=v.classList.contains('all');
      const antiBonus=both||v.classList.contains('anti-bonus');
      const antiMalus=both||v.classList.contains('anti-malus');
      const ward=(antiBonus||antiMalus)&&['vitalité','vitesse','dégâts'].includes(f.kind);
      const children=Array.from(v.childNodes);
      const caption=!f.crossed&&statComment(v,children);
      const auraType=f.kind==='aura'&&f.label.textContent.match(/exaltée|exlatée|gardienne|solaire/i);
      const rich=v.children.length||f.after.length||caption||auraType;
      const saved=originals.get(wrap).saved;
      if(rich||ward||f.crossed)saved.push([v,children]);
      if(f.crossed){
        saved.push([f.crossed,Array.from(f.crossed.childNodes)]);
        if(f.wrapper)saved.push([f.wrapper,[f.crossed]]);
        f.crossed.replaceChildren(...children);
        v.append(f.crossed);
        if(auraType){
          const note=doc.createElement('span');note.className='fdc-note fdc-caption';
          note.append(' '+auraType[0][0].toUpperCase()+auraType[0].slice(1).toLowerCase(),...f.after);
          v.append(note);wrap.dataset.annotated='1';
        }
      }else if(rich){
        const inner=doc.createElement('span');
        inner.className='fdc-reading';
        inner.append(...(caption?caption.value:children));
        if(caption||f.after.length||auraType){
          const note=doc.createElement('span');note.className='fdc-note';
          if(caption)note.append(...caption.note);
          if(auraType)note.append(' '+auraType[0][0].toUpperCase()+auraType[0].slice(1).toLowerCase());
          note.append(...f.after);
          if(caption||auraType||note.textContent.length>16||/\p{L}{3}/u.test(note.textContent.replace(/\btour\b/gi,'')))
            note.classList.add('fdc-caption');
          inner.append(note);
        }
        v.replaceChildren(inner);
        wrap.dataset.annotated='1';
      }
      if(ward){
        const icon=doc.createElement('span');
        icon.className='fdc-ward';
        icon.dataset.ward=antiBonus?(antiMalus?'closed':'upper'):'open';
        icon.setAttribute('role','img');
        const state=antiBonus?(antiMalus?'bonus et malus bloqués':'bonus bloqués'):'malus bloqués';
        icon.setAttribute('aria-label',f.kind+' · '+state);
        v.prepend(icon);
      }
      return v;
    }
    try{
      wrap.className=!card.auxiliary&&id==='vahresh'?'FdCVahresh':'FdCBase';
      if(card.auxiliary)wrap.dataset.fdcEffect='auxiliaire';
      if(card.healthOnly)wrap.dataset.healthOnly='1';
      wrap.dataset.personnage=id;
      if(out)wrap.dataset.ko='1';
      if(retired)wrap.dataset.retired='1';
      if(health.offline)wrap.dataset.fdcOffline='1';
      if(card.partial)wrap.dataset.partial='1';
      if(card.ambiguousHeading)wrap.dataset.fdcAmbiguousHeading='1';
      if(label&&(card.repeated||duplicateLabels.has(label)))wrap.dataset.fdcWarning='capacites-double';
      if(resolution.scoped&&!card.media)wrap.dataset.fdcPortrait=profile&&resolution.selected?resolution.selected:'';
      if(card.media)medallion(wrap,name,card.media,profile);
      else if(profile?.src)illustration(wrap,profile);
      const row=doc.createElement('div'),stats=doc.createElement('div'),sub=doc.createElement('div');
      row.className='fdc-head';stats.className='fdc-stats';sub.className='fdc-extras';
      wrap.append(row);row.append(name);
      if(card.nameMark)name.append(card.nameMark);
      if(card.colored){
        const original=name.getAttribute('style');
        name.setAttribute('style','color: '+card.colored.getAttribute('color'));
        const state=originals.get(wrap);
        state.restoreName=()=>{if(original===null)name.removeAttribute('style');else name.setAttribute('style',original);};
      }
      if(icons.length){
        const group=doc.createElement('span');
        group.className='fdc-insignes';
        group.append(...icons);
        name.prepend(group);
      }
      if(card.role||side){
        const role=doc.createElement('span');
        role.className='fdc-role';
        role.append('{',card.role||side,'}');
        row.append(role);
      }
      if(card.ownership||card.qualifier){
        const owner=doc.createElement('span');owner.className='fdc-role';owner.append(card.ownership||card.qualifier);row.append(owner);
      }
      row.append(stats);stats.append(reading(health));
      if(card.partialStrike){
        const saved=originals.get(wrap).saved;
        for(const node of [name,health.val]){
          if(!saved.some(([n])=>n===node))saved.push([node,Array.from(node.childNodes)]);
          const cross=doc.createElement('s');cross.append(...Array.from(node.childNodes));node.append(cross);
        }
      }
      for(const field of fields){
        if(field.kind==='aura'){
          const value=reading(field);
          health.val.after(value);
        }else if(field.kind==='vitesse'||field.kind==='dégâts')stats.append(field.label,reading(field));
        else if((field.kind==='absorption'&&!fields.some(f=>f.kind==='dégâts'))||(field.kind==='soin'&&!fields.some(f=>['dégâts','absorption'].includes(f.kind)))){
          stats.dataset.fdcAction=field.kind;
          const value=reading(field),caption=doc.createElement('span');
          caption.className=field.kind==='soin'?'fdc-absorption-label fdc-soin-label':'fdc-absorption-label';caption.textContent=field.label.textContent.trim()+' ';
          const state=originals.get(wrap);
          if(!state.saved.some(([n])=>n===value))state.saved.push([value,Array.from(value.childNodes)]);
          value.prepend(caption);
          stats.append(value);
        }
        else{
          const item=doc.createElement('span');
          const text=field.label.nodeType===3?field.label.textContent.replace(/^\s*[-–—]\s*/,'').replace(/:\s*$/,''):field.label;
          item.append(text,' · ',reading(field));sub.append(item);
        }
      }
      const detail=card.die||card.legacyMirage;
      if(detail){
        const item=doc.createElement('span');item.append(...detail);sub.append(item);
      }
      if(sub.children.length)wrap.append(sub);
      if(card.note)wrap.append(card.note);
      if(card.interstitial?.length)wrap.append(...card.interstitial);
      if(none)wrap.dataset.empty='1';
      else{
        const ul=list||doc.createElement('ul');
        if(card.listWrapper){
          const state=originals.get(wrap);
          state.unclassifiedItems=card.unclassifiedItems;
          state.saved.push([card.listWrapper,Array.from(card.listWrapper.childNodes)]);
        }
        if(loose)ul.append(...loose);
        if(card.following){
          const saved=originals.get(wrap).saved;
          saved.push([ul,Array.from(ul.childNodes)]);
          for(const extra of card.following){
            if(is(extra,liSelector)){ul.append(extra);continue}
            const children=Array.from(extra.childNodes);
            saved.push([extra,children]);
            ul.append(...children);
          }
        }
        if(card.rows){
          const state=originals.get(wrap);
          state.extracted=[];
          if(list)state.saved.push([list,Array.from(list.childNodes)]);
          const items=card.rows.map(entry=>{
            if(entry.native)return entry.native;
            const li=doc.createElement('li');
            if(entry.source){
              state.extracted.push(entry);
              for(const original of entry.original)original.remove();
            }
            if(entry.unknown)li.dataset.fdcLegacyState='unknown';
            if(entry.note)li.dataset.fdcLegacyNote='1';
            const stateClass=legacyStateClass(entry);
            if(stateClass)li.className=stateClass;
            if(entry.text)li.textContent=entry.text;
            else if(entry.crossed){
              const bar=doc.createElement('s');
              bar.append(...entry.parts);li.append(bar);
            }else li.append(...entry.parts);
            return li;
          });
          ul.prepend(...items);
        }
        if(label)wrap.append(label);
        if(card.preface)wrap.append(card.preface);
        wrap.append(ul);
      }
      if(card.appendix)wrap.append(...card.appendix);
      if(card.trailingSpoilers)wrap.append(...card.trailingSpoilers);
      return wrap;
    }catch(e){undo(wrap);throw e}
  }
  const linkSources=new WeakMap();
  function archiveCopy(node){
    const copy=node.cloneNode(true);
    if(is(node,'a'))linkSources.set(copy,node);
    else if(node.childElementCount){
      const links=node.querySelectorAll('a');
      if(links.length)copy.querySelectorAll('a').forEach((a,i)=>linkSources.set(a,links[i]));
    }
    return copy;
  }
  function buildArchive(row){
    const card=build(row),state=originals.get(card);
    const parents=new Set();
    for(const copy of card.querySelectorAll('a')){
      const link=linkSources.get(copy);
      if(!link||card.contains(link)||!state.nodes.some(n=>n===link||n.contains(link)))continue;
      const parent=link.parentNode;
      if(parent&&!parents.has(parent)){
        state.saved.unshift([parent,Array.from(parent.childNodes)]);
        parents.add(parent);
      }
      copy.replaceWith(link);
    }
    return card;
  }
  const questTitles=new WeakSet();
  const ornaments=new WeakMap();
  function duelTitleNames(title){
    return key(title.textContent).replace(/^\[pnj\]\s*/i,'').split(/\s+contre\s+/i).map(s=>s.replace(/^@/,''));
  }
  function versusNames(title,root,cards){
    if(!visibleMarker(title,root))return false;
    const sides=duelTitleNames(title);
    if(sides.length!==2||sides.some(s=>!s||s.length>96))return false;
    const names=new Set();
    if(cards){
      for(const card of cards){
        const name=card.querySelector('.fdc-head > strong');
        if(name)names.add(key(name.textContent));
      }
    }else for(const hp of root.querySelectorAll(vital)){
      const n=hp.previousElementSibling;
      if(!visibleMarker(hp,root)||!bareName(n)||!visibleMarker(n,root)||step(n)!==hp)continue;
      names.add(key(n.textContent));
    }
    return names.size>=2&&sides.every(s=>names.has(s))&&sides[0]!==sides[1];
  }
  const camps='div.titrerace,strong.equipe';
  function centeredHunt(root){
    for(const sep of root.querySelectorAll('div[align="center"]')){
      if(!visibleMarker(sep,root)||sep.childNodes.length!==1||sep.firstChild.nodeType!==3||
         !/^[-–—]{2,}\s*versus\s*[-–—]{2,}$/i.test(sep.textContent.trim()))continue;
      const block=sep.parentElement;
      const title=Array.from(block.children).find(n=>is(n,'div[align="center"]')&&!n.children.length&&
        visibleMarker(n,root)&&/^(début|tour\s+\d+)\s+du combat\b/i.test(n.textContent.trim())&&n.textContent.length<=180);
      if(!title)continue;
      const sides=range(title,sep);
      if(!sides.length)continue;
      const speeds=Array.from(block.children).filter(n=>is(n,fast)&&visibleMarker(n,root)&&n.previousSibling?.nodeType===3);
      if(speeds.some(n=>sides.includes(n)&&trim(n.previousSibling.data)==='vitesse du joueur')&&
         speeds.some(n=>trim(n.previousSibling.data)==='vitesse des ennemis'&&range(sep,n).length))
        return {block,title,sep};
    }
  }
  function decorate(el,attr,value='1'){
    if(el.hasAttribute(attr))return;
    const replacements=[];
    ornaments.set(el,{attr,replacements});
    el.setAttribute(attr,value);
    return replacements;
  }
  function compactAfterRule(block){
    const breaks=[];
    let node=block.previousSibling;
    while(node){
      if(line(node)&&!node.attributes.length)breaks.push(node);
      else if(node.nodeType!==8 && !(node.nodeType===3&&!node.data.trim()))break;
      node=node.previousSibling;
    }
    if(is(node,'hr')&&active(node)&&!node.attributes.length){
      decorate(node,'data-fdc-rule');
      if(breaks.length>=2)for(const br of breaks)decorate(br,'data-fdc-gap');
    }
  }
  function compactEdges(el){
    for(const dir of ['previousSibling','nextSibling']){
      for(let n=el[dir];n;n=n[dir]){
        if(line(n)&&!n.attributes.length)decorate(n,'data-fdc-gap');
        else if(n.nodeType!==8&&(n.nodeType!==3||n.data.trim()))break;
      }
    }
  }
  function decorateCamps(root,cards){
    let seen=0;
    for(const n of root.querySelectorAll('[data-fdc],'+camps+','+historical)){
      if(is(n,'[data-fdc]')&&originals.has(n)){seen++;continue}
      if(seen>=cards.length||n.closest('.titre,li,ul,ol')||n.querySelector('[data-fdc],[data-fdc-team]')||!visibleMarker(n,root))continue;
      if(is(n,camps)){
        const label=n.textContent.trim();
        if(!label||label.length>180||n.querySelector('img,ul,ol,hr,br,div,.vitalité,.dégâts,.vitesse')||
           (is(n,'strong.equipe')&&!/^équipe\b/iu.test(label)))continue;
        decorate(n,'data-fdc-camp');
      }else if(seen&&opposition(n)&&simpleRule(n)){
        if(versus(n.textContent))decorate(n,'data-fdc-versus');
        else if(!n.textContent.trim()&&!is(n,'.titre2'))decorate(n,'data-fdc-rule');
        else continue;
      }else continue;
      compactEdges(n);
    }
  }
  function hasDivider(block,selector){
    return !!block&&Array.from(block.querySelectorAll(selector)).some(n=>visibleMarker(n,block));
  }
  function dashedEncounter(el){
    const block=el.parentElement;
    if(!is(el,'.titre')||!visibleMarker(el,block)||el.textContent.length>180||el.closest('li,ul,ol')||
       !hasDivider(block,'.bestiaire-séparation,.combat-séparation'))return false;
    const title=key(el.textContent);
    const sides=title.replace(/\s+[-–—]\s+(?:tour|t\.?)\s*\d{1,3}\]?$/iu,'').split(/\s+[-–—]\s+/u);
    if(sides.length!==2||sides.some(s=>!/[\p{L}]/u.test(s))||/\bbestiaire\b/.test(title))return false;
    if(/^(?:\[(?:demi[- ]|quart de )?finale(?: \d+)?\])/.test(title)||
       /\b(?:tour|t\.?)\s*\d{1,3}\]?$/i.test(title))return true;
    const names=new Set();
    for(const n of block.querySelectorAll('strong[class]')){
      if(!bareName(n))continue;
      const hp=step(n);
      if((stat(hp)==='vitalité'&&visibleMarker(n,block)&&visibleMarker(hp,block))||
         (is(n.parentElement,'.fdc-head')&&originals.has(n.parentElement.parentElement)))
        names.add(key(n.textContent));
    }
    return sides.every(s=>names.has(s.replace(/^@/,'')));
  }
  function namedEncounter(el,cards){
    const parent=el.parentElement;
    if(cards.length<2||parent?.firstElementChild!==el||!parent.contains(cards[0])||
       !hasDivider(parent,'.combat-séparation')||el.textContent.length>180)return false;
    const name=key(cards[0].querySelector('.fdc-head > strong')?.textContent||'');
    return name.length>=4&&key(el.textContent).startsWith(name+' et ');
  }
  function decorateTitle(el,cards){
    if(!visibleMarker(el,el.closest('.postbody'))||el.querySelector('[data-fdc],[data-fdc-team],.titre'))return;
    if(!isCombatTitle(el.textContent)){
      if(outsideCombat.matches(el.textContent))return;
      const legacy=cards.length>=2&&el===el.parentElement.firstElementChild&&hasDivider(el.parentElement,legacyRule)&&
        cards.every(c=>el.parentElement.contains(c))&&!/\bbestiaire\b/i.test(el.textContent);
      if(!legacy&&!(cards.length>=2&&versusNames(el,null,cards))&&!namedEncounter(el,cards)&&
         !dashedEncounter(el)&&!questTitles.has(el))return;
    }
    const saved=decorate(el,'data-fdc-title');
    if(!saved)return;
    const first=Array.from(el.childNodes).find(n=>n.textContent.trim());
    const prefix=first?.nodeType===3&&first.data.match(/^\s*(combat|duel)\s*[,:\-–—]?\s*$/i);
    for(const node of Array.from(el.childNodes)){
      if(node.nodeType!==3)continue;
      const top=node===first&&prefix&&el.textContent.trim()!==node.data.trim();
      if(!top&&(!versus(node.data)||!node.previousElementSibling||!node.nextElementSibling))continue;
      const piece=el.ownerDocument.createElement('span');
      piece.className=top?'fdc-kicker':'fdc-versus';
      piece.textContent=top?prefix[1]:node.data.trim().replace(/\.$/,'');
      saved.push([piece,node]);
      node.replaceWith(piece);
    }
  }
  function blade(n){
    return is(n,'img')&&!n.closest(excluded)&&!boundary(n)&&
      /^https:\/\/2img\.net\/r\/hpimg\d+\/pics\/\d+Lames?(?:Carreaux?|Coeurs?|Piques?|Trefles?)\.(?:jpe?g|png|gif|webp)$/i.test(n.getAttribute('src')||'');
  }

  function decorateCenteredDividers(root,separators){
    for(const n of separators){
      if(!visibleMarker(n,root))continue;
      const peers=Array.from(n.parentElement.children).filter(v=>originals.has(v)&&v.matches('[data-fdc]'));
      if(peers.some(v=>v.compareDocumentPosition(n)&4)&&peers.some(v=>v.compareDocumentPosition(n)&2)){
        decorate(n,'data-fdc-versus');compactEdges(n);
      }
    }
  }

  function decorateEncounter(root,hunt,cards){
    if(hunt&&cards.length){
      const {block,title,sep}=hunt;
      const entries=Array.from(block.querySelectorAll('[data-fdc],div[align="center"]')).filter(n=>n===sep||cards.includes(n));
      if(entries.indexOf(sep)<1||entries.at(-1)===sep)return false;
      decorateTitle(title,cards);
      const saved=decorate(sep,'data-fdc-versus');
      if(saved){
        const old=sep.firstChild,word=sep.ownerDocument.createTextNode('Versus');
        saved.push([word,old]);old.replaceWith(word);compactEdges(sep);
      }
    }
    if(cards.length)for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
    if(cards.length)decorateCamps(root,cards);
    return true;
  }
  const lootOwners=new WeakMap();
  function isLoot(n){
    const row=lootOwners.get(n);
    return !!row&&originals.has(row);
  }
  function readLoot(root,cards){
    const doc=root.ownerDocument;
    const inline='u,b,strong,span,font,small,em,i,a,s,del,strike,img,sup,sub';
    const blocked=reservedZones+',[hidden],[inert],[aria-hidden="true"],.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,[data-fdc],[data-fdc-team],[data-fdc-ignore],br,hr,ul,li,ol,div';
    const word=(el,cls,text)=>{
      const part=doc.createElement('span');
      part.className='fdc-loot-'+cls;part.textContent=text;el.append(part);
    };
    function rewardText(body,s){
      for(const token of s.split(/(\s+OU\s+)/)){
        if(/^\s+OU\s+$/.test(token)){word(body,'or',token);continue}
        const q=/^(\s*(?:[x×]\s*\d{1,5}|\d{1,5}\s*[x×]?))(?=\s+\S)/i.exec(token);
        if(q)word(body,'qty',q[1]);
        if(token.length>(q?.[1].length||0))body.append(token.slice(q?.[1].length||0));
      }
    }
    function quantified(text){
      if(text.length>240)return false;
      const lot=text.trim().replace(/\s+\([^()]{1,180}\)[.;]?(?=\s+(?:OU|\+)\s+|$)/giu,'');
      return lot.split(/\s+(?:OU|\+)\s+/i).every(part=>{
        const m=/^(?:[x×]\s*\d{1,5}|\d{1,5}\s*[x×]?)\s+(\p{L}[\p{L}’'-]*(?:\s+[\p{L}’'-]+){0,5})$/iu.exec(part);
        return m&&!/^(?:jours?|heures?|minutes?|tours?|points?|pv|dégâts?|attaques?|soins?|vies?|vitesse|vitalité|aura|absorption|joueurs?|ennemis?|adversaires?|combattants?)(?:\s|$)/iu.test(m[1]);
      });
    }
    function inlineRow(start){
      const nodes=[];
      for(let n=start;n&&!line(n);n=n.nextSibling){
        if(n.nodeType!==3&&!is(n,inline)||n!==start&&boundary(n))break;
        if(nodes.length>=60||is(n,blocked)||n.querySelector?.(blocked)||stat(n)||
           is(n,'[data-fdc-loot],.fdc-original')||is(n,'img')&&blade(n)||
           n.nodeType===1&&concealed(n,n.parentNode))return;
        nodes.push(n);
      }
      if(!nodes.length)return;
      const last=nodes.at(-1),next=last.nextSibling;
      if(next&&!line(next)&&!boundary(next)&&!is(next,'[data-fdc],div.clear,.edited,div[align],ul,ol'))return;
      return nodes;
    }
    function rowAt(start,owner=null,inList=false){
      if(!start||!/^\s*butins?\b/i.test(start.textContent)||start.nodeType===8)return;
      const nodes=inlineRow(start);
      if(!nodes)return;
      const tagged=is(start,'u,b,em,i,strong,span,font');
      if(!tagged&&start.nodeType!==3)return;
      if(tagged&&(!lootHeading.test(start.textContent)||
         Array.from(start.querySelectorAll('*')).some(el=>!is(el,'u,b,em,i,strong,span,font'))))return;
      const prefix=start.textContent;
      const m=/^(\s*butins?\b)(\s*[?:]?\s*(?:au choix\s*[:?]?\s*)?)/iu.exec(prefix);
      if(!m)return;
      const rest=prefix.slice(m[0].length);
      if(!tagged&&rest&&!/[?:]|au choix/i.test(m[2])&&!/^(?:[x×]\s*\d+|\d+\s*[x×]?)(?=\s|$)/i.test(rest))return;
      if(!tagged&&!rest&&!m[2].trim()&&nodes.length>1&&nodes[1].nodeType===3&&
         !/^\s*(?:[?:]|[x×]?\d+\b)/i.test(nodes[1].data))return;
      let text=rest,offset=1;
      while(offset<nodes.length&&nodes[offset].nodeType===3)text+=nodes[offset++].data;
      const second=/^(\s*[?:]?\s*(?:au choix\s*[:?]?\s*)?)/iu.exec(text)[1];
      let meta=m[2];
      if(!meta.trim()||/au choix/i.test(second)){meta+=second;text=text.slice(second.length)}
      let parts=nodes.slice(offset);
      const br=nodes.at(-1).nextSibling;
      if(!text.trim()&&!parts.length&&line(br)&&!br.attributes.length){
        const following=inlineRow(br.nextSibling);
        if(following&&quantified(following.map(n=>n.textContent).join(''))){
          nodes.push(br,...following);
          parts=following;
          while(parts[0]?.nodeType===3)text+=parts.shift().data;
        }
      }
      if(inList){
        if(step(owner||nodes.at(-1)))return;
        const ambiguous=is(owner||start,'i,em')||start.nodeType===3&&!owner;
        if(ambiguous&&!quantified(text+parts.map(n=>n.textContent).join('')))return;
      }
      const wrap=replaceGroup(nodes,'data-fdc-loot',[],'span');
      lootOwners.set(owner||wrap,wrap);
      const label=doc.createElement('span'),body=doc.createElement('span');
      label.className='fdc-loot-title';body.className='fdc-loot-content';
      if(tagged){
        if(!start.children.length){
          originals.get(wrap).saved.push([start,Array.from(start.childNodes)]);
          start.textContent=m[1];
        }else meta=meta.slice(m[2].length);
        label.append(start);
      }else label.append(m[1]);
      const choice=/au choix/i.exec(meta);
      if(choice){
        if(choice.index)word(label,'punct',meta.slice(0,choice.index));
        word(label,'choice',choice[0]);
        if(choice.index+choice[0].length<meta.length)word(label,'punct',meta.slice(choice.index+choice[0].length));
      }else if(meta)word(label,'punct',meta);
      wrap.append(label,body);
      if(text)rewardText(body,text);
      body.append(...parts);
      if(!body.textContent.trim()&&!body.querySelector('img'))wrap.dataset.solo='1';
      return wrap;
    }
    function itemAt(n,inList=false){
      let first=n;
      if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike))first=n.firstChild;
      const isolated=first?.parentElement===n||!first?.nextSibling||line(first.nextSibling)||boundary(first.nextSibling);
      if(isolated&&is(first,'u,b,strong,span,em,i,'+strike)&&!first.attributes.length&&
         !first.querySelector('br')&&(is(first,strike)||!lootHeading.test(first.textContent)))
        return rowAt(first.firstChild,n,inList);
      return rowAt(n,null,inList);
    }
    for(const card of cards){
      if(!originals.has(card))continue;
      let end=card;
      for(let j=0;j<6;j++){
        const next=step(end);
        if(!next||next.nodeType===1&&!active(next)||!/^\s*butins?\b/i.test(next.textContent))break;
        if(is(next,'div.titrerace,div.titre2')&&!next.children.length&&lootHeading.test(next.textContent)){
          decorate(next,'data-fdc-rewards');compactEdges(next);break;
        }
        const row=itemAt(next);
        if(!row)break;
        end=isLoot(next)?next:row;
        for(let br=end.previousSibling;line(br)&&!br.attributes.length;br=br.previousSibling)decorate(br,'data-fdc-gap');
        const following=step(end);
        if(is(following,'[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,[data-fdc-versus],.clear')||!following)
          compactEdges(end);
      }
      for(const li of card.querySelectorAll('li')){
        if(!/butin/i.test(li.textContent)||!visibleAbility(li,card)||
           li.querySelector('li,blockquote,code,.spoiler,.quote,[data-fdc-loot]'))continue;
        const first=Array.from(li.childNodes).find(n=>!blank(n)&&!line(n));
        const {action,shield}=explicitPower(li.classList);
        const marked=action||shield||li.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable');
        if(!marked&&itemAt(first,true)){
          decorate(li,'data-fdc-loot-item');continue;
        }
        for(const br of li.querySelectorAll('br')){
          if(br.parentNode!==li)continue;
          const start=step(br);
          if(rowAt(start,null,true))
            decorate(br,'data-fdc-gap');
        }
      }
    }
    for(const title of root.querySelectorAll('div.titre2,div.titrerace')){
      if(!active(title)||ornaments.has(title)||title.children.length||!lootHeading.test(title.textContent))continue;
      const prev=step(title,'previousSibling');
      if(prev?.nodeType===3&&prev.data.trim()==='/'&&
         is(step(prev,'previousSibling'),'.combat-séparation,[data-fdc-versus]')&&
         is(step(title),'div.notice')){
        decorate(title,'data-fdc-rewards');compactEdges(title);
      }
    }
  }
  function render(root,hunt,fiche=false,legacyPartial=false,vulture){
    if(!root || root.closest?.(excluded))return 0;
    const round=legacyPartial&&!fiche&&allowPartialRound(root);
    if(round){
      repairRoundLists(root);
      freeListedTeam(root);
    }
    const cards=buildRoster(root,{block:hunt?.block,fiche,round,vulture});
    if(vulture&&(cards.length!==3||!effect(cards[1])||cards[0].querySelectorAll('li').length!==vulture.effects||
       cards[1].querySelector('li')||cards[2].querySelectorAll('li').length!==1))return reject(root,'vulture');
    detachedAbilities(root,cards,fiche);
    if(!fiche)turnDetails(root,cards);
    recognizeZeroKO(cards,fiche);
    if(!decorateEncounter(root,hunt,cards))return reject(root,'emptySide');
    if(cards.length)readLoot(root,cards);
    const teams=teamBanners(root,cards);
    for(const card of cards){
      teamBeforeCard(root,card,teams);
      separateTeamCards(root,card);
    }
    if(legacyPartial&&!fiche)flagPartialArchive(root,cards);
    applyTeamTotals(teams.fresh,fiche);
    return cards.length;
  }
  function legend(root,last,seen,cards,fiche){
    if(Array.from(root.querySelectorAll('.FdCLegende')).some(active))return;
    const doc=root.ownerDocument,panel=doc.createElement('details');
    panel.className='guide-fdc';
    panel.setAttribute('data-fdc-legend','1');
    function add(parent,tag,css,text){
      const el=doc.createElement(tag);
      if(css)el.className=css;
      if(text)el.textContent=text;
      parent.append(el);
      return el;
    }
    function keys(parent,css,entries){
      const line=add(parent,'span','FdCLegende '+css);
      for(const [key,name] of entries)add(line,'span','fdc-'+key,name);
      return line;
    }
    function section(name){
      const block=add(panel,'div','fdc-key-group');
      add(block,'strong','fdc-key-title',name);
      return block;
    }
    const issues=legendWarnings(root,cards,fiche);
    const summary=add(panel,'summary');
    add(summary,'span','fdc-key-label','Légende');
    const line=keys(summary,'fdc-brief',stateNames.filter(([key])=>seen.has(key)));
    if(seen.size>4)line.classList.add('fdc-many');
    if(issues.length){
      panel.dataset.fdcAnomalies=String(issues.length);
      add(summary,'span','fdc-warning-badge',issues.length+' anomalie'+(issues.length>1?'s':''));
    }
    add(summary,'span','fdc-caret').setAttribute('aria-hidden','true');
    if(issues.length){
      const block=section('Anomalies détectées');block.classList.add('fdc-warning-group');
      const list=add(block,'ul','fdc-warning-list');
      for(const issue of issues){
        const entry=add(list,'li','fdc-warning-row');
        add(entry,'strong','fdc-warning-title',issue.name+' · '+issue.kind);
        add(entry,'span','fdc-warning-description',issue.description);
      }
    }
    const displayed=new Set();
    for(const card of cards){
      const row=card.querySelector('.fdc-head > .fdc-stats');
      if(!row)continue;
      for(const field of row.children){
        const type=stat(field);
        if(type)displayed.add(type==='dégâts'&&row.dataset.fdcAction?row.dataset.fdcAction:type);
      }
    }
    const values=statNames.slice(0,1);
    if(displayed.has('aura'))values.push(['a','Aura']);
    if(displayed.has('vitesse'))values.push(statNames[1]);
    if(displayed.has('dégâts'))values.push(statNames[2]);
    if(displayed.has('absorption'))values.push(['absorption','Absorption']);
    if(displayed.has('soin'))values.push(['soin','Soin']);
    keys(section('Statistiques'),'fdc-values',values);
    keys(section('États des capacités'),'fdc-states',stateNames);
    const wards=add(section('Immunités des statistiques'),'span','wardGuide');
    for(const [key,name] of wardNames){
      const entry=add(wards,'span');
      const frame=add(entry,'i');
      frame.dataset.ward=key;
      frame.setAttribute('aria-hidden','true');
      entry.append(name);
    }
    let tail=last;
    while(tail.parentElement&&tail.parentElement!==root)tail=tail.parentElement;
    let end=tail.nextElementSibling;
    while(end&&!end.matches('.clear,.signature,.sig,.post-signature,.signature_div,.gensmall,.edited'))end=end.nextElementSibling;
    legends.add(panel);
    root.insertBefore(panel,end||null);
  }

  function finishArchive(root,cards,independent=[]){
    const states=markAbilities(independent.length?cards.concat(independent):cards);
    legend(root,cards.at(-1),states,cards,false);
    refused.delete(root);
    return cards.length;
  }
  function titresFiche(root){
    for(const titre of root.querySelectorAll('.titre')){
      if(active(titre)&&!concealed(titre,root))decorate(titre,'data-fdc-title');
    }
  }
  function hasTitles(root){
    return Array.from(root.querySelectorAll('.titre[data-fdc-title]')).some(t=>ornaments.get(t)?.attr==='data-fdc-title');
  }
  let readingTrace;
  function traceReading(root,read){
    const previous=readingTrace;
    readingTrace={root,fields:new WeakMap(),reader:'',reason:''};
    try{return read(readingTrace)}
    finally{readingTrace=previous}
  }
  function readerResult(root,count,reader){
    if(count&&readingTrace?.root===root)readingTrace.reader=reader;
    return count;
  }
  function traceRejection(root,reason){
    if(reason&&readingTrace?.root===root)readingTrace.reason=reason;
  }
  function traceField(root,hp,reason){
    if(readingTrace?.root===root)readingTrace.fields.set(hp,reason);
  }
  function outsideCard(n,root){
    return active(n)&&!concealed(n,root)&&!n.closest(
      'li,[data-fdc-team],[data-fdc-effect],[data-fdc-loot],[data-fdc-legend],[data-fdc-powers]');
  }
  function diagnosticLabel(n){
    return /^(vitesse|dégâts?|absorption|soins?)$/.test(trim(n.textContent));
  }
  function diagnosticField(hp,position,trace){
    const reason=!is(hp,vital)?'tag':!stat(hp)?'health':trace.fields.get(hp)||'';
    return {position,reason};
  }
  function archiveEnemyGap(root,cards){
    if(cards.length<3||partialArchives.has(root))return;
    const block=cards[0].parentElement;
    if(!block||!block.querySelector('div[align="center"][data-fdc-versus]')||
       cards.some(c=>c.parentElement!==block||!originals.has(c)||c.dataset.partial||c.dataset.ko||
         c.dataset.retired||c.dataset.fdcEffect||c.dataset.healthOnly))return;
    const spacing=n=>line(n)||n.nodeType===3&&!n.data.trim();
    const outside=n=>spacing(n)||is(n,'.signature_div,.post-signature,.signature')||
      is(n,'div.clear')&&!n.children.length&&!n.textContent.trim();
    if(block!==root&&(block.parentElement!==root||block.attributes.length||
       Array.from(root.childNodes).some(n=>n!==block&&!outside(n))))return;
    const seq=Array.from(block.childNodes).filter(n=>!spacing(n));
    const masked=themeMask(root);
    const visible=n=>visibleMarker(n,root)&&!n.children.length&&!maskedField(n,masked);
    const text=(n,re)=>n?.nodeType===3&&!rawProtected?.has(n)&&re.test(n.data.trim());
    const centered=(n,attr)=>is(n,'div[align="center"]')&&ornaments.get(n)?.attr===attr&&visible(n);
    const colored=(n,kind)=>is(n,'font[color]')&&n.attributes.length===1&&!n.children.length&&
      archiveMarkers.hasColor(kind,n.getAttribute('color').toLowerCase())&&integer(n.textContent)!==null;
    let i=0;
    function manual(label){
      const caption=seq[i++],value=seq[i++];
      if(!text(caption,label)||!line(caption.previousSibling)||caption.nextSibling!==value||
         !colored(value,'vitesse')||!visible(value))return null;
      return integer(value.textContent);
    }
    const turn=/^\(\s*(\d[\d \u00a0\u202f]*) au premier tour\s*\)$/i;
    const names=new Set();
    function member(card,enemy){
      if(seq[i++]!==card)return;
      const name=card.querySelector('.fdc-head > strong'),stats=card.querySelector('.fdc-head > .fdc-stats');
      if(!name||!stats||maskedField(name,masked)||names.has(card.dataset.personnage)||
         card.querySelector('.fdc-role')||extras.has(getProfile(card.dataset.personnage)?.category)||
         /\b(?:invocation|compagnon|familier|pnj)\b/i.test(name.textContent))return;
      names.add(card.dataset.personnage);
      const fields=originals.get(card).nodes.filter(n=>is(n,'font[color]'));
      const values=['vitalité','vitesse','dégâts'].map((kind,k)=>{
        const value=stats.querySelector('.'+kind);
        if(value&&colored(fields[k],kind)&&!maskedField(value,masked))return value;
      });
      if(!values.every(Boolean)||!integer(values[0].textContent)||integer(values[2].textContent)===null)return;
      const speed=values[1],base=integer(fields[1].textContent),note=speed.querySelector('.fdc-note');
      if(enemy&&(!card.dataset.empty||card.dataset.annotated||card.querySelector('li')))return;
      for(const effect of card.querySelectorAll('li')){
        if(/\bvitesses?\b/i.test(effect.textContent)&&(!note||
           !/^[^:]{1,60}:\s*[+−-]\d+%? de vitesse au premier tour(?:\s*\[activé\])?$/i.test(effect.textContent.trim())))return;
      }
      if(!note)return simpleSpeed(speed)&&integer(speed.textContent)===base?{base,first:base}:null;
      const match=turn.exec(note.textContent.trim()),first=match&&integer(match[1]);
      if(first===null||speed.textContent.trim()!==fields[1].textContent.trim()+note.textContent)return;
      return {base,first};
    }

    const title=seq[i++];
    if(!centered(title,'data-fdc-title')||!/^début du combat\b/i.test(title.textContent.trim()))return;
    if(text(seq[i],/^les (?:joueurs|ennemis) (?:débutent|commencent) le (?:tour(?:\/combat)?|combat)\.?$/i))i++;
    const group=manual(/^vitesse du groupe\s*:$/i);
    if(group===null)return;
    const variant=text(seq[i],turn)?integer(turn.exec(seq[i++].data.trim())[1]):group;
    if(variant===null||!line(seq[i-1].nextSibling))return;
    let j=0,base=0,first=0;
    while(j<cards.length&&seq[i]===cards[j]){
      const ally=member(cards[j++],false);
      if(!ally)return;
      base+=ally.base;first+=ally.first;
    }
    const sep=seq[i++],heading=seq[i++],colon=seq[i++];
    if(!j||cards.length-j<2||base!==group||first!==variant||!centered(sep,'data-fdc-versus')||
       !/^[-–—]*\s*versus\s*[-–—]*$/i.test(sep.textContent.trim())||
       !is(heading,'u')||!visible(heading)||key(heading.textContent)!=='ennemis'||
       heading.nextSibling!==colon||!text(colon,/^:$/)||!line(colon.nextSibling))return;
    const published=manual(/^vitesse des ennemis\s*:$/i);
    if(published===null||!line(seq[i-1].nextSibling))return;
    let total=0;
    for(;j<cards.length;j++){
      const enemy=member(cards[j],true);
      if(!enemy)return;
      total+=enemy.base;
      const loot=seq[i];
      if(text(loot,/^butin\s*:\s*[^:()\n]{1,160}(?:\([^()\n]{1,160}\)[^:()\n]{0,100})?$/i)&&line(loot.previousSibling)&&
         !/\b(?:vitesse|bonus|malus|tour)\b/i.test(loot.data))i++;
    }
    if(i===seq.length&&Number.isSafeInteger(total)&&published!==total)return {published,total};
  }
  function unconvertedFighters(root){
    const guard=reservedZones+',.FdCBase,.FdCVahresh,.CV56,.dr56,[hidden],[inert],[data-fdc],[data-fdc-ignore]';
    const found=[];
    function afterValue(value,kind){
      let end=readField(value,null,kind).end,n=step(end);
      if(stat(n)===kind&&/^\s*[+−-]\d+[\d .,]*%?\s*\/\s*t(?:our)?\s*$/i.test(n.textContent))n=step(n);
      return n;
    }
    for(const hp of root.querySelectorAll(vital)){
      if(hp.closest(guard)||concealed(hp,root)||(!hp.closest(liSelector)&&!partialArchives.has(root))||hp.hasAttribute('data-fdc-effect')||!/[0-9]/.test(hp.textContent))continue;
      const name=hp.previousElementSibling;
      if(!is(name,'strong[class],font[color]')||stat(name)||name.textContent.trim().length>150||!name.textContent.trim()||
         /^(?:vitalité|vitesse|dégâts?|aura|absorption|soin|capacités spéciales|bonus)$/i.test(trim(name.textContent))||
         hp.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(hp.previousSibling.data)||!line(name.previousSibling)&&!(blank(name.previousSibling)&&line(name.previousSibling.previousSibling))||
         name.querySelector('br,div,ul,li,blockquote,code'))continue;
      let field=afterValue(hp,'vitalité'),speed=false,damage=false;
      if(is(field,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(field.querySelector(':scope > dt')?.textContent.trim()||''))field=step(field);
      for(let i=0;i<5&&is(field,header);i++){
        const val=step(field),kind=stat(val),caption=trim(field.textContent);
        if(!kind||!range(field,val).length||!/^\s*:\s*$/.test(range(field,val).slice(1,-1).map(n=>n.textContent).join('')))break;
        if(kind==='aura'&&labels.aura.test(caption)&&!speed&&!damage&&(/\d/.test(val.textContent)||/^(?:brisée|épuisée|dissipée|bloquée)$/i.test(val.textContent.trim()))){}
        else if(kind==='vitesse'&&caption==='vitesse'&&!speed&&!damage&&/\d/.test(val.textContent))speed=true;
        else if((kind==='dégâts'&&/^(dégâts?|absorption|soins?)$/.test(caption)||kind==='absorption'&&caption==='absorption'||kind==='soin'&&/^soins?$/.test(caption))&&speed&&!damage&&/\d/.test(val.textContent))damage=true;
        else break;
        field=afterValue(val,kind);
      }
      if(speed&&damage)found.push(name.textContent.trim().replace(/\s+/g,' '));
    }
    return found;
  }
  function namedSpeed(team){
    const label=key(team.textContent.split(':',1)[0]);
    if(official.test(label)||sideSpeed.test(label)||/^vitesse (?:totale |des |du |de la team )/.test(label))return;
    return /^vitesse (?:de |d')?([\p{L}][\p{L}\d' .-]{1,60})$/u.exec(label)?.[1];
  }
  function speedModifierBefore(team){
    let text='';
    for(let n=team.parentNode.firstChild;n&&n!==team;n=n.nextSibling){
      if(n.nodeType===3)text+=n.data;
      else if(is(n,'b,em,i,strong,span,u')&&!n.children.length&&active(n)&&!is(n,'[data-fdc-team]'))text+=n.textContent;
      else text='';
      if(/\bvitesse\b/i.test(text)&&/\d\s*%/.test(text))return true;
    }
    return false;
  }
  function verifiedSpeedGap(root,team,cards){
    const state=originals.get(team);
    if(typeof state?.published!=='string')return;
    const published=integer(state.published);
    if(published===null)return;
    const comparison=compare(team);
    if(comparison.total===null||comparison.total===published||
       comparison.members.some(m=>m.out))return;
    const solo=comparison.members.length===1;
    const name=namedSpeed(team);
    if(name&&!publishedBefore2024(root)&&newFormatAllowed(root)){
      const matches=cards.filter(c=>key(c.querySelector('.fdc-head > strong')?.textContent||'')===name);
      if(!solo&&matches.length)return;
      if(solo){
        const card=matches[0],divider=step(team,'previousSibling');
        if(matches.length!==1||step(team)!==card||!opposition(divider)||!ornaments.has(divider)||
           !versus(divider.textContent)||!simpleSpeed(state.value)||card.querySelector('.fdc-role')||speedModifierBefore(team)||
           Array.from(team.parentNode.childNodes).some(t=>t!==team&&namedSpeed(t)===name))return;
      }
    }else if(solo)return;
    const scope=teamScope(team,root);
    if(team.parentElement!==scope||scope!==root&&scope.parentElement!==root)return;
    const members=[];let ended=false;
    for(let n=team.nextSibling;n;n=n.nextSibling){
      if(internalPlayerDivider(n,team,scope))continue;
      if(is(n,'[data-fdc-team]')&&originals.has(n)||opposition(n)&&versus(n.textContent)&&ornaments.has(n)){ended=true;break;}
      if(teamLoot(n)||is(n,'.clear,.signature,.signature_div,.post-signature,.gensmall,.edited,[data-fdc-legend]')){ended=true;break;}
      if(boundary(n))return;
      if(solo&&effect(n))return;
      if(skip(n))continue;
      if(!is(n,'[data-fdc]')||!originals.has(n)||n.dataset.ko||n.dataset.retired||n.dataset.partial||n.dataset.fdcEffect||n.dataset.healthOnly)return;
      const actor=n.querySelector('.fdc-head > strong'),profile=getProfile(n.dataset.personnage);
      if(!actor||is(actor,'.invocation,.compagnon,.familier,.pnj')||profile&&extras.has(profile.category)||
         /(?:\b(?:invocation|compagnon|familier)\b)/i.test(n.querySelector('.fdc-role')?.textContent||''))return;
      members.push(actor.textContent.trim());
    }
    if(!ended&&scope!==root){
      for(let n=scope.nextSibling;n;n=n.nextSibling)if(!blank(n)&&!line(n)&&!is(n,'.clear,.signature,.signature_div,.post-signature,.gensmall,.edited,[data-fdc-legend]'))return;
    }
    if(members.length!==comparison.members.length||members.some((name,i)=>name!==comparison.members[i].name))return;
    return {published,total:comparison.total,actor:solo?members[0]:null};
  }
  function repeatedIndex(card,name){
    if(!/ [A-ZÀ-ÖØ-Þ]$| [1-9]\d{0,2}$/u.test(name))return 0;
    const same=n=>is(n,'[data-fdc]')&&originals.has(n)&&!n.dataset.fdcRepeatedName&&
      key(n.querySelector('.fdc-head > strong')?.textContent||'')===key(name);
    if(same(step(card,'previousSibling')))return 0;
    let count=1;
    for(let n=step(card);same(n);n=step(n))count++;
    return count;
  }

  function legendWarnings(root,cards,fiche){
    const issues=[];
    for(const card of cards){
      if(card.closest(tradingCards))continue;
      const name=card.querySelector('.fdc-head > strong')?.textContent.trim().replace(/\s+/g,' ')||card.dataset.personnage;
      if(card.dataset.fdcWarning==='capacites-double')issues.push({kind:'Doublon',name,description:'Le titre « Capacités spéciales » est répété. Le doublon est masqué, les capacités sont conservées.'});
      if(card.dataset.fdcDuplicatePrefix)issues.push({kind:'Nom répété',name,description:'La ligne de vitalité répète le même nom. Une seule fiche est conservée.'});
      if(card.dataset.fdcRepeatedName)issues.push({kind:'Nom répété',name,description:'Plusieurs adversaires portent ce nom dans le message. Chaque fiche et ses statistiques sont conservées séparément.'});
      else if(!fiche){
        const count=repeatedIndex(card,name);
        if(count>1)issues.push({kind:'Nom répété',name,description:count+' fiches consécutives portent ce nom. Vérifier leur désignation. Les valeurs d’origine sont conservées.'});
      }
      if(card.dataset.partial&&brokenCryptAbilities.has(card.querySelector('.fdc-head > strong')))
        issues.push({kind:'Balise invalide',name,description:'La capacité est illisible. Les statistiques visibles sont conservées. Vérifier la balise de capacité dans le message d’origine.'});
      else if(card.dataset.partial)issues.push({kind:'Lecture partielle',name,description:'Les statistiques sont affichées ; les capacités non reconnues restent dans leur format d’origine.'});
      if(card.dataset.fdcAmbiguousHeading)issues.push({kind:'État contradictoire',name,description:'L’intitulé d’origine indique un blocage, mais les capacités portent leurs propres classes natives. Les états de ces balises restent affichés sans les modifier.'});
      const unknown=card.querySelectorAll(':scope > ul > li[data-fdc-legacy-state="unknown"]').length;
      if(unknown)issues.push({kind:'État non renseigné',name,description:unknown+' capacité'+(unknown>1?'s anciennes : leurs états ne sont':' ancienne : son état n’est')+' pas explicitement indiqué'+(unknown>1?'s':'')+'. Le texte d’origine est conservé sans pictogramme d’état.'});
    }
    if(Array.from(root.querySelectorAll('[data-fdc-powers]')).some(n=>originals.has(n)))
      issues.push({kind:'Attribution non précisée',name:'Capacités spéciales',description:'Plusieurs combattants précèdent ces capacités. Elles restent affichées ensemble à leur emplacement d’origine.'});
    if(partialArchives.has(root))issues.push({kind:'Tour partiellement converti',name:'Lecture des archives',description:'Des statistiques ou blocs anciens restent visibles au format d’origine. Aucun total de vitesse n’est calculé sur ce tour.'});
    const residual=!fiche?unconvertedFighters(root):[];
    for(const name of residual)issues.push({kind:'Fiche non convertie',name,description:'Un bloc de statistiques complet reste au format d’origine. Les autres cartes sont conservées.'});
    if(!fiche&&!residual.length){
      const teams=root.querySelectorAll('[data-fdc-team]');
      function checkGap(name,gap){
        if(!gap)return;
        if(gap.actor)issues.push({kind:'Écart à vérifier',name:gap.actor,description:'La vitesse publiée ('+gap.published+') diffère de celle de la fiche ('+gap.total+'). La valeur de l’arbitre est conservée.'});
        else issues.push({kind:'Écart à vérifier',name,description:'Valeur publiée : '+gap.published+'. Somme des vitesses affichées : '+gap.total+'. La valeur de l’arbitre est conservée.'});
      }
      for(const team of teams)checkGap('Vitesse d’équipe',verifiedSpeedGap(root,team,cards));
      if(!teams.length)checkGap('Vitesse des ennemis',archiveEnemyGap(root,cards));
    }
    for(const team of root.querySelectorAll('[data-fdc-team][data-calcul="indisponible"]')){
      if(!originals.has(team))continue;
      issues.push({kind:'Calcul indisponible',name:'Vitesse d’équipe',description:'La somme automatique ne peut pas être vérifiée. Aucune valeur n’est inventée.'});
    }
    if(readingTrace?.root===root)readingTrace.warnings=issues.map(issue=>issue.kind);
    return issues;
  }

  function incomplete(root){
    for(const n of root.querySelectorAll(header)){
      if(active(n)&&!concealed(n,root)&&!n.closest('li')&&/^(vitesse|dégâts?|absorption|soins?)$/.test(trim(n.textContent)))return true;
    }
    for(const hp of root.querySelectorAll(vital)){
      if(!active(hp)||concealed(hp,root)||hp.closest('li')||effect(hp))continue;
      const name=hp.previousElementSibling;
      if(bareName(name)&&step(name)===hp&&hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(hp.previousSibling.data))return true;
    }
    return false;
  }

  function flagPartialArchive(root,cards){
    if(cards.length&&(incomplete(root)||Array.from(root.querySelectorAll(legacyRule)).some(n=>active(n)&&!ornaments.has(n)&&!narrativeRule(root,n)))&&
       cards.some(c=>c.querySelector('.fdc-head > .fdc-stats > .vitesse')&&c.querySelector('.fdc-head > .fdc-stats > .dégâts,.fdc-head > .fdc-stats > .absorption,.fdc-head > .fdc-stats > .soin,.fdc-head > .fdc-stats > .soins'))){
      partialArchives.add(root);
    }
  }
  function conversionIssue(root,{count,cards,rules,hunt,fiche}){
    if(count&&!fiche&&rules.length&&narrativeRule(root,rules.at(-1)))rules=rules.slice(0,-1);
    if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return 'hunt';
    if(!fiche&&count&&!partialArchives.has(root)&&incomplete(root))return 'incomplete';
    if(rules.some(n=>!ornaments.has(n))&&!partialArchives.has(root))return 'divider';
    for(const card of cards){
      const divider=originals.get(card)?.emptyBefore;
      if(divider&&!ornaments.has(divider)&&!partialArchives.has(root))return 'divider';
    }
    if(rules.length&&!partialArchives.has(root)){
      let members=0;
      for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
        if(originals.has(n))members++;
        else if(rules.includes(n)){if(!members)return 'emptySide';members=0}
      }
      if(!members)return 'emptySide';
    }
  }
  function diagnosePreview(root){
    return traceReading(root,trace=>{
      const positions=new Map(Array.from(root.querySelectorAll('.vitalité'),(hp,i)=>[hp,i+1]));
      const strict=enhancePost(root,{fiche:false,preview:true});
      const isolated=!strict&&!refused.has(root)&&!root.querySelector('.bestiaire-séparation')&&
        beforeReading(root,{showLegend:true},enhance);
      const count=strict||isolated||0;
      const declined=!count&&refused.has(root);
      if(!count&&!declined)restore(root);
      const remaining=[];
      for(const hp of root.querySelectorAll('.vitalité')){
        if(outsideCard(hp,root)&&!effect(hp))remaining.push(diagnosticField(hp,positions.get(hp),trace));
      }
      const labelsLeft=Array.from(root.querySelectorAll(header)).filter(n=>outsideCard(n,root)&&diagnosticLabel(n)).length;
      return {count,isolated:!!isolated,declined,reader:strict?trace.reader:'',
        reason:declined?trace.reason:'',remaining,labelsLeft,
        partial:!!count&&partialArchives.has(root),
        unconverted:count?unconvertedFighters(root):[]};
    });
  }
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
  const refused=new WeakSet(),repairs=new WeakMap(),partialArchives=new WeakSet();
  const legends=new WeakSet();
  function saveRepair(root,revert){
    if(!repairs.has(root))repairs.set(root,[]);
    repairs.get(root).push(revert);
  }
  function rememberChildren(root,...parents){
    const snapshots=parents.map(p=>[p,Array.from(p.childNodes)]);
    saveRepair(root,()=>{for(const [p,nodes] of snapshots)p.replaceChildren(...nodes)});
  }
  function restore(root){
    refused.delete(root);partialArchives.delete(root);
    root.querySelectorAll('[data-fdc-legend]').forEach(el=>{
      if(legends.has(el)){legends.delete(el);el.remove()}
    });
    root.querySelectorAll('[data-fdc-title],[data-fdc-lame],[data-fdc-gap],[data-fdc-versus],[data-fdc-camp],[data-fdc-rule],[data-fdc-state],[data-fdc-legacy-state],[data-fdc-effect],[data-fdc-loot-item],[data-fdc-rewards]').forEach(el=>{
      const state=ornaments.get(el);
      if(!state)return;
      for(const [piece,node] of state.replacements)piece.replaceWith(node);
      if(state.focus&&el.getAttribute('tabindex')==='0')el.removeAttribute('tabindex');
      if(state.description&&el.getAttribute('aria-description')===state.description)el.removeAttribute('aria-description');
      el.removeAttribute(state.attr);
      ornaments.delete(el);
    });
    root.querySelectorAll('[data-fdc-loot]').forEach(undo);
    root.querySelectorAll('[data-fdc],[data-fdc-team],[data-fdc-sep]').forEach(undo);
    for(const revert of (repairs.get(root)||[]).reverse())revert();
    repairs.delete(root);
  }

  function reject(root,reason=''){
    traceRejection(root,reason);
    restore(root);refused.add(root);
    return 0;
  }
  function enhance(root,{showLegend=false,fiche=false,legacyPartial=false}={},{dividers=[],vulture}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=ownedCards(root);
    if(done.length)return done.length;
    refused.delete(root);
    try{
      const {rules,reason}=normalizeEncounter(root,fiche,dividers);
      if(reason)return reject(root,reason);
      const hunt=centeredHunt(root);
      const count=render(root,hunt,fiche,legacyPartial,vulture);
      const cards=ownedCards(root);
      const issue=conversionIssue(root,{count,cards,rules,hunt,fiche});
      if(issue)return reject(root,issue);
      if(!count&&repairs.has(root))return reject(root);
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen,cards,fiche);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
  function enhancePostNative(root,{fiche,preview,legacyPartial=false}){
    if(!root.matches('.postbody')||root.closest(excluded)||fiche&&!root.matches('div.postbody'))return 0;
    const done=ownedCards(root);
    if(done.length){if(fiche)titresFiche(root);return done.length}
    if(!fiche){
      if(keepOriginalTurn(root))return 0;
      if(root.querySelector('div.combat-séparation')){
        const count=readerResult(root,readCountdown(root),'Décompte')||
          readerResult(root,readDiceTournament(root),'Tournoi avec dés');
        if(count)return count;
      }
      const targeted=readTargetedTurn(root);
      if(targeted)return targeted;
      prepareArchive(root);
    }
    const encounter=detectEncounter(root,fiche,preview);
    if(readingTrace?.root===root)readingTrace.encounter=!!encounter||!!readingTrace.encounter;
    if(!encounter){
      if(repairs.has(root))restore(root);
      if(fiche)titresFiche(root);
      return 0;
    }
    const count=enhance(root,{showLegend:!encounter.gallery,fiche,legacyPartial},encounter);
    if(!count&&!refused.has(root))restore(root);
    if(count&&encounter.dividers.length)decorateCenteredDividers(root,encounter.dividers);
    if(fiche)titresFiche(root);
    return readerResult(root,count,fiche?'Fiche de personnage':legacyPartial?'Reprise d’archive':
      encounter.vulture?'Duel du Vautour':encounter.dividers.length?'Duel avec séparateur centré':'Combat standard');
  }

  function keepNativeArchive(root){
    if(!publishedBefore2024(root))return false;
    return partialArchives.has(root)||ownedCards(root).some(c=>c.dataset.partial)||
      unconvertedFighters(root).length>0||
      Array.from(root.querySelectorAll('[data-fdc-powers]')).some(n=>originals.has(n));
  }

  function enhancePost(root,options){
    if(displayHidden(root))return 0;
    return withArchiveRules(root,rules=>{
      if(!options.fiche&&!rules&&!root.querySelector('[data-fdc],.vitalité,strong[class],font[color],u,.titre,.titrerace,.combat-séparation,.bestiaire-séparation,.convergence > h1'))return 0;
      return beforeReading(root,options,readVisiblePost);
    });
  }
  function readVisiblePost(root,options){
    return withForumContext(root,()=>withRawProtection(root,()=>{
      const count=readPost(root,options);
      if(count&&!options.fiche&&keepNativeArchive(root))return reject(root,'earlyArchive');
      return count;
    }));
  }
  function readPost(root,options){
    const {fiche}=options;
    const count=enhancePostNative(root,options);
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    return retryIndependentArchive(root,options)||readArchiveFallbacks(root)||
      readerResult(root,readStructuredTurns(root),'Duel ou apprivoisement');
  }
    loadPortraits(portraits,initialOpacity);
    if(diagnostic){
      diagnostic.read=diagnoseForum;
      diagnostic.cardAt=(post,position)=>ownedCards(post)[position-1];
    }
    const previewAPI=preview?{
      diagnose:diagnosePreview,
      diagnosticTexts,
      isHidden:n=>hiddenElement(n,n.getAttribute('style')||''),
      isReserved:n=>n.matches(untouched),
      isAbilityClass:name=>typeof name==='string'&&powerTokens.has(name.normalize('NFC').toLowerCase()),
      abilityClasses,setAbilityClasses,
      abilityClassesFor:item=>powerClasses.get(ornaments.has(item)&&item.dataset.fdcState||abilityState(item))||''
    }:{};
    return Object.freeze({...previewAPI,
      enhance:(root,options)=>beforeReading(root,options,enhance),
      enhancePost:(root,{fiche=false}={})=>enhancePost(root,{fiche,preview}),
      hasTitles,restore,refused:root=>refused.has(root),compare,portrait,key,tune,identify,getProfile,toneDefaults});
  }
  async function forumResources(racine,revision,signal){
    async function charger(chemin){
      const r=await fetch(fichier(racine,chemin,revision),{
        mode:'cors',credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',
        redirect:'error',signal
      });
      verifier(r.ok);
      return r;
    }
    const [css,registre]=await Promise.all([
      charger('hud.css').then(r=>r.text()),
      charger('data/portraits.json').then(r=>r.json())
    ]);
    verifier(!signal.aborted&&typeof css==='string'&&!/^\s*</.test(css));
    verifier(css.trimEnd().endsWith('/* duralas-hud:2.6 */')&&css.includes('div[data-fdc]')&&css.includes('.fdc-head')&&css.includes('.fdc-stats'));
    const portraits=lireRegistre(registre,racine,revision);
    const assets=new URL('assets/',racine).href;
    return {portraits,opacity:registre.opacity,css:css.replaceAll('url("assets/',()=>'url("'+assets)};
  }
  if(script.hasAttribute?.('data-simulateur')){
    script.duralasPreview=(registre,base,revision)=>moteur(lireRegistre(registre,https(base),revision),registre.opacity,true);
    return;
  }
  script.duralasStart=async function(base,revision){
    if(enCours)return false;
    const type=typePage(),fiche=type==='fiche',inspect=diagnosticRequested();
    if(!type||inspect&&document.querySelector('body > aside[data-fdc-diagnostic]'))return false;
    const convert=candidat(fiche);
    if(!convert&&!inspect)return false;
    const pageInitiale=pageSujet(location.pathname);
    const memePage=()=>pageSujet(location.pathname)===pageInitiale&&typePage(style)===type&&
      diagnosticRequested()===inspect;
    enCours=true;
    let style,hud,controleur,delai;
    const visites=[];
    try{
      const racine=https(base);
      verifier(!/[?#]/.test(base)&&racine.pathname.endsWith('/'));
      verifier(typeof revision==='string'&&/^[A-Za-z0-9._-]{1,80}$/.test(revision));
      if(fiche){
        controleur=new AbortController();
        delai=setTimeout(()=>controleur.abort(),6500);
        if(!await ficheOrdinaire(controleur.signal,memePage))return false;
        clearTimeout(delai);
      }
      let resources;
      if(convert){
        controleur=new AbortController();
        delai=setTimeout(()=>controleur.abort(),8000);
        resources=await forumResources(racine,revision,controleur.signal);
        clearTimeout(delai);
      }
      if(!memePage())return false;
      const diagnostic=inspect?{entries:[],unavailable:0}:null;
      hud=moteur(resources?.portraits||[],resources?.opacity,false,diagnostic);
      if(resources){
        style=document.createElement('style');
        style.setAttribute('data-duralas-pilote','2.6');
        style.textContent=resources.css;
        document.head.append(style);
        verifier(style.sheet?.cssRules?.length);
      }
      const clock=()=>window.performance?.now?.()||0;
      let total=0,debut=clock();
      for(const post of document.querySelectorAll('.postbody')){
        if(visites.length&&clock()-debut>=32){
          if(typeof window.scheduler?.yield==='function')await window.scheduler.yield();
          else await new Promise(resolve=>setTimeout(resolve,0));
          if(!memePage())throw new Error('Navigation pendant la lecture');
          debut=clock();
        }
        if(!document.body.contains(post)||!eligiblePost(post))continue;
        visites.push(post);
        if(!diagnostic)total+=hud.enhancePost(post,{fiche});
        else{
          const {count,report,unavailable}=diagnostic.read(post,fiche,convert);
          total+=count;
          if(unavailable)diagnostic.unavailable++;
          if(report)diagnostic.entries.push({post,number:visites.length,report});
        }
      }
      const active=!!total||fiche&&convert&&visites.some(post=>hud.hasTitles(post));
      if(!active)style?.remove();
      else window.DuralasHUD=hud;
      if(diagnostic){
        try{mountDiagnostic(diagnostic,racine,revision)}
        catch{console.warn('Dùralas • diagnostic indisponible.')}
        finally{diagnostic.entries.length=0}
      }
      return active;
    }catch(e){
      controleur?.abort();
      for(const post of visites)hud.restore(post);
      style?.remove();
      console.warn('Dùralas • affichage original conservé. Vérifier le pilote et ses ressources.',e);
      return false;
    }finally{
      clearTimeout(delai);
      enCours=false;
    }
  };
})(document.currentScript);
