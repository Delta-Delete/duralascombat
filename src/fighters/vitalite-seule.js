  function fallenInvocation(root,hp,fiche){
    if(fiche||!is(hp.parentElement,strike)||hp.closest('ul,li,ol')||!active(hp)||concealed(hp,root)||!newFormatAllowed(hp))return;
    const bar=hp.parentElement,shell=bar?.parentElement,name=hp.previousElementSibling,colon=hp.previousSibling;
    if(bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
       !bareName(name)||!visibleMarker(name,root)||key(name.textContent)!=='diablotine d'||bar.firstChild!==name||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       !ko(hp.textContent)||hp.children.length||hp.nextSibling?.nodeType!==3||!/^\s*\(\+50\/t\)\s*$/.test(hp.nextSibling.data)||hp.nextSibling!==bar.lastChild||!archiveProof(root))return;
    return {name,healthOnly:true,auxiliary:true,out:true,health:{kind:'vitalité',val:hp,after:[hp.nextSibling]},fields:[],parents:[shell,bar],nodes:[shell],none:true};
  }
  function readHealthOnly(root,hp,fiche=false){
    if(!active(hp)||concealed(hp,root)||hp.closest('li,ul,ol,s,del,strike')||
       hp.children.length||stat(hp)!=='vitalité')return;
    const unknown=!fiche&&/^\?{2,3}$/.test(hp.textContent.trim())&&newFormatAllowed(hp)&&archiveContext(root,true)&&
      is(hp.previousElementSibling,'strong.bestiaire-nom')&&root.querySelector('[data-fdc] .fdc-stats > .vitesse');
    if(!healthOnlyValue(hp.textContent)&&!unknown)return;
    const name=hp.previousElementSibling,colon=hp.previousSibling;
    if(!bareName(name)||!active(name)||concealed(name,root)||name.children.length||
       colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.previousSibling!==name||
       name.textContent.trim().length>150||!name.textContent.trim())return;
    const id=key(name.textContent),profile=getProfile(id);
    // Les engins restent natifs. Les images/mirages appartiennent au lecteur de protections.
    const mirror=/^(?:mirage|image) d(?:e |')(.+)$/.exec(id);
    const owner=step(name,'previousSibling');
    const protection=fiche&&is(owner,'[data-fdc]')&&originals.has(owner)&&hasMirage(owner)&&
      (id==='image rémanente'||mirror&&mirror[1]===owner.dataset.personnage);
    if(siegeEngine(id)||
       (!protection&&/^(?:mirage|image)(?:$| d(?:e |'))/.test(id))||profile?.category==='joueur')return;
    if(!protection&&!is(name,'.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.invocation,.familier,.compagnon,.pnj,.animal')&&
       !['bestiaire','invocation','familier','compagnon','pnj'].includes(profile?.category))return;
    // La ligne seule doit être une vraie ligne. Au moindre libellé de vitesse/dégâts
    // orphelin, le contrôle d'intégrité habituel doit continuer à refuser le message.
    let end=hp;
    const unit=hp.nextSibling;
    if(integer(hp.textContent)!==null&&unit?.nodeType===3&&
       /^\s*(?:pv|points? de vie|vies?)(?:\s+restantes?)?\s*$/iu.test(unit.data)&&
       (!unit.nextSibling||line(unit.nextSibling)))end=unit;
    if(!line(end.nextSibling)&&end.nextSibling)return;
    if(name.previousSibling&&!line(name.previousSibling)&&!blank(name.previousSibling)&&
       !boundary(name.previousSibling)&&!is(name.previousSibling,'.titre,[data-fdc]'))return;
    const prior=step(end),label=is(prior,header)&&/^(?:capacités? spéciales?|bonus)$/.test(trim(prior.textContent));
    if(is(prior,header)&&!label&&!lootHeading.test(prior.textContent))return;
    const totem=newFormatAllowed(name)&&is(name,'.bestiaire-nom')&&/^totem(?:\s*\{[^{}]{1,60}\})?$/i.test(id)&&
      /^(?:[({]\s*)?\d+\s+vies?\s*(?:[)}])?$/i.test(hp.textContent.trim())&&is(prior,liSelector+' ,ul,ol');
    const tail=label||protection&&is(prior,liSelector)||totem?abilities(prior,end):{last:end,none:true};
    if(!tail||tail.partial||tail.implicit||tail.emptyBefore||
       (label&&!tail.label&&!tail.none))return;
    const next=step(tail.last);
    // Le prochain bloc doit être une limite attestée ou une autre fiche.
    const sibling=bareName(next)&&stat(step(next))==='vitalité';
    const limit=!next||boundary(next)||is(next,'[data-fdc],.clear,.edited,.gensmall,.signature_div,.post-signature')||
      fiche&&is(next,'.codebox,.titre,.titre2,.titrerace,.spoiler,blockquote')||
      is(next,'span[style],font')&&concealed(next,root)||
      is(next,header)&&lootHeading.test(next.textContent)||
      (next?.nodeType===3&&/^\s*butins?\s*[?:]/i.test(next.data));
    const teamAfter=totem&&((is(next,'span,em,i')&&newFormatAllowed(next)&&next.textContent.length<110&&
      /^vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:\s*\d[\d\s]*$/i.test(next.textContent.trim())&&
      next.querySelector('strong.vitesse,span.vitesse')&&!next.querySelector('.vitalité,.dégâts,.bestiaire-champ'))||
      (next?.nodeType===3&&/^\s*vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:\s*$/i.test(next.data)&&is(step(next),'strong.vitesse,span.vitesse'))||
      (is(next,'em,i,span')&&/^vitesse(?: totale)? (?:de l['’]|d['’]|de )équipe\s*:?$/i.test(next.textContent.trim())&&is(step(next),'strong.vitesse,span.vitesse')));
    const mentions=unknown&&is(next,'span[style]')&&next.attributes.length===1&&
      /^font-size:\s*1px;\s*line-height:\s*normal;?$/i.test(next.getAttribute('style'))&&
      next.children.length&&Array.from(next.childNodes).every(n=>blank(n)||is(n,'a.mentiontag')&&!n.children.length&&
        /^@\S/.test(n.textContent))&&!step(next);
    if(unknown&&(!is(owner,'.combat-séparation,.bestiaire-séparation')||!simpleRule(owner)||!visibleMarker(owner,root)||
      next&&!mentions))return;
    if(!sibling&&!limit&&!teamAfter&&!mentions&&!(totem&&!fiche&&totemInitiative(next,root)))return;
    const nodes=range(name,tail.last);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n!==hp&&
       (n.querySelector('.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')||
        Array.from(n.querySelectorAll(vital)).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v))))return;
    // Un PV en nombre de vies reste la valeur publiée ; aucun zéro de vitesse/dégâts n'est créé.
    return {name,healthOnly:true,auxiliary:true,noPortrait:!!totem,out:ko(hp.textContent),health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,...tail};
  }

  function readAuxiliaries(root,fiche){
    const attested=Array.from(root.querySelectorAll('[data-fdc],.titre,.combat-séparation,.bestiaire-séparation,.vitesse-equipe')).some(n=>
      originals.has(n)||active(n)&&!concealed(n,root)&&(!is(n,'.titre')||isCombatTitle(n.textContent)));
    if(attested)for(const hp of Array.from(root.querySelectorAll(vital))){
      const card=readHealthOnly(root,hp,fiche)||fallenInvocation(root,hp,fiche);
      if(card)build(card);
    }
  }
