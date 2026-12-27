  // Cinq tours du même duel. La fermeture d’une puce « Rapidité » arrive
  // après l’invocation, le séparateur et l’en-tête du second personnage.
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
    // Les expressions composées sont des valeurs publiées, jamais exécutées.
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
    // Le seul texte entre deux puces doit être un retour de ligne. Refuser
    // toute autre portée plutôt que d’englober le récit dans une capacité.
    const rows=[...range(step(left),edge),...range(edge.nextSibling,last===frame?bear.previousSibling:last)];
    const included=[];
    function entry(n,depth=0){
      if(neutralBreak(n))return true;
      if(is(n,liSelector)){included.push(n);return true;}
      return depth<2&&is(n,'span,strike')&&!n.attributes.length&&Array.from(n.childNodes).every(child=>entry(child,depth+1));
    }
    if(!rows.every(n=>entry(n))||skills.some((n,i)=>included[i]!==n))return;

    // Enregistrer chaque parent avant le premier déplacement. Les deux
    // moitiés d’une même enveloppe peuvent appartenir à deux camps distincts.
    rememberChildren(root,...new Set([frame,edge,item,last]));
    if(edge!==item)edge.after(item.nextElementSibling);
    edge.after(...range(fox,item.lastChild));
    if(last!==frame)last.after(...range(bear,last.lastChild));
    // Une ligne entièrement barrée sans classe d’état n’est pas un effet actif.
    // Ne pas généraliser à une liste de tours dont seuls certains sont barrés.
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
