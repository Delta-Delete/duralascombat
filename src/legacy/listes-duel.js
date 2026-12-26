  function saveRepair(root,revert){
    if(!repairs.has(root))repairs.set(root,[]);
    repairs.get(root).push(revert);
  }
  // Une liste mal fermée peut englober le bandeau adverse et le début
  // de la première fiche barrée. La capacité de celle-ci et les autres
  // fiches barrées sont alors deux frères du premier li.
  function freeCrossedDuel(root,item,sep,team){
    const first=item.nextSibling,group=first?.nextSibling;
    const shell=step(team),bar=shell?.firstElementChild,speed=team.lastElementChild;
    const caption=step(item,'previousSibling');
    const blocked='[hidden],[inert],blockquote,q,.spoiler,.spoiler_content,.quote,.signature_div,.post-signature,ul,ol,code,pre';
    if(!is(caption,header)||!active(caption)||!/^capacités? spéciales?$/.test(trim(caption.textContent))||
       !is(item.firstElementChild,'em')||!is(first,liSelector)||first.childNodes.length!==1||
       !is(first.firstChild,strike)||!is(group,strike)||group.attributes.length||
       team.attributes.length||team.childNodes.length!==2||team.firstChild.nodeType!==3||
       !official.test(trim(team.firstChild.data))||stat(speed)!=='vitesse'||speed.children.length||
       integer(speed.textContent)===null||shell!==item.lastChild||!is(shell,'span')||
       shell.attributes.length||shell.childNodes.length!==1||!is(bar,strike)||bar.attributes.length||
       bar.querySelectorAll(vital).length!==1||!line(bar.lastChild)||
       unsafe([item,first,group])||[item,first,group].some(n=>n.matches(blocked)||n.querySelector(blocked)))return false;
    let begin=sep;
    while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
    const tail=range(begin,shell);
    if(!tail.every(n=>n===sep||n===team||n===shell||line(n)||blank(n)))return false;
    // Découper uniquement les lignes de fiches. Vérifier ensuite chacune
    // avec le lecteur habituel, y compris les capacités et les PV restants.
    const raw=Array.from(group.childNodes),leading=[],rows=[],shells=[];
    for(const n of raw){
      if(bareName(n)&&stat(step(n))==='vitalité')rows.push([]);
      if(rows.length)rows.at(-1).push(n);
      else if(line(n)||blank(n))leading.push(n);
      else return false;
    }
    if(rows.length<2||rows.length!==group.querySelectorAll(vital).length)return false;
    saveRepair(root,()=>{
      group.replaceChildren(...raw);
      for(const node of shells)node.remove();
      item.after(first,group);
      item.append(...tail);
    });
    item.after(...tail);
    bar.append(first);
    for(const nodes of rows){
      const outer=root.ownerDocument.createElement('span'),inner=root.ownerDocument.createElement(group.localName);
      outer.append(inner);inner.append(...nodes);
      shells.push(outer);
    }
    group.replaceWith(...leading,...shells);
    for(const outer of [shell,...shells]){
      const card=parse(outer.querySelector(vital),root);
      if(!card?.crossed||card.partial||outer.querySelectorAll(header).length!==3||card.nodes.length!==1||
         (outer===shell&&!card.loose?.includes(first)))return false;
    }
    return true;
  }
  // Un <li> sans fermeture a parfois avalé le séparateur et l'en-tête
  // suivant. N'en sortir que ce motif précis, jamais une liste structurée.
  function freeDuel(root,sep){
    const item=sep.parentElement;
    if(!is(item,liSelector)||!is(item.parentElement,'div')||!active(item.parentElement)||
       item.closest('ul,ol')||!is(step(item),liSelector)||!line(sep.previousSibling))return;
    const name=step(sep),hp=step(name);
    if(is(name,'em'))return freeCrossedDuel(root,item,sep,name);
    if(!bareName(name)||stat(hp)!=='vitalité')return;
    let end=item.lastElementChild;
    while(line(end))end=end.previousElementSibling;
    if(!is(end,header)||!/^capacités? spéciales?$/.test(trim(end.textContent))||step(end))return;
    let begin=sep;
    while(line(begin.previousSibling)&&!begin.previousSibling.attributes.length)begin=begin.previousSibling;
    const tail=range(begin,item.lastChild);
    if(!tail.length||unsafe(tail)||tail.filter(n=>is(n,vital)).length!==1||
       tail.filter(n=>is(n,header)).length!==3||!tail.every(n=>n.nodeType===3||is(n,'br,strong,span')||n===sep))return;
    saveRepair(root,()=>item.append(...tail));
    item.after(...tail);
  }
