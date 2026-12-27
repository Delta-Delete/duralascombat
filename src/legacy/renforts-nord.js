  // La troisième et la quatrième rayures s'arrêtent au titre des effets.
  // Refermer chacune sur ses deux puces. Rien dans le nom échappé ne doit
  // passer par un parseur HTML, même si le navigateur a scindé l'entité.
  function repairArchers(root){
    if(!exactTurn(root,'archers')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length)return;
    const boxes=Array.from(frame.children).filter(n=>is(n,'span')&&is(n.firstChild,'strike'));
    if(boxes.length!==2)return;
    const plans=[];
    for(const [i,box] of boxes.entries()){
      const bar=box.firstChild,hp=bar.querySelector(vital),start=bar.firstChild;
      if(box.attributes.length||box.childNodes.length!==1||bar.attributes.length||!hp||
         bar.querySelectorAll(vital).length!==1||unsafe([box])||box.querySelector(reservedZones))return;
      const prefix=range(start,hp).slice(0,-1);
      if(i===1){
        if(box.previousSibling?.data!=='<'||!line(box.previousSibling.previousSibling)||
           !prefix.every(n=>n.nodeType===3)||prefix.map(n=>n.data).join('')!=='strong class="bestiaire">Gobelin archer 4 : ')return;
      }else if(!is(start,'strong.bestiaire')||start.children.length||start.textContent!=='Gobelin archer 3'||
               prefix.length!==2||prefix[1]?.data!==' : '||!line(box.previousSibling))return;
      const sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl),label=step(damage);
      const a=step(box),b=step(a);
      if(![hp,sl,speed,dl,damage,label,a,b].every(n=>is(n,'*')&&n.attributes.length===1&&!concealed(n,root,true))||
         [hp,sl,speed,dl,damage,label].some(n=>n.children.length)||
         ![sl,dl,label].every(n=>is(n,header))||trim(sl.textContent)!=='vitesse'||trim(dl.textContent)!=='dégâts'||
         trim(label.textContent)!=='capacités spéciales'||label!==bar.lastElementChild||
         hp.textContent!=='350'||stat(speed)!=='vitesse'||speed.textContent!=='500'||stat(damage)!=='dégâts'||damage.textContent!=='250'||
         ![a,b].every(n=>is(n,liSelector)&&line(n.previousSibling)&&!n.querySelector(vital+',li,dl,div,'+reservedZones))||
         unsafe([a,b])||a.firstElementChild?.textContent!=='Hordes grouillantes'||b.firstElementChild?.textContent!=='Flèches enflammées')return;
      plans.push({box,bar,prefix,rows:range(box.nextSibling,b)});
    }
    const last=plans[0].rows.at(-1),end=step(plans[1].rows.at(-1));
    if(step(last)!==boxes[1].previousSibling||!is(end,'div.bestiaire-séparation')||concealed(end,root,true))return;
    rememberChildren(root,frame,...plans.map(p=>p.bar));
    const {box,bar,prefix}=plans[1],name=root.ownerDocument.createElement('strong');
    name.className='bestiaire';name.textContent='Gobelin archer 4';
    box.previousSibling.remove();
    for(const n of prefix)n.remove();
    bar.prepend(name,' : ');
    for(const p of plans)p.bar.append(...p.rows);
  }

  // La puce Corruption englobe le camp adverse, Renfort englobe le butin
  // et le mort. Les nombres du texte de Renfort ne sont pas un triplet.
  function repairAskafroa(root){
    if(!exactTurn(root,'askafroa')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones))return;
    const [first,second,extra]=frame.querySelectorAll('li');
    if(extra||![first,second].every(n=>is(n,liSelector)&&n.attributes.length===1&&n.parentElement===frame)||
       first.nextSibling!==second||first.firstElementChild?.textContent!=='Corruption')return;
    const divider=first.querySelector('div.combat-séparation'),loot=second.querySelector('u');
    if(!divider||divider.parentElement!==first||!line(divider.previousSibling)||!versus(divider.textContent)||
       !loot||loot.textContent!=='Butin ?'||!line(loot.previousSibling)||!/^ X1 émeraude\s*$/.test(loot.nextSibling?.data||''))return;
    const [a,b,c]=frame.querySelectorAll('strong.bestiaire-nom');
    if(c||!a||!b||a.textContent!=='Askafroa 1'||b.textContent!=='Gjenganger 1'||
       !first.contains(a)||!second.contains(b)||!(divider.compareDocumentPosition(a)&4)||!(loot.compareDocumentPosition(b)&4)||
       ![first,second].every(n=>n.querySelectorAll(vital).length===1)||
       !legacyTriplet(step(a),true)||!legacyTriplet(step(b),true)||step(b).textContent!=='0'||
       Array.from(frame.querySelectorAll('*')).some(n=>concealed(n,root,true)))return;
    const shell=n=>is(n.parentElement,'strike')&&!n.parentElement.attributes.length&&
      is(n.parentElement.parentElement,'span')&&!n.parentElement.parentElement.attributes.length&&
      n.parentElement.parentElement.childNodes.length===1&&n.parentElement.parentElement;
    const crossed=a.parentElement!==first,fallen=shell(b),source=loot.parentElement;
    if(!fallen||fallen.parentElement!==second||!line(b.previousSibling)||b.previousSibling!==b.parentElement.firstChild||
       source.firstElementChild?.textContent!=='Renfort'||
       source.firstElementChild.nextSibling?.data?.trim()!==': un Gjenganger (400/200/200) rejoint le combat'||
       (crossed?step(a).textContent!=='0'||shell(a)!==first.lastChild||!is(source,'strike')||
         source.attributes.length||source!==second.firstChild||source.lastChild!==loot.nextSibling:source!==second))return;
    rememberChildren(root,frame,first,second,b.parentElement,...(crossed?[source,a.parentElement]:[]));
    fallen.before(b.previousSibling);
    first.after(...range(divider,first.lastChild));
    if(crossed){
      const label=source.cloneNode(false);
      label.append(loot,loot.nextSibling);
      second.after(label,...range(source.nextSibling,second.lastChild));
      a.parentElement.append(second);
    }else second.after(...range(loot,second.lastChild));
  }
