  function repairScopedNestedArena(root){
    if(!exactTurn(root,7260,166660))return;
    const visible=n=>n&&!n.closest('code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]')&&!concealed(n,root);
    const title=root.querySelector('.titre'),outer=title?.parentElement,main=outer?.parentElement;
    if(!is(title,'div.titre')||!is(outer,'li.capacité_spéciale')||!is(main,'div')||!visible(title)||
       !combatTitle.test(title.textContent)||!is(outer.firstElementChild,'em')||
       Array.from(outer.children).filter(n=>is(n,'.titre')).length!==1)return;
    const children=Array.from(outer.childNodes),start=children.indexOf(title),tail=children.slice(start);
    if(start<1||!tail.length||!children.slice(0,start).some(n=>n.nodeType===3&&n.data.trim())||unsafe(tail))return;
    const hp=Array.from(outer.querySelectorAll(vital)).filter(visible);
    if(hp.length!==2||hp[0].parentElement!==outer||hp[1].parentElement===outer||!bareName(hp[0].previousElementSibling)||!bareName(hp[1].previousElementSibling))return;
    const caps=Array.from(outer.querySelectorAll(header)).filter(n=>/^capacités?(?: spéciales?)?$/.test(trim(n.textContent)));
    if(caps.length!==2)return;
    const firstList=step(caps[0]),secondList=step(caps[1]);
    if(!is(firstList,'ul')||!is(secondList,'ul')||firstList.parentElement!==outer||secondList.parentElement!==hp[1].parentElement)return;
    const shell=firstList.nextElementSibling;
    if(!is(shell,'em,i')||shell.attributes.length||!shell.contains(hp[1])||!shell.contains(secondList))return;
    const saved=new Map();const remember=n=>{if(!saved.has(n))saved.set(n,Array.from(n.childNodes))};
    function flattenList(n){
      const out=[];remember(n);
      for(const kid of n.childNodes){
        if(is(kid,liSelector)||line(kid)||blank(kid)){out.push(kid);continue;}
        if(!is(kid,'em,i,span')||kid.attributes.length||!kid.querySelector(liSelector))return null;
        const f=flattenList(kid);if(!f)return null;out.push(...f);
      }
      return out;
    }
    const firstItems=flattenList(firstList);
    if(!firstItems||firstItems.filter(n=>is(n,liSelector)).length<2||
       firstItems.some(n=>n.nodeType===1&&n.querySelector(vital+','+fast+',.dégâts,.titre,.combat-séparation')))return;
    let body=shell;
    while(body!==hp[1].parentElement){
      remember(body);
      if(body.children.length!==1||!is(body.firstElementChild,'em,i')||body.firstElementChild.attributes.length||
         !Array.from(body.childNodes).every(n=>n===body.firstElementChild||blank(n)))return;
      body=body.firstElementChild;
    }
    remember(body);
    const bodyParts=Array.from(body.childNodes);
    if(bodyParts.filter(n=>is(n,'.combat-séparation')).length!==1||!bodyParts.includes(secondList)||unsafe(bodyParts))return;
    remember(outer);remember(main);
    saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids)});
    outer.after(...tail);
    firstList.replaceChildren(...firstItems);
    shell.replaceWith(...bodyParts);
  }
