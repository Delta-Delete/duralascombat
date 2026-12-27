  // Vérifications communes des combattants, des triplets et des séparateurs.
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
