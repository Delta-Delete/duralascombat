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
  // Ne jamais additionner une valeur masquée, barrée ou construite avec
  // des nombres voisins (ancienne valeur + nouvelle valeur, exposant, etc.).
  // À la lecture des statistiques uniquement, les fragments de citation,
  // les spoilers et les valeurs rendues invisibles ne sont pas des nombres.
  const invisibleStat=/(?:^|;)\s*(?:opacity\s*:\s*[+-]?(?:0+(?:\.0*)?|\.0+)%?|font-size\s*:\s*(?:0+(?:\.0*)?|\.0+)(?:[a-z]+|%)?)\s*(?:!\s*important\s*)?(?:;|$)/i;
  function concealed(n,root,statValue=false){
    for(let p=n;p&&p!==root;p=p.parentElement){
      const style=p.getAttribute?.('style')||'';
      if(statValue&&(is(p,reservedZones)||invisibleStat.test(style)))return true;
      if(is(p,'[hidden],[inert],[aria-hidden="true"]')||
         /(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|line-through)/i.test(style))return true;
    }
    return false;
  }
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
    let uncertain='',sum=0;
    let trailingLoot=false;
    const scope=teamScope(team,state.root);
    for(const n of following(team,scope)){
      if(teamLoot(n)){trailingLoot=true;continue}
      if(is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim())){
        // Un butin non reconnu ne doit jamais valider une somme partielle.
        for(const after of following(n,teamScope(team,state.root))){
          if(is(after,'[data-fdc]')){uncertain='limite';break}
          if(boundary(after)&&!is(after,'u,b')){
            if(ambiguousBoundary(after,state.root))uncertain='limite';
            break;
          }
        }
        break;
      }
      if(boundary(n)){
        if(ambiguousBoundary(n,state.root)){uncertain='limite';break}
        if(internalPlayerDivider(n,team,scope))continue;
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
      if(concealed(speed,state.root,true)||concealed(name,n,true))uncertain='modificateur';
      else if(!hp||healthReading(hp).uncertain)uncertain='vitalité';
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
