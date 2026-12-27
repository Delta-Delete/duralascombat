  // Un duel de capitaines ne publie pas de dégâts numériques. Les valeurs
  // des manœuvres ne complètent jamais le triplet du capitaine.
  function readCaptains(root){
    if(!root.querySelector('div.combat-séparation')||!archiveContext(root)||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild,title=frame?.firstChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div.titre')||
       !visibleMarker(title,root)||!isCombatTitle(title.textContent)||!frame.textContent.includes('CAPITAINE')||
       rawOpening.test(frame.textContent)||unsafe([frame])||frame.querySelector(reservedZones+','+strike)||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll('.combat-séparation').length!==1||
       frame.querySelectorAll('ul,ol').length!==2||Array.from(frame.querySelectorAll(vital)).filter(n=>!n.closest('li')||bareName(n.previousElementSibling)).length!==2)return 0;
    const sep=frame.querySelector('.combat-séparation');
    if(!is(sep,'div')||sep.attributes.length!==1||sep.children.length||!versus(sep.textContent)||concealed(sep,root))return 0;
    const shown=n=>n?.nodeType===1&&!n.children.length&&n.attributes.length===1&&n.classList.length===1&&!concealed(n,root,true);
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data);
    // Les deux totaux manuels précèdent les noms. Une annonce centrée
    // peut ouvrir le duel et la note du tour peut fermer la dernière liste.
    function note(n){
      if(!is(n,'div[align="center"]')||n.attributes.length!==1||n.children.length||
         n.textContent.length>180||concealed(n,root,true))return false;
      const text=key(n.textContent);
      return /\b(?:tour|initiative|combat)\b/i.test(text)||
        [a,b].some(row=>text.startsWith(key(row.name.textContent)+' commence '));
    }
    const intro=step(title),centered=is(intro,'div[align="center"]');
    if(centered&&(intro.attributes.length!==1||!visibleMarker(intro,root)||
       intro.querySelector('ul,ol,.bestiaire-champ,.combat-séparation')||intro.textContent.length>650))return 0;
    function teamStart(n){
      if(n?.nodeType!==3||!/^vitesse de l['’]équipe\s*:\s*$/i.test(n.data.trim()))return;
      const speed=n.nextSibling;
      if(is(speed,'strong.vitesse')&&shown(speed)&&/^\d{1,8}$/.test(speed.textContent.trim())&&line(speed.nextSibling))return step(speed);
    }
    const start=centered?step(intro):intro,first=teamStart(start),second=teamStart(step(sep));
    if(!!first!==!!second||centered&&!first)return 0;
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
    // Dans le titre enrichi, les deux mentions désignent exactement les
    // capitaines inscrits sous les bandeaux. Ne pas déplacer ces liens.
    function duelTitle(){
      if(!title.children.length)return true;
      // Une espace insécable peut occuper son propre nœud de texte.
      const parts=Array.from(title.childNodes).filter(n=>n.nodeType!==3||n.data.trim());
      if(!first||parts.length!==5)return false;
      const [opening,left,middle,right,round]=parts;
      if(![opening,middle,round].every(n=>n.nodeType===3)||key(opening.data)!=='combat'||
         !versus(middle.data)||!/^t\.[1-9]\d*$/i.test(round.data.trim()))return false;
      const links=[left,right];
      if(!links.every(n=>forumMention(n,root)&&(!n.hasAttribute('data-id')||
         n.getAttribute('data-id')===n.getAttribute('href').slice(2)))||left.getAttribute('href')===right.getAttribute('href'))return false;
      const names=links.map(n=>key('capitaine '+n.textContent.trim().slice(1)));
      return [a,b].every(row=>names.includes(key(row.name.textContent)));
    }
    // Un seul mot ou groupe en gras, avec au plus une couleur de race.
    // Une statistique ou une autre fiche ne peut pas servir de libellé.
    function orderTitle(n){
      if(!is(n,'em,i')||!n.textContent.trim()||concealed(n,root,true))return false;
      if(!n.children.length)return true;
      if(!first||n.attributes.length||n.children.length!==1||n.textContent.length>180)return false;
      const bold=n.firstElementChild,word=bold.firstElementChild||bold;
      if(!is(bold,'strong')||bold.children.length>1||concealed(bold,root,true)||
         bold!==word&&bold.attributes.length)return false;
      return is(word,'strong')&&!word.children.length&&!!word.textContent.trim()&&!concealed(word,root,true)&&
        (!word.attributes.length&&bold===word||word.attributes.length===1&&scopeRaces.has(word.className));
    }
    function detail(n){
      if(concealed(n,root,true))return false;
      if(is(n,'em,i,br,strong.vitesse,strong.dégâts'))return true;
      if(!first||!is(n,'strong')||n.children.length||n.attributes.length>1)return false;
      if(is(n,vital))return /^[+−-]?\d{1,8}%?$/.test(n.textContent.trim());
      return (!n.attributes.length||scopeRaces.has(n.className))&&n.textContent.trim().length<=100;
    }
    function maneuvers(list){
      const rows=Array.from(list.childNodes).filter(n=>!neutralBreak(n));
      return !!rows.length&&rows.every(n=>is(n,liSelector)&&n.attributes.length===1&&!concealed(n,root)&&
        orderTitle(n.firstChild)&&
        n.firstChild.nextSibling?.nodeType===3&&/^\s*:/.test(n.firstChild.nextSibling.data)&&/:\s*\S/.test(n.textContent)&&
        !n.querySelector('ul,ol,li,div,.bestiaire-champ,.combat-séparation,.titre')&&
        Array.from(n.querySelectorAll('*')).every(child=>n.firstChild.contains(child)||detail(child)));
    }
    const a=officer(first||start),b=officer(second||step(sep));
    if(!a||!b||key(a.name.textContent)===key(b.name.textContent)||step(b.list)||!duelTitle())return 0;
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
    const end=b.list.lastElementChild;
    if(first&&note(end)&&!step(end)){
      rememberChildren(root,frame,b.list);
      b.list.after(end);
    }
    if(step(a.list)!==sep||!maneuvers(a.list)||!maneuvers(b.list)){restore(root);return 0}
    try{
      const cards=[a,b].map(row=>build({...row,nodes:range(row.name,row.list)}));
      decorate(sep,'data-fdc-versus');
      recognizeZeroKO(cards,false);
      if(first)teamBanners(root,cards);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
