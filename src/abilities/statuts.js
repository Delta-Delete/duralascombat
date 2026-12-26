  // Vocabulaire commun aux classes, aux fiches de l’atelier et aux suffixes
  // des anciens messages. Les huit états d’affichage restent ceux de la légende.
  const powerClasses=new Map([
    ['normal','active'],['used','utilisée'],['inactive','inactive'],
    ['shield','imblocable'],['shield-used','imblocable utilisée'],
    ['shield-inactive','imblocable inactive'],['blocked','bloquée'],['stolen','volée']
  ]);
  const powerTokens=new Map([
    ['active','normal'],['actif','normal'],['capacité_spéciale_active','normal'],
    ['imblocable','shield'],['capacité_spéciale_imblocable','shield'],
    ['utilisée','used'],['utilisé','used'],['capacité_spéciale_utilisée','used'],
    ['inactive','inactive'],['inactif','inactive'],
    ['bloquée','blocked'],['bloqué','blocked'],['annulée','blocked'],['annulé','blocked'],
    ['volée','stolen'],['volé','stolen']
  ]);
  function explicitPower(classes){
    const tokens=new Set();
    for(const word of classes){
      const token=powerTokens.get(word.normalize('NFC').toLowerCase());
      if(token)tokens.add(token);
    }
    // Une classe d’état décide avant toute annotation. Le bouclier
    // est indépendant et peut accompagner le statut du tour.
    const action=['stolen','blocked','used','inactive','normal'].find(t=>tokens.has(t));
    return {action,shield:tokens.has('shield')};
  }
  function markedPower(flags){
    if(flags.stolen)return 'stolen';
    if(flags.blocked)return 'blocked';
    if(flags.used)return 'used';
    if(flags.inactive)return 'inactive';
    if(flags.active)return 'normal';
  }
  function powerState(classes,flags,rally=false){
    const {action,shield}=explicitPower(classes);
    const state=action||markedPower(flags)||'normal';
    if(state==='stolen'||state==='blocked'||!(shield||flags.imblocable||rally))return state;
    return state==='normal'?'shield':'shield-'+state;
  }
  // Texte simple déjà isolé. Dans le DOM, ownFlags contrôle d’abord
  // l’appartenance et la visibilité du marqueur, y compris dans les détails.
  function legacyStateFlags(text){
    // Normaliser seulement la copie de lecture. Le texte du juge reste intact.
    const end=text.normalize('NFC').trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const guard=/(?:\[imblocable\]|\(imblocable\)|\{imblocable\})$/iu;
    const suffix=/\[(utilis[ée]e?|inacti(?:f|ve)|acti(?:f|ve)|bloqu[ée]e?|annul[ée]e?|vol[ée]e?)\]$/iu;
    const without=match=>end.slice(0,match.index).trimEnd().replace(/\s*[.;]$/,'').trimEnd();
    const last=guard.exec(end);
    const token=suffix.exec(last?without(last):end);
    // Garder les précisions historiques après le bouclier, sans étendre
    // la détection aux mots imblocable/bloquée cités au milieu du texte.
    const shield=!!last||/\[imblocable\]\s*[.;]?\s*(?:\([^()]{1,120}\)\s*[.;]?\s*){1,2}$/iu.test(end)||
      !!token&&guard.test(without(token));
    const label=token?.[1]||'';
    const blocked=/^(?:bloqu|annul)/i.test(label),stolen=/^vol/i.test(label);
    const used=/^utilis/i.test(label),inactive=/^inact/i.test(label),on=/^act/i.test(label);
    return {imblocable:shield,blocked,stolen,used,inactive,active:on,unknown:!(shield||token)};
  }
  function legacyStateClass(entry){
    if(!entry.imblocable&&!markedPower(entry))return '';
    return 'capacité_spéciale '+powerClasses.get(powerState([],entry));
  }
  function abilityClasses(className,text=''){
    const list=String(className||'').trim().split(/\s+/);
    return powerClasses.get(powerState(list,legacyStateFlags(String(text||''))));
  }
