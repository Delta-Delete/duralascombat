  // L’auteur place « Taux de vitalité » devant la valeur rouge. Le titre,
  // le pourcentage et la capacité du même acteur établissent la jauge.
  function labelledTaming(title,heading,[a,b]){
    if(title.previousSibling)return;
    const animal=turnFighter(a,{rate:true,health:/^(?:100|[1-9]?\d)%$/}),player=turnFighter(b);
    const tamer=player&&turnSkills(player,3);
    if(!animal||!tamer||tamer.last.nextSibling||animal.name.className!=='bestiaire-nom')return;
    const beast=key(animal.name.textContent),human=key(tamer.name.textContent),start=step(animal.name,'previousSibling');
    if(human===beast||heading.replace(/ t\d{1,3}$/,'')!=='[apprivoisement - auto géré] '+beast+' face à '+human||
       !turnElement(start,'em')||key(start.textContent)!==beast+" commence l'affrontement."||
       !range(title,start).length||turnNext(start)!==animal.name)return;
    const label=turnNext(animal.last),colon=label?.nextSibling,skill=turnNext(colon),divider=turnNext(skill);
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!turnSkill(skill)||
       key(skill.firstChild.textContent)!=='apprivoisement'||!key(skill.textContent).includes("taux d'apprivoisement")||
       !turnRule(divider,'face à')||turnNext(divider)!==tamer.name)return;
    animal.label=label;animal.nodes=range(animal.name,skill);animal.loose=[skill];animal.none=false;
    const caption=a.previousSibling.previousSibling;
    animal.health=captureGauge(a,'apprivoisement',caption.textContent+' :');
    animal.gauge={source:a,prefix:[caption.textContent,a.previousSibling]};
    return {rows:[animal,tamer],divider};
  }

  // Un « /ul> » imprimé comme texte enferme le compagnon dans la liste de
  // l'arbitre. N'en sortir que la fiche entière, suivie du compte rendu.
  function companionTaming(title,heading,[a,b,c]){
    const start=turnNext(title);
    if(title.previousSibling||!turnElement(start,'em')||key(start.textContent)!=='le duo commence le tour')return;
    const animal=turnFighter(a,{health:/^[1-9]\d? vies? taux d'apprivoisement : (?:100|[1-9]?\d)%$/});
    const tamer=turnFighter(b),companion=turnFighter(c);
    if(!animal||!tamer||!companion||animal.name.className!=='bestiaire-nom'||turnNext(start)!==animal.name)return;
    const beast=key(animal.name.textContent),human=key(tamer.name.textContent),ally=key(companion.name.textContent);
    if(new Set([beast,human,ally]).size!==3||heading!=='[auto-domptage] '+human+' contre '+beast)return;
    const empty=turnNext(animal.last),slash=empty?.nextSibling,team=turnNext(slash);
    if(!turnLabel(empty,'capacités spéciales')||!abilityText(slash,/^:\s*\/$/)||!turnElement(team,'em')||
       !/^vitesse de l'équipe : \d{1,8}$/.test(key(team.textContent))||!plainTeam.test(team.textContent.trim())||
       turnNext(team)!==tamer.name)return;
    const label=turnNext(tamer.last),colon=label?.nextSibling,list=colon?.nextSibling;
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!is(list,'ul')||list.attributes.length||
       list.nextSibling||list!==c.parentElement||!turnSkill(list.firstChild,'capacité_spéciale inactive'))return;
    // Suivant le parseur, l’entité &gt; forme un deuxième nœud texte.
    const marker=list.firstChild.nextSibling;
    const end=abilityText(marker,/^\/ul$/)&&abilityText(marker.nextSibling,/^>$/)?marker.nextSibling:marker;
    const role=turnNext(end),rule=turnNext(companion.last),report=turnNext(rule);
    if(end===marker&&!abilityText(marker,/^\/ul>$/)||!abilityText(role,/^Compagnon\s*:$/)||turnNext(role)!==companion.name||
       !is(rule,'hr')||rule.attributes.length||report?.nodeType!==3||report.nextSibling||
       key(report.data)!==beast+' attaque '+human+' et lui fait '+animal.fields[1].val.textContent.trim()+' dégâts.')return;
    animal.nodes=range(animal.name,slash);
    animal.health=captureGauge(a,'apprivoisement','Capture et apprivoisement :',true);
    animal.gauge={source:a,prefix:[]};
    tamer.nodes=range(tamer.name,list);tamer.label=label;tamer.list=list;tamer.none=false;
    companion.nodes=range(role,companion.last);companion.ownership=role;
    return {rows:[animal,tamer,companion],teams:[team],release(){
      rememberChildren(title.closest('.postbody'),list);
      list.after(...range(end.nextSibling,report));
      for(const token of range(marker,end))token.remove();
    }};
  }
