  // Un filet peut clore une liste de capacités sans en fermer la balise.
  // Rendre sa queue au message, sous réserve de pouvoir tout restaurer.
  function closeAbilityLists(root){
    for(const list of root.querySelectorAll('ul,ol')){
      if(!active(list))continue;
      const label=step(list,'previousSibling');
      if(!is(label,header)||!/^capacités? spéciales?$/.test(trim(label.textContent)))continue;
      const sep=Array.from(list.children).find(n=>is(n,'hr'));
      if(!sep)continue;
      const nodes=Array.from(list.childNodes),split=nodes.indexOf(sep);
      if(!nodes.slice(0,split).every(n=>is(n,'li')||blank(n)||line(n))||!list.querySelector(':scope > li'))continue;
      const tail=nodes.slice(split);
      if(tail.some(n=>is(n,'li,ul,ol')||n.nodeType===1&&n.querySelector(vital)))continue;
      saveRepair(root,()=>list.append(...tail));list.after(...tail);
    }
  }

  // Retourner la cause du refus au pilote de conversion. Lui seul décide
  // du rejet et de la remise en place des nœuds de cette tentative.
  function normalizeEncounter(root,fiche,dividers){
    // Une citation non fermée dans class peut avaler le nom d’une capacité
    // et les récompenses. Ne jamais transformer le contenu de l’attribut en HTML.
    if(Array.from(root.querySelectorAll('li[class]')).some(li=>active(li.parentElement)&&!cryptLoot.has(li)&&
       /(?:<|&lt;)(?:em|strong|span|br|div)\b/i.test(li.getAttribute('class'))))return {reason:'markup'};
    if(!repairDuels(root))return {reason:'duel'};
    if(repairLists(root)===false)return {reason:'list'};
    if(repairGroups(root,fiche?[]:dividers)===false)return {reason:'group'};
    repairQuests(root);
    closeAbilityLists(root);
    const rules=Array.from(root.querySelectorAll(legacyRule)).filter(n=>active(n)||
      (is(n.parentElement,liSelector)&&active(n.parentElement.parentElement)));
    if(!fiche&&rules.length===2)openingRule(root,rules);
    if(rules.length){
      if(root.querySelector('.bestiaire-fiche')||rules.some(n=>!is(n,'div')||
         !simpleRule(n)||(n.textContent.trim()&&!versus(n.textContent))))return {reason:'divider'};
      for(const sep of rules)if(!active(sep)&&freeDuel(root,sep)===false)return {reason:'divider'};
    }
    return {rules};
  }
