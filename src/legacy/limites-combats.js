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
    if(rule==='poupeesCarmina'){
      if(heads.length!==10&&!fallenGoblins(root,block,heads.slice(-2)))partialArchives.add(root);
      goblinAbilities(root,heads.slice(-4));
    }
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

  // Les deux enveloppes des gobelins C et D se recouvrent. La première
  // englobe les PV et une seule puce, la deuxième commence à Initiative.
  // Conserver les rayures des effets et les butins dans leurs propres puces.
  function fallenGoblins(root,block,heads){
    const pairs=[];
    for(const hp of heads){
      const bar=hp.parentElement,shell=bar.parentElement,first=bar.lastChild,second=bar.nextSibling;
      const row=legacyTriplet(hp,true),label=step(row?.last);
      if(!is(bar,'strike')||bar.attributes.length||bar.firstChild!==hp.previousElementSibling||
         !is(shell,'span')||shell.attributes.length||shell.firstChild!==bar||!line(shell.previousSibling)||
         shell.parentElement!==(pairs.length?pairs[0].shell:block)||!row||hp.textContent!=='0'||hp.children.length||
         !is(label,header)||trim(label.textContent)!=='capacités spéciales'||step(label)!==first||
         ![first,second].every(n=>is(n,'li')&&n.className==='”capacité_spéciale”'&&n.attributes.length===1&&
           !unsafe([n])&&!n.querySelector('li,ul,ol,dl,blockquote,code,pre,.vitalité,.dégâts,.vitesse')&&
           !concealed(n,root,true)&&readableChildren(n))||
         !is(first.firstChild,'em')||trim(first.firstChild.textContent)!=='hordes grouillantes'||
         !is(second.firstChild,'strike')||!is(second.firstChild.firstChild,'em')||
         trim(second.firstChild.firstChild.textContent)!=='initiative')return false;
      pairs.push({bar,shell,second});
    }
    const [c,d]=pairs;
    if(step(c.second)!==d.shell||c.shell.lastChild!==d.shell||d.shell.lastChild!==d.second)return false;
    rememberChildren(root,block,c.shell,c.bar,d.shell,d.bar);
    for(const {bar,shell} of pairs.reverse())shell.replaceWith(...bar.childNodes,...Array.from(shell.childNodes).slice(1));
    return true;
  }

  // Les guillemets typographiques font partie de la classe. N'admettre
  // que la paire contiguë après le triplet du gobelin, sans présumer un état.
  function goblinAbilities(root,heads){
    for(const hp of heads){
      const row=legacyTriplet(hp),label=step(row?.last),a=step(label),b=step(a);
      if(!row||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||hp.closest('strike,li')||
         ![a,b].every((n,i)=>is(n,'li')&&n.className==='”capacité_spéciale”'&&n.attributes.length===1&&
           !unsafe([n])&&!n.querySelector('li,ul,ol,dl,blockquote,code,pre,.vitalité,.dégâts,.vitesse')&&
           (is(n.firstElementChild,'em')&&trim(n.firstElementChild.textContent)===['hordes grouillantes','initiative'][i]||
            i===1&&is(n.firstChild,'strike')&&is(n.firstChild.firstChild,'em')&&trim(n.firstChild.firstChild.textContent)==='initiative')))continue;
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
    saveRepair(root,()=>sep.remove());enemy.before(sep);
    if(!readAquaticEnemy(root,block,enemy))partialArchives.add(root);
  }

  // Le triplet coloré est une fiche seulement après l'équipe aquatique et
  // son total publié. Le butin et une éventuelle consigne restent en dehors.
  function readAquaticEnemy(root,block,enemy){
    const labels=["vitesse cumulée de l'équipe aquatique",'isonade','vitesse','dégâts'];
    const colors=['orange','green','orange','red'],rows=[];
    let cursor=enemy;
    for(const [i,label] of labels.entries()){
      const text=step(cursor),font=text?.nextSibling;
      if(text?.nodeType!==3||!line(text.previousSibling)||trim(text.data)!==label||!/:\s*$/.test(text.data)||
         !is(font,'font')||font.attributes.length!==1||font.getAttribute('color')!==colors[i]||font.children.length||
         !visibleMarker(font,root)||!/^\d{1,5}$/.test(font.textContent)||!line(font.nextSibling))return false;
      rows.push({text,font});cursor=font;
    }
    const box=step(cursor),bar=box?.firstChild,mark=box?.nextSibling,storm=step(mark),detail=storm?.nextSibling,loot=step(detail);
    if(!is(box,'span')||box.attributes.length||box.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
       bar.children.length!==1||!is(bar.firstChild,'em')||trim(bar.firstChild.textContent)!=='caché sous les vagues'||
       mark?.nodeType!==3||mark.data.trim()!=='[Imblocable]'||!line(mark.nextSibling)||
       !is(storm,'em')||storm.attributes.length||storm.children.length||trim(storm.textContent)!=='avis de tempête'||
       detail?.nodeType!==3||!/^\s*:\s*\S/.test(detail.data)||!line(detail.nextSibling)||
       !is(loot,'em')||loot.children.length||trim(loot.textContent)!=='butin'||
       loot.nextSibling?.nodeType!==3||!/^\s*:\s*\S/.test(loot.nextSibling.data)||
       [box,storm,loot].some(n=>!visibleMarker(n,root))||unsafe(range(enemy,loot)))return false;
    rememberChildren(root,block);
    const prize=root.ownerDocument.createElement('div');
    loot.before(prize);prize.append(loot,loot.nextSibling);
    for(const [i,{text,font}] of rows.entries()){
      if(i===0)continue;
      const label=root.ownerDocument.createElement(i===1?'strong':'span');
      label.className=i===1?'créature':'bestiaire-champ';label.textContent=text.data.split(':')[0].trim();
      const value=root.ownerDocument.createElement('strong');
      value.className=['','vitalité','vitesse','dégâts'][i];value.textContent=font.textContent;
      text.replaceWith(label,' : ');font.replaceWith(value);
    }
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    box.before(label,' : ',root.ownerDocument.createElement('br'));
    for(const parts of [[box,mark],[storm,detail]]){
      const li=root.ownerDocument.createElement('li');
      li.className='capacité_spéciale';parts[0].before(li);li.append(...parts);
      resolvedAbilities.set(li,'unknown');saveRepair(root,()=>resolvedAbilities.delete(li));
    }
    return true;
  }
