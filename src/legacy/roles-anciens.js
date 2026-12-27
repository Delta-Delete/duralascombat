  // Les mentions [Furtive] et analogues appartiennent à l'en-tête.
  // Garder le texte du juge à côté du nom, sans changer l'identifiant ni la race.
  // @include legacy/contrat-temple.js
  function specializationHeading(hp,root){
    if(!specializations.get(root)?.has(hp))return;
    const name=hp.previousElementSibling,qualifier=hp.previousSibling;
    if(name?.nextSibling!==qualifier||qualifier?.nodeType!==3)return;
    return {start:name,name,end:hp,parents:[],out:ko(effective(hp)),qualifier};
  }
  // Un seul tour laisse le titre des capacités vide entre les dégâts du
  // requin et son butin. Les quatre adversaires doivent être attestés.
  const sharkGaps=new WeakMap();
  function sharkPowers(root,foes,names){
    if(names.join('|')!=="kelpi 1|kelpi 2|requin habit sale|élémentaire d'eau")return false;
    const [,,hp,water]=foes;
    const plain=n=>n?.nodeType===1&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data)&&!rawProtected?.has(n);
    const br=n=>line(n)&&!n.attributes.length;
    const title=(n,value)=>plain(n)&&is(n,header)&&trim(n.textContent)===value;
    for(const life of [hp,water]){
      const name=life.previousElementSibling;
      if(!plain(name)||name.className!=='bestiaire'||!colon(name.nextSibling)||name.nextSibling.nextSibling!==life||
         !plain(life)||!/^\d+$/.test(life.textContent.trim()))return false;
      let end=life;
      for(const field of ['vitesse','dégâts']){
        const label=end.nextSibling?.nextSibling,gap=label?.nextSibling,val=gap?.nextSibling;
        if(!br(end.nextSibling)||!title(label,field)||!colon(gap)||!plain(val)||
           stat(val)!==field||!/^\d+$/.test(val.textContent.trim()))return false;
        end=val;
      }
      if(!br(end.nextSibling)||!title(end.nextSibling.nextSibling,'capacités spéciales'))return false;
    }
    const label=step(legacyTriplet(hp).last),punct=label?.nextSibling,loot=step(label),value=loot?.nextSibling;
    if(!colon(punct)||!br(punct.nextSibling)||!br(punct.nextSibling.nextSibling)||
       punct.nextSibling.nextSibling.nextSibling!==loot||!title(loot,'butin')||
       value?.nodeType!==3||rawProtected?.has(value)||!/^\s*:\s*1 aileron maléfique\s*$/i.test(value.data))return false;
    const list=step(step(legacyTriplet(water).last));
    if(!is(list,'ul')||list.attributes.length||!list.children.length||unsafe([list])||
       !Array.from(list.children).every(n=>is(n,liSelector)&&!concealed(n,root,true)&&n.textContent.trim()&&
         !n.querySelector(vital+',li,ul,ol,'+reservedZones)))return false;
    const next=water.previousElementSibling,between=range(value,next).slice(1,-1);
    if(between.length<2||between.length>5||!between.every(br))return false;
    // Le butin reste dans le message et sera lu après la carte, jamais comme effet.
    sharkGaps.set(label,{none:true,last:punct});
    saveRepair(root,()=>sharkGaps.delete(label));
    return true;
  }
  // @include legacy/koross.js
  // @include legacy/antre-liche.js
  // Le bloc de l’Avatar juxtapose titre, perte et bonus sans parenthèses.
  // Les trois variations sont des notes du juge. Aucune somme à appliquer.
  function prepareAvatar(root){
    const frame=root.firstElementChild,title=frame?.firstElementChild;
    if(!is(title,'div.titre')||title.textContent!=='Contre le Dieu Djöllfulin'||title.children.length||title.attributes.length!==1||
       !is(frame,'div')||frame.attributes.length||!visibleMarker(title,root)||!archiveContext(root)||!newFormatAllowed(root))return;
    const divider=frame.querySelector('div.combat-séparation'),name=step(divider);
    const plain=n=>n?.nodeType===1&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    if(!plain(divider)||divider.parentElement!==frame||divider.textContent!=='Contre'||!plain(name)||
       !is(name,'strong.bestiaire-nom')||name.textContent!=='Avatar de Lagmarù'||!line(name.previousSibling))return;
    const fields=[];
    let label=name;
    for(const [kind,next] of [['vitalité','Vitesse'],['vitesse','Dégâts'],['dégâts','Capacités spéciales']]){
      const colon=label.nextSibling,val=colon?.nextSibling;
      if(!abilityText(colon,/^:$/)||rawProtected?.has(colon)||!plain(val)||!is(val,'strong.'+kind)||
         !/^[1-9]\d{0,7}$/.test(val.textContent))return;
      const tags=kind==='vitalité'?[['#fa0000','{Boss}'],['red','-280']]:[];
      let end=val;
      for(const [color,text] of [...tags,['green','+150/tour']]){
        const gap=end.nextSibling,tag=gap?.nextSibling;
        if(!abilityText(gap,/^$/)||!plain(tag)||!is(tag,'font')||tag.getAttribute('color')!==color||tag.textContent!==text)return;
        end=tag;
      }
      label=step(end);
      if(!line(end.nextSibling)||!plain(label)||!is(label,header)||label.textContent!==next)return;
      fields.push([val,range(val.nextSibling,end)]);
    }
    if(!abilityText(label.nextSibling,/^:$/)||!line(label.nextSibling.nextSibling))return;
    for(let i=0;i<5;i++){
      const item=step(label),head=item?.firstChild,desc=head?.nextSibling;
      if(!is(item,'li')||item.attributes.length!==1||item.className!==(i?'capacité_spéciale':'capacité_spéciale active')||
         !simpleTitle(head)||head.attributes.length||displayHidden(head)||!description(desc)||rawProtected?.has(desc)||
         desc.nextSibling&&(!line(desc.nextSibling)||desc.nextSibling.attributes.length||desc.nextSibling.nextSibling))return;
      label=item;
    }
    if(step(label))return;
    for(const [val,notes] of fields)recordProtectionNote(root,val,notes);
  }
  function repairHistoricRoles(root){
    prepareAvatar(root);
    prepareArmy(root);
    if(exactTurn(root,'antreLiche'))return prepareCrypt(root);
    if(exactTurn(root,'contratKelpis'))return prepareContract(root);
    if(exactTurn(root,'captureManta'))return splitCaptureOpponent(root);
    const temple=exactTurn(root,'specialisationsKashay');
    if((!temple&&!exactTurn(root,'kelpis'))||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre,div.titrerace'),title=titles[0],block=title?.parentElement;
    if(titles.length!==1||!visibleMarker(title,root)||title.children.length||
       block!==root&&block.parentElement!==root)return;
    // Seule la séparation renseignée sépare les camps. Le Contre centré
    // du Kelpi reste un titre2, et les séparations vides du temple restent en place.
    const dividers=Array.from(block.children).filter(n=>temple?
      is(n,'div.bestiaire-séparation')&&n.textContent.trim():
      is(n,'div[align="center"]')&&n.attributes.length===1&&n.childNodes.length===1&&is(n.firstChild,'div.titre2'));
    const divider=dividers[0],rule=temple?divider:divider?.firstChild;
    if(dividers.length!==1||rule.children.length||rule.attributes.length!==1||!versus(rule.textContent)||
       !visibleMarker(rule,root)||!(title.compareDocumentPosition(divider)&4))return;
    const heads=Array.from(block.children).filter(n=>is(n,vital)&&bareName(n.previousElementSibling)&&
      visibleMarker(n,root)&&visibleMarker(n.previousElementSibling,root)&&(title.compareDocumentPosition(n)&4));
    const allies=heads.filter(n=>n.compareDocumentPosition(divider)&4);
    const foes=heads.filter(n=>divider.compareDocumentPosition(n)&4).filter(n=>legacyTriplet(n));
    if(!foes.length||!allies.length)return;
    if(temple){
      if(!is(title,'div.titrerace')||!/^\[temple kashay\]/i.test(title.textContent.trim())||
         !allies.some(n=>is(n.previousElementSibling,'strong.invocation')&&/^mirage d['’]/i.test(n.previousElementSibling.textContent)))return;
      // Une mention de classe dans un récit ne remplace jamais un triplet.
      const roles=allies.filter(n=>{
        const name=n.previousElementSibling,t=name.nextSibling;
        if(!line(name.previousSibling)||name.children.length||name.attributes.length!==1||
           t?.nodeType!==3||t.nextSibling!==n||!/^\s*\[(?:Furtive|Spéciale|Magique|Aventurière)\]\s*:\s*$/.test(t.data)||
           n.children.length||!/^\d+$/.test(n.textContent.trim()))return false;
        const sl=step(readField(n,null,'vitalité').end),speed=step(sl),dl=step(speed),damage=step(dl);
        return is(sl,header)&&trim(sl.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
          is(dl,header)&&trim(dl.textContent)==='dégâts'&&stat(damage)==='dégâts'&&
          [sl,speed,dl,damage].every(v=>visibleMarker(v,root));
      });
      if(roles.length!==4||new Set(roles.map(n=>trim(n.previousSibling.data))).size!==4)return;
      specializations.set(root,new Set(roles));
    }else{
      const names=foes.map(n=>key(n.previousElementSibling.textContent));
      if(!is(title,'div.titre')||!allies.some(n=>legacyTriplet(n))||
         !['kelpi 1','kelpi 2','requin habit sale'].every(name=>names.includes(name)))return;
      if(foes.length!==heads.length-allies.length||!sharkPowers(root,foes,names))partialArchives.add(root);
    }
    saveRepair(root,()=>specializations.delete(root));
  }
  // Une puce Vitesse non refermée englobe Contre et la seule tête de
  // l'adversaire. La liste de ses capacités commence à la puce suivante.
  function splitCaptureOpponent(root){
    if(!newFormatAllowed(root))return;
    const heads=root.querySelectorAll(vital),[lives,hp]=heads;
    if(heads.length!==2)return;
    const first=legacyTriplet(lives),second=legacyTriplet(hp);
    if(!first||!second||!visibleMarker(first.name,root)||!visibleMarker(lives,root)||
       key(first.name.textContent)!=='raie-manta'||key(second.name.textContent)!=='marania'||
       !/^([1-3]) vies? \(\1 CR à réussir\)$/i.test(lives.textContent.trim()))return;
    const item=hp.parentElement,block=lives.parentElement,caption=step(first.last),end=step(second.last);
    const label=n=>is(n,header)&&trim(n.textContent)==='capacités spéciales';
    if(!is(item,liSelector)||item.parentElement!==block||block!==root&&block.parentElement!==root||
       !label(caption)||step(caption)!==item||!label(end)||step(end)||!is(step(item),liSelector)||
       !is(item.firstElementChild,'em')||trim(item.firstElementChild.textContent)!=='vitesse'||
       item.querySelector('ul,ol,li,'+untouched)||unsafe([item])||concealed(item,root,true))return;
    const dividers=item.querySelectorAll('div.combat-séparation'),divider=dividers[0];
    if(dividers.length!==1||divider.parentElement!==item||divider.attributes.length!==1||divider.children.length||
       !versus(divider.textContent)||step(divider)!==second.name||!line(divider.previousSibling))return;
    const tail=range(divider,item.lastChild);
    // Ne jamais embarquer de note, nœud masqué ou autre champ après les dégâts.
    const sl=step(hp),speed=step(sl),dl=step(speed);
    const expected=[divider,second.name,hp,sl,speed,dl,second.last,end];
    const fields=tail.filter(n=>!line(n)&&!blank(n));
    if(fields.length!==expected.length||fields.some((n,i)=>n!==expected[i]||n.nodeType!==1||
       n.children.length||n.attributes.length!==1||concealed(n,root,true))||
       tail.some(n=>line(n)&&n.attributes.length))return;
    saveRepair(root,()=>item.append(...tail));
    item.after(...tail);
  }
