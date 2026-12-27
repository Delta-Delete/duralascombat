  // Un ancien duel peut n'avoir ni classe de séparation ni titre « Combat ».
  // Pour ce seul format, recouper les deux identités du titre, l'ordre des
  // camps et la fiche déjà lisible en face avant de normaliser le nom libre.
  function underlinedDuel(root){
    if(!root.querySelector('u')||!archiveContext(root))return;
    const visible=n=>visibleMarker(n,root)&&!n.closest('li,ul,ol');
    const dividers=Array.from(root.querySelectorAll('div[style],center[style]'))
      .filter(n=>inlineRule(n)&&simpleRule(n)&&visible(n));
    if(dividers.length!==1)return;
    const sep=dividers[0],block=sep.parentElement;
    const heads=Array.from(block.children).filter(n=>is(n,vital)&&visible(n));
    if(heads.length!==2)return;
    const [left,right]=heads;
    const names=heads.map(n=>n.previousElementSibling);
    if(!names.every(visible)||!(left.compareDocumentPosition(sep)&4)||!(sep.compareDocumentPosition(names[1])&4))return;
    const titles=Array.from(block.children).filter(n=>is(n,'.titre')&&visible(n));
    if(titles.length!==1||!(titles[0].compareDocumentPosition(names[0])&4))return;
    const sides=duelTitleNames(titles[0]);
    if(sides.length!==2||sides[0]===sides[1]||sides.some((s,i)=>s!==key(names[i].textContent)))return;
    const index=names.findIndex(n=>is(n,'strong')&&!n.attributes.length);
    if(index<0)return;
    const other=legacyTriplet(heads[1-index]);
    if(!other||!range(other.name,other.last).every(n=>n.nodeType!==1||visible(n)))return;
    return heads[index];
  }

  // Réparer les anciens libellés seulement si un triplet complet dans le
  // même parent établit les limites. Aucun nombre n'est lu dans la prose.
  function normalizeArchiveFields(root){
    if(!root.querySelector('span.bestiaire-nom,u'))return;
    const known=archiveProof(root),isolated=!known&&underlinedDuel(root);
    if(!known&&!isolated)return;
    const label=(n,re)=>n&&is(n,'u,'+header)&&!n.children.length&&re.test(trim(n.textContent))&&
      (!is(n,'u')||!n.attributes.length)&&active(n)&&!concealed(n,root);
    const colon=n=>n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data);
    function replace(n,tag,cls){
      const copy=root.ownerDocument.createElement(tag);
      copy.className=cls;copy.textContent=n.textContent;
      saveRepair(root,()=>copy.replaceWith(n));n.replaceWith(copy);
    }
    for(const hp of isolated?[isolated]:Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling;
      if(!active(hp)||!newFormatAllowed(hp)||concealed(hp,root)||hp.closest('li,ul,ol')||
         !name||!active(name)||!colon(name)||name.nextSibling.nextSibling!==hp||!name.textContent.trim()||
         name.textContent.length>100||name.children.length||stat(hp)!=='vitalité'||
         !/^\d/.test(effective(hp))&&!ko(effective(hp)))continue;
      const span=is(name,'span.bestiaire-nom')&&name.attributes.length===1;
      const unnamed=is(name,'strong')&&!name.attributes.length;
      if(!span&&!unnamed&&!bareName(name))continue;
      let sl=step(hp),aura=null;
      if(label(sl,/^aura(?: exaltée)?$/)&&is(sl,'u')&&colon(sl)){
        const val=step(sl);
        if(!is(val,'font[color]')||val.attributes.length!==1||val.children.length||
           !/^(?:#0094de|#00b2ff|blue|dodgerblue|#0000ff)$/i.test(val.getAttribute('color'))||
           integer(val.textContent)===null||!line(val.nextSibling))continue;
        aura=sl;sl=step(val);
      }
      if(!label(sl,/^vitesse$/)||!colon(sl)||!line(sl.previousSibling))continue;
      const speed=step(sl),dl=step(speed),damage=step(dl);
      if(stat(speed)!=='vitesse'||!label(dl,/^dégâts?$/)||!colon(dl)||!line(dl.previousSibling)||
         stat(damage)!=='dégâts'||[speed,damage].some(n=>!active(n)||concealed(n,root)||!/\d/.test(n.textContent)))continue;
      const old=is(sl,'u')&&is(dl,'u');
      if(!old&&(is(sl,'u')||is(dl,'u')||!aura&&!span))continue;
      if(isolated&&(!old||aura||!line(name.previousSibling)||
        [hp,speed,damage].some(n=>n.children.length||integer(n.textContent)===null&&!(n===hp&&ko(n.textContent)))))continue;
      if(span||unnamed&&old)replace(name,'strong',span?'bestiaire-nom':'personnage');
      if(aura)replace(aura,'span','bestiaire-champ');
      if(old){replace(sl,'span','bestiaire-champ');replace(dl,'span','bestiaire-champ');}
    }
  }

  // Certains anciens messages laissent une fiche en fin d'effet. Ne pas
  // extraire un exemple cité, une liste imbriquée ou une phrase chiffrée.
  const actorExample=prefix=>/\b(?:exemples?|illustrations?|modèles?|simulations?)\b/i.test(
    prefix.map(n=>n.textContent).join(' '));
  // Ici la puce entière porte le statut de l’invocation. Sa mention
  // reste avec les pouvoirs du lanceur et le triplet rejoint son camp.
  function separateBlockedSummon(root,item){
    if(!archiveHas(root,'invocationBloquee')||!is(item,'li.capacité_spéciale.bloquée')||
       item.classList.length!==2||item.attributes.length!==1||!line(item.previousSibling)||
       !readableChildren(item)||concealed(item,root,true)||item.children.length!==8)return;
    const divider=step(item);
    const [name,hp,br1,s,speed,br2,d,damage]=item.children;
    if(!is(divider,'div.combat-séparation')||!simpleRule(divider)||!versus(divider.textContent)||
       !is(name,'strong.invocation')||name!==item.firstChild||key(name.textContent)!=='sponk, le bébé teeban'||
       !line(br1)||!line(br2)||!is(s,header)||trim(s.textContent)!=='vitesse'||!is(d,header)||trim(d.textContent)!=='dégâts'||
       stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||item.lastChild!==damage||
       [hp,speed,damage].some(n=>!/^\d+$/.test(n.textContent)||n.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.previousSibling.data))||
       Array.from(item.children).some(n=>n.children.length)||
       Array.from(item.childNodes).some(n=>n.nodeType===3&&!blank(n)))return;
    const nodes=Array.from(item.childNodes),label=root.ownerDocument.createElement('em');
    label.textContent='Invocation de Sponk';
    const gap=root.ownerDocument.createElement('br');
    saveRepair(root,()=>{gap.remove();item.replaceChildren(...nodes)});
    item.replaceChildren(label);
    item.after(gap,...nodes);
  }
  function repairArchiveActors(root){
    if(!root.querySelector('li.capacité_spéciale .vitalité')||!archiveProof(root))return;
    const plans=[];
    for(const item of root.querySelectorAll(liSelector)){
      const parent=item.parentElement;
      if(!is(parent,'div')||!active(parent)||parent.closest('li,ol,ul')||displayHidden(item)||
         !newFormatAllowed(item)||item.querySelector(reservedZones)||unsafe([item]))continue;
      const heads=item.querySelectorAll(vital);if(heads.length!==1)continue;
      const hp=heads[0],name=hp.previousElementSibling;
      if(hp.parentElement!==item||!bareName(name)||name.children.length||concealed(hp,root)||
         !is(name,'.invocation,.bestiaire-nom,.bestiaire-créature,.compagnon,.familier,.pnj')&&
         !/^(?:invocations à gogo !|robe interplanaire)$/.test(trim(item.firstElementChild?.textContent||'')))continue;
      if(name===item.firstChild){separateBlockedSummon(root,item);continue}
      const actor=legacyTriplet(hp);
      if(!actor||step(actor.last)||!line(name.previousSibling))continue;
      let start=name;
      const sep=Array.from(item.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent)&&
        (n.compareDocumentPosition(name)&4)).at(-1);
      if(sep&&step(sep)===name)start=sep;
      while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const prefix=range(item.firstChild,start).slice(0,-1);
      if(!prefix.some(n=>n.textContent.trim())||actorExample(prefix)||!line(name.previousSibling))continue;
      const tail=range(start,item.lastChild);
      if(!tail.length||!tail.includes(actor.last)||unsafe(tail)||
         tail.some(n=>n.nodeType===1&&(n.matches(reservedZones)||displayHidden(n))))continue;
      plans.push({item,tail});
    }
    for(const {item,tail} of plans){
      saveRepair(root,()=>item.append(...tail));
      item.after(...tail);
    }
  }

  // La valeur à paliers appartient au porteur. Une barre collective
  // peut englober cette fiche et la suivante, encore dans la même puce.
  function tieredGroupTail(root,item,row,validRows){
    const bar=item.parentElement,shell=bar.parentElement;
    if(!is(bar,'strike')||bar.attributes.length||!is(shell,'span')||shell.attributes.length||
       shell.childNodes.length!==1||shell.parentElement!==root.firstElementChild||
       !is(item,liSelector)||!description(item.firstChild?.nextSibling)||!simpleTitle(item.firstChild)||
       !is(step(item),liSelector)||!simpleTitle(step(item).firstChild)||item.querySelector(untouched+',ul,ol,li')||
       !readableChildren(item)||rawOpening.test(bar.textContent)||publishedBefore2024(root))return false;
    const damage=step(item,'previousSibling');
    if(!is(damage,'strong.dégâts')||damage.children.length||!line(item.previousSibling)||
       !Array.from(validRows).some(([hp,actor])=>hp.parentElement===bar&&actor.last===damage&&integer(hp.textContent)>0)||
       !/^\d+%\s*\(\d+\)(?:\s*\/\s*x\d+\s*\(\d+%,\s*\d+\)){2,}$/i.test(damage.textContent.trim()))return false;
    return row.name.parentElement===item&&line(row.name.previousSibling)&&line(row.name.previousSibling.previousSibling)&&
      line(row.last.nextSibling)&&!step(row.last)&&integer(step(row.name).textContent)>0;
  }
  // Une liste mal fermée peut se terminer au milieu du camp suivant.
  // Les triplets candidats sont vérifiés dans le message d'origine. Le
  // lecteur normal reste seul responsable de la construction des cartes.
  function repairActorBlocks(root){
    // Conserver le lecteur dédié des archives à structure ambiguë.
    if(archiveHas(root,"lectureFinale"))return;
    if(!root.querySelector('li .vitalité,ul .vitalité,span>strike .vitalité,span>strike>.bestiaire-champ:first-child,span>ul,span.bestiaire-champ>span.bestiaire-champ')||
       !archiveContext(root)||!newFormatAllowed(root)||!archiveProof(root))return;
    const visible=n=>n?.nodeType===1&&!n.closest(untouched)&&!concealed(n,root,true);
    const heading=n=>is(n,header)&&!n.children.length&&trim(n.textContent)==='capacités spéciales'&&visible(n);
    const gap=n=>blank(n)||line(n)&&!n.attributes.length;
    const bar=n=>is(n,strike)&&!n.attributes.length;
    const shell=n=>is(n,'span')&&!n.attributes.length;
    const crossed=n=>shell(n)&&n.childNodes.length===1&&bar(n.firstChild);
    const rule=n=>is(n,'.combat-séparation,.bestiaire-séparation,div.titre2')&&visible(n)&&simpleRule(n)&&
      (versus(n.textContent)||!n.textContent.trim());
    const centered=n=>is(n,'div[align="center"]')&&n.attributes.length===1&&visible(n)&&
      (n.childNodes.length===1&&rule(n.firstChild)||!n.children.length&&/^\s*-\s*contre\s*-\s*$/i.test(n.textContent));
    // Un bloc de calcul du juge peut suivre une valeur déjà explicite.
    // Ne jamais consulter les nombres à l'intérieur de ce bloc.
    const readable=n=>readableChildren(n)||stat(n)&&n.childNodes.length===2&&
      n.firstChild.nodeType===3&&/^\d+$/.test(n.firstChild.data.trim())&&
      is(n.lastChild,'dl.codebox.spoiler')&&trim(n.lastChild.firstElementChild?.textContent||'')==='calc';
    const validRows=new Map();
    for(const hp of root.querySelectorAll(vital)){
      if(!visible(hp)||stat(hp)!=='vitalité'||!readable(hp))continue;
      const row=legacyTriplet(hp,true);
      if(!row||!visible(row.name)||siegeEngine(row.name.textContent)||!readableChildren(row.name))continue;
      const fields=range(row.name,row.last);
      if(!fields.length&&crossed(row.name.parentNode.parentNode))fields.push(...range(row.name.parentNode.parentNode,row.last));
      if(!fields.length||unsafe(fields)||fields.some(n=>n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&
         (!visible(n)||!readable(n)||is(n,'li,ul,ol,div'))))continue;
      validRows.set(hp,row);
    }
    if(validRows.size<2)return;
    const pair=Array.from(validRows.keys());
    // Initiative nominative puis séparation dans la puce suivante.
    // Deux fiches enfouies dans une simple liste ne suffisent jamais.
    if(!pair.some(n=>!n.closest('li,ul,ol'))){
      const [a,b]=pair.map(n=>n.parentElement),intro=step(pair[0].previousElementSibling,'previousSibling');
      if(pair.length!==2||!is(a,liSelector)||!is(b,'li[class="capacité_spéciale_"]')||step(a)!==b||
         !is(a.parentElement,'div')||!is(intro,'em')||!visible(intro)||!intro.querySelector('a.mentiontag')||
         !/\bcommence le combat[.!]?$/i.test(intro.textContent.trim())||
         !rule(step(pair[1].previousElementSibling,'previousSibling')))return;
    }
    // Les balises vides de mise en forme entourent parfois chaque puce.
    // Ne jamais retirer un span portant un attribut ou un texte libre.
    function unwrapList(frame){
      const parts=[],saved=[],empty=n=>bar(n)&&!n.childNodes.length;
      const list=Array.from(frame.children).find(n=>is(n,'ul'));
      if(!list||list.attributes.length||!empty(frame.firstChild)||unsafe([frame])||
         !Array.from(frame.childNodes).slice(0,Array.from(frame.childNodes).indexOf(list)).every(n=>empty(n)||gap(n)))return;
      function flatten(parent,depth){
        if(depth>10)return false;
        saved.push(parent);
        for(const n of parent.childNodes){
          if(empty(n))continue;
          if(gap(n)||is(n,liSelector)&&visible(n)&&!n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.combat-séparation')){
            parts.push(n);continue;
          }
          if(!shell(n)||!flatten(n,depth+1))return false;
        }
        return true;
      }
      if(!flatten(list,0)||!parts.some(n=>is(n,liSelector)))return;
      const next=step(list);
      if(next&&!rule(next))return;
      rememberChildren(root,frame.parentNode,frame,...saved);
      list.replaceChildren(...parts);
      frame.replaceWith(...Array.from(frame.childNodes).slice(Array.from(frame.childNodes).indexOf(list)));
    }
    for(const {last} of validRows.values()){
      const cap=step(last),first=step(cap);
      if(!is(cap,header)||!visible(cap)||cap.closest('li,ul,ol'))continue;
      if(heading(cap)&&shell(first))unwrapList(first);
      else if(cap.className==='bestiaire-champ'&&cap.attributes.length===1&&heading(cap.firstChild)&&
        cap.children.length===3&&line(cap.children[1])&&is(cap.lastChild,liSelector)&&!unsafe([cap])&&
        !cap.querySelector(vital+','+fast+',.dégâts')){
        rememberChildren(root,cap.parentNode,cap);cap.replaceWith(...cap.childNodes);
      }
    }
    // Une vraie séparation ou un « Compagnon : » marque la fin de la
    // liste de capacités. Aucune autre rubrique n'est franchie.
    for(const list of root.querySelectorAll('ul')){
      if(!visible(list)||list.attributes.length||list.parentElement.closest('li,ul,ol')||
         !heading(step(list,'previousSibling'))||unsafe([list])||!list.querySelector(vital))continue;
      const cut=Array.from(list.childNodes).find(n=>rule(n)||centered(n)||
        n.nodeType===3&&/^\s*compagnon\s*:\s*$/i.test(n.data)&&line(n.previousSibling)&&line(n.nextSibling));
      if(!cut||!validRows.has(step(step(cut)))||!range(list.firstChild,cut).slice(0,-1).every(n=>
         gap(n)||is(n,liSelector)&&!n.querySelector(vital+','+fast+',.dégâts'))||
         !is(step(cut,'previousSibling'),liSelector))continue;
      rememberChildren(root,list.parentNode,list);list.after(...range(cut,list.lastChild));
    }
    const tieredBars=new Set();
    for(const item of Array.from(root.querySelectorAll(liSelector+',li.capacité_spéciale_'))){
      if(!item.querySelector(vital)||!visible(item)||item.closest('ul,ol')||item.parentElement.closest('li')||
         !is(item.parentElement,'div,span,strike,s,del')||unsafe([item]))continue;
      let box=item;
      if(is(item.firstChild,'em')&&!item.firstChild.attributes.length&&item.firstChild.querySelector(vital)&&
         is(item.firstChild.firstChild,'em')&&!step(item.firstChild))box=item.firstChild;
      const lead=box.firstElementChild;
      if(!is(lead,'em,i')&&!(bar(lead)&&lead.querySelector('em,i')))continue;
      const heads=Array.from(box.querySelectorAll(vital)).filter(n=>validRows.has(n));
      if(!heads.length||heads.length>30)continue;
      let start=validRows.get(heads[0]).name;
      if(start.parentElement!==box){
        const outer=start.parentElement.parentElement;
        if(!crossed(outer)||outer.parentElement!==box||start.parentElement.firstChild!==start)continue;
        start=outer;
      }
      if(!range(box.firstChild,start).some(line))continue;
      const before=step(start,'previousSibling');
      const divider=Array.from(box.children).find(n=>(rule(n)||centered(n))&&(n.compareDocumentPosition(start)&4));
      const intro=is(before,'em,i')&&/\b(?:commenc(?:e|ent)|début(?:e|ent))\b/i.test(before.textContent);
      const next=step(item),last=step(validRows.get(heads.at(-1)).last);
      const continuation=heading(last)&&!step(last)&&is(next,liSelector)&&visible(next);
      const companion=is(validRows.get(heads[0]).name,'.invocation,.compagnon,.familier,.bestiaire-nom,.bestiaire-champ')||
        validRows.has(step(next))||is(start,'strong[class=""]')&&is(step(item,'previousSibling'),liSelector)&&
          range(lead,start).filter(line).length>=2;
      const tiered=bar(item.parentElement)&&heads.length===1&&tieredGroupTail(root,item,validRows.get(heads[0]),validRows);
      if(!tiered&&!divider&&!intro&&!continuation&&!companion&&!(heads.length>=2&&heading(last))&&!rule(step(start))&&!box.querySelector('.combat-séparation'))continue;
      if(divider)start=divider;
      else if(intro)start=before;
      const prefix=range(box.firstChild,start).slice(0,-1);
      if(!prefix.includes(lead)||!prefix.some(n=>n.textContent.trim())||actorExample(prefix))continue;
      if(!line(start.previousSibling)&&!(blank(start.previousSibling)&&line(start.previousSibling.previousSibling)))continue;
      const tail=range(start,box.lastChild);
      if(!tail.length||tail.some(n=>n.nodeType===1&&!is(n,'dl.codebox.spoiler')&&
        (!visible(n)||is(n,'form,script,style,pre,code,blockquote,.titre')||n.querySelector('form,script,style,pre,blockquote,.titre'))))continue;
      const empty=heading(last)&&step(last)?.nodeType===3&&/^\s*:\s*\/\s*$/.test(step(last).data)&&is(step(step(last)),header)&&
        trim(step(step(last)).textContent)==='butin';
      if(last&&!heading(last)&&!is(last,'ul,ol')&&!rule(last)&&!centered(last)&&
         !(last.nodeType===3&&/^\s*\[Ensablé -\d+%\]\s*$/i.test(last.data)))continue;
      if(!empty&&heading(last)&&step(last)&&!is(step(last),'ul,ol')&&!rule(step(last))&&!centered(step(last)))continue;
      if(is(lead,'em')&&trim(lead.textContent)==='utilise les partitions magiques.'&&
         (!is(before,'dl.codebox.spoiler')||!continuation||!Array.from(root.querySelectorAll('.combat-séparation')).some(rule)))continue;
      if(tiered)tieredBars.add(item.parentElement);
      rememberChildren(root,item.parentNode,box);
      item.after(...tail);
    }
    repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule,tieredBars});
  }

  // Si le juge a rayé un camp entier, on garde la barre sur chaque
  // groupe et chaque en-tête. Les marqueurs de vitesse restent publiés.
  function repairActorBars(root,validRows,{shell,bar,crossed,visible,gap,heading,rule,tieredBars}){
    const names=new Set(Array.from(validRows.values(),r=>r.name));
    for(const first of root.querySelectorAll('span > :is(s,strike,del):first-child')){
      const frame=first.parentElement;
      if(!shell(frame)||!root.contains(frame)||!bar(frame.firstChild)||!visible(frame)||frame.closest('li,ul,ol,'+strike)||unsafe([frame]))continue;
      const inner=frame.firstChild,raw=Array.from(inner.childNodes);
      // Si la première barre se referme au milieu d'une liste, la
      // capacité suivante appartient encore au combattant barré.
      const item=inner.nextSibling;
      if(names.has(inner.firstChild)&&is(item,liSelector)&&bar(item.firstChild)&&Array.from(item.childNodes).slice(1).every(gap)&&
         !item.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li')&&names.has(step(item))&&
         visible(item)&&visible(item.firstChild)&&item.firstChild.querySelector('em')){
        rememberChildren(root,frame.parentNode,frame,inner);
        inner.append(item);frame.after(...Array.from(frame.childNodes).slice(1));continue;
      }
      if(!crossed(frame))continue;
      // Seules la vitesse et les actions sont rayées. Les PV en
      // toutes lettres restent ceux du juge, sans déduire un K.O.
      const hp=step(frame,'previousSibling');
      if(is(hp,vital)&&bareName(hp.previousElementSibling)&&!hp.children.length&&visible(hp)&&
         /^[\p{L} ’'-]{4,48}$/u.test(hp.textContent.trim())&&hp.nextSibling===frame.previousSibling&&line(hp.nextSibling)&&
         is(raw[0],header)&&trim(raw[0].textContent)==='vitesse'&&is(step(frame),'dl.codebox.spoiler')){
        const [sl,sep1,s,v1,br1,dl,sep2,d,v2,br2,cap,sep3]=raw;
        if(raw.length!==12||![sep1,sep2,sep3].every(n=>n.nodeType===3&&/^\s*:\s*$/.test(n.data))||
           ![v1,v2].every(n=>n.nodeType===3&&/^\s*\([+−-]\d+\/t(?:our)?\)\s*$/i.test(n.data))||
           ![br1,br2].every(line)||!is(dl,header)||trim(dl.textContent)!=='dégâts'||!heading(cap)||
           stat(s)!=='vitesse'||stat(d)!=='dégâts'||![sl,s,dl,d].every(n=>visibleMarker(n,root)&&!n.children.length)||
           ![s,d].every(n=>/^\d+$/.test(n.textContent))||hp.previousSibling?.nodeType!==3||
           !/^\s*:\s*$/.test(hp.previousSibling.data)||step(hp.previousElementSibling)!==hp)continue;
        rememberChildren(root,frame.parentNode,inner,s,d);
        for(const [stat,bonus] of [[s,v1],[d,v2]]){
          const crossed=inner.cloneNode(false);crossed.append(...stat.childNodes,bonus);stat.append(crossed);
        }
        frame.before(sl,sep1,s,br1,dl,sep2,d,br2);continue;
      }
      // Deux barres indépendantes de part et d'autre d'une mention de
      // décès explicite. La mention reste un nœud du message.
      const note=step(frame),stats=step(note);
      if(raw.length===3&&bareName(raw[0])&&raw[1].nodeType===3&&/^\s*:\s*$/.test(raw[1].data)&&
         is(raw[2],vital)&&!raw[2].children.length&&is(note,'i')&&!note.attributes.length&&!note.children.length&&
         /^décédé(?:e)?$/i.test(note.textContent.trim())&&visible(note)&&line(note.nextSibling)&&
         crossed(stats)&&visible(stats)&&!unsafe([stats])&&is(stats.firstChild.firstChild,header)&&
         trim(stats.firstChild.firstChild.textContent)==='vitesse'&&!stats.querySelector(vital)){
        const after=Array.from(stats.firstChild.childNodes),saved=range(frame,stats),parent=frame.parentNode;
        const before=Array.from(parent.childNodes);
        const reset=()=>{parent.replaceChildren(...before);inner.replaceChildren(...raw);stats.firstChild.replaceChildren(...after)};
        inner.append(...saved.slice(1,-1),...after);stats.remove();
        const card=parse(raw[2],root);
        if(!card?.crossed||!card.out||card.partial)reset();else saveRepair(root,reset);
        continue;
      }
      const nested=n=>crossed(n)&&names.has(n.firstChild.firstChild);
      const start=n=>names.has(n)||nested(n);
      const rows=raw.filter(start);
      if(rows.length<2||rows.length>40||!tieredBars.has(inner)&&!inner.querySelector('.spoiler,.combat-séparation')&&!is(raw[0],'em'))continue;
      const groups=[];
      for(const node of raw){
        if(!groups.length||start(node)||rule(node))groups.push([]);
        groups.at(-1).push(node);
      }
      const separate=nodes=>{
        const parts=nodes.filter(n=>!gap(n));
        if(rule(parts[0]))parts.shift();
        if(!parts.length)return true;
        const [caption,speed]=parts;
        return is(caption,'em')&&visible(caption)&&!caption.attributes.length&&!caption.children.length&&
          (parts.length===1&&/^vitesse (?:totale )?de l['’]équipe\s*:\s*\d+$/i.test(caption.textContent.trim())||
           parts.length===2&&official.test(trim(caption.textContent))&&is(speed,fast)&&visible(speed)&&!speed.children.length&&integer(speed.textContent)!==null);
      };
      if(groups.some(g=>nested(g[0])?!g.slice(1).every(gap):!start(g[0])&&!separate(g)))continue;
      const parent=frame.parentNode,before=Array.from(parent.childNodes),result=[],shells=[];
      const reset=()=>{parent.replaceChildren(...before);inner.replaceChildren(...raw)};
      for(const g of groups){
        if(nested(g[0])){result.push(...g);shells.push(g[0]);continue}
        const span=frame.cloneNode(false),wrapped=inner.cloneNode(false);
        wrapped.append(...g);span.append(wrapped);result.push(span);
        if(start(g[0]))shells.push(span);
      }
      frame.replaceWith(...result);
      // Une ambiguïté dans une seule ligne annule la scission entière.
      if(shells.every(s=>{
        const hp=s.querySelector(vital),card=hp&&parse(hp,root);
        return card?.crossed&&!card.partial&&card.nodes.length===1&&card.nodes[0]===s;
      }))saveRepair(root,reset);
      else reset();
    }
  }
