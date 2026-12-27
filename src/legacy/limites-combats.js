  // Limites observées dans les anciens combats. Une adresse ne suffit
  // pas pour extraire une fiche : contrôler le groupe avant tout déplacement.
  function repairOpenTurns(root){
    const rule=['rongeurs','guivresAir','trollsGlaces','poupeesCarmina','explorateurs'].find(k=>archiveHas(root,k));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital)),block=heads[0]?.parentElement;
    if(!block||block!==root&&block.parentElement!==root)return;
    const names=heads.map(hp=>hp.previousElementSibling);
    if(heads.some((hp,i)=>!names[i]||!is(names[i],'strong')||hp.closest(untouched)||names[i].closest(untouched)||
       concealed(hp,root,true)||concealed(names[i],root,true)||!line(names[i].previousSibling)&&
       !(is(hp.parentElement,'strike')&&hp.parentElement.firstChild===names[i])))return;
    const ids=names.map(n=>key(n.textContent));
    const mob='gnome des fjords a|gnome des fjords b|gobelin a|gobelin b|gobelin c|gobelin d';
    const forms={
      rongeurs:"kaïna garnet|unda selach|rongeur d'os a|rongeur d'os b",
      guivresAir:"kahunaruku|esprit de kähan|guivre|guivre|élémentaire d'air",
      trollsGlaces:'saigo|ehawee|mirage|troll des glaces|troll des glaces',
      poupeesCarmina:'carmina von darken|baalumeth|'+(heads.length===10?'poupée de carmina|prudence de carmina|':
        'prudence de carmina|poupée de carmina|poupée de carmina|poupée de carmina|')+mob,
      explorateurs:"corbeau|image rémanente de corbeau|mowgl'ia|lana"
    };
    if(ids.join('|')!==forms[rule])return;
    if(rule==='explorateurs')return aquaticTeams(root,block,heads);
    if(rule==='rongeurs')return rodentHeadings(root,block,heads,names);
    const dividers=block.querySelectorAll('div.combat-séparation,div.bestiaire-séparation'),divider=dividers[0];
    if(dividers.length!==1||!is(divider.parentElement,liSelector)||divider.children.length||
       divider.attributes.length!==1||concealed(divider,root,true)||
       (rule==='guivresAir'?divider.textContent.trim():!versus(divider.textContent)))return;
    const groups=new Map();
    for(const [i,hp] of heads.entries()){
      const item=hp.closest('li');
      if(!item)continue;
      if(!is(item,liSelector)||item.parentElement!==block||item.attributes.length!==1||unsafe([item])||
         item.querySelector('li:not(ul > li),ol,blockquote,code,pre,dl,q')||concealed(item,root,true))return;
      let start=names[i];
      if(ids[i]==='mirage'){
        if(!is(start,'strong.invocation')||step(start)!==hp||step(hp)!==divider||!/^\d+$/.test(hp.textContent))return;
      }else if(!legacyTriplet(hp,true))return;
      if(start.parentElement!==item){
        const bar=hp.parentElement;
        if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==start||!is(bar.parentElement,'span')||
           bar.parentElement.attributes.length||bar.parentElement.childNodes.length!==1||
           bar.parentElement.parentElement!==item||hp.textContent!=='0'||ids[i]!=='troll des glaces')return;
        start=bar.parentElement;
      }
      if(divider.parentElement===item&&(divider.compareDocumentPosition(start)&4))start=divider;
      if(!groups.has(item))groups.set(item,start);
    }
    const expected=rule==='guivresAir'?['enfouissement','enfouissement']:
      rule==='trollsGlaces'?["la plume noire millénaire d'asmodéa",'rapidité','pet de glace']:
      heads.length===10?['/','lame de coeur']:['lame de coeur','/','/','/'];
    if(groups.size!==expected.length)return;
    const plans=[];
    for(const [item,start] of groups){
      const title=item.firstElementChild,parts=range(start,item.lastChild);
      if(!is(title,'em,i')||title.attributes.length||trim(title.textContent)!==expected[plans.length]||
         !line(start.previousSibling)||actorExample(range(item.firstChild,start))||!parts.length||
         parts.some(n=>n.nodeType===1&&(!is(n,'strong,span,br,div,u,ul')||concealed(n,root,true))))return;
      if(item.querySelector('ul')&&(rule!=='guivresAir'||start!==divider||item.querySelectorAll('ul').length!==1||
         !is(item.lastElementChild,'ul')||item.lastElementChild.querySelector(vital)))return;
      plans.push({item,parts});
    }
    for(const {item,parts} of plans){
      saveRepair(root,()=>item.append(...parts));item.after(...parts);
    }
    if(rule==='poupeesCarmina')goblinAbilities(root,heads.slice(-4));
    if(rule==='trollsGlaces'||rule==='poupeesCarmina'&&heads.length!==10)partialArchives.add(root);
  }

  // Les deux noms nus suivent un séparateur vide et un total manuel.
  // Une fois leur rôle établi, le lecteur de listes existant sait les sortir.
  function rodentHeadings(root,block,heads,names){
    const [first,ally,a,b]=heads,left=ally.parentElement,right=b.parentElement;
    const divider=block.querySelectorAll('div.bestiaire-séparation');
    if(!archiveProof(root)||!legacyTriplet(first)||!legacyTriplet(ally)||!is(left,liSelector)||!is(right,liSelector)||
       a.parentElement!==left||left.parentElement!==block||right.parentElement!==block||step(left)!==right||
       divider.length!==1||divider[0].parentElement!==left||divider[0].childNodes.length||
       !(ally.compareDocumentPosition(divider[0])&4)||!(divider[0].compareDocumentPosition(a)&4)||
       [left,right].some(n=>unsafe([n])||n.querySelector('li,ul,ol,dl,blockquote,code,pre,q'))||
       !is(left.firstElementChild,'em')||trim(left.firstElementChild.textContent)!=='calebasse piñata'||
       !is(right.firstElementChild,'em')||trim(right.firstElementChild.textContent)!=='rapidité')return;
    for(const hp of [a,b]){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      if(name.attributes.length||name.children.length||step(name)!==hp||!is(sl,header)||trim(sl.textContent)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent)||concealed(n,root,true)))return;
    }
    for(const name of names.slice(2)){
      saveRepair(root,()=>name.removeAttribute('class'));name.className='bestiaire-nom';
    }
  }

  // Les guillemets typographiques font partie de la classe. N'admettre
  // que la paire contiguë après le triplet du gobelin, sans présumer un état.
  function goblinAbilities(root,heads){
    for(const hp of heads){
      const row=legacyTriplet(hp),label=step(row?.last),a=step(label),b=step(a);
      if(!row||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||hp.closest('strike,li')||
         ![a,b].every((n,i)=>is(n,'li')&&n.className==='”capacité_spéciale”'&&n.attributes.length===1&&
           !unsafe([n])&&!n.querySelector('li,ul,ol,dl,blockquote,code,pre,.vitalité,.dégâts,.vitesse')&&
           is(n.firstElementChild,'em')&&trim(n.firstElementChild.textContent)===['hordes grouillantes','initiative'][i]))continue;
      for(const item of [a,b]){
        saveRepair(root,()=>{item.className='”capacité_spéciale”';resolvedAbilities.delete(item);});
        item.className='capacité_spéciale';resolvedAbilities.set(item,'unknown');
      }
    }
  }

  function aquaticTeams(root,block,heads){
    const teams=Array.from(block.children).filter(n=>is(n,'u'));
    const [players,enemy]=teams,title=block.firstElementChild;
    if(!is(title,'div[align="center"]')||!visibleMarker(title,root)||
       trim(title.textContent)!=="trio d'explorateurs - créatures aquatiques"||
       teams.length!==2||!teams.every(n=>!n.attributes.length&&!n.children.length&&visibleMarker(n,root))||
       trim(players.textContent)!=="équipe d'explorateurs"||trim(enemy.textContent)!=='équipe aquatique'||
       ![heads[0],heads[2],heads[3]].every(hp=>hp.parentElement===block&&legacyTriplet(hp)&&
          (players.compareDocumentPosition(hp)&4)&&(hp.compareDocumentPosition(enemy)&4)))return;
    // Un repère de lecture vide évite de changer le titre ou le nom du camp.
    const sep=root.ownerDocument.createElement('div');sep.className='combat-séparation';
    saveRepair(root,()=>sep.remove());enemy.before(sep);partialArchives.add(root);
  }
