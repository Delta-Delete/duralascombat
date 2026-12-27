  function turnElement(n,tag,cls=''){
    return is(n,tag)&&n.className===cls&&n.attributes.length===Number(!!cls)&&!n.children.length;
  }
  function turnNext(n){
    let next=n?.nextSibling;
    if(!line(next))return;
    while(neutralBreak(next))next=next.nextSibling;
    return next;
  }
  function turnLabel(n,kind,cls='bestiaire-champ'){
    return turnElement(n,cls==='fiche-champ'?'strong':'span',cls)&&key(n.textContent)===kind;
  }
  function turnRule(n,text=''){
    return turnElement(n,'div',text?'combat-séparation':'bestiaire-séparation')&&key(n.textContent)===text;
  }
  // Les deux libellés doivent suivre directement les valeurs sur des
  // lignes distinctes. Les mots du récit ne complètent jamais une ligne.
  function turnFighter(hp,{plain,rate,profile,typo,health=/^\d{1,8}$/,damage=/^\d{1,8}$/}={}){
    const colon=n=>abilityText(n,/^:$/);
    let first=hp.previousSibling,name;
    if(plain){
      const match=first?.nodeType===3&&/^([\p{L} ’'-]{2,60})\s*:$/u.exec(first.data.trim());
      if(!match)return;
      name=hp.ownerDocument.createElement('strong');
      name.className='bestiaire-nom';name.textContent=match[1].trim();
    }else{
      if(!colon(first))return;
      first=first.previousSibling;
      if(rate){
        if(!turnLabel(first,'taux de vitalité')||!colon(first.previousSibling))return;
        first=first.previousSibling.previousSibling;
      }
      name=first;
      if(!is(name,'strong')||!turnElement(name,'strong',name.className)||
         !/^[\p{L}][\p{L} ’'-]{0,59}$/u.test(name.textContent.trim())||
         !scopeRaces.has(key(name.className))&&!['bestiaire-nom','droïde'].includes(name.className))return;
    }
    if(!line(first.previousSibling)||siegeEngine(name.textContent)||!health.test(key(hp.textContent)))return;
    const fields=[];
    let last=hp;
    for(const kind of ['vitesse','dégâts']){
      const label=turnNext(last),sep=label?.nextSibling,val=sep?.nextSibling;
      const cls=profile?'fiche-champ':typo&&kind==='vitesse'?'bestiaire-chamap':'bestiaire-champ';
      if(!turnLabel(label,kind,cls)||!colon(sep)||!turnElement(val,'strong',kind)||
         !(kind==='vitesse'?/^\d{1,8}$/:damage).test(key(val.textContent)))return;
      fields.push({label,kind,val,after:[]});last=val;
    }
    return {name,first,last,fields,health:{val:hp,kind:'vitalité',after:[]},parents:[],nodes:range(first,last),none:true};
  }
  function turnSkill(item,cls='capacité_spéciale'){
    const title=item?.firstChild,body=title?.nextSibling,end=body?.nextSibling;
    return is(item,'li')&&item.className===cls&&item.attributes.length===1&&
      simpleTitle(title)&&!title.attributes.length&&abilityText(body,/^:\s*\S/)&&
      (!end||line(end)&&!end.attributes.length&&!end.nextSibling);
  }
  function turnSkills(row,count){
    const label=turnNext(row.last),colon=label?.nextSibling,list=turnNext(colon)||colon?.nextSibling;
    if(!turnLabel(label,'capacités spéciales')||!abilityText(colon,/^:$/)||!is(list,'ul')||list.attributes.length||
       list.querySelectorAll('li').length!==count||!Array.from(list.childNodes).every(n=>neutralBreak(n)||turnSkill(n)))return;
    return {...row,label,list,last:list,nodes:range(row.first,list),none:false};
  }
