  // La classe de la capacité reste celle du forum. Le picto et le rappel
  // sont déduits ensemble pour que les états combinés restent cohérents.
  const legends=new WeakSet();
  const stateNames=[
    ['normal','Actif'],['shield','Imblocable'],['inactive','Inactif'],['shield-inactive','Imblocable inactif'],
    ['used','Utilisé'],['shield-used','Imblocable utilisé'],['blocked','Bloqué'],['stolen','Volé']
  ];
  const stateLabels=new Map(stateNames);
  const statNames=[['v','Vitalité'],['s','Vitesse'],['d','Dégâts']];
  const wardNames=[['open','Anti-malus'],['upper','Anti-bonus'],['closed','Anti-malus et anti-bonus']];
  // Le simulateur prépare ses fiches hors du document. Sur le forum, tenir
  // également compte des lignes masquées par une règle CSS du thème.
  function visibleForHUD(node){
    return !displayHidden(node)&&(!node.isConnected||!node.checkVisibility||
      node.checkVisibility({visibilityProperty:true}));
  }
  function visibleAbility(item,card){
    return item.closest('ul,ol')?.parentElement===card&&
      !item.closest(reservedZones+',[data-fdc-ignore]')&&visibleForHUD(item);
  }
  function hasTabStop(item){
    const controls='a[href],button,input,select,textarea,details > summary:first-of-type';
    return Array.from(item.querySelectorAll(controls+',[tabindex]')).some(el=>{
      if(el.matches('input[type="hidden" i],button[disabled],input[disabled],select[disabled],textarea[disabled]')||
         el.closest('fieldset[disabled]')||!visibleForHUD(el))return false;
      const index=Number.parseInt(el.getAttribute('tabindex'),10);
      return Number.isInteger(index)?index>=0:el.matches(controls);
    });
  }
  function abilityState(item){
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    // Les listes sans classe peuvent annoncer un état en fin de ligne.
    // Ne jamais emprunter ce marqueur à un spoiler ou à une mention masquée.
    if(!item.attributes.length&&readableChildren(item)){
      const flags=legacyStateFlags(item.textContent);
      if(flags.stolen)return 'stolen';
      if(flags.blocked)return 'blocked';
      if(flags.used)return flags.imblocable?'shield-used':'used';
      if(flags.inactive)return flags.imblocable?'shield-inactive':'inactive';
      if(flags.imblocable)return 'shield';
    }
    const c=item.classList;
    if(c.contains('volée'))return 'stolen';
    if(c.contains('bloquée'))return 'blocked';
    const rall=/^ralliement$/i.test(item.textContent.trim())&&
      newFormatAllowed(item,true)&&
      [...item.querySelectorAll('*')].every(n=>is(n,'i,em,span,s,strike,del')&&(!n.attributes.length||
        n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')));
    const shield=c.contains('imblocable')||rall;
    if(c.contains('utilisée')||rall&&[...item.querySelectorAll('*')].some(n=>is(n,strike)||
       /^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')))return shield?'shield-used':'used';
    if(c.contains('inactive'))return shield?'shield-inactive':'inactive';
    return shield?'shield':'normal';
  }
  function markAbilities(cards){
    const brief=new Set(),pending=[];
    // Lire la visibilité avant de modifier le DOM. Sur les gros combats,
    // cela évite de recalculer la mise en page à chaque pictogramme ajouté.
    for(const card of cards){
      for(const item of card.querySelectorAll('li')){
        if(!visibleAbility(item,card))continue;
        if(!is(item,liSelector)&&!legacyPlainItem(item))continue;
        if(item.hasAttribute('data-fdc-loot-item')||item.hasAttribute('data-fdc-legacy-state')||item.hasAttribute('data-fdc-legacy-note'))continue;
        if(originals.get(card)?.unclassifiedItems&&!is(item,liSelector)){
          pending.push({item,state:'unknown'});
          continue;
        }
        const state=abilityState(item);
        if(!state)continue;
        // Un lien de la capacité déclenche déjà :focus-within. Ne pas ajouter
        // un deuxième arrêt de tabulation, ni modifier un choix du juge.
        const focus=(state==='used'||state==='shield-used')&&item.matches('.utilisée:not(.inactive)')&&
          !item.hasAttribute('tabindex')&&!hasTabStop(item);
        pending.push({item,state,focus});
      }
    }
    for(const {item,state,focus} of pending){
      if(state==='unknown'){
        decorate(item,'data-fdc-legacy-state',state);
        continue;
      }
      if(!decorate(item,'data-fdc-state',state))continue;
      const added=ornaments.get(item);
      // Le pictogramme seul ne donne pas son sens au lecteur d'écran.
      // Préserver le nom et les descriptions accessibles fournis par le forum.
      if(!item.matches('[aria-description],[aria-describedby],[aria-label],[aria-labelledby]')){
        added.description=stateLabels.get(state);
        item.setAttribute('aria-description',added.description);
      }
      if(focus){
        item.setAttribute('tabindex','0');
        added.focus=true;
      }
      brief.add(state==='shield-used'?'used':state);
    }
    return brief;
  }
