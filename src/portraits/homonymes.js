  // Un nom rétabli après lecture du titre peut désigner un homonyme précis.
  const duelMentions=new WeakMap();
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
  // Les noms des créatures régionales peuvent également désigner une classe,
  // un personnage ou une invocation. Vérifier le profil résolu, y compris
  // pour les graphies numérotées, avant d'autoriser l'illustration.
  const regionalNames=new Set([
    'arànien','hydroie','pigeon','citoyen (pnj)','voleur','cambrioleur','multi-élémentaire',
    'guerrier du clan rektimus','bulette','thrynn, dit « le frappé glacé »',
    'élémentaire de feu','cuirassé de basalte','soldat spectral'
  ]);
  function regionalCreature(card,id,species){
    const {name,health,fields,rows}=card;
    if(card.role||card.ownership||card.auxiliary||card.archiveKey||name.querySelector('a,.mentiontag'))return false;
    const labels=Array.from(name.classList,key);
    if(labels.some(c=>extras.has(c)||scopeRaces.has(c)||c==='mentiontag'))return false;
    if(labels.some(c=>scopeCreature.has(c)))return true;
    if(species==='soldat spectral'&&id===species&&name.className==='convergence'&&
       health?.kind==='jauge'&&is(health.val,'b[data-fdc-gauge="duree"]'))return true;
    // Dans les anciens tours sans classe, le texte du Vol distingue les
    // deux voleurs de Kastalinn. Les PV, eux, changent d'un tour à l'autre.
    const thief=species==='voleur';
    if(!thief&&species!=='cambrioleur'||id!==species||card.partial||!card.archiveHeading||
       health.lead?.length!==1||health.lead[0].nodeType!==3||trim(health.lead[0].data)!==id||
       rows?.length!==1||!rows[0].parts||rows[0].crossed||fields.length!==2)return false;
    const [speed,damage]=fields;
    if(speed.kind!=='vitesse'||damage.kind!=='dégâts'||fields.some(f=>!f.typed||f.mismatch||f.after?.length)||
       speed.val.textContent!==(thief?'400':'500')||damage.val.textContent!==(thief?'175':'200'))return false;
    const effect=key(rows[0].parts.map(n=>n.textContent).join(''));
    return effect==="vol : si vous perdez le combat, le "+species+" vous prendra "+(thief?30:40)+" pièces d'or chacun.";
  }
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
  // Dans cette capture, l'auteur possède la fiche /u689rpgsheet. Les deux
  // classes contradictoires ne désignent le joueur que sur ce tour vérifié.
  function ravenCapture(name){
    const root=name.closest('.postbody');
    if(!exactTurn(root,'captureCorbeau',true)||!newFormatAllowed(name)||!visibleMarker(name,root)||
       !is(name,'strong.bestiaire-nom.humain')||name.classList.length!==2||name.attributes.length!==1||
       name.children.length||key(name.textContent)!=='corbeau')return false;
    const divider=step(name,'previousSibling'),rival=step(divider,'previousSibling');
    return is(divider,'div.combat-séparation')&&visibleMarker(divider,root)&&versus(divider.textContent)&&
      originals.has(rival)&&rival.dataset.personnage==='bulette'&&
      is(rival.querySelector('.fdc-head > strong'),'strong.bestiaire-nom');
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
    // Les cinq adversaires portent exactement le même nom. Le sujet
    // choisit la fiche régionale, jamais la vitesse ni les PV du tour.
    if(id==='naga primitif'){
      const selected=nagaTopics.get(idSujet(name.ownerDocument.location?.pathname));
      if(!selected||card.role||card.ownership||card.auxiliary||card.archiveKey||
         !is(name,'strong')||name.className!=='naga'||name.children.length)return {profile:null,scoped:true};
      const profile=getProfile(selected);
      if(profile?.category==='pnj'&&key(profile.name)===selected)return {profile,scoped:true,selected};
      return {profile:null,scoped:true};
    }
    let base=id;
    if(/^sous-fifre (?:[a-z]|[1-9]\d{0,2})$/u.test(base))base='sous-fifre';
    const rule=scopeRules.get(base);
    if(!rule){
      const special=numberedCreaturePortrait(card,id)||summonedPortrait(card,id);
      if(special)return special;
      const profile=getProfile(id);
      // Les légendes régionales complètes servent aux aperçus du registre.
      if(profile?.category==='pnj'&&nagaNames.has(key(profile.name))&&
         (idSujet(name.ownerDocument.location?.pathname)||id!==key(profile.name)||name.className!=='pnj'||name.children.length))
        return {profile:null,scoped:true};
      if(profile?.category==='bestiaire'&&/^(?:archer|eclaireur) rabclaw(?: |$)/.test(fold(id))&&
         (card.role||card.ownership||!is(name,'.bestiaire-nom,.bestiole')||name.classList.length!==1||
          name.querySelector('a,.mentiontag,.invocation,.compagnon,.familier,.pnj')))return {profile:null,scoped:true};
      if(profile?.category==='bestiaire'&&regionalNames.has(key(profile.name))&&
         !regionalCreature(card,id,key(profile.name)))return {profile:null,scoped:true};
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
    if(!roles.length&&id==='corbeau'&&!card.role&&!card.ownership&&!card.auxiliary&&
       ravenCapture(name)&&getProfile(rule.joueur)?.forumId==='689'){category='joueur';selected=rule.joueur}
    else if(roles.length===1&&!creature&&rule[roles[0]]){category=roles[0];selected=rule[category]}
    else if(!roles.length&&creature&&rule.bestiaire&&!(rule.race&&classes.has(rule.race))){category='bestiaire';selected=rule.bestiaire}
    else if(!roles.length&&!creature&&rule.joueur&&rule.race&&classes.has(rule.race)&&Array.from(classes).filter(c=>scopeRaces.has(c)).length===1){category='joueur';selected=rule.joueur}
    if(!selected)return {scoped:true,profile:null};
    const profile=getProfile(selected);
    return {scoped:true,profile:profile?.category===category?profile:null,selected:key(selected)};
  }
