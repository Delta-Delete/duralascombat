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

  // Un groupe de pouvoirs indépendant contribue à la légende, jamais au nombre de cartes.
  function finishArchive(root,cards,independent=[]){
    const states=markAbilities(independent.length?cards.concat(independent):cards);
    legend(root,cards.at(-1),states,cards,false);
    refused.delete(root);
    return cards.length;
  }
