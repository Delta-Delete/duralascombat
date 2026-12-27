  // Certains premiers tours ne portent pas encore de numéro.
  // Le trait d’origine sépare deux camps attestés, sans ajouter de titre.
  function sphinxCapture(root){
    if(!exactTurn(root,'captureSphinx')||!newFormatAllowed(root))return;
    const title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!title||!visibleMarker(title,root)||title.children.length||!/^\[capture\]\s+.+ - .+/i.test(title.textContent.trim())||
       frame.querySelectorAll('hr').length!==1||frame.querySelectorAll('div.titre').length!==1||unsafe([frame]))return;
    const split=frame.querySelector('hr'),rows=Array.from(frame.children).filter(n=>is(n,vital)).map(hp=>legacyTriplet(hp));
    if(split.parentElement!==frame||!visibleMarker(split,root)||split.attributes.length||rows.length<2||rows.length>3||
       rows.some(row=>!row||!range(title,row.name).length||!range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))||
       !rows.slice(0,-1).every(row=>range(row.last,split).length)||step(split)!==rows.at(-1).name)return;
    return rows.at(-1);
  }
  function captureProof(root){
    return !!sphinxCapture(root)||archiveMarkers.isCapture(root,n=>active(n)&&!concealed(n,root,true));
  }
  function repairCapture(root){
    if(!root.querySelector('div.vitalité')||!captureProof(root)||!independentArchive(root))return;
    const nodes=Array.from(root.querySelectorAll('div.vitalité')).filter(n=>active(n)&&!concealed(n,root)&&!n.closest('li,ul,ol'));
    if(nodes.length!==2)return;
    const rows=[];
    for(const hp of nodes){
      const name=hp.previousElementSibling,colon=hp.previousSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      const numeric=n=>is(n,'div')&&n.attributes.length===1&&!n.children.length&&integer(n.textContent)!==null;
      const label=(n,re)=>n?.nodeType===3&&re.test(n.data);
      if(!is(name,'strong')||!visibleMarker(name,root)||name.children.length||name.textContent.length>100||
         (!bareName(name)&&name.attributes.length)||!label(colon,/^\s*:\s*$/)||
         hp.attributes.length!==1||hp.children.length||!/^\s*\d+(?:\s+vies?)?\s*$/i.test(hp.textContent)||
         !label(sl,/^\s*Vitesse\s*:\s*$/i)||!is(speed,'div.vitesse')||!numeric(speed)||
         !label(dl,/^\s*Dégâts\s*:\s*$/i)||!is(damage,'div.dégâts')||!numeric(damage))return;
      let cap=step(damage),list=null,parent=null;
      if(!cap&&is(damage.parentElement,'div[align="center"]')){
        parent=damage.parentElement;cap=step(parent);
        if(label(cap,/^\s*Capacités spéciales\s*:\s*$/i)&&is(step(cap),'ul'))list=step(cap);
        else return;
        if(!Array.from(list.childNodes).every(n=>blank(n)||line(n)||is(n,'li'))||!list.querySelector(':scope > li')||
           list.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,.bestiaire-séparation')||unsafe([list]))return;
      }
      if(cap&&!label(cap,/^\s*Capacités spéciales\s*:\s*$/i)){
        if(parent)return;
        cap=null;
      }
      rows.push({hp,name,sl,speed,dl,damage,cap,list,parent});
    }
    const doc=root.ownerDocument;
    function replaceValue(v){
      const el=doc.createElement('strong');el.className=v.className;
      const children=Array.from(v.childNodes);el.append(...children);
      saveRepair(root,()=>{v.append(...children);el.replaceWith(v)});
      v.replaceWith(el);
    }
    function replaceLabel(v){
      const el=doc.createElement('span'),colon=doc.createTextNode(' : ');
      el.className='bestiaire-champ';el.textContent=v.data.trim().replace(/\s*:\s*$/,'');
      saveRepair(root,()=>{el.replaceWith(v);colon.remove()});v.replaceWith(el,colon);
    }
    for(const row of rows){
      const {hp,name,sl,speed,dl,damage,cap,list,parent}=row;
      if(!bareName(name)){
        saveRepair(root,()=>name.removeAttribute('class'));
        name.className=getProfile(name.textContent)?.category==='bestiaire'?'bestiaire-nom':'personnage';
      }
      if(parent){
        const anchor=doc.createComment(''),parts=range(cap,list);
        saveRepair(root,()=>{anchor.replaceWith(...parts)});
        cap.before(anchor);parent.append(doc.createElement('br'),...parts);
        const br=parts[0].previousSibling;saveRepair(root,()=>br.remove());
      }
      for(const v of [hp,speed,damage])replaceValue(v);
      for(const v of [sl,dl,cap].filter(Boolean))replaceLabel(v);
    }
  }
  function repairArchiveExtras(root){
    if(!archiveProof(root)||!independentArchive(root))return;
    const titles=Array.from(root.querySelectorAll('.titre,.titrerace')).filter(n=>visibleMarker(n,root)&&isCombatTitle(n.textContent));
    for(const pv of root.querySelectorAll(vital)){
      if(!active(pv)||concealed(pv,root)||pv.closest('li,ul,ol,s,del,strike'))continue;
      const name=pv.previousElementSibling,sep=pv.previousSibling;
      if(sep?.nodeType!==3)continue;
      const nativeSpan=is(name,'span.bestiaire-nom,span.bestiaire-name')&&name.attributes.length===1&&!name.children.length&&/^\s*:\s*$/.test(sep.data);
      const plainStrong=is(name,'strong')&&!name.attributes.length&&
        (!name.children.length||name.children.length===1&&is(name.firstElementChild,'font[color]')&&name.firstElementChild.attributes.length===1&&!name.firstElementChild.children.length)&&
        /^\s*:?\s*$/.test(sep.data)&&line(name.previousSibling);
      const plainName=line(name)&&titles.length&&/^\s*[\p{L}][\p{L}’' -]{1,60}\s*:\s*$/u.test(sep.data);
      if(!nativeSpan&&!plainStrong&&!plainName)continue;
      const sl=step(readField(pv,null,'vitalité').end),speed=step(sl),dl=step(readField(speed||pv,null,'vitesse').end),damage=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||!['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))||!['dégâts','absorption'].includes(stat(damage))||
         !/\d/.test(pv.textContent)||!(/\d/.test(speed.textContent)&&/\d/.test(damage.textContent)))continue;
      if(nativeSpan||plainStrong){
        if(!name.textContent.trim()||name.textContent.length>100)continue;
        const el=root.ownerDocument.createElement('strong');
        el.className=nativeSpan?'bestiaire-nom':'personnage';
        const old=sep.data;const children=Array.from(name.childNodes);
        saveRepair(root,()=>{sep.data=old;name.append(...children);el.replaceWith(name)});
        el.append(...children);
        name.replaceWith(el);if(!old.includes(':'))sep.data=' : ';
      }else{
        const actor=sep.data.replace(/\s*:\s*$/,'').trim();
        if(getProfile(actor)?.category!=='joueur'||!titles.some(t=>key(t.textContent).includes(key(actor))))continue;
        const el=root.ownerDocument.createElement('strong');el.className='personnage';el.textContent=actor;
        const old=sep.data;saveRepair(root,()=>{el.remove();sep.data=old});
        sep.before(el);sep.data=' : ';
      }
    }
    for(const label of root.querySelectorAll(header)){
      const title=trim(label.textContent),aura=labels.aura.test(title);
      if(!aura&&!/^capacités? spéciales?$/.test(title))continue;
      if(!is(step(label),aura?'font[color]':'div.sans_br'))continue;
      if(!active(label)||concealed(label,root)||label.closest('li,ul,ol'))continue;
      if(aura){
        const font=step(label),next=step(font),pv=step(label,'previousSibling');
        if(!is(font,'font[color]')||font.attributes.length!==1||!/^dodgerblue$/i.test(font.getAttribute('color'))||
           font.children.length||integer(font.textContent)===null||stat(pv)!=='vitalité'||!bareName(pv.previousElementSibling)||
           !is(next,header)||trim(next.textContent)!=='vitesse'||stat(step(next))!=='vitesse')continue;
        const val=root.ownerDocument.createElement('strong');val.className='aura';val.append(...Array.from(font.childNodes));
        saveRepair(root,()=>{font.append(...Array.from(val.childNodes));val.replaceWith(font)});
        font.replaceWith(val);
        continue;
      }
      const box=step(label),list=box?.firstElementChild,damage=step(label,'previousSibling');
      if(!is(box,'div.sans_br')||box.attributes.length!==1||!is(list,'ul,ol')||list.attributes.length||
         !['dégâts','absorption'].includes(stat(damage))||!Array.from(box.childNodes).every(n=>n===list||blank(n)||line(n))||
         !list.querySelector(':scope > li')||list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation')||
         unsafe([box])||!Array.from(list.childNodes).every(n=>blank(n)||line(n)||is(n,'li')))continue;
      const items=Array.from(list.children).filter(n=>is(n,'li'));
      if(items.some(li=>!is(li,liSelector)&&!(li.attributes.length===0&&is(li.firstElementChild,'em.capacité_spéciale')&&
           li.firstElementChild.attributes.length===1)))continue;
      for(const li of items){
        if(is(li,liSelector))continue;
        const em=li.firstElementChild,css=em.className;
        saveRepair(root,()=>{li.removeAttribute('class');em.className=css});
        li.className=css;em.removeAttribute('class');
      }
      const anchor=root.ownerDocument.createComment(''),nodes=Array.from(box.childNodes);
      saveRepair(root,()=>{box.append(...nodes);anchor.replaceWith(box)});
      box.before(anchor,...nodes);box.remove();
    }
  }
