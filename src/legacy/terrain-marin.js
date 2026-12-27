  // Sur ces tours, les deux listes ont des titres et des portées distincts.
  // Les capacités communes de la horde et les vitesses publiées restent hors des cartes.
  function readMarine(root){
    if(!archiveContext(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones)||rawOpening.test(frame.textContent))return;
    const titles=frame.querySelectorAll('div.titre'),title=titles[0];
    const separators=frame.querySelectorAll('.combat-séparation'),divider=separators[0];
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||title.parentElement!==frame||
       separators.length!==1||divider.parentElement!==frame||!visibleMarker(divider,root)||
       !simpleRule(divider)||!versus(divider.textContent))return;
    const skarn=/^intrusion de skarniens des mers(?: \(t[23]\))?$/.test(key(title.textContent));
    if(!skarn&&!/^combat pirates - reine blergh(?: \(t3\))?$/.test(key(title.textContent)))return;
    const heads=Array.from(frame.querySelectorAll(vital));
    const players=['garzvorgh dit "kalevala"','edward kidd'];
    if(skarn&&heads.length===12)players.push('pirate a','pirate b');
    const enemies=skarn?['skarnien des mers a','skarnien des mers b','skarnien des mers c','skarnien des mers d',
      'vermine de choc des mers a','vermine de choc des mers b','scélé-rat des mers a','scélé-rat des mers b']:
      ['reine blergh','blergh a','blergh b','blergh c'];
    if(!skarn&&heads.length===7)enemies.push('blergh d');
    const names=players.concat(enemies);
    if(heads.length!==names.length)return;
    const rows=[];
    for(const [index,hp] of heads.entries()){
      const name=hp.previousElementSibling,boss=names[index]==='reine blergh',mark=name?.nextSibling;
      const fallen=is(hp.parentElement,'div.combat-vaincu')&&hp.parentElement.parentElement===frame;
      if(!is(name,'strong')||name.children.length||key(name.textContent)!==names[index]||!visibleMarker(name,root)||
         !fallen&&hp.parentElement!==frame||fallen&&hp.textContent.trim()!=='0'||mark?.nodeType!==3||mark.nextSibling!==hp||
         !(boss?/^\s*\[BOSS\]\s*:\s*$/i:/^\s*:\s*$/).test(mark.data)||
         !!(name.compareDocumentPosition(divider)&4)!==(index<players.length))return;
      const fields=[];
      let val=hp,label;
      for(const kind of ['vitalité','vitesse','dégâts']){
        if(kind!=='vitalité'){
          label=val;
          if(!is(label,header)||trim(label.textContent)!==kind||!visibleMarker(label,root)||label.children.length||
             label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data))return;
          val=label.nextSibling.nextSibling;
        }
        if(!is(val,'strong')||val.className!==kind||val.attributes.length!==1||val.children.length||
           !visibleMarker(val,root)||!/^\d{1,8}$/.test(val.textContent.trim()))return;
        const after=[];
        let cursor=val.nextSibling;
        while(cursor&&!line(cursor)&&after.length<12){
          if(cursor.nodeType!==3&&!(is(cursor,'span.stat-bonus,span.stat-malus')&&cursor.attributes.length===1&&
             !cursor.children.length&&visibleMarker(cursor,root)&&/^\d+$/.test(cursor.textContent)))return;
          after.push(cursor);cursor=cursor.nextSibling;
        }
        const note=after.map(n=>n.textContent).join('').replace(/\s+/g,'');
        if(!line(cursor)||note&&!/^(?:\([+-]\d+(?:\/tour|T1)\)){1,2}(?:\(=>[+-]\d+\/tour\))?$/.test(note))return;
        fields.push({kind,val,label,after});
        val=step(cursor);
      }
      const blocks=[];
      while(is(val,'div.sans_br')&&blocks.length<2){
        const heading=val.firstElementChild,list=heading?.nextElementSibling;
        if(val.attributes.length!==1||val.children.length!==2||!is(heading,header)||heading.children.length||
           !visibleMarker(heading,root)||!is(list,'ul')||list.attributes.length||!list.children.length||
           !Array.from(val.childNodes).every(n=>n===heading||n===list||blank(n))||
           !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector)&&!concealed(n,root,true)&&
             n.textContent.trim()&&!n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre')))return;
        blocks.push({box:val,heading,list});val=step(val);
      }
      const [first,second]=blocks,terrain=skarn||index<2;
      if(!first||is(val,'div.sans_br')||trim(first.heading.textContent)!==
         (terrain&&!second?'bonus/malus de terrain':'capacités spéciales')||
         second&&(!terrain||trim(second.heading.textContent)!=='bonus/malus de terrain'))return;
      const end=blocks.at(-1).box;
      rows.push({name,nodes:range(name,end),qualifier:boss?mark:null,out:fallen,health:fields.shift(),fields,
        label:first.heading,list:first.list,parents:blocks.map(b=>b.box),appendix:second?[second.heading,second.list]:[]});
    }
    try{
      const cards=rows.map(build);
      decorateTitle(title,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
