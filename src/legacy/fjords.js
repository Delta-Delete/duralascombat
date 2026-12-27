  // La première ligne barrée du gnome A commence par un retour. Au T6 la
  // dernière rayure englobe deux triplets complets puis un crochet isolé.
  function repairFjords(root){
    if(!exactTurn(root,'gnomesFjords')||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital));
    const names=['dame ara','yọr','brelok, roi du clan bibelot','gnome sorcier',
      ...'abcdef'.split('').map(s=>'gnome des fjords '+s)];
    if(heads.length!==names.length||heads.some((hp,i)=>!visibleMarker(hp,root)||!bareName(hp.previousElementSibling)||
       !visibleMarker(hp.previousElementSibling,root)||key(hp.previousElementSibling.textContent)!==names[i]))return;
    const actor=heads[0],block=actor.parentElement;
    if(!archiveProof(root)||block!==root&&block.parentElement!==root)return;
    const shellOf=hp=>{
      const bar=hp.parentElement,shell=bar.parentElement;
      return is(bar,'strike')&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&
        shell.childNodes.length===1&&shell.parentElement===block&&!unsafe([shell])?shell:null;
    };
    const first=shellOf(heads[4]),gap=first?.firstChild.firstChild;
    if(first&&line(gap)&&!gap.attributes.length&&gap.nextSibling===heads[4].previousElementSibling&&
       heads[4].textContent==='0'&&first.querySelectorAll(vital).length===1){
      saveRepair(root,()=>first.firstChild.prepend(gap));first.before(gap);
    }
    const last=shellOf(heads[8]);
    if(last&&shellOf(heads[9])===last)splitFjordPair(root,last,heads.slice(8));
  }

  function splitFjordPair(root,shell,heads){
    const bar=shell.firstChild,tail=bar.lastChild;
    if(tail?.nodeType!==3||tail.data!=='[')return;
    const groups=[];
    let cursor=bar.firstChild;
    for(const hp of heads){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      if(name!==cursor||step(name)!==hp||!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
         [hp,speed,damage].some(n=>n.children.length||!/^\d+$/.test(n.textContent)||!visibleMarker(n,root)))return;
      const parts=range(name,damage);
      if(parts.length!==11||parts.some(n=>n.nodeType===3?!blank(n):!visibleMarker(n,root)))return;
      groups.push(parts);cursor=step(damage);
    }
    if(cursor!==tail)return;
    const boxes=[],kids=Array.from(bar.childNodes);
    saveRepair(root,()=>{for(const box of boxes)box.remove();bar.replaceChildren(...kids);});
    for(const parts of groups){
      const box=root.ownerDocument.createElement('div');
      box.className='combat-vaincu';boxes.push(box);shell.before(box);box.append(...parts);
    }
  }
