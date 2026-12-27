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
  // Totaux d'archives écrits sur une ligne autonome avant la première
  // carte d'un camp. Un nom seul ou une mention dans le récit ne suffit pas.
  function historicalTotal(value,label,combat){
    if(!combat||label?.nodeType!==3||value.children.length||value.textContent.length>48||
       (key(value.textContent)!=='auto'&&integer(value.textContent)===null)||
       value.closest('li,ul,ol,blockquote,code,pre')||label.data.length>90||!/:\s*$/.test(label.data))return;
    // Un « &amp; » peut séparer le nom, l’esperluette et le suffixe.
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
    // Le nombre peut être visible alors que son intitulé est barré, masqué
    // ou cité. Vérifier les deux moitiés avant de déplacer le moindre nœud.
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

  function teamBanners(root,cards){
    const combat=cards.length>=2&&root.querySelector('.combat-séparation,[data-fdc-versus],[data-fdc-rule],[data-fdc] + hr,.titre')?root:null;
    const fresh=[];
    for(const speed of Array.from(root.querySelectorAll(fast))){
      // Les statistiques déjà rangées dans une fiche ne peuvent pas
      // former un bandeau. Filtrer avant d’analyser le libellé et le thème.
      if(speed.closest('[data-fdc]'))continue;
      const t=teamLine(speed,root,combat);
      if(t)fresh.push(t);
    }
    // Certains anciens messages réunissent le libellé et la valeur en un seul texte.
    if(cards.length)for(const e of root.querySelectorAll('em,i,.vitesse-equipe')){
      if(e.children.length||e.closest('[data-fdc]')||!active(e)||e.closest(strike)||concealed(e,root))continue;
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
