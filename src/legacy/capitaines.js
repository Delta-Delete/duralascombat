  // Un duel de capitaines ne publie pas de dégâts numériques. Les valeurs
  // des manœuvres ne complètent jamais le triplet du capitaine.
  function readCaptains(root){
    if(!root.querySelector('div.combat-séparation')||!archiveContext(root)||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild,title=frame?.firstChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div.titre')||title.children.length||
       !visibleMarker(title,root)||!isCombatTitle(title.textContent)||!frame.textContent.includes('CAPITAINE')||
       rawOpening.test(frame.textContent)||unsafe([frame])||frame.querySelector(reservedZones+','+strike)||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll('.combat-séparation').length!==1||
       frame.querySelectorAll('ul,ol').length!==2||frame.querySelectorAll(vital).length!==2)return 0;
    const sep=frame.querySelector('.combat-séparation'),second=step(sep);
    if(!is(sep,'div')||sep.attributes.length!==1||sep.children.length||!versus(sep.textContent)||concealed(sep,root))return 0;
    const shown=n=>n?.nodeType===1&&!n.children.length&&n.attributes.length===1&&n.classList.length===1&&!concealed(n,root,true);
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data);
    function officer(name){
      if(!bareName(name)||!shown(name)||!/^CAPITAINE\s+[\p{L}][\p{L} ’'-]{0,80}$/u.test(name.textContent.trim()))return;
      const hp=step(name),sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage),list=step(label);
      if(![hp,speed,damage].every(n=>shown(n)&&colon(n.previousSibling)&&line(n.nextSibling))||
         stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         ![hp,speed].every(n=>/^\d{1,8}$/.test(n.textContent.trim()))||damage.textContent.trim()!=='-'||
         ![sl,dl,label].every(n=>is(n,header)&&shown(n))||trim(sl.textContent)!=='vitesse'||trim(dl.textContent)!=='dégâts'||
         trim(label.textContent)!=='capacités de capitaine'||!is(list,'ul')||list.attributes.length||concealed(list,root))return;
      return {name,list,label,health:readField(hp,null,'vitalité'),
        fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')],parents:[],noPortrait:true};
    }
    function maneuvers(list){
      const rows=Array.from(list.childNodes).filter(n=>!neutralBreak(n));
      return !!rows.length&&rows.every(n=>is(n,liSelector)&&n.attributes.length===1&&!concealed(n,root)&&
        is(n.firstChild,'em,i')&&!n.firstChild.children.length&&!!n.firstChild.textContent.trim()&&
        n.firstChild.nextSibling?.nodeType===3&&/^\s*:/.test(n.firstChild.nextSibling.data)&&/:\s*\S/.test(n.textContent)&&
        !n.querySelector('ul,ol,li,div,.bestiaire-champ,.vitalité,.combat-séparation,.titre')&&
        Array.from(n.querySelectorAll('*')).every(v=>is(v,'em,i,br,strong.vitesse,strong.dégâts')&&!concealed(v,root)));
    }
    const a=officer(step(title)),b=officer(second);
    if(!a||!b||key(a.name.textContent)===key(b.name.textContent)||step(b.list)||!maneuvers(b.list))return 0;
    const holder=sep.parentElement;
    if(holder!==frame){
      // La frontière ne peut être que le suffixe de la dernière manœuvre.
      const inList=holder===a.list&&is(step(sep,'previousSibling'),liSelector);
      const inItem=is(holder,liSelector)&&holder.parentElement===a.list&&holder===a.list.lastElementChild&&
        is(holder.firstChild,'em,i')&&(line(sep.previousSibling)||is(sep.previousSibling,'strong.vitesse,strong.dégâts'));
      if((!inList&&!inItem)||a.list!==frame.lastElementChild||!range(sep,b.list).length||step(a.list))return 0;
      rememberChildren(root,frame,holder);
      a.list.after(...range(sep,b.list));
    }
    if(step(a.list)!==sep||!maneuvers(a.list)){restore(root);return 0}
    try{
      const cards=[a,b].map(row=>build({...row,nodes:range(row.name,row.list)}));
      decorate(sep,'data-fdc-versus');
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
