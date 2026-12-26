  // Un nom nu peut désigner plusieurs identités attestées. Le registre conserve
  // des noms distincts, et le lecteur n'utilise la classe native que pour ces
  // collisions recensées. Une classe de race n'est pas une preuve générale
  // d'identité : les compagnons peuvent porter les mêmes classes que les joueurs.
  const scopeRules=new Map([
    ['corbeau',{joueur:'corbeau (joueur)',race:'humain',bestiaire:'corbeau'}],
    ['spectre',{joueur:'spectre (joueur)',race:'stryge-noir',bestiaire:'spectre (bestiaire)'}],
    ['sous-fifre',{bestiaire:'sous-fifre (cirque de l’éclipse)',invocation:'sous-fifre'}],
    ['seigneur des marais',{bestiaire:'seigneur des marais',invocation:'seigneur des marais (crapaud géant)'}],
    // L'ancien compte Wyrm et le dragon du bestiaire ne sont pas assimilés.
    ['wyrm',{bestiaire:'wyrm'}],
    // Deux historiques de personnage : aucune association au nom nu.
    ['styx',{}]
  ]);
  const scopeCreature=new Set(['bestiaire-nom','bestiaire-créature','créature','creature','monstre','boss']);
  const scopeRaces=new Set(['humain','humaine','elfe','géant','géante','djöllfulin','djöllfuline','thérianthrope','entomothrope','stryge','stryge-blanc','stryge-noir','vampire','nain','hybride','orc','peau-verte','abyssal','naga','lycanthrope','loup-garou','satyre','minotaure','demi-orc','tréorc','demi-elfe','haut-elfe','elfe-noir']);
  // Quelques anciens arbitres ont inclus le séparateur dans le nom numéroté.
  // Ne le lire comme tel qu'entre le nom exact d'une créature et ses PV.
  function numberedCreaturePortrait(card,id){
    const {name,health}=card;
    if(!id.endsWith(':')||card.archiveKey||card.role||card.ownership||card.auxiliary||
       !is(name,'strong')||name.className!=='bestiaire-nom'||name.attributes.length!==1||name.children.length)return;
    const gap=name.nextSibling;
    if(gap!==health.val&&!(gap?.nodeType===3&&!gap.data.trim()&&gap.nextSibling===health.val))return;
    const base=/^([^:]+) [1-9]\d{0,2} ?:$/u.exec(id)?.[1];
    if(!base||scopeRules.has(base)||presets.get(base)?.category!=='bestiaire'||
       lookup(id)!==undefined||lookup(id.slice(0,-1).trimEnd())!==undefined)return;
    const profile=getProfile(base);
    if(profile?.src)return {profile,scoped:true,selected:base};
  }
  function scopedPortrait(card){
    const name=card.name,id=card.archiveKey||key(name.textContent);
    let base=id;
    if(/^sous-fifre (?:[a-z]|[1-9]\d{0,2})$/u.test(base))base='sous-fifre';
    const rule=scopeRules.get(base);
    if(!rule)return numberedCreaturePortrait(card,id)||{profile:getProfile(id),scoped:false};
    const classes=new Set(Array.from(name.classList,key));
    const explicitRole=key(card.role?.textContent||'');
    const roles=['pnj','invocation','compagnon','familier'].filter(c=>classes.has(c));
    if(extras.has(explicitRole)&&!roles.includes(explicitRole))roles.push(explicitRole);
    if(card.ownership){
      const ownership=/^\s*(compagnon|invocation)\b/i.exec(card.ownership.textContent||'')?.[1]?.toLowerCase();
      if(ownership&&!roles.includes(ownership))roles.push(ownership);
    }
    const creature=Array.from(classes).some(c=>scopeCreature.has(c));
    // Des indices contradictoires ou un nom sans classe probante ne choisissent
    // jamais l'image de l'autre identité. Une source d'invocation explicite
    // peut confirmer un sous-fifre, mais n'emprunte pas le portrait ennemi.
    let category,selected;
    if(roles.length===1&&!creature&&rule[roles[0]]){category=roles[0];selected=rule[category]}
    else if(!roles.length&&creature&&rule.bestiaire&&!(rule.race&&classes.has(rule.race))){category='bestiaire';selected=rule.bestiaire}
    else if(!roles.length&&!creature&&rule.joueur&&rule.race&&classes.has(rule.race)&&Array.from(classes).filter(c=>scopeRaces.has(c)).length===1){category='joueur';selected=rule.joueur}
    if(!selected)return {scoped:true,profile:null};
    const profile=getProfile(selected);
    return {scoped:true,profile:profile?.category===category?profile:null,selected:key(selected)};
  }
