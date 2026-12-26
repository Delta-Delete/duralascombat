/* Dùralas • moteur de lecture V2.6. Seul le lanceur déclenche le rendu. */
(function(script){
  'use strict';
  if(!script)return;
  let enCours=false;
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
  // Le préfiltre, les titres et les PV partagent une seule graphie. Le
  // motif à intégrer aux règles de vitalité ne porte pas les bornes du titre.
  const outsideCombat=(()=>{
    const outsideWords=/hors(?:[\s\p{Pd}]+d[eu])?[\s\p{Pd}]+combat/u;
    const expression=new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])`+outsideWords.source+String.raw`(?![\p{L}\p{N}_])`,'giu');
    return Object.freeze({
      words:outsideWords.source,
      strip:text=>text.replace(expression,' '),
      matches:text=>text.search(expression)!==-1
    });
  })();

  // Retirer la mention narrative en conservant les autres indices du titre.
  function isCombatTitle(text){
    return /(?:^|[^\p{L}\p{N}_])(?:combat|duel|vs|versus|tour\s*\d+|t\.?\s*\d+)(?![\p{L}\p{N}_])/iu.test(outsideCombat.strip(text));
  }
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
  function captureCandidate(post){
    if(!post.querySelector('div.vitalité'))return false;
    const allowed=n=>!n.closest(excluded)&&!displayHidden(n);
    return archiveMarkers.isCapture(post,allowed)&&['vitalité','vitesse','dégâts'].every(stat=>
      Array.from(post.querySelectorAll('div.'+stat)).filter(n=>allowed(n)&&!n.closest('li,ul,ol')).length===2);
  }
  // Préfiltre avant les requêtes. Le lecteur garde la décision finale,
  // notamment pour les anciens combattants imbriqués dans une capacité.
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
    // Les anciennes archives écrivaient parfois les PV en couleur.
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
  function moteur(portraits,opacity){
    const window={DuralasPortraits:portraits,DuralasOpacity:opacity};
    /* Dùralas • pilote de lecture. Ne touche jamais à l'éditeur ni au texte enregistré. */
(function (global) {
  'use strict';
  if (global.DuralasHUD) return;
  const key = s => String(s).normalize('NFC').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const presets=new Map(), aliases=new Map(), variants=new Map(), profiles=new Map();
  // Les variantes ne servent qu'à trouver l'image. Le texte de la fiche reste intact.
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae')
    .replace(/[‐‑‒–—−]/g,'-').replace(/ *(['-]) */g,'$1');
  const joiner=/(\p{L})['-](?=\p{L})/gu;
  const words=s=>s.replace(joiner,'$1 ');
  function index(map,label,id){
    // Deux portraits partagent une variante : la laisser ambiguë, quel que soit l'ordre du registre.
    if(label)map.set(label,map.has(label)&&map.get(label)!==id?null:id);
  }
  for(const p of (global.DuralasPortraits||[])){
    const id=key(p.name);
    presets.set(id,p);
    for(const label of [id,...(p.aliases||[]).map(key)]){
      if(label!==id)index(aliases,label,id);
      const simple=fold(label);
      index(variants,words(simple),id);
      index(variants,simple.replace(joiner,'$1'),id);
    }
  }
  function lookup(name){
    if(presets.has(name)||profiles.has(name))return name;
    if(aliases.has(name))return aliases.get(name);
    return variants.get(words(fold(name)));
  }
  const extras=new Set(['pnj','invocation','familier','compagnon']);
  const prefix=/^(?:(pnj|invocation|familier|compagnon) *: *|\[ *(pnj|invocation|familier|compagnon) *\] *)/;
  const suffix=/(?:\( *(pnj|invocation|familier|compagnon) *\)|\[ *(pnj|invocation|familier|compagnon) *\])$/;
  const rally=/\( *ralliement *\)$/;
  const tower=/\( *(tour (?:blanche|noire)) *\)$/;
  // Numéro explicite, éventuellement suivi d'un surnom comme « Mammouth 1 - Pachydermine ».
  const numbered=/(?: (\d{1,3})|(?:#|№|n[°º]) *(\d{1,3})|\( *(\d{1,3}) *\)|\[ *(\d{1,3}) *\])(?: [-–—] (\p{L}[\p{L}\p{M}' -]{0,49}))?$/u;
  function identify(s){
    const name=key(s);
    if(!name||name.length>240)return name;
    const direct=lookup(name);
    if(direct!==undefined)return direct||name;
    // Un seul rôle, un seul indice et un seul état explicite. Ne jamais retirer
    // une parenthèse quelconque, qui peut distinguer deux portraits homonymes.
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
        // « Adepte du Dragon 2 (Tour Blanche) » garde toujours sa tour.
        const location=tower.exec(base);
        const stem=location?base.slice(0,location.index).trim():base;
        const number=numbered.exec(stem);
        // Les groupes de pillards utilisent une lettre isolée à la place du numéro.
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
      // Une ambiguïté ou une catégorie incompatible suspend la recherche.
      // Un compte de joueur n'est jamais une solution de repli.
      const category=presets.get(id)?.category;
      if(hasLetter&&category!=='pnj'&&category!=='bestiaire')return name;
      if(hasRally&&category!=='pnj')return name;
      if(category==='bestiaire'&&role!=='pnj')return id;
      return extras.has(category)&&(!role||role===category)?id:name;
    }
    return name;
  }
  // Une valeur propre au portrait, même 0, prime sur le réglage commun.
  const toneDefaults=Object.freeze({opacity:38,saturation:22});
  const validOpacity=value=>Number.isInteger(value)&&value>=0&&value<=100;
  const opacity=(value,fallback=toneDefaults.opacity)=>validOpacity(value)?value:fallback;
  const tone={...toneDefaults,opacity:opacity(global.DuralasOpacity)};
  function getProfile(name){
    const id=identify(name), profile=profiles.get(id)||presets.get(id);
    return profile && {...profile,...tone,opacity:opacity(profile.portraitOpacity,tone.opacity)};
  }
  // Un nom nu peut désigner plusieurs identités attestées. Le registre conserve
  // des noms distincts, et le lecteur n'utilise la classe native que pour ces
  // collisions recensées. Une classe de race n'est pas une preuve générale
  // d'identité : les compagnons peuvent porter les mêmes classes que les joueurs.
  const scopeRules=new Map([
    ['corbeau',{joueur:'corbeau (joueur)',race:'humain',bestiaire:'corbeau'}],
    ['spectre',{joueur:'spectre (joueur)',race:'stryge-noir',bestiaire:'spectre (bestiaire)'}],
    ['sous-fifre',{bestiaire:'sous-fifre (cirque de l’éclipse)',invocation:'sous-fifre'}],
    ['seigneur des marais',{bestiaire:'seigneur des marais',invocation:'seigneur des marais (crapaud géant)'}],
    // L'ancien compte Wyrm et le dragon du bestiaire ne sont pas assimilés.
    ['wyrm',{bestiaire:'wyrm'}],
    // Deux historiques de personnage : aucune association au nom nu.
    ['styx',{}]
  ]);
  const scopeCreature=new Set(['bestiaire-nom','bestiaire-créature','créature','creature','monstre','boss']);
  const scopeRaces=new Set(['humain','humaine','elfe','géant','géante','djöllfulin','djöllfuline','thérianthrope','entomothrope','stryge','stryge-blanc','stryge-noir','vampire','nain','hybride','orc','peau-verte','abyssal','naga','lycanthrope','loup-garou','satyre','minotaure','demi-orc','tréorc','demi-elfe','haut-elfe','elfe-noir']);
  // Quelques anciens arbitres ont inclus le séparateur dans le nom numéroté.
  // Ne le lire comme tel qu'entre le nom exact d'une créature et ses PV.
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
  function scopedPortrait(card){
    const name=card.name,id=card.archiveKey||key(name.textContent);
    let base=id;
    if(/^sous-fifre (?:[a-z]|[1-9]\d{0,2})$/u.test(base))base='sous-fifre';
    const rule=scopeRules.get(base);
    if(!rule)return numberedCreaturePortrait(card,id)||{profile:getProfile(id),scoped:false};
    const classes=new Set(Array.from(name.classList,key));
    const explicitRole=key(card.role?.textContent||'');
    const roles=['pnj','invocation','compagnon','familier'].filter(c=>classes.has(c));
    if(extras.has(explicitRole)&&!roles.includes(explicitRole))roles.push(explicitRole);
    if(card.ownership){
      const ownership=/^\s*(compagnon|invocation)\b/i.exec(card.ownership.textContent||'')?.[1]?.toLowerCase();
      if(ownership&&!roles.includes(ownership))roles.push(ownership);
    }
    const creature=Array.from(classes).some(c=>scopeCreature.has(c));
    // Des indices contradictoires ou un nom sans classe probante ne choisissent
    // jamais l'image de l'autre identité. Une source d'invocation explicite
    // peut confirmer un sous-fifre, mais n'emprunte pas le portrait ennemi.
    let category,selected;
    if(roles.length===1&&!creature&&rule[roles[0]]){category=roles[0];selected=rule[category]}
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
    if(p.category==='bestiaire'||extras.has(p.category)||(p.category==='joueur'&&key(p.name)!=='vahresh')){
      // Donner au navigateur une surface à surveiller avant de connaître la taille réelle.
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
  const originals = new WeakMap();
  const stats=['vitalité','vitesse','dégâts','aura','absorption','soin','soins'];
  const header=':is(span,strong).bestiaire-champ', strike='s,strike,del';
  const is=(n,selector)=>n?.nodeType===1 && n.matches(selector);
  const line=n=>is(n,'br');
  const blank=n=>n?.nodeType===8 || (n?.nodeType===3 && /^[\s:]*$/.test(n.data));
  const trim=s=>key(s).replace(/\s*:\s*$/,'');
  // Un état complet peut préciser le tour ou une variation. Une condition ou
  // une annonce (« KO au prochain tour ») ne prouve pas une défaite.
  // Un même libellé est narratif dans un titre et décisif dans les PV.
  const downLabel=String.raw`^(?:k\s*\.?\s*o\.?|morte?|`+outsideCombat.words+')';
  const downState=new RegExp(downLabel+String.raw`(?:\s+(?:(?:depuis(?:\s+le)?|le|au)\s+)?t(?:our)?\s*\d+)?$`,'iu');
  const downWithNote=new RegExp(downLabel+String.raw`\s*(?:\(([^()]{1,62})\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$`,'iu');
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  // Accepter une seule précision numérique après un état complet. Le signe
  // négatif signale une perte. Un nombre positif doit préciser la base.
  // Les unités, séparateurs de milliers et zéros suivent les règles des PV.
  function downNote(value){
    if(zeroHealth(value)||/^(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*(?:\/\s*t(?:our)?|%))$/i.test(value))return true;
    const amount=/^([−-])?\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie))?(\s+de\s+base)?$/i.exec(value);
    if(!amount||integer(amount[2])===null)return false;
    const [,loss,,base]=amount;
    return loss?!base:!!base;
  }
  function ko(text){
    const s=text.trim().replace(/^0(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*(?:[-–—]\s*)?/i,'')
      .replace(/✟$/,'').trimEnd().replace(/!+$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    const annotated=downWithNote.exec(s);
    return !!annotated&&(!annotated[1]||downNote(annotated[1].trim()));
  }

  // Une parenthèse lue à côté du champ peut conditionner la défaite.
  // Les effets du tour, barèmes et notes sans condition restent indépendants.
  function conditionalDefeat(after,root){
    if(after.some(n=>n.nodeType!==3&&!visibleMarker(n,root)))return false;
    const note=after.map(n=>n.textContent).join('').trim();
    return /^\([^()]{1,85}\)$/u.test(note)&&
      /\b(?:si|s['’]il|en\s+cas|prochain|condition|chance|risque)\b/iu.test(note);
  }

  // Le lecteur et le rendu reconnaissent les mêmes flèches. Une flèche en
  // début de ligne ne suffit jamais à elle seule à annoncer une défaite.
  const correctionArrow=/(?:[➽➤➜→⇒»⟶⟹➔➡>]\uFE0F?|[-=]>)/u;
  const correctionStart=new RegExp('^'+correctionArrow.source+'\\s*','u');
  function oldHealth(bar){
    // L’ancienne valeur peut encore porter une unité et des annotations.
    // Exiger un nombre complet, sans joindre des fragments masqués.
    const text=bar.textContent.trim();
    if(text.length>240)return false;
    const old=/^([\d \u00a0\u202f]+)(?:\s*(?:pv|points? de vie|vies?))?(?:\s*(?:\([^()\n]{1,85}\)|\[[^\[\]\n]{1,85}\]|\{[^{}\n]{1,85}\})){0,3}$/iu.exec(text);
    if(!old||integer(old[1])===null)return false;
    return !bar.children.length||Array.from(bar.querySelectorAll('*')).every(n=>
      !is(n,'br,img,hr,sub,sup')&&!concealed(n,bar,true));
  }

  // « ??? PV » et « ???/100 » n'indiquent pas la vitalité actuelle.
  // L'unité et le plafond éventuels ne rendent pas la mesure certaine.
  // Un point d'interrogation dans une note après la mesure reste une note.
  function missingHealth(text){
    // Un nombre négatif ne précise pas à lui seul si la cible est K.O.
    if(/^[−–—-]\s*\d/.test(text))return true;
    if(!text||/^[\s\p{P}\p{S}\uFE0F]+$/u.test(text))return true;
    if(/^(?:[([]\s*)?(?:[?？…⋯]|\.{2}|[-−–—]+(?=\s*(?:pv|vies?|points?|\/)))/iu.test(text))return true;
    return /^(?:[aà] calculer|inconnue?)(?:\s*(?:pv|vies?|points?\s+de\s+vie))?(?:\s*\/|$)/i.test(text);
  }
  function healthResult(text,hidden=false,field){
    // Même sans barre sur l'ancienne valeur, « 100 ➜ ? » ne permet pas
    // d'additionner. La flèche seule n'atteste toujours pas une défaite.
    const arrow=correctionArrow.exec(text);
    const correction=arrow&&integer(text.slice(0,arrow.index).replace(/(?:pv|vies?|points?\s+de\s+vie)\s*$/i,''))!==null;
    // « 0 % » peut être arrondi et « 0 - 20 » ne donne pas une
    // vitalité absolue. Un modificateur de tour entre parenthèses reste distinct.
    const ambiguousZero=/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie))?\s*(?:%|[−–—-]\s*\d)/i.test(text);
    const uncertain=ambiguousZero&&!(field&&reportedLosses(field))||missingHealth(text)||hidden&&!ko(text)||
      correction&&missingHealth(text.slice(arrow.index+arrow[0].length).trim())||
      /^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie))?\s*\//i.test(text)&&!zeroHealth(text);
    return {text:uncertain?'':text,uncertain};
  }
  // Ignorer les anciennes valeurs barrées. Si un fragment est masqué, seul
  // un K.O. visible d'un seul tenant tranche le statut. On ne recolle jamais
  // deux morceaux séparés par un texte invisible pour former un nouvel état.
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
        if(n!==hp&&concealed(n,n.parentElement,true)){
          if(n.textContent.trim()){hidden=true;parts.push('')}
        }else if(is(n,'sub,sup')&&n.textContent.trim()){
          // Un exposant ou un indice ne complète ni un nombre ni le mot KO.
          return {text:'',uncertain:true};
        }else if(is(n,strike)){
          if(n.textContent.trim()){
            if(!started)crossed=n;
            parts.push('');
          }
        }else if(is(n,'br,img,hr')){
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
    // Une valeur barrée suivie d’une flèche vide ne permet pas de trancher.
    // Ne jamais fabriquer « KO » en joignant deux fragments de lignes.
    return healthResult(text,hidden,hp);
  }
  const separator=n=>n?.nodeType===3 && /^\s*\[(?:\s*=){2,}\s*\]\s*$/.test(n.data);
  const bad=customCards+',[data-fdc-ignore],[contenteditable]:not([contenteditable="false"]),form,script,style,template,.signature,[data-fdc],.FdCBase,.FdCVahresh,.CV56';
  const vital='strong.vitalité,span.vitalité', fast='strong.vitesse,span.vitesse';
  function step(node,dir='nextSibling'){
    let n=node?.[dir];
    while(n && (line(n)||blank(n))) n=n[dir];
    return n;
  }
  function stat(n){
    if(!is(n,'strong,span')||!n.textContent.trim())return '';
    const types=stats.filter(t=>n.classList.contains(t));
    if(types.length!==1)return '';
    return types[0]==='soins'?'soin':types[0];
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
  function effective(el){
    if(is(el,vital))return healthReading(el).text;
    if(!el.querySelector(strike))return el.textContent.trim();
    const clone=el.cloneNode(true);
    clone.querySelectorAll(strike).forEach(n=>n.remove());
    return clone.textContent.trim();
  }
  function bareName(n){
    const oldName=is(n,'strong.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&
      n.textContent.trim().length<=100&&!/^(?:vitalité|vitesse|dégâts?|aura|absorption|soin|capacités? spéciales?|bonus|butins?)$/i.test(trim(n.textContent))&&
      n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data)&&stat(step(n))==='vitalité'&&
      is(step(readField(step(n),null,'vitalité').end),header)&&trim(step(readField(step(n),null,'vitalité').end).textContent)==='vitesse';
    return is(n,'strong[class]') && key(n.textContent) && !stats.some(s=>n.classList.contains(s)) && !is(n,'.equipe')&&(!is(n,'.bestiaire-champ')||oldName);
  }
  // Tournois : le nom et son portrait sont centrés au-dessus du libellé Vitalité.
  // Le simulateur neutralise les liens et transforme le BBCode [center] en div.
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
  function newFormatAllowed(n,rendered=false){
    if(n?.nodeType!==1||n.closest(archiveBlockers)||!rendered&&n.closest(combatCards))return false;
    const paths=currentForums?.document===n.ownerDocument?currentForums.paths:filsAriane(n.ownerDocument);
    return !paths.some(fil=>fil.some(id=>/^(?:309|31[0-7]|337)$/.test(id)));
  }
  // Les balises d'un K.O. peuvent englober le nom seul ou le couple nom + PV.
  function heading(hp,root,hunt){
    let start=hp.previousElementSibling, end=hp, name=start, role=null,ownership=null,nameMark=null;
    if(!start)return;
    if(is(start,header)&&!bareName(start))return tournamentHeading(hp,start);
    // Un retour Forumactif entre le nom et les PV ne doit pas masquer le nom.
    // N'accepter qu'un seul retour neutre et un seul deux-points.
    if(line(start)){
      const prev=start.previousElementSibling;
      if(start.attributes.length||!bareName(prev)||step(prev)!==hp||
         !/^\s*:\s*$/.test(range(prev,hp).slice(1,-1).map(n=>n.textContent).join('')))return;
      name=start=prev;
    }
    // Une étoile de couleur identifie le destinataire d'une valeur alternative.
    // Elle reste au nom affiché, mais ne participe jamais à l'identification du portrait.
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
    // Dans certaines anciennes fiches le rôle est entre le nom et les PV.
    if(is(start,'strong,em')&&!start.children.length&&/^(PNJ|Invocation)$/i.test(start.textContent.trim())&&
       start.previousSibling?.nodeType===3&&/^\s*\{\s*$/.test(start.previousSibling.data)&&
       start.nextSibling?.nodeType===3&&/^\s*\}\s*:\s*$/.test(start.nextSibling.data)&&
       start.previousSibling.previousSibling===start.previousElementSibling&&start.nextSibling.nextSibling===hp){
      role=start;
      name=start=start.previousElementSibling;
      if(!is(name,'strong')||!key(name.textContent)||stat(name)||is(name,'.equipe,.bestiaire-champ'))return;
    }else if(!nameMark&&step(start)!==hp){
      const owner=start.nextSibling;
      if(!bareName(start)||owner?.nodeType!==3||owner.nextSibling!==hp||
         !/^\s*(?:compagnon|invocation)\s+d(?:e |['’])[^:<>\n]{1,60}\s*:\s*$/iu.test(owner.data)||
         !(line(start.previousSibling)||is(start.parentElement,strike)&&start.parentElement.firstChild===start&&start.parentElement.querySelector(fast)))return;
      ownership=owner;
    }
    // Un nom libre sans classe peut ouvrir une fiche complète dans un combat attesté.
    // Un nom en gras ne suffit jamais à lui seul à déclencher le HUD.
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
      return {start,end,name,out:down,retired:!down,role,ownership,parents,crossed,nameMark};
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
    return {start,end,name,out,parents,role,ownership,colored:colored?start:null,partialStrike,nameMark};
  }
  const labels={
    vitesse:/^vitesse$/, 'dégâts':/^dégâts?$/, aura:/^aura(?: exaltée| exlatée| gardienne| solaire)?$/, absorption:/^absorption(?: de dégâts)?$/, soin:/^soins?$/
  };
  // Rattacher uniquement une annotation complète, immédiatement après la statistique.
  function statAside(n){
    if(!is(n,'span')||n.hasAttribute('class')||n.textContent.length>90)return false;
    if(!n.children.length&&/^\s*\([+\-−]\s*\d+[^()]*\)\s*$/.test(n.textContent))return true;
    // Libellé de l'effet, p. ex. -{Intoxication}-. Le simulateur neutralise le lien.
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
  function readField(val,label,kind,fiche=false){
    const after=notes(val);
    // Certaines archives utilisent le nom inversé de la classe du bonus.
    // Ne rattacher qu'une variation chiffrée, fermée avant la ligne de vitesse.
    if(!after.length&&kind==='vitalité'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.bonus-stat')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&trim(step(end).textContent)==='vitesse'&&stat(step(step(end)))==='vitesse'&&
         visibleMarker(amount,val.closest('.postbody'))&&newFormatAllowed(val))after.push(open,amount,end);
    }
    // Un ancien bonus par tour peut se terminer par une deuxième parenthèse.
    // Conserver les trois nœuds, seulement devant le libellé de dégâts.
    if(!after.length&&kind==='vitesse'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.stat-bonus')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&labels['dégâts'].test(trim(step(end).textContent))&&stat(step(step(end)))==='dégâts')
        after.push(open,amount,end);
    }
    // Deux variations par tour sous la même couleur, parfois temporaires.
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
    if(!fiche&&newFormatAllowed(val)){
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
      // Certains parseurs fragmentent les espaces insécables précédant [Paralysé].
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
      // Old arena notes: a linked condition followed by an explicit stance with its weapon.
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
    if(!after.length&&['vitalité','vitesse','dégâts'].includes(kind)&&newFormatAllowed(val)){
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
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&newFormatAllowed(val)){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(kind==='vitalité'&&n?.nodeType===3&&/^\s*\[Archi-boss\]\s*$/i.test(n.data)&&line(n.nextSibling)&&
         is(step(n),header)&&trim(step(n).textContent)==='vitesse')after.push(n);
      // Des valeurs vertes/rouges additionnelles sont des annotations, pas des PV.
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
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&newFormatAllowed(val)){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(n?.nodeType===3&&line(n.nextSibling)&&is(step(n),header)&&
         /^(?:vitesse|dégâts?|capacités?(?: spéciales?)?)$/.test(trim(step(n).textContent))&&
         (/^\s*[+−-]\d{1,8}\s*\/\s*t(?:our)?\s*\(ronces\)\s*$/i.test(n.data)||
          kind==='vitalité'&&/^\s*\([+−-]\d{1,8}\s*\/\s*t(?:our)?\)\s*\[Archi-boss\]\s*$/i.test(n.data)))after.push(n);
    }
    return {val,label,kind,after,end:after[after.length-1]||val};
  }
  // Un libellé complet et isolé vaut « aucune ». Ne pas absorber une
  // annotation, une image ou un lien qui suivrait le texte.
  const noSkills=/^\s*:?\s*(?:aucun(?:e|es)?(?:\s+(?:capacit[ée]s?(?:\s+spéciales?)?|bonus))?|néant)\s*\.?\s*$/iu;
  const marker=t=>noSkills.test(t)||/^\s*:?\s*(?:\.{2,}|…|\/|[-–—]|aucune\.?)\s*(?::\s*(?:\.{2,}|…|\/)?)?\s*$/i.test(t);
  const liSelector='li.capacité_spéciale,li.capacité_spéciale_active,li.capacité-spéciale,li.capacité_spéciale_utilisée,li.capacité_spéciale_imblocable';
  const duplicateLabels=new WeakMap();
  const legacyTag=n=>is(n,'span.fdc-legacy-line')||/^li=(["'])capacité-spéciale\1$/iu.test(n?.localName||'');
  const star=n=>n?.nodeType===3&&/^\s*\*\s*$/.test(n.data);
  const simpleTitle=n=>is(n,'em')&&!n.children.length&&!!n.textContent.trim();
  const description=n=>n?.nodeType===3&&/^\s*:\s*\S/.test(n.data);
  // Vocabulaire commun aux classes, aux fiches de l’atelier et aux suffixes
  // des anciens messages. Les huit états d’affichage restent ceux de la légende.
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
    // Une classe d’état décide avant toute annotation. Le bouclier
    // est indépendant et peut accompagner le statut du tour.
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
  // Texte simple déjà isolé. Dans le DOM, ownFlags contrôle d’abord
  // l’appartenance et la visibilité du marqueur, y compris dans les détails.
  function legacyStateFlags(text){
    // Normaliser seulement la copie de lecture. Le texte du juge reste intact.
    const end=text.normalize('NFC').trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const guard=/(?:\[imblocable\]|\(imblocable\)|\{imblocable\})$/iu;
    const suffix=/\[(utilis[ée]e?|inacti(?:f|ve)|acti(?:f|ve)|bloqu[ée]e?|annul[ée]e?|vol[ée]e?)\]$/iu;
    const without=match=>end.slice(0,match.index).trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const last=guard.exec(end);
    const token=suffix.exec(last?without(last):end);
    // Garder les précisions historiques après le bouclier, sans étendre
    // la détection aux mots imblocable/bloquée cités au milieu du texte.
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
  // Un intitulé en italique ne doit pas masquer un état écrit en fin de ligne.
  // Garder les nœuds du forum et le comportement initial sans mention explicite.
  function oldFormattedRow(parts,unknown=false){
    const value=legacyTextEntry(parts.map(n=>n.textContent).join(''));
    if(!value||value.unknown||value.note)return {parts,unknown};
    const {text,...flags}=value;
    return {parts,...flags};
  }
  // Ne rattacher que des lignes complètes. Un spoiler, une autre fiche ou
  // une annotation libre reste en dehors de la liste et de son calcul.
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
        rows.push(struck?{parts,used:true}:oldFormattedRow(parts));
      }
      const next=step(last);
      if(next?.nodeType===3&&/^\s*\*\s*Livre magique\s*$/i.test(next.data)&&oldBonusSpoiler(step(next)))return;
      return {label,last,rows};
    }
    if(oldDescription(first,first?.nextSibling)){
      let tag=first;
      while(oldDescription(tag,tag?.nextSibling)&&rows.length<60){
        const parts=oldRow(tag);if(!parts)break;
        rows.push(oldFormattedRow(parts));last=parts.at(-1);tag=step(last);
      }
      // Capture avec des libellés en italique jusqu'au séparateur textuel.
      // L'état de ces compétences n'est pas renseigné.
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
    // Une fausse balise <li="capacité-spéciale"> peut aussi englober tous
    // les personnages suivants. Ne prélever que son début, jamais son contenu entier.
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
      // Do not swallow RP, lists, hidden content or unrecognized headers.
      const peer=bareName(next)&&stat(step(next))==='vitalité';
      const end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||
        rows.length===1&&rows[0].note&&is(next,'dl.codebox')&&!is(next,'.spoiler')||is(next,header)&&lootHeading.test(next.textContent);
      if(!end||!rows.length)return;
      if(rows.length===1&&rows[0].empty)return {label,last,none:true};
      return {label,last,rows:rows.map(({empty,...r})=>r),none:false,legacyText:true};
    }
  }
  function archiveMixedRows(label,first,title){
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
        const native=abilities(next,last);
        if(native&&!native.partial&&!native.none&&native.loose&&!native.rows&&!native.preface&&native.last&&
           Array.from(native.loose.filter(n=>is(n,liSelector))).every(n=>!n.querySelector(vital+','+fast+',.dégâts,.bestiaire-champ')))return {...native,label,rows};
        return;
      }
      const peer=bareName(next)&&stat(step(next))==='vitalité',end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||is(next,header)&&lootHeading.test(next.textContent);
      if(end)return formatted?{label,last,rows,none:false}:undefined;
    }
  }
  function archiveExplicitRows(label,first,title,extended=false){
    const priorLine=line(label.previousSibling)||extended&&label.previousSibling?.nodeType===3&&/^\s*$/.test(label.previousSibling.data)&&line(label.previousSibling.previousSibling);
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
      const raw=textOf(parts),clean=raw.replace(/^:\s*/,'').replace(/^(?:[\*–—×-]\s*|x\s+)/i,'').replace(/^(?:[×*]\s*|x\s+)/i,prefix=>extended?'':prefix).trim();
      if(!clean)return null;
      if(/^\/(?:\s*\.)?$/.test(clean))return {none:true};
      const note=/^(?:\/?\s*\(?n['’]utilise pas de dé\)?\.?|compétences? débloquées?\s*:\s*(?:\.{2,}|…)|grand instrument à corde\s*\(\d{1,2} partitions?\)\s*;?)$/i.test(clean);
      const roll=extended&&/^utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(clean);
      const seal=extended&&/^Sceau (?:de l['’]aventurier|de (?:vitalité|vitesse|dégâts)(?: niveau [IVX]+)?)\s*\([+\d,v %/-]+\)\s*(?:\[Imblocable\]|\(activé\))?\s*$/iu.test(clean);
      const slash=extended&&/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–— /-]{0,88}\s*:\s*\S.{1,1500}$/u.test(clean)&&clean.includes('/')?legacyTextEntry(clean.replace(/^(.*?)\s*:\s*/u,(_,h)=>h.replace(/\//g,'–')+' : ')):null;
      const eau=extended&&/^Eau de Jouvence\s*\+\d{1,3}% de vitalité\/tour\s*\[Imblocable\]\s*\(\d{1,8}\)$/i.test(clean);
      const speedSkill=extended&&/^Vitesse\s*:\s*(?:Peut (?:attaquer|lancer|taper)|Attaque|Tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(clean);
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
            // A historical strike without a native explicit state is ambiguous.
            const {action,shield}=explicitPower(copy.classList);
            if(!action&&!shield)copy.dataset.fdcLegacyState='unknown';
          }
          rows.push({native:copy});return;
        }
        if(!inline(n)||n.closest('.blur,[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||chain.length>(extended?40:8)){invalid=true;return;}
        for(const c of n.childNodes)visit(c,chain.concat(n));
      }
      for(const n of ns)visit(n);flush();if(invalid||rows.length>60)return;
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
      if(extended&&is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!displayHidden(n)&&bareName(step(n))&&stat(step(step(n)))==='vitalité')return true;
      if(!n||bareName(n)&&stat(step(n))==='vitalité'||extended&&bareName(n)&&is(step(n),'i.icon[class]')&&stat(step(step(n)))==='vitalité'||boundary(n)||is(n,'div[align="center"]')&&simpleRule(n)&&versus(n.textContent)||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature,.titre')||is(n,header)&&lootHeading.test(n.textContent))return true;
      // Une enveloppe erronée d'italique peut commencer par un séparateur ou une fiche complète.
      if(is(n,extended?'i,em,span,s,strike,del':'i,em')&&!n.attributes.length&&n.querySelector(vital)&&n.querySelector(fast)&&n.querySelector('.dégâts')){
        let q=n;for(let i=0;i<8;i++){const c=Array.from(q.childNodes).find(v=>!line(v)&&!blank(v));if(!c)return false;if(boundary(c)||bareName(c)&&stat(step(c))==='vitalité'||extended&&is(c,'i.icon')&&bareName(step(c))&&stat(step(step(c)))==='vitalité'||extended&&bareName(c)&&is(step(c),'i.icon[class]')&&stat(step(step(c)))==='vitalité')return true;if(!is(c,extended?'i,em,span,s,strike,del':'i,em')||c.attributes.length)return false;q=c;}
      }
      return false;
    }
    let at=first,last=label,rows=[],proof=false;
    for(let i=0;i<60&&at;i++){
      if(is(at,header)&&trim(at.textContent)===title){proof=true;at=step(at);continue;}
      if(is(at,'dl.codebox.spoiler')){
        // Le spoiler demeure à sa place. Ne jamais analyser le contenu masqué.
        if(rows.length&&terminal(step(at)))break;
        return;
      }
      if(safeNative(at)){rows.push({native:at});last=at;proof=true;at=step(at);if(terminal(at))break;continue;}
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
      if(extended&&combatDetail(label)&&rows.at(-1)?.legacy&&/Deck d['’]invocation/i.test(rows.at(-1).li.textContent)&&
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
      if(wrapped||/^(?:\s*:\s*)?(?:\*|[-–—×]|x)\s+/i.test(raw)||r.some(v=>v.none||v.li?.dataset.fdcLegacyNote)||extended&&ns.some(n=>is(n,'i,em')&&!n.attributes.length||is(n,'span,s,strike,del')&&!n.attributes.length&&n.querySelector('i,em'))&&r.every(v=>v.li))proof=true;
      rows.push(...r);last=ns.at(-1);at=step(last);
      if(terminal(at))break;
      // A clearly marked separate legacy note after an already bounded wrapper is not a new effect.
      if(wrapped&&is(at,'font[color]')&&!at.querySelector('br,li')&&!/^\s*[-–—*×x]\s+/i.test(at.textContent))break;
      if(!at)break;
    }
    if(!proof||!rows.length||rows.length>60||!last||rows.some(r=>r.none)&&rows.length!==1)return;
    if(rows[0].none)return {label,last,none:true};
    // Une suite de puces natives est lue plus bas, sans la limite de 60
    // lignes des archives. Ne pas cloner leurs liens et événements en cas de mélange.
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
      const parts=[];for(let n=cursor;n&&!line(n)&&!validSpoiler(n);n=n.nextSibling){if(!inline(n)||parts.length>=40)return;parts.push(n);}
      if(!parts.length)return;
      const raw=parts.map(n=>n.textContent).join('').trim(),following=step(parts.at(-1)),hasSpoiler=validSpoiler(following);
      // A real label or bullet is mandatory; do not capture narrative adjacent to a spoiler.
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
  // La classe bloquée porte parfois, à elle seule, une invocation complète.
  // Sans prose préalable ce n'est pas une nouvelle fiche autonome. Conserver
  // la puce entière, son état et ses chiffres sans ajouter de vitesse au camp.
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
  // Une mention barrée en fin de pouvoir conserve son identité et ses PV.
  // Elle ne doit contenir ni champ supplémentaire ni deuxième personnage.
  function crossedZero(item,hp){
    const bar=hp.parentElement,shell=bar?.parentElement,name=bar?.firstChild;
    return is(hp,vital)&&hp.attributes.length===1&&!hp.children.length&&hp.textContent.trim()==='0'&&
      is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&
      item.lastChild===shell&&line(shell.previousSibling)&&is(name,'strong.bestiaire-nom')&&name.attributes.length===1&&
      !name.children.length&&!!name.textContent.trim()&&name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&
      name.nextSibling.nextSibling===hp&&!step(hp)&&bar.children.length===2&&!displayHidden(hp);
  }
  function archivedAbilityEnd(n){
    return !n||boundary(n)||is(n,header)&&lootHeading.test(n.textContent)||
      bareName(n)&&stat(step(n))==='vitalité'||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature');
  }
  // Certaines archives répètent le libellé à chaque ligne. Ne reconnaître
  // qu'une suite décrite de bout en bout, y compris les lignes barrées.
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
  // Les étoiles introduisent une capacité, jamais un commentaire libre.
  // Une liste mal terminée reste entièrement native. La lecture se limite
  // aux nœuds de surface, sans lire les pouvoirs cachés dans les spoilers.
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
        // Sans effet publié, conserver le nom isolé comme texte sans état.
        if(!abilityText(desc,/^:$/)||!boundary(step(desc)))return;
        variant=true;
      }else if(abilityText(desc,/^:$/)){
        let next=desc.nextSibling;
        if(line(next)&&is(next.nextSibling,'img.emojione')&&/^[♠♥♦♣]$/u.test(next.nextSibling.alt)&&
           !displayHidden(next.nextSibling)&&abilityText(next.nextSibling.nextSibling,/^:$/)){
          const icon=next.nextSibling;
          parts.push(next,icon,icon.nextSibling);next=icon.nextSibling.nextSibling;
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
  // Un ancien effet peut précéder une fiche déjà barrée, ou une image
  // rémanente à une seule mesure. Ne jamais absorber cette seconde fiche.
  function endOfOldPowers(n){
    if(archivedAbilityEnd(n)||is(n,'[data-fdc]')&&originals.has(n))return true;
    if(is(n,'div.combat-vaincu')&&n.attributes.length===1)n=firstAfterBreaks(n);
    else if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
            !n.firstChild.attributes.length)n=firstAfterBreaks(n.firstChild);
    return is(n,'strong[class],span.bestiaire-nom')&&!stat(n)&&!n.children.length&&
      !!n.textContent.trim()&&!displayHidden(n)&&stat(step(n))==='vitalité';
  }
  // Ces indications n'existent que juste après un intitulé de capacités.
  // Une mention de vitesse dans un effet ne fournit jamais une statistique.
  function oldPowerNote(label,first){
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
  // Les anciennes puces utilisent une étoile ou une croix, puis un titre en
  // italique et une description. Toute la série doit être reconnue. Conserver
  // les nœuds du forum, notamment les images de lames et les volets repliables.
  const oldEquipment=/^(?:\([\p{L}0-9 ’'-]{1,72}\)|\[panoplie\])\s*:/iu;
  function markedOldPowers(label,first){
    const bullet=n=>(abilityText(n,/^:?\s*[×*]$/u)||abilityText(n,/^:?\s*x$/u)&&
      plainEmphasis(n.nextSibling)&&abilityText(n.nextSibling.nextSibling,oldEquipment))&&!rawProtected?.has(n);
    const text=nodes=>nodes.map(n=>n.textContent).join('').trim();
    const crossed=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
      is(n.firstChild,strike)&&!n.firstChild.attributes.length;
    const suit=n=>is(n,'img.emojione')&&n.classList.length===1&&/^[♠♥♦♣]$/u.test(n.alt)&&
      Array.from(n.attributes).every(a=>/^(?:class|title|width|height|src|alt|loading)$/.test(a.name))&&
      /^https:\/\//i.test(n.getAttribute('src')||'');
    function simple(n){
      if(n.nodeType===3)return !n.data.includes('\n')&&!rawProtected?.has(n);
      if(rawProtected?.has(n))return false;
      if(suit(n))return true;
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
    // Une série de tours ou des pertes parallèles appartiennent à la ligne
    // annoncée. Aucune autre phrase ne rejoint l’effet par simple proximité.
    function continuation(parts,patterns){
      for(const pattern of patterns){
        const br=parts.at(-1).nextSibling;
        if(!line(br)||br.attributes.length)return false;
        const lineParts=run(br.nextSibling);
        if(!lineParts||!pattern.test(text(lineParts)))return false;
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
      // Une puce HTML peut avoir conservé son étoile de liste.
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
        }else if(!continuation(parts,[/^-?\s*:\s*\S.+$/u])||!parts.some(suit))return;
        if(abilityText(step(parts.at(-1)),/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i)&&
           !continuation(parts,[/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i]))return;
      }else if(/^tour 1\s*:\s*invoque\b/i.test(body)&&/deck d['’]invocation/i.test(title.textContent)){
        if(!continuation(parts,[2,3,4].map(i=>new RegExp('^Tour '+i+' *: *invoque .+$','i')).concat(
          /^\d{1,2} [\p{L} -]{1,36} maximum en même temps\.(?: Les invocations disparaissent si l['’]Arlequin est K\.O\.\)?)?$/iu)))return;
      }else if(/enlèvent\s*:\s*$/i.test(body)){
        if(!continuation(parts,['vitalité','vitesse','dégâts'].map(k=>new RegExp('^- *[0-9]{1,8}/tour en '+k+' [(]max [0-9]{1,8}[)][.]$','i'))
          .concat(/^De plus les effets des potions .{1,140}\.$/i)))return;
      }
      // Garder le volet de partitions entier avec la ligne qui l'annonce.
      // Les balises [break] littérales restent visibles et ne donnent aucun état.
      const following=step(parts.at(-1)),heading=detailBlock(following);
      if(marked&&/\bpartitions?\b/i.test(body)&&heading&&/^partitions?\s*:?$/i.test(heading.textContent.trim())){
        parts.push(...range(parts.at(-1).nextSibling,following));
      }
      // Une valeur corrigée dans une partie de la phrase ne consomme pas
      // toute la capacité. N’appliquer « utilisé » qu’à l’effet barré entier.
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
    // Sans puce, exiger la borne d’une fiche barrée ou le nom d’un
    // équipement et une seconde capacité. Une phrase isolée reste intacte.
    if(!marked&&!is(cursor,'span,div.combat-vaincu')&&!(source&&rows.length>=2))return;
    if(rows.length&&endOfOldPowers(cursor))return {label,last,rows};
  }
  // Ces variantes sont lues après un triplet valide en combat uniquement.
  // Un fragment de capacités ne constitue jamais une preuve de combat.
  function exposedContent(container,selector){
    return Array.from(container.querySelectorAll(selector)).filter(n=>!n.closest(reservedZones));
  }
  function combatDetail(label){
    const root=label.closest('.postbody');
    return archiveContext(root,true)&&active(label)&&!concealed(label,root)&&newFormatAllowed(label)&&
      !label.children.length&&label.attributes.length===1;
  }
  // Un même libellé peut introduire plusieurs listes ou puces natives. Seules les suites
  // contiguës rejoignent la carte. Ni une note, ni un spoiler ne sont franchis.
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
        // Un doublon n'est absorbé qu'avec la puce native qui le suit.
        const duplicate=same(cursor)&&combatDetail(cursor);
        const next=duplicate?step(cursor):cursor;
        if(!plain(next)&&!native(next))break;
        if(duplicate)repeated=true;
        following.push(next);
        cursor=step(next);
      }
    }
    // Une ligne laissée à part reste visible et son statut n'est jamais modifié.
    if(same(cursor)&&!displayHidden(cursor))cursor=step(cursor);
    for(let i=0;i<8&&is(cursor,'dl.codebox.spoiler');i++)cursor=step(cursor);
    const partial=cursor?.nodeType===1&&!displayHidden(cursor)&&(is(cursor,liSelector)||
      is(cursor,'ul,ol')&&Array.from(cursor.children).some(n=>is(n,liSelector)&&!displayHidden(n)));
    return following.length?{following,last:following.at(-1),partial,repeated}:{partial};
  }
  // Un effet peut citer trois montants « (PV | vitesse | dégâts) ». Les
  // accepter uniquement dans la même puce, sans autre statistique libre.
  function wrappedAmounts(list){
    const amounts=exposedContent(list,'.vitalité,.vitesse,.dégâts');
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
    // Une mise en forme BBCode peut envelopper les éléments de liste.
    // Les sous-listes et les citations n'établissent jamais une capacité.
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
    }else if([vital,fast,'strong.dégâts,span.dégâts'].every(q=>exposedContent(first,q).some(v=>/\d/.test(v.textContent))))return;
    const continuation=combat&&!none&&title!=='bonus'?adjacentAbilities(label,first):{};
    return {label,last:first,none,list:first,ambiguousHeading,...continuation};
  }
  // Dans certaines archives, la même boîte contient le titre et sa liste.
  // Une rubrique « Capture » ou « Malus » finale peut suivre, sans devenir une capacité.
  function wrappedAbilities(box,prior){
    const heading=box.firstElementChild,root=box.closest('.postbody');
    if(!is(heading,header)||!/^capacités? spéciales?$/.test(trim(heading.textContent))||
       !combatDetail(heading)||!visibleMarker(heading,root))return {last:prior,none:true};
    const partial={last:prior,none:true,partial:true};
    const list=step(heading);
    if(!is(list,'ul,ol')||list.attributes.length||unsafe([box])||
       !range(box.firstChild,heading).every(n=>n===heading||line(n)||blank(n)))return partial;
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
  function abilities(label,prior,combat=false){
    if(combat&&is(label,'div.sans_br')&&label.attributes.length===1)return wrappedAbilities(label,prior);
    // Des invocations de tournoi enchaînent directement dégâts et capacités.
    if(is(label,header)&&/^butins?\s*[?:]?$/i.test(label.textContent.trim()))return {last:prior,none:true};
    const direct=(is(label,liSelector)||legacyPlainItem(label))&&range(prior,label).some(line);
    if(!direct&&!is(label,header)){
      if(untitledList(label)){
        const title=label.ownerDocument.createElement('span');
        title.className='bestiaire-champ';title.textContent='Capacités spéciales';
        return {label:title,last:label,list:label};
      }
      // Une liste de bonus sans titre suit parfois les dégâts. N'accepter
      // que des effets « intitulé : description » après un gain par tour.
      if(is(label,'ul')&&!label.attributes.length&&label.children.length&&
         Array.from(label.childNodes).every(n=>blank(n)||line(n)||(is(n,'li')&&
           simpleTitle(n.firstChild)&&description(n.firstChild.nextSibling)))&&
         !label.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')){
        return {last:label,list:label,implicit:true};
      }
      if(is(label,'ul,ol,li')||stat(label))return;
      return {last:prior,none:true};
    }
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
    if(!direct&&first?.nodeType===3&&/^\s*:\s*À chaque tour, une capacité différente s'active dans l'ordre suivant\s*:\s*$/i.test(first.data)&&
       is(step(first),liSelector)){preface=first;first=step(first)}
    let duplicates=0;
    while(!direct&&is(first,header)&&trim(first.textContent)===title&&!first.children.length&&
          first.attributes.length===1&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)||is(n,header))){
      duplicates++;first=step(first);
    }
    if(duplicates&&(!first||!is(first,'ul,ol,li')&&!marker(first.textContent)))return;
    if(duplicates)duplicateLabels.set(label,duplicates);
    // Une rubrique vide se termine devant une fiche complète, même après
    // avoir dégagé les renforts d'une puce. Le nom et les PV seuls ne suffisent pas.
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
       (!first.nextSibling||line(first.nextSibling))&&combatDetail(label)){
      const val=first.data.trim().replace(/^:\s*/,'');
      const next=step(first);
      if((val==='.'||val==='/['||val==='/.')&&(!next||boundary(next)||is(next,'.clear')||bareName(next)&&stat(step(next))==='vitalité'))
        return {last:first,none:true};
      if(/^Utilise le dé Thérianthrope[.]?$/i.test(val)&&is(next,header)&&
         !next.children.length&&trim(next.textContent)==='spécialisation'&&active(next)){
        const t=next.nextSibling;
        if(t?.nodeType===3&&/^\s*:\s*Maîtrise parfaite\s*:\s*\S/i.test(t.data)&&line(t.nextSibling))
          return {label,last:t,rows:[{text:val,note:true},{parts:[next.cloneNode(true),t.cloneNode(true)],unknown:true}],none:false};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&next?.nodeType===3&&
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
    // Certaines fiches indiquent Ralliement seul, sans liste ni état HTML.
    // Lire uniquement ce mot isolé ; une barre complète vaut « imblocable utilisée ».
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
    const written=archiveTextRows(label,first,title);
    if(written)return written;
    const old=oldList(label,first,title);
    if(old){
      if(combat&&title!=='bonus'&&old.rows&&!old.list&&!old.rows.some(r=>r.source))
        return {...old,...adjacentAbilities(label,old.last,true)};
      return old;
    }
    // Les croix et les équipements peuvent porter un état explicite entre
    // accolades. Lire la portée du texte barré avant d’aplatir ces lignes.
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       (abilityText(first,/^:?\s*×$/u)||plainEmphasis(first)&&abilityText(first.nextSibling,oldEquipment))&&combatDetail(label)){
      const equipped=markedOldPowers(label,first);
      if(equipped)return equipped;
    }
    const mixed=archiveMixedRows(label,first,title);
    if(mixed)return mixed;
    const explicitArchive=archiveExplicitRows(label,first,title);
    if(explicitArchive)return explicitArchive;
    const extendedArchive=archiveExplicitRows(label,first,title,true);
    if(extendedArchive)return extendedArchive;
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
    // Une ancienne liste de texte ou de balises invalides reste à sa place, titre compris.
    // On ne redessine alors que les trois valeurs vérifiées.
    if((first?.nodeType===3 && first.data.trim() && !marker(first.data))||
       (is(first,'i,em')&&/^\s*[-–—]\s*\S/.test(first.textContent)&&!first.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation')))
      return {last:prior,none:true,partial:true};
  }
  function legacyAbilityStart(n){
    // No reinterpretation of the state: retain old prose, stars and explicit used crosses.
    const crossedItem=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&n.firstChild.children.length===1&&is(n.firstChild.firstElementChild,liSelector)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,ul,ol')&&!unsafe([n]);
    return crossedItem||n?.nodeType===3&&(/^\s*\*\s*$/.test(n.data)||/^\s*:\s*\S/.test(n.data))||
      is(n,'em,i')&&!n.attributes.length&&oldDescription(n,n.nextSibling)||
      is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,li,ul,ol')&&
      !!n.firstChild.querySelector('i,em');
  }
  // La barre rouverte après le dernier pouvoir peut contenir une seule
  // puce. La remettre sur son texte, sans la qualifier d'utilisée.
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
  // Deux rubriques entières après des statistiques barrées. Les puces
  // intermédiaires portent leur propre classe. Aucun état n'est déduit
  // du retrait du combattant ou des deux phrases sans balisage.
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
  // La lecture d'une suite ne commence qu'après la création d'une carte.
  // Une rubrique libre, une citation ou une autre statistique coupe la suite.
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
  // Une liste de frappes explique une seule action. Ni les variantes ni
  // leur délai de recharge ne sont des capacités autonomes.
  function actionDetails(item,detail){
    if(!is(detail,'ul')||detail.attributes.length||detail.children.length<2||detail.children.length>12||
       !is(item,'.imblocable')||!/^action de boss\s*:\s*$/i.test(item.textContent.trim())||
       !is(step(detail),'.combat-séparation')||!resumedEnd(step(detail))||!readableChildren(detail))return false;
    return Array.from(detail.childNodes).every(n=>neutralBreak(n)||
      is(n,'li')&&!n.attributes.length&&/^frappe\s+/i.test(n.textContent.trim())&&
      Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,span,strike,s,del,u')&&!el.attributes.length));
  }
  // Une italique ouverte dans le dernier effet peut envelopper les puces
  // suivantes, la séparation et tout le camp adverse. Seul le préfixe de
  // puces explicites est rattaché à la liste déjà reconnue.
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
  // Les balises barrées non fermées s'arrêtent à la puce suivante. Lire le
  // libellé original dans la sauvegarde, sans confondre « / » et titre nu.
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
    // Le butin inclus en fin de puce reste à la charge du lecteur de butin.
    const [label,text]=rest;
    return rest.length===2&&line(bar.nextSibling)&&is(label,header)&&label.attributes.length===1&&!label.children.length&&
      lootHeading.test(label.textContent)&&abilityText(text,/^:\s*[x×]?\d{1,5}\s+\S/);
  }
  function resumeRetired(card,state,first){
    if(!card.dataset.empty)return;
    // Une barre vide suivie d’une puce barrée « Inutilisable » peut aussi
    // précéder les pouvoirs d'un combattant encore en jeu.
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
  // Une puce sans signe égal peut annoncer une invocation. Exiger que la
  // description, le titre du spoiler et la carte désignent le même nom.
  function orphanSummon(root,item,desc){
    const match=/^\s*:\s*Invoque automatiquement une? ([\p{L} ’'-]{2,80}) au début du combat\.?\s*$/iu.exec(desc.data);
    const book=step(desc),heading=detailBlock(book);
    const name=heading&&/^Stats (?:du |de l['’]|de la )(.+?)\s*:?$/i.exec(heading.textContent.trim());
    if(!match||!name||key(name[1])!==key(match[1])||!range(desc,book).slice(1,-1).every(neutralBreak))return;
    const tail=range(book.nextSibling,item.lastChild),embedded=step(book),next=step(item);
    const matches=n=>is(n,'[data-fdc]')&&originals.has(n)&&n.dataset.personnage===key(match[1])&&
      is(n.querySelector('.fdc-head > strong'),'.invocation');
    if(!embedded)return matches(next);
    // Une rubrique « Malus » appartient au message et reste autonome.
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
    // Lors de la restauration, la carte imbriquée aura déjà rendu ses nœuds.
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
    if(/^class["']capacité_spéciale["']$/i.test(attr.name)&&!attr.value){
      if(!orphanSummon(root,item,item.firstChild.nextSibling))return;
    }else{
      // Des guillemets hétérogènes ne déterminent aucun état.
      const turn=is(next,'a.mentiontag')?next.nextSibling:next;
      if(attr.name!=='class'||!/^«\s+capacité_spéciale"$/i.test(attr.value)||item.childNodes.length!==2||
         !nativeContinuation(item,true)||!resumedEnd(next)&&
          !(line(item.nextSibling)&&abilityText(turn,/^[\p{L} ’'&-]{1,100} attaque en premier\.$/iu)&&!step(turn)))return;
    }
    originals.get(card).nodes.push(...nodes);
    for(const n of nodes)n.remove();
    decorate(item,'data-fdc-legacy-state','unknown');
    list.append(item);
    return true;
  }
  // Seul le rendu d'un triplet déjà validé peut faire lire une suite détachée.
  // Une liste de détails imbriquée ne contribue jamais à la preuve de combat.
  function nativeContinuation(item,malformed=false){
    if(!malformed&&!is(item,liSelector)||item.attributes.length!==1||!item.textContent.trim()||
       displayHidden(item)||unsafe([item])||item.matches(reservedZones))return false;
    // Un spoiler de partitions peut accompagner la puce. Le conserver entier,
    // sans exploiter ses valeurs, ses listes intérieures ou ses états.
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
  function nestedAbilityRows(card,list){
    const parent=list.lastElementChild,sub=parent?.lastElementChild;
    if(!is(parent,liSelector)||parent.attributes.length!==1||!is(sub,'ul')||
       !line(sub.previousSibling)||step(sub)||!oldDescription(parent.firstChild,parent.firstChild.nextSibling)||
       parent.children.length!==3||!continuationList(sub))return;
    const rows=Array.from(sub.children).filter(n=>is(n,liSelector));
    if(rows.length<2)return;
    for(const item of rows)nestedAbilities.set(item,card);
  }
  // Ne jamais franchir un spoiler narratif. Le titre d'une précision du forum
  // doit reprendre un terme du dernier pouvoir et introduire une liste entière.
  function detailBlock(spoiler){
    if(!is(spoiler,'dl.codebox.spoiler')||spoiler.classList.length!==2||spoiler.attributes.length!==1||
       displayHidden(spoiler)||unsafe([spoiler])||spoiler.children.length!==2)return false;
    const title=spoiler.firstElementChild,body=spoiler.lastElementChild;
    if(!is(title,'dt.spoiler_title')||displayHidden(title)||!is(body,'dd')||body.children.length!==1||
       !is(body.firstElementChild,'div.spoiler_content')||!readableChildren(title)||
       spoiler.querySelector('blockquote,q,pre,code,li,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation'))return false;
    return title;
  }
  function abilityDetail(spoiler,previous,next){
    const title=detailBlock(spoiler);
    if(!title||!is(previous,liSelector)||!is(previous.firstElementChild,'em,i')||
       !continuationList(next)||!continuationList(step(next)))return false;
    const words=n=>trim(n.textContent).match(/\p{L}{4,}/gu)||[];
    const name=words(previous.firstElementChild);
    return words(title).some(w=>name.includes(w)&&!/^(?:avec|pour|dans|cette|tous|tour|effet|bonus|malus|attaque|combat|capacité|spéciale)$/.test(w));
  }
  // Un « / » contredit parfois les puces explicitement classées de la ligne
  // suivante. Ne pas étendre cette exception à « Aucune » ou à un texte libre.
  const abilityHeading=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
    /^capacités? spéciales?$/.test(trim(n.textContent));
  const abilityText=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
  function detachedHeading(card,root,state){
    const last=state.nodes.at(-1),prior=state.nodes.at(-2);
    let next=step(card),annotation;
    if(abilityHeading(prior)){
      if(abilityText(last,/^:?\s*\/$/))return {caption:prior};
      if(!abilityText(last,/^:$/)||next)return;
      // Des italiques non fermées entourent parfois le titre et les stats.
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
  function abilityBreak(node){
    if(abilityText(node,/^(?:<|\(malus de terrain réduit à [-−]\d{1,3}%\))$/i)||
       is(node,'font[color]')&&node.attributes.length===1&&!node.children.length&&/^\(volée?\)$/i.test(node.textContent.trim()))
      return {annotation:[node],after:node};
    // Une classe privée du signe « = » ne détermine aucun état.
    if(is(node,'li')&&node.attributes.length===1&&/^class["']capacité_spéciale["']$/i.test(node.attributes[0].name)&&
       !node.attributes[0].value&&oldDescription(node.firstChild,node.firstChild?.nextSibling)&&nativeContinuation(node,true))
      return {orphan:node,after:node};
  }
  function abilityRun(first){
    const result=[],accept=is(first,'ul')?continuationList:nativeContinuation;
    for(let n=first;result.length<100&&accept(n);n=step(n))result.push(n);
    return result;
  }
  // Une italique rouverte après des puces nues peut contenir un autre
  // combattant. N'en détacher que le préfixe de puces consécutives.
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
    // Le retour au forum remet les mêmes nœuds, espaces et séparateurs.
    // Une suite située dans le parent a besoin de son propre repère.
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
  // En f332, une série peut alterner puces nues et précisions repliables.
  // Garder les précisions intactes, sans analyser les textes qu'elles masquent.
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
    // Un dernier pouvoir peut annoncer les seuls PV de l'invocation qui suit.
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
  // Une puce barrée peut précéder plusieurs effets volés notés avec des
  // tirets. Leur cible doit être l'adversaire qui suit le séparateur.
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
      // La barre du juge suffit. Ne pas déduire une utilisation ou un vol.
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
  // La fermeture d'un div peut laisser la fin de la liste à côté de la
  // fiche. Ne franchir que ce parent et vérifier les deux bornes de la suite.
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
  // Le juge peut barrer la valeur ou la ligne entière. Forumactif ajoute
  // parfois un span autour de la barre. Ne jamais en sortir un autre effet.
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
      if(text!=='aura'&&!(text==='aura solaire'&&newFormatAllowed(caption)))return;
      if(crossed.children.length!==2||crossed.firstChild!==caption||crossed.lastChild!==val||step(caption)!==val)return;
      if(!wrapper&&(colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.nextSibling!==val))return;
    }
    if((valueOnly||!wrapper)&&(val.children.length||integer(val.textContent)===null||
        end.nextSibling&&!line(end.nextSibling)&&!blank(end.nextSibling)))return;
    return {kind:'aura',crossed,wrapper,val,label:caption,end,after:[]};
  }
  // La copie à destination de l'arbitre borne la fiche. Son contenu peut
  // provenir d'un autre personnage et ne sert jamais de source de valeurs.
  function profileCode(n){
    return is(n,'dl.codebox')&&n.className==='codebox'&&n.attributes.length===1&&!displayHidden(n)&&
      is(n.firstElementChild,'dt')&&is(n.lastElementChild,'dd.code');
  }
  // Avancer d'une ligne sans franchir de texte, de balise BBCode brute
  // ou de saut de ligne portant un attribut.
  function profileNext(node){
    let n=node.nextSibling;
    if(!line(n))return;
    while(line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim())n=n.nextSibling;
    return n;
  }
  // Une liste de tirets placée dans une seule italique. Valider toutes les
  // lignes avant d'extraire les titres et les valeurs colorées d'origine.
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
    // Un dé est une précision. La capacité nommée qui suit conserve son
    // texte et, en l'absence de marqueur explicite, reste sans pictogramme.
    if(/^Peut utiliser le dé\s*[-–—]\s*[\p{L} ’'-]{1,60}\.(?: Peut également [^:\n\[\]]{1,150}\.)?$/iu.test(text)&&
       next?.nodeType===3&&!rawProtected?.has(next)&&profileCode(profileNext(next))){
      const entry=legacyTextEntry(next.data);
      if(entry&&!entry.note)return {label,last:next,rows:[{text,note:true},entry]};
    }
    // Une seconde rubrique annonce le livre de partitions. Laisser le
    // spoiler entier à sa place et ne lire aucun effet dans son contenu.
    if(!abilityHeading(next)||!combatDetail(next)||!visibleMarker(next,root))return;
    const note=next.nextSibling;
    if(!abilityText(note,/^:\s*Grand instrument à cordes?\s*\(\d{1,2} partitions?\)\s*;?$/i))return;
    const book=profileNext(note),heading=detailBlock(book),entry=legacyTextEntry(text);
    if(entry&&!entry.note&&heading&&/^partitions?$/.test(trim(heading.textContent))&&profileCode(profileNext(book)))
      return {label,last:note,rows:[entry,{text:note.data.trim().replace(/^:\s*/,''),note:true}]};
  }

  // Ne pas faire sortir une nouvelle fiche ou un extrait caché de la puce.
  // Après le bloc de code, seul le relevé d'équipement ordinaire est attendu.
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
  // La dernière puce peut avoir absorbé une invocation, le code à copier
  // et l'équipement. Ne la scinder qu'après une description, deux retours
  // et un triplet numérique complet. La copie et la suite restent hors HUD.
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
  function parse(hp,root,hunt,fiche=false,round=false){
    if(stat(hp)!=='vitalité'||hp.closest(excluded))return;
    if(concealed(hp,root))return;
    const head=heading(hp,root,hunt)||(round&&roundHead(hp,root));
    if(!head||!visibleMarker(head.name,root)||siegeEngine(head.name.textContent))return;
    if(head.role&&!visibleMarker(head.role,root))return;
    const health=readField(hp,null,'vitalité',fiche);
    if(head.out&&health.after.length&&conditionalDefeat(health.after,root)){
      head.out=false;
      head.retired=!!head.crossed;
    }
    if(!fiche&&attestedDefeat(hp,head.name,root)){head.out=true;head.retired=false;}
    // Un zéro suivi d’un modificateur reste actif sauf si la fiche entière
    // est barrée ou si le juge a écrit explicitement un état de défaite.
    if(head.crossed&&zeroEffect.test(effective(hp))){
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
      // Les en-têtes bestiaire-champ peuvent aussi porter le nom du suivant.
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
      // D’anciennes fiches utilisent la couleur des dégâts pour une autre action.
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
      if((!labels[kind]?.test(captionText)&&!(fiche&&kind==='aura'&&captionText==='aura solaire'))||fields.some(f=>f.kind===kind))return;
      let caption=label;
      if(label.nodeType===3){
        caption=hp.ownerDocument.createElement('span');
        caption.className='bestiaire-champ';caption.textContent=label.textContent.trim();
      }
      const f=readField(val,caption,kind,fiche);
      fields.push(f);prior=f.end;label=step(prior);
    }
    // Les libellés sont remplacés par des pictogrammes. Une valeur masquée
    // ou un libellé illisible doit conserver sa présentation d'origine.
    if(fields.some(f=>!active(f.val)||f.label?.nodeType===1&&!visibleMarker(f.label,root)))return;
    const core=fields.filter(f=>f.kind==='vitesse'||f.kind==='dégâts'||f.kind==='absorption'&&!fields.some(x=>x.kind==='dégâts')||f.kind==='soin'&&!fields.some(x=>['dégâts','absorption'].includes(x.kind)));
    if(core.length!==2||core[0].kind!=='vitesse')return;
    let note=null;
    if(is(label,'i,em')&&!label.attributes.length&&!label.children.length&&
       /^\s*\([^()]{1,150}\)\s*$/.test(label.textContent)&&is(step(label),header)){
      note=prior=label;label=step(prior);
    }
    let tail=adjacent?{none:true,last:prior}:abilities(label,prior,!fiche);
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
    if(!tail&&!fiche)tail=actorDetails(root,label,prior,interstitial);
    if(round&&(!tail||tail.none&&is(label,'u')))tail=roundDetails(root,head,label,prior,interstitial)||tail;
    // Dans le répertoire, une liste trop mal structurée peut rester native sous
    // une fiche de statistiques valide. Ne jamais absorber la liste de force.
    if(!tail&&is(label,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(label.textContent))&&(fiche||legacyAbilityStart(step(label))))
      tail={last:prior,none:true,partial:true};
    if(!tail||tail.label?.nodeType===1&&!visibleMarker(tail.label,root))return;
    if([...fields.map(f=>f.label),tail.label].some(n=>n?.querySelector?.('a,img,svg,i.icon,button')))return;
    if(tail.implicit){
      if(![health,...fields].some(f=>f.after.some(n=>is(n,'span.récompense'))))return;
      tail.label=hp.ownerDocument.createElement('span');
      tail.label.className='bestiaire-champ';tail.label.textContent='Bonus';
    }
    if(!fiche&&key(head.name.textContent)==='vynotyx primaire'&&tail.rows&&
       exactTurn(root,'vynotyx',true)){
      // A recovered historical line has no native state unless the text explicitly says so.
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
      // Ne sortir du texte barré que si les deux enveloppes contiennent une
      // seule fiche entière. Un autre texte ou une autre fiche reste intact.
      const content=new Set(nodes),outer=head.crossed.parentElement;
      const rest=Array.from(head.crossed.childNodes).filter(n=>!content.has(n)&&!line(n)&&!blank(n));
      if(rest.length){
        // Les decks d'une fiche barrée sont parfois placés après les capacités.
        // Déplacer uniquement les spoilers entiers qui suivent la dernière ligne.
        if(!rest.every(n=>is(n,'dl.codebox.spoiler')&&(tail.last.compareDocumentPosition(n)&4)&&
          !n.querySelector('form,script,style,[data-fdc]')))return;
        head.trailingSpoilers=rest;
      }
      head.parents.push(outer,head.crossed);
      nodes=[outer];
      // Les statistiques seules sont barrées, la liste reste hors de la barre.
      const next=step(outer);
      if(tail.none&&!tail.partial&&untitledList(next)){
        nodes=range(outer,next);
        tail=abilities(next,outer,!fiche);
      }
    }
    return {...head,...tail,health,fields,nodes,note,interstitial,legacyMirage};
  }

  // Variantes conservées à la suite d'un triplet confirmé. Le libellé,
  // les descriptions et les spoilers restent des nœuds du message.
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
  // Les éléments d'origine sont déplacés, sans recopier leurs attributs ou leur contenu.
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
  // Les pictos existent sur le forum. Garder les mêmes nœuds, leur ordre et leurs titres.
  function insignia(start){
    let first=start,n=start.previousSibling;
    while(n){
      if(is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!n.closest(excluded))first=n;
      else if(n.nodeType!==3||n.data.trim())break;
      n=n.previousSibling;
    }
    return first===start?[]:range(first,start.previousSibling);
  }
  // Isoler le commentaire du nombre sans interpréter le récit d'un joueur.
  // Une ancienne valeur barrée peut précéder la valeur courante. Un bonus
  // court (+20 %, -3/t) reste à sa place. Ne jamais couper une balise.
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
  // Certains hébergeurs ont supprimé l'avatar du tournoi. Ne remplacer
  // que les images cassées et les trois vignettes de remplacement vérifiées.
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
      // Garder le lien du juge, y compris ses écouteurs. Le nom seul
      // devient cliquable, sans y inclure les insignes ajoutés par le HUD.
      original.className=linked?'fdc-name-link':'';
      original.removeAttribute('data-fdc-fallback');
      if(linked)media.append(...label);
      else original.hidden=true;
    }
    function fallback(){
      stop();
      // Ne pas modifier le src ou les attributs natifs, même temporairement.
      // La restauration du centre ou du lien reprend exactement cette image.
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
  function build(card){
    const {name,out,nodes,health,fields,label,none,list,loose,parents}=card;
    const doc=name.ownerDocument,id=card.archiveKey||key(name.textContent);
    const kind=card.ownership?'compagnon':card.role?.textContent.trim()||(['pnj','invocation'].find(c=>name.classList.contains(c)));
    const resolution=card.noPortrait||card.auxiliary&&!card.healthOnly?{profile:null}:scopedPortrait(card);
    const candidate=resolution.profile;
    // Seul le lecteur des anciens duels établit les camps et vérifie les
    // deux identités dans le titre. Écarter ici les alias et noms approchés.
    const side=card.archiveSide;
    const playerAllowed=!kind&&(!side||/^[ée]quipe [ab]$/i.test(side.textContent)&&presets.get(id)?.category==='joueur');
    const profile=!playerAllowed&&candidate?.category==='joueur'?null:candidate;
    const icons=insignia(nodes[0]);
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
        // Réutiliser la barre de l'aura épuisée sur le nombre, sans barrer le combattant.
        saved.push([f.crossed,Array.from(f.crossed.childNodes)]);
        if(f.wrapper)saved.push([f.wrapper,[f.crossed]]);
        f.crossed.replaceChildren(...children);
        v.append(f.crossed);
        if(auraType){const note=doc.createElement('span');note.className='fdc-note fdc-caption';note.textContent=' '+auraType[0][0].toUpperCase()+auraType[0].slice(1).toLowerCase();v.append(note);wrap.dataset.annotated='1';}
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
      if(card.retired)wrap.dataset.retired='1';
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
        name.style.color=card.colored.getAttribute('color');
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
      if(card.ownership){
        const owner=doc.createElement('span');owner.className='fdc-role';owner.append(card.ownership);row.append(owner);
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
          // L'aura protège les PV et suit toujours le cœur, même si elle est écrite après les dégâts.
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
      if(card.legacyMirage){
        const item=doc.createElement('span');item.append(...card.legacyMirage);sub.append(item);
      }
      if(sub.children.length)wrap.append(sub);
      if(card.note)wrap.append(card.note);
      if(card.interstitial?.length)wrap.append(...card.interstitial);
      if(none)wrap.dataset.empty='1';
      else{
        const ul=list||doc.createElement('ul');
        if(card.listWrapper){
          // Déplacer la liste d'origine pour garder les écouteurs Forumactif.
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
            else li.append(...entry.parts);
            return li;
          });
          ul.prepend(...items);
        }
        wrap.append(label);
        if(card.preface)wrap.append(card.preface);
        wrap.append(ul);
      }
      if(card.appendix)wrap.append(...card.appendix);
      if(card.trailingSpoilers)wrap.append(...card.trailingSpoilers);
      return wrap;
    }catch(e){undo(wrap);throw e}
  }
  // Les archives sont d'abord lues hors du message. Ne déplacer un lien
  // qu'une fois le groupe validé, sans chercher de correspondance par URL.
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
      // Le lien peut être un nœud de premier niveau ou le descendant d'un
      // ancien italique. Dans le second cas, restaurer aussi son entourage.
      const parent=link.parentNode;
      if(parent&&!parents.has(parent)){
        state.saved.unshift([parent,Array.from(parent.childNodes)]);
        parents.add(parent);
      }
      copy.replaceWith(link);
    }
    return card;
  }
  const official=/^vitesse(?: totale)? (?:de l'|d'|de |)équipe$/i;
  const plainTeam=/^(vitesse[^:\n]{1,80}\s*:\s*)(\d[\d \u00a0\u202f]*|auto)$/i;
  const named=/^(?:[Vv]itesse|VITESSE) (?:des? |du |de la |de l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u;
  const sideSpeed=/^vitesse(?: totale)? (?:du (?:joueur|groupe)|des (?:joueurs|ennemis|alliés|adversaires)|de la (?:gargoulue|meute)|(?:de l'|d')équipe(?: ennemie| adverse| alliée| des (?:joueurs|ennemis|alliés|adversaires)))$/i;
  const integer=s=>{
    if(!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(s.trim()))return null;
    const v=Number(s.replace(/\s+/g,''));
    return Number.isSafeInteger(v)?v:null;
  };
  function groupLabel(text,explicit,combat){
    const t=text.trim().replace(/\s*:\s*$/,'');
    if(!t||t.length>90)return false;
    if(explicit||official.test(trim(t)))return true;
    if(!combat)return false;
    if(named.test(t)||sideSpeed.test(trim(t))||/^vitesse tt de l'équipe$/i.test(trim(t))||
       /^[Vv]itesse de la team [A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u.test(t))return true;
    // « Vitesse des enquêteurs du dimanche » reste une ligne de camp
    // seulement si l'intitulé de ce camp se trouve aussi dans le titre.
    const lower=/^vitesse des ([\p{L}][\p{L}\d’' .-]{1,60})$/iu.exec(t);
    if(!lower)return false;
    const label=' '+key(lower[1])+' ';
    return Array.from(combat.querySelectorAll('[data-fdc-title]')).some(el=>
      ornaments.has(el)&&(' '+key(el.textContent).replace(/[\[\]():,;!?]+/g,' ')+' ').includes(label));
  }
  // Dans les titres collectifs « Les X contre les Y », X et Y ne sont
  // pas forcément des noms de combattants. Exiger deux valeurs du même type,
  // dans le bon ordre et chacun immédiatement suivi d'une fiche reconnue.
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
    // Dans ce format sans intitulé standard, seule une paire cohérente
    // fait preuve. Les deux valeurs sont chiffrées ou toutes deux « auto ».
    const automatic=key(value.textContent)==='auto';
    for(const [i,row] of rows.entries()){
      // À la seconde lecture, le premier bandeau peut déjà envelopper ses nœuds.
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
  function teamLine(value,root,combat){
    if(stat(value)!=='vitesse'||value.closest(strike)||!visibleMarker(value,root))return;
    const el=value.parentElement;
    if(!el)return;
    const explicit=el.matches('.vitesse-equipe')||value.matches('.vitesse-equipe');
    let nodes, split=false;
    const prefix=Array.from(el.childNodes).slice(0,Array.from(el.childNodes).indexOf(value));
    if(el!==root && el.matches('em,i,span,div,p,b,.vitesse-equipe') &&
        el.querySelectorAll(fast).length===1 && !el.querySelector('br,ul,ol,div,hr,img,.vitalité,.dégâts,code,blockquote') &&
        el.textContent.trim().endsWith(value.textContent.trim()) && !value.nextElementSibling &&
        groupLabel(prefix.map(n=>n.textContent).join(''),explicit,combat)){
      nodes=[el];
    }else{
      const label=step(value,'previousSibling');
      const heading=combat&&is(label,header)&&!label.children.length&&
        (groupLabel(label.textContent,false,combat)||
         /^[Vv]itesse (?:du|des) [\p{L}’' -]{2,45} de (?:la |l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}’' -]{1,35}$/u.test(label.textContent.trim())||
         /^vitesse des [\p{L}’'-]{2,36}$/iu.test(trim(label.textContent)));
      if(!heading){
        if(!label||!(is(label,'em,i,b,.vitesse-equipe')||label.nodeType===3))return;
        const marked=is(label,'.vitesse-equipe')||value.matches('.vitesse-equipe');
        if(!groupLabel(label.textContent,marked,combat)&&
           !(label.nodeType===3&&key(label.data).startsWith('vitesse des ')&&pairedTotals(value,combat)))return;
      }
      nodes=range(label,value);
      if(nodes.some(line))return;
      split=true;
    }
    if(!nodes.length||unsafe(nodes)||value.textContent.length>48)return;
    // Le nombre peut être visible alors que son intitulé est barré, masqué
    // ou cité. Vérifier les deux moitiés avant de déplacer le moindre nœud.
    const caption=split?nodes.slice(0,-1):prefix;
    if(caption.some(n=>n.nodeType===1&&(!visibleMarker(n,root)||is(n,strike)||n.querySelector(strike))))return;
    const note=split&&trim(nodes[0].textContent)==='vitesse du groupe'&&value.nextSibling;
    const suffix=note?.nodeType===3&&/^\s*\([+−-]\d+%?(?:\/t(?:our)?)?\)\s*$/i.test(note.data)&&
      line(note.nextSibling)&&integer(value.textContent)!==null?note:null;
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
  // Traversée en ordre de lecture, y compris les <em> emboîtés par Forumactif.
  // On ne franchit pas un bloc inconnu, même si d'autres fiches valides suivent.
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
  const versus=s=>/^(contre|versus|vs\.?)\s*:?$/i.test((s||'').trim());
  // Ne modifier ni les liens de mention, ni les autres titres du message.
  const ornaments=new WeakMap();
  function duelTitleNames(title){
    return key(title.textContent).replace(/^\[pnj\]\s*/i,'').split(/\s+contre\s+/i).map(s=>s.replace(/^@/,''));
  }
  // « Contre » existe aussi dans les titres de récit. Exiger les deux noms
  // publiés de part et d'autre lorsqu'il s'agit du seul indice.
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
  const active=n=>!n.closest(excluded)&&!displayHidden(n);
  const legacyRule='.bestiaire-séparation';
  const inlineRule=n=>is(n,'div[style],center[style]')&&
    /(?:^|;)\s*border-bottom\s*:\s*\d+(?:\.\d+)?px\s+solid\b/i.test(n.getAttribute('style'))&&versus(n.textContent);
  const simpleRule=n=>Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,center,div[align],div:not([class])')&&
    Array.from(el.attributes).every(a=>a.name==='align'||a.name==='style'));
  const opposition=n=>is(n,'div.titre2,div.combat-séparation,div.bestiaire-séparation')||inlineRule(n);
  const camps='div.titrerace,strong.equipe';
  const historical='div.titre2,div.combat-séparation,div.bestiaire-séparation,div[style],center[style]';
  // Traques en BBCode : le bloc doit posséder titre, deux camps et séparateur.
  // Un « versus » dans le récit ne doit jamais suffire à activer le HUD.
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
  // Le trait et la fiche ont déjà une marge. Ne jamais franchir du texte,
  // une illustration ou une balise porteuse d'une mise en forme de l'arbitre.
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
  // Ne décorer que les repères compris entre les fiches ou annonçant un camp.
  // Les titres de récit, les encarts de terrain et les traits du butin restent intacts.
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
  // Un tiret seul ne prouve rien. On exige une séparation de camps et,
  // soit les deux noms des fiches, soit une indication de tour ou de finale.
  // La validation du message exige ensuite des fiches de part et d'autre.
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
    // Certaines traques sont simplement intitulées « Nom et les créatures ».
    const parent=el.parentElement;
    if(cards.length<2||parent?.firstElementChild!==el||!parent.contains(cards[0])||
       !hasDivider(parent,'.combat-séparation')||el.textContent.length>180)return false;
    const name=key(cards[0].querySelector('.fdc-head > strong')?.textContent||'');
    return name.length>=4&&key(el.textContent).startsWith(name+' et ');
  }
  function decorateTitle(el,cards){
    if(!visibleMarker(el,el.closest('.postbody'))||el.querySelector('[data-fdc],[data-fdc-team],.titre'))return;
    if(!isCombatTitle(el.textContent)){
      // Le séparateur peut confirmer les deux fiches sans faire du premier
      // titre narratif l'en-tête du duel.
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
  // Une carte de Lame juste après une fiche ne met pas fin à son équipe.
  // Une bannière inconnue, y compris un « Contre » en image, reste une limite.
  function blade(n){
    return is(n,'img')&&!n.closest(excluded)&&!boundary(n)&&
      /^https:\/\/2img\.net\/r\/hpimg\d+\/pics\/\d+Lames?(?:Carreaux?|Coeurs?|Piques?|Trefles?)\.(?:jpe?g|png|gif|webp)$/i.test(n.getAttribute('src')||'');
  }
  const boundary=n=>is(n,'.combat-séparation,.bestiaire-séparation,[data-fdc-camp],[data-fdc-versus],hr,[data-fdc-team],.signature,.post-signature,.signature_div') ||
    (n?.nodeType===3&&originals.get(step(n,'previousSibling'))?.mirageEnd===n)||
    (is(n,'.titre2')&&versus(n.textContent))||inlineRule(n)||
    (is(n,'img')&&(versus(n.getAttribute('alt'))||versus(n.getAttribute('title')))) ||
    ((n?.nodeType===3||is(n,'em,b,i,strong,span'))&&versus(n.textContent)) ||
    (is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim()));
  // Un double ou une protection peut être décrit par son seul nom et ses PV.
  // N'accepter que des lignes isolées à la suite d'une vraie fiche, jusqu'à la
  // prochaine fiche ou à la fin du camp. Une vitesse isolée reste une erreur.
  const effect=n=>ornaments.get(n)?.attr==='data-fdc-effect'||
    (originals.has(n)&&n.dataset?.fdcEffect==='auxiliaire');
  function mirageAbility(li){
    const title=li.firstElementChild;
    return is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage'&&
      !displayHidden(title)&&!title.closest('.spoiler,.spoiler_content,blockquote,[data-fdc-ignore]');
  }
  function hasMirage(card){
    for(const li of card.querySelectorAll(liSelector)){
      if(li.parentElement?.parentElement===card&&is(li.parentElement,'ol,ul')&&mirageAbility(li))return true;
    }
    return false;
  }
  // Un double nommé appartient au combattant immédiatement précédent.
  // Une liste sous ses PV ne peut contenir que son propre effet Mirage.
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
    // Seule la ligne de soulignés validée entre l'image et le rival borne la vitesse.
    if(ruled)originals.get(copy).mirageEnd=sep;
  }
  function directNamedMirage(card){
    const name=step(card),colon=name?.nextSibling,hp=colon?.nextSibling;
    if(!is(name,'strong.invocation')||name.attributes.length!==1||!active(name)||!newFormatAllowed(name)||!hasMirage(card)||
       !line(name.previousSibling)||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(hp,vital)||hp.attributes.length!==1||hp.children.length||
       !active(hp)||!healthOnlyValue(hp.textContent))return false;
    const match=/^(?:mirage|image) d(?:e |')(.+)$/.exec(key(name.textContent));
    if(!match||match[1]!==card.dataset.personnage)return false;
    const crossed=name.children.length>0;
    if(crossed&&!(name.childNodes.length===1&&is(name.firstChild,'span')&&!name.firstChild.attributes.length&&
       name.firstChild.childNodes.length===1&&is(name.firstChild.firstChild,strike)&&!name.firstChild.firstChild.attributes.length&&
       !name.firstChild.firstChild.children.length&&/^0$/.test(hp.textContent.trim())))return false;
    let end=hp,out=ko(hp.textContent);
    const suffix=hp.nextSibling;
    if(suffix?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(suffix.data)&&/^0$/.test(hp.textContent.trim())&&line(suffix.nextSibling)){end=suffix;out=true;}
    if(!line(end.nextSibling))return false;
    const li=step(end);
    if(!is(li,liSelector)||!mirageAbility(li)||li.querySelector('ul,ol,li,blockquote,q,.quote,.spoiler,.spoiler_content,[hidden],[inert],.bestiaire-champ,.vitalité,.vitesse,.dégâts')||!line(li.nextSibling)&&li.nextSibling)return false;
    const sep=step(li),rival=step(sep),rule=sep?.nodeType===3&&/^_{8,}$/.test(sep.data.trim())&&is(rival,'[data-fdc]')&&originals.has(rival);
    const peer=is(sep,'[data-fdc]')&&originals.has(sep);
    if(sep&&!boundary(sep)&&!rule&&!peer)return false;
    const tail=abilities(li,end);if(!tail||tail.partial||tail.last!==li)return false;
    const nodes=range(name,li);if(!nodes.length||unsafe(nodes))return false;
    const copy=build({name,healthOnly:true,auxiliary:true,noPortrait:true,out:out||crossed,health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,...tail});
    if(rule)originals.get(copy).mirageEnd=sep;
    return true;
  }
  function archiveMirage(card){
    const root=card.closest('.postbody');
    const owner=card.dataset.personnage;
    const rule=owner==='dame ara'?'mirageAra':owner==='ehawee'?'mirageEhawee':null;
    const lune=owner==='lune'&&archiveContext(root,true)&&hasMirage(card);
    if(!lune&&(!rule||!exactTurn(root,rule,true))||!newFormatAllowed(card,true))return false;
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
    if(!is(name,'strong.bestiaire-nom,strong.invocation')||name.attributes.length!==1||name.children.length||
       !/^(?:Mirage(?: d['’]Ehawee)?|Image rémanente)$/i.test(name.textContent.trim())||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       !is(hp,vital)||hp.attributes.length!==1||hp.children.length||integer(hp.textContent)===null||
       crossed&&(bar.childNodes.length!==3||hp.textContent.trim()!=='0'))return false;
    // Les deux libellés historiques peuvent citer Ehawee, y compris dans
    // la ligne de description. L'adresse seule ne désigne pas le propriétaire.
    if(owner!=='ehawee'&&/^Mirage d['’]Ehawee$/i.test(name.textContent.trim()))return false;
    let last=crossed?n:hp,rows=null,next=step(last);
    if(!crossed&&/^Image rémanente$/i.test(name.textContent.trim())){
      if(owner!=='ehawee'||next?.nodeType!==3||!/^\s*\*\s*$/.test(next.data)||!is(next.nextSibling,'em')||next.nextSibling.attributes.length||
         trim(next.nextSibling.textContent)!=='mirage'||next.nextSibling.nextSibling?.nodeType!==3||
         !/^\s*:\s*Subit les dégâts à la place d['’]Ehawee\.\s*$/i.test(next.nextSibling.nextSibling.data))return false;
      last=next.nextSibling.nextSibling;rows=[{parts:range(next,last).map(v=>v.cloneNode(true)),unknown:true}];next=step(last);
    }
    if(next&&!boundary(next)&&!is(next,'[data-fdc]')&&!(is(next,'div[align="center"]')&&/^[-–—]{3,}$/.test(next.textContent.trim())&&!next.children.length))return false;
    const nodes=crossed?[n]:range(name,last);if(!nodes.length||unsafe(nodes))return false;
    const label=name.ownerDocument.createElement('span');label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed||hp.textContent.trim()==='0',health:{kind:'vitalité',val:hp,after:[]},fields:[],parents:crossed?[n,bar]:[],nodes,none:!rows,label,rows});
    return true;
  }
  function readProtections(card){
    if(!originals.has(card)||card.closest('[hidden],[inert],li,ul,ol,s,del,strike'))return;
    if(directNamedMirage(card))return;
    if(archiveMirage(card))return;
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
      // Le Mirage conserve sa vérification particulière et sa ligne d'effet.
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
        // Entre deux fiches, le libellé est libre. En bout de camp, conserver
        // les contrôles d'appartenance des images et des mirages.
        if(!between&&(hasMirage(card)||rows.some(row=>{
          const id=key(row.name.textContent);
          return id.startsWith('image de ')&&id.slice(9)!==card.dataset.personnage;
        })))return;
        for(const row of rows)build(row);
        return;
      }
    }
  }
  const siegeEngine=name=>/\b(?:engin|si[eè]ge|tr[ée]buchet|catapulte|baliste)s?\b/i.test(name);
  function healthOnlyValue(text){
    const t=text.trim();
    if(ko(t))return true;
    const wrapped=/^\{\s*([^{}]+?)\s*\}$|^\(\s*([^()]+?)\s*\)$/.exec(t);
    const value=(wrapped?(wrapped[1]||wrapped[2]):t).trim();
    const match=/^(\d+(?:[ \u00a0\u202f]\d{3})*)(?:\s*(pv|points? de vie|vies?)(?:\s+restantes?)?)?$/iu.exec(value);
    return !!match&&integer(match[1])!==null;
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
    // Les engins restent natifs. Les images/mirages appartiennent au lecteur de protections.
    const mirror=/^(?:mirage|image) d(?:e |')(.+)$/.exec(id);
    const owner=step(name,'previousSibling');
    const protection=fiche&&is(owner,'[data-fdc]')&&originals.has(owner)&&hasMirage(owner)&&
      (id==='image rémanente'||mirror&&mirror[1]===owner.dataset.personnage);
    if(siegeEngine(id)||
       (!protection&&/^(?:mirage|image)(?:$| d(?:e |'))/.test(id))||profile?.category==='joueur')return;
    if(!protection&&!is(name,'.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.invocation,.familier,.compagnon,.pnj,.animal')&&
       !['bestiaire','invocation','familier','compagnon','pnj'].includes(profile?.category))return;
    // La ligne seule doit être une vraie ligne. Au moindre libellé de vitesse/dégâts
    // orphelin, le contrôle d'intégrité habituel doit continuer à refuser le message.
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
    // Le prochain bloc doit être une limite attestée ou une autre fiche.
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
    if(!sibling&&!limit&&!teamAfter&&!mentions)return;
    const nodes=range(name,tail.last);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n!==hp&&
       (n.querySelector('.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')||
        Array.from(n.querySelectorAll(vital)).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v))))return;
    // Un PV en nombre de vies reste la valeur publiée ; aucun zéro de vitesse/dégâts n'est créé.
    return {name,healthOnly:true,auxiliary:true,noPortrait:!!totem,out:ko(hp.textContent),health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,...tail};
  }
  // Un butin identifié par le lecteur appartient à la fiche qui précède.
  const teamLoot=n=>isLoot(n);
  const inlineDivider=n=>is(n,'div[align="center"]')&&!n.children.length&&
    n.attributes.length===1&&/^\s*[-–—]{3,}\s*$/.test(n.textContent);
  const skip=n=>line(n)||blank(n)||separator(n)||effect(n)||legends.has(n)||teamLoot(n)||inlineDivider(n)||
    (is(n,'[data-fdc-sep]')&&originals.has(n))||
    (is(n,'img[data-fdc-lame]')&&ornaments.has(n))||
    (is(n,'div.clear')&&!n.children.length&&!n.textContent.trim());
  // Un bloc regroupant son bandeau et ses fiches délimite le camp.
  // Un paragraphe contenant uniquement le bandeau laisse lire les fiches suivantes.
  function teamScope(team,root){
    for(let n=team.parentElement;n&&n!==root;n=n.parentElement){
      if(is(n,'div,p,section,article,li,td,th,fieldset,aside,center,dd')&&n.querySelector('[data-fdc]'))return n;
    }
    return root;
  }
  // Une fermeture prématurée du bloc portant le titre de tout le combat
  // peut laisser des alliés à sa suite. Un simple bloc de camp garde sa
  // limite. Les séparateurs doivent être contrôlés comme dans le bloc.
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
  // Bloc de malus publié juste après la fiche à laquelle il s'applique.
  // Accepter uniquement une liste d'effets sans autre champ ni séparateur.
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
  // Ne jamais additionner une valeur masquée, barrée ou construite avec
  // des nombres voisins (ancienne valeur + nouvelle valeur, exposant, etc.).
  function simpleSpeed(speed){
    if(speed.matches('.stat-bonus,.stat-malus,.récompense')||
       speed.querySelector('s,del,strike,.fdc-note,.stat-bonus,.stat-malus,.récompense,br,img,.image-absente,sub,sup'))return false;
    let layer=speed;
    while(layer.nodeType===1){
      const parts=Array.from(layer.childNodes).filter(n=>n.nodeType===3?n.data.trim():
        n.nodeType===1&&!(is(n,'.fdc-ward')&&!n.childNodes.length));
      // Des entités comme &nbsp; peuvent partager le nombre en plusieurs nœuds texte.
      if(parts.every(n=>n.nodeType===3))return true;
      if(parts.length!==1||!is(parts[0],'strong,span,font,b,i,em,u,small')||concealed(parts[0],layer,true))return false;
      layer=parts[0];
    }
    return true;
  }
  // Un « Contre » caché ou cité ne doit pas valider une somme tronquée.
  // Les marqueurs ajoutés par le HUD exigent la trace de leur création.
  function ambiguousBoundary(n,root){
    if(n?.nodeType!==1||is(n,'.signature,.post-signature,.signature_div'))return false;
    if(is(n,'[data-fdc-team]')&&!originals.has(n))return true;
    if(is(n,'[data-fdc-camp],[data-fdc-versus]')&&!ornaments.has(n))return true;
    if(concealed(n,root,true)||n.closest('[data-fdc-ignore],s,strike,del'))return true;
    return Array.from(n.querySelectorAll('*')).some(child=>
      concealed(child,n,true)||is(child,'[data-fdc-ignore],s,strike,del'));
  }
  function internalPlayerDivider(n,team,scope){
    // Une ligne vide entre deux joueurs n'est pas le « Versus » suivant.
    // L'exception demande un bandeau de joueurs, des cartes complètes entre les deux
    // repères et une opposition explicite avant tout autre bandeau de vitesse.
    if(!is(n,'div.bestiaire-séparation[data-fdc-rule]')||n.textContent.trim()||!ornaments.has(n)||
       !/^vitesse des (?:joueurs|aventuriers)\s*:/i.test(key(team.textContent)))return false;
    let members=0;
    for(const after of following(n,scope)){
      if(is(after,'[data-fdc-team]'))return false;
      if(is(after,'div.bestiaire-séparation[data-fdc-rule]')&&!after.textContent.trim()&&ornaments.has(after))continue;
      if(opposition(after)&&versus(after.textContent)&&ornaments.has(after))return members>0;
      if(boundary(after))return false;
      if(skip(after))continue;
      if(!is(after,'[data-fdc]')||!originals.has(after)||after.dataset.fdcEffect||
         !after.querySelector('.fdc-head > .fdc-stats > .vitesse'))return false;
      const actor=after.querySelector('.fdc-head > strong'),profile=getProfile(after.dataset.personnage);
      if(!actor||is(actor,'.bestiaire,.bestiaire-nom,.bestiaire-créature,.créature,.creature,.monstre,.boss,.invocation,.pnj')||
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
    // Le thème peut aussi cacher une valeur uniquement dans le HUD.
    // Reprendre une mesure après la construction et sur chaque comparaison.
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
        // Un butin non reconnu ne doit jamais valider une somme partielle.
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
        if(block.contains(n)&&internalPlayerDivider(n,team,block))continue;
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
      const s=speed.textContent.trim(),out=n.dataset.ko==='1',v=integer(s);
      const hp=n.querySelector('.fdc-head > .fdc-stats > .vitalité');
      if(maskedField(speed,masked)||maskedField(name,masked)||
         concealed(speed,state.root,true)||concealed(name,n,true))uncertain='modificateur';
      else if(!hp||maskedField(hp,masked)||healthReading(hp).uncertain)uncertain='vitalité';
      else if(n.dataset.retired==='1')uncertain='retrait';
      else if(!out){
        if(v===null||!simpleSpeed(speed))uncertain='modificateur';
        else sum+=v;
      }
      members.push({name:name.textContent.trim(),out,speed:s});
    }
    if(!members.length)return result(null,'groupe');
    if(!Number.isSafeInteger(sum))uncertain='valeur';
    return uncertain?result(null,uncertain):result(sum);
  }
  // « Nom : K.O. » ou « Nom : MORT » ne contient pas de balise de vitalité. On utilise le
  // même analyseur que pour les PV, avec retour exact au texte de départ.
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
  // Sur certaines archives, un <li> d'introduction sans balise de fin
  // absorbe le début du combat jusqu'à la première capacité. N'accepter
  // que le triplet complet annoncé après l'initiative et suivi de vrais li.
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
  // Certaines traques finissent par un camp entier en texte brut. Il faut une
  // fiche balisée juste avant, une opposition, la vitesse du camp et quatre
  // lignes par adversaire. Ne rien prélever dans une prose ou un camp incomplet.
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
  // Un butin reste au même endroit dans le message. Il ne valide ni une
  // opposition ni une capacité. Seules nos propres lignes sont ignorées
  // pour la somme, jamais une classe fournie par le message.
  const lootOwners=new WeakMap();
  function isLoot(n){
    const row=lootOwners.get(n);
    return !!row&&originals.has(row);
  }
  const lootHeading=/^\s*butins?\s*(?:[?:]\s*)?(?:au choix\s*[:?]?)?\s*$/iu;
  function readLoot(root,cards){
    const doc=root.ownerDocument;
    const inline='u,b,strong,span,font,small,em,i,a,s,del,strike,img,sup,sub';
    const blocked=reservedZones+',[hidden],[inert],[aria-hidden="true"],.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,[data-fdc],[data-fdc-team],[data-fdc-ignore],br,hr,ul,li,ol,div';
    const word=(el,cls,text)=>{
      const part=doc.createElement('span');
      part.className='fdc-loot-'+cls;part.textContent=text;el.append(part);
    };
    function rewardText(body,s){
      // Conserver les quantités, les conditions, les majuscules et le texte
      // d’origine. Un OU explicite signale une alternative, sans scinder les liens.
      for(const token of s.split(/(\s+OU\s+)/)){
        if(/^\s+OU\s+$/.test(token)){word(body,'or',token);continue}
        const q=/^(\s*(?:[x×]\s*\d{1,5}|\d{1,5}\s*[x×]?))(?=\s+\S)/i.exec(token);
        if(q)word(body,'qty',q[1]);
        if(token.length>(q?.[1].length||0))body.append(token.slice(q?.[1].length||0));
      }
    }
    // Pour les formes ambiguës, exiger un lot chiffré court et écarter
    // les unités de temps ou de combat les plus courantes.
    function quantified(text){
      if(text.length>240)return false;
      // L'équivalence du lot peut proposer plusieurs choix. Examiner le
      // produit hors de la parenthèse et afficher la formulation entière.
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
      // Un libellé isolé en gras ou souligné peut précéder un lien, une image
      // ou un texte sans deux-points. Ne jamais absorber une phrase de récit.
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
        // Une ligne de butin doit clore la puce. Le titre d’une capacité
        // s’écrit aussi en italique et demande donc une quantité explicite.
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
      // Certains juges barrent la ligne entière à la mort de la créature.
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
        // Dans une liste mal fermée, le butin peut être la dernière ligne
        // d'une vraie capacité. Conserver alors le picto de cette capacité.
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
    // Dans certains donjons, « Contre / » indique que la salle est vidée.
    // L'encadré de remise des gains reste entièrement celui du juge.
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
  // L'invocation barrée est à zéro avant les pertes rouges publiées à part.
  // Une mention de soin, une condition ou un nom partiellement barré ne suffit pas.
  function crossedZeroLosses(name,hp){
    if(!is(name,'.invocation'))return false;
    const bar=name.querySelector(strike);
    if(!bar||bar.children.length||concealed(bar,name.parentElement,true)||
       !bar.textContent.trim()||name.textContent.trim()!==bar.textContent.trim())return false;
    return reportedLosses(hp);
  }
  // Ces pertes sont des annotations du juge séparées du zéro d’origine.
  // Une soustraction écrite directement dans les PV ne leur est pas équivalente.
  function reportedLosses(hp){
    const value=hp.querySelector(':scope > .fdc-reading'),note=value?.lastChild;
    if(!is(note,'.fdc-note')||!note.children.length||value.childNodes.length!==2||
       value.firstChild.nodeType!==3||value.firstChild.data.trim()!=='0'||concealed(value,hp.parentElement,true))return false;
    return Array.from(note.childNodes).every(n=>n.nodeType===3?!n.data.trim():
      is(n,'font[color]')&&!n.children.length&&/^(?:red|#ff0000)$/i.test(n.getAttribute('color'))&&
      /^\s*[-−]\d{1,8}\s*$/.test(n.textContent)&&!concealed(n,value,true));
  }
  // Un libellé de remplacement ajouté par le HUD (« Soin 0 ») ne change
  // pas la valeur de l'action. Ne retirer ce libellé que sur une copie.
  function zeroAction(value){
    if(is(value.firstChild,'.fdc-absorption-label')){
      value=value.cloneNode(true);
      value.firstChild.remove();
    }
    return effective(value)==='0';
  }
  // Les unités de vitalité et le maximum explicite font partie de la
  // mesure. Un maximum nul, incomplet ou ambigu ne valide pas un zéro.
  function zeroHealth(text){
    if(/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*✟?$/i.test(text))return true;
    const ratio=/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie))?\s*\/\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie))?\s*✟?$/i.exec(text);
    return !!ratio&&integer(ratio[1])>0;
  }
  function recognizeZeroKO(cards,fiche){
    if(fiche)return;
    for(const card of cards){
      if(card.dataset.ko||card.closest(tradingCards))continue;
      const name=card.querySelector('.fdc-head > strong'),hp=card.querySelector('.fdc-stats > .vitalité');
      if(!name||!hp)continue;
      const losses=crossedZeroLosses(name,hp);
      if(!losses&&hp.querySelector('.fdc-note')?.textContent.trim())continue;
      if(!losses&&!zeroHealth(effective(hp)))continue;
      const explicit=!!name.querySelector(strike)||card.dataset.retired==='1';
      const action=Array.from(card.querySelectorAll('.fdc-stats > :is(.vitesse,.dégâts,.absorption,.soin,.soins)'));
      const full=action.length>=2;
      const allZero=full&&action.every(zeroAction);
      const profile=getProfile(card.dataset.personnage);
      const invocation=name.matches('.invocation')||profile?.category==='invocation';
      // Une épée magique intouchable peut avoir 0 à toutes les statistiques sans être K.O.
      const invulnerable=invocation&&allZero&&(/^(?:abigaël|abigael)$/.test(key(name.textContent))||
        /(?:arme|épée|entité) (?:magique )?intouchable/i.test(card.textContent));
      const creature=card.dataset.healthOnly==='1'&&(name.matches('.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.animal')||profile?.category==='bestiaire');
      if(losses&&(!full||invulnerable))continue;
      if(!explicit&&(invulnerable||!full&&!creature))continue;
      card.dataset.ko='1';delete card.dataset.retired;
    }
  }
  // Dans les anciennes listes à étoiles, le détail d'un sort pouvait séparer
  // deux pouvoirs. Attendre la conversion des deux fiches avant de décider
  // si toutes les lignes intermédiaires appartiennent à la première.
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
    // Un spoiler de détail reste entier. Son contenu caché ne sert jamais à
    // reconnaître un sort, un combattant ou un état.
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
          const suit=is(next,'img.emojione')&&/^[♠♥♦♣]$/u.test(next.alt)&&
            Array.from(next.attributes).every(a=>/^(?:src|alt|width|height|title|class|loading)$/.test(a.name));
          if(!(bullet&&!parts.length||color||bold||crossed||suit)||displayHidden(next)||!readableChildren(next))return;
        }
        parts.push(next);
      }
      const text=parts.map(n=>n.textContent).join('').trim();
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
      if(deck&&!add(/^Légions - Tarot Toro(?: \(Trèfles\))?\s*:\s*(?:carte à tirer|-?\s*L['’]arlequin invoque .+)$/iu))return;
      if(!add(/^Deckecleon\s*:\s*L['’]effet dépend du tour\.$/iu)||!(hidden?spoiler('effet'):series('turn')))return;
      if(star(next)){
        if(!add(/^Vive le Roi\s*:\s*\+\d+% de dégâts\.\s*\[Appliqué\]$/iu,true)||
           !add(/^Longue vie au Roi\s*:\s*\+\d+% dégâts\/tour .+$/iu))return;
      }
    }
    // Le consommable reste une rubrique indépendante et ne rejoint pas la carte.
    const end=speed&&nativeContinuation(next)&&trim(next.firstChild.textContent)==='consommable utilisé'?step(next):next;
    if(is(end,'[data-fdc]')&&originals.has(end)||
       is(end,'.combat-séparation')&&simpleRule(end)&&versus(end.textContent)&&!displayHidden(end))return groups;
  }
  // Les formes suivantes sont réservées au second passage. Aucun nom,
  // numéro de sujet ou identifiant de message n'intervient dans la lecture.
  function roundHead(hp,root){
    const name=hp.previousElementSibling,colon=hp.previousSibling;
    if(!name||name.children.length>1||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       colon.previousSibling!==name||hp.children.length||!visibleMarker(hp,root))return;
    const bar=name.parentElement,shell=bar.parentElement;
    // Le nom et les PV sont barrés ensemble, le mot K.O. est hors de la barre.
    if(is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&
       shell.childNodes.length===1&&bar.childNodes.length===3&&bareName(name)&&!name.children.length&&
       line(shell.previousSibling)&&!shell.closest('li,ul,ol,'+strike)&&hp.textContent.trim()==='0'&&
       shell.nextSibling?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(shell.nextSibling.data)&&
       line(shell.nextSibling.nextSibling)&&is(step(shell.nextSibling),header))
      return {name,start:shell,end:shell.nextSibling,parents:[shell,bar],out:true};
    // Un ancien nom d’invocation porte sa classe sur le span intérieur.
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
    // Le spoiler entier reste un contrôle natif. Aucun contenu n'est lu à l'intérieur.
    if(is(label,'span.bestiaire-champ')&&label.attributes.length===1&&label.childNodes.length===1&&
       is(label.firstChild,'dl.codebox.spoiler')&&end(step(label))&&
       /^capacités? spéciales?\s*:?$/i.test(label.firstChild.querySelector(':scope > dt.spoiler_title')?.textContent.trim()||'')&&
       label.firstChild.querySelector(':scope > dd > .spoiler_content')){
      extra.push(label);return {last:label,none:true};
    }
    const make=()=>{const title=prior.ownerDocument.createElement('span');title.className='bestiaire-champ';title.textContent='Capacités spéciales';return title};
    // Guillemets parasites après le nom de classe, sans interpréter les attributs.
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
    // Dans certaines fiches le libellé porte les deux-points et
    // l'unique capacité est un bonus barré, sans état explicite.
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
    // La correction des balises par le navigateur peut rouvrir le strike
    // autour du titre et ajouter une barre vide juste avant le contenu.
    return is(caption,'strike')&&!caption.attributes.length&&caption.childNodes.length===1&&
      is(caption.firstChild,'dt.spoiler_title')&&body.childNodes.length===2&&is(body.firstChild,'strike')&&
      !body.firstChild.attributes.length&&!body.firstChild.childNodes.length&&is(body.lastChild,'.spoiler_content');
  }
  function repairRoundLists(root){
    // Une carte barrée est suivie de son spoiler puis de l'opposition.
    // Ne jamais lire les éléments du spoiler ni englober le camp suivant.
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
    // Une puce sans balise de fermeture peut englober une autre fiche
    // après un spoiler de partitions. Exiger le triplet entier en fin de puce.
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
    // Le navigateur a fermé la liste APRÈS le camp adverse. Exiger une
    // séparation et un second triplet, tous deux enfants directs de la liste.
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
    // Une seule barre couvre plusieurs capacités, puis la liste continue
    // sans barre. La répartir à l'intérieur des seules puces concernées.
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
    // Une protection sans vitesse ni dégâts a besoin de preuves propres.
    // Ne jamais franchir une séparation pour rechercher son invocation.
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
  function render(root,hunt,fiche=false,legacyPartial=false){
    if(!root || root.closest?.(excluded))return 0;
    // Réserver les formes d’archives au deuxième passage sur un combat déjà établi.
    const round=legacyPartial&&!fiche&&archiveContext(root)&&newFormatAllowed(root)&&!rawOpening.test(root.textContent);
    if(round)repairRoundLists(root);
    if(fiche)repairProfileInvocation(root);
    if(root.querySelector('li.capacité_spéciale .vitalité'))readTrapped(root);
    if(Array.from(root.querySelectorAll('strong[class]')).some(n=>deathText(n)))readDeaths(root);
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=parse(hp,root,hunt?.block,fiche,round);
      if(card)build(card);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readPlainCamp(card);
    const attested=Array.from(root.querySelectorAll('[data-fdc],.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe')).some(n=>
      originals.has(n)||active(n)&&!concealed(n,root)&&(!is(n,'.titre')||isCombatTitle(n.textContent)));
    if(attested)for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=readHealthOnly(root,hp,fiche)||fallenInvocation(root,hp,fiche);
      if(card)build(card);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readProtections(card);
    if(!fiche)isolatedMirages(root);
    if(round)roundProtections(root);
    const cards=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    detachedAbilities(root,cards,fiche);
    if(!fiche)turnDetails(root,cards);
    recognizeZeroKO(cards,fiche);
    if(hunt&&cards.length){
      const {block,title,sep}=hunt;
      const entries=Array.from(block.querySelectorAll('[data-fdc],div[align="center"]')).filter(n=>n===sep||cards.includes(n));
      if(entries.indexOf(sep)<1||entries.at(-1)===sep)return reject(root);
      decorateTitle(title,cards);
      const saved=decorate(sep,'data-fdc-versus');
      if(saved){
        const old=sep.firstChild,word=sep.ownerDocument.createTextNode('Versus');
        saved.push([word,old]);old.replaceWith(word);compactEdges(sep);
      }
    }
    if(cards.length)for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
    if(cards.length)decorateCamps(root,cards);
    if(cards.length)readLoot(root,cards);
    const combat=cards.length>=2&&root.querySelector('.combat-séparation,[data-fdc-versus],[data-fdc-rule],[data-fdc] + hr,.titre')?root:null;
    const fresh=[];
    for(const speed of Array.from(root.querySelectorAll(fast))){
      const t=teamLine(speed,root,combat);
      if(t)fresh.push(t);
    }
    // Certains anciens messages réunissent le libellé et la valeur en un seul texte.
    if(cards.length)for(const e of root.querySelectorAll('em,i,.vitesse-equipe')){
      if(e.children.length||!active(e)||e.closest(strike)||concealed(e,root))continue;
      // Sur les anciens arbitrages l'italique peut s'arrêter avant le nombre.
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
    for(const card of cards){
      compactAfterRule(card);
      const prior=step(card,'previousSibling');
      if(prior?.nodeType===3&&!concealed(card,root)&&(line(prior.previousSibling)||!prior.previousSibling)){
        const plain=prior.textContent.trim().match(plainTeam);
        if(plain&&groupLabel(plain[1],false,combat))fresh.push(banner(root,[prior],true,null,plain));
      }
      let sep=step(card);
      while(blade(sep)){
        decorate(sep,'data-fdc-lame');
        sep=step(sep);
      }
      if(!separator(sep))continue;
      const next=following(card,root);
      let neighbor;
      for(const n of next){if(!skip(n)){neighbor=n;break}}
      if(!is(neighbor,'[data-fdc]')||!originals.has(neighbor))continue;
      const marker=sep.ownerDocument.createElement('span');
      marker.dataset.fdcSep='1';originals.set(marker,{nodes:[sep],saved:[]});
      sep.before(marker);marker.append(sep);
    }
    if(legacyPartial&&!fiche&&cards.length&&(incomplete(root)||Array.from(root.querySelectorAll(legacyRule)).some(n=>active(n)&&!ornaments.has(n)))&&
       cards.some(c=>c.querySelector('.fdc-head > .fdc-stats > .vitesse')&&c.querySelector('.fdc-head > .fdc-stats > .dégâts,.fdc-head > .fdc-stats > .absorption,.fdc-head > .fdc-stats > .soin,.fdc-head > .fdc-stats > .soins'))){
      partialArchives.add(root);
    }
    // Le mot "auto" est le seul accord pour afficher un calcul. Un nombre publié reste souverain.
    for(const b of fresh){
      compactAfterRule(b);
      const r=compare(b),s=originals.get(b);
      if(fiche||!r.automatic)continue;
      if(r.total===null||s.value.children.length){
        b.dataset.calcul='indisponible';continue;
      }
      s.saved.push([s.value,Array.from(s.value.childNodes)]);
      s.value.textContent=String(r.total);
      b.dataset.calcul='auto';
    }
    return cards.length;
  }
  // La classe de la capacité reste celle du forum. Le picto et le rappel
  // sont déduits ensemble pour que les états combinés restent cohérents.
  const legends=new WeakSet();
  const nestedAbilities=new WeakMap();
  const stateNames=[
    ['normal','Actif'],['shield','Imblocable'],['inactive','Inactif'],['shield-inactive','Imblocable inactif'],
    ['used','Utilisé'],['shield-used','Imblocable utilisé'],['blocked','Bloqué'],['stolen','Volé']
  ];
  const stateLabels=new Map(stateNames);
  const statNames=[['v','Vitalité'],['s','Vitesse'],['d','Dégâts']];
  const wardNames=[['open','Anti-malus'],['upper','Anti-bonus'],['closed','Anti-malus et anti-bonus']];
  // Le simulateur prépare ses fiches hors du document. Sur le forum, tenir
  // également compte des lignes masquées par une règle CSS du thème.
  // L’opacité nulle invalide un marqueur. Elle ne retire pas à elle seule
  // une ligne ou un contrôle de l’ordre de tabulation du navigateur.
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
    // Un extrait placé sur la ligne suivante et les sous-listes ont leur
    // propre contexte. Ne pas emprunter leur dernier marqueur à la puce.
    let text='',previous;
    for(const n of item.childNodes){
      if(n.nodeType===8)continue;
      if(is(n,'ul,ol')||is(n,'dl.codebox')&&line(previous)){
        if(step(n))return {};
        break;
      }
      // Lire les balises imbriquées dans l’ordre du texte. Un lien ou un
      // fragment masqué coupe la lecture, même au milieu d’un mot. Une
      // annotation complète qui suit reste lisible dans le même encadré.
      const pending=[n];
      while(pending.length){
        const part=pending.pop();
        if(rawProtected?.has(part)){text='';continue}
        if(part.nodeType===3){text+=part.data;continue}
        if(part.nodeType!==1)continue;
        if(line(part)){text+=' ';continue}
        if(part.matches('a,button,ul,ol,li,'+excluded)||!visibleForHUD(part,true)){
          text='';
          continue;
        }
        for(let child=part.lastChild;child;child=child.previousSibling)pending.push(child);
      }
      if(n.nodeType!==3||n.textContent.trim())previous=n;
    }
    return legacyStateFlags(text);
  }
  // Anciennes listes sans classe. Le marqueur final entre accolades doit
  // suivre une description barrée, hors des liens et des textes masqués.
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
  // Un aperçu reconstruit en texte simple peut avoir perdu la structure
  // des liens. Seul l’outil qui a lu le DOM original peut fixer cet état.
  // Une classe ou un attribut collé dans le message ne peut pas le faire.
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
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    if(usedBrace(item))return 'used';
    const flags=ownFlags(item);
    const rall=/^ralliement$/i.test(item.textContent.trim())&&
      newFormatAllowed(item,true)&&
      [...item.querySelectorAll('*')].every(n=>is(n,'i,em,span,s,strike,del')&&(!n.attributes.length||
        n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')));
    if(rall&&[...item.querySelectorAll('*')].some(n=>is(n,strike)||
       /^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')))flags.used=true;
    return powerState(item.classList,flags,rall);
  }
  // Ne pas dessiner de picto devant une simple ligne de remplissage.
  function emptyAbility(item){
    if(item.attributes.length!==1||!is(item,liSelector)||!/^(?:\s*|\s*\/\s*(?::\s*\.{3}\s*)?)$/.test(item.textContent))return false;
    return Array.from(item.querySelectorAll('*')).every(n=>is(n,'em,i,b,span,br,s,del,strike')&&!n.attributes.length);
  }
  function markAbilities(cards){
    const brief=new Set(),pending=[];
    // Lire la visibilité avant de modifier le DOM. Sur les gros combats,
    // cela évite de recalculer la mise en page à chaque pictogramme ajouté.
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
        // Un lien de la capacité déclenche déjà :focus-within. Ne pas ajouter
        // un deuxième arrêt de tabulation, ni modifier un choix du juge.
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
      // Le pictogramme seul ne donne pas son sens au lecteur d'écran.
      // Préserver le nom et les descriptions accessibles fournis par le forum.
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
  function unconvertedFighters(root){
    const guard=reservedZones+',.FdCBase,.FdCVahresh,.CV56,.dr56,[hidden],[inert],[data-fdc],[data-fdc-ignore]';
    const found=[];
    function afterValue(value,kind){
      let end=readField(value,null,kind).end,n=step(end);
      // Une variation périodique peut avoir reçu la même classe que le nombre publié.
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
  function verifiedSpeedGap(root,team){
    const state=originals.get(team),comparison=compare(team),published=integer(comparison.published);
    if(!state||comparison.automatic||published===null||comparison.total===null||comparison.total===published||
       comparison.members.length<2||comparison.members.some(m=>m.out))return;
    const scope=teamScope(team,root);
    // Un écart affichable demande un camp simple, entièrement borné et sans membre auxiliaire.
    if(team.parentElement!==scope||scope!==root&&scope.parentElement!==root)return;
    const members=[];let ended=false;
    for(let n=team.nextSibling;n;n=n.nextSibling){
      if(internalPlayerDivider(n,team,scope))continue;
      if(is(n,'[data-fdc-team]')&&originals.has(n)||opposition(n)&&versus(n.textContent)&&ornaments.has(n)){ended=true;break;}
      if(teamLoot(n)||is(n,'.clear,.signature,.signature_div,.post-signature,.gensmall,.edited,[data-fdc-legend]')){ended=true;break;}
      if(boundary(n))return;
      if(skip(n))continue;
      if(!is(n,'[data-fdc]')||!originals.has(n)||n.dataset.ko||n.dataset.retired||n.dataset.partial||n.dataset.fdcEffect||n.dataset.healthOnly)return;
      const actor=n.querySelector('.fdc-head > strong'),profile=getProfile(n.dataset.personnage);
      if(!actor||is(actor,'.invocation,.compagnon,.familier,.pnj')||profile&&extras.has(profile.category)||
         /(?:\b(?:invocation|compagnon|familier)\b)/i.test(n.querySelector('.fdc-role')?.textContent||''))return;
      members.push(actor.textContent.trim());
    }
    if(!ended&&scope!==root){
      // Ne pas déclarer un écart si le camp peut se poursuivre après l’enveloppe HTML.
      for(let n=scope.nextSibling;n;n=n.nextSibling)if(!blank(n)&&!line(n)&&!is(n,'.clear,.signature,.signature_div,.post-signature,.gensmall,.edited,[data-fdc-legend]'))return;
    }
    if(members.length!==comparison.members.length||members.some((name,i)=>name!==comparison.members[i].name))return;
    return {published,total:comparison.total};
  }
  function legendWarnings(root,cards,fiche){
    const issues=[];
    for(const card of cards){
      if(card.closest(tradingCards))continue;
      const name=card.querySelector('.fdc-head > strong')?.textContent.trim().replace(/\s+/g,' ')||card.dataset.personnage;
      if(card.dataset.fdcWarning==='capacites-double')issues.push({kind:'Doublon',name,description:'Le titre « Capacités spéciales » est répété. Le doublon est masqué, les capacités sont conservées.'});
      if(card.dataset.partial)issues.push({kind:'Lecture partielle',name,description:'Les statistiques sont affichées ; les capacités non reconnues restent dans leur format d’origine.'});
      if(card.dataset.fdcAmbiguousHeading)issues.push({kind:'État contradictoire',name,description:'L’intitulé d’origine indique un blocage, mais les capacités portent leurs propres classes natives. Les états de ces balises restent affichés sans les modifier.'});
      const unknown=card.querySelectorAll(':scope > ul > li[data-fdc-legacy-state="unknown"]').length;
      if(unknown)issues.push({kind:'État non renseigné',name,description:unknown+' capacité'+(unknown>1?'s anciennes : leurs états ne sont':' ancienne : son état n’est')+' pas explicitement indiqué'+(unknown>1?'s':'')+'. Le texte d’origine est conservé sans pictogramme d’état.'});
    }
    if(Array.from(root.querySelectorAll('[data-fdc-powers]')).some(n=>originals.has(n)))
      issues.push({kind:'Attribution non précisée',name:'Capacités spéciales',description:'Plusieurs combattants précèdent ces capacités. Elles restent affichées ensemble à leur emplacement d’origine.'});
    if(partialArchives.has(root))issues.push({kind:'Tour partiellement converti',name:'Lecture des archives',description:'Des statistiques ou blocs anciens restent visibles au format d’origine. Aucun total de vitesse n’est calculé sur ce tour.'});
    const residual=!fiche?unconvertedFighters(root):[];
    for(const name of residual)issues.push({kind:'Fiche non convertie',name,description:'Un bloc de statistiques complet reste au format d’origine. Les autres cartes sont conservées.'});
    if(!fiche&&!residual.length)for(const team of root.querySelectorAll('[data-fdc-team]')){
      const gap=verifiedSpeedGap(root,team);
      if(gap)issues.push({kind:'Écart à vérifier',name:'Vitesse d’équipe',description:'Valeur publiée : '+gap.published+'. Somme des vitesses affichées : '+gap.total+'. La valeur de l’arbitre est conservée.'});
    }
    for(const team of root.querySelectorAll('[data-fdc-team][data-calcul="indisponible"]')){
      if(!originals.has(team))continue;
      issues.push({kind:'Calcul indisponible',name:'Vitesse d’équipe',description:'La somme automatique ne peut pas être vérifiée. Aucune valeur n’est inventée.'});
    }
    return issues;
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
    // Une classe « dégâts » peut habiller un soin. Se fier à l’action lue sur
    // la fiche, et ignorer les mentions de statistiques dans les capacités.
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
    // La signature et les mentions d'édition de Forumactif restent en dehors.
    let tail=last;
    while(tail.parentElement&&tail.parentElement!==root)tail=tail.parentElement;
    let end=tail.nextElementSibling;
    while(end&&!end.matches('.clear,.signature,.sig,.post-signature,.signature_div,.gensmall,.edited'))end=end.nextElementSibling;
    legends.add(panel);
    root.insertBefore(panel,end||null);
  }
  const refused=new WeakSet(),repairs=new WeakMap(),partialArchives=new WeakSet();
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
  // Forumactif ferme certains li à la capacité suivante, après une ou
  // deux autres fiches. Ne dégager que des blocs complets et réversibles.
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
  // Dans les anciens tours de faction, les noms collectifs ne sont pas
  // des combattants. Le titre seul ne suffit pas pour autoriser une reprise.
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
  function archivedTriplet(hp,root){
    // Un li de capacité non refermé peut envelopper une fiche complète.
    // Ne jamais prendre pour témoin un triplet masqué ou cité.
    if(hp.closest(untouched)||concealed(hp,root,true))return false;
    if(legacyTriplet(hp))return true;
    if(!active(hp))return false;
    const c=parse(hp,root);
    return !!(c&&c.fields.some(f=>f.kind==='vitesse')&&c.fields.some(f=>['dégâts','absorption','soin'].includes(f.kind)));
  }
  function captureProof(root){
    return archiveMarkers.isCapture(root,n=>active(n)&&!concealed(n,root,true));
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
      const sl=step(readField(pv,null,'vitalité').end),speed=step(sl),dl=step(readField(speed||pv,null,'vitesse').end),damage=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||!['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))||!['dégâts','absorption'].includes(stat(damage))||
         !/\d/.test(pv.textContent)||!(/\d/.test(speed.textContent)&&/\d/.test(damage.textContent)))continue;
      if(sep?.nodeType!==3)continue;
      const nativeSpan=is(name,'span.bestiaire-nom,span.bestiaire-name')&&name.attributes.length===1&&!name.children.length&&/^\s*:\s*$/.test(sep.data);
      const plainStrong=is(name,'strong')&&!name.attributes.length&&
        (!name.children.length||name.children.length===1&&is(name.firstElementChild,'font[color]')&&name.firstElementChild.attributes.length===1&&!name.firstElementChild.children.length)&&
        /^\s*:?\s*$/.test(sep.data)&&line(name.previousSibling);
      if(nativeSpan||plainStrong){
        if(!name.textContent.trim()||name.textContent.length>100)continue;
        const el=root.ownerDocument.createElement('strong');
        el.className=nativeSpan?'bestiaire-nom':'personnage';
        const old=sep.data;const children=Array.from(name.childNodes);
        saveRepair(root,()=>{sep.data=old;name.append(...children);el.replaceWith(name)});
        el.append(...children);
        name.replaceWith(el);if(!old.includes(':'))sep.data=' : ';
      }else if(line(name)&&titles.length&&/^\s*[\p{L}][\p{L}’' -]{1,60}\s*:\s*$/u.test(sep.data)){
        const actor=sep.data.replace(/\s*:\s*$/,'').trim();
        if(getProfile(actor)?.category!=='joueur'||!titles.some(t=>key(t.textContent).includes(key(actor))))continue;
        const el=root.ownerDocument.createElement('strong');el.className='personnage';el.textContent=actor;
        const old=sep.data;saveRepair(root,()=>{el.remove();sep.data=old});
        sep.before(el);sep.data=' : ';
      }
    }
    for(const label of root.querySelectorAll(header)){
      if(!active(label)||concealed(label,root)||label.closest('li,ul,ol'))continue;
      if(labels.aura.test(trim(label.textContent))){
        const font=step(label),next=step(font),pv=step(label,'previousSibling');
        if(!is(font,'font[color]')||font.attributes.length!==1||!/^dodgerblue$/i.test(font.getAttribute('color'))||
           font.children.length||integer(font.textContent)===null||stat(pv)!=='vitalité'||!bareName(pv.previousElementSibling)||
           !is(next,header)||trim(next.textContent)!=='vitesse'||stat(step(next))!=='vitesse')continue;
        const val=root.ownerDocument.createElement('strong');val.className='aura';val.append(...Array.from(font.childNodes));
        saveRepair(root,()=>{font.append(...Array.from(val.childNodes));val.replaceWith(font)});
        font.replaceWith(val);
      }
      if(!/^capacités? spéciales?$/.test(trim(label.textContent)))continue;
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
  // Un li non fermé peut se terminer au milieu du camp adverse. Ne le
  // couper qu'entre deux fiches vérifiables, à une opposition explicite.
  // Les statistiques, le séparateur et les puces gardent leurs nœuds.
  function repairOpponentTails(root){
    if(!root.querySelector('li > div.combat-séparation')||!archiveContext(root)||!archiveProof(root))return;
    const iconless=n=>n.attributes.length===1&&!n.children.length&&!displayHidden(n);
    const allowed=n=>n.nodeType===3||line(n)&&!n.attributes.length||
      is(n,'span[class],strong[class]')&&iconless(n)&&n.classList.length===1&&!n.matches(reservedZones)||
      is(n,'font[color]')&&n.attributes.length===1&&!displayHidden(n)&&
        !/[^0-9a-z#]/i.test(n.getAttribute('color'))&&Array.from(n.querySelectorAll('*')).every(v=>is(v,'span,s,strike,del')&&!v.attributes.length);
    // Chaque fiche doit avoir précisément ses trois valeurs dans cet ordre.
    // Les modificateurs restent attachés à leur valeur par le lecteur courant.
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
      // Valider également chaque fiche après séparation. Au moindre doute
      // restaurer les deux puces avant de reprendre le parcours normal.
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
  // La protection est une fiche auxiliaire distincte, sans propriétaire
  // supposé. Ne jamais associer sa ligne de dégâts au combattant suivant.
  function freeIllusion(root){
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
      if(!is(next,'.combat-séparation,[data-fdc]')||(!originals.has(next)&&!(visibleMarker(next,root)&&versus(next.textContent))))continue;
      let prev=step(first,'previousSibling');
      // Italique resté ouvert entre un effet de protection et son camp.
      if(!prev&&is(first.parentElement,'em')&&!first.parentElement.attributes.length)prev=step(first.parentElement,'previousSibling');
      if(!is(prev,'[data-fdc]')||!originals.has(prev)||!line(first.previousSibling)&&!loose)continue;
      if(!loose){
        // Un compagnon peut s'intercaler dans le même camp. Ne remonter
        // que les fiches contiguës, jamais une opposition ou un bandeau.
        let found=false,actor=prev;
        while(is(actor,'[data-fdc]')&&originals.has(actor)){
          if(Array.from(actor.querySelectorAll('li')).some(li=>!li.closest(reservedZones)&&!displayHidden(li)&&readableChildren(li)&&
             /^Mirage\s*:\s*Crée une image rémanente/i.test(li.textContent.trim()))){found=true;break}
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
  function repairLegacyWrapped(root){
    const protectedBlock=tradingCards+',.codebox,.quote,blockquote,q,code,pre,.signature,[hidden],[inert]';
    if(!Array.from(root.querySelectorAll('.titre,.combat-séparation')).some(n=>active(n)&&!n.closest(protectedBlock)&&
       (n.matches('.titre')?isCombatTitle(n.textContent):versus(n.textContent))))return;
    // Un ancien conteneur de liste n'est retiré que s'il ne contient qu'un
    // en-tête de capacités suivi d'une liste, et suit trois statistiques attestées.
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
  // Dans les tours sans numéro, le titre « A CONTRE B » ne suffit pas.
  // Une puce de partitions peut se fermer à la première capacité de la
  // fiche suivante. Le spoiler entier reste chez le premier propriétaire.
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
    // Le second musicien peut avoir une capacité personnelle avant son jeu.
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
      // Preserve the published initiative and team speed as separate lines where their boundary is exact.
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
      // The exact stat lines must be separated from ability prose. A second unproven fighter is never extracted.
      const contained=first.filter(x=>tail.includes(x.hp));
      if(contained.some(x=>!x.triplet&&!(bareName(x.hp.previousElementSibling)&&healthOnlyValue(x.hp.textContent)&&
         x.hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(x.hp.previousSibling.data)&&line(x.hp.previousElementSibling.previousSibling)&&
         (is(x.hp.previousElementSibling,'.bestiaire-nom,.invocation,.compagnon,.familier')||getProfile(x.hp.previousElementSibling.textContent)?.category==='bestiaire'))))continue;
      // An explicit opponent, another genuine actor, or the next native ability confirms the archive boundary.
      if(!contained.some(x=>x.triplet)||!tail.some(n=>opposition(n)||is(n,header)&&trim(n.textContent)==='capacités spéciales')&&
         !previous&&!is(step(item),liSelector))continue;
      saveRepair(root,()=>item.append(...tail));item.after(...tail);
    }
    repairActorBlocks(root);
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
      // Une barre commencée sur l'arme peut se terminer après une
      // invocation K.O. Garder la première partie sur l'arme.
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
      // Les libellés sont ceux d'une autre fiche. Ne pas laisser un triplet
      // incomplet se faire avaler par le texte de la capacité précédente.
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
  function repairGroups(root){
    const doc=root.ownerDocument;
    const skip=n=>line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim();
    const separators=Array.from(root.querySelectorAll('div.combat-séparation,div.bestiaire-séparation')).filter(n=>active(n)&&!n.closest('li,ul,ol'));
    if(!separators.length)return;
    // Deux vitesses et l'initiative avant la première fiche : le trait vide
    // est ornemental. La vraie séparation reste soumise au contrôle des camps.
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
      // Les li chargés de la suite d'une fiche sont parfois des frères
      // de la barre. N'accepter que les li intégralement barrés.
      let end=frame;
      while(marked(end.nextSibling)||gap(end.nextSibling)&&marked(end.nextSibling.nextSibling))end=end.nextSibling;
      const source=range(frame,end),flat=[],saved=[];
      function collect(n){
        if(enclosed(n)&&n.firstChild.querySelector(vital)&&n.firstChild.querySelector(fast)){
          const children=Array.from(n.firstChild.childNodes);
          saved.push([n.firstChild,children]);flat.push(...children);
        }else if(gap(n)){
          const children=Array.from(n.childNodes);
          saved.push([n,children]);flat.push(...children);
        }else flat.push(n);
      }
      const raw=Array.from(bar.childNodes);
      raw.forEach(collect);source.slice(1).forEach(collect);
      const names=flat.filter(starts);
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
      // Sauvegarder les enveloppes d'origine avant de bouger le moindre
      // nœud. Même un échec au dernier combattant restitue le groupe entier.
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
  const questTitles=new WeakSet();
  function repairQuests(root){
    // L'Aura a parfois reçu la classe de Vitesse. Il faut une seconde ligne
    // Vitesse et des Dégâts distincts, dans une véritable fiche de combat.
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
      // Des balises em non fermées entourent parfois le séparateur et ses fiches.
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
      // Sur certains tours le span de l'intitulé contient tout le camp adverse.
      if(field.contains(value)){
        if(field.firstChild.nextSibling!==value||!field.querySelector(vital)||unsafe([field]))continue;
        const tail=Array.from(field.childNodes).slice(1);
        saveRepair(root,()=>field.append(...tail));
        field.after(...tail);
      }
      questTitles.add(title);
      saveRepair(root,()=>questTitles.delete(title));
      // Capacité volée isolée hors liste. Conserver le barré, le libellé et
      // l'annotation d'origine, y compris si le combattant est lui-même barré.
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
  // Anciens duels : libellés en gras, invocations en gris et listes sans <li>.
  // Chaque correction reste locale à une fiche complète sous un titre de combat.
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
        // Le simulateur retire « color » et neutralise fiche-champ en personnage.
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
  function saveRepair(root,revert){
    if(!repairs.has(root))repairs.set(root,[]);
    repairs.get(root).push(revert);
  }
  // Une liste mal fermée peut englober le bandeau adverse et le début
  // de la première fiche barrée. La capacité de celle-ci et les autres
  // fiches barrées sont alors deux frères du premier li.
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
    // Découper uniquement les lignes de fiches. Vérifier ensuite chacune
    // avec le lecteur habituel, y compris les capacités et les PV restants.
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
  // Un <li> sans fermeture a parfois avalé le séparateur et l'en-tête
  // suivant. N'en sortir que ce motif précis, jamais une liste structurée.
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
  function reject(root){
    restore(root);refused.add(root);
    return 0;
  }
  function incomplete(root){
    // Une ligne de vitesse ou de dégâts non rattachée signale une fiche
    // incomplète. Les mentions de stats en prose et les engins à PV seuls
    // ne sont pas des fiches de combattant.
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
  function enhance(root,{showLegend=false,fiche=false,legacyPartial=false}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length)return done.length;
    refused.delete(root);
    try{
      // Une citation non fermée dans class peut avaler le nom d’une capacité
      // et les récompenses. Ne jamais transformer le contenu de l’attribut en HTML.
      if(Array.from(root.querySelectorAll('li[class]')).some(li=>active(li.parentElement)&&
         /(?:<|&lt;)(?:em|strong|span|br|div)\b/i.test(li.getAttribute('class'))))return reject(root);
      if(!repairDuels(root)||repairLists(root)===false||repairGroups(root)===false)return reject(root);
      repairQuests(root);
      for(const list of root.querySelectorAll('ul,ol')){
        if(!active(list)||!is(step(list,'previousSibling'),header)||!/^capacités? spéciales?$/.test(trim(step(list,'previousSibling').textContent)))continue;
        const sep=Array.from(list.children).find(n=>is(n,'hr'));
        if(!sep||!Array.from(list.childNodes).slice(0,Array.from(list.childNodes).indexOf(sep)).every(n=>is(n,'li')||blank(n)||line(n))||
          !list.querySelector(':scope > li')||range(sep,list.lastChild).some(n=>is(n,'li,ul,ol')||n.nodeType===1&&n.querySelector(vital)))continue;
        const tail=range(sep,list.lastChild);
        saveRepair(root,()=>list.append(...tail));list.after(...tail);
      }
      const rules=Array.from(root.querySelectorAll(legacyRule)).filter(n=>active(n)||
        (is(n.parentElement,liSelector)&&active(n.parentElement.parentElement)));
      if(!fiche&&rules.length===2)openingRule(root,rules);
      if(rules.length){
        if(root.querySelector('.bestiaire-fiche')||rules.some(n=>!is(n,'div')||
           !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return reject(root);
        for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return reject(root);
      }
      const hunt=centeredHunt(root);
      const count=render(root,hunt,fiche,legacyPartial);
      if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return reject(root);
      if((!fiche&&count&&incomplete(root)&&!partialArchives.has(root))||(rules.some(n=>!ornaments.has(n))&&!partialArchives.has(root)))return reject(root);
      const cards=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
      for(const card of cards){
        const divider=originals.get(card)?.emptyBefore;
        if(divider&&!ornaments.has(divider)&&!partialArchives.has(root))return reject(root);
      }
      if(rules.length&&!partialArchives.has(root)){
        let members=0;
        for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
          if(originals.has(n))members++;
          else if(rules.includes(n)){if(!members)return reject(root);members=0}
        }
        if(!members)return reject(root);
      }
      if(!count&&repairs.has(root))return reject(root);
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen,cards,fiche);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
  // Dans les sujets ordinaires du répertoire, le titre est purement visuel.
  // Garder son contenu exact, y compris si aucun bloc de statistiques ne le suit.
  function titresFiche(root){
    for(const titre of root.querySelectorAll('.titre')){
      if(active(titre)&&!concealed(titre,root))decorate(titre,'data-fdc-title');
    }
  }
  function hasTitles(root){
    return Array.from(root.querySelectorAll('.titre[data-fdc-title]')).some(t=>ornaments.get(t)?.attr==='data-fdc-title');
  }
  // Le lanceur sur le forum est plus strict que le banc d'essai hors ligne.
  // L'ancienne liste d'aura pouvait rester ouverte jusqu'au récit du combattant.
  // Détacher le texte final, jamais un li ou le contenu d'un spoiler, sans réécrire les nœuds.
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
  // Un sujet, la liste exacte des messages et les seules règles autorisées.
  // Une adresse peut activer plusieurs règles. Aucune règle par défaut.
  const archiveTargets=[
    [1804,[53822,55430,56559,58827],'bonusBataille'],
    [2039,[62820,63078,65055,65401,65739,67167],'bonusDartiques'],
    [2445,[71147,71366,71578],'bonusKhali'],
    [2488,[72488,72746],'bonusKhali'],
    [3708,[102542,103269],'lectureFinale','captureFilet'],
    [3765,[104094],'lectureFinale'],
    [3772,[103740],'lectureFinale'],
    [3796,[104262],'lectureFinale'],
    [3912,[107206,107213,107270,107279],'lectureFinale'],
    [4098,[114023],'vynotyx','mirageEhawee'],
    [4098,[115023,115629,116192,116316],'vynotyx'],
    [4212,[112522,113819,114988],'diablotins'],
    [4212,[115550],'lectureFinale','fosse','atomise'],
    [4410,[118039,118207,119052],'mirageEhawee'],
    [4473,[118101],'mirageAra'],
    [4622,[123274],'lectureFinale'],
    [4626,[119919],'rejetonsImbriques','finRejetons'],
    [4626,[120045,120240,122970],'rejetons'],
    [4632,[119986],'lectureFinale'],
    [4771,[123269,123357,123851],'jeunesDiablotins'],
    [4840,[124496],'mirageEhawee','guerreFaction'],
    [4879,[125316,125439,126172,126916,127262],'lectureFinale'],
    [4883,[125614,126092,126898],'mirageAra'],
    [4888,[125615],'mirageAra'],
    [4894,[125327,126965],'lectureFinale'],
    [5181,[129198,129432,130976,133943,133947],'lectureFinale'],
    [5445,[133373,133472,133693,134825],'lectureFinale'],
    [5578,[135401],'lectureFinale','invocationPartielle'],
    [5581,[135440],'lectureFinale'],
    [6154,[151425],'finGig'],
    [6158,[146878,146905,146962,146970,146981],'lectureFinale'],
    [6221,[148050,148225],'lectureFinale'],
    [6244,[148581,148935,149035,149990,149995,150005],'lectureFinale','ficheCentree'],
    [6454,[151658,153523,154468],'listeCrepuscule'],
    [6957,[160279,161581,162909,163584],'listeAlyena'],
    [7024,[162468,162783],'listeGuivres'],
    [7260,[166660],'arene'],
    [7344,[167005,167199],'listeDuel'],
    [7349,[167080,169316],'listeClique'],
    [7364,[167305],'titreBloque'],
    [7377,[167696],'vaisseaux']
  ];
  const archiveIndex=new Map();
  for(const [topic,posts,...rules] of archiveTargets){
    for(const id of posts)archiveIndex.set(topic+'/p'+id,rules);
  }
  function archiveHas(root,rule){
    if(!root)return false;
    const topic=/^\/t([1-9]\d*)(?:p\d+)?(?:[-/#?]|$)/.exec(root.ownerDocument.location?.pathname||'')?.[1];
    if(!topic)return false;
    const post=root.closest('.post[id]')?.id;
    return archiveIndex.get(topic+'/'+post)?.includes(rule)===true;
  }
  // Un fragment ignoré peut jouxter deux fiches autonomes. Ces lecteurs
  // vérifient chaque nœud séparément et laissent le fragment sur place.
  function independentArchive(root){
    return !root.querySelector(archiveLayouts+','+combatCards);
  }
  // Une fiche déjà produite par cette instance est permise lors de la
  // lecture des suites. Une classe identique écrite à la main ne suffit pas.
  function archiveContext(root,rendered=false){
    return !!root&&root.matches('.postbody')&&!root.closest(excluded)&&
      !root.querySelector(archiveBlockers)&&
      Array.from(root.querySelectorAll(combatCards)).every(n=>rendered&&originals.has(n));
  }
  function exactTurn(root,rule,rendered=false){
    return archiveHas(root,rule)&&archiveContext(root,rendered);
  }
  // Les listes ouvertes de ces archives précises contiennent des fiches complètes.
  // Extraire seulement des nœuds publiés et conserver un retour strict à leur DOM d'origine.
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
    // Include the gap, never the description of the preceding ability.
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
  // Un li de terrain non fermé englobe parfois le titre et les deux fiches.
  // Ne dégager que ce tour identifié et les enveloppes d'italique purement structurelles.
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
    // Snapshot the original containers. Every original node returns to its original position on restore.
    saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);});
    first.after(...firstTail);
    const gap=()=>doc.createElement('br');
    function wrapper(r){if(!r.crossed)return r.parts;const span=doc.createElement('span'),bar=doc.createElement('strike');bar.append(...r.parts);span.append(bar);return [span]}
    // For the first row preserve the visible separator and the team line, including their original barring.
    if(rows[0].crossed){const r=rows[0];let shell=r.bar;while(shell.parentElement!==first.parentElement)shell=shell.parentElement;
      const moved=wrapper(r);shell.after(gap(),...moved,gap());
      if(!shell.textContent.trim()&&!shell.querySelector('dl,img'))shell.remove();
    }
    const rest=[];for(const r of rows.slice(1))rest.push(gap(),gap(),...wrapper(r));second.after(...rest);
    // Remove only emptied formatting shells (not markers, effects or text).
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
  // Deux balisages défectueux de Shelzee. Dans les deux cas, vérifier tous
  // les bords du bloc avant de déplacer le premier nœud.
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

    // L'autre enveloppe contient la liste et les deux adversaires. Seuls
    // les span neutres de la liste sont retirés. Conserver les puces elles-mêmes.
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
  // Un ancien duel peut n'avoir ni classe de séparation ni titre « Combat ».
  // Pour ce seul format, recouper les deux identités du titre, l'ordre des
  // camps et la fiche déjà lisible en face avant de normaliser le nom libre.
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

  // Réparer les anciens libellés seulement si un triplet complet dans le
  // même parent établit les limites. Aucun nombre n'est lu dans la prose.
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

  // Certains anciens messages laissent une fiche en fin d'effet. Ne pas
  // extraire un exemple cité, une liste imbriquée ou une phrase chiffrée.
  const actorExample=prefix=>/\b(?:exemples?|illustrations?|modèles?|simulations?)\b/i.test(
    prefix.map(n=>n.textContent).join(' '));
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

  // Une liste mal fermée peut se terminer au milieu du camp suivant.
  // Les triplets candidats sont vérifiés dans le message d'origine. Le
  // lecteur normal reste seul responsable de la construction des cartes.
  function repairActorBlocks(root){
    // Conserver le lecteur dédié des archives à structure ambiguë.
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
    // Un bloc de calcul du juge peut suivre une valeur déjà explicite.
    // Ne jamais consulter les nombres à l'intérieur de ce bloc.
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
    // Initiative nominative puis séparation dans la puce suivante.
    // Deux fiches enfouies dans une simple liste ne suffisent jamais.
    if(!pair.some(n=>!n.closest('li,ul,ol'))){
      const [a,b]=pair.map(n=>n.parentElement),intro=step(pair[0].previousElementSibling,'previousSibling');
      if(pair.length!==2||!is(a,liSelector)||!is(b,'li[class="capacité_spéciale_"]')||step(a)!==b||
         !is(a.parentElement,'div')||!is(intro,'em')||!visible(intro)||!intro.querySelector('a.mentiontag')||
         !/\bcommence le combat[.!]?$/i.test(intro.textContent.trim())||
         !rule(step(pair[1].previousElementSibling,'previousSibling')))return;
    }
    // Les balises vides de mise en forme entourent parfois chaque puce.
    // Ne jamais retirer un span portant un attribut ou un texte libre.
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
    // Une vraie séparation ou un « Compagnon : » marque la fin de la
    // liste de capacités. Aucune autre rubrique n'est franchie.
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
      if(!divider&&!intro&&!continuation&&!companion&&!(heads.length>=2&&heading(last))&&!rule(step(start))&&!box.querySelector('.combat-séparation'))continue;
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
      rememberChildren(root,item.parentNode,box);
      item.after(...tail);
    }
    repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule});
  }

  // Si le juge a rayé un camp entier, on garde la barre sur chaque
  // groupe et chaque en-tête. Les marqueurs de vitesse restent publiés.
  function repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule}){
    const names=new Set(Array.from(validRows.values(),r=>r.name));
    for(const first of root.querySelectorAll('span > :is(s,strike,del):first-child')){
      const frame=first.parentElement;
      if(!shell(frame)||!root.contains(frame)||!bar(frame.firstChild)||!visible(frame)||frame.closest('li,ul,ol,'+strike)||unsafe([frame]))continue;
      const inner=frame.firstChild,raw=Array.from(inner.childNodes);
      // Si la première barre se referme au milieu d'une liste, la
      // capacité suivante appartient encore au combattant barré.
      const item=inner.nextSibling;
      if(names.has(inner.firstChild)&&is(item,liSelector)&&bar(item.firstChild)&&Array.from(item.childNodes).slice(1).every(gap)&&
         !item.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li')&&names.has(step(item))&&
         visible(item)&&visible(item.firstChild)&&item.firstChild.querySelector('em')){
        rememberChildren(root,frame.parentNode,frame,inner);
        inner.append(item);frame.after(...Array.from(frame.childNodes).slice(1));continue;
      }
      if(!crossed(frame))continue;
      // Seules la vitesse et les actions sont rayées. Les PV en
      // toutes lettres restent ceux du juge, sans déduire un K.O.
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
      // Deux barres indépendantes de part et d'autre d'une mention de
      // décès explicite. La mention reste un nœud du message.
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
      if(rows.length<2||rows.length>40||!inner.querySelector('.spoiler,.combat-séparation')&&!is(raw[0],'em'))continue;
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
      // Une ambiguïté dans une seule ligne annule la scission entière.
      if(shells.every(s=>{
        const hp=s.querySelector(vital),card=hp&&parse(hp,root);
        return card?.crossed&&!card.partial&&card.nodes.length===1&&card.nodes[0]===s;
      }))saveRepair(root,reset);
      else reset();
    }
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
  // Statistiques du véhicule, non celles de son conducteur après l'abordage.
  // Le lecteur refuse de mêler l'Esquive à l'Aura et ne franchit pas le spoiler.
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
      // Les deux retours délimitent « Nom : », « Type : ... », puis les quatre valeurs.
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
      legend(root,cards.at(-1),markAbilities(cards),cards,false);refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }
  function enhancePostNative(root,{fiche=false,legacyPartial=false}={}){

    if(!root.matches('.postbody')||root.closest(excluded)||fiche&&!root.matches('div.postbody'))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length){if(fiche)titresFiche(root);return done.length}
    if(!fiche){
      repairDuelForms(root);
      repairStrikeForms(root);
      repairScopedNestedArena(root);
      repairScopedDirectTail(root);
      repairArchivePack(root);
      repairArchiveGroups420(root);
      normalizeArchiveFields(root);
      repairWrappedAbilities(root);
      repairArchiveActors(root);
      repairScopedPartialLists(root);
      repairCapture(root);
      repairArchiveExtras(root);
      repairLegacyWrapped(root);
      freeIllusion(root);
      repairOpponentTails(root);
      repairLegacyTerrain(root);
      repairAuraTail(root);
    }
    // Seuls les PV visibles constituent un indice. Le lecteur de chaque fiche
    // tranche ensuite le statut des valeurs révisées et des fragments masqués.
    const candidates=Array.from(root.querySelectorAll(vital)).filter(active);
    if(!candidates.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>active(n)&&deathText(n))){
      if(repairs.has(root))restore(root);
      if(fiche)titresFiche(root);return 0;
    }
    const heads=candidates.filter(n=>visibleMarker(n,root));
    // Les galeries de portraits créent ce repère directement dans l'aperçu.
    // Un message du forum ne doit jamais pouvoir s'en servir comme indice.
    const first=root.firstElementChild;
    const gallery=typeof script!=='undefined'&&script?.hasAttribute?.('data-simulateur')&&root.hasAttribute('aria-label')&&
      is(first,'span.titre[hidden]')&&!first.children.length&&first.textContent.trim()==='Combat';
    const proof=gallery||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      if(!visibleMarker(n,root))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return isCombatTitle(n.textContent)||(heads.length>=2&&(dashedEncounter(n)||versusNames(n,root)));
      return n.textContent.length<128 && official.test(trim(n.textContent.split(':')[0]));
    })||heads.some(v=>{
      const name=v.previousElementSibling;
      if(!bareName(name)||!visibleMarker(name,root))return false;
      const prior=step(name,'previousSibling');
      const match=prior?.nodeType===3&&prior.textContent.trim().match(plainTeam);
      return match && official.test(trim(match[1])) && (line(prior.previousSibling)||!prior.previousSibling);
    });
    // Les triplets complets ne servent qu'aux anciens séparateurs. En
    // l'absence de ces séparateurs, ne pas relire toutes les statistiques.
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
    if(!fiche&&!proof&&!(heads.length>=2&&captureProof(root))&&!legacyEncounter&&!centeredArchive&&!(heads.length>=2&&centeredHunt(root))){if(repairs.has(root))restore(root);return 0;}
    const count=enhance(root,{showLegend:!gallery,fiche,legacyPartial});
    if(!count&&!refused.has(root))restore(root);
    if(count&&centeredArchive)for(const n of separators){
      if(!visibleMarker(n,root))continue;
      const peers=Array.from(n.parentElement.children).filter(v=>originals.has(v)&&v.matches('[data-fdc]'));
      if(peers.some(v=>v.compareDocumentPosition(n)&4)&&peers.some(v=>v.compareDocumentPosition(n)&2)){
        decorate(n,'data-fdc-versus');compactEdges(n);
      }
    }
    if(fiche)titresFiche(root);
    return count;
  }

  // Les modifications provisoires restent locales au message. Restaurer les
  // mêmes objets, y compris les nœuds texte et les liens déjà écoutés.
  function rememberChildren(root,...parents){
    const snapshots=parents.map(p=>[p,Array.from(p.childNodes)]);
    saveRepair(root,()=>{for(const [p,nodes] of snapshots)p.replaceChildren(...nodes)});
  }
  // Un VS en gras ne sert de séparation que si les deux fiches renvoient à
  // des profils ou à des entrées du règlement, avec des triplets complets.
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
    // Un div de titre refermé juste après les PV peut couper le premier
    // combattant en deux. Limiter la reprise à cette frontière exacte.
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
    // Deux anciens modèles placent les dégâts avant la vitesse ou réutilisent
    // par erreur la classe de vitesse. Vérifier les deux adversaires à la fois.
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
      // Si les deux classes sont identiques, les deux noms et leur ordre
      // dans le titre doivent aussi confirmer cette structure de duel.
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
    // Une liste de capacités sans en-tête accompagne parfois chaque adversaire.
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
  // Un guillemet final introduit par l’ancien éditeur invalide ici toutes
  // les classes de la liste. Une ligne de Mirage ne doit pas devenir un acteur.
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
      // Ne pas confondre un malus périodique avec une valeur de base
      // absente. La marque ? n'est pas numérique pour le calcul d'équipe.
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
      if(![label,speed,damageLabel,damage].every(valid)||!colon(label)||!colon(damageLabel)||
         !line(label.previousSibling)||!line(damageLabel.previousSibling)||!/^vitesse$/i.test(trim(label.textContent))||
         !/^dégâts?$/i.test(trim(damageLabel.textContent))||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !/^\d/.test(speed.textContent.trim())||!/^\d/.test(damage.textContent.trim()))continue;
      // Dans ces duels le nom est lui-même une ancre du règlement ou la
      // cible d'un fragment. Garder l'ancre fonctionnelle dans les deux cas.
      if(is(label,header)&&is(damageLabel,header)){
        if(is(name,'span.bestiaire-nom[id]')&&name.attributes.length===2&&/^[a-z][\w-]{0,60}$/i.test(name.id)||
           is(name,'a[href]')&&name.attributes.length===1&&/^https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\w-]+$/i.test(name.getAttribute('href')))
          wrap(name,'bestiaire-nom');
        continue;
      }
      // Le juge a repris la classe de la race pour les deux intitulés,
      // ou simplement utilisé du gras. Jamais de conversion d'un mot isolé.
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
  // Un filet vide entre l'annonce et les camps peut précéder la première
  // fiche. Il n'est décoratif que si une deuxième opposition sépare déjà
  // deux camps complets et si le titre de combat est attesté.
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
  // Un juge peut barrer le couple nom/PV, la fiche entière ou seulement
  // l'aura. Aucun retrait ne doit être déduit d'un nombre positif isolé.
  function repairStrikeForms(root){
    if(!root.querySelector('strike,s,del')||!archiveContext(root)||!archiveProof(root)||!newFormatAllowed(root))return;
    for(const bar of root.querySelectorAll(strike)){
      const shell=bar.parentElement;
      if(bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.closest('li,ol,ul,s,strike,del')||
         !active(bar)||concealed(bar,root,true)||unsafe([bar])||shell.firstChild!==bar)continue;
      const name=bar.firstChild,sep=name?.nextSibling;
      let hp=sep?.nextSibling;
      if(!is(name,'strong,span')||name.children.length||!visibleMarker(name,root)||!name.textContent.trim()||
         name.textContent.length>100||siegeEngine(name.textContent)||sep?.nodeType!==3||!hp||hp!==bar.lastChild&&!is(hp,vital))continue;
      // Deux fautes de fermeture courantes. Ne pas interpréter le contenu
      // d'un attribut. Exiger zéro puis un triplet strict dans la même barre.
      const wrongTag=hp.localName==='strongclass="vitalité"'&&!hp.attributes.length;
      // Un parseur peut séparer l'entité &gt; en un deuxième nœud texte.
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
      // Seul le nom et ses PV ont été barrés. La valeur de base ou la
      // variation reste dans l'annotation, jamais dans le total de vitesse.
      if(bareName(name)&&ko(hp.textContent)&&/^\s*:\s*$/.test(sep.data)&&hp.nextSibling===bar.lastChild&&
         hp.nextSibling?.nodeType===3&&hp.nextSibling.data.trim().startsWith('(')&&ko(hp.textContent+hp.nextSibling.data)&&
         shell.lastChild===bar&&line(shell.nextSibling)&&is(step(shell),header)&&trim(step(shell).textContent)==='vitesse'&&stat(step(step(shell)))==='vitesse'){
        rememberChildren(root,hp,bar);hp.append(hp.nextSibling);continue;
      }
      if(!bar.querySelector(fast))continue;
      // La mise en forme d'un Rédempteur se ferme au début du bloc sans_br
      // et reprend indépendamment sur le titre et les puces.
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
  function archiveSubset(root){
    if(!archiveProof(root)||!independentArchive(root))return 0;
    // Un groupe mal fermé reste natif. Seules les cartes indépendantes, entièrement lisibles, sont déplacées.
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
      const states=markAbilities(cards);
      legend(root,cards.at(-1),states,cards,false);
      refused.delete(root);
      return cards.length;
    }catch(error){restore(root);throw error}
  }
  function enhancePostEstablished(root,{fiche=false}={}){
    const count=enhancePostNative(root,{fiche});
    if(count||fiche||!refused.has(root)||!root.matches('.postbody')||root.closest(excluded)||!independentArchive(root)||!archiveProof(root))return count;
    repairArchiveExtras(root);
    // Le second essai ne convertit que les cartes que le lecteur normal sait lire.
    // Deux triplets indépendants sont la preuve d'un combat, pas d'un inventaire.
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>archivedTriplet(n,root));
    if(heads.length<2){restore(root);refused.add(root);return 0;}
    return enhancePostNative(root,{fiche:false,legacyPartial:true})||archiveSubset(root);
  }

  // Archive reader. This is a last resort, after the ordinary parser has refused
  // a post. It consumes only three consecutive, independently attested stat lines.
  function readColoredArchives(root){
    if(!archiveContext(root))return 0;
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
    // Quelques duels écrivent seulement les deux noms et le tour dans le titre.
    const shortDuel=/^([^<>:\[\]\n]{1,70})\s+vs\s+([^<>:\[\]\n]{1,70})\s+[-–—]\s+tour\s*\d{1,3}$/i;
    function title(row){
      if(!row||row.nodes.length!==1)return null;
      const n=row.nodes[0],s=row.text;
      if(archiveMarkers.startsDuel(n)&&newFormatAllowed(root))return n;
      if(!is(n,archiveMarkers.titleSelector)||!visible(n)||!visibleMarker(n,root)||
         n.querySelector('img,ul,ol,li,form,script,style,.bestiaire-fiche')||s.length>200||
         /\bbestiaire\b/i.test(s))return null;
      const prefix=/^(?:\[[^\]\n]{1,30}\]\s*)*(?:début du combat|combat\b|duel\b|capture\b|tour\s*\d+\b)|^\[(?:capture|duel|combat|pnj|entraînement)\]/i;
      return prefix.test(s)||is(n,'div[align="center"]')&&shortDuel.test(s)&&newFormatAllowed(root)||is(n,'.titre,.titrerace')&&(isCombatTitle(s)||jcjTitle(s))?n:null;
    }
    const labelKind=s=>/^vitesse\s*:\s*$/i.test(s)?'vitesse':/^dégâts?\s*:\s*$/i.test(s)?'dégâts':'';
    // Une variante orthographique ou un point-virgule ne vaut que si la
    // classe ou la couleur de la valeur confirme la mesure, sans ambiguïté.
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
      const known=Array.from(row.nodes).map((n,i)=>({n,i,kind:stat(n),color:is(n,'font[color]')?n.getAttribute('color').toLowerCase():''})).filter(v=>v.kind||v.color&&archiveMarkers.knownColor(v.color));
      // At most one value-bearing element; note markup may not masquerade as another stat.
      let prefix='',value='',after=[],typed=false,source=null,lead=[];
      let matches=known.filter(v=>(v.kind===kind||!v.kind&&(archiveMarkers.hasColor(kind,v.color)||
        kind==='vitalité'&&archiveMarkers.hasColor('dégâts',v.color)&&(/^(?:0|0\s+vies?)$/i.test(v.n.textContent.trim())||ko(v.n.textContent))))&&
        exactValue(v.n.textContent,kind)&&numericLayer(v.n));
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
          if(!/^(?:\([^()]{1,110}\)|\[[^\[\]]{1,70}\]|[-+−]\s*\d[\d .,]*%?(?:\s*\/\s*t(?:our)?)?)\s*$/iu.test(t)&&
             !(kind==='vitalité'&&/^(?:miasme\s*:\s*[-−]\s*\d{1,8}\s*\/\s*t(?:our)?\.?|empoisonné\s*[-–—:]\s*perd\s+\d+\s*(?:de vitalité\s*)?\/\s*t(?:our)?|ressuscitée? par (?:la |le |l['’])?[\p{L}’' -]{1,55}|perdra\s+\d+\s+de vie [aà] la fin du tour)$/iu.test(t)))return null;
          if(suffix.some(v=>v.nodeType===1&&v.querySelector?.('br,div,ul,li,dl,script,form')))return null;
          after=suffix.map(archiveCopy);
        }
      }else if(!matches.length&&!known.length){
        // An explicitly written death or one uncoloured numeric line can be
        // admitted only alongside two other typed, valid lines.
        const m=/^(.{1,130}:)\s*([^:]*)$/u.exec(row.text);
        if(!m||!exactValue(m[2],kind))return null;
        prefix=m[1].trim();value=m[2];lead=row.nodes.slice();
      }else return null;
      if(kind==='vitalité'){
        if(!/:\s*$/.test(prefix)||!nameOK(archiveName(prefix.replace(/\s*:\s*$/,'').trim())))return null;
      }else if(labelKind(prefix)!==kind){
        if(hasExample||!typed||known.length!==1||!variantLabel(prefix,kind))return null;
      }
      const val=doc.createElement('strong');
      val.className=source&&stat(source)===kind?source.className:kind;
      val.textContent=value;
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts';
      return {kind,val,label,after,typed,source,prefix,lead,mismatch};
    }
    function makeName(h){
      let display=archiveName(h.prefix.replace(/\s*:\s*$/,'').trim());
      const name=doc.createElement('strong');
      const original=h.lead.find(n=>is(n,'strong[class]')&&trim(n.textContent)===trim(display));
      name.className=original&&bareName(original)?original.className:'personnage';
      // Le profil peut être entouré d'une balise de race ou d'une emphase.
      // L'identité repose toujours sur le texte, jamais sur le numéro de profil.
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
    // Rubriques anciennes après un triplet confirmé. Le séparateur d’origine
    // reste visible et les spoilers de decks restent en dehors de la carte.
    function writtenPowers(seq,index,rowEnd){
      const first=seq[index],start=first?.nodes[0];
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
    // Les effets du groupe peuvent suivre une première liste de capacités.
    // Garder leur propre intitulé, sans confondre deux combattants voisins.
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
    // Une liste BBCode non interprétée peut finir sans balise de fermeture.
    // Ne jamais prendre de texte libre pour une puce, ni traverser un bloc.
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
      // Le bloc des decks est opaque. Garder les nœuds de Forumactif et
      // rattacher uniquement les effets placés juste après, s'ils existent.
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
      // Dans certaines anciennes listes, le navigateur laisse un li barré et
      // un li intact dans le même span. Ne pas barrer les puces suivantes.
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
      // Hors d'une liste, exiger un marqueur de règle et une fin de bloc
      // identifiable. Ne pas avaler de dialogue ou de commentaire adjacent.
      if(!first.nodes.every(safeSkill)||first.text.length>1000)return;
      const own=first.text,rows=[];
      const add=row=>rows.push({...(oldBonusEntry(row.text)||legacyStateFlags(row.text)),parts:row.nodes.map(archiveCopy)});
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
    function oldAbilityTail(seq,index,rowEnd){
      let last=rowEnd,partial=false;
      const list=seq[index]?.nodes.length===1&&seq[index].nodes[0];
      if(canList(list))return {last:list,list,label:capLabel(),none:false};
      const first=seq[index];
      if(first&&/^\s*(?:bonus|capacités? spéciales?)\s*:\s*$/i.test(first.text)&&
         first.nodes.every(safeSkill)&&seq[index+1]?.nodes.length===1&&canList(seq[index+1].nodes[0]))
        return {last:seq[index+1].nodes[0],list:seq[index+1].nodes[0],label:capLabel(),none:false};
      // Un exemple cité ou masqué qui suit la fiche n'est pas son bonus.
      if(first?.nodes.length===1&&(is(list,'blockquote,q,pre,code,.quote,.quotecontent')||displayHidden(list)))
        return {last,none:true};
      // L’ancien éditeur indente parfois les italiques avec des espaces insécables.
      const firstContent=first?.nodes.find(n=>n.nodeType!==3||n.data.trim());
      const implicit=!!first&&is(firstContent,'i,em')&&/^[^:]{1,100}:\s*\S/u.test(first.text)&&first.nodes.every(safeSkill);
      if(!isCap(first)&&!implicit)return {last,none:true,partial:!!(first?.text&&
        !title(first)&&!archiveHealth(first)&&/^[^:]{1,90}:\s*\S/.test(first.text)&&
        !/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)/i.test(first.text))};
      const underline=first.sideLabel;
      if(!implicit&&!underline&&(!first.nodes.length||first.nodes[0].nodeType!==3||!capPrefix.test(first.nodes[0].data)))return {last,none:true,partial:true};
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
        }else if(j===index&&!implicit)contents[0].data=contents[0].data.replace(capPrefix,'');
        const t=text(contents).trim();
        if(!t){if(j===index){last=row.nodes.at(-1);continue}break;}
        // Continuations must look like an explicit ability, never a free RP line.
        if(j!==index&&!/^[^:]{1,100}:\s*\S/u.test(t)&&!is(row.nodes[0],'i,em,span,s,strike,del')){partial=true;break}
        const li=doc.createElement('li');
        // A historical line without an explicit class is a basic capability.
        // Keep barring and status wording as published; do not infer immunity.
        li.append(...contents);
        const state=/[\[{]\s*(utilisé(?:e)?|bloqué(?:e)?(?: par [^\]}]{1,60})?|inacti(?:f|ve)|imblocable)\s*[\]}]\s*$/i.exec(t)?.[1]?.toLowerCase();
        if(state)li.className='capacité_spéciale '+(state.startsWith('utilis')?'utilisée':state.startsWith('bloqu')?'bloquée':state.startsWith('inacti')?'inactive':'imblocable');
        else if(li.querySelector(strike)||li.querySelector('[style*="line-through"]'))li.className='fdc-archive-unclassified';
        rows.push(li);last=row.nodes.at(-1);
      }
      if(partial)return {last:rowEnd,none:true,partial:true};
      if(!rows.length)return {last,none:true};
      const ul=doc.createElement('ul');ul.append(...rows);
      return {last,list:ul,label:capLabel(),none:false};
    }
    function abilityTail(seq,index,rowEnd){
      const legacy=writtenPowers(seq,index,rowEnd)||extraBonus(seq,index);
      if(legacy)return legacy;
      const old=oldAbilityTail(seq,index,rowEnd);
      if(!old.partial)return old;
      const battle=exactTurn(root,'bonusBataille'),dart=exactTurn(root,'bonusDartiques'),
        khali=exactTurn(root,'bonusKhali');
      if(!battle&&!dart&&!khali)return old;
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
        // L'intitulé de talent reste affiché dans sa couleur et dans sa position.
        const talent=explicit&&rows.length&&is(contents[0],'font[color]')&&
          /^\[talent caché\]$/i.test(contents[0].textContent.trim())&&is(contents[2],'i,em');
        const a=oldBonusEntry(talent?t.slice(contents[0].textContent.length).trim():t,spoiler(seq[j+1]));
        if(!a)return old;
        rows.push({...a,parts:contents});
      }
      if(!limit(seq[j])||!rows.length&&!opaque.length)return old;
      return {last,none:!rows.length,rows,label:capLabel(),partial:false,opaque,interstitial};
    }
    function capLabel(){const n=doc.createElement('span');n.className='bestiaire-champ';n.textContent='Capacités spéciales';return n;}
    // Les bonus d'attaque intitulés « Vitesse » ne sont pas un champ de fiche.
    const speedLine=s=>/^vitesse\s*:/i.test(s)&&!/^vitesse\s*:\s*(?:peut (?:attaquer|lancer|taper)|attaque|tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(s);
    // Un titre JcJ doit désigner les deux combattants, dans l'ordre et de
    // part et d'autre d'une séparation visible. Le sigle seul ne suffit pas.
    const jcjTitle=s=>/^\[jcj\]\s*([^<>\[\]:]{1,100})\s+contre\s+([^<>\[\]:]{1,100})$/i.exec(s);
    function confirmedDuel(heading,duel,rows){
      const pair=rows.filter(r=>r.archiveHeading===heading);
      if(pair.length!==2||key(duel[1])===key(duel[2])||
         pair.some((r,i)=>r.nodes[0].parentNode!==heading.parentNode||key(r.name.textContent)!==key(duel[i+1])))return false;
      return range(pair[0].nodes.at(-1),pair[1].nodes[0]).some(n=>
        opposition(n)&&visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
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
        // Le récit du tour peut finir contre le titre en couleur, sans
        // retour. Exiger une annonce d’initiative distincte juste après.
        const [prose,banner]=row.nodes;
        if(row.nodes.length===2&&prose.nodeType===3&&/[.!?]\s*$/.test(prose.data)&&clean(prose)&&
           is(banner,'font[color]')&&!banner.children.length&&banner.attributes.length===1&&
           /^combat\s*:\s*[^/:]{1,80}\s*\/\s*[^/:]{1,80}$/i.test(banner.textContent.trim())&&
           raw[i+1]?.nodes.length===1&&is(raw[i+1].nodes[0],'div[align="center"]')&&
           visibleMarker(raw[i+1].nodes[0],root)&&/^l['’]équipe [a-z] commence le combat\.?$/i.test(raw[i+1].text)){
          result.push({block,nodes:[prose],text:prose.data.trim()},{block,nodes:[banner],text:banner.textContent.trim()});
          continue;
        }
        // Un combattant tombé peut être grisé en entier. Garder l'enveloppe
        // d'origine et ne jamais raccorder son contenu à une ligne extérieure.
        if(is(n,'font[color]')&&n.attributes.length===1&&/^(?:grey|gray)$/i.test(n.getAttribute('color'))&&
           visible(n)&&is(n.firstChild,'strong')&&n.querySelector('br')){
          const sub=lines(n),gap={block:n,nodes:[],text:''};
          if(sub.length>=3&&/:\s*(?:d\])?morte?\b/i.test(sub[0].text)&&
             /^vitesse\s*:/i.test(sub[1].text)&&/^dégâts?\s*:/i.test(sub[2].text)){
            result.push(gap,...sub,gap);continue;
          }
        }
        // Une ligne de présentation n'est pas une statistique. N'accepter le
        // saut avant les PV qu'après la mention « corps réceptacle ».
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
    // Dans le format « Équipe A : Nom », les PV seuls suivent le nom.
    // Les deux noms doivent correspondre au titre, dans le même ordre.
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
      // Si l'ouverture de couleur est restée en texte brut juste devant
      // le nom, l'écarter de l'identité sans la retirer du message.
      if(row.nodes.length===3&&first.nodeType===3&&/^\s*\[color:[0-9a-f]{4,8}=gr[ae]y\s*$/i.test(first.data)&&
         is(sep,'strong')&&n.nodeType===3&&/^\s*:\s*morte?\s*$/i.test(n.data)){
        const hp=field({...row,nodes:[sep,n],text:text([sep,n]).trim()},'vitalité');
        if(hp)return {...hp,start:sep};
      }
      if(row.nodes.length!==3||!is(first,'strong')||sep?.nodeType!==3||!is(n,'font[color]')||
         n.children.length||n.attributes.length!==1||!archiveMarkers.hasColor('dégâts',n.getAttribute('color').toLowerCase())||
         !row.nodes.every(v=>clean(v)))return;
      // Restes de balise et notes de défaite. Ne rien réécrire à
      // l'écran et ne jamais déduire une mort de la seule couleur rouge.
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
    // Une vitesse de la mauvaise couleur et des PV en texte brut ne valent
    // pas deux témoins. Exiger une fiche sœur numérotée, de même série,
    // avec les deux valeurs identiques et leurs couleurs non ambiguës.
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
    const rows=[],headings=new Set(),counts={speed:0,damage:0};
    for(const block of blocks){
      const seq=duelSides(archiveLines(block));let proof=null;
      const firstProof=seq.findIndex(r=>title(r));
      if(firstProof>=0)for(const r of seq.slice(firstProof+1)){
        // Le textContent d'un ensemble barré commence aussi par « Vitesse ».
        // Compter ses vraies lignes une seule fois, même si le groupe est refusé.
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
            // Preserve a whole-list strike in the HUD; the source stays intact.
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
        // A completely modern native triplet is not a reason to run this fallback.
        const colored=[hp,speed,damage].some(f=>is(f.source,'font[color]'));
        const underlined=[a,b].some(r=>r.nodes.some(n=>is(n,'u')&&/^(?:vitesse|dégâts?)$/i.test(trim(n.textContent))));
        if(!colored&&!underlined&&![hp,speed,damage].every(f=>!!f.source&&stat(f.source)===f.kind))continue;
        const end=b.nodes.at(-1),tail=crossed?{...crossTail,last:crossed}:abilityTail(seq,i+3,end);
        const nodes=range(hp.start||row.nodes[0],tail.last);
        if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n.matches(protectedBlock)&&!tail.opaque?.includes(n)))continue;
        const name=makeName(hp);
        rows.push({...name,archiveSide:row.side,health:hp,fields:[speed,damage],nodes,parents:crossed&&tail.interstitial?.length?[bar]:[],
          out:!!crossed||hp.death||ko(hp.val.textContent),
          none:tail.none,list:tail.list,label:tail.label,rows:tail.rows,interstitial:tail.interstitial,partial:tail.partial,archiveHeading:proof,legacyWitness:colored||underlined});
        headings.add(proof);i+=crossed?1:2;
      }
    }
    if(rows.length<2||!rows.some(r=>r.legacyWitness))return 0;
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
    // Some historical turns have several snapshots. Never combine or recalculate
    // teams, and never move the original speed summaries or separators.
    if(counts.speed>rows.length||counts.damage>rows.length||rows.some(r=>r.partial))partialArchives.add(root);
    try{
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(used.has(n)||!root.contains(n)||Array.from(used).some(x=>x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      const cards=rows.map(buildArchive);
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
      legend(root,cards.at(-1),markAbilities(cards),cards,false);
      refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }

  // Ces archives admettent des formes trop ambiguës pour le lecteur courant.
  // Un séparateur peut être englouti par une puce mal fermée. Il ne prouve
  // rien seul dans une capacité. Vérifier aussi le bandeau hors de la liste.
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
    // Une réédition d'un tour connu peut avoir remplacé le duel par un texte.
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
      // A printed change is not an additional combatant or a new value.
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
      // Bounded auxiliary lines: the published label and its value must both exist.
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
    // Deux anciens formats ciblés ont un titre de fiche ou de capture.
    // Ne jamais abaisser la preuve commune, ni changer les adresses reconnues.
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
    // Move only the suffix starting at a verified native fighter or a known
    // separator. Keep the ability/terrain prose ahead of it in its own node.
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
      // A crossed shell is preserved as a shell, not turned into active prose.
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
        // Don't keep an empty synthetic bullet. All original nodes remain in snapshots.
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
      // A label in a sans_br box or an old run of dash/star lines has a bounded
      // list; convert only the list, preserving original markup and state words.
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
        // Keep the entire spoiler as a visible native control, not a list of cards.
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
        // Do not eat a second native actor when moving a list.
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
      // Une rubrique libre après plusieurs combattants et une invocation
      // ne désigne pas nécessairement cette dernière. Garder les puces
      // dans un groupe autonome si la totalité de la rubrique est bornée.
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
      legend(root,cards.at(-1),markAbilities(cards.concat(independent)),cards,false);
      refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }
  // Un style du forum peut dépendre de la position de la statistique dans
  // le message. Une fois déplacée dans une carte, elle a déjà perdu ce contexte.
  // Une sonde ne vit que pendant une série de lectures sans écriture dans le DOM.
  function themeMask(root,source=false){
    const doc=root?.ownerDocument,view=doc?.defaultView;
    if(!root?.isConnected||!view?.getComputedStyle)return;
    // Un lecteur HTML hors navigateur peut n’avoir ni thème ni moteur de mise en page.
    if(!view.matchMedia&&!doc.querySelector('style:not([data-duralas-pilote]),link[rel~="stylesheet"]'))return;
    const cache=new WeakMap();
    return function masked(node){
      const path=[];
      let hidden=false;
      for(let n=node;n;n=n.parentElement){
        if(cache.has(n)){hidden=cache.get(n);break}
        path.push(n);
        const css=view.getComputedStyle(n);
        // Les corrections balisées et les styles en ligne ont leur propre
        // lecteur. Après conversion le HUD barre lui-même les noms K.O.,
        // mais une vitesse barrée reste impropre à la somme.
        const crossed=css.textDecorationLine?.includes('line-through')&&
          !is(n,strike)&&!/line-through/i.test(n.getAttribute('style')||'')&&
          (source||n.closest('.vitesse')&&!n.closest('[data-retired]'));
        // display:contents ne crée pas de boîte, mais conserve un texte lisible.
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
  // Identifier aussi les repères sans classe et la partie textuelle des anciens bandeaux.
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
    // Une ancienne puce non fermée peut contenir le début d’un combat.
    // readTrapped en extrait les statistiques avant le rendu ordinaire.
    return !is(zone,liSelector)||zone.closest('ul,ol,'+untouched)||!zone.querySelector(vital);
  }
  function beforeReading(root,options,read){
    const masked=themeMask(root,true);
    if(!masked||root.closest(excluded)||Array.from(root.querySelectorAll('[data-fdc]')).some(el=>originals.has(el)))
      return read(root,options);
    if(masked(root))return 0;
    const details=[];
    // Les zones réservées et les attributs natifs ont leurs propres règles.
    // Ne jamais lancer une réparation d’archive sur un champ caché par le thème.
    for(const n of root.querySelectorAll(themeFields+',span,em,i,b,strong,img,u,center,div[align],div[style]')){
      if(!themeCandidate(n)||outsideReading(n)||displayHidden(n))continue;
      if(masked(n))return 0;
      for(const child of n.querySelectorAll('*')){
        if(!child.textContent.trim()||displayHidden(child)||outsideReading(child)||!masked(child))continue;
        // La fiche du juge propose un détail au survol. Il doit rester
        // masqué dans sa nouvelle position et ne jamais fournir un total.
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
    if(masked(el))return true;
    for(const child of el.querySelectorAll('*')){
      if(child.textContent.trim()&&masked(child))return true;
    }
    return false;
  }
  // Une seule lecture du fil d'Ariane par message, même sur les longs tours.
  // Une prévisualisation ultérieure peut appartenir à un autre forum.
  let currentForums;
  function enhancePost(root,options){
    if(displayHidden(root))return 0;
    const previous=currentForums;
    currentForums={document:root.ownerDocument,paths:filsAriane(root.ownerDocument)};
    try{return withRawProtection(root,()=>readPost(root,options))}
    finally{currentForums=previous}
  }
  function readPost(root,{fiche=false}={}){
    const count=enhancePostEstablished(root,{fiche});
    if(count||fiche||!root.matches('.postbody')||root.closest(excluded))return count;
    if(repairs.has(root))restore(root);
    const vessels=scopedVessels(root);if(vessels)return vessels;
    const archived=root.querySelector('font[color],u')?readColoredArchives(root):0;
    if(archived)return archived;
    return scopedArchive(root);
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
  // Ces aides de lecture ne sont exposées qu’aux outils de prévisualisation.
  const previewAPI=script.hasAttribute?.('data-simulateur')?{
    isHidden:n=>hiddenElement(n,n.getAttribute('style')||''),
    isReserved:n=>n.matches(untouched),
    isAbilityClass:name=>typeof name==='string'&&powerTokens.has(name.normalize('NFC').toLowerCase()),
    abilityClasses,setAbilityClasses,
    abilityClassesFor:item=>powerClasses.get(ornaments.has(item)&&item.dataset.fdcState||abilityState(item))||''
  }:{};
  global.DuralasHUD=Object.freeze({...previewAPI,
    enhance:(root,options)=>beforeReading(root,options,enhance),
    enhancePost:(root,options)=>beforeReading(root,options,enhancePost),
    hasTitles,restore,refused:root=>refused.has(root),compare,portrait,key,tune,identify,getProfile,toneDefaults});
})(window);

    return window.DuralasHUD;
  }
  // Le simulateur partage le lecteur et le registre du forum, sans parcourir la page.
  if(script.hasAttribute?.('data-simulateur')){
    script.duralasPreview=(registre,base,revision)=>moteur(lireRegistre(registre,https(base),revision),registre.opacity);
    return;
  }
  script.duralasStart=async function(base,revision){
    if(enCours)return false;
    const type=typePage(),fiche=type==='fiche',cheminInitial=location.pathname;
    if(!type||!candidat(fiche))return false;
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
        if(!await ficheOrdinaire(controleur.signal))return false;
        clearTimeout(delai);
      }
      controleur=new AbortController();
      delai=setTimeout(()=>controleur.abort(),8000);
      async function charger(chemin){
        const r=await fetch(fichier(racine,chemin,revision),{
          mode:'cors',credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',
          redirect:'error',signal:controleur.signal
        });
        verifier(r.ok);
        return r;
      }
      const [css,registre]=await Promise.all([
        charger('hud.css').then(r=>r.text()),
        charger('data/portraits.json').then(r=>r.json())
      ]);
      verifier(!controleur.signal.aborted&&typeof css==='string'&&!/^\s*</.test(css));
      verifier(css.trimEnd().endsWith('/* duralas-hud:2.6 */')&&css.includes('div[data-fdc]')&&css.includes('.fdc-head')&&css.includes('.fdc-stats'));
      const portraits=lireRegistre(registre,racine,revision);
      // Vérifier à nouveau au retour du réseau, avant de toucher à la page.
      if(location.pathname!==cheminInitial||typePage()!==type)return false;
      hud=moteur(portraits,registre.opacity);
      style=document.createElement('style');
      style.setAttribute('data-duralas-pilote','2.6');
      // Une feuille liée résout ses URL depuis hud.css. Injectée sur le
      // forum, elle doit toujours viser les ressources du site du HUD.
      const assets=new URL('assets/',racine).href;
      style.textContent=css.replaceAll('url("assets/',()=>'url("'+assets);
      document.head.append(style);
      verifier(style.sheet?.cssRules?.length);
      let total=0;
      for(const post of document.querySelectorAll('.postbody')){
        if(!eligiblePost(post))continue;
        visites.push(post);
        total+=hud.enhancePost(post,{fiche});
      }
      if(!total&&!(fiche&&visites.some(post=>hud.hasTitles(post)))){style.remove();return false}
      window.DuralasHUD=hud;
      return true;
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
