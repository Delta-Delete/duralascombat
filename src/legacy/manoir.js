  // Ces arbitrages réemploient la fiche du bestiaire à l'intérieur d'un
  // combat. Ne pas traiter les triplets d'une description ou d'un spoiler.
  const manorCards=new WeakMap();
  function manorLabel(node,title){
    return is(node,'span.bestiaire-champ')&&node.attributes.length===1&&!node.children.length&&
      key(node.textContent)===title&&!displayHidden(node);
  }
  function manorName(n){
    return is(n,'strong[class]')&&n.attributes.length===1&&!n.children.length&&
      /^(?:malfaisance(?:(?: de thur)? [1-4]| indépendante)?|héraut lunatique(?: [12])?|thur, brigadier lunatique|sumisu, ombre lunatique|corneille [1-4]|vestige lunatique)$/.test(key(n.textContent));
  }
  // Deux adversaires peuvent partager la même rayure. Dans un autre tour
  // la première rayure se termine avant l'annotation des dégâts subis.
  function openManorFoes(root,divider){
    const crossed=new Set(),frame=divider.parentNode;
    for(const n of range(divider,frame.lastChild)){
      const bar=n.firstChild;
      if(!is(n,'span')||n.attributes.length||n.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
         !manorName(bar.firstChild)&&!manorLabel(bar.firstChild,'vitesse')||displayHidden(n))continue;
      rememberChildren(root,bar);
      for(const node of bar.childNodes)crossed.add(node);
      n.replaceWith(...Array.from(bar.childNodes));
    }
    // Une puce d'Accueil mouvementé peut englober le Butin et le Malus.
    // Les replacer à leur position dans le texte, juste après la puce.
    for(const item of Array.from(frame.children)){
      if(!is(item,liSelector)||!/^accueil mouvementé\s*:/i.test(item.textContent.trim())||
         !(divider.compareDocumentPosition(item)&4)||displayHidden(item))continue;
      const loot=Array.from(item.children).find(n=>manorLabel(n,'butin'));
      if(!loot||!line(loot.previousSibling)||!Array.from(item.children).some(n=>manorLabel(n,'malus en cas de défaite')))continue;
      const tail=range(loot.previousSibling,item.lastChild);
      rememberChildren(root,item);
      if(crossed.has(item))for(const n of tail)crossed.add(n);
      item.after(...tail);
    }
    return crossed;
  }

  // Le séparateur du titre peut se trouver dans le même nœud texte que
  // la première note. Le retirer seulement pour l'affichage en liste.
  function manorText(root,node){
    if(!abilityText(node,/^:\s*\S/))return;
    const text=node.data;
    saveRepair(root,()=>{node.data=text});
    node.data=text.replace(/^\s*:\s*/,'');
  }
  function crossManorItem(root,item){
    rememberChildren(root,item);
    const bar=root.ownerDocument.createElement('s');
    bar.append(...Array.from(item.childNodes));item.append(bar);
  }
  // Les cartes ont leurs marques de retrait propres. Garder la portée
  // de chaque rayure sur les puces et les récompenses situées hors carte.
  function keepManorBars(root,frame,plans,crossed){
    for(const plan of plans){
      for(const row of plan.rows||[]){
        row.crossed=crossed.has(row.parts[0]);
        manorText(root,row.parts[0]);
      }
      for(const item of plan.loose||[])if(crossed.has(item))crossManorItem(root,item);
      for(const node of plan.nodes)crossed.delete(node);
    }
    for(const n of crossed){
      if(n.parentNode!==frame||!manorLabel(n,'butin'))continue;
      const tail=[n],bar=root.ownerDocument.createElement('s');
      for(let next=n.nextSibling;crossed.has(next);next=next.nextSibling)tail.push(next);
      while(line(tail.at(-1)))tail.pop();
      n.before(bar);bar.append(...tail);
    }
  }

  // Les dés décrivent une règle de lancer. Un effet nommé sans classe
  // garde son texte et un état inconnu. Les vraies puces gardent leur classe.
  function manorRows(label){
    const first=step(label);
    if(is(first,liSelector)){
      const last=step(first);
      if(!is(last,liSelector)||!/^stryge gris\s*:/i.test(first.textContent.trim())||
         !/^accueil mouvementé\s*:/i.test(last.textContent.trim())||
         [first,last].some(item=>displayHidden(item)||item.querySelector('.bestiaire-champ,li,ul,ol,'+reservedZones)))return;
      return {label,loose:[first,last],last};
    }
    if(!abilityText(label.nextSibling,/^:/))return;
    if(abilityText(first,/^:\s*\/$/))return {none:true,last:first};
    const rows=[];
    let cursor=first,last;
    while(cursor&&rows.length<2){
      const parts=[];
      for(let n=cursor;n&&!line(n);n=n.nextSibling){
        if(parts.length>=20||n.nodeType!==3&&(!is(n,'em,strong')||n.attributes.length||n.children.length||displayHidden(n)))return;
        parts.push(n);
      }
      const text=key(parts.map(n=>n.textContent).join('')).replace(/^:\s*/,'');
      const dice=/^(?:aucun dé d'attaque\.|utilise le dé - (?:géant|djöllfulin|humain)|utilise le dé "stryge blanc" avec le dé "stryge noir" .+)$/.test(text);
      const power=/^(?:accueil mouvementé|gardien du manoir lunatique|ombre rouge à cornes|corneille aux multiples vies|éloge funèbre)\s*:\s*\S/.test(text);
      if(!rows.length&&!dice||rows.length&&!power)return;
      rows.push({parts,note:dice,unknown:power});
      last=parts.at(-1);cursor=step(last);
      if(manorLabel(cursor,'butin'))break;
    }
    if(!rows.length||cursor&&!manorLabel(cursor,'butin')&&!manorName(cursor)&&
       !is(cursor,'dl.codebox.spoiler')&&!is(cursor,'span:not([class])'))return;
    return {label,rows,last};
  }

  // La classe et la description restent près des chiffres. Afficher
  // explicitement le libellé de base sans calculer une vitalité actuelle.
  function manorBase(root,name,hp,base){
    if(!hp||!manorLabel(base,'statistiques de base')||!line(base.previousSibling)||
       !abilityText(base.nextSibling,/^:\s*Vitalité\s*:$/i)||base.nextSibling.nextSibling!==hp)return;
    const speed=hp.nextSibling?.nextSibling,damage=speed?.nextSibling?.nextSibling;
    if(!abilityText(hp.nextSibling,/^;\s*Vitesse\s*:$/i)||!abilityText(speed?.nextSibling,/^;\s*Dégâts\s*:$/i)||
       !line(damage?.nextSibling)||![hp,speed,damage].every((v,i)=>is(v,'span')&&v.attributes.length===1&&
         v.className===['vitalité','vitesse','dégâts'][i]&&!v.children.length&&integer(v.textContent)!==null&&visibleMarker(v,root)))return;
    const details=range(name,base).slice(1,-1);
    if(!details.length||!details.every(n=>n.nodeType===3||line(n)||is(n,'dl.codebox.spoiler')||
       ['race - classe','famille','description'].some(s=>manorLabel(n,s))))return;
    const fields=[speed,damage].map((val,i)=>{
      const label=val.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=i?'Dégâts':'Vitesse';
      return {kind:val.className,val,label,after:[]};
    });
    return {name,health:{kind:'vitalité',val:hp,after:[]},fields,qualifier:base,interstitial:details,parents:[],last:damage};
  }
  function manorTriplet(root,name,hp){
    const annotation=step(hp);
    const marked=is(annotation,'font[color="red"]')&&!annotation.children.length&&annotation.attributes.length===1&&
      /^-\d+(?: - (?:Attaqué|Tué) par [\p{L} '-]+)?$/u.test(annotation.textContent.trim());
    const speedLabel=marked?step(annotation):annotation,speed=step(speedLabel),damageLabel=step(speed),damage=step(damageLabel);
    if(!abilityText(name.nextSibling,/^:$/)||name.nextSibling.nextSibling!==hp||
       !manorLabel(speedLabel,'vitesse')||!manorLabel(damageLabel,'dégâts')||
       !abilityText(speedLabel.nextSibling,/^:$/)||!abilityText(damageLabel.nextSibling,/^:$/)||
       ![hp,speed,damage].every((n,i)=>stat(n)===['vitalité','vitesse','dégâts'][i]&&
         integer(effective(n))!==null&&visibleMarker(n,root)))return;
    const health={kind:'vitalité',val:hp,after:marked?range(hp.nextSibling,annotation):[]};
    const fields=[{kind:'vitesse',val:speed,label:speedLabel,after:[]},{kind:'dégâts',val:damage,label:damageLabel,after:[]}];
    return {name,health,fields,parents:[],last:damage};
  }
  function manorFoe(root,name,crossed){
    const first=step(name);
    let card;
    if(!visibleMarker(name,root))return;
    if(stat(first)==='vitalité')card=manorTriplet(root,name,first);
    else{
      const info=is(first,'dl.codebox.spoiler')?step(first):first;
      if(!manorLabel(info,'race - classe'))return;
      const base=step(info.nextSibling);
      card=manorBase(root,name,step(base?.nextSibling),base);
    }
    if(!card)return;
    const label=step(card.last);
    if(!manorLabel(label,'capacités spéciales')||!line(label.previousSibling))return;
    const tail=manorRows(label);
    if(!tail)return;
    const nodes=range(name,tail.last);
    if(!nodes.length||unsafe(nodes)||nodes.some(n=>rawProtected?.has(n)))return;
    const struck=crossed.has(name);
    if(struck!==crossed.has(card.health.val))return;
    const out=struck&&integer(effective(card.health.val))===0;
    return {...card,...tail,nodes,out,retired:struck&&!out};
  }
  function prepareManor(root){
    if(!exactTurn(root,'manoir')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,divider=frame?.querySelector(':scope > div.combat-séparation');
    const title=frame?.querySelector(':scope > div.titre');
    if(!is(frame,'div')||frame.attributes.length||!visibleMarker(divider,root)||!versus(divider.textContent)||
       !visibleMarker(title,root)||!/contre.*(?:lunatiques|convergence|dé-non-pouillés)/i.test(title.textContent)||
       frame.querySelector('blockquote,code,pre,form')||rawOpening.test(frame.textContent))return;
    const vitals=Array.from(frame.querySelectorAll(vital)).filter(v=>!v.closest(reservedZones));
    const allies=vitals.filter(v=>v.compareDocumentPosition(divider)&4);
    if(allies.length!==4||!allies.every(v=>visibleMarker(v,root)))return;
    rememberChildren(root,frame);
    const crossed=openManorFoes(root,divider);
    const names=range(divider,frame.lastChild).filter(manorName);
    const plans=names.map(n=>manorFoe(root,n,crossed));
    if(names.length<2||names.length!==vitals.length-allies.length||plans.some(c=>!c)){
      restore(root);return;
    }
    keepManorBars(root,frame,plans,crossed);
    for(const card of plans){
      const hp=card.health.val;
      manorCards.set(hp,card);saveRepair(root,()=>manorCards.delete(hp));
    }
    for(const n of Array.from(frame.children)){
      if(!manorLabel(n,'capacités spéciales')||!(n.compareDocumentPosition(divider)&4))continue;
      const text=n.nextSibling;
      const note=abilityText(text,/^:\s*-Peut lancer 2 dés contre Malfaisance de Thur [13] et [24]$/i);
      if(!line(text?.nextSibling)||!note&&!abilityText(text,/^:\s*Antidote revigorant \+10% de vitesse\/tour \(\+11\)$/i))continue;
      manorText(root,text);
      preparedAbilityRows.set(n,{label:n,last:text,rows:[{parts:[text],note,unknown:!note}]});
      saveRepair(root,()=>preparedAbilityRows.delete(n));
    }
  }

  // Seules des enveloppes de liste et de rayure vides après extraction
  // sont admises dans la plage retirée de la première fiche.
  function tavernRows(nodes,own){
    return nodes.every(n=>line(n)||blank(n)||own.includes(n)||
      (is(n,'span,strike,ul')&&!n.attributes.length||is(n,'div.sans_br')&&n.attributes.length===1)&&
       tavernRows(Array.from(n.childNodes),own));
  }

  // Cauchemar en Taverne. Une liste mal refermée peut contenir tout le
  // second camp, y compris les récompenses et la mention de victoire.
  function readTavern(root){
    if(!exactTurn(root,'taverne')||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild,divider=frame?.querySelector('div.combat-séparation');
    if(!is(frame,'div')||frame.attributes.length||!visibleMarker(divider,root)||!versus(divider.textContent)||
       frame.querySelectorAll('div.combat-séparation').length!==1||rawOpening.test(frame.textContent))return 0;
    const vitals=Array.from(frame.querySelectorAll(vital)).filter(v=>!v.closest(reservedZones));
    const [life,hp]=vitals,player=life?.previousElementSibling,name=step(divider);
    const opening=frame.querySelector(':scope > div.bestiaire-séparation'),nested=divider.parentNode!==frame;
    const picture=step(name),family=step(picture),description=step(family?.nextSibling);
    if(vitals.length!==2||!visibleMarker(opening,root)||!(opening.compareDocumentPosition(life)&4)||
       !visibleMarker(player,root)||player.parentNode!==frame||!is(player,'strong[class]')||
       key(player.textContent)!==(nested?'baalumeth':"gig'gal nam'kal")||
       !is(name,'strong.bestiaire-nom')||!visibleMarker(name,root)||key(name.textContent)!=='chevalier georges ramsay ii'||
       !is(picture,'dl.codebox.spoiler')||!manorLabel(family,'famille')||!manorLabel(description,'description'))return 0;
    const hero=manorTriplet(root,player,life),boss=manorBase(root,name,hp,hp.previousElementSibling);
    if(!hero||!boss)return 0;
    const label=step(hero.last),powers=step(boss.last),list=step(label);
    if(![label,powers].every(n=>manorLabel(n,'capacités spéciales')&&abilityText(n.nextSibling,/^:$/))||
       nested&&(!is(list,'ul')||list.attributes.length||list!==divider.parentNode))return 0;
    const order=Array.from(frame.querySelectorAll('li,.combat-séparation,.bestiaire-champ,strong')).filter(n=>!n.closest(reservedZones));
    const items=order.filter(n=>is(n,'li'));
    const own=items.slice(0,-3),other=items.slice(-3);
    if(own.length!==(nested?9:3)||!items.every(item=>is(item,liSelector)&&visibleForHUD(item,true)&&
       is(item.firstChild,'em')&&readableChildren(item)&&!item.querySelector('li,ul,ol,.bestiaire-champ,'+reservedZones))||
       order.indexOf(label)>=order.indexOf(own[0])||order.indexOf(own.at(-1))>=order.indexOf(divider)||
       order.indexOf(powers)>=order.indexOf(other[0])||!other.every(n=>n.closest('div.sans_br > ul'))||
       !/^festin cataclysmique$/.test(key(other[2].firstChild.textContent)))return 0;
    // Le vol est explicite et les deux descriptions sont dupliquées à
    // l'identique chez le joueur. Une rayure seule n'a pas cette valeur.
    if(nested&&(!/^exorcisme\s*:\s*annule et vole deux capacité/.test(key(own[1].textContent))||
       !other.slice(0,2).every((item,i)=>item.closest('strike')&&!own[7+i].closest('strike')&&
          key(item.textContent)===key(own[7+i].textContent))))return 0;
    const won=Array.from(frame.querySelectorAll('div[align="center"] > strong')).some(n=>
      visibleMarker(n,root)&&key(n.textContent)==='[baalumeth gagne le combat]'&&order.indexOf(n)>order.indexOf(other[2]));
    try{
      rememberChildren(root,frame);
      if(nested){
        rememberChildren(root,list);
        list.after(...range(divider,list.lastChild));
      }
      const heroNodes=range(player,divider).slice(0,-1),bossNodes=range(name,powers.nextSibling);
      if(!heroNodes.length||!bossNodes.length||unsafe(heroNodes.concat(bossNodes))||
         !tavernRows(range(label.nextSibling,divider).slice(0,-1),own)){
        restore(root);return 0;
      }
      const states=new Map();
      for(const item of items){
        if(!item.closest('strike'))continue;
        crossManorItem(root,item);
        states.set(item,nested&&other.slice(0,2).includes(item)?'stolen':'unknown');
      }
      const cards=[hero,boss].map((plan,i)=>{
        const loose=i?other:own;
        const parents=[...new Set(loose.map(item=>item.parentNode).filter(n=>n!==frame))];
        const card=build({...plan,parents,loose,nodes:i?bossNodes:heroNodes,label:i?powers:label,
          out:i===1&&won&&integer(hp.textContent)===0});
        originals.get(card).resumedStates=states;
        return card;
      });
      if(decorate(divider,'data-fdc-versus'))compactEdges(divider);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
