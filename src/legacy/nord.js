  // Certains tours du Nord ont perdu leurs balises de titre ou de champ.
  // Prouver la structure entière avant de toucher à la première ligne.
  function repairNorth(root){
    const duo=archiveHas(root,'duoNord'),pair=archiveHas(root,'chichigas'),hunt=archiveHas(root,'chasseGnome');
    if(!(duo||pair||hunt)||!archiveContext(root)||!newFormatAllowed(root))return;
    const block=root.firstElementChild;
    if(!is(block,'div')||block.attributes.length||unsafe([block])||block.querySelector('blockquote,q,code,pre,form,iframe,.quote'))return;
    const heads=Array.from(block.querySelectorAll(vital));
    if(heads.some(hp=>!visibleMarker(hp,root)||!visibleMarker(hp.previousElementSibling,root)||
       !(bareName(hp.previousElementSibling)||duo&&is(hp.previousElementSibling,'strong')&&!hp.previousElementSibling.attributes.length)||step(hp.previousElementSibling)!==hp))return;
    if(hunt)return repairCopiedGnome(root,block,heads);
    const names=duo?['Selsya Åsa','Ingvar','Chichiga A','Chichiga B','Chichiga C','Chichiga D','Chichiga E','Krkonoše A','Krkonoše B']:
      ['Yọr','Chichiga A','Chichiga B','Chichiga C'];
    if(heads.length!==names.length||heads.some((hp,i)=>hp.previousElementSibling.textContent.trim()!==names[i]))return;
    const parts=Array.from(block.children).filter(n=>is(n,'div'));
    const [title,divider]=parts,first=title?.firstChild;
    if(parts.length!==2||!visibleMarker(title,root)||!visibleMarker(divider,root)||divider.children.length||
       title.childNodes.length!==1||!range(title,heads[0]).length||!range(heads[duo?1:0],divider).length)return;
    if(duo){
      if(!is(title,'[align="center"]')||first.nodeType!==3||!/^Duo du Nord – Monstres de la Toundra tour 2$/i.test(first.data.trim())||
         !/^[-]+VERSUS[-]+$/.test(divider.textContent.trim())||!/^Le Duo du Nord débute le tour$/i.test(step(title)?.textContent.trim()))return;
    }else{
      const intro=step(title);
      if(first.localName!=='class="titre"'||first.attributes.length||first.children.length||
         !/^Yọr CONTRE les Chichigas(?: T3)?$/.test(first.textContent.trim())||!is(intro,'em')||
         !visibleMarker(intro,root)||intro.textContent.trim()!=='Yọr commence le combat'||!versus(divider.textContent))return;
    }
    const unmarked=[],labels=[],groups=[],bars=new Set();
    for(const [i,hp] of heads.entries()){
      if(i<(duo?2:1)){if(hp.parentElement!==block)return;continue}
      const parent=hp.parentElement,shell=parent.parentElement,name=hp.previousElementSibling;
      const speedTitle=step(hp),speed=step(speedTitle),damageTitle=step(speed),damage=step(damageTitle);
      const ability=step(damage),list=step(ability);
      if(!is(speed,'strong.vitesse')||!is(damage,'strong.dégâts')||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent.trim())||!visibleMarker(n,root))||
         !is(ability,header)||trim(ability.textContent)!=='capacités spéciales'||!visibleMarker(ability,root)||
         !(duo?is(list,'ul')&&list.querySelectorAll(liSelector).length===1:is(list,liSelector))||concealed(list,root,true)||
         list.querySelector('ol,ul,.vitalité,.dégâts,.vitesse,.titre,.bestiaire-champ,[hidden],[style]'))return;
      for(const [field,key] of [[speedTitle,'vitesse'],[damageTitle,'dégâts']]){
        if(trim(field.textContent)!==key)return;
        if(duo){
          if(field.nodeType!==3||!line(field.previousSibling)||!/:\s*$/.test(field.data))return;
          labels.push(field);
        }else if(!is(field,header)||!visibleMarker(field,root))return;
      }
      if(duo&&!name.attributes.length)unmarked.push(name);
      if(parent===block){if(!range(divider,name).length)return;continue}
      if(!is(parent,'strike')||parent.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1||
         shell.parentElement!==block||!range(divider,shell).length||hp.textContent.trim()!=='0')return;
      const nodes=range(name,list);
      if(!nodes.length)return;
      bars.add(parent);const loot=step(list);
      if(duo&&loot?.nodeType===3&&/^Butin : .+/.test(loot.data))nodes.push(...range(list,loot).slice(1));
      groups.push({shell,nodes});
    }
    if(groups.length!==(duo?3:2)||bars.size!==(duo?3:1))return;
    const included=new Set(groups.flatMap(g=>g.nodes));
    for(const bar of bars)if(Array.from(bar.childNodes).some(n=>!included.has(n)&&!line(n)&&!blank(n)))return;
    rememberChildren(root,block,...bars);
    for(const n of [title,divider]){
      const tag=root.ownerDocument.createElement('div');
      tag.className=n===title?'titre':'combat-séparation';
      tag.textContent=n.textContent;n.replaceWith(tag);
    }
    for(const name of unmarked){
      saveRepair(root,()=>name.removeAttribute('class'));name.className='bestiaire-nom';
    }
    for(const field of labels){
      const label=root.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=field.data.split(':')[0].trim();
      field.replaceWith(label,' : ');
    }
    for(const {shell,nodes} of groups){
      const box=root.ownerDocument.createElement('div');
      box.className='combat-vaincu';shell.before(box);box.append(...range(nodes[0],nodes.at(-1)));
    }
    for(const bar of bars)bar.parentElement.remove();
  }

  // Copie en texte brut. Seules les lignes nom, triplet et capacité sont
  // converties. Image, famille, description et butin restent dans le message.
  function repairCopiedGnome(root,block,heads){
    const nodes=Array.from(block.childNodes).filter(n=>!line(n)&&!blank(n));
    const title=nodes[0],[vs,name,image,caption,family,description,stats,power,loot]=nodes.slice(-9);
    const text=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
    if(heads.length!==2||!text(title,/^Combat\s*:$/i)||!text(vs,/^VS$/i)||!is(heads[1].previousElementSibling,'strong.invocation')||
       heads.some(hp=>!legacyTriplet(hp)||!range(title,hp).length||!range(hp,vs).length)||
       !text(image,/^Image\s*:$/)||!text(caption,/^Description des Lieux .+/)||!text(family,/^Famille\s*:\s*.+/)||
       !text(description,/^Description\s*:\s*.+/)||!text(power,/^Capacité spéciale\s*:\s*Sorcier\s*:\s*.+/)||
       !text(loot,/^Butin\s*:\s*.+/)||stats?.nodeType!==3)return;
    const values=/^Statistiques de base\s*:\s*Vitalité\s*:\s*(\d+)\s*;\s*Vitesse\s*:\s*(\d+)\s*;\s*Dégâts\s*:\s*(\d+)$/.exec(stats.data.trim());
    const crossed=is(name,'span')&&!name.attributes.length&&name.childNodes.length===1&&is(name.firstChild,'strike')&&
      !name.firstChild.children.length&&!name.firstChild.attributes.length&&visibleMarker(name,root);
    if(!values||crossed!==(values[1]==='0')||!crossed&&name.nodeType!==3||name.textContent.trim()!=='Gnome sorcier')return;
    const element=(tag,cls,value)=>{
      const el=root.ownerDocument.createElement(tag);
      if(cls)el.className=cls;
      if(value)el.textContent=value;
      return el;
    };
    const field=t=>element('span','bestiaire-champ',t);
    const parts=[element('strong','bestiaire-nom',name.textContent),' : ',element('strong','vitalité',values[1]),
      element('br'),field('Vitesse'),' : ',element('strong','vitesse',values[2]),
      element('br'),field('Dégâts'),' : ',element('strong','dégâts',values[3])];
    const list=element('ul');
    list.append(element('li','capacité_spéciale',power.data.slice(power.data.indexOf(':')+1).trim()));
    parts.push(element('br'),field('Capacité spéciale'),' : ',list);
    rememberChildren(root,block);
    title.replaceWith(element('div','titre',title.data));vs.replaceWith(element('div','combat-séparation',vs.data));
    if(crossed){
      const box=element('div','combat-vaincu');box.append(...parts);name.replaceWith(box);
    }else name.replaceWith(...parts);
    stats.remove();power.remove();
  }
