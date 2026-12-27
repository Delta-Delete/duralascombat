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
    ['ronge os',{invocation:'ronge os (invocation)'}],
    ['warg',{invocation:'warg (invocation)'}],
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
  // Une mention ne choisit jamais l'identité. Elle peut en revanche contredire
  // un nom court, même quand son texte correspond exactement à un alias.
  function conflictingMention(name,profile){
    if(!profile.forumId)return false;
    const links=name.querySelectorAll('a.mentiontag');
    if(!links.length)return false;
    const link=links[0],href=link.getAttribute('href')||'';
    const forumId=/^(?:https:\/\/www\.lemondededuralas\.org)?\/u([1-9]\d*)(?:rpg)?(?:[?#]|$)/i.exec(href)?.[1];
    return links.length!==1||forumId!==profile.forumId||
      (link.hasAttribute('data-id')&&link.getAttribute('data-id')!==forumId);
  }
  // Ces deux graphies historiques ne suffisent pas à reconnaître un compte.
  // Une mention exacte peut suppléer la classe absente, jamais la contredire.
  const historicalRaces=new Map([['voyageur','humain'],['sobek elpoemer grey','vampire']]);
  function conflictingPlayerAlias(name,id,profile){
    if(conflictingMention(name,profile))return true;
    const classes=Array.from(name.classList,key);
    if(classes.some(c=>scopeCreature.has(c)))return true;
    const race=historicalRaces.get(id);
    return !!race&&(classes.some(c=>c==='bestiaire'||c==='créature-bestiaire'||scopeRaces.has(c)&&c!==race)||
      !classes.includes(race)&&!(profile.forumId&&name.querySelector('a.mentiontag')));
  }
  // Ne considérer que la fiche précédente que ce lecteur a lui-même construite.
  // Une séparation de camps ou un autre acteur rompt le lien avec l'invocateur.
  function summonedPortrait(card,id){
    const fox=id==='renard (invocation)'||id==='renard'&&card.name.classList.contains('invocation');
    const ice=id==='démon de glace';
    if(!fox&&!ice)return;
    const start=card.nodes[0],spells=[];
    let prev=step(start,'previousSibling');
    if(ice&&!prev&&is(start.parentElement,'.combat-vaincu'))
      prev=step(start.parentElement,'previousSibling');
    // Les plus anciennes capacités sont quatre lignes en italique hors liste.
    while(ice&&spells.length<4&&is(prev,'i')){
      spells.push(prev);
      prev=step(prev,'previousSibling');
    }
    if(!originals.has(prev))return;
    const owner=prev.dataset.personnage;
    const announced=pattern=>spells.concat(Array.from(prev.querySelectorAll('li'))).some(el=>
      !concealed(el,prev.parentElement,true)&&readableChildren(el)&&pattern.test(fold(key(el.textContent))));
    if(fox&&owner==='lune (compagnon)'&&!card.ownership&&!card.role&&
       announced(/^abyssal *: *invoque une creature aleatoire du bestiaire de baldorheim pour laquelle la vitesse est inferieure a la moitie de celle de lune\b/)){
      const selected='renard {invocation de lune}',profile=getProfile(selected);
      if(profile?.category==='invocation')return {profile,scoped:true,selected};
    }
    if(ice&&['eldariàn','@eldariàn'].includes(owner)&&
       announced(/^(?:[*:] )?(?:th?elepathie(?: \(race\))?|abyssal) *: *(?:\{bloquable\} |lance le de "attaque-abyssal" et )?invoque un demon des? glaces?\b/))
      return {profile:null,scoped:true};
  }
  function scopedPortrait(card){
    const name=card.name,id=card.archiveKey||key(name.textContent);
    const mention=duelMentions.get(name);
    if(mention){
      const profile=getProfile(mention);
      if(profile?.category==='joueur'&&profile.forumId==='406'&&!conflictingMention(name,profile))
        return {profile,scoped:true,selected:mention};
      return {profile:null,scoped:true};
    }
    let base=id;
    if(/^sous-fifre (?:[a-z]|[1-9]\d{0,2})$/u.test(base))base='sous-fifre';
    const rule=scopeRules.get(base);
    if(!rule){
      const special=numberedCreaturePortrait(card,id)||summonedPortrait(card,id);
      if(special)return special;
      const profile=getProfile(id);
      // Certains comptes ont changé au fil du temps. L'identité exacte établie
      // par le lecteur d'archives reste prioritaire sur les anciens numéros.
      const playerAlias=profile?.category==='joueur'&&(key(profile.name)!==id||
        card.archiveKey&&profile.aliases.some(alias=>key(alias)===key(name.textContent)));
      if(playerAlias||profile?.category==='bestiaire'&&summonedSpecies.has(key(profile.name))){
        const role=card.role||card.ownership||Array.from(name.classList).some(c=>extras.has(key(c)))||
          name.querySelector('.invocation,.compagnon,.familier,.pnj');
        if(role||playerAlias&&conflictingPlayerAlias(name,id,profile))
          return {profile:null,scoped:true};
      }
      return {profile,scoped:false};
    }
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
