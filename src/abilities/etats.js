  // La classe de la capacité reste celle du forum. Le picto et le rappel
  // sont déduits ensemble pour que les états combinés restent cohérents.
  const legends=new WeakSet();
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
  function visibleForHUD(node){
    return !displayHidden(node)&&(!node.isConnected||!node.checkVisibility||
      node.checkVisibility({visibilityProperty:true}));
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
    if(!item.textContent.includes('['))return {};
    // Un extrait placé sur la ligne suivante et les sous-listes ont leur
    // propre contexte. Ne pas emprunter leur dernier marqueur à la puce.
    let text='',previous;
    for(const n of item.childNodes){
      if(n.nodeType===8)continue;
      if(is(n,'ul,ol')||is(n,'dl.codebox')&&line(previous)){
        if(step(n))return {};
        break;
      }
      if(n.nodeType===1&&(n.matches(excluded)||displayHidden(n)||n.querySelector('ul,ol,li')||!readableChildren(n)))return {};
      if(line(n))text+=' ';
      else text+=n.textContent;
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
  function abilityState(item){
    // Marqueurs supplémentaires gérés par le thème de Dùralas.
    if(item.matches('.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable'))return;
    // Les listes sans classe peuvent annoncer un état en fin de ligne.
    // Ne jamais emprunter ce marqueur à un spoiler ou à une mention masquée.
    const flags=ownFlags(item);
    if(!item.attributes.length){
      if(usedBrace(item))return 'used';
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
    // La protection complète l'état du juge. Un marqueur cité en milieu
    // de phrase ou dans un contenu masqué ne peut pas conférer un bouclier.
    const shield=c.contains('imblocable')||c.contains('capacité_spéciale_imblocable')||rall||
      is(item,liSelector)&&flags.imblocable;
    if(c.contains('utilisée')||c.contains('capacité_spéciale_utilisée')||rall&&[...item.querySelectorAll('*')].some(n=>is(n,strike)||
       /^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||'')))return shield?'shield-used':'used';
    if(c.contains('inactive'))return shield?'shield-inactive':'inactive';
    return shield?'shield':'normal';
  }
  // Un ancien formulaire pouvait laisser « / » ou une barre vide en
  // guise de capacité. Ne masquer ni un média, ni une annotation du juge.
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
        const focus=(state==='used'||state==='shield-used')&&item.matches(':is(.utilisée,.capacité_spéciale_utilisée):not(.inactive)')&&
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
