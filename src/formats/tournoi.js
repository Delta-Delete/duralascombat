  // Tournoi des Petits Peuples. Les deux fiches sont autonomes, sans liste
  // de pouvoirs. Le titre et l'initiative peuvent employer des surnoms.
  function readDiceTournament(root){
    const frame=root.firstElementChild,title=frame?.querySelector('div.titre');
    if(!is(frame,'div')||frame.attributes.length||!title||title.parentElement!==frame||
       !/^\[(?:tour \d{1,2}|quart de finale \d{1,2}|demi[ -]finale \d{1,2}|finale)\] [^<>]{1,90} - [^<>]{1,110}$/u.test(key(title.textContent)))return;
    if(!archiveContext(root)||!newFormatAllowed(root)||publishedBefore2024(root)||unsafe([frame])||
       frame.querySelector(reservedZones)||rawOpening.test(frame.textContent)||!visibleMarker(frame,root))return;
    const dividers=frame.querySelectorAll('.combat-séparation'),divider=dividers[0];
    const centers=frame.querySelectorAll('div[align="center"]');
    if(title.children.length||frame.querySelectorAll('.titre').length!==1||centers.length!==2||
       dividers.length!==1||!is(divider,'div')||divider.parentElement!==frame||divider.children.length||
       key(divider.textContent)!=='versus'||frame.querySelectorAll('.bestiaire-champ').length!==6||
       frame.querySelectorAll('.vitalité,.vitesse,.dégâts').length!==6)return;
    const intro=range(title,centers[0]).slice(1,-1);
    if(!/(?:débute le tour(?:\/combat)?|attaque en première)\b/u.test(key(intro.map(n=>n.textContent).join(' '))))return;
    const rows=Array.from(centers,diceFighter);
    if(rows.some(row=>!row))return;
    function gap(a,b){
      const nodes=range(a,b);
      return nodes.length>2&&nodes.slice(1,-1).every(n=>line(n)||(n.nodeType===3&&!n.data.trim()));
    }
    if(!gap(rows[0].nodes.at(-1),divider)||!gap(divider,centers[1]))return;
    try{
      const cards=rows.map(build);
      recognizeZeroKO(cards,false);
      decorateTitle(title,cards);
      decorate(divider,'data-fdc-versus');
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

  function diceFighter(center){
    const media=center.firstChild;
    if(center.attributes.length!==1||center.childNodes.length!==1||!is(media,'img')||!active(media)||
       !/^https:\/\//i.test(media.getAttribute('src')||'')||Array.from(media.attributes).some(a=>/^on/i.test(a.name)))return;
    let cursor=center.nextSibling;
    function take(){const n=cursor;cursor=n?.nextSibling;return n}
    function colon(n){return n?.nodeType===3&&/^\s*:\s*$/.test(n.data)}
    function label(n,type){
      return is(n,'span.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&key(n.textContent)===type;
    }
    if(!line(take()))return;
    const name=take();
    if(!is(name,'strong')||name.children.length||!key(name.textContent)||name.textContent.length>100||
       (name.attributes.length&&!(name.attributes.length===1&&scopeRaces.has(name.className)))||!colon(take()))return;
    const hp=take();
    if(!is(hp,'strong.vitalité')||hp.attributes.length!==1||!diceHealth(hp))return;
    const health={kind:'vitalité',val:hp,after:[]},fields=[];
    if(cursor?.nodeType===3&&/^\s*[-−]\s*\d{1,8}\s*$/.test(cursor.data))health.after.push(take());
    for(const kind of ['vitesse','dégâts']){
      if(!line(take()))return;
      const field=take();
      if(!label(field,kind)||!colon(take()))return;
      const val=take();
      if(!is(val,'strong.'+kind)||val.attributes.length!==1||val.children.length||!/^\d{1,8}$/.test(key(val.textContent)))return;
      fields.push({kind,label:field,val,after:[]});
    }
    if(!line(take()))return;
    const die=take(),value=take();
    if(!label(die,'dé utilisé')||value?.nodeType!==3||!/^\s*:\s*\p{L}[\p{L} ’'-]{0,49}$/u.test(value.data)||
       (cursor&&!line(cursor)))return;
    return {name,media,parents:[center,name],noPortrait:true,nodes:range(center,value),
      health,fields,die:[die,value],none:true};
  }

  // Conserver l'opération et l'arrondi du juge, y compris les corrections
  // barrées et les pertes publiées à l'extérieur de la balise de vitalité.
  function diceHealth(hp){
    if(!hp.children.length)return /^\d{1,8}(?:\s*[-−]\s*\d{1,8}(?:\s*[*×]\s*\d{1,3}(?:[.,]\d{1,3})?)?\s*=\s*\d{1,8}){0,2}$/.test(key(hp.textContent));
    const [old,current]=hp.childNodes;
    return hp.childNodes.length===2&&is(old,'span')&&!old.attributes.length&&old.childNodes.length===1&&
      is(old.firstChild,'strike')&&!old.firstChild.attributes.length&&!old.firstChild.children.length&&
      /^\d{1,8}$/.test(key(old.textContent))&&current.nodeType===3&&/^\d{1,8}$/.test(key(current.data));
  }
