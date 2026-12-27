  // Les DIV ouvertes emboîtent les effets, puis le reste de la rencontre.
  // On arrête la description au premier retour de ligne, jamais à la fin
  // du conteneur de l'adversaire. Aucune autre famille de DIV n'est modifiée.
  function repairNestedPowers(root,frame,title){
    const group=/^\[groupe\] cthonyak et aeden contre dame ara et kaina \[t[12]\]$/.test(title);
    if(!group&&!/^\[duel\] kaïna contre aeden \[t[12]\]$/.test(title))return;
    const boxes=Array.from(frame.querySelectorAll('div.capacité_spéciale'));
    const divider=frame.querySelector('div.combat-séparation');
    if(boxes.length!==4||boxes[0].parentElement!==frame||!is(divider,'div')||!simpleRule(divider)||
       !versus(divider.textContent)||frame.querySelectorAll('div.combat-séparation').length!==1||
       frame.querySelector(reservedZones)||frame.querySelectorAll(vital).length!==(group?8:2))return;
    const actors=Array.from(frame.querySelectorAll(vital));
    const expected=group?'cthonyak|débile mort-vivant|abruti mort-vivant|crétin mort-vivant|aeden|dame ara|mirage|kaïna':'kaïna|aeden';
    if(actors.map(hp=>key(hp.previousElementSibling?.textContent||'')).join('|')!==expected||
       actors.some(hp=>concealed(hp,root,true)||concealed(hp.previousElementSibling,root,true)))return;
    const names=group?['nunchaku','mage','régénération','nunchaku']:['nunchaku','nunchaku','mage','régénération'];
    const plans=[];
    for(const [i,box] of boxes.entries()){
      const head=box.firstChild,detail=head?.nextSibling;
      if(box.attributes.length!==1||box.classList.length!==1||concealed(box,root,true)||
         i&&box.parentElement!==boxes[i-1]||box.querySelector('ul,ol')||
         !is(head,'em')||head.attributes.length||head.children.length||trim(head.textContent)!==names[i]||
         detail?.nodeType!==3||!detail.data.trim()||detail.nextSibling&&!line(detail.nextSibling))return;
      if(i===0||i===(group?3:1)){
        const label=step(box,'previousSibling');
        if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!line(box.previousSibling))return;
      }
      plans.push({box,head,detail});
    }
    if(divider.parentElement!==boxes[group?2:0])return;
    rememberChildren(root,frame,...boxes);
    for(const {box,head,detail} of plans.reverse()){
      const item=root.ownerDocument.createElement('li');
      item.className=box.className;item.append(head,detail);
      box.replaceWith(item,...box.childNodes);
    }
  }
