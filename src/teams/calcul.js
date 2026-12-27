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
      // Un auxiliaire après ce trait ne prouve ni la fin du camp ni son
      // appartenance. Le reconnaître avant de sauter les effets sans vitesse.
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

  // Un séparateur n’est retenu que si la lecture du camp mène à une autre carte.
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
    // Le mot "auto" est le seul accord pour afficher un calcul. Un nombre publié reste souverain.
    for(const b of fresh){
      compactAfterRule(b);
      const s=originals.get(b);
      // Une valeur publiée sera contrôlée par la légende si nécessaire.
      // Seul le calcul automatique exige une mesure à ce stade du rendu.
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
