/* Dùralas • moteur de lecture V2.6. Seul le lanceur déclenche le rendu. */
(function(script){
  'use strict';
  if(!script)return;
  let enCours=false;
  function autorise(){
    if(window.DuralasHUD||document.querySelector('[data-duralas-pilote]'))return false;
    for(const a of document.querySelectorAll('.nav a[href],a.nav[href]')){
      if(a.closest('.postbody'))continue;
      if(/(?:^|\/)f(?:2|67|46|342)(?:[-/?#]|$)/.test(a.getAttribute('href')))return false;
    }
    return true;
  }
  // Même triplet minimal que dans le lecteur. La détection définitive appartient à enhancePost.
  function candidat(){
    for(const post of document.querySelectorAll('.postbody')){
      if((post.querySelector('strong.vitalité,span.vitalité')||/mort/i.test(post.textContent))&&
         post.querySelector('strong.vitesse,span.vitesse')&&
         post.querySelector('strong.dégâts,span.dégâts'))return true;
    }
    return false;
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
  const excluded = [
    'code','pre','blockquote','q','textarea','form','script','style','template',
    '[contenteditable]:not([contenteditable="false"])','.signature','.sig','.postprofile',
    '.quote','.quotecontent','.spoiler','.post-signature','.signature_div','.postprofile-info','.bestiaire-fiche','.fiche-personnage','.profil','.codebox','.code','.spoiler_content','.FdCCode',
    '.FdCBase','.FdCVahresh','.CV56','.dr56','[data-fdc]','[data-fdc-team]',
    '.capacité_spéciale','.capacité_spéciale_active','.capacité-spéciale','[data-fdc-ignore]'
  ].join(',');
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
      const current=identify(art.parentElement.dataset.personnage);
      if(current===id||shared){
        const profile=getProfile(current);
        if(profile)displayArt(art,profile);
      }
    });
  }
  const originals = new WeakMap();
  const stats=['vitalité','vitesse','dégâts','aura','absorption'];
  const header='span.bestiaire-champ', strike='s,strike,del';
  const is=(n,selector)=>n?.nodeType===1 && n.matches(selector);
  const line=n=>is(n,'br');
  const blank=n=>n?.nodeType===8 || (n?.nodeType===3 && /^[\s:]*$/.test(n.data));
  const trim=s=>key(s).replace(/\s*:\s*$/,'');
  const ko=s=>/^(?:k\s*\.?\s*o\.?(?:\s*\([+\-−]\s*\d+\s*\/\s*t(?:our)?\))?|mort(?:e)?)$/i.test(s.trim());
  const separator=n=>n?.nodeType===3 && /^\s*\[(?:\s*=){2,}\s*\]\s*$/.test(n.data);
  const bad='[data-fdc-ignore],[contenteditable]:not([contenteditable="false"]),form,script,style,template,.signature,[data-fdc],.FdCBase,.FdCVahresh,.CV56';
  const vital='strong.vitalité,span.vitalité', fast='strong.vitesse,span.vitesse';
  function step(node,dir='nextSibling'){
    let n=node?.[dir];
    while(n && (line(n)||blank(n))) n=n[dir];
    return n;
  }
  function stat(n){
    if(!is(n,'strong,span')||!n.textContent.trim())return '';
    const types=stats.filter(t=>n.classList.contains(t));
    return types.length===1 ? types[0] : '';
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
    if(!el.querySelector(strike))return el.textContent.trim();
    const clone=el.cloneNode(true);
    clone.querySelectorAll(strike).forEach(n=>n.remove());
    return clone.textContent.trim();
  }
  function bareName(n){
    return is(n,'strong[class]') && key(n.textContent) && !stats.some(s=>n.classList.contains(s)) && !is(n,'.bestiaire-champ,.equipe');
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
  // Les balises d'un K.O. peuvent englober le nom seul ou le couple nom + PV.
  function heading(hp,root,hunt){
    let start=hp.previousElementSibling, end=hp, name=start, role=null;
    if(!start)return;
    if(is(start,header))return tournamentHeading(hp,start);
    // Un retour Forumactif entre le nom et les PV ne doit pas masquer le nom.
    // N'accepter qu'un seul retour neutre et un seul deux-points.
    if(line(start)){
      const prev=start.previousElementSibling;
      if(start.attributes.length||!bareName(prev)||step(prev)!==hp||
         !/^\s*:\s*$/.test(range(prev,hp).slice(1,-1).map(n=>n.textContent).join('')))return;
      name=start=prev;
    }
    // Dans certaines anciennes fiches le rôle est entre le nom et les PV.
    if(is(start,'strong,em')&&!start.children.length&&/^(PNJ|Invocation)$/i.test(start.textContent.trim())&&
       start.previousSibling?.nodeType===3&&/^\s*\{\s*$/.test(start.previousSibling.data)&&
       start.nextSibling?.nodeType===3&&/^\s*\}\s*:\s*$/.test(start.nextSibling.data)&&
       start.previousSibling.previousSibling===start.previousElementSibling&&start.nextSibling.nextSibling===hp){
      role=start;
      name=start=start.previousElementSibling;
      if(!is(name,'strong')||!key(name.textContent)||stat(name)||is(name,'.equipe,.bestiaire-champ'))return;
    }else if(step(start)!==hp)return;
    // Un nom libre sans classe peut ouvrir une fiche complète dans un combat attesté.
    // Un nom en gras ne suffit jamais à lui seul à déclencher le HUD.
    const plain=!role&&is(name,'strong')&&!name.attributes.length&&!name.children.length&&
      name.textContent.trim().length>0&&name.textContent.length<=100&&
      name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&name.nextSibling.nextSibling===hp&&
      (hunt?.contains(name)||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe')).some(active)||
       name.parentElement.querySelectorAll('div.titrerace').length>=2&&
       Array.from(name.parentElement.querySelectorAll('.titre')).some(n=>active(n)&&combatTitle.test(n.textContent)));
    const out=ko(effective(hp));
    const parents=[];
    if(!role&&!plain&&!bareName(name)){
      if(!out)return;
      while(is(name,'span,strike,s,del') && name.children.length===1 &&
          Array.from(name.childNodes).every(n=>n.nodeType===1||blank(n))){
        parents.push(name);name=name.firstElementChild;
      }
    }
    if((!role&&!plain&&!bareName(name))||name.closest(excluded))return;
    const crossed=start.parentElement;
    if(is(crossed,strike)&&is(crossed.parentElement,'span')&&!crossed.attributes.length&&
       !crossed.parentElement.attributes.length&&crossed.parentElement!==root&&
       !crossed.parentElement.closest(strike)&&crossed.firstElementChild===start&&
       crossed.parentElement.children.length===1&&
       Array.from(crossed.parentElement.childNodes).every(n=>n===crossed||blank(n))&&
       crossed.querySelector(fast)){
      const down=out||effective(hp)==='0';
      return {start,end,name,out:down,retired:!down,role,parents,crossed};
    }
    while(end.parentElement && end.parentElement!==root &&
      is(end.parentElement,'s,strike,del,span') &&
      end.parentElement.firstElementChild===start && end.parentElement.lastElementChild===end &&
      Array.from(end.parentElement.childNodes).every(n=>n===start||n===end||blank(n))){
      start=end=end.parentElement;
      parents.push(start);
    }
    if(start.parentElement?.closest(strike)||(!out&&parents.some(el=>is(el,strike))))return;
    return {start,end,name,out,parents,role};
  }
  const labels={
    vitesse:/^vitesse$/, 'dégâts':/^dégâts?$/, aura:/^aura(?: exaltée| gardienne)?$/, absorption:/^absorption(?: de dégâts)?$/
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
      if(is(n,'i.icon')||is(n,'*')&&n.querySelector('.vitalité,.vitesse,.dégâts,.aura,.absorption,.bestiaire-champ,br,hr,ul,li,div'))break;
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
  function readField(val,label,kind){
    const after=notes(val);
    if(kind==='vitalité'&&!after.length){
      // Certains parseurs fragmentent les espaces insécables précédant [Paralysé].
      let tag=val.nextSibling;
      while(tag?.nodeType===3&&!tag.data.trim())tag=tag.nextSibling;
      if(tag?.nodeType===3&&/^\s*\[[^\[\]\n]{1,70}\]\s*$/.test(tag.data)&&!separator(tag)&&
         line(tag.nextSibling))after.push(...range(val.nextSibling,tag));
    }
    return {val,label,kind,after,end:after[after.length-1]||val};
  }
  // Un libellé complet et isolé vaut « aucune ». Ne pas absorber une
  // annotation, une image ou un lien qui suivrait le texte.
  const noSkills=/^\s*:?\s*(?:aucun(?:e|es)?(?:\s+(?:capacit[ée]s?(?:\s+spéciales?)?|bonus))?|néant)\s*\.?\s*$/iu;
  const marker=t=>noSkills.test(t)||/^\s*:?\s*(?:\.{2,}|…|\/|[-–—]|aucune\.?)\s*(?::\s*(?:\.{2,}|…|\/)?)?\s*$/i.test(t);
  const liSelector='li.capacité_spéciale,li.capacité_spéciale_active,li.capacité-spéciale';
  const legacyTag=n=>is(n,'span.fdc-legacy-line')||/^li=(["'])capacité-spéciale\1$/iu.test(n?.localName||'');
  const star=n=>n?.nodeType===3&&/^\s*\*\s*$/.test(n.data);
  const simpleTitle=n=>is(n,'em')&&!n.children.length&&!!n.textContent.trim();
  const description=n=>n?.nodeType===3&&/^\s*:\s*\S/.test(n.data);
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
        const plain=simpleTitle(head)&&description(desc);
        const struck=is(head,'span')&&head.childNodes.length===1&&is(head.firstChild,strike)&&
          head.firstChild.childNodes.length===2&&simpleTitle(head.firstChild.firstChild)&&
          description(head.firstChild.lastChild)&&desc?.nodeType===3&&/^\s*\[utilisé(?:e)?\]\s*$/i.test(desc.data);
        if((!plain&&!struck)||(desc.nextSibling&&!line(desc.nextSibling))||rows.length>=60)return;
        last=desc;
        rows.push({parts:[head,desc],used:struck});
      }
      return {label,last,rows};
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
    return is(list,'ul,ol')&&!list.attributes.length&&list.children.length&&
      Array.from(list.childNodes).every(n=>is(n,liSelector)||line(n)||blank(n))&&
      list.querySelector(liSelector)&&!list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')&&
      !unsafe([list]);
  }
  function abilities(label,prior){
    // Des invocations de tournoi enchaînent directement dégâts et capacités.
    const direct=is(label,liSelector)&&range(prior,label).some(line);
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
    const first=direct?label:step(label);
    if(direct){
      label=first.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    }
    const title=trim(label.textContent);
    if(!/^(?:capacités? spéciales?|bonus)$/.test(title))return;
    if(is(first,'div.combat-séparation,div.titre2,div.bestiaire-séparation')&&simpleRule(first)&&
       (versus(first.textContent)||!first.textContent.trim())&&range(label,first).some(line))
      return {last:first.previousSibling,none:true,emptyBefore:first};
    const old=oldList(label,first,title);
    if(old)return old;
    if(legacyTag(first))
      return {last:prior,none:true,partial:true};
    if(first?.nodeType===3 && marker(first.data))return {last:first,none:true};
    if(is(first,'em,i,b,span')&&!first.attributes.length&&!first.children.length&&
       (!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling))&&marker(first.textContent))
      return {last:first,none:true};
    if(is(first,'em,i')&&!first.attributes.length&&!first.children.length&&
       /^\s*(?:aucune?(?: capacité(?: spéciale)?)?|néant|\.{2,}|…|\/)\s*[(\[]/iu.test(first.textContent))
      return {last:prior,none:true,partial:true};
    if(is(first,'ul,ol')){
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
      if(!none && (!items.length||(!items.some(el=>el.matches(liSelector))&&title!=='bonus')))return;
      if(first.querySelector('.combat-séparation,.bestiaire-séparation,.titre2,.titrerace') || (first.querySelector(vital)&&first.querySelector(fast)&&first.querySelector('.dégâts')))return;
      return {label,last:first,none,list:first};
    }
    if(is(first,liSelector)){
      let last=first;
      while(is(step(last),liSelector))last=step(last);
      const loose=range(first,last);
      if(loose.some(n=>n.nodeType===1 && (n.querySelector('.combat-séparation,.bestiaire-séparation,.titre2,.titrerace') || (n.querySelector(vital)&&n.querySelector(fast)))))return;
      if(direct&&loose.some(n=>is(n,liSelector)&&(!n.textContent.trim()||
         n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li,.titre,blockquote,code'))))return;
      const end=step(last);
      if(is(end,'em,i')&&!end.attributes.length&&end.querySelector(liSelector)&&
         Array.from(end.childNodes).every(n=>is(n,liSelector)||line(n)||blank(n))&&
         !end.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation,.titre2,.titrerace')){
        loose.push(...range(last.nextSibling,end));last=end;
      }
      return {label,last,loose,none:false};
    }
    // Une ancienne liste de texte ou de balises invalides reste à sa place, titre compris.
    // On ne redessine alors que les trois valeurs vérifiées.
    if((first?.nodeType===3 && first.data.trim() && !marker(first.data))||
       (is(first,'i,em')&&/^\s*[-–—]\s*\S/.test(first.textContent)&&!first.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation')))
      return {last:prior,none:true,partial:true};
  }
  function parse(hp,root,hunt){
    if(stat(hp)!=='vitalité'||hp.closest(excluded))return;
    const head=heading(hp,root,hunt);
    if(!head)return;
    const health=readField(hp,null,'vitalité');
    // « 0</strong> KO » est un seul état. Un zéro isolé ne suffit pas.
    const suffix=hp.nextSibling;
    if(head.end===hp&&effective(hp)==='0'&&!health.after.length&&suffix?.nodeType===3&&
       /^\s*k\s*\.?\s*o\.?\s*$/i.test(suffix.data)&&line(suffix.nextSibling)){
      health.after.push(suffix);health.end=suffix;head.out=true;
    }
    let prior=head.end===hp?health.end:head.end;
    const fields=[];
    let label=step(prior);
    // Une aura épuisée peut être barrée indépendamment du combattant.
    if(is(label,'span')&&!label.attributes.length&&label.childNodes.length===1){
      const crossed=label.firstElementChild;
      if(is(crossed,strike)&&!crossed.attributes.length&&crossed.children.length===2&&
         is(crossed.firstElementChild,header)&&trim(crossed.firstElementChild.textContent)==='aura'&&
         stat(crossed.lastElementChild)==='aura'&&step(crossed.firstElementChild)===crossed.lastElementChild&&
         crossed.firstChild===crossed.firstElementChild&&crossed.lastChild===crossed.lastElementChild){
        fields.push({kind:'aura',crossed,val:crossed.lastElementChild,label:crossed.firstElementChild,after:[]});
        prior=label;label=step(prior);
      }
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
    while(is(label,header)||hunt?.contains(label)&&label?.nodeType===3&&/^\s*(vitesse|dégâts?)\s*:\s*$/i.test(label.data)){
      const val=step(label),kind=stat(val);
      if(!kind)break;
      if(!labels[kind]?.test(trim(label.textContent))||fields.some(f=>f.kind===kind))return;
      let caption=label;
      if(label.nodeType===3){
        caption=hp.ownerDocument.createElement('span');
        caption.className='bestiaire-champ';caption.textContent=label.textContent.trim();
      }
      const f=readField(val,caption,kind);
      fields.push(f);prior=f.end;label=step(prior);
    }
    const core=fields.filter(f=>f.kind==='vitesse'||f.kind==='dégâts');
    if(core.length!==2||core[0].kind!=='vitesse')return;
    let note=null;
    if(is(label,'i,em')&&!label.attributes.length&&!label.children.length&&
       /^\s*\([^()]{1,150}\)\s*$/.test(label.textContent)&&is(step(label),header)){
      note=prior=label;label=step(prior);
    }
    let tail=abilities(label,prior);
    if(!tail)return;
    if(tail.implicit){
      if(![health,...fields].some(f=>f.after.some(n=>is(n,'span.récompense'))))return;
      tail.label=hp.ownerDocument.createElement('span');
      tail.label.className='bestiaire-champ';tail.label.textContent='Bonus';
    }
    let nodes=range(head.start,tail.last);
    if(!nodes.length||unsafe(nodes))return;
    if(head.crossed){
      // Ne sortir du texte barré que si les deux enveloppes contiennent une
      // seule fiche entière. Un autre texte ou une autre fiche reste intact.
      const content=new Set(nodes),outer=head.crossed.parentElement;
      if(Array.from(head.crossed.childNodes).some(n=>!content.has(n)&&!line(n)&&!blank(n)))return;
      head.parents.push(outer,head.crossed);
      nodes=[outer];
      // Les statistiques seules sont barrées, la liste reste hors de la barre.
      const next=step(outer);
      if(tail.none&&!tail.partial&&untitledList(next)){
        nodes=range(outer,next);
        tail=abilities(next,outer);
      }
    }
    return {...head,...tail,health,fields,nodes,note};
  }
  // Les éléments d'origine sont déplacés, sans recopier leurs attributs ou leur contenu.
  function replaceGroup(nodes,markerName,parents=[]){
    const doc=nodes[0].ownerDocument,wrap=doc.createElement('div');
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
  function statComment(v,children){
    const text=v.textContent;
    if(!/\p{L}/u.test(text)||text.length>2048)return;
    const match=/^\s*(?:[+−-]?\d[\d\s.,]*(?:[➽➤➜→⇒»⟶>]|->)\s*)?[+−-]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?%?/u.exec(text);
    if(!match)return;
    const rest=text.slice(match[0].length);
    if(!/^(?:\s|[({\[➽➤➜→⇒»⟶])/u.test(rest)||!/[\p{L}]{2}/u.test(rest)||
       /^\s*(?:vies?|pv|points?|tours?|\([+−-]?[\d\s.,%]+\/\s*tour\))\s*$/i.test(rest))return;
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
    original.className='fdc-original';
    original.append(media);name.prepend(original);
    function stop(){
      image.removeEventListener('load',inspect);
      image.removeEventListener('error',fallback);
    }
    function fallback(){
      stop();
      if(!profile?.src){original.remove();return}
      const copy=doc.createElement('img');
      copy.alt='';copy.draggable=false;
      copy.style.objectPosition=limit(profile.x,0,100)+'% '+limit(profile.y,0,100)+'%';
      copy.onerror=()=>original.remove();
      if(media!==image)state.saved.push([media,[image]]);
      original.dataset.fdcFallback='1';
      image.replaceWith(copy);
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
    const doc=name.ownerDocument,id=key(name.textContent),profile=card.auxiliary?null:getProfile(id);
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
      const auraType=f.kind==='aura'&&f.label.textContent.match(/exaltée|gardienne/i);
      const rich=v.children.length||f.after.length||caption||auraType;
      const saved=originals.get(wrap).saved;
      if(rich||ward||f.crossed)saved.push([v,children]);
      if(f.crossed){
        // Réutiliser la barre de l'aura épuisée sur le nombre, sans barrer le combattant.
        saved.push([f.crossed,Array.from(f.crossed.childNodes)],[f.crossed.parentNode,[f.crossed]]);
        f.crossed.replaceChildren(...children);
        v.append(f.crossed);
      }else if(rich){
        const inner=doc.createElement('span');
        inner.className='fdc-reading';
        inner.append(...(caption?caption.value:children));
        if(caption||f.after.length||auraType){
          const note=doc.createElement('span');note.className='fdc-note';
          if(caption)note.append(...caption.note);
          if(auraType)note.append(/exaltée/i.test(auraType[0])?' Exaltée':' Gardienne');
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
      wrap.dataset.personnage=id;
      if(out)wrap.dataset.ko='1';
      if(card.retired)wrap.dataset.retired='1';
      if(card.partial)wrap.dataset.partial='1';
      if(card.media)medallion(wrap,name,card.media,profile);
      else if(profile?.src)illustration(wrap,profile);
      const row=doc.createElement('div'),stats=doc.createElement('div'),sub=doc.createElement('div');
      row.className='fdc-head';stats.className='fdc-stats';sub.className='fdc-extras';
      wrap.append(row);row.append(name);
      if(icons.length){
        const group=doc.createElement('span');
        group.className='fdc-insignes';
        group.append(...icons);
        name.prepend(group);
      }
      if(card.role){
        const role=doc.createElement('span');
        role.className='fdc-role';
        role.append('{',card.role,'}');
        row.append(role);
      }
      row.append(stats);stats.append(reading(health));
      for(const field of fields){
        if(field.kind==='aura'){
          // L'aura protège les PV et suit toujours le cœur, même si elle est écrite après les dégâts.
          const value=reading(field);
          health.val.after(value);
        }else if(field.kind==='vitesse'||field.kind==='dégâts')stats.append(field.label,reading(field));
        else{
          const item=doc.createElement('span');
          const text=field.label.nodeType===3?field.label.textContent.replace(/^\s*[-–—]\s*/,'').replace(/:\s*$/,''):field.label;
          item.append(text,' · ',reading(field));sub.append(item);
        }
      }
      if(sub.children.length)wrap.append(sub);
      if(card.note)wrap.append(card.note);
      if(none)wrap.dataset.empty='1';
      else{
        const ul=list||doc.createElement('ul');
        if(loose)ul.append(...loose);
        if(card.rows){
          const state=originals.get(wrap);
          state.extracted=[];
          if(list)state.saved.push([list,Array.from(list.childNodes)]);
          const items=card.rows.map(entry=>{
            const li=doc.createElement('li');
            if(entry.source){
              state.extracted.push(entry);
              for(const original of entry.original)original.remove();
            }
            if(entry.used)li.className='capacité_spéciale utilisée';
            if(entry.text)li.textContent=entry.text;
            else li.append(...entry.parts);
            return li;
          });
          ul.prepend(...items);
        }
        wrap.append(label,ul);
      }
      return wrap;
    }catch(e){undo(wrap);throw e}
  }
  const official=/^vitesse(?: totale)? (?:de l'|d'|de |)équipe$/i;
  const plainTeam=/^(vitesse[^:\n]{1,80}\s*:\s*)(\d[\d \u00a0\u202f]*|auto)$/i;
  const named=/^(?:[Vv]itesse|VITESSE) (?:des? |du |de la |de l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u;
  const sideSpeed=/^vitesse (du joueur|des (?:joueurs|ennemis|alliés|adversaires))$/i;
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
    if(named.test(t)||sideSpeed.test(t))return true;
    // « Vitesse des enquêteurs du dimanche » reste une ligne de camp
    // seulement si l'intitulé de ce camp se trouve aussi dans le titre.
    const lower=/^vitesse des ([\p{L}][\p{L}\d’' .-]{1,60})$/iu.exec(t);
    if(!lower)return false;
    const label=' '+key(lower[1])+' ';
    return Array.from(combat.querySelectorAll('[data-fdc-title]')).some(el=>
      ornaments.has(el)&&(' '+key(el.textContent).replace(/[\[\]():,;!?]+/g,' ')+' ').includes(label));
  }
  function teamLine(value,root,combat){
    if(value.closest(excluded)||stat(value)!=='vitesse'||value.closest(strike))return;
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
        /^(?:vitesse du (?:joueur|groupe)|vitesse des [\p{L}’'-]{2,36})$/iu.test(trim(label.textContent));
      if(!heading&&(!label||!(is(label,'em,i,b,.vitesse-equipe')||label.nodeType===3)||
          !groupLabel(label.textContent,is(label,'.vitesse-equipe')||value.matches('.vitesse-equipe'),combat)))return;
      nodes=range(label,value);
      if(nodes.some(line))return;
      split=true;
    }
    if(!nodes.length||unsafe(nodes)||value.textContent.length>48)return;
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
  const combatTitle=/\b(?:combat|duel|vs|contre|tour\s*\d+|t\.?\s*\d+)\b/i;
  const active=n=>!n.closest(excluded+', [hidden],[inert]');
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
      if(!active(sep)||sep.childNodes.length!==1||sep.firstChild.nodeType!==3||
         !/^[-–—]{2,}\s*versus\s*[-–—]{2,}$/i.test(sep.textContent.trim()))continue;
      const block=sep.parentElement;
      const title=Array.from(block.children).find(n=>is(n,'div[align="center"]')&&!n.children.length&&
        active(n)&&/^(début|tour\s+\d+)\s+du combat\b/i.test(n.textContent.trim())&&n.textContent.length<=180);
      if(!title)continue;
      const sides=range(title,sep);
      if(!sides.length)continue;
      const speeds=Array.from(block.children).filter(n=>is(n,fast)&&active(n)&&n.previousSibling?.nodeType===3);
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
      if(seen>=cards.length||!active(n)||n.closest('.titre,li,ul,ol')||n.querySelector('[data-fdc],[data-fdc-team]'))continue;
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
  // Un tiret seul ne prouve rien. On exige une séparation de camps et,
  // soit les deux noms des fiches, soit une indication de tour ou de finale.
  // La validation du message exige ensuite des fiches de part et d'autre.
  function dashedEncounter(el){
    const block=el.parentElement;
    if(!is(el,'.titre')||!active(el)||el.textContent.length>180||el.closest('li,ul,ol')||
       !block?.querySelector('.bestiaire-séparation,.combat-séparation'))return false;
    const title=key(el.textContent);
    const sides=title.replace(/\s+[-–—]\s+(?:tour|t\.?)\s*\d{1,3}\]?$/iu,'').split(/\s+[-–—]\s+/u);
    if(sides.length!==2||sides.some(s=>!/[\p{L}]/u.test(s))||/\bbestiaire\b/.test(title))return false;
    if(/^(?:\[(?:demi[- ]|quart de )?finale(?: \d+)?\])/.test(title)||
       /\b(?:tour|t\.?)\s*\d{1,3}\]?$/i.test(title))return true;
    const names=new Set();
    for(const n of block.querySelectorAll('strong[class]')){
      if(!bareName(n))continue;
      if(active(n)&&stat(step(n))==='vitalité'||is(n.parentElement,'.fdc-head')&&originals.has(n.parentElement.parentElement))
        names.add(key(n.textContent));
    }
    return sides.every(s=>names.has(s.replace(/^@/,'')));
  }
  function namedEncounter(el,cards){
    // Certaines traques sont simplement intitulées « Nom et les créatures ».
    const parent=el.parentElement;
    if(cards.length<2||parent?.firstElementChild!==el||!parent.contains(cards[0])||
       !parent.querySelector('.combat-séparation')||el.textContent.length>180)return false;
    const name=key(cards[0].querySelector('.fdc-head > strong')?.textContent||'');
    return name.length>=4&&key(el.textContent).startsWith(name+' et ');
  }
  function decorateTitle(el,cards){
    if(el.hidden||el.closest(excluded)||el.closest('[hidden],[inert]')||
       (!combatTitle.test(el.textContent)&&!namedEncounter(el,cards)&&!dashedEncounter(el))||el.querySelector('[data-fdc],[data-fdc-team],.titre'))return;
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
    (is(n,'.titre2')&&versus(n.textContent))||inlineRule(n)||
    (is(n,'img')&&(versus(n.getAttribute('alt'))||versus(n.getAttribute('title')))) ||
    ((n?.nodeType===3||is(n,'em,b,i,strong,span'))&&versus(n.textContent)) ||
    (is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim()));
  // Un double ou une protection peut être décrit par son seul nom et ses PV.
  // N'accepter que des lignes isolées à la suite d'une vraie fiche, jusqu'à la
  // prochaine fiche ou à la fin du camp. Une vitesse isolée reste une erreur.
  const effect=n=>ornaments.get(n)?.attr==='data-fdc-effect'||
    (originals.has(n)&&n.dataset?.fdcEffect==='auxiliaire');
  function hasMirage(card){
    for(const li of card.querySelectorAll(liSelector)){
      const title=li.firstElementChild;
      if(li.parentElement?.parentElement===card&&is(li.parentElement,'ol,ul')&&
         is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage'&&
         !title.closest('[hidden],[inert],.spoiler,.spoiler_content,blockquote,[data-fdc-ignore]'))return true;
    }
    return false;
  }
  function readProtections(card){
    if(!originals.has(card)||card.closest('[hidden],[inert],li,ul,ol,s,del,strike'))return;
    const rows=[];
    let name=step(card);
    while(is(name,'strong')&&line(name.previousSibling)){
      const label=key(name.textContent),colon=name.nextSibling,hp=colon?.nextSibling;
      if(!active(name)||!label||label.length>100||name.children.length||
         (name.attributes.length&&!bareName(name))||name.hasAttribute('data-fdc-effect')||
         !/^\s*:\s*$/.test(colon?.data||'')||colon.nodeType!==3||
         !is(hp,vital)||!active(hp)||hp.children.length||stat(hp)!=='vitalité'||
         integer(hp.textContent)===null||(hp.nextSibling&&!line(hp.nextSibling))||
         hp.hasAttribute('data-fdc-effect'))return;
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
  const skip=n=>line(n)||blank(n)||separator(n)||effect(n)||legends.has(n)||(is(n,'[data-fdc-sep]')&&originals.has(n))||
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
  function compare(team){
    const state=originals.get(team);
    const published=state?.published??team.querySelector(fast)?.textContent.trim()??'';
    const members=[];
    const result=(total,reason='')=>({published,members,total,reason,automatic:key(published)==='auto'});
    if(!state?.root||!state.root.contains(team))return result(null,'groupe');
    let uncertain='',sum=0;
    for(const n of following(team,teamScope(team,state.root))){
      if(boundary(n))break;
      if(skip(n))continue;
      if(!is(n,'[data-fdc]')||!originals.has(n)){uncertain='limite';break}
      const speed=n.querySelector('.fdc-head > .fdc-stats > .vitesse');
      const name=n.querySelector('.fdc-head > strong');
      if(!speed||!name){uncertain='fiche';break}
      const s=speed.textContent.trim(),out=n.dataset.ko==='1',v=integer(s);
      if(n.dataset.retired==='1')uncertain='retrait';
      else if(!out){
        if(v===null||speed.querySelector('s,del,strike,.fdc-note,.stat-bonus,.stat-malus,.récompense,br,img,.image-absente,[hidden],[inert]'))uncertain='modificateur';
        else sum+=v;
      }
      members.push({name:name.textContent.trim(),out,speed:s});
    }
    if(!members.length)return result(null,'groupe');
    if(!Number.isSafeInteger(sum))uncertain='valeur';
    return uncertain?result(null,uncertain):result(sum);
  }
  // « Nom : MORT » ne contient pas de balise de vitalité. On utilise le
  // même analyseur que pour les PV, avec retour exact au texte de départ.
  function deathText(name){
    const t=name.nextSibling;
    return t?.nodeType===3 && /^\s*:\s*(mort(?:e)?)\s*$/i.exec(t.data);
  }
  function readDeaths(root){
    for(const name of root.querySelectorAll('strong[class]')){
      const match=deathText(name);
      if(!match||!bareName(name)||name.closest(excluded)||name.closest(strike))continue;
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
      if(!is(item.parentElement,'div')||item.parentElement.closest(excluded)||
         item.closest('ul,ol')||!is(step(item),liSelector))continue;
      const hp=item.querySelector(vital),name=hp?.previousElementSibling;
      if(!hp||hp.parentElement!==item||!bareName(name)||item.querySelectorAll(vital).length!==1)continue;
      const intro=step(name,'previousSibling');
      if(!is(intro,'em,i')||!/\bcommenc(?:e|ent)\s+le\s+combat[.!]?\s*$/i.test(intro.textContent))continue;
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
      if(!head||!fast||!hit||/\b(?:engin|si[eè]ge|tr[ée]buchet|catapulte|baliste)s?\b/i.test(head[1])||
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
  function render(root,hunt){
    if(!root || root.closest?.(excluded))return 0;
    if(root.querySelector('li.capacité_spéciale .vitalité'))readTrapped(root);
    if(/mort/i.test(root.textContent))readDeaths(root);
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=parse(hp,root,hunt?.block);
      if(card)build(card);
    }
    for(const card of root.querySelectorAll('[data-fdc]'))readPlainCamp(card);
    for(const card of root.querySelectorAll('[data-fdc]'))readProtections(card);
    const cards=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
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
    const combat=cards.length>=2&&root.querySelector('.combat-séparation,[data-fdc-versus],[data-fdc-rule],[data-fdc] + hr,.titre')?root:null;
    const fresh=[];
    for(const speed of Array.from(root.querySelectorAll(fast))){
      const t=teamLine(speed,root,combat);
      if(t)fresh.push(t);
    }
    // Certains anciens messages réunissent le libellé et la valeur en un seul texte.
    if(cards.length)for(const e of root.querySelectorAll('em,i,.vitesse-equipe')){
      if(e.children.length||e.closest(excluded)||e.closest(strike))continue;
      const match=e.textContent.trim().match(plainTeam);
      if(!match||!groupLabel(match[1],e.matches('.vitesse-equipe'),combat))continue;
      fresh.push(banner(root,[e],true,null,match));
    }
    for(const card of cards){
      compactAfterRule(card);
      const prior=step(card,'previousSibling');
      if(prior?.nodeType===3 && (line(prior.previousSibling)||!prior.previousSibling)){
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
    // Le mot "auto" est le seul accord pour afficher un calcul. Un nombre publié reste souverain.
    for(const b of fresh){
      compactAfterRule(b);
      const r=compare(b),s=originals.get(b);
      if(!r.automatic)continue;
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
  const stateNames=[
    ['normal','Actif'],['shield','Imblocable'],['inactive','Inactif'],['shield-inactive','Imblocable inactif'],
    ['used','Utilisé'],['shield-used','Imblocable utilisé'],['blocked','Bloqué'],['stolen','Volé']
  ];
  const statNames=[['v','Vitalité'],['s','Vitesse'],['d','Dégâts']];
  const wardNames=[['open','Anti-malus'],['upper','Anti-bonus'],['closed','Anti-malus et anti-bonus']];
  function abilityState(item){
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    const c=item.classList;
    if(c.contains('volée'))return 'stolen';
    if(c.contains('bloquée'))return 'blocked';
    const shield=c.contains('imblocable');
    if(c.contains('utilisée'))return shield?'shield-used':'used';
    if(c.contains('inactive'))return shield?'shield-inactive':'inactive';
    return shield?'shield':'normal';
  }
  function markAbilities(cards){
    const brief=new Set();
    for(const card of cards){
      for(const item of card.querySelectorAll(liSelector)){
        if(item.closest('ul,ol')?.parentElement!==card)continue;
        const guard=item.closest('blockquote,q,code,pre,.quote,.quotecontent,.code,.codebox,.spoiler,.spoiler_content,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]');
        if(guard&&card.contains(guard))continue;
        const state=abilityState(item);
        if(!state||!decorate(item,'data-fdc-state',state))continue;
        brief.add(state==='shield-used'?'used':state);
      }
    }
    return brief;
  }
  function legend(root,last,seen){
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
    const summary=add(panel,'summary');
    add(summary,'span','fdc-key-label','Légende');
    const line=keys(summary,'fdc-brief',stateNames.filter(([key])=>seen.has(key)));
    if(seen.size>4)line.classList.add('fdc-many');
    add(summary,'span','fdc-caret').setAttribute('aria-hidden','true');
    const values=statNames.slice();
    if(root.querySelector('[data-fdc] .fdc-stats > .aura'))values.splice(1,0,['a','Aura']);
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
  const refused=new WeakSet(),repairs=new WeakMap();
  function restore(root){
    refused.delete(root);
    root.querySelectorAll('[data-fdc-legend]').forEach(el=>{
      if(legends.has(el)){legends.delete(el);el.remove()}
    });
    root.querySelectorAll('[data-fdc-title],[data-fdc-lame],[data-fdc-gap],[data-fdc-versus],[data-fdc-camp],[data-fdc-rule],[data-fdc-state],[data-fdc-effect]').forEach(el=>{
      const state=ornaments.get(el);
      if(!state)return;
      for(const [piece,node] of state.replacements)piece.replaceWith(node);
      el.removeAttribute(state.attr);
      ornaments.delete(el);
    });
    root.querySelectorAll('[data-fdc],[data-fdc-team],[data-fdc-sep]').forEach(undo);
    for(const revert of (repairs.get(root)||[]).reverse())revert();
    repairs.delete(root);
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
      if(active(n)&&!n.closest('li')&&/^(vitesse|dégâts?)$/.test(trim(n.textContent)))return true;
    }
    for(const hp of root.querySelectorAll(vital)){
      if(!active(hp)||hp.closest('li')||effect(hp))continue;
      const name=hp.previousElementSibling;
      if(bareName(name)&&step(name)===hp&&hp.previousSibling?.nodeType===3&&/^\s*:\s*$/.test(hp.previousSibling.data))return true;
    }
    return false;
  }
  function enhance(root,{showLegend=false}={}){
    if(!root||root.closest?.(excluded))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length)return done.length;
    refused.delete(root);
    try{
      const rules=Array.from(root.querySelectorAll(legacyRule)).filter(n=>active(n)||
        (is(n.parentElement,liSelector)&&active(n.parentElement.parentElement)));
      if(rules.length){
        const title=Array.from(root.querySelectorAll('.titre')).find(n=>active(n)&&
          (/\b(?:combat|duel|contre|vs)\b/i.test(n.textContent)||dashedEncounter(n))&&!/\bbestiaire\b/i.test(n.textContent));
        if(!title||root.querySelector('.bestiaire-fiche')||rules.some(n=>!is(n,'div')||
           !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return reject(root);
        for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return reject(root);
      }
      const hunt=centeredHunt(root);
      const count=render(root,hunt);
      if(hunt&&count&&Array.from(hunt.block.querySelectorAll(vital)).some(n=>active(n)&&!n.closest('li')&&!effect(n)))return reject(root);
      if((count&&incomplete(root))||rules.some(n=>!ornaments.has(n)))return reject(root);
      const cards=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
      for(const card of cards){
        const divider=originals.get(card)?.emptyBefore;
        if(divider&&!ornaments.has(divider))return reject(root);
      }
      if(rules.length){
        let members=0;
        for(const n of root.querySelectorAll('[data-fdc],.bestiaire-séparation')){
          if(originals.has(n))members++;
          else if(rules.includes(n)){if(!members)return reject(root);members=0}
        }
        if(!members)return reject(root);
      }
      if(count){
        const seen=markAbilities(cards);
        if(showLegend)legend(root,cards[cards.length-1],seen);
      }
      return count;
    }catch(error){restore(root);throw error}
  }
  // Le lanceur sur le forum est plus strict que le banc d'essai hors ligne.
  function enhancePost(root){
    if(!root.matches('.postbody')||root.closest(excluded))return 0;
    const done=Array.from(root.querySelectorAll('[data-fdc]')).filter(n=>originals.has(n));
    if(done.length)return done.length;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>!n.closest(excluded));
    if(!heads.length&&!Array.from(root.querySelectorAll('strong[class]')).some(n=>!n.closest(excluded)&&deathText(n)))return 0;
    const proof=Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe,.titre,em,i,'+historical)).some(n=>{
      // Les galeries de portraits utilisent un titre masqué comme repère de combat.
      if(n.closest(excluded))return false;
      if(n.matches('.combat-séparation,.vitesse-equipe'))return true;
      if(opposition(n))return heads.length>=2&&simpleRule(n)&&versus(n.textContent);
      if(n.matches('.titre'))return combatTitle.test(n.textContent)||(heads.length>=2&&dashedEncounter(n));
      return n.textContent.length<128 && official.test(trim(n.textContent.split(':')[0]));
    })||heads.some(v=>{
      const name=v.previousElementSibling;
      if(!bareName(name))return false;
      const prior=step(name,'previousSibling');
      const match=prior?.nodeType===3&&prior.textContent.trim().match(plainTeam);
      return match && official.test(trim(match[1])) && (line(prior.previousSibling)||!prior.previousSibling);
    });
    if(!proof&&!(heads.length>=2&&centeredHunt(root)))return 0;
    // Les galeries de portraits amorcent le rendu avec une fiche et un titre masqué.
    const gallery=root.hasAttribute('aria-label')&&root.querySelector('span.titre[hidden]');
    const count=enhance(root,{showLegend:!gallery});
    if(!count&&!refused.has(root))restore(root);
    return count;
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
  global.DuralasHUD=Object.freeze({enhance,enhancePost,restore,refused:root=>refused.has(root),compare,portrait,key,tune,identify,getProfile,toneDefaults});
})(window);

    return window.DuralasHUD;
  }
  // Le simulateur partage le lecteur et le registre du forum, sans parcourir la page.
  if(script.hasAttribute?.('data-simulateur')){
    script.duralasPreview=(registre,base,revision)=>moteur(lireRegistre(registre,https(base),revision),registre.opacity);
    return;
  }
  script.duralasStart=async function(base,revision){
    if(enCours||!autorise()||!candidat())return false;
    enCours=true;
    let style,hud,controleur,delai;
    const visites=[];
    try{
      const racine=https(base);
      verifier(!/[?#]/.test(base)&&racine.pathname.endsWith('/'));
      verifier(typeof revision==='string'&&/^[A-Za-z0-9._-]{1,80}$/.test(revision));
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
      if(!autorise())return false;
      hud=moteur(portraits,registre.opacity);
      style=document.createElement('style');
      style.setAttribute('data-duralas-pilote','2.6');
      style.textContent=css;
      document.head.append(style);
      verifier(style.sheet?.cssRules?.length);
      let total=0;
      for(const post of document.querySelectorAll('.postbody')){
        if(post.parentElement.closest('.postbody'))continue;
        visites.push(post);
        total+=hud.enhancePost(post);
      }
      if(!total){style.remove();return false}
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
