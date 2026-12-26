  const official=/^vitesse(?: totale)? (?:de l'|d'|de |)équipe$/i;
  const plainTeam=/^(vitesse[^:\n]{1,80}\s*:\s*)(\d[\d \u00a0\u202f]*|auto)$/i;
  const named=/^(?:[Vv]itesse|VITESSE) (?:des? |du |de la |de l['’])?[A-ZÀ-ÖØ-ÞŒ][\p{L}\d’' .-]{1,60}$/u;
  const sideSpeed=/^vitesse(?: totale)? (?:du (?:joueur|groupe)|des (?:joueurs|ennemis|alliés|adversaires)|de la gargoulue|(?:de l'|d')équipe(?: ennemie| adverse| alliée| des (?:joueurs|ennemis|alliés|adversaires)))$/i;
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
  function teamLine(value,root,combat){
    if(!active(value)||stat(value)!=='vitesse'||value.closest(strike)||concealed(value,root))return;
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
