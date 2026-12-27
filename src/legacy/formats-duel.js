  // @include legacy/duels-alternatifs.js
  // En fin de combat, le juge a parfois collé les trois libellés d'une
  // fiche de profil. Exiger l'autre camp, le séparateur et la vitesse
  // d'équipe publiés dans le même bloc avant d'en lire les statistiques.
  function opposingForm(root,name,hp,label,speed,damageLabel,damage){
    const block=hp.parentElement,team=step(name,'previousSibling'),divider=step(team,'previousSibling');
    if(block!==root&&block.parentElement!==root||!line(name.previousSibling)||
       !scopeRaces.has(name.className)&&!is(name,'.bestiaire-nom,.invocation,.pnj')||
       !is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       !visibleMarker(divider,root)||!is(team,'em,i')||team.attributes.length||team.childNodes.length!==2||
       team.firstChild.nodeType!==3||!official.test(trim(team.firstChild.data))||stat(team.lastChild)!=='vitesse'||
       !/^\d+$/.test(team.lastChild.textContent)||!visibleMarker(team,root))return;
    const cap=step(damage),answer=cap?.nextSibling;
    if(![label,damageLabel,cap].every(n=>is(n,'strong')&&n.className==='fiche-champ')||
       !line(cap.previousSibling)||trim(cap.textContent)!=='capacités spéciales'||!abilityText(answer,/^:\s*\/$/)||
       step(answer)||!bareName(name)||siegeEngine(name.textContent)||stat(hp)!=='vitalité'||
       [hp,speed,damage].some(n=>!/^\d+$/.test(n.textContent))||
       label.nextSibling.nextSibling!==speed||damageLabel.nextSibling.nextSibling!==damage||
       !range(name,cap).every(n=>n.nodeType===3||n.nodeType===1&&!n.children.length&&
         n.attributes.length===(line(n)?0:1)&&visibleMarker(n,root)))return;
    for(const node of block.children){
      if(node===divider)break;
      if(!is(node,vital))continue;
      const other=legacyTriplet(node);
      if(other&&range(other.name,other.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return cap;
    }
  }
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
      // Avec deux intitulés ordinaires, seuls les noms servant de lien
      // ou de cible peuvent demander une réparation.
      const standard=is(label,header)&&is(damageLabel,header);
      if(standard&&!is(name,'span.bestiaire-nom[id],a[href]'))continue;
      if(![label,speed,damageLabel,damage].every(valid)||!colon(label)||!colon(damageLabel)||
         !line(label.previousSibling)||!line(damageLabel.previousSibling)||!/^vitesse$/i.test(trim(label.textContent))||
         !/^dégâts?$/i.test(trim(damageLabel.textContent))||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !/^\d/.test(speed.textContent.trim())||!/^\d/.test(damage.textContent.trim()))continue;
      // Dans ces duels le nom est lui-même une ancre du règlement ou la
      // cible d'un fragment. Garder l'ancre fonctionnelle dans les deux cas.
      if(standard){
        if(is(name,'span.bestiaire-nom[id]')&&name.attributes.length===2&&/^[a-z][\w-]{0,60}$/i.test(name.id)||
           is(name,'a[href]')&&name.attributes.length===1&&/^https:\/\/www\.lemondededuralas\.org\/t\d+[-\w]*#[\w-]+$/i.test(name.getAttribute('href')))
          wrap(name,'bestiaire-nom');
        continue;
      }
      if(is(label,'strong.fiche-champ')&&!publishedBefore2024(root)){
        const cap=opposingForm(root,name,hp,label,speed,damageLabel,damage);
        if(cap)for(const n of [label,damageLabel,cap]){
          // Les copies portent la classe du HUD, les originaux gardent celle du forum.
          const copy=root.ownerDocument.createElement('strong');
          copy.className='bestiaire-champ';copy.textContent=n.textContent;
          saveRepair(root,()=>copy.replaceWith(n));n.replaceWith(copy);
        }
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
  // Après le dernier combattant, le filet qui introduit le récit ne sépare
  // aucun camp. Garder le DIV d'origine, sans le décorer ni l'effacer.
  function narrativeRule(root,rule){
    if(!is(rule,'div.bestiaire-séparation')||rule.className!=='bestiaire-séparation'||
       rule.attributes.length!==1||rule.childNodes.length||!visibleMarker(rule,root)||
       !newFormatAllowed(rule)||!archiveContext(root,true)||publishedBefore2024(root))return false;
    const frame=rule.parentElement,prior=step(rule,'previousSibling'),story=profileNext(rule);
    const end=story&&profileNext(story);
    // En arène, le récit peut ne préciser que la police de caractères.
    const storyFont=is(story,'font[color]')||
      is(story,'font[face]')&&story.attributes.length===1&&story.getAttribute('face').trim();
    if(frame.parentElement!==root||!is(frame,'div')||!originals.has(prior)||
       !storyFont||!visibleMarker(story,root)||!story.textContent.trim()||
       !is(end,'hr')||!visibleMarker(end,root))return false;
    for(let n=frame.nextSibling;n;n=n.nextSibling){
      if(neutralBreak(n)||is(n,'.signature_div,.post-signature,.signature')||
         is(n,'div.clear')&&!n.children.length&&!n.textContent.trim())continue;
      return false;
    }
    const peers=Array.from(frame.children),split=peers.find(el=>
      ornaments.get(el)?.attr==='data-fdc-versus'&&versus(el.textContent));
    if(!split||!peers.some(el=>originals.has(el)&&el.compareDocumentPosition(split)&4)||
       !(split.compareDocumentPosition(prior)&4))return false;
    const marker=header+',.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,'+
      '[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,li,ul,ol';
    const tail=range(story,frame.lastChild);
    if(unsafe(tail)||tail.some(n=>n.nodeType===1&&(n.matches(marker)||n.querySelector(marker))))return false;
    // Le libellé et ses deux-points peuvent vivre dans deux nœuds distincts.
    const prose=tail.map(n=>is(n,'br,hr')?'\n':n.textContent).join('').normalize('NFC');
    return !/(?:vitesse|vitalité|dégâts?|aura|absorption|soins?|capacités?(?: spéciales?)?)(?![\p{L}\p{N}])[^:.\n]{0,40}:/iu.test(prose);
  }
  // Un filet vide entre l'annonce et les camps peut précéder la première
  // fiche. Il n'est décoratif que si une deuxième opposition sépare déjà
  // deux camps complets et si le titre de combat est attesté.
  function openingRule(root,rules){
    const first=rules[0];
    if(rules.length!==2||!is(first,'div.bestiaire-séparation')||first.childNodes.length||first.attributes.length!==1||
       !visibleMarker(first,root)||!newFormatAllowed(first)||!visibleMarker(rules[1],root)||!simpleRule(rules[1])||
       !Array.from(root.querySelectorAll('.titre,.titrerace')).some(n=>visibleMarker(n,root)&&(isCombatTitle(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root))&&
          n.compareDocumentPosition(first)&4))return;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root,true)&&!n.closest('li,ol,ul')&&
      (visibleMarker(n,root)||n.childNodes.length===2&&n.firstChild.nodeType===3&&/^\d+$/.test(n.firstChild.data.trim())&&
        is(n.lastChild,'dl.codebox.spoiler')&&trim(n.lastChild.firstElementChild?.textContent||'')==='calc')&&legacyTriplet(n,true));
    if(heads.some(n=>n.compareDocumentPosition(first)&4)||!heads.some(n=>n.compareDocumentPosition(rules[1])&4)||
       !heads.some(n=>rules[1].compareDocumentPosition(n)&4))return;
    if(decorate(first,'data-fdc-rule'))rules.shift();
  }
