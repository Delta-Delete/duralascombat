  // Deux balisages défectueux de Shelzee. Dans les deux cas, vérifier tous
  // les bords du bloc avant de déplacer le premier nœud.
  function repairWrappedAbilities(root){
    if(!root.querySelector('strong.naga')||!archiveProof(root))return;
    const names=Array.from(root.querySelectorAll('strong.naga'))
      .filter(n=>key(n.textContent)==='shelzee'&&active(n)&&!concealed(n,root));
    const [name]=names;
    if(names.length!==1||!newFormatAllowed(name)||name.closest('li,ul,ol'))return;
    const hp=step(name),actor=stat(hp)==='vitalité'&&legacyTriplet(hp);
    if(!actor)return;
    const label=step(actor.last),first=step(label);
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!active(label)||
       !is(first,'ul,span')||first.attributes.length||first.parentElement!==name.parentElement||unsafe([first]))return;
    const divider=n=>is(n,'.combat-séparation')&&active(n)&&simpleRule(n)&&versus(n.textContent);
    if(is(first,'ul')){
      const list=first,kids=Array.from(list.childNodes);
      const sep=kids.find(divider),last=kids.findLastIndex(n=>is(n,liSelector));
      if(last<0||!sep||kids.indexOf(sep)<last||
         !kids.slice(0,last+1).every(n=>is(n,liSelector)||blank(n)||line(n)))return;
      const tail=kids.slice(last+1);
      if(!tail.every(n=>n===sep||blank(n)||line(n)||is(n,'dl.codebox.spoiler')&&
         /^dég[aâ]ts?\s*:?$/i.test(n.firstElementChild?.textContent.trim()||'')))return;
      saveRepair(root,()=>list.replaceChildren(...kids));
      list.after(...tail);
      return;
    }

    // L'autre enveloppe contient la liste et les deux adversaires. Seuls
    // les span neutres de la liste sont retirés. Conserver les puces elles-mêmes.
    const shell=first,children=Array.from(shell.children);
    const lists=children.filter(n=>is(n,'ul')),seps=children.filter(divider);
    if(lists.length!==1||lists[0].attributes.length||seps.length!==1||
       children.indexOf(lists[0])>=children.indexOf(seps[0]))return;
    const list=lists[0],visibleHP=Array.from(shell.querySelectorAll(vital));
    if(visibleHP.length!==2||visibleHP.some(n=>!active(n)||concealed(n,root)||!(seps[0].compareDocumentPosition(n)&4))||
       visibleHP.map(n=>key(n.previousElementSibling?.textContent||'')).join('|')!=='sylhsilscesth|izzirszaaz')return;
    const saved=new Map(),flat=[];
    const remember=n=>saved.set(n,Array.from(n.childNodes));
    const emptyBar=n=>is(n,strike)&&!n.attributes.length&&!n.textContent.trim()&&!n.children.length;
    function flatten(n,depth=0){
      if(depth>8)return false;
      remember(n);
      for(const q of n.childNodes){
        if(line(q)||blank(q)){flat.push(q);continue}
        if(emptyBar(q))continue;
        if(is(q,liSelector)&&!displayHidden(q)&&
           !q.querySelector('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,'+reservedZones)){
          flat.push(q);
          continue;
        }
        if(!is(q,'span')||q.attributes.length||!flatten(q,depth+1))return false;
      }
      return true;
    }
    if(!flatten(list))return;
    const items=flat.filter(n=>is(n,liSelector)),shellKids=Array.from(shell.childNodes),pos=shellKids.indexOf(list);
    if(items.length!==6||!shellKids.slice(0,pos).every(n=>blank(n)||emptyBar(n)))return;
    const states=items.filter(li=>/\[bloquée?\]\s*$/i.test(li.textContent.trim())&&li.querySelector(strike)&&
      !li.matches('.bloquée,.volée,.utilisée,.inactive,.active')).map(li=>[li,li.className]);
    remember(shell);
    remember(shell.parentElement);
    saveRepair(root,()=>{
      for(const [li,classes] of states)li.className=classes;
      for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);
    });
    list.replaceChildren(...flat);
    for(const [li] of states)li.classList.add('bloquée');
    shell.replaceWith(list,...shellKids.slice(pos+1));
  }
