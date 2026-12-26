  // @include abilities/tours.js
  // @include legacy/tours.js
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
      originals.has(n)||active(n)&&!concealed(n,root)&&(!is(n,'.titre')||combatTitle.test(n.textContent)));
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
