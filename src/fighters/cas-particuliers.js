  // « Nom : K.O. » ou « Nom : MORT » ne contient pas de balise de vitalité. On utilise le
  // même analyseur que pour les PV, avec retour exact au texte de départ.
  function deathText(name){
    const t=name.nextSibling;
    return t?.nodeType===3 && /^\s*:\s*(mort(?:e)?|k\s*\.?\s*o\.?)\s*$/i.exec(t.data);
  }
  function readDeaths(root){
    for(const name of root.querySelectorAll('strong[class]')){
      const match=deathText(name);
      if(!match||!bareName(name)||!visibleMarker(name,root)||name.closest(strike))continue;
      const text=name.nextSibling,label=step(text),parent=text.parentNode;
      if(!is(label,header)||trim(label.textContent)!=='vitesse')continue;
      const hp=root.ownerDocument.createElement('span');
      hp.className='vitalité';hp.textContent=match[1];
      text.replaceWith(hp);
      try{
        const card=parse(hp,root);
        if(!card||card.nodes[1]!==hp)continue;
        const group=build(card);
        const original=originals.get(group).nodes;
        original[original.indexOf(hp)]=text;
      }finally{if(hp.parentNode===parent)hp.replaceWith(text)}
    }
  }
  // Sur certaines archives, un <li> d'introduction sans balise de fin
  // absorbe le début du combat jusqu'à la première capacité. N'accepter
  // que le triplet complet annoncé après l'initiative et suivi de vrais li.
  function readTrapped(root){
    for(const item of root.querySelectorAll(liSelector)){
      if(displayHidden(item)||!is(item.parentElement,'div')||item.parentElement.closest(excluded)||
         item.closest('ul,ol')||!is(step(item),liSelector))continue;
      const hp=item.querySelector(vital),name=hp?.previousElementSibling;
      if(!hp||hp.parentElement!==item||!bareName(name)||item.querySelectorAll(vital).length!==1)continue;
      const intro=step(name,'previousSibling');
      if(!is(intro,'em,i')||displayHidden(intro)||!readableChildren(intro)||!/\bcommenc(?:e|ent)\s+le\s+combat[.!]?\s*$/i.test(intro.textContent))continue;
      let last=item.lastElementChild;
      while(line(last))last=last.previousElementSibling;
      if(!is(last,header)||!/^capacités? spéciales?$/.test(trim(last.textContent))||step(last))continue;
      const tail=range(name,item.lastChild);
      if(!tail.length||unsafe(tail))continue;
      item.after(...tail);
      let group;
      try{
        const card=parse(hp,root);
        if(!card?.loose)continue;
        group=build(card);
        originals.get(group).trapped={listItem:item,tail};
      }finally{if(!group)item.append(...tail)}
    }
  }

  function readSpecialFighters(root){
    if(root.querySelector('li.capacité_spéciale .vitalité'))readTrapped(root);
    if(Array.from(root.querySelectorAll('strong[class]')).some(n=>deathText(n)))readDeaths(root);
  }
