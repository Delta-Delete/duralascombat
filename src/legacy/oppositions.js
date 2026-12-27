  // Un premier tour sans numéro n'offre parfois aucun repère hors de
  // la dernière puce. Le titre doit nommer les deux acteurs dans l'ordre.
  function repairFirstOpposition(root){
    if(archiveHas(root,'duelsSansTour'))return openFirstDuel(root);
    if(archiveHas(root,'separationNain')||archiveHas(root,'discipleMirage'))repairHistoricDivider(root);
  }

  function openFirstDuel(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const dividers=root.querySelectorAll('div.combat-séparation,div.bestiaire-séparation');
    const sep=dividers[0],item=sep?.parentElement,block=item?.parentElement,title=block?.firstElementChild;
    if(dividers.length!==1||!is(item,'li.capacité_spéciale')||item.attributes.length!==1||
       !is(block,'div')||block!==root&&block.parentElement!==root||block.closest(untouched)||
       !is(title,'div.titre')||title.children.length||!visibleMarker(title,root)||
       !is(sep,'div.combat-séparation')||sep.attributes.length!==1||sep.children.length||trim(sep.textContent)!=='contre'||
       !line(sep.previousSibling)||!line(sep.nextSibling)||unsafe([item])||item.querySelector('li,ul,ol,'+reservedZones))return;
    const prefix=range(item.firstChild,sep).slice(0,-1),effect=item.firstElementChild;
    if(!is(effect,'em')||effect!==item.firstChild||effect.attributes.length||effect.children.length||actorExample(prefix)||
       !prefix.every(n=>n===effect||n.nodeType===3||line(n)&&!n.attributes.length)||
       !prefix.some(n=>n.nodeType===3&&/\p{L}/u.test(n.data)))return;
    const left=block.querySelector(vital),right=step(step(sep)),heads=[left,right];
    const rows=heads.map(hp=>legacyTriplet(hp,true));
    if(!rows.every(Boolean)||left.parentElement!==block||right.parentElement!==item||step(sep)!==rows[1].name)return;
    const [a,b]=rows.map(r=>key(r.name.textContent)),orion=b==='orion';
    if(key(title.textContent)!=='[pnj] '+a+' contre '+b||
       (orion?a!=='saigo'||trim(effect.textContent)!=='rapidité':
         a!=='rowtag'||b!=='g.l.a.d.i.a.t.o.r.'||trim(effect.textContent)!=='vitesse macabre'))return;
    const labels=rows.map(r=>step(r.last));
    if(!labels.every(n=>is(n,header)&&trim(n.textContent)==='capacités spéciales')||
       step(labels[0])!==block.querySelector('li')||!is(step(item,'previousSibling'),liSelector))return;
    const end=step(labels[1]);
    if(orion?end||!is(step(item),liSelector):end?.nodeType!==3||!/^\s*:\s*\/\.\s*$/.test(end.data)||step(end)||step(item))return;
    const nodes=range(sep,item.lastChild);
    if(!nodes.every(n=>n===sep||n.nodeType===3||line(n)&&!n.attributes.length||
       is(n,'strong,span')&&n.attributes.length===1&&!n.children.length))return;
    // Réutiliser le lecteur normal des notes de PV et des rubriques.
    // Ne valider le déplacement que si les deux fiches sont complètes.
    let valid=false;
    const undo=()=>item.append(...nodes);
    try{
      item.after(...nodes);
      valid=nodes.every(n=>n.nodeType!==1||visibleMarker(n,root))&&heads.every(hp=>{
        const card=parse(hp,root);
        return card&&!card.partial&&card.fields.length===2&&card.fields.every(f=>integer(f.val.textContent)!==null);
      });
      if(valid)saveRepair(root,undo);
    }finally{if(!valid)undo()}
  }

  // Un combattant retiré peut clore les lignes étoilées précédentes
  // même si le juge a laissé ses trois nombres intacts.
  function repairHistoricDivider(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const dwarf=archiveHas(root,'separationNain');
    const rules=root.querySelectorAll('div.combat-sérapation,div.combat-séparation,div.bestiaire-séparation');
    const rule=rules[0],block=rule?.parentElement,title=block?.querySelector('div.titre');
    if(rules.length!==1||!is(block,'div')||block!==root&&block.parentElement!==root||!visibleMarker(title,root)||
       !visibleMarker(rule,root)||rule.attributes.length!==1||rule.children.length||!line(rule.previousSibling)||
       !line(rule.nextSibling)||!(title.compareDocumentPosition(rule)&4))return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(dwarf){
      if(rule.className!=='combat-sérapation'||trim(rule.textContent)!=='contre'||
         key(title.textContent)!=='[pnj] thauthaudarmafur contre eldariàn'||heads.length!==11||
         trim(heads[0].previousElementSibling?.textContent)!=='eldariàn'||trim(heads[2].previousElementSibling?.textContent)!=='thauthaudarmafur'||
         ![heads[0],heads[2]].every(n=>n.parentElement===block&&visibleMarker(n,root))||!legacyTriplet(heads[2])||
         !(rule.compareDocumentPosition(heads[2])&4))return;
      const retired=heads[1].parentElement,first=heads[0],opening=first.nextSibling;
      const poison=opening?.nextSibling,end=poison?.nextSibling;
      if(!defeatedBlock(retired)||retired.parentElement!==block||step(retired)!==rule||
         trim(retired.firstElementChild.textContent)!=='giscard'||retired.querySelectorAll(header).length!==3||
         ![heads[1],step(step(heads[1])),retired.lastElementChild].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&
           !n.children.length&&integer(n.textContent)!==null&&visibleMarker(n,root))||
         opening?.nodeType!==3||!/^\s*\(\s*[−-]\s*$/.test(opening.data)||!is(poison,'span.poison')||
         poison.attributes.length!==1||poison.className!=='poison'||poison.children.length||
         !visibleMarker(poison,root)||!/^\d+$/.test(poison.textContent)||end?.nodeType!==3||
         !/^\s*\/\s*tour\)\s*$/i.test(end.data)||!line(end.nextSibling))return;
      poison.classList.add('stat-malus');
      if(!legacyTriplet(first)){poison.className='poison';return;}
      retiredBoundaries.add(retired);
      saveRepair(root,()=>{retiredBoundaries.delete(retired);poison.className='poison';});
    }else{
      if(rule.className!=='bestiaire-séparation'||trim(rule.textContent)!=='versus'||
         key(title.textContent)!=='les aventurières contre le disciple'||heads.length!==4||
         heads.map(n=>key(n.previousElementSibling?.textContent)).join('|')!=='talya|ehawee|mirage|disciple du maître'||
         !heads.every(n=>n.parentElement===block&&visibleMarker(n,root))||
         step(heads[2])!==rule||step(rule)!==heads[3].previousElementSibling||
         ![heads[0],heads[1],heads[3]].every(n=>legacyTriplet(n)))return;
    }
    const original=rule.className;
    saveRepair(root,()=>rule.className=original);rule.className='combat-séparation';
  }
