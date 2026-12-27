  // Les deux officiers portent un qualificatif entre le nom et les PV.
  // Valider le titre, le couple de rôles et les deux triplets avant de
  // reconnaître ces limites. Un nom cité dans Rapidité ne suffit jamais.
  function prepareArmy(root){
    const title=root.querySelector('div.titre');
    if(!title||!/^\[Bataille\] L['’]Armée de Koross - Les Dùralassiens - T[123]$/i.test(title.textContent.trim())||
       title.children.length||!visibleMarker(title,root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=title.parentElement;
    if(frame!==root&&frame.parentElement!==root||frame.querySelectorAll('div.titre').length!==1)return;
    const heads=Array.from(frame.querySelectorAll('strong.bestiaire-nom')).filter(n=>
      abilityText(n.nextSibling,/^\{Classe (magique|aventurière)\} :$/));
    if(heads.length!==2)return;
    const officers=[];
    for(const [i,name] of heads.entries()){
      const rank=name.nextSibling,hp=rank.nextSibling,parent=name.parentElement;
      const barred=!i&&is(parent,'strike')&&!parent.attributes.length&&is(parent.parentElement,'span')&&
        parent.parentElement.parentElement===frame&&!parent.parentElement.attributes.length&&
        parent.parentElement.childNodes.length===1&&parent.firstChild===name;
      if(!barred&&(parent!==frame||!line(name.previousSibling))||name.attributes.length!==1||
         key(name.textContent)!==['sous-général','koross, le général aventurier'][i]||
         rank.data.trim()!==['{Classe magique} :','{Classe aventurière} :'][i]||rawProtected?.has(rank)||
         !visibleMarker(name,root)||!is(hp,'strong.vitalité')||!visibleMarker(hp,root)||hp.children.length||
         !/^\d{1,8}$/.test(hp.textContent)||barred&&hp.textContent!=='0')return;
      if(i?name.children.length!==1||!is(name.firstChild,'span.icon.boss')||name.firstChild.childNodes.length||
         name.firstChild.attributes.length!==2||name.firstChild.getAttribute('title')!=='{Boss}':name.children.length)return;
      let end=hp;
      for(const field of ['vitesse','dégâts']){
        const label=step(readField(end,null,stat(end)).end),value=step(label);
        if(!is(label,header)||trim(label.textContent)!==field||label.children.length||!visibleMarker(label,root)||
           stat(value)!==field||value.children.length||!visibleMarker(value,root)||!/^\d{1,8}$/.test(value.textContent))return;
        end=value;
      }
      const label=step(readField(end,null,'dégâts').end);
      if(!abilityHeading(label)||!combatDetail(label))return;
      officers.push([hp,{qualifier:rank.data.trim().slice(0,-2),label}]);
    }
    const boss=officers[1][1];
    boss.powers=commanderPowers(boss.label);
    for(const [hp,role] of officers){
      armyRoles.set(hp,role);
      saveRepair(root,()=>armyRoles.delete(hp));
    }
    // Une espace avant le retour à la ligne masque le compteur au lecteur
    // de PV seuls. Le propriétaire et le séparateur bornent cette ligne.
    for(const name of frame.querySelectorAll('strong.invocation')){
      const colon=name.nextSibling,hp=colon?.nextSibling,gap=hp?.nextSibling;
      if(name.parentElement!==frame||name.children.length||name.textContent!=='Mirage {Ehawee}'||
         !line(name.previousSibling)||!abilityText(colon,/^:$/)||!is(hp,'strong.vitalité')||
         hp.children.length||hp.textContent!=='1000'||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         gap?.nodeType!==3||gap.data.trim()||!line(gap.nextSibling)||!is(step(gap),'div.bestiaire-séparation'))continue;
      const preceding=Array.from(frame.children).filter(n=>is(n,'strong.vitalité')&&n.compareDocumentPosition(name)&4).at(-1);
      const owner=preceding&&legacyTriplet(preceding)?.name;
      if(!is(owner,'strong.elfe')||owner.textContent!=='Ehawee'||!visibleMarker(owner,root))continue;
      saveRepair(root,()=>hp.after(gap));
      gap.remove();
    }
  }

  // La quatrième ligne est un lien du juge, parfois barré avec l'effet.
  // Déplacer les nœuds originaux seulement au montage de la carte.
  function commanderPowers(label){
    const rows=[];
    let next=step(label);
    for(const expected of ['Protection','Colossal','Anti-furtif','Koross V2']){
      const crossed=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&
        is(next.firstChild,'strike')&&!next.firstChild.attributes.length;
      const head=crossed?next.firstChild.firstChild:next,desc=head?.nextSibling;
      if(!is(head,'i')||head.attributes.length||head.textContent!==expected||!description(desc)||
         rawProtected?.has(desc)||crossed&&desc.nextSibling)return;
      if(expected==='Koross V2'){
        const link=head.firstChild;
        if(head.childNodes.length!==1||!is(link,'a.postlink')||link.children.length||
           !/^https:\/\/i\.pinimg\.com\/originals\/[a-f0-9/]+\.jpg$/i.test(link.getAttribute('href')||'')||
           Array.from(link.attributes).some(a=>!['href','target','rel','class'].includes(a.name))||
           link.getAttribute('target')!=='_blank'||link.className!=='postlink')return;
      }else if(head.children.length)return;
      const parts=crossed?[next]:[head,desc];
      if(crossed&&abilityText(next.nextSibling,/^\[Imblocable\]$/))parts.push(next.nextSibling);
      if(!line(parts.at(-1).nextSibling))return;
      rows.push({parts,...legacyStateFlags(parts.map(n=>n.textContent).join(''))});
      next=step(parts.at(-1));
    }
    if(abilityHeading(next)&&combatDetail(next))next=step(next);
    const targets=rapidityLine(label,next);
    if(!targets||step(targets.at(-1)))return;
    rows.push({parts:targets,unknown:true});
    return {label,rows,last:targets.at(-1)};
  }
