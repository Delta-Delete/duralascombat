  // Forumactif ferme certains li à la capacité suivante, après une ou
  // deux autres fiches. Ne dégager que des blocs complets et réversibles.
  function attestedDefeat(hp,name,root){
    if(!name||!root||!/^atomisé(?:e)?$/i.test(hp.textContent.trim())||
       !hp.querySelector(strike)||name.textContent.trim().length>100)return false;
    const prefix=key(name.textContent)+' est ko';
    if(!Array.from(root.querySelectorAll('.titre,.titrerace')).some(n=>visibleMarker(n,root)&&isCombatTitle(n.textContent)))return false;
    return [root,...root.querySelectorAll('*')].some(n=>active(n)&&Array.from(n.childNodes).some(t=>
      t.nodeType===3&&!rawProtected?.has(t)&&key(t.data).includes(prefix)));
  }
  function legacyTriplet(hp,enclosed=false){
    if(!is(hp,vital))return;
    const name=hp.previousElementSibling;
    const unknown=enclosed&&is(name,'.bestiaire-nom')&&!hp.children.length&&/^\?{2,3}$/.test(hp.textContent.trim());
    const barred=enclosed&&is(name,'.bestiaire-nom')&&is(name.parentElement,strike)&&
      !hp.children.length&&/^[\p{L} ’'-]{1,48}$/u.test(hp.textContent.trim());
    const atomized=enclosed&&hp.querySelector(strike)&&/^atomisé(?:e)?$/i.test(hp.textContent.trim());
    if(!bareName(name)||displayHidden(name)||displayHidden(hp)||name.textContent.trim().length>150||hp.previousSibling?.nodeType!==3||
       !/^\s*:\s*$/.test(hp.previousSibling.data)||step(name)!==hp||!line(name.previousSibling)&&
       !(enclosed&&(!name.previousSibling&&is(name.parentElement,strike)||
         blank(name.previousSibling)&&line(name.previousSibling.previousSibling)))||
       !unknown&&!barred&&!atomized&&!/\d/.test(hp.textContent)&&!ko(hp.textContent)&&!attestedDefeat(hp,name,hp.closest('.postbody')))return;
    let last=readField(hp,null,'vitalité').end,label=step(last),speed=false,damage=false;
    const frame=name.parentElement;
    if(enclosed&&!label&&is(frame,strike)&&!frame.attributes.length&&frame.firstChild===name&&frame.lastChild===hp&&
       is(frame.parentElement,'span')&&!frame.parentElement.attributes.length&&frame.parentElement.childNodes.length===1){
      last=frame.parentElement;label=step(last);
    }
    if(is(label,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(label.querySelector(':scope > dt')?.textContent.trim()||'')&&
       !unsafe([label])){last=label;label=step(last)}
    for(let i=0;i<5&&is(label,header);i++){
      const val=step(label),kind=stat(val),caption=trim(label.textContent);
      if(!kind||displayHidden(label)||displayHidden(val)||!range(last,label).some(line)&&!is(last,'dl.codebox.spoiler')||
         !/^\s*:\s*$/.test(range(label,val).slice(1,-1).map(n=>n.textContent).join(''))||
         !(/\d/.test(val.textContent)||unknown&&!val.children.length&&/^\?{2,3}$/.test(val.textContent.trim())||kind==='aura'&&/^(?:brisée|épuisée|dissipée|bloquée)$/i.test(val.textContent.trim())))break;
      if(kind==='aura'&&labels.aura.test(caption)&&!speed&&!damage){}
      else if(kind==='vitesse'&&caption==='vitesse'&&!speed&&!damage)speed=true;
      else if((kind==='dégâts'&&/^(dégâts?|absorption|soins?)$/.test(caption)||kind==='absorption'&&caption==='absorption')&&speed&&!damage)damage=true;
      else break;
      last=readField(val,label,kind).end;label=step(last);
    }
    return speed&&damage?{name,last}:null;
  }
  // Dans les anciens tours de faction, les noms collectifs ne sont pas
  // des combattants. Le titre seul ne suffit pas pour autoriser une reprise.
  function factionProof(title,root){
    if(!archiveHas(root,'guerreFaction')||!/\b(?:guerre|faction|garde|clan|armée)\b/i.test(title.textContent))return false;
    const sides=key(title.textContent).split(' contre ');
    if(sides.length!==2||sides.some(s=>!s||s.length>120)||sides[0]===sides[1]||/\bbestiaire\b/i.test(title.textContent))return false;
    const block=title.parentElement;
    const dividers=Array.from(block.querySelectorAll('div.bestiaire-séparation,div.combat-séparation')).filter(n=>
      n.parentElement===block&&visibleMarker(n,root)&&simpleRule(n)&&(!n.textContent.trim()||versus(n.textContent)));
    if(!dividers.length)return false;
    const fighters=[];
    for(const hp of block.querySelectorAll(vital)){
      if(hp.closest('ul,ol,li')||!visibleMarker(hp,root)||!(title.compareDocumentPosition(hp)&4))continue;
      const row=legacyTriplet(hp);
      if(!row||siegeEngine(row.name.textContent))continue;
      if(range(row.name,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))fighters.push(row);
    }
    return dividers.some(sep=>fighters.some(f=>f.last.compareDocumentPosition(sep)&4)&&
      fighters.some(f=>sep.compareDocumentPosition(f.name)&4));
  }
  function archiveProof(root){
    return Array.from(root.querySelectorAll('.titre,.titrerace,.combat-séparation,.convergence > h1')).some(n=>visibleMarker(n,root)&&
      (is(n,'.titre,.titrerace')?(isCombatTitle(n.textContent)&&!/\bbestiaire\b/i.test(n.textContent)||is(n,'div.titrerace')&&factionProof(n,root)):
       is(n,'.convergence > h1')?/\(T\.?\s*\d{1,3}\)\s*$/i.test(n.textContent):versus(n.textContent)&&simpleRule(n)));
  }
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
      const sl=step(readField(pv,null,'vitalité').end),speed=step(sl),dl=step(readField(speed||pv,null,'vitesse').end),damage=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||!['dégâts','dégât','absorption','soin','soins'].includes(trim(dl.textContent))||!['dégâts','absorption'].includes(stat(damage))||
         !/\d/.test(pv.textContent)||!(/\d/.test(speed.textContent)&&/\d/.test(damage.textContent)))continue;
      if(sep?.nodeType!==3)continue;
      const nativeSpan=is(name,'span.bestiaire-nom,span.bestiaire-name')&&name.attributes.length===1&&!name.children.length&&/^\s*:\s*$/.test(sep.data);
      const plainStrong=is(name,'strong')&&!name.attributes.length&&
        (!name.children.length||name.children.length===1&&is(name.firstElementChild,'font[color]')&&name.firstElementChild.attributes.length===1&&!name.firstElementChild.children.length)&&
        /^\s*:?\s*$/.test(sep.data)&&line(name.previousSibling);
      if(nativeSpan||plainStrong){
        if(!name.textContent.trim()||name.textContent.length>100)continue;
        const el=root.ownerDocument.createElement('strong');
        el.className=nativeSpan?'bestiaire-nom':'personnage';
        const old=sep.data;const children=Array.from(name.childNodes);
        saveRepair(root,()=>{sep.data=old;name.append(...children);el.replaceWith(name)});
        el.append(...children);
        name.replaceWith(el);if(!old.includes(':'))sep.data=' : ';
      }else if(line(name)&&titles.length&&/^\s*[\p{L}][\p{L}’' -]{1,60}\s*:\s*$/u.test(sep.data)){
        const actor=sep.data.replace(/\s*:\s*$/,'').trim();
        if(getProfile(actor)?.category!=='joueur'||!titles.some(t=>key(t.textContent).includes(key(actor))))continue;
        const el=root.ownerDocument.createElement('strong');el.className='personnage';el.textContent=actor;
        const old=sep.data;saveRepair(root,()=>{el.remove();sep.data=old});
        sep.before(el);sep.data=' : ';
      }
    }
    for(const label of root.querySelectorAll(header)){
      if(!active(label)||concealed(label,root)||label.closest('li,ul,ol'))continue;
      if(labels.aura.test(trim(label.textContent))){
        const font=step(label),next=step(font),pv=step(label,'previousSibling');
        if(!is(font,'font[color]')||font.attributes.length!==1||!/^dodgerblue$/i.test(font.getAttribute('color'))||
           font.children.length||integer(font.textContent)===null||stat(pv)!=='vitalité'||!bareName(pv.previousElementSibling)||
           !is(next,header)||trim(next.textContent)!=='vitesse'||stat(step(next))!=='vitesse')continue;
        const val=root.ownerDocument.createElement('strong');val.className='aura';val.append(...Array.from(font.childNodes));
        saveRepair(root,()=>{font.append(...Array.from(val.childNodes));val.replaceWith(font)});
        font.replaceWith(val);
      }
      if(!/^capacités? spéciales?$/.test(trim(label.textContent)))continue;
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
