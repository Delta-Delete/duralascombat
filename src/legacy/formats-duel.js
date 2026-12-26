  // Les modifications provisoires restent locales au message. Restaurer les
  // mêmes objets, y compris les nœuds texte et les liens déjà écoutés.
  function rememberChildren(root,...parents){
    const snapshots=parents.map(p=>[p,Array.from(p.childNodes)]);
    saveRepair(root,()=>{for(const [p,nodes] of snapshots)p.replaceChildren(...nodes)});
  }
  // @include legacy/duels-alternatifs.js
  function repairDuelForms(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    if(!archiveProof(root)){
      repairProfileDuel(root);
      if(!archiveProof(root))return;
    }
    repairDuelPair(root);
    const valid=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol')&&!unsafe([n]);
    const colon=n=>n?.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data);
    const wrap=(n,cls)=>{
      const tag=root.ownerDocument.createElement('strong');
      tag.className=cls;
      saveRepair(root,()=>tag.replaceWith(n));
      n.before(tag);tag.append(n);
    };
    for(const hp of root.querySelectorAll(vital)){
      if(!valid(hp)||!healthOnlyValue(hp.textContent))continue;
      const name=hp.previousElementSibling;
      if(!valid(name)||!colon(name)||name.nextSibling.nextSibling!==hp||name.children.length||
         !name.textContent.trim()||name.textContent.length>100)continue;
      const label=step(readField(hp,null,'vitalité').end),speed=step(label),damageLabel=step(speed),damage=step(damageLabel);
      // Ne pas confondre un malus périodique avec une valeur de base
      // absente. La marque ? n'est pas numérique pour le calcul d'équipe.
      if(bareName(name)&&is(label,header)&&trim(label.textContent)==='vitesse'&&is(speed,'strong.vitesse')&&
         !speed.childNodes.length&&speed.attributes.length===1&&valid(speed)&&valid(label)&&colon(label)&&
         speed.nextSibling?.nodeType===3&&/^\s*\([-−]\d+\/tour\)\s*$/i.test(speed.nextSibling.data)&&
         line(speed.nextSibling.nextSibling)&&is(step(speed.nextSibling),header)&&trim(step(speed.nextSibling).textContent)==='dégâts'&&
         stat(step(step(speed.nextSibling)))==='dégâts'&&valid(step(speed.nextSibling))&&valid(step(step(speed.nextSibling)))){
        const unknown=root.ownerDocument.createElement('span');
        unknown.textContent='?';unknown.setAttribute('aria-label','Vitesse non renseignée');
        saveRepair(root,()=>unknown.remove());speed.append(unknown);
        continue;
      }
      if(![label,speed,damageLabel,damage].every(valid)||!colon(label)||!colon(damageLabel)||
         !line(label.previousSibling)||!line(damageLabel.previousSibling)||!/^vitesse$/i.test(trim(label.textContent))||
         !/^dégâts?$/i.test(trim(damageLabel.textContent))||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !/^\d/.test(speed.textContent.trim())||!/^\d/.test(damage.textContent.trim()))continue;
      // Dans ces duels le nom est lui-même une ancre du règlement ou la
      // cible d'un fragment. Garder l'ancre fonctionnelle dans les deux cas.
      if(is(label,header)&&is(damageLabel,header)){
        if(is(name,'span.bestiaire-nom[id]')&&name.attributes.length===2&&/^[a-z][\w-]{0,60}$/i.test(name.id)||
           is(name,'a[href]')&&name.attributes.length===1&&/^https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\w-]+$/i.test(name.getAttribute('href')))
          wrap(name,'bestiaire-nom');
        continue;
      }
      // Le juge a repris la classe de la race pour les deux intitulés,
      // ou simplement utilisé du gras. Jamais de conversion d'un mot isolé.
      const legacy=n=>is(n,'span,strong')&&!n.children.length&&(
        !n.attributes.length&&is(n,'strong')||n.attributes.length===1&&n.className.toLowerCase()===name.className.toLowerCase()&&name.classList.length===1);
      if(!bareName(name)||!legacy(label)||!legacy(damageLabel))continue;
      const cap=step(damage);
      for(const n of [label,damageLabel,...(legacy(cap)&&/^capacités? spéciales?$/.test(trim(cap.textContent))&&valid(cap)?[cap]:[])]){
        const original=n.getAttribute('class');
        saveRepair(root,()=>original===null?n.removeAttribute('class'):n.setAttribute('class',original));
        n.className='bestiaire-champ';
      }
    }
  }
  // Un filet vide entre l'annonce et les camps peut précéder la première
  // fiche. Il n'est décoratif que si une deuxième opposition sépare déjà
  // deux camps complets et si le titre de combat est attesté.
  function openingRule(root,rules){
    const first=rules[0];
    if(rules.length!==2||!is(first,'div.bestiaire-séparation')||first.childNodes.length||first.attributes.length!==1||
       !visibleMarker(first,root)||!newFormatAllowed(first)||!visibleMarker(rules[1],root)||!simpleRule(rules[1])||
       !Array.from(root.querySelectorAll('.titre,.titrerace')).some(n=>visibleMarker(n,root)&&(combatTitle.test(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root))&&
          n.compareDocumentPosition(first)&4))return;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root,true)&&!n.closest('li,ol,ul')&&
      (visibleMarker(n,root)||n.childNodes.length===2&&n.firstChild.nodeType===3&&/^\d+$/.test(n.firstChild.data.trim())&&
        is(n.lastChild,'dl.codebox.spoiler')&&trim(n.lastChild.firstElementChild?.textContent||'')==='calc')&&legacyTriplet(n,true));
    if(heads.some(n=>n.compareDocumentPosition(first)&4)||!heads.some(n=>n.compareDocumentPosition(rules[1])&4)||
       !heads.some(n=>rules[1].compareDocumentPosition(n)&4))return;
    if(decorate(first,'data-fdc-rule'))rules.shift();
  }
