  // La classe de la capacité reste celle du forum. Le picto et le rappel
  // sont déduits ensemble pour que les états combinés restent cohérents.
  const nestedAbilities=new WeakMap();
  const stateNames=[
    ['normal','Actif'],['shield','Imblocable'],['inactive','Inactif'],['shield-inactive','Imblocable inactif'],
    ['used','Utilisé'],['shield-used','Imblocable utilisé'],['blocked','Bloqué'],['stolen','Volé']
  ];
  const stateLabels=new Map(stateNames);
  const statNames=[['v','Vitalité'],['s','Vitesse'],['d','Dégâts']];
  const wardNames=[['open','Anti-malus'],['upper','Anti-bonus'],['closed','Anti-malus et anti-bonus']];
  // Le simulateur prépare ses fiches hors du document. Sur le forum, tenir
  // également compte des lignes masquées par une règle CSS du thème.
  // L’opacité nulle invalide un marqueur. Elle ne retire pas à elle seule
  // une ligne ou un contrôle de l’ordre de tabulation du navigateur.
  function visibleForHUD(node,marker=false){
    return !displayHidden(node)&&(!node.isConnected||!node.checkVisibility||
      node.checkVisibility({visibilityProperty:true,opacityProperty:marker}));
  }
  function visibleAbility(item,card){
    return (item.closest('ul,ol')?.parentElement===card||nestedAbilities.get(item)===card)&&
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
  function ownFlags(item){
    if(!/[\[({]/.test(item.textContent))return {};
    // Un extrait placé sur la ligne suivante et les sous-listes ont leur
    // propre contexte. Ne pas emprunter leur dernier marqueur à la puce.
    let text='',previous;
    for(const n of item.childNodes){
      if(n.nodeType===8)continue;
      if(is(n,'ul,ol')||is(n,'dl.codebox')&&line(previous)){
        if(step(n))return {};
        break;
      }
      // Lire les balises imbriquées dans l’ordre du texte. Un lien ou un
      // fragment masqué coupe la lecture, même au milieu d’un mot. Une
      // annotation complète qui suit reste lisible dans le même encadré.
      const pending=[n];
      while(pending.length){
        const part=pending.pop();
        if(rawProtected?.has(part)){text='';continue}
        if(part.nodeType===3){text+=part.data;continue}
        if(part.nodeType!==1)continue;
        if(line(part)){text+=' ';continue}
        if(part.matches('a,ul,ol,li,'+readingBreak+','+excluded)||!visibleForHUD(part,true)){
          text='';
          continue;
        }
        for(let child=part.lastChild;child;child=child.previousSibling)pending.push(child);
      }
      if(n.nodeType!==3||n.textContent.trim())previous=n;
    }
    return legacyStateFlags(text);
  }
  // Anciennes listes sans classe. Le marqueur final entre accolades doit
  // suivre une description barrée, hors des liens et des textes masqués.
  function usedBrace(item,whole=false){
    if(item.attributes.length||!/\{utilisée?\}\s*$/i.test(item.textContent))return false;
    const label=item.firstChild,colon=label?.nextSibling;
    if(!is(label,'em')||label.attributes.length||label.children.length||!label.textContent.trim()||
       colon?.nodeType!==3||!/^\s*:\s*/.test(colon.data))return false;
    const before=item.textContent.replace(/\{utilisée?\}\s*$/i,'');
    if(/[\[\]{}]|(?:^|[\s(])(imblocable|inacti[\p{L}]*|acti(?:f|ve|vée?)|bloquée?|volée?|utilisée?)(?!\p{L})/iu.test(before))return false;
    if(whole)return item.lastChild===colon&&/^\s*:\s*\S.+\{utilisée?\}\s*$/i.test(colon.data);
    const body=colon.nextSibling,mark=body?.nextSibling;
    if(!/^\s*:\s*$/.test(colon.data)||!is(body,'span')||!body.textContent.trim()||mark?.nodeType!==3)return false;
    const crossed=body.attributes.length===1&&!body.children.length&&
      /^\s*text-decoration(?:-line)?\s*:\s*line-through\s*;?\s*$/i.test(body.getAttribute('style')||'')||
      !body.attributes.length&&body.childNodes.length===1&&is(body.firstChild,strike)&&
      !body.firstChild.attributes.length&&!body.firstChild.children.length;
    if(!crossed)return false;
    if(mark===item.lastChild)return /^\s*\.?\s*\{utilisée?\}\s*$/i.test(mark.data);
    const tail=mark.nextSibling;
    return /^\s*\.?\s*$/.test(mark.data)&&tail===item.lastChild&&is(tail,'strong,b')&&
      !tail.attributes.length&&!tail.children.length&&/^\s*\{utilisée?\}\s*$/i.test(tail.textContent);
  }
  // Dans les duels anciens, [Activé] peut aussi valider un bonus permanent.
  // Il ne prouve une utilisation que si l’effet à usage unique est identifié
  // et entièrement barré. Le marqueur final doit rester extérieur à la rayure.
  function spentActivation(nodes){
    const end=nodes[nodes.length-1];
    if(end?.nodeType!==3||!/^\s*\.?\s*\[activée?\]\s*\.?\s*$/iu.test(end.data))return false;
    let text='';
    function read(node,barred){
      if(node.nodeType===3){
        if(!barred&&node.data.trim())return false;
        text+=node.data;return true;
      }
      if(!is(node,'span,em,i,s,strike,del')||node.attributes.length||!visibleForHUD(node,true))return false;
      return Array.from(node.childNodes).every(child=>read(child,barred||is(node,strike)));
    }
    const start=nodes[0].nodeType===3&&/^\s*spécialisation\s*:\s*$/i.test(nodes[0].data)?1:0;
    for(let i=start;i<nodes.length-1;i++)if(!read(nodes[i],false))return false;
    const effect=key(text);
    return /^faveur de lagmarù\s*:\s*si la (?:vie|vitalité)(?=\s)[^:;[\]{}]{1,250}\b(?:entièrement régénérée|régénérée une fois)\.?$/u.test(effect)||
      /^maîtrise parfaite\s*:\s*la première attaque réussie gagne \d{1,3}\s*% de dégâts\.?(?:\s*\([^:;[\]{}]{1,420}\))?$/u.test(effect);
  }
  // Un aperçu reconstruit en texte simple peut avoir perdu la structure
  // des liens. Seul l’outil qui a lu le DOM original peut fixer cet état.
  // Une classe ou un attribut collé dans le message ne peut pas le faire.
  const resolvedAbilities=new WeakMap();
  function setAbilityClasses(item,classes){
    if(!is(item,'li'))throw TypeError('Ligne de capacité attendue');
    for(const [state,name] of powerClasses){
      if(name===classes){resolvedAbilities.set(item,state);return}
    }
    throw TypeError('État de capacité inconnu');
  }
  function abilityState(item){
    if(resolvedAbilities.has(item))return resolvedAbilities.get(item);
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    if(usedBrace(item)||!item.attributes.length&&spentActivation(item.childNodes))return 'used';
    const flags=ownFlags(item);
    const rall=/^ralliement$/i.test(item.textContent.trim())&&
      newFormatAllowed(item,true)&&
      [...item.querySelectorAll('*')].every(n=>is(n,'i,em,span,s,strike,del')&&(!n.attributes.length||
        n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')));
    if(rall&&[...item.querySelectorAll('*')].some(n=>is(n,strike)||
       /^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')))flags.used=true;
    return powerState(item.classList,flags,rall);
  }
  // Ne pas dessiner de picto devant une simple ligne de remplissage.
  function emptyAbility(item){
    if(item.attributes.length!==1||!is(item,liSelector)||!/^(?:\s*|\s*\/\s*(?::\s*\.{3}\s*)?)$/.test(item.textContent))return false;
    return Array.from(item.querySelectorAll('*')).every(n=>is(n,'em,i,b,span,br,s,del,strike')&&!n.attributes.length);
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
        if(emptyAbility(item)){
          pending.push({item,state:'empty'});
          continue;
        }
        if(originals.get(card)?.unclassifiedItems&&!is(item,liSelector)){
          pending.push({item,state:'unknown'});
          continue;
        }
        const state=originals.get(card)?.resumedStates?.get(item)??abilityState(item);
        if(!state)continue;
        // Un lien de la capacité déclenche déjà :focus-within. Ne pas ajouter
        // un deuxième arrêt de tabulation, ni modifier un choix du juge.
        const focus=(state==='used'||state==='shield-used')&&item.matches(':is(.utilisée,.utilisé,.capacité_spéciale_utilisée):not(.inactive,.inactif)')&&
          !item.hasAttribute('tabindex')&&!hasTabStop(item);
        pending.push({item,state,focus});
      }
    }
    for(const {item,state,focus} of pending){
      if(state==='unknown'||state==='empty'){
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
