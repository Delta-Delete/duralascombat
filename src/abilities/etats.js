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
  function abilityState(item){
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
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
    const brief=new Set();
    for(const card of cards){
      for(const item of card.querySelectorAll('li')){
        if(item.closest('ul,ol')?.parentElement!==card)continue;
        if(!is(item,liSelector)&&!legacyPlainItem(item))continue;
        const guard=item.closest('blockquote,q,code,pre,.quote,.quotecontent,.code,.codebox,.spoiler,.spoiler_content,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]');
        if(displayHidden(item)||guard&&card.contains(guard))continue;
        if(item.hasAttribute('data-fdc-loot-item')||item.hasAttribute('data-fdc-legacy-state')||item.hasAttribute('data-fdc-legacy-note'))continue;
        const state=abilityState(item);
        if(!state||!decorate(item,'data-fdc-state',state))continue;
        const added=ornaments.get(item);
        // Le pictogramme seul ne donne pas son sens au lecteur d'écran.
        // Préserver le nom et les descriptions accessibles fournis par le forum.
        if(!item.matches('[aria-description],[aria-describedby],[aria-label],[aria-labelledby]')){
          added.description=stateLabels.get(state);
          item.setAttribute('aria-description',added.description);
        }
        // Un lien de la capacité déclenche déjà :focus-within. Ne pas ajouter
        // un deuxième arrêt de tabulation, ni modifier un choix du juge.
        if((state==='used'||state==='shield-used')&&item.matches('.utilisée:not(.inactive)')&&
           !item.hasAttribute('tabindex')&&!item.querySelector('a[href],button,input,select,textarea,summary,[tabindex="0"]')){
          item.setAttribute('tabindex','0');
          added.focus=true;
        }
        brief.add(state==='shield-used'?'used':state);
      }
    }
    return brief;
  }
