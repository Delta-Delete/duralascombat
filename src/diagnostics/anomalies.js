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
  // « Vitesse Lune » peut précéder les alliés alors que Lune est en face.
  // Ne pas confondre une personne nommée avec la somme du camp qui suit.
  function namedSpeed(team){
    const label=key(team.textContent.split(':',1)[0]);
    if(official.test(label)||sideSpeed.test(label)||/^vitesse (?:totale |des |du |de la team )/.test(label))return;
    return /^vitesse (?:de |d')?([\p{L}][\p{L}\d' .-]{1,60})$/u.exec(label)?.[1];
  }
  // Un taux annoncé dans le récit peut expliquer la différence entre le
  // bandeau initial et la fiche. Ne pas interpréter la prose comme un calcul.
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
        // Une autre annonce peut rester en texte libre devant le séparateur.
        if(matches.length!==1||step(team)!==card||!opposition(divider)||!ornaments.has(divider)||
           !versus(divider.textContent)||!simpleSpeed(state.value)||card.querySelector('.fdc-role')||speedModifierBefore(team)||
           Array.from(team.parentNode.childNodes).some(t=>t!==team&&namedSpeed(t)===name))return;
      }
    }else if(solo)return;
    const scope=teamScope(team,root);
    // Un écart affichable demande un camp simple, entièrement borné et sans membre auxiliaire.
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
      // Ne pas déclarer un écart si le camp peut se poursuivre après l’enveloppe HTML.
      for(let n=scope.nextSibling;n;n=n.nextSibling)if(!blank(n)&&!line(n)&&!is(n,'.clear,.signature,.signature_div,.post-signature,.gensmall,.edited,[data-fdc-legend]'))return;
    }
    if(members.length!==comparison.members.length||members.some((name,i)=>name!==comparison.members[i].name))return;
    return {published,total:comparison.total,actor:solo?members[0]:null};
  }
  // Un indice répété sur deux fiches consécutives mérite une vérification.
  // Une coupure de camp, du texte ou une autre enveloppe termine la série.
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
    // Garder uniquement les catégories internes, jamais les noms ni les descriptions.
    if(readingTrace?.root===root)readingTrace.warnings=issues.map(issue=>issue.kind);
    return issues;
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

  function flagPartialArchive(root,cards){
    if(cards.length&&(incomplete(root)||Array.from(root.querySelectorAll(legacyRule)).some(n=>active(n)&&!ornaments.has(n)&&!narrativeRule(root,n)))&&
       cards.some(c=>c.querySelector('.fdc-head > .fdc-stats > .vitesse')&&c.querySelector('.fdc-head > .fdc-stats > .dégâts,.fdc-head > .fdc-stats > .absorption,.fdc-head > .fdc-stats > .soin,.fdc-head > .fdc-stats > .soins'))){
      partialArchives.add(root);
    }
  }
