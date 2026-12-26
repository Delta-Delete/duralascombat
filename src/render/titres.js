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
      if(el.textContent.search(outsideCombat)!==-1)return;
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
